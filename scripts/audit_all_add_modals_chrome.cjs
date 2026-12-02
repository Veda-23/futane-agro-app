const path = require('path');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

const ARTIFACT_DIR = 'C:/Users/Vedant/.gemini/antigravity/brain/a07bb350-16bb-49e7-b564-eb2f002fdd0d';

const TABS = [
  'production',
  'inventory',
  'machines',
  'raw-materials',
  'vendors',
  'sales',
  'dispatch',
  'transports',
  'drivers',
  'parties',
  'payments',
  'invoices',
  'bank',
  'expenses',
  'salaries',
  'employees'
];

(async () => {
  const browser = await playwright.chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.goto('http://127.0.0.1:4300', { waitUntil: 'load', timeout: 30000 });
  await page.waitForTimeout(1500);

  if (await page.$('#username')) {
    page.on('response', res => {
      if (res.url().includes('/auth')) console.log('AUTH RESP:', res.status(), res.url());
    });
    await page.fill('#username', 'SUPER_ADMIN');
    await page.fill('#password', 'superadmin123');
    await page.click('#login-submit-btn', { force: true });
    try {
      await page.waitForSelector('.sidebar [data-tab]', { timeout: 30000 });
    } catch (e) {
      console.log('LOGIN TIMEOUT URL:', page.url(), 'BODY:', (await page.innerText('body')).slice(0, 300));
      throw e;
    }
    await page.waitForTimeout(1500);
  }

  const tabsToRun = process.argv.slice(2).length > 0 ? process.argv.slice(2) : TABS;
  const results = [];

  for (const tabId of tabsToRun) {
    try {
      const navItem = page.locator(`.sidebar [data-tab="${tabId}"]`).first();
      if (await navItem.count() === 0) {
        results.push({ tab: tabId, foundBtn: false, error: 'Tab nav item not found' });
        console.log(`${tabId}: Tab nav item not found`);
        continue;
      }
      await navItem.click({ force: true });
      await page.waitForTimeout(1200);
      // Wait for tab content (lazy @defer chunk) to render a primary/action button
      const tag = tabId === 'parties' ? 'app-party' : `app-${tabId}`;
      await page.waitForSelector(`${tag} button`, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(500);

      // Find the primary "+ Add / + Create / + New / + Log" button in the active tab
      const btnInfo = await page.evaluate((hostTag) => {
        document.querySelectorAll('[data-audit-add-btn]').forEach(el => el.removeAttribute('data-audit-add-btn'));
        const main = document.querySelector(hostTag) || document.querySelector('.content-body') || document.body;
        const buttons = Array.from(main.querySelectorAll('button')).filter(b => {
          const r = b.getBoundingClientRect();
          const s = getComputedStyle(b);
          return r.width > 40 && r.height > 20 && s.display !== 'none' && s.visibility !== 'hidden' && !b.disabled;
        });
        // Prefer header primary action buttons
        const isAddBtn = (b) => {
          const txt = (b.textContent || '').trim().replace(/\s+/g, ' ');
          const cls = b.className || '';
          if (/^(Refresh|CSV|Excel|Export|Print|Filters|Columns|Reset|Clear|Daily|Monthly|Collapse)/i.test(txt)) return false;
          if (/filter|pill|tab/i.test(cls) || /\(\d+[,\d]*\+/.test(txt)) return false;
          if (/^(\+|Add|Create|New|Log|Record|Register|Issue|Generate|Pay|Process|Enroll)/i.test(txt)) return true;
          if (cls.includes('btn-header-primary') || cls.includes('btn-add') || cls.includes('btn-create')) return true;
          return false;
        };
        // Score candidates: header buttons in top 260px with + or btn-primary first
        const candidates = buttons.filter(isAddBtn).sort((a, b) => {
          const ra = a.getBoundingClientRect();
          const rb = b.getBoundingClientRect();
          const aTxt = (a.textContent || '');
          const bTxt = (b.textContent || '');
          const aScore = (ra.top < 260 ? 10 : 0) + (aTxt.includes('+') ? 5 : 0) + ((a.className || '').includes('primary') ? 3 : 0);
          const bScore = (rb.top < 260 ? 10 : 0) + (bTxt.includes('+') ? 5 : 0) + ((b.className || '').includes('primary') ? 3 : 0);
          return bScore - aScore;
        });
        if (!candidates.length) {
          return {
            notFound: true,
            allBtns: buttons.slice(0, 12).map(b => ({
              txt: (b.textContent || '').trim().replace(/\s+/g, ' '),
              cls: b.className,
              top: Math.round(b.getBoundingClientRect().top)
            }))
          };
        }
        const target = candidates[0];
        target.setAttribute('data-audit-add-btn', 'true');
        return { text: (target.textContent || '').trim().replace(/\s+/g, ' '), className: target.className };
      }, tag);

      if (!btnInfo || btnInfo.notFound) {
        results.push({ tab: tabId, foundBtn: false, error: 'No Add/Create button found', sampleBtns: btnInfo ? btnInfo.allBtns : [] });
        console.log(`${tabId}: No Add/Create button found`, JSON.stringify(btnInfo ? btnInfo.allBtns : []));
        continue;
      }

      // Trigger click directly in DOM so toast notifications never intercept it
      await page.evaluate(() => {
        const b = document.querySelector('[data-audit-add-btn="true"]');
        if (b) b.click();
      });
      await page.waitForTimeout(800);

      const screenshotPath = path.join(ARTIFACT_DIR, `chrome_add_${tabId}.png`);
      await page.screenshot({ path: screenshotPath });

      const metrics = await page.evaluate(() => {
        // Look for any visible modal dialog, drawer, or overlay child
        const selectors = [
          '[role="dialog"]',
          '[class*="modal-dialog"]',
          '[class*="modal-card"]',
          '[class*="modal-container"]',
          '[class*="drawer-panel"]',
          '[class*="erp-drawer"]',
          '[class*="slide-drawer"]',
          '[class*="sales-drawer"]',
          '[class*="form-modal"]',
          '[class*="modal-overlay"] > div',
          '[class*="modal-backdrop"] > div',
          '[class*="drawer-backdrop"] > div',
          '[class*="drawer-overlay"] > div'
        ].join(', ');

        const all = Array.from(document.querySelectorAll(selectors));
        // Also check any fixed positioned element with width > 280 and height > 200 that isn't sidebar/topbar
        const fixedEls = Array.from(document.querySelectorAll('div, section, form')).filter(el => {
          const s = getComputedStyle(el);
          if (s.position !== 'fixed') return false;
          const r = el.getBoundingClientRect();
          if (r.width >= 1400 && r.height >= 850) return false; // skip full-viewport backdrop itself
          return r.width > 280 && r.height > 200 && s.display !== 'none' && s.visibility !== 'hidden';
        });

        const merged = Array.from(new Set([...all, ...fixedEls]));
        const visible = merged.filter(el => {
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          if (r.width >= 1400 && r.height >= 850) return false;
          return r.width > 280 && r.height > 200 && s.display !== 'none' && s.visibility !== 'hidden';
        });

        // Pick the topmost / innermost dialog card
        const dg = visible.sort((a, b) => {
          const za = parseInt(getComputedStyle(a).zIndex) || 0;
          const zb = parseInt(getComputedStyle(b).zIndex) || 0;
          if (zb !== za) return zb - za;
          return a.getBoundingClientRect().width - b.getBoundingClientRect().width;
        })[0];

        if (!dg) return { foundModal: false };

        const r = dg.getBoundingClientRect();
        const s = getComputedStyle(dg);

        // Find backdrop element (parent or sibling overlay)
        let backdrop = dg.parentElement;
        let bs = backdrop ? getComputedStyle(backdrop) : null;
        if (!bs || (bs.backdropFilter === 'none' && bs.backgroundColor === 'rgba(0, 0, 0, 0)')) {
          const overlays = Array.from(document.querySelectorAll('[class*="overlay"], [class*="backdrop"]')).filter(el => {
            const or = el.getBoundingClientRect();
            const os = getComputedStyle(el);
            return or.width >= 1200 && or.height >= 700 && os.display !== 'none' && os.visibility !== 'hidden';
          });
          if (overlays.length > 0) {
            backdrop = overlays[0];
            bs = getComputedStyle(backdrop);
          }
        }
        const br = backdrop ? backdrop.getBoundingClientRect() : null;

        const closeBtn = dg.querySelector('button[aria-label*="Close"], button[title*="Close"], .btn-close-modal, .drawer-close-btn, .modal-close-btn, .btn-close, .close-btn, button:has(i.bi-x), button:has(i.bi-x-lg)');
        const footerBtns = Array.from(dg.querySelectorAll('button')).filter(b => {
          const txt = (b.innerText || '').trim();
          return /^(Cancel|Close|Save|Create|Submit|Add|Update|Confirm|Issue|Record|Generate)/i.test(txt);
        }).map(b => ({
          text: (b.innerText || '').trim().replace(/\s+/g, ' '),
          bg: getComputedStyle(b).backgroundColor,
          right: Math.round(b.getBoundingClientRect().right)
        }));

        const isSideDrawer = (Math.abs(r.right - 1440) <= 5 || Math.abs(r.left) <= 5) && r.height >= 850;

        return {
          foundModal: true,
          className: dg.className,
          width: Math.round(r.width),
          height: Math.round(r.height),
          left: Math.round(r.left),
          top: Math.round(r.top),
          offsetX: Math.round(r.left + r.width / 2 - 720),
          offsetY: Math.round(r.top + r.height / 2 - 450),
          isSideDrawer,
          borderRadius: s.borderRadius,
          backdropWidth: br ? Math.round(br.width) : 0,
          backdropHeight: br ? Math.round(br.height) : 0,
          backdropLeft: br ? Math.round(br.left) : 0,
          backdropBlur: bs ? bs.backdropFilter : 'none',
          backdropBg: bs ? bs.backgroundColor : 'none',
          hasCloseBtn: !!closeBtn,
          footerBtns
        };
      });

      results.push({ tab: tabId, btn: btnInfo.text, ...metrics });
      console.log(`${tabId} [${btnInfo.text}]:`, JSON.stringify(metrics));

      // Close modal cleanly (try close btn, Cancel btn, Escape, or overlay click)
      const closed = await page.evaluate(() => {
        const closeSelectors = [
          'button[aria-label*="Close"]',
          'button[title*="Close"]',
          '.btn-close-modal',
          '.drawer-close-btn',
          '.modal-close-btn',
          '.btn-close',
          '.close-btn'
        ];
        for (const sel of closeSelectors) {
          const btns = Array.from(document.querySelectorAll(sel));
          const vis = btns.find(b => {
            const r = b.getBoundingClientRect();
            return r.width > 0 && r.height > 0 && getComputedStyle(b).display !== 'none';
          });
          if (vis) { vis.click(); return true; }
        }
        const cancelBtn = Array.from(document.querySelectorAll('button')).find(b => {
          const r = b.getBoundingClientRect();
          return r.width > 0 && /^Cancel$/i.test((b.textContent || '').trim());
        });
        if (cancelBtn) { cancelBtn.click(); return true; }
        return false;
      });
      if (!closed) {
        await page.keyboard.press('Escape');
      }
      await page.waitForTimeout(400);
    } catch (e) {
      results.push({ tab: tabId, foundModal: false, error: e.message.split('\n')[0] });
      console.log(`${tabId} ERROR:`, e.message.split('\n')[0]);
      await page.keyboard.press('Escape').catch(() => {});
    }
  }

  console.log('\n=== SUMMARY ===');
  console.log(JSON.stringify(results, null, 2));
  await browser.close();
})();
