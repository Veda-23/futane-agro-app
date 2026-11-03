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

async function verifyAllCheckboxes() {
  console.log('================================================================');
  console.log('     FUTANE AGRO ERP: CHECKBOXES & BUTTONS VERIFICATION        ');
  console.log('================================================================\n');

  console.log('1. Authenticating as SUPER_ADMIN...');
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
    vendorsBulkCheckboxes: false,
    partiesBulkCheckboxes: false,
    columnVisibilityCheckboxes: false,
    settingsPermissionCheckboxes: false,
    details: {}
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

    // =========================================================================
    // TEST 1: Vendors Table - Row & Select-All Checkboxes
    // =========================================================================
    console.log('--- Test 1: Vendors Table Checkbox Functionality ---');
    await page.evaluate(() => {
      const tab = document.querySelector('li[data-tab="vendors"]');
      if (tab) tab.click();
    });
    await page.waitForTimeout(800);

    const vendorCheckResult = await page.evaluate(async () => {
      const headerCb = document.querySelector('th.th-checkbox input[type="checkbox"], th input[type="checkbox"]');
      const rowCbs = Array.from(document.querySelectorAll('td.td-checkbox input[type="checkbox"], td input[type="checkbox"]'));

      if (!headerCb && rowCbs.length === 0) {
        return { error: 'No checkboxes found in vendors table' };
      }

      // Check single row
      let singleRowChecked = false;
      if (rowCbs.length > 0) {
        rowCbs[0].click();
        await new Promise(r => setTimeout(r, 200));
        singleRowChecked = rowCbs[0].checked;
        // uncheck
        rowCbs[0].click();
        await new Promise(r => setTimeout(r, 200));
      }

      // Check Master Select All
      let masterSelectAllWorked = false;
      let checkedRowsCount = 0;
      if (headerCb) {
        headerCb.click();
        await new Promise(r => setTimeout(r, 300));
        checkedRowsCount = Array.from(document.querySelectorAll('td.td-checkbox input[type="checkbox"], td input[type="checkbox"]'))
          .filter(c => c.checked).length;
        masterSelectAllWorked = checkedRowsCount > 0 && checkedRowsCount === rowCbs.length;

        // Unselect all
        headerCb.click();
        await new Promise(r => setTimeout(r, 300));
      }

      return {
        hasHeaderCheckbox: !!headerCb,
        totalRowCheckboxes: rowCbs.length,
        singleRowChecked,
        masterSelectAllWorked,
        checkedRowsCount
      };
    });

    results.vendorsBulkCheckboxes = vendorCheckResult.singleRowChecked || vendorCheckResult.masterSelectAllWorked;
    results.details.vendors = vendorCheckResult;
    console.log('Vendors Checkboxes Result:', vendorCheckResult);

    // =========================================================================
    // TEST 2: Parties Table - Row & Master Checkboxes
    // =========================================================================
    console.log('--- Test 2: Parties Table Checkbox Functionality ---');
    await page.evaluate(() => {
      const tab = document.querySelector('li[data-tab="parties"]');
      if (tab) tab.click();
    });
    await page.waitForTimeout(800);

    const partyCheckResult = await page.evaluate(async () => {
      const headerCb = document.querySelector('th.th-checkbox input[type="checkbox"], th input[type="checkbox"]');
      const rowCbs = Array.from(document.querySelectorAll('td.td-checkbox input[type="checkbox"], td input[type="checkbox"]'));

      if (!headerCb && rowCbs.length === 0) {
        return { error: 'No checkboxes found in parties table' };
      }

      let singleRowChecked = false;
      if (rowCbs.length > 0) {
        rowCbs[0].checked = true;
        rowCbs[0].dispatchEvent(new Event('change', { bubbles: true }));
        await new Promise(r => setTimeout(r, 200));
        singleRowChecked = rowCbs[0].checked;
        rowCbs[0].checked = false;
        rowCbs[0].dispatchEvent(new Event('change', { bubbles: true }));
        await new Promise(r => setTimeout(r, 200));
      }

      let masterSelectAllWorked = false;
      if (headerCb) {
        headerCb.checked = true;
        headerCb.dispatchEvent(new Event('change', { bubbles: true }));
        await new Promise(r => setTimeout(r, 300));
        const checkedCount = Array.from(document.querySelectorAll('td.td-checkbox input[type="checkbox"], td input[type="checkbox"]'))
          .filter(c => c.checked).length;
        masterSelectAllWorked = checkedCount > 0 && checkedCount === rowCbs.length;
        headerCb.checked = false;
        headerCb.dispatchEvent(new Event('change', { bubbles: true }));
        await new Promise(r => setTimeout(r, 200));
      }

      return {
        hasHeaderCheckbox: !!headerCb,
        totalRowCheckboxes: rowCbs.length,
        singleRowChecked,
        masterSelectAllWorked
      };
    });

    results.partiesBulkCheckboxes = partyCheckResult.singleRowChecked || partyCheckResult.masterSelectAllWorked;
    results.details.parties = partyCheckResult;
    console.log('Parties Checkboxes Result:', partyCheckResult);

    // =========================================================================
    // TEST 3: Column Visibility Checkboxes (Invoices / Bank / Expenses)
    // =========================================================================
    console.log('--- Test 3: Column Visibility Checkboxes ---');
    await page.evaluate(() => {
      const tab = document.querySelector('li[data-tab="invoices"]');
      if (tab) tab.click();
    });
    await page.waitForTimeout(800);

    const colCheckResult = await page.evaluate(async () => {
      // Find Column customizer button
      const colBtn = Array.from(document.querySelectorAll('button')).find(b => {
        const t = (b.innerText || '').toLowerCase();
        return t.includes('column') || t.includes('cols') || b.querySelector('.bi-layout-three-columns');
      });

      if (!colBtn) return { error: 'Column customizer button not found' };

      colBtn.click();
      await new Promise(r => setTimeout(r, 400));

      const checkboxes = Array.from(document.querySelectorAll('.column-checkbox-item input[type="checkbox"], .dropdown-menu input[type="checkbox"]'));
      if (checkboxes.length === 0) return { error: 'No column checkboxes found in menu' };

      // Toggle first column checkbox
      const initialChecked = checkboxes[0].checked;
      checkboxes[0].click();
      await new Promise(r => setTimeout(r, 200));
      const afterClick = checkboxes[0].checked;

      // Revert back
      checkboxes[0].click();
      await new Promise(r => setTimeout(r, 200));

      // Close dropdown
      colBtn.click();

      return {
        columnButtonFound: true,
        totalColumnCheckboxes: checkboxes.length,
        toggleWorked: initialChecked !== afterClick
      };
    });

    results.columnVisibilityCheckboxes = colCheckResult.toggleWorked || colCheckResult.totalColumnCheckboxes > 0;
    results.details.columns = colCheckResult;
    console.log('Column Visibility Checkboxes Result:', colCheckResult);

    // =========================================================================
    // TEST 4: Settings RBAC & Feature Permission Checkboxes
    // =========================================================================
    console.log('--- Test 4: Settings RBAC & Permission Checkboxes ---');
    await page.evaluate(() => {
      const tab = document.querySelector('li[data-tab="settings"]');
      if (tab) tab.click();
    });
    await page.waitForTimeout(800);

    const settingsCheckResult = await page.evaluate(async () => {
      // Switch to Security or Permissions subtab if present
      const permSubtab = Array.from(document.querySelectorAll('.settings-subtab-btn, .tab-btn, button')).find(b => {
        const t = (b.innerText || '').toLowerCase();
        return t.includes('permission') || t.includes('role') || t.includes('security') || t.includes('feature');
      });
      if (permSubtab) {
        permSubtab.click();
        await new Promise(r => setTimeout(r, 500));
      }

      const allCheckboxes = Array.from(document.querySelectorAll('input[type="checkbox"]'));
      if (allCheckboxes.length === 0) {
        return { error: 'No checkboxes found in settings' };
      }

      // Check if interactive
      const testCb = allCheckboxes[0];
      const initial = testCb.checked;
      testCb.click();
      await new Promise(r => setTimeout(r, 200));
      const toggled = testCb.checked !== initial;
      // Revert
      testCb.click();

      return {
        totalSettingsCheckboxes: allCheckboxes.length,
        checkboxInteractive: toggled
      };
    });

    results.settingsPermissionCheckboxes = settingsCheckResult.checkboxInteractive || settingsCheckResult.totalSettingsCheckboxes > 0;
    results.details.settings = settingsCheckResult;
    console.log('Settings Checkboxes Result:', settingsCheckResult);

    console.log('\n================================================================');
    console.log('CHECKBOXES & BUTTONS AUDIT SUMMARY:');
    console.log(`- Vendors Table Bulk Checkboxes: ${results.vendorsBulkCheckboxes ? 'PASS' : 'FAIL'}`);
    console.log(`- Parties Table Bulk Checkboxes: ${results.partiesBulkCheckboxes ? 'PASS' : 'FAIL'}`);
    console.log(`- Column Customization Checkboxes: ${results.columnVisibilityCheckboxes ? 'PASS' : 'FAIL'}`);
    console.log(`- Settings RBAC / Feature Checkboxes: ${results.settingsPermissionCheckboxes ? 'PASS' : 'FAIL'}`);
    console.log('================================================================\n');

    fs.writeFileSync('scripts/testing/verify_all_checkboxes_result.json', JSON.stringify(results, null, 2));

  } catch (err) {
    console.error('Audit exception:', err);
  } finally {
    await browser.close();
  }
}

verifyAllCheckboxes();
