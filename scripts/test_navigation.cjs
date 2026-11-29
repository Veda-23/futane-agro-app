const path = require('path');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

(async () => {
  const browser = await playwright.chromium.launch({
    channel: 'msedge',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  console.log('Navigating to http://127.0.0.1:4300 with waitUntil: commit...');
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'commit', timeout: 10000 });
  console.log('Navigated!');
  
  await page.waitForSelector('#username, li[data-tab="dispatch"]', { timeout: 10000 });
  console.log('Page loaded selector!');
  
  const userField = page.locator('#username');
  if (await userField.count() > 0) {
    console.log('Filling login credentials...');
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    await page.click('button.cta-primary-btn');
    console.log('Submitted login, waiting for sidebar...');
    await page.waitForSelector('li[data-tab="dispatch"]', { timeout: 35000 });
    console.log('Logged in successfully!');
  }

  // Go to Dispatch
  console.log('Opening Dispatch...');
  await page.click('li[data-tab="dispatch"]');
  await page.waitForTimeout(1000);

  // Take screenshot of dispatch screen
  await page.screenshot({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/verified_screen_dispatch.png' });
  console.log('Saved verified_screen_dispatch.png');

  // Open pop card
  const rowBtn = page.locator('app-dispatch tbody td button').first();
  if (await rowBtn.count() > 0) {
    console.log('Clicking row button to open pop card...');
    await rowBtn.click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/verified_popcard_dispatch.png' });
    console.log('Saved verified_popcard_dispatch.png');

    // Emulate print
    await page.emulateMedia({ media: 'print' });
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/verified_print_dispatch.png', fullPage: true });
    await page.pdf({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/verified_print_dispatch.pdf', format: 'A4', printBackground: true });
    console.log('Saved verified_print_dispatch.png & pdf');
    await page.emulateMedia({ media: 'screen' });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(600);
  } else {
    console.log('No row button in Dispatch table');
  }

  // Go to Vendors
  console.log('Opening Vendors...');
  await page.click('li[data-tab="vendors"]');
  await page.waitForTimeout(1000);

  await page.screenshot({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/verified_screen_vendors.png' });
  console.log('Saved verified_screen_vendors.png');

  const vBtn = page.locator('app-vendors tbody td button').first();
  if (await vBtn.count() > 0) {
    console.log('Clicking vendor row button to open pop card...');
    await vBtn.click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/verified_popcard_vendors.png' });
    console.log('Saved verified_popcard_vendors.png');

    // Emulate print
    await page.emulateMedia({ media: 'print' });
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/verified_print_vendors.png', fullPage: true });
    await page.pdf({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/verified_print_vendors.pdf', format: 'A4', printBackground: true });
    console.log('Saved verified_print_vendors.png & pdf');
    await page.emulateMedia({ media: 'screen' });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(600);
  }

  // Go to Transports
  console.log('Opening Transports...');
  await page.click('li[data-tab="transports"]');
  await page.waitForTimeout(1000);

  const tBtn = page.locator('app-transports tbody td button').first();
  if (await tBtn.count() > 0) {
    console.log('Clicking transports row button to open pop card...');
    await tBtn.click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/verified_popcard_transports.png' });
    console.log('Saved verified_popcard_transports.png');

    // Emulate print
    await page.emulateMedia({ media: 'print' });
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/verified_print_transports.png', fullPage: true });
    await page.pdf({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/verified_print_transports.pdf', format: 'A4', printBackground: true });
    console.log('Saved verified_print_transports.png & pdf');
    await page.emulateMedia({ media: 'screen' });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(600);
  }

  // Go to Raw Materials
  console.log('Opening Raw Materials...');
  await page.click('li[data-tab="raw-materials"]');
  await page.waitForTimeout(1000);

  const rmBtn = page.locator('app-raw-materials tbody td button').first();
  if (await rmBtn.count() > 0) {
    console.log('Clicking raw materials row button to open pop card...');
    await rmBtn.click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/verified_popcard_raw-materials.png' });
    console.log('Saved verified_popcard_raw-materials.png');

    // Emulate print
    await page.emulateMedia({ media: 'print' });
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/verified_print_raw-materials.png', fullPage: true });
    await page.pdf({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/verified_print_raw-materials.pdf', format: 'A4', printBackground: true });
    console.log('Saved verified_print_raw-materials.png & pdf');
    await page.emulateMedia({ media: 'screen' });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(600);
  }

  console.log('ALL VERIFICATIONS FINISHED SUCCESSFULLY!');
  await browser.close();
})();
