const path = require('path');
const fs = require('fs');
const playwright = require(path.resolve('frontend/node_modules/playwright'));

(async () => {
  console.log('--- Measuring Mobile Performance (4x CPU Slowdown & Slow 4G) ---');
  let authData;
  try {
    const res = await fetch('http://127.0.0.1:8081/api/users/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'SUPER_ADMIN', password: 'superadmin123' })
    });
    authData = await res.json();
  } catch (err) {
    console.error('Failed to log in to backend API:', err);
    process.exit(1);
  }

  const browser = await playwright.chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });

  const screensToMeasure = ['dashboard', 'production', 'sales', 'reports'];
  const perfResults = [];

  for (const screen of screensToMeasure) {
    console.log(`\nMeasuring performance on: ${screen}...`);
    const context = await browser.newContext({
      viewport: { width: 412, height: 915 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2
    });

    await context.addInitScript((data) => {
      sessionStorage.setItem('jwtToken', data.token);
      sessionStorage.setItem('user', JSON.stringify(data));
      localStorage.setItem('jwtToken', data.token);
      localStorage.setItem('user', JSON.stringify(data));
      localStorage.setItem('erp_lang', 'en');
      sessionStorage.setItem('activeTab', data.activeTab);
      document.cookie = `erp_session_cookie=${data.token}; path=/; SameSite=Strict`;
    }, { ...authData, activeTab: screen });

    const page = await context.newPage();
    const client = await context.newCDPSession(page);

    // Emulate 4x CPU slowdown
    await client.send('Emulation.setCPUThrottlingRate', { rate: 4 });

    // Emulate Slow 4G (1.6 Mbps download, 750 kbps upload, 150ms latency)
    await client.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: (1.6 * 1024 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8
    });

    const startTime = Date.now();
    await page.goto('http://127.0.0.1:4300', { waitUntil: 'load', timeout: 45000 });
    await page.waitForTimeout(2000);

    const metrics = await page.evaluate(() => {
      const perfEntries = performance.getEntriesByType('navigation')[0];
      const resources = performance.getEntriesByType('resource');
      
      let totalJsSize = 0;
      let totalInitialBytes = 0;
      resources.forEach(r => {
        const transfer = r.transferSize || r.encodedBodySize || 0;
        totalInitialBytes += transfer;
        if (r.name.endsWith('.js') || r.initiatorType === 'script') {
          totalJsSize += transfer;
        }
      });

      // LCP estimation from PerformanceObserver or paint
      const paintEntries = performance.getEntriesByType('paint');
      const fcp = paintEntries.find(p => p.name === 'first-contentful-paint')?.startTime || 0;

      // Approximate TBT by summing long tasks
      const tbt = (window['__tbt'] || 0);

      return {
        domInteractive: Math.round(perfEntries?.domInteractive || 0),
        loadEventEnd: Math.round(perfEntries?.loadEventEnd || 0),
        fcp: Math.round(fcp),
        totalInitialBytes,
        totalInitialMB: (totalInitialBytes / (1024 * 1024)).toFixed(2),
        totalJsBytes: totalJsSize,
        totalJsMB: (totalJsSize / (1024 * 1024)).toFixed(2)
      };
    });

    const elapsed = Date.now() - startTime;
    perfResults.push({
      screen,
      viewport: '412x915 (Mobile)',
      throttling: '4x CPU Slowdown + Slow 4G',
      loadDurationMs: elapsed,
      fcpMs: metrics.fcp,
      domInteractiveMs: metrics.domInteractive,
      totalInitialDownloadMB: metrics.totalInitialMB,
      totalJsDownloadMB: metrics.totalJsMB,
      status: (parseFloat(metrics.totalInitialMB) < 3.0) ? 'PASS' : 'FLAG_OVER_3MB'
    });

    await context.close();
  }

  await browser.close();

  const outPath = path.resolve('scripts/testing/mobile_performance_results.json');
  fs.writeFileSync(outPath, JSON.stringify(perfResults, null, 2));
  console.log('\n======================================================');
  console.log('MOBILE PERFORMANCE RESULTS:');
  console.log(JSON.stringify(perfResults, null, 2));
})();
