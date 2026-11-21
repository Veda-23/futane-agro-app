import http from 'http';

function measureRequest(path, token = null) {
  return new Promise((resolve) => {
    const start = performance.now();
    const headers = { 'Accept': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const req = http.get(`http://127.0.0.1:4300${path}`, { headers }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        const duration = Math.round((performance.now() - start) * 10) / 10;
        let count = null;
        try {
          const parsed = JSON.parse(data);
          count = Array.isArray(parsed) ? parsed.length : (parsed.totalElements ?? Object.keys(parsed).length);
        } catch (e) {}
        resolve({ path, status: res.statusCode, durationMs: duration, count });
      });
    });

    req.on('error', (err) => {
      resolve({ path, status: 'ERROR', error: err.message });
    });
  });
}

function login() {
  return new Promise((resolve) => {
    const postData = JSON.stringify({ username: 'SUPER_ADMIN', password: 'superadmin123' });
    const req = http.request('http://127.0.0.1:4300/api/users/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    }, res => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', async () => {
        const json = JSON.parse(data);
        if (json.tempOtp) {
          // verify OTP
          const vData = JSON.stringify({ username: json.username, otp: json.tempOtp });
          const vReq = http.request('http://127.0.0.1:4300/api/users/login/verify', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(vData)
            }
          }, vRes => {
            let vBody = '';
            vRes.on('data', c => vBody += c);
            vRes.on('end', () => resolve(JSON.parse(vBody).token));
          });
          vReq.write(vData);
          vReq.end();
        } else {
          resolve(json.token);
        }
      });
    });
    req.write(postData);
    req.end();
  });
}

async function run() {
  console.log('--- Logging In ---');
  const token = await login();
  console.log('Login token acquired:', !!token);

  const endpoints = [
    '/api/dashboard/stats',
    '/api/dashboard/charts',
    '/api/sales',
    '/api/ppd',
    '/api/ppm',
    '/api/inventory',
    '/api/machines',
    '/api/raw-materials',
    '/api/vendors',
    '/api/dispatches',
    '/api/transports',
    '/api/drivers',
    '/api/parties',
    '/api/payments',
    '/api/invoices',
    '/api/bank-transactions',
    '/api/expenses',
    '/api/salaries',
    '/api/employees',
    '/api/settings'
  ];

  console.log('\n--- Benchmarking All 20 Primary Module REST Endpoints ---');
  for (const ep of endpoints) {
    const res = await measureRequest(ep, token);
    console.log(`[${res.status}] ${ep.padEnd(22)} : ${res.durationMs}ms (records: ${res.count})`);
  }
}

run();
