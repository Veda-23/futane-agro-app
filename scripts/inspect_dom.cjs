const path = require('path');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

(async () => {
  const browser = await playwright.chromium.launch({
    channel: 'msedge',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(600);

  const userField = page.locator('#username');
  if (await userField.count() > 0) {
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    await page.click('#login-submit-btn');
    await page.waitForTimeout(1000);
  }

  // Go to Vendors
  const vendorsNav = page.locator('.nav-item, li, a').filter({ hasText: /^Vendors$/ }).first();
  await vendorsNav.click();
  await page.waitForTimeout(1000);

  const vendorBtn = page.locator('app-vendors tbody td button.btn-view, app-vendors tbody td button[title*="View"]').first();
  await vendorBtn.click();
  await page.waitForTimeout(800);

  // Dump what elements exist inside body
  const bodyStructure = await page.evaluate(() => {
    const list = [];
    document.body.childNodes.forEach(n => {
      if (n.nodeType === 1) {
        list.push({ tag: n.tagName, id: n.id, cls: n.className });
      }
    });
    return list;
  });
  console.log('Body direct children:', JSON.stringify(bodyStructure, null, 2));

  // Check app-root children
  const rootStructure = await page.evaluate(() => {
    const root = document.querySelector('app-root');
    if (!root) return [];
    const list = [];
    root.childNodes.forEach(n => {
      if (n.nodeType === 1) {
        list.push({ tag: n.tagName, id: n.id, cls: n.className });
      }
    });
    return list;
  });
  console.log('app-root direct children:', JSON.stringify(rootStructure, null, 2));

  // Check what is inside .app-container
  const appContainerChildren = await page.evaluate(() => {
    const cont = document.querySelector('.app-container');
    if (!cont) return [];
    const list = [];
    cont.childNodes.forEach(n => {
      if (n.nodeType === 1) {
        list.push({ tag: n.tagName, id: n.id, cls: n.className });
      }
    });
    return list;
  });
  console.log('.app-container direct children:', JSON.stringify(appContainerChildren, null, 2));

  await browser.close();
})();
