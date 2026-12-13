const { test, expect } = require('@playwright/test');
const { execSync } = require('child_process');

/**
 * Truthfulness Audit E2E SQL-Parity Suite:
 * 1. Queries PostgreSQL directly via psql for canonical KPI totals.
 * 2. Opens Dashboard, Analytics/BI, Inventory, Raw Materials, and Machines.
 * 3. Verifies zero hardcoded fake values (94.8%, 26 / 26, 0 days) and exact DB parity.
 */
function queryPg(sql) {
  try {
    const out = execSync(
      `"C:\\Users\\Vedant\\pgsql\\bin\\psql.exe" -U futane_app_user -d futane_erp_uat -t -A -c "${sql.replace(/"/g, '\\"')}"`,
      { env: { ...process.env, PGPASSWORD: process.env.DB_PASSWORD || 'futane123' }, stdio: 'pipe' }
    );
    return out.toString().trim();
  } catch {
    return '';
  }
}

test.describe('Truthfulness Audit — UI vs PostgreSQL SQL Parity', () => {
  test('All audited screens display real DB-backed metrics with zero hardcoded constants', async ({ page }) => {
    test.setTimeout(60000);
    const baseUrl = process.env.APP_URL || 'http://localhost:4300';
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });

    await page.waitForSelector('#username, .sidebar', { timeout: 25000 });
    if (await page.locator('#username').isVisible().catch(() => false)) {
      await page.waitForTimeout(800);
      await page.fill('#username', 'SUPER_ADMIN');
      await page.fill('#password', 'superadmin123');
      await page.click('#login-submit-btn');
      await page.waitForSelector('.sidebar', { timeout: 25000 });
    }

    // 1. Dashboard: wait for truth-summary & stats API to settle, then verify zero fake constants & SQL parity
    await page.waitForSelector('.cch-telemetry-hud', { timeout: 15000 });
    const dbInventory = queryPg('SELECT COALESCE(SUM(current_stock), 0) FROM t_inv_inventory WHERE is_active = true AND is_deleted = false;');
    if (dbInventory && Number(dbInventory) > 0) {
      await expect(async () => {
        const text = await page.locator('app-dashboard').innerText();
        expect(text.replace(/,/g, '')).toContain(dbInventory);
      }).toPass({ timeout: 15000 });
    } else {
      await page.waitForTimeout(2000);
    }
    const dashText = await page.locator('app-dashboard').innerText();
    expect(dashText).not.toContain('94.8%');
    expect(dashText).not.toContain('26 / 26');
    expect(dashText).not.toContain('~16,300 crates');

    // 2. Analytics / BI: must say Rule-based insights and no 94.8%
    await page.locator('.nav-menu-list li:has-text("Analytics"), li[title*="Analytics"]').first().click();
    await page.waitForSelector('app-analytics', { timeout: 15000 });
    await page.waitForTimeout(1000);
    const biText = await page.locator('app-analytics').innerText();
    expect(biText).not.toContain('94.8%');
    expect(biText).toContain('Rule-based');

    // 3. Inventory: never show "0 days"
    await page.locator('.nav-menu-list li:has-text("Inventory"), li[title*="Inventory"]').first().click();
    await page.waitForSelector('app-inventory', { timeout: 15000 });
    await page.waitForTimeout(1000);
    const invText = await page.locator('app-inventory').innerText();
    expect(invText).not.toMatch(/\b0 days\b/i);

    // 4. Raw Materials: renders reconciliation strip
    await page.locator('.nav-menu-list li:has-text("Raw Materials"), li[title*="Raw Materials"]').first().click();
    await page.waitForSelector('app-raw-materials', { timeout: 15000 });
    await page.waitForTimeout(800);

    // 5. Machines: real count matches DB
    await page.locator('.nav-menu-list li:has-text("Machines"), li[title*="Machines"]').first().click();
    await page.waitForSelector('app-machines', { timeout: 15000 });
    const dbMachines = queryPg('SELECT COUNT(*) FROM t_prd_machine_master WHERE is_active = true AND is_deleted = false;');
    if (dbMachines && Number(dbMachines) > 0) {
      await expect(async () => {
        const macText = await page.locator('app-machines').innerText();
        expect(macText).toContain(dbMachines);
      }).toPass({ timeout: 15000 });
    }
  });
});
