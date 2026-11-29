import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Trend, Rate } from 'k6/metrics';

// Custom Metrics
export const reportsTrend = new Trend('trend_reports_run');
export const auditLogTrend = new Trend('trend_audit_log_filter');
export const partySearchTrend = new Trend('trend_party_search');
export const invoiceSearchTrend = new Trend('trend_invoice_search');
export const paymentCreateTrend = new Trend('trend_payment_create');
export const excelExportTrend = new Trend('trend_excel_export');
export const dashboardStatsTrend = new Trend('trend_dashboard_stats');
export const errorRate = new Rate('custom_error_rate');

// Test Configuration: 10, 50, 100 VUs stages (2 min each or configurable duration)
const STAGE_DURATION = __ENV.STAGE_DURATION || '2m';

export const options = {
  stages: [
    { duration: STAGE_DURATION, target: 10 },   // 10 VUs
    { duration: STAGE_DURATION, target: 50 },   // 50 VUs
    { duration: STAGE_DURATION, target: 100 },  // 100 VUs
    { duration: '30s', target: 0 },             // Ramp down
  ],
  thresholds: {
    'http_req_duration': ['p(95)<800'],
    'custom_error_rate': ['rate<0.01'],
    'trend_reports_run': ['p(95)<1000'],
    'trend_audit_log_filter': ['p(95)<400'],
    'trend_party_search': ['p(95)<300'],
    'trend_invoice_search': ['p(95)<300'],
    'trend_excel_export': ['p(95)<1500'],
  },
};

const BASE_URL = __ENV.API_BASE_URL || 'http://localhost:8081';
const USERNAME = __ENV.ERP_USER || 'ADMIN';
const PASSWORD = __ENV.ERP_PASS || 'admin123';

export function setup() {
  const loginRes = http.post(`${BASE_URL}/api/users/login`, JSON.stringify({
    username: USERNAME,
    password: PASSWORD
  }), {
    headers: { 'Content-Type': 'application/json' },
  });

  check(loginRes, {
    'login status is 200': (r) => r.status === 200,
    'jwt token present': (r) => !!(r.json().token || r.json().jwt),
  });

  const body = loginRes.json();
  return { token: body.token || body.jwt };
}

export default function (data) {
  const authHeaders = {
    'Authorization': `Bearer ${data.token}`,
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };

  group('1. Reports Run (Largest Range 3-Years)', () => {
    const res = http.get(`${BASE_URL}/api/reports/tally-xml?fromDate=2023-01-01&toDate=2026-12-31`, { headers: authHeaders });
    reportsTrend.add(res.timings.duration);
    if (!check(res, { 'reports 200': (r) => r.status === 200 })) errorRate.add(1);
  });

  group('2. Audit Log with Filters & Keyset', () => {
    const res = http.get(`${BASE_URL}/api/audit-logs?page=0&size=25`, { headers: authHeaders });
    auditLogTrend.add(res.timings.duration);
    if (!check(res, { 'audit log 200': (r) => r.status === 200 })) errorRate.add(1);
  });

  group('3. ILIKE Trigram Searches (Parties & Invoices)', () => {
    const ptyRes = http.get(`${BASE_URL}/api/parties/search?query=Client`, { headers: authHeaders });
    partySearchTrend.add(ptyRes.timings.duration);
    if (!check(ptyRes, { 'party search 200': (r) => r.status === 200 })) errorRate.add(1);

    const invRes = http.get(`${BASE_URL}/api/invoices/search?query=INV-DIAG`, { headers: authHeaders });
    invoiceSearchTrend.add(invRes.timings.duration);
    if (!check(invRes, { 'invoice search 200': (r) => r.status === 200 })) errorRate.add(1);
  });

  group('4. Payment Transaction Creation', () => {
    const payload = JSON.stringify({
      amountReceived: 2500.00,
      paymentMode: 'NEFT',
      paymentDate: new Date().toISOString().split('T')[0],
      party: { id: 'diag-pty-000000000000000000000000001' }
    });
    const res = http.post(`${BASE_URL}/api/payments`, payload, { headers: authHeaders });
    paymentCreateTrend.add(res.timings.duration);
    if (!check(res, { 'payment create 200': (r) => r.status === 200 })) errorRate.add(1);
  });

  group('5. Streaming Excel Export (SXSSFWorkbook)', () => {
    const res = http.get(`${BASE_URL}/api/sales/export/excel`, { headers: { 'Authorization': `Bearer ${data.token}` } });
    excelExportTrend.add(res.timings.duration);
    if (!check(res, { 'excel export 200': (r) => r.status === 200 })) errorRate.add(1);
  });

  sleep(0.5);
}
