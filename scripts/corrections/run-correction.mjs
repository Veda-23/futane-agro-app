#!/usr/bin/env node
/**
 * Safe Data Correction Runner (Part 3 — Support Operations)
 *
 * Usage:
 *   node scripts/corrections/run-correction.mjs --file scripts/corrections/20261203-ISSUE001-example-party-city-fix.sql --issue ISSUE-001 --approver "Owner Name" --expected-count 1 --dry-run
 *   node scripts/corrections/run-correction.mjs --file ... --issue ISSUE-001 --approver "Owner Name" --expected-count 1 --execute
 */
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

function loadEnv() {
  if (!fs.existsSync('.env')) return;
  for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([^#][^=]+)=(.*)$/);
    if (m && !process.env[m[1].trim()]) {
      process.env[m[1].trim()] = m[2].trim();
    }
  }
}

function parseArgs() {
  const args = process.argv.slice(2);
  const out = { dryRun: true, execute: false };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--dry-run') { out.dryRun = true; out.execute = false; }
    else if (a === '--execute') { out.execute = true; out.dryRun = false; }
    else if (a === '--file') out.file = args[++i];
    else if (a === '--issue') out.issue = args[++i];
    else if (a === '--approver') out.approver = args[++i];
    else if (a === '--expected-count') out.expectedCount = Number(args[++i]);
    else if (a === '--executor') out.executor = args[++i];
  }
  return out;
}

function findPsql() {
  const candidates = ['psql', 'C:\\Users\\Vedant\\pgsql\\bin\\psql.exe', 'C:\\Program Files\\PostgreSQL\\16\\bin\\psql.exe'];
  for (const c of candidates) {
    try {
      execFileSync(c, ['--version'], { stdio: 'ignore' });
      return c;
    } catch {}
  }
  throw new Error('psql executable not found.');
}

function parseCorrectionSql(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const getMeta = (key) => {
    const m = raw.match(new RegExp(`^--\\s*@${key}:\\s*(.+)$`, 'mi'));
    return m ? m[1].trim() : '';
  };
  const table = getMeta('TABLE');
  const idCol = getMeta('ID_COLUMN') || 'id';
  const where = getMeta('WHERE');
  const setClause = getMeta('SET');
  if (!table || !where || !setClause) {
    throw new Error('Correction SQL must declare -- @TABLE:, -- @WHERE:, and -- @SET: headers.');
  }
  return { table, idCol, where, setClause, scriptName: path.basename(filePath) };
}

function runPsql(psqlBin, sql) {
  const urlMatch = (process.env.SPRING_DATASOURCE_URL || '').match(/jdbc:postgresql:\/\/([^:/]+)(?::(\d+))?\/([^?]+)/);
  const host = process.env.DB_HOST || (urlMatch && urlMatch[1]) || '127.0.0.1';
  const port = process.env.DB_PORT || (urlMatch && urlMatch[2]) || '5432';
  const db = process.env.DB_NAME || process.env.POSTGRES_DB || (urlMatch && urlMatch[3]) || 'futane_erp_uat';
  const user = process.env.DB_USERNAME || process.env.DB_USER || process.env.SPRING_DATASOURCE_USERNAME || 'futane_app_user';
  const pass = process.env.DB_PASSWORD || process.env.SPRING_DATASOURCE_PASSWORD || '';
  return execFileSync(psqlBin, ['-h', host, '-p', port, '-U', user, '-d', db, '-v', 'ON_ERROR_STOP=1', '-t', '-A', '-c', sql], {
    env: { ...process.env, PGPASSWORD: pass },
    encoding: 'utf8'
  }).trim();
}

function esc(v) {
  return String(v).replace(/'/g, "''");
}

function main() {
  loadEnv();
  const opts = parseArgs();
  if (!opts.file || !opts.issue || !opts.approver || !Number.isInteger(opts.expectedCount)) {
    console.error('Missing required flags: --file <sql> --issue <ISSUE-NO> --approver <NAME> --expected-count <N> [--dry-run|--execute]');
    process.exit(1);
  }
  const spec = parseCorrectionSql(opts.file);
  const psqlBin = findPsql();
  const executor = opts.executor || process.env.USERNAME || process.env.USER || 'ops-cli';

  const countStr = runPsql(psqlBin, `SELECT COUNT(*) FROM ${spec.table} WHERE ${spec.where};`);
  const actualCount = Number(countStr.split(/\r?\n/).pop());
  console.log(`[CORRECTION] Script=${spec.scriptName} Issue=${opts.issue} Approver=${opts.approver}`);
  console.log(`[CORRECTION] Target=${spec.table} Expected=${opts.expectedCount} Actual=${actualCount}`);

  if (actualCount !== opts.expectedCount) {
    console.error(`[ABORTED] Affected row count (${actualCount}) != approved expected count (${opts.expectedCount}). Refusing to proceed.`);
    process.exit(2);
  }

  const beforeRows = runPsql(psqlBin, `SELECT json_agg(t) FROM (SELECT * FROM ${spec.table} WHERE ${spec.where}) t;`);
  console.log('[BEFORE]', beforeRows || '[]');

  if (opts.dryRun) {
    const afterPreview = runPsql(psqlBin, `BEGIN; UPDATE ${spec.table} SET ${spec.setClause} WHERE ${spec.where}; SELECT json_agg(t) FROM (SELECT * FROM ${spec.table} WHERE ${spec.where}) t; ROLLBACK;`);
    console.log('[DRY-RUN AFTER PREVIEW]', afterPreview || '[]');
    console.log('[DRY-RUN COMPLETE] Zero changes committed.');
    return;
  }

  const txSql = `
CREATE TABLE IF NOT EXISTS correction_backup (
  id BIGSERIAL PRIMARY KEY,
  issue_no VARCHAR(64) NOT NULL,
  script_name VARCHAR(255) NOT NULL,
  table_name VARCHAR(120) NOT NULL,
  record_id VARCHAR(128) NOT NULL,
  before_row_json TEXT NOT NULL,
  after_row_json TEXT,
  approved_by VARCHAR(120) NOT NULL,
  executed_by VARCHAR(120) NOT NULL,
  executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
BEGIN;
INSERT INTO correction_backup (issue_no, script_name, table_name, record_id, before_row_json, approved_by, executed_by)
SELECT '${esc(opts.issue)}', '${esc(spec.scriptName)}', '${esc(spec.table)}', CAST(${spec.idCol} AS TEXT), row_to_json(t)::text, '${esc(opts.approver)}', '${esc(executor)}'
FROM ${spec.table} t WHERE ${spec.where};

UPDATE ${spec.table} SET ${spec.setClause} WHERE ${spec.where};

INSERT INTO audit_log (id, username, action, table_name, old_value, new_value, timestamp, created_at)
VALUES (
  gen_random_uuid()::text,
  '${esc(executor)}',
  'DATA_CORRECTION',
  '${esc(spec.table)}',
  'issue=${esc(opts.issue)}; approver=${esc(opts.approver)}; rows=${actualCount}',
  'script=${esc(spec.scriptName)}; set=${esc(spec.setClause)}',
  NOW(),
  NOW()
);
COMMIT;`;

  runPsql(psqlBin, txSql);
  const afterRows = runPsql(psqlBin, `SELECT json_agg(t) FROM (SELECT * FROM ${spec.table} WHERE ${spec.where}) t;`);
  console.log('[EXECUTED AFTER]', afterRows || '[]');
  console.log(`[SUCCESS] Committed ${actualCount} row(s), backed up to correction_backup, and logged DATA_CORRECTION in audit_log.`);
}

main();
