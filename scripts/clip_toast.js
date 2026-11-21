const path = require('path');
const { chromium } = require(path.resolve(__dirname, '../frontend/node_modules/playwright'));

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    const toast = document.createElement('div');
    toast.className = 'swal2-container futane-toast-container-top swal2-top-end swal2-backdrop-show';
    toast.innerHTML = `
      <div class="swal2-popup swal2-toast futane-toast-popup futane-toast-success swal2-show" style="display: grid; width: 410px;">
        <div class="swal2-icon futane-toast-icon-wrapper futane-toast-icon-success" style="display: flex;">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
        </div>
        <div class="swal2-html-container futane-toast-html-container" style="display: block;">
          <div class="futane-toast-body-wrapper">
            <div class="futane-toast-heading">Refreshed</div>
            <div class="futane-toast-message">Loaded 13 procurement batches</div>
          </div>
        </div>
        <button class="swal2-close futane-toast-close" style="display: flex;">×</button>
      </div>
    `;
    document.body.appendChild(toast);
  });
  await page.waitForTimeout(300);
  const outPath = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d/toast_heading_visible_verified.png';
  await page.screenshot({
    path: outPath,
    clip: { x: 1045, y: 70, width: 380, height: 95 }
  });
  console.log('Saved clipped screenshot to:', outPath);
  await browser.close();
})();
