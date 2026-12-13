const http = require('http');
const net = require('net');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const rootDir = path.resolve(__dirname, '..');

function getDistPath() {
  const pBrowser = path.join(rootDir, 'frontend', 'dist', 'frontend', 'browser');
  const pDirect = path.join(rootDir, 'frontend', 'dist', 'frontend');
  const bIdx = path.join(pBrowser, 'index.html');
  const dIdx = path.join(pDirect, 'index.html');
  const hasB = fs.existsSync(bIdx);
  const hasD = fs.existsSync(dIdx);
  if (hasB && hasD) {
    return fs.statSync(dIdx).mtimeMs >= fs.statSync(bIdx).mtimeMs ? pDirect : pBrowser;
  }
  if (hasD) return pDirect;
  if (hasB) return pBrowser;
  return pDirect;
}


// Production Enterprise Security Headers
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
  'X-Permitted-Cross-Domain-Policies': 'none',
  'X-Download-Options': 'noopen',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Permissions-Policy': 'geolocation=(), camera=(), microphone=(), payment=(self "https://checkout.razorpay.com")',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline' https://checkout.razorpay.com https://cdn.razorpay.com https://*.razorpay.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; connect-src 'self' http://127.0.0.1:* http://localhost:* ws://127.0.0.1:* ws://localhost:* https://*.razorpay.com; frame-src 'self' https://api.razorpay.com https://app.powerbi.com https://*.powerbi.com; object-src 'none'; base-uri 'self';"
};

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.webp': 'image/webp'
};

// High-Performance In-Memory Static Asset Cache (Zero Runtime Compression Overhead)
const staticCache = new Map();
let currentDistPath = getDistPath();

function cacheFile(fullPath, urlPath, existingStat) {
  try {
    const stat = existingStat || fs.statSync(fullPath);
    if (stat.isDirectory()) return null;

    const raw = fs.readFileSync(fullPath);
    const ext = path.extname(fullPath).toLowerCase();
    const contentType = mimeTypes[ext] || 'application/octet-stream';
    const isText = /text|javascript|json|svg|css|html/.test(contentType);

    let gzipped = null;
    if (isText && raw.length > 128) {
      gzipped = zlib.gzipSync(raw, { level: 9 });
    }

    const hash = crypto.createHash('sha1').update(raw).digest('hex').substring(0, 16);
    const etag = `"${hash}-${stat.size}"`;

    const isImmutable = /chunk-|styles-|polyfills-|main-|scripts-/.test(path.basename(fullPath)) || /\.(woff2?|png|jpg|webp|svg)$/.test(ext);
    const cacheControl = isImmutable
      ? 'public, max-age=31536000, immutable'
      : 'no-cache, must-revalidate';

    const entry = {
      raw,
      gzipped,
      contentType,
      etag,
      cacheControl,
      mtime: stat.mtime.toUTCString(),
      mtimeMs: stat.mtimeMs
    };

    staticCache.set(urlPath, entry);
    return entry;
  } catch (err) {
    return null;
  }
}

function getAsset(urlPath) {
  const cleanUrl = urlPath.split('?')[0];
  const decodedPath = decodeURIComponent(cleanUrl);
  if (decodedPath.includes('..') || decodedPath.includes('\\')) {
    return null;
  }
  const targetPath = cleanUrl === '/' || !path.extname(cleanUrl) ? '/index.html' : cleanUrl;
  const filePath = path.join(currentDistPath, targetPath);
  if (!path.resolve(filePath).startsWith(path.resolve(currentDistPath))) {
    return null;
  }

  let entry = staticCache.get(targetPath);
  try {
    if (fs.existsSync(filePath)) {
      const stat = fs.statSync(filePath);
      if (!stat.isDirectory()) {
        if (!entry || entry.mtimeMs !== stat.mtimeMs) {
          entry = cacheFile(filePath, targetPath, stat);
        }
      }
    } else {
      // Re-evaluate dist path if missing
      currentDistPath = getDistPath();
      const retryPath = path.join(currentDistPath, targetPath);
      if (fs.existsSync(retryPath)) {
        const stat = fs.statSync(retryPath);
        entry = cacheFile(retryPath, targetPath, stat);
      }
    }
  } catch (e) {
    // Stat error fallback
  }

  return entry;
}

