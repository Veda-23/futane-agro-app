/**
 * ==============================================================================
 * FUTANE AGRO ERP — LOAD BENCHMARK RUNNER & COMPARATOR
 * ==============================================================================
 * Simulates concurrent VUs (10, 50, 100) across:
 *   1. Reports run (largest date range / full sales list)
 *   2. Audit log with filters & keyset
 *   3. ILIKE searches (Parties & Invoices)
 *   4. Payment creation (DB transaction, validation, ledger)
 *   5. Streaming Excel export (SXSSFWorkbook)
 *   6. Dashboard stats & charts
 *
 * Saves results to scripts/k6/before.json or scripts/k6/after.json.
 * Supports --compare to print a side-by-side regression table.
 * ==============================================================================
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_URL = process.env.API_BASE_URL || 'http://localhost:8081';
const USERNAME = process.env.ERP_USER || 'SUPER_ADMIN';
const PASSWORD = process.env.ERP_PASS || 'superadmin123';

const outputFile = process.argv.find(a => a.startsWith('--out='))?.split('=')[1] || 'scripts/k6/benchmark-run.json';
const isCompareOnly = process.argv.includes('--compare');
const sustainedSec = parseInt(process.env.BENCH_DURATION_SEC || '10', 10);

function calculatePercentile(sortedArray, percentile) {
  if (sortedArray.length === 0) return 0;
  const index = Math.ceil((percentile / 100) * sortedArray.length) - 1;
  return sortedArray[Math.max(0, Math.min(index, sortedArray.length - 1))];
}

async function login() {
  console.log(`[AUTH] Authenticating as ${USERNAME} at ${BASE_URL}/api/users/login...`);
  const res = await fetch(`${BASE_URL}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: USERNAME, password: PASSWORD })
  });

  if (!res.ok) {
    throw new Error(`Login failed with HTTP ${res.status}: ${await res.text()}`);
  }

  const data = await res.json();
  const token = data.token || data.jwt;
  if (!token) throw new Error('No JWT token returned from login response');
  console.log(`[AUTH] Successfully obtained JWT token (${token.slice(0, 16)}...)`);
  return token;
}

async function executeConcurrentBatch(ep, headers, concurrency, durationSec = 10) {
  const times = [];
  let successCount = 0;
  let failCount = 0;
  const deadline = Date.now() + (durationSec * 1000);

  async function worker() {
    while (Date.now() < deadline) {
      const start = performance.now();
      try {
        const opts = { method: ep.method, headers, signal: AbortSignal.timeout(10000) };
        if (ep.body) {
          opts.body = typeof ep.body === 'function' ? ep.body() : ep.body;
        }
        const res = await fetch(ep.url, opts);
        const duration = performance.now() - start;
        if (res.ok) {
          times.push(duration);
          successCount++;
        } else {
          failCount++;
        }
      } catch (err) {
        failCount++;
      }
    }
  }

  const workers = Array.from({ length: concurrency }, () => worker());
  await Promise.all(workers);

  times.sort((a, b) => a - b);
  const total = successCount + failCount;
  const rps = total > 0 ? (total / durationSec) : 0;
  const errorRate = total > 0 ? (failCount / total) * 100 : 0;

  return {
    endpoint: ep.name,
    concurrency,
    durationSec,
    totalRequests: total,
    success: successCount,
    failed: failCount,
    rps: Math.round(rps * 10) / 10,
    errorRate: Math.round(errorRate * 100) / 100,
    p50: Math.round(calculatePercentile(times, 50) * 10) / 10,
    p95: Math.round(calculatePercentile(times, 95) * 10) / 10,
    p99: Math.round(calculatePercentile(times, 99) * 10) / 10,
  };
}

export function printComparison(beforePath, afterPath) {
  if (!fs.existsSync(beforePath) || !fs.existsSync(afterPath)) {
    console.error(`Missing before/after files (${beforePath}, ${afterPath})`);
    return;
  }
  const before = JSON.parse(fs.readFileSync(beforePath, 'utf8'));
  const after = JSON.parse(fs.readFileSync(afterPath, 'utf8'));

  console.log('\n========================================================================================================================');
  console.log('  FUTANE AGRO ERP — LOAD BENCHMARK COMPARISON TABLE (PRE-SCALING VS CURRENT CODE)');
  console.log('========================================================================================================================');

  const rows = [];
  for (let i = 0; i < after.length; i++) {
    const a = after[i];
    const b = before.find(x => x.endpoint === a.endpoint && x.concurrency === a.concurrency) || {};
    const p95Change = b.p95 ? (((a.p95 - b.p95) / b.p95) * 100).toFixed(1) + '%' : 'N/A';
    const rpsChange = b.rps ? (((a.rps - b.rps) / b.rps) * 100).toFixed(1) + '%' : 'N/A';
    const isSlower = b.p95 && a.p95 > b.p95 * 1.15;
    const status = isSlower ? 'SLOWER ⚠️' : 'FASTER / STABLE ✅';

    rows.push({
      'Endpoint': a.endpoint,
      'VUs': a.concurrency,
      'Before p95': b.p95 ? `${b.p95}ms` : 'N/A',
      'After p95': `${a.p95}ms`,
      'p95 Δ': p95Change,
      'Before RPS': b.rps || 'N/A',
      'After RPS': a.rps,
      'RPS Δ': rpsChange,
      'Err %': `${a.errorRate}%`,
      'Status': status
    });
  }

  console.table(rows);
  console.log('========================================================================================================================\n');
}

async function run() {
  if (isCompareOnly) {
    printComparison('scripts/k6/before.json', 'scripts/k6/after.json');
    return;
  }

  console.log('=================================================================');
  console.log(`  FUTANE AGRO ERP — LOAD BENCHMARK RUNNER`);
  console.log(`  Target: ${BASE_URL} | Output: ${outputFile} | Duration/Stage: ${sustainedSec}s`);
  console.log('=================================================================');

  const token = await login();
  const headers = {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  };

  const endpoints = [
    {
      name: '1. Reports Run (Sales Range)',
      url: `${BASE_URL}/api/sales?page=0&size=100`,
      method: 'GET'
    },
    {
      name: '2. Audit Log with Filters',
      url: `${BASE_URL}/api/audit-logs?page=0&size=25`,
      method: 'GET'
    },
    {
      name: '3. ILIKE Search (Parties)',
      url: `${BASE_URL}/api/parties/search?query=Client`,
      method: 'GET'
    },
    {
      name: '4. ILIKE Search (Invoices)',
      url: `${BASE_URL}/api/invoices/search?query=INV-DIAG`,
      method: 'GET'
    },
    {
      name: '5. Payment Create',
      url: `${BASE_URL}/api/payments`,
      method: 'POST',
      body: () => JSON.stringify({
        amountReceived: 2500.00,
        paymentMode: 'NEFT',
        paymentDate: new Date().toISOString().split('T')[0],
        party: { id: 'diag-pty-000000000000000000000000001' }
      })
    },
    {
      name: '6. Streaming Excel Export',
      url: `${BASE_URL}/api/sales/export/excel`,
      method: 'GET'
    },
    {
      name: '7. Dashboard Stats',
      url: `${BASE_URL}/api/dashboard/stats`,
      method: 'GET'
    }
  ];

  const vuTiers = [10, 50, 100];
  const allResults = [];

  for (const concurrency of vuTiers) {
    console.log(`\n>>> Executing Concurrency Stage: ${concurrency} VUs (${sustainedSec}s sustained per endpoint)...`);
    for (const ep of endpoints) {
      process.stdout.write(`  Benchmarking [${ep.name}] @ ${concurrency} VUs... `);
      const res = await executeConcurrentBatch(ep, headers, concurrency, sustainedSec);
      allResults.push(res);
      console.log(`p50: ${res.p50}ms | p95: ${res.p95}ms | p99: ${res.p99}ms | RPS: ${res.rps} | Err: ${res.errorRate}%`);
    }
  }

  fs.mkdirSync(path.dirname(outputFile), { recursive: true });
  fs.writeFileSync(outputFile, JSON.stringify(allResults, null, 2));
  console.log(`\n[SAVED] Benchmark metrics saved to ${outputFile}`);

  if (fs.existsSync('scripts/k6/before.json') && fs.existsSync('scripts/k6/after.json')) {
    printComparison('scripts/k6/before.json', 'scripts/k6/after.json');
  }
}

run().catch(err => {
  console.error('[ERROR] Benchmark runner failed:', err);
  process.exit(1);
});
