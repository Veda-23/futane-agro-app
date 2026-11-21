const http = require('http');
const { chromium } = require('../../frontend/node_modules/playwright');

function httpPost(urlPath, body) {
  return new Promise((resolve, reject) => {
    const dataStr = JSON.stringify(body);
    const req = http.request(`http://127.0.0.1:4300${urlPath}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(dataStr)
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    });
    req.on('error', reject);
    req.write(dataStr);
    req.end();
  });
}

async function debugTabs() {
  const auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript((a) => {
    localStorage.setItem('user', JSON.stringify(a));
    localStorage.setItem('jwtToken', a.token || '');
    sessionStorage.setItem('user', JSON.stringify(a));
    sessionStorage.setItem('jwtToken', a.token || '');
    document.cookie = `erp_session_cookie=${a.token || ''}; path=/; SameSite=Strict`;
  }, auth);

  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);

  const testTabs = ['invoices', 'salaries', 'audit-logs'];
  for (const tab of testTabs) {
    console.log(`\n================= DEBUG TAB: ${tab} =================`);
    await page.evaluate((tabId) => {
      const btn = document.querySelector(`[data-tab="${tabId}"]`);
      if (btn) btn.click();
    }, tab);
    await page.waitForTimeout(1000);

    const info = await page.evaluate(() => {
      const allThs = Array.from(document.querySelectorAll('table thead th')).filter(th => {
        return th.offsetParent !== null && th.getBoundingClientRect().height > 0;
      });
      return allThs.map(th => {
        const s = window.getComputedStyle(th);
        return {
          text: th.innerText.trim(),
          tagName: th.tagName,
          className: th.className,
          computedHeight: s.height,
          offsetHeight: th.offsetHeight,
          clientHeight: th.clientHeight,
          padding: s.padding,
          lineHeight: s.lineHeight,
          boxSizing: s.boxSizing,
          color: s.color,
          bgImage: s.backgroundImage,
          bgColor: s.backgroundColor,
          parentClass: th.parentElement ? th.parentElement.className : '',
          tableClass: th.closest('table') ? th.closest('table').className : ''
        };
      });
    });

    console.log(`Visible TH count: ${info.length}`);
    if (info.length > 0) {
      console.log('Sample TH:', JSON.stringify(info[0], null, 2));
      if (info.length > 1) {
        console.log('Sample TH 2:', JSON.stringify(info[1], null, 2));
      }
    }
  }

  await browser.close();
}

debugTabs().catch(console.error);