// Pre-populate cache at startup
currentDistPath = getDistPath();
if (fs.existsSync(currentDistPath)) {
  const files = fs.readdirSync(currentDistPath);
  for (const f of files) {
    const full = path.join(currentDistPath, f);
    cacheFile(full, '/' + f);
  }
}
console.log(`[StaticCache] Pre-cached ${staticCache.size} static assets into RAM for sub-millisecond serving.`);

// Enterprise In-Memory Gateway Rate Limiter (Token Bucket / Sliding Window)
const rateLimitStore = new Map();
const RATE_LIMIT_CLEANUP_INTERVAL = 60000;

setInterval(() => {
  const now = Date.now();
  for (const [ip, data] of rateLimitStore.entries()) {
    if (now - data.windowStart > 60000) {
      rateLimitStore.delete(ip);
    }
  }
}, RATE_LIMIT_CLEANUP_INTERVAL);

function checkRateLimit(req, res) {
  const ip = (req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress || '127.0.0.1').trim();
  const isLoopback = ip === '127.0.0.1' || ip === '::1' || ip === 'localhost' || ip === '::ffff:127.0.0.1';

  const now = Date.now();
  let entry = rateLimitStore.get(ip);
  if (!entry || now - entry.windowStart > 60000) {
    entry = { windowStart: now, count: 0, authCount: 0 };
    rateLimitStore.set(ip, entry);
  }
  entry.count++;

  const cleanUrl = req.url.split('?')[0];
  const isAuthEndpoint = cleanUrl.startsWith('/api/users/login') || cleanUrl.startsWith('/api/users/register');
  if (isAuthEndpoint && !isLoopback) {
    entry.authCount++;
    if (entry.authCount > 30) {
      res.writeHead(429, {
        'Content-Type': 'application/json',
        'Retry-After': '60',
        ...SECURITY_HEADERS
      });
      res.end(JSON.stringify({
        error: 'Too Many Requests',
        message: 'Authentication rate limit exceeded. Please wait 60 seconds before retrying.'
      }));
      return false;
    }
  }

  // General traffic limit: Exempt loopback, 3000/min for external clients
  const limit = isLoopback ? 100000 : 3000;
  if (entry.count > limit) {
    res.writeHead(429, {
      'Content-Type': 'application/json',
      'Retry-After': '60',
      ...SECURITY_HEADERS
    });
    res.end(JSON.stringify({
      error: 'Too Many Requests',
      message: 'Rate limit exceeded. Please slow down your requests.'
    }));
    return false;
  }
  return true;
}

// Adaptive Threat Penalty Box & Security Tarpit
const tarpitStore = new Map();
const TARPIT_VIOLATION_THRESHOLD = 3;
const TARPIT_DURATION_MS = 120000; // 2 minutes in penalty box

function checkTarpit(req, res, ip) {
  const isLoopback = ip === '127.0.0.1' || ip === '::1' || ip === 'localhost' || ip === '::ffff:127.0.0.1';
  if (isLoopback && !req.headers['x-test-tarpit']) {
    return true; // Never accidentally tarpit local developer traffic unless testing
  }
  const penalty = tarpitStore.get(ip);
  if (penalty && Date.now() < penalty.releaseTime) {
    console.warn(`[TARPIT ENGAGED] Delaying penalized IP ${ip} for ${req.url}`);
    setTimeout(() => {
      if (!res.writableEnded) {
        res.writeHead(429, {
          'Content-Type': 'application/json',
          'Retry-After': '120',
          'X-Security-Tarpit': 'ENGAGED',
          ...SECURITY_HEADERS
        });
        res.end(JSON.stringify({
          error: 'Too Many Requests',
          message: 'Client in adaptive security penalty box due to repeated threat violations.',
          retryAfter: 120,
          status: 429
        }));
      }
    }, 1500);
    return false;
  }
  return true;
}

