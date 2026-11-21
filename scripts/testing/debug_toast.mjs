import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('../../frontend/node_modules/playwright');

async function testToast() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  await page.goto('http://localhost:4300');
  await page.waitForTimeout(2000);
  
  // Click Raw Materials tab
  await page.evaluate(() => {
    const rmTab = document.querySelector('[data-tab="raw-materials"]');
    if (rmTab) rmTab.click();
  });
  await page.waitForTimeout(1500);

  // Click Refresh button on Raw Materials tab to trigger the exact toast!
  const refreshBtn = await page.$('button:has-text("Refresh")');
  if (refreshBtn) {
    await refreshBtn.click();
    console.log('Clicked Refresh button');
  }
  await page.waitForTimeout(500);

  // Inspect the toast in DOM
  const toastInfo = await page.evaluate(() => {
    const popup = document.querySelector('.swal2-popup, .futane-toast-popup');
    if (!popup) return { found: false };
    const htmlCont = popup.querySelector('.futane-toast-html-container, .swal2-html-container');
    const heading = popup.querySelector('.futane-toast-heading');
    const message = popup.querySelector('.futane-toast-message');
    return {
      found: true,
      popupHtml: popup.innerHTML,
      headingText: heading ? heading.innerText : 'NO HEADING ELEM',
      headingStyles: heading ? {
        color: window.getComputedStyle(heading).color,
        display: window.getComputedStyle(heading).display,
        visibility: window.getComputedStyle(heading).visibility,
        opacity: window.getComputedStyle(heading).opacity,
        fontSize: window.getComputedStyle(heading).fontSize,
        height: window.getComputedStyle(heading).height,
        lineHeight: window.getComputedStyle(heading).lineHeight
      } : null,
      messageText: message ? message.innerText : 'NO MESSAGE ELEM'
    };
  });
  console.log('Toast Info:', JSON.stringify(toastInfo, null, 2));

  await page.screenshot({ path: 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/toast_debug.png' });
  await browser.close();
}

testToast().catch(err => {
  console.error(err);
  process.exit(1);
});
