const { chromium } = require('../../frontend/node_modules/playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    const user = { username: 'SUPER_ADMIN', name: 'Vedant Mehare', role: 'SUPER_ADMIN', token: 'fake-token' };
    localStorage.setItem('user', JSON.stringify(user));
    localStorage.setItem('jwtToken', 'fake-token');
  });

  await page.goto('http://127.0.0.1:4300/sales', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);

  const inspected = await page.evaluate(() => {
    const results = {};
    const uName = document.querySelector('.user-name');
    if (uName) {
      const c = window.getComputedStyle(uName);
      results.userName = {
        color: c.color,
        fontSize: c.fontSize,
        parentBg: window.getComputedStyle(uName.parentElement).backgroundColor,
        grandParentBg: window.getComputedStyle(uName.parentElement.parentElement).backgroundColor
      };
    }

    const notifBadge = document.querySelector('.notif-badge');
    if (notifBadge) {
      const c = window.getComputedStyle(notifBadge);
      results.notifBadge = {
        color: c.color,
        background: c.backgroundColor,
        parentBg: window.getComputedStyle(notifBadge.parentElement).backgroundColor
      };
    }

    const avatar = document.querySelector('.avatar-initials, .user-avatar');
    if (avatar) {
      const c = window.getComputedStyle(avatar);
      results.avatar = {
        color: c.color,
        background: c.backgroundColor,
        parentBg: window.getComputedStyle(avatar.parentElement).backgroundColor
      };
    }

    // Check table headers
    const ths = Array.from(document.querySelectorAll('table thead th')).map(th => {
      const c = window.getComputedStyle(th);
      return {
        text: th.innerText.trim(),
        textAlign: c.textAlign,
        justifyContent: c.justifyContent
      };
    });
    results.sampleTableHeaders = ths.slice(0, 8);

    return results;
  });

  console.log('Inspected Elements:', JSON.stringify(inspected, null, 2));

  await browser.close();
})();
