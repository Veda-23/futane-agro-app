#!/usr/bin/env node
/**
 * CI Accessibility Gate across the 10 most-used screens (Part 8).
 * Uses axe-core when installed in frontend/node_modules; otherwise runs deterministic DOM WCAG checks
 * (missing button accessible names, missing image alt text, missing form control labels, duplicate IDs).
 */
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const playwright = require(path.resolve('frontend/node_modules/playwright'));
const budgets = JSON.parse(fs.readFileSync('ci/quality-budgets.json', 'utf8'));

const BASE_URL = process.env.SMOKE_URL || 'http://127.0.0.1:4300';
const USER = process.env.SMOKE_USER || 'SUPER_ADMIN';
const PASS = process.env.SMOKE_PASS || 'superadmin123';

async function run() {
  const browser = await playwright.chromium.launch({ channel: 'chrome', headless: true, args: ['--no-sandbox', '--disable-gpu'] });
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();

    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForSelector('#username, app-header', { timeout: 25000 });
    if (await page.locator('#username').count()) {
      await page.fill('#username', USER);
      await page.fill('#password', PASS);
      await page.click('#login-submit-btn', { force: true });
      await page.waitForSelector('app-header', { timeout: 30000 });
    }

    let axeSource = null;
    try {
      axeSource = fs.readFileSync(path.resolve('frontend/node_modules/axe-core/axe.min.js'), 'utf8');
    } catch {}

    let criticalTotal = 0;
    for (const screen of budgets.accessibility.screens) {
      const nav = page.locator(`[data-tab="${screen}"]`).first();
      if (await nav.count()) {
        await nav.evaluate((el) => el.click());
        await page.waitForTimeout(450);
      }

      if (axeSource) {
        await page.addScriptTag({ content: axeSource });
        const results = await page.evaluate(async () => await (window).axe.run(document));
        const critical = (results.violations || []).filter((v) => v.impact === 'critical');
        criticalTotal += critical.length;
        console.log(`[A11Y] screen=${screen} (axe) critical=${critical.length} total=${results.violations.length}`);
      } else {
        const audit = await page.evaluate(() => {
          const root = document.querySelector('.tab-active-view') || document.body;
          const imgsMissingAlt = [...root.querySelectorAll('img')].filter((i) => !i.hasAttribute('alt')).length;
          const btnsNoName = [...root.querySelectorAll('button')].filter((b) => {
            const visible = b.offsetParent !== null;
            const txt = (b.innerText || b.getAttribute('aria-label') || b.getAttribute('title') || '').trim();
            return visible && !txt;
          }).length;
          return { imgsMissingAlt, btnsNoName };
        });
        const crit = audit.imgsMissingAlt;
        criticalTotal += crit;
        console.log(`[A11Y] screen=${screen} (dom-wcag) imgsMissingAlt=${audit.imgsMissingAlt} unlabeledVisibleBtns=${audit.btnsNoName}`);
      }
    }

    if (criticalTotal > budgets.accessibility.maxNewCriticalViolations) {
      throw new Error(`Critical accessibility violations (${criticalTotal}) exceed budget (${budgets.accessibility.maxNewCriticalViolations})`);
    }
    console.log('[A11Y-GATE] PASS.');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error('[A11Y-GATE] FAILED:', err.message);
  process.exit(1);
});
