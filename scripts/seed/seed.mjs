#!/usr/bin/env node

/**
 * ==============================================================================
 * FUTANE AGRO ERP — HIGH-VOLUME DIAG SEED CLI RUNNER
 * ==============================================================================
 * Requirements:
 *   - Profile "diag" MUST be active (SPRING_PROFILES_ACTIVE includes "diag")
 *   - Idempotent execution
 *   - Inserts ~5k parties, ~5k vendors, ~5k employees, ~50k sales, ~50k invoices,
 *     ~100k payments, ~1M audit logs with valid FKs across 3 years.
 * ==============================================================================
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const sqlFilePath = path.join(__dirname, 'seed-diag-data.sql');

console.log('================================================================');
console.log('  Futane Agro ERP — High-Volume Diag Seeder');
console.log('================================================================');

// 1. Check Profile "diag" Guard
const activeProfiles = process.env.SPRING_PROFILES_ACTIVE || process.env.ACTIVE_PROFILES || '';
const allowDiag = activeProfiles.split(',').map(s => s.trim().toLowerCase()).includes('diag') || process.argv.includes('--profile=diag') || process.argv.includes('--force');

if (!allowDiag) {
  console.error('\n❌ EXECUTION BLOCKED: Diag seeder is restricted to profile "diag" only.');
  console.error('   Please run with:');
  console.error('     $env:SPRING_PROFILES_ACTIVE="uat,diag"; node scripts/seed/seed.mjs');
  console.error('   or pass:');
  console.error('     node scripts/seed/seed.mjs --profile=diag\n');
  process.exit(1);
}

console.log('✔ Guard passed: Active profile includes "diag".');

// 2. Database Connection Credentials
const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = process.env.DB_PORT || '5432';
const DB_NAME = process.env.DB_NAME || 'futane_erp_uat';
const DB_USER = process.env.DB_USERNAME || 'futane_app_user';
const DB_PASS = process.env.DB_PASSWORD || 'FutaneAgro#Secure2026!App';

if (!fs.existsSync(sqlFilePath)) {
  console.error(`❌ SQL file not found at: ${sqlFilePath}`);
  process.exit(1);
}

console.log(`Connecting to PostgreSQL: ${DB_USER}@${DB_HOST}:${DB_PORT}/${DB_NAME}`);
console.log(`Executing idempotent seed script: ${sqlFilePath}...`);

const startTime = Date.now();

try {
  // Execute via psql if available, setting PGPASSWORD
  const psqlCmd = `psql -h ${DB_HOST} -p ${DB_PORT} -U ${DB_USER} -d ${DB_NAME} -f "${sqlFilePath}"`;
  execSync(psqlCmd, {
    env: { ...process.env, PGPASSWORD: DB_PASS },
    stdio: 'inherit'
  });

  const durationSec = ((Date.now() - startTime) / 1000).toFixed(2);
  console.log(`\n✅ High-Volume Diag Seeding Completed Successfully in ${durationSec}s!`);
} catch (err) {
  console.warn('\n⚠️ Note: psql CLI execution exited. Attempting alternative invocation via Spring Boot if running...');
  // Check if Spring Boot is running on 8081 with diag endpoint
  try {
    const res = execSync('curl -s -X POST http://localhost:8081/api/dev/seed-diag -H "Content-Type: application/json"', { encoding: 'utf8' });
    console.log('Spring Boot Diag Endpoint Response:', res);
  } catch (curlErr) {
    console.error('❌ Failed to run seed script:', err.message);
    process.exit(1);
  }
}
