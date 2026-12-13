import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = __ENV.K6_BASE_URL || 'http://127.0.0.1:8081';
const USER = __ENV.K6_USER || 'SUPER_ADMIN';
const PASS = __ENV.K6_PASS || 'superadmin123';

export const options = {
  stages: [
    { duration: '2m', target: 10 },
    { duration: '2m', target: 50 },
    { duration: '2m', target: 100 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<800'],
    http_req_failed: ['rate<0.01'],
  },
};

export function setup() {
  const res = http.post(`${BASE}/api/users/login`, JSON.stringify({ username: USER, password: PASS }), {
    headers: { 'Content-Type': 'application/json' },
  });
  check(res, { 'login 200': (r) => r.status === 200 });
  return { token: res.json('token') };
}

export default function (data) {
  const headers = { Authorization: `Bearer ${data.token}`, 'Content-Type': 'application/json' };
  const gets = [
    `${BASE}/api/dashboard/stats`,
    `${BASE}/api/dashboard/truth-summary`,
    `${BASE}/api/sales?page=0&size=25`,
    `${BASE}/api/invoices?page=0&size=25`,
    `${BASE}/api/parties?search=agro&page=0&size=25`,
    `${BASE}/api/audit-logs?page=0&size=25`,
    `${BASE}/api/bi/owner?fromDate=2024-04-01&toDate=2026-12-31`,
    `${BASE}/api/sales/export`,
  ];
  for (const url of gets) {
    const r = http.get(url, { headers });
    check(r, { 'GET ok': (res) => res.status === 200 });
  }
  sleep(0.5);
}