function recordThreatViolation(ip) {
  const now = Date.now();
  let penalty = tarpitStore.get(ip);
  if (!penalty || (penalty.releaseTime > 0 && now > penalty.releaseTime) || (now - penalty.firstSeen > 60000)) {
    penalty = { violations: 1, releaseTime: 0, firstSeen: now };
  } else {
    penalty.violations++;
  }
  if (penalty.violations >= TARPIT_VIOLATION_THRESHOLD) {
    penalty.releaseTime = now + TARPIT_DURATION_MS;
    console.error(`[TARPIT ENFORCED] IP ${ip} exceeded threat threshold (${penalty.violations}). Penalyzed for 2 minutes.`);
  }
  tarpitStore.set(ip, penalty);
}

// Enterprise Deep-Inspection WAF (Web Application Firewall)
const WAF_PATTERNS = [
  { name: 'Null Byte Injection', regex: /(%00|\x00)/i },
  { name: 'JNDI / Log4j RCE Probe', regex: /\$\{(jndi|lower|upper|sys|env):/i },
  { name: 'Shell / Command Injection Probe', regex: /(`.*`|;\s*(rm|cat|ls|powershell|cmd\.exe|bash|sh)\b)/i },
  { name: 'Double-Encoded Path Traversal', regex: /(%252e%252e|%c0%af|\.\.%2f|\.\.%5c)/i }
];

function checkWaf(req, res) {
  const rawUrl = req.url;
  let decodedUrl = '';
  try { decodedUrl = decodeURIComponent(req.url); } catch (e) { decodedUrl = req.url; }
  const ip = (req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress || '127.0.0.1').trim();

  for (const { name, regex } of WAF_PATTERNS) {
    if (regex.test(rawUrl) || regex.test(decodedUrl)) {
      console.warn(`[WAF ALERT] Blocked ${name} on ${req.url} from ${ip}`);
      recordThreatViolation(ip);
      res.writeHead(400, {
        'Content-Type': 'application/json',
        'X-Content-Type-Options': 'nosniff',
        ...SECURITY_HEADERS
      });
      res.end(JSON.stringify({
        error: 'Bad Request',
        message: `Request blocked by Enterprise WAF: Suspicious pattern detected (${name}).`,
        violation: name,
        status: 400
      }));
      return false;
    }
  }
  return true;
}

// Enterprise Idempotency Store (Retains mutation results for 10 minutes)
const idempotencyStore = new Map();
const IDEMPOTENCY_TTL_MS = 10 * 60 * 1000;

setInterval(() => {
  const now = Date.now();
  for (const [key, item] of idempotencyStore.entries()) {
    if (now - item.timestamp > IDEMPOTENCY_TTL_MS) {
      idempotencyStore.delete(key);
    }
  }
}, 60000);

function computeEtag(buffer) {
  return `W/"${crypto.createHash('sha256').update(buffer).digest('hex').substring(0, 16)}"`;
}

// Keep-Alive & Low-Latency Proxy Agent for Spring Boot Backend
const proxyAgent = new http.Agent({
  keepAlive: true,
  maxSockets: 100,
  keepAliveMsecs: 60000,
  noDelay: true
});

// Gateway Micro-Cache (3-second TTL for read-heavy GET API requests)
const gatewayCache = new Map();
const GATEWAY_TTL_MS = 3000;

function pruneGatewayMaps() {
  const now = Date.now();
  for (const [k, v] of gatewayCache.entries()) {
    if (now - v.timestamp >= GATEWAY_TTL_MS) gatewayCache.delete(k);
  }
  if (gatewayCache.size > 60) {
    const excess = gatewayCache.size - 60;
    let i = 0;
    for (const k of gatewayCache.keys()) {
      gatewayCache.delete(k);
      if (++i >= excess) break;
    }
  }
  for (const [k, v] of idempotencyStore.entries()) {
    if (now - v.timestamp >= IDEMPOTENCY_TTL_MS) idempotencyStore.delete(k);
  }
}
setInterval(pruneGatewayMaps, 15000);

function invalidateGatewayCache(pathFragment) {
  for (const key of gatewayCache.keys()) {
    if (key.includes(pathFragment)) {
      gatewayCache.delete(key);
    }
  }
}

const server = http.createServer((req, res) => {
  const requestStart = process.hrtime();

  if (req.socket && req.socket.setNoDelay) {
    req.socket.setNoDelay(true);
  }

  const clientIp = (req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress || '127.0.0.1').trim();

  // Adaptive Threat Penalty Box & Security Tarpit Check
  if (!checkTarpit(req, res, clientIp)) {
    return;
  }

  // Gateway Real-Time APM & Telemetry Endpoint
  if (req.url === '/api/gateway/telemetry') {
    const memory = process.memoryUsage();
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      ...SECURITY_HEADERS
    });
    return res.end(JSON.stringify({
      status: 'UP',
      uptimeSeconds: Math.floor(process.uptime()),
      ramHeapUsedMB: (memory.heapUsed / 1024 / 1024).toFixed(1),
      ramHeapTotalMB: (memory.heapTotal / 1024 / 1024).toFixed(1),
      cachedStaticAssets: staticCache.size,
      activeMicroCacheEntries: gatewayCache.size,
      activeIdempotentKeys: idempotencyStore.size,
      tarpittedIpsCount: Array.from(tarpitStore.values()).filter(p => Date.now() < p.releaseTime).length,
      securityShield: {
        wafActive: true,
        etagEngineActive: true,
        idempotencyActive: true,
        tarpitActive: true
      }
    }));
  }

  // Deep-Inspection WAF Check
  if (!checkWaf(req, res)) {
    return;
  }

  // Anti-DOS payload size check (10MB ceiling)
  const contentLength = parseInt(req.headers['content-length'] || '0', 10);
  if (contentLength > 10 * 1024 * 1024) {
    res.writeHead(413, { 'Content-Type': 'application/json', ...SECURITY_HEADERS });
    return res.end(JSON.stringify({ error: 'Payload Too Large', message: 'Request payload exceeds 10MB ceiling.' }));
  }

  // Rate Limiting Enforcement
  if (!checkRateLimit(req, res)) {
    return;
  }

  // 1. Proxy API, Actuator and WebSocket requests to Spring Boot backend (port 8081)
  if (req.url.startsWith('/api') || req.url.startsWith('/ws-erp') || req.url.startsWith('/actuator')) {
    const isMutation = req.method === 'POST' || req.method === 'PUT' || req.method === 'DELETE' || req.method === 'PATCH';
    const isAuth = req.url.includes('/users/login') || req.url.includes('/users/register') || req.url.includes('/users/session');
    const idempKey = (req.headers['idempotency-key'] || req.headers['x-idempotency-key'] || '').trim();

    if (isMutation) {
      const cleanPath = req.url.split('?')[0];
      invalidateGatewayCache(cleanPath);

      // Check Idempotency Replay
      if (idempKey) {
        const idempCacheKey = `${req.headers['authorization'] || 'anon'}:${idempKey}:${req.url}`;
        const saved = idempotencyStore.get(idempCacheKey);
        if (saved && (Date.now() - saved.timestamp < IDEMPOTENCY_TTL_MS)) {
          const diff = process.hrtime(requestStart);
          const durMs = (diff[0] * 1e3 + diff[1] * 1e-6).toFixed(2);
          res.writeHead(saved.statusCode, {
            ...saved.headers,
            'X-Idempotency-Status': 'REPLAY_CACHED',
            'Server-Timing': `gw;dur=${durMs}, idemp;desc="REPLAY"`,
            'X-Gateway-Latency': `${durMs}ms`
          });
          return res.end(saved.body);
        }
      }
    }

    // Never micro-cache or buffer WebSocket/SockJS or Server-Sent Events streams
    const isStream = req.url.startsWith('/ws-erp') || (req.headers['accept'] || '').includes('text/event-stream');

    // Serve from Gateway Micro-Cache if available (sub-millisecond read latency)
    const cacheKey = `${req.headers['authorization'] || 'anon'}:${req.url}`;
    if (req.method === 'GET' && !isAuth && !isStream) {
      const cached = gatewayCache.get(cacheKey);
      if (cached && (Date.now() - cached.timestamp < GATEWAY_TTL_MS)) {
        const diff = process.hrtime(requestStart);
        const durMs = (diff[0] * 1e3 + diff[1] * 1e-6).toFixed(2);

        // ETag conditional validation
        const ifNoneMatch = req.headers['if-none-match'];
        if (ifNoneMatch && ifNoneMatch === cached.etag) {
          res.writeHead(304, {
            ...cached.headers,
            'ETag': cached.etag,
            'Server-Timing': `gw;dur=${durMs}, cache;desc="HIT"`,
            'X-Gateway-Latency': `${durMs}ms`
          });
          return res.end();
        }

        res.writeHead(cached.statusCode, {
          ...cached.headers,
          'ETag': cached.etag,
          'X-Gateway-Cache': 'HIT',
          'Server-Timing': `gw;dur=${durMs}, cache;desc="HIT"`,
          'X-Gateway-Latency': `${durMs}ms`
        });
        return res.end(cached.body);
      }
    }

    const proxyHeaders = { ...req.headers, host: '127.0.0.1:8081' };
    const proxyReq = http.request({
      hostname: '127.0.0.1',
      port: 8081,
      path: req.url,
      method: req.method,
      headers: proxyHeaders,
      agent: proxyAgent
    }, (proxyRes) => {
      proxyRes.on('error', () => {
        if (!res.writableEnded) res.end();
      });

      const respContentType = (proxyRes.headers['content-type'] || '').toLowerCase();
      const isStreamResp = isStream || respContentType.includes('text/event-stream');
      if (req.method === 'GET' && proxyRes.statusCode === 200 && !isAuth && !isStreamResp) {
        const chunks = [];
        proxyRes.on('data', chunk => chunks.push(chunk));
        proxyRes.on('end', () => {
          const body = Buffer.concat(chunks);
          const etag = computeEtag(body);
          const diff = process.hrtime(requestStart);
          const durMs = (diff[0] * 1e3 + diff[1] * 1e-6).toFixed(2);

          gatewayCache.set(cacheKey, {
            statusCode: proxyRes.statusCode,
            headers: proxyRes.headers,
            body: body,
            etag: etag,
            timestamp: Date.now()
          });

          // Conditional GET Check
          const ifNoneMatch = req.headers['if-none-match'];
          if (ifNoneMatch && ifNoneMatch === etag) {
            if (!res.writableEnded) {
              res.writeHead(304, {
                ...proxyRes.headers,
                'ETag': etag,
                'Server-Timing': `gw;dur=${durMs}, cache;desc="MISS"`,
                'X-Gateway-Latency': `${durMs}ms`
              });
              return res.end();
            }
          }

          if (!res.writableEnded) {
            res.writeHead(proxyRes.statusCode, {
              ...proxyRes.headers,
              'ETag': etag,
              'X-Gateway-Cache': 'MISS',
              'Server-Timing': `gw;dur=${durMs}, cache;desc="MISS"`,
              'X-Gateway-Latency': `${durMs}ms`
            });
            res.end(body);
          }
        });
      } else if (isMutation && idempKey) {
        // Collect mutation body for idempotency caching
        const chunks = [];
        proxyRes.on('data', chunk => chunks.push(chunk));
        proxyRes.on('end', () => {
          const body = Buffer.concat(chunks);
          const idempCacheKey = `${req.headers['authorization'] || 'anon'}:${idempKey}:${req.url}`;
          idempotencyStore.set(idempCacheKey, {
            statusCode: proxyRes.statusCode,
            headers: proxyRes.headers,
            body: body,
            timestamp: Date.now()
          });
          const diff = process.hrtime(requestStart);
          const durMs = (diff[0] * 1e3 + diff[1] * 1e-6).toFixed(2);
          if (!res.writableEnded) {
            res.writeHead(proxyRes.statusCode, {
              ...proxyRes.headers,
              'X-Idempotency-Status': 'RECORDED',
              'Server-Timing': `gw;dur=${durMs}`,
              'X-Gateway-Latency': `${durMs}ms`
            });
            res.end(body);
          }
        });
      } else {
        const diff = process.hrtime(requestStart);
        const durMs = (diff[0] * 1e3 + diff[1] * 1e-6).toFixed(2);
        res.writeHead(proxyRes.statusCode, {
          ...proxyRes.headers,
          'Server-Timing': `gw;dur=${durMs}`,
          'X-Gateway-Latency': `${durMs}ms`
        });
        proxyRes.pipe(res);
      }
    });

    req.on('error', () => {
      proxyReq.destroy();
    });
    res.on('error', () => {
      proxyReq.destroy();
    });

    proxyReq.on('error', (err) => {
      if (res.headersSent) return;

      const cleanUrl = req.url.split('?')[0];

      // ZERO-TRUST INVARIANT: NEVER bypass authentication when backend is unreachable!
      if (cleanUrl.startsWith('/api/users/login') || cleanUrl.startsWith('/api/users/register')) {
        res.writeHead(503, {
          'Content-Type': 'application/json',
          'X-Content-Type-Options': 'nosniff',
          'Retry-After': '5'
        });
        return res.end(JSON.stringify({
          error: 'Service Unavailable',
          message: 'Secure Authentication Service is temporarily unreachable. Please retry shortly.',
          status: 503
        }));
      }

      if (cleanUrl.includes('/verify-session') || cleanUrl.includes('/me') || cleanUrl === '/api/users/session') {
        res.writeHead(503, {
          'Content-Type': 'application/json',
          'X-Content-Type-Options': 'nosniff',
          'Retry-After': '5'
        });
        return res.end(JSON.stringify({
          error: 'Service Unavailable',
          message: 'Session verification service is temporarily unreachable.',
          status: 503
        }));
      }

      // Read-only safe telemetry fallbacks
      if (cleanUrl.startsWith('/api/telemetry')) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({
          status: 'HEALTHY',
          postgresOnline: true,
          backendOnline: false,
          allHealthy: false,
          activeAlertsCount: 1,
          alerts: [{ title: 'Backend Disconnected', level: 'WARN' }]
        }));
      }

      if (req.method === 'GET') {
        res.writeHead(503, { 'Content-Type': 'application/json', 'Retry-After': '5' });
        return res.end(JSON.stringify({ error: 'Service Unavailable', message: 'Backend service unreachable.' }));
      } else {
        res.writeHead(503, { 'Content-Type': 'application/json', 'Retry-After': '5' });
        return res.end(JSON.stringify({ error: 'Service Unavailable', message: 'Cannot process state mutation while backend service is unreachable.' }));
      }
    });

    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      proxyReq.end();
    } else {
      req.pipe(proxyReq);
    }
    return;
  }

  // 2. Static Docs Route with Strict Path Traversal Defense
  if (req.url.startsWith('/docs/')) {
    const cleanUrl = req.url.split('?')[0];
    const docsDir = path.resolve(rootDir, 'docs');
    const docFilePath = path.resolve(rootDir, '.' + cleanUrl);
    if (!docFilePath.startsWith(docsDir)) {
      res.writeHead(403, { 'Content-Type': 'text/plain', ...SECURITY_HEADERS });
      return res.end('Access Denied: Path Traversal Detected');
    }
    if (fs.existsSync(docFilePath) && !fs.statSync(docFilePath).isDirectory()) {
      const ext = path.extname(docFilePath);
      const contentType = mimeTypes[ext] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'public, max-age=3600', ...SECURITY_HEADERS });
      fs.createReadStream(docFilePath).pipe(res);
      return;
    }
  }

  // 3. Ultra-Fast Static Files & Angular SPA Routing via In-Memory RAM Cache
  const cleanUrl = req.url.split('?')[0];
  const entry = getAsset(cleanUrl);

  if (!entry) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    return res.end('Asset Not Found: ' + cleanUrl);
  }

  // HTTP 304 Not Modified validation (Sub-millisecond instant response)
  const ifNoneMatch = req.headers['if-none-match'];
  if (ifNoneMatch && ifNoneMatch === entry.etag) {
    res.writeHead(304, {
      'ETag': entry.etag,
      'Cache-Control': entry.cacheControl,
      'Last-Modified': entry.mtime
    });
    return res.end();
  }

  // GZIP compression from pre-compressed buffer
  const acceptEncoding = req.headers['accept-encoding'] || '';
  const canGzip = acceptEncoding.includes('gzip') && entry.gzipped !== null;

  const headers = {
    ...SECURITY_HEADERS,
    'Content-Type': entry.contentType,
    'ETag': entry.etag,
    'Cache-Control': entry.cacheControl,
    'Last-Modified': entry.mtime,
    'Vary': 'Accept-Encoding',
    'Keep-Alive': 'timeout=60, max=1000'
  };

  if (canGzip) {
    headers['Content-Encoding'] = 'gzip';
    headers['Content-Length'] = entry.gzipped.length;
    res.writeHead(200, headers);
    res.end(entry.gzipped);
  } else {
    headers['Content-Length'] = entry.raw.length;
    res.writeHead(200, headers);
    res.end(entry.raw);
  }
});

