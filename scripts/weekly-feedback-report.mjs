#!/usr/bin/env node
/**
 * Generates a Weekly Bug & Feedback Triage Report (Markdown) from /api/feedback/weekly-report.
 * Usage:
 *   node scripts/weekly-feedback-report.mjs [days=7]
 * Env:
 *   ERP_URL=http://127.0.0.1:8081
 *   ERP_USER=SUPER_ADMIN
 *   ERP_PASS=<password>
 */
const BASE_URL = process.env.ERP_URL || 'http://127.0.0.1:8081';
const USER = process.env.ERP_USER || 'SUPER_ADMIN';
const PASS = process.env.ERP_PASS || 'superadmin123';
const DAYS = Number(process.argv[2] || 7);

async function run() {
  const loginRes = await fetch(`${BASE_URL}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: USER, password: PASS })
  });
  if (!loginRes.ok) throw new Error(`Login failed: ${loginRes.status}`);
  const loginJson = await loginRes.json();
  const token = loginJson.token;
  if (!token) throw new Error('No JWT token returned');

  const repRes = await fetch(`${BASE_URL}/api/feedback/weekly-report?days=${DAYS}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!repRes.ok) throw new Error(`Weekly report fetch failed: ${repRes.status}`);
  const r = await repRes.json();

  console.log(`# Futane Agro ERP — Weekly Triage Report (${r.windowDays} days)`);
  console.log(`Generated: ${r.generatedAt}\n`);
  console.log(`- **Reports Opened:** ${r.openedCount}`);
  console.log(`- **Reports Closed (FIXED / WONT_FIX):** ${r.closedCount}`);
  console.log(`- **Median Time to Fix (hours):** S1=${r.medianHoursToFixBySeverity?.S1 ?? '-'}, S2=${r.medianHoursToFixBySeverity?.S2 ?? '-'}, S3=${r.medianHoursToFixBySeverity?.S3 ?? '-'}, S4=${r.medianHoursToFixBySeverity?.S4 ?? '-'}\n`);

  console.log('## Top 5 Screens by Reports');
  for (const s of (r.top5Screens || [])) console.log(`- ${s.screen}: ${s.count}`);
  if (!(r.top5Screens || []).length) console.log('- None');

  console.log('\n## Top 5 Error Messages');
  for (const e of (r.top5Errors || [])) console.log(`- ${e.message} (${e.count})`);
  if (!(r.top5Errors || []).length) console.log('- None');

  console.log('\n## Repeat Reports (Potential Incomplete Fixes)');
  for (const rep of (r.repeatReports || [])) console.log(`- ${rep.signature} (${rep.count}x)`);
  if (!(r.repeatReports || []).length) console.log('- None');
}

run().catch((err) => {
  console.error('[WEEKLY-REPORT] Failed:', err.message);
  process.exit(1);
});
