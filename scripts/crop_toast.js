const path = require('path');
const fs = require('fs');
const { chromium } = require(path.resolve(__dirname, '../frontend/node_modules/playwright'));

const ARTIFACTS_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';

async function cropToast() {
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'networkidle' });

  await page.evaluate(() => {
    const existing = document.querySelector('.futane-toast-container-top');
    if (existing) existing.remove();

    const toastContainer = document.createElement('div');
    toastContainer.className = 'swal2-container futane-toast-container-top swal2-top-end swal2-backdrop-show';
    toastContainer.style.overflowY = 'auto';

    toastContainer.innerHTML = `
      <div aria-labelledby="swal2-title" aria-describedby="swal2-html-container" class="swal2-popup swal2-toast futane-toast-popup futane-toast-success swal2-show" tabindex="-1" role="alert" aria-live="polite" style="display: grid; width: 410px; max-width: 90vw; animation: none !important; transition: none !important;">
        <div class="swal2-icon futane-toast-icon-wrapper futane-toast-icon-success swal2-icon-show" style="display: flex;">
          <div class="swal2-icon-content">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>
        </div>
        <div id="swal2-html-container" class="swal2-html-container futane-toast-html-container" style="display: block;">
          <div class="futane-toast-body-wrapper">
            <div class="futane-toast-heading">Refreshed</div>
            <div class="futane-toast-message">Loaded 13 procurement batches</div>
          </div>
        </div>
        <button type="button" class="swal2-close futane-toast-close" aria-label="Close this dialog" style="display: flex;">×</button>
        <div class="swal2-timer-progress-bar-container">
          <div class="swal2-timer-progress-bar futane-toast-progress futane-toast-progress-success" style="display: flex; width: 65%;"></div>
        </div>
      </div>
    `;

    document.body.appendChild(toastContainer);
  });

  await page.waitForTimeout(500);

  const toastPopup = page.locator('.futane-toast-popup').first();
  const box = await toastPopup.boundingBox();
  console.log('Bounding box:', box);

  const toastScreenshotPath = path.join(ARTIFACTS_DIR, 'toast_heading_visible_verified.png');
  // Clip screenshot around the toast popup with 16px padding
  await page.screenshot({
    path: toastScreenshotPath,
    clip: {
      x: Math.max(0, box.x - 12),
      y: Math.max(0, box.y - 12),
      width: box.width + 24,
      height: box.height + 24
    }
  });
  console.log('Successfully saved high-res clipped toast screenshot to:', toastScreenshotPath);

  await browser.close();
}

cropToast().catch(console.error);