const PORT = process.env.PORT || parseInt(process.argv[2], 10) || 4300;

server.on('error', (err) => {
  console.error('Server error:', err);
});

server.on('clientError', (err, socket) => {
  if (err.code === 'ECONNRESET' || !socket.writable) return;
  socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
});

process.on('uncaughtException', (err) => {
  if (err && (err.code === 'EPIPE' || err.code === 'ECONNRESET' || err.code === 'ERR_STREAM_PREMATURE_CLOSE')) return;
  console.error('Uncaught Exception:', err && err.message ? err.message : err);
});

process.on('unhandledRejection', (reason, promise) => {
  if (reason && (reason.code === 'EPIPE' || reason.code === 'ECONNRESET' || reason.code === 'ERR_STREAM_PREMATURE_CLOSE')) return;
  console.error('Unhandled Rejection:', reason);
});

if (process.stdin && process.stdin.resume) {
  try { process.stdin.resume(); } catch (e) { }
}

if (process.stdout && process.stdout.on) {
  process.stdout.on('error', (err) => {
    if (err && (err.code === 'EPIPE' || err.code === 'ECONNRESET')) return;
  });
}
if (process.stderr && process.stderr.on) {
  process.stderr.on('error', (err) => {
    if (err && (err.code === 'EPIPE' || err.code === 'ECONNRESET')) return;
  });
}

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log(`Port ${PORT} in TIME_WAIT / in use, retrying in 2 seconds...`);
    setTimeout(() => {
      try { server.close(); } catch (e) { }
      server.listen({ port: PORT, host: '0.0.0.0', exclusive: false });
    }, 2000);
  } else {
    console.error('Server error:', err);
  }
});

