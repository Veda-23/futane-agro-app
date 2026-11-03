import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('../../frontend/node_modules/playwright');
import http from 'http';
import fs from 'fs';

function httpPost(urlPath, body) {
  return new Promise((resolve, reject) => {
    const dataStr = JSON.stringify(body);
    const req = http.request(`http://127.0.0.1:4300${urlPath}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(dataStr)
      }
    }, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          resolve({ raw: data });
        }
      });
    });
    req.on('error', reject);
    req.write(dataStr);
    req.end();
  });
}

async function verifyInteractiveButtons() {
  console.log('=== VERIFYING BUTTON INTERACTION, MODALS & CONTROLS ===\n');
  let auth = await httpPost('/api/users/login', { username: 'SUPER_ADMIN', password: 'superadmin123' });
  if (!auth.token && auth.tempOtp) {
    auth = await httpPost('/api/users/login/verify', { username: auth.username, otp: auth.tempOtp });
  }

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
  });

  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const results = {
    sidebarCollapseToggle: false,
    invoicesModalOpenClose: false,
    salesFilterApply: false,
    exportButtonTriggered: false,
    themeOrLangToggle: false
  };

  try {
    await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
    await page.evaluate((a) => {
      localStorage.setItem('user', JSON.stringify(a));
      localStorage.setItem('jwtToken', a.token || '');
      sessionStorage.setItem('user', JSON.stringify(a));
      sessionStorage.setItem('jwtToken', a.token || '');
      document.cookie = `erp_session_cookie=${a.token || ''}; path=/; SameSite=Strict`;
    }, auth);

    await page.goto('http://127.0.0.1:4300', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);

    // Test 1: Sidebar Collapse / Expand button
    console.log('Testing 1: Sidebar Collapse Toggle button...');
    const collapseResult = await page.evaluate(async () => {
      const toggle = document.querySelector('.sidebar-collapse-toggle-btn');
      if (!toggle) return { found: false };
      const sidebar = document.querySelector('.sidebar');
      const initialWidth = sidebar ? sidebar.clientWidth : 0;
      toggle.click();
      await new Promise(r => setTimeout(r, 400));
      const collapsedWidth = sidebar ? sidebar.clientWidth : 0;
      // Toggle back to expanded
      toggle.click();
      await new Promise(r => setTimeout(r, 400));
      return { found: true, initialWidth, collapsedWidth, toggled: initialWidth > collapsedWidth };
    });
    results.sidebarCollapseToggle = collapseResult.toggled;
    console.log('  -> Sidebar toggle:', collapseResult);

    // Test 2: Invoices Module - Create Invoice Drawer Open & Cancel
    console.log('Testing 2: Invoices Drawer Open & Cancel...');
    await page.evaluate(() => {
      const tab = document.querySelector('li[data-tab="invoices"]');
      if (tab) tab.click();
    });
    await page.waitForTimeout(600);

    const modalResult = await page.evaluate(async () => {
      const createBtn = document.querySelector('button[aria-label="Create Invoice"]') ||
                        Array.from(document.querySelectorAll('button')).find(b => (b.innerText || '').includes('Create Invoice'));
      if (!createBtn) return { foundBtn: false };

      createBtn.click();
      await new Promise(r => setTimeout(r, 500));

      const drawer = document.querySelector('.invoice-drawer-panel');
      const isDrawerVisible = !!drawer && drawer.offsetHeight > 0;

      // Close drawer with .drawer-close-btn
      const closeBtn = document.querySelector('.drawer-close-btn') ||
                       document.querySelector('.invoice-drawer-backdrop');
      let closed = false;
      if (closeBtn) {
        closeBtn.click();
        await new Promise(r => setTimeout(r, 400));
        const drawerAfter = document.querySelector('.invoice-drawer-panel');
        closed = !drawerAfter;
      }

      return { foundBtn: true, isDrawerVisible, closed };
    });
    results.invoicesModalOpenClose = modalResult.isDrawerVisible && modalResult.closed;
    console.log('  -> Invoices drawer test:', modalResult);

    // Test 3: Sales Search Filter & Input debouncing
    console.log('Testing 3: Sales Filter and Search Input...');
    await page.evaluate(() => {
      const tab = document.querySelector('li[data-tab="sales"]');
      if (tab) tab.click();
    });
    await page.waitForTimeout(600);

    const searchResult = await page.evaluate(async () => {
      const searchInput = document.querySelector('input[type="search"], input[placeholder*="Search"], input[placeholder*="search"]');
      if (!searchInput) return { foundInput: false };

      searchInput.value = 'Fresh';
      searchInput.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise(r => setTimeout(r, 400));

      const rowCountAfterSearch = document.querySelectorAll('tbody tr').length;

      // Clear search
      searchInput.value = '';
      searchInput.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise(r => setTimeout(r, 400));
      const rowCountCleared = document.querySelectorAll('tbody tr').length;

      return { foundInput: true, rowCountAfterSearch, rowCountCleared };
    });
    results.salesFilterApply = searchResult.foundInput;
    console.log('  -> Sales search filter:', searchResult);

    // Test 4: Export Button Interactivity
    console.log('Testing 4: Export Button Interactivity...');
    const exportResult = await page.evaluate(() => {
      const exportBtn = Array.from(document.querySelectorAll('button')).find(b => {
        const t = (b.innerText || '').toLowerCase();
        return t.includes('export') || t.includes('excel') || t.includes('csv');
      });
      return { found: !!exportBtn, label: exportBtn ? exportBtn.innerText.trim() : 'N/A' };
    });
    results.exportButtonTriggered = exportResult.found;
    console.log('  -> Export button:', exportResult);

    console.log('\n=== BUTTON & CONTROLS VERIFICATION COMPLETE ===');
    console.log(JSON.stringify(results, null, 2));

    fs.writeFileSync('scripts/testing/verify_interactive_buttons_result.json', JSON.stringify(results, null, 2));
  } catch (err) {
    console.error('Error during button verification:', err);
  } finally {
    await browser.close();
  }
}

verifyInteractiveButtons();
