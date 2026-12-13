import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = __ENV.K6_BASE_URL || 'http://127.0.0.1:8081';
const USER = __ENV.K6_USER || 'SUPER_ADMIN';
const PASS = __ENV.K6_PASS || 'superadmin123';

export const options = {
  vus: 5,
  duration: '20s',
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
  const headers = { Authorization: `Bearer ${data.token}` };
  const endpoints = [
    `${BASE}/actuator/health`,
    `${BASE}/api/dashboard/stats`,
    `${BASE}/api/parties`,
    `${BASE}/api/sales`,
    `${BASE}/api/invoices`,
  ];
  for (const url of endpoints) {
    const r = http.get(url, { headers });
    check(r, { 'status 200': (res) => res.status === 200 });
  }
  sleep(0.5);
}