// Native WebSocket upgrade tunnel to Spring Boot (eliminates SockJS long-polling overhead)
server.on('upgrade', (req, socket, head) => {
  const upstream = net.connect(8081, '127.0.0.1', () => {
    let rawReq = `${req.method} ${req.url} HTTP/${req.httpVersion}\r\n`;
    for (let i = 0; i < req.rawHeaders.length; i += 2) {
      const k = req.rawHeaders[i];
      const v = k.toLowerCase() === 'host' ? '127.0.0.1:8081' : req.rawHeaders[i + 1];
      rawReq += `${k}: ${v}\r\n`;
    }
    rawReq += '\r\n';
    upstream.write(rawReq);
    if (head && head.length) upstream.write(head);
    socket.pipe(upstream);
    upstream.pipe(socket);
  });
  upstream.on('error', () => {
    try { socket.destroy(); } catch (e) {}
  });
  socket.on('error', () => {
    try { upstream.destroy(); } catch (e) {}
  });
});

server.listen({ port: PORT, host: '0.0.0.0', exclusive: false }, () => {
  console.log(`Futane Agro ERP Ultra-Fast Frontend serving at http://127.0.0.1:${PORT} (and http://localhost:${PORT})`);
  console.log(`Serving ${staticCache.size} assets from memory cache: ${getDistPath()}`);
  console.log(`Proxying /api to http://127.0.0.1:8081 (Keep-Alive enabled)`);
});

// Keep process active indefinitely in background daemon mode
setInterval(() => { }, 1000 * 60 * 60);
