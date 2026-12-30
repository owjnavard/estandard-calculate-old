// سرور استاتیک ساده برای پیش‌نمایش محلی و v0 preview
// مسیرهای تمیز (clean URLs) مثل /pages/login و /auth/callback را مانند Vercel پشتیبانی می‌کند.
// اگر پورت پیش‌فرض در اختیار سرور دیگری باشد، به‌جای خطا، همان سرور موجود را بازاستفاده می‌کند
// یا در صورت آزاد نبودن پاسخ، پورت آزاد بعدی را انتخاب می‌کند.
import http from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';

const ROOT = resolve(process.cwd());
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const MAX_PORT_ATTEMPTS = 10;
const SAME_PORT_RETRIES = 3;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.mp3': 'audio/mpeg'
};

function isFile(filePath) {
  try {
    return statSync(filePath).isFile();
  } catch (err) {
    return false;
  }
}

function insideRoot(target) {
  return target === ROOT || target.startsWith(ROOT + sep);
}

function resolveFile(urlPath) {
  const decoded = (() => {
    try { return decodeURIComponent(urlPath); } catch (err) { return urlPath; }
  })();
  const base = normalize(join(ROOT, decoded));
  if (!insideRoot(base)) return null;

  const candidates = [];
  if (decoded.endsWith('/')) {
    candidates.push(join(base, 'index.html'));
  } else {
    candidates.push(base);
    candidates.push(base + '.html');
    if (existsSync(base) && statSync(base).isDirectory()) candidates.push(join(base, 'index.html'));
  }
  for (const candidate of candidates) {
    if (insideRoot(candidate) && isFile(candidate)) return candidate;
  }
  return null;
}

function handleRequest(req, res) {
  const method = req.method || 'GET';
  if (method !== 'GET' && method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  let pathname = '/';
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch (err) {
    pathname = '/';
  }

  const filePath = resolveFile(pathname);
  if (!filePath) {
    const notFoundPage = join(ROOT, 'index.html');
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(isFile(notFoundPage) ? 'صفحه یافت نشد — <a href="/">بازگشت به سامانه</a>' : 'Not Found');
    return;
  }

  const ext = extname(filePath).toLowerCase();
  const stat = statSync(filePath);
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });

  if (method === 'HEAD') {
    res.end();
    return;
  }
  createReadStream(filePath).on('error', () => res.end()).pipe(res);
}

function probe(port) {
  return new Promise((resolveProbe) => {
    const request = http.get({ host: '127.0.0.1', port, path: '/', timeout: 1200 }, (response) => {
      response.resume();
      resolveProbe(true);
    });
    request.on('timeout', () => { request.destroy(); resolveProbe(false); });
    request.on('error', () => resolveProbe(false));
  });
}

let activeServer = null;

// سرور دیگری روی این پورت پاسخ می‌دهد (مثلاً نمونهٔ قبلیِ همین پیش‌نمایش):
// به‌جای خروج با خطا، پروسه را زنده نگه می‌داریم و اگر آن سرور از کار افتاد، خودمان پورت را می‌گیریم.
function reuseExistingServer(port) {
  console.log(`[serve] port ${port} is already serving the preview — reusing http://localhost:${port}`);
  let misses = 0;
  const timer = setInterval(async () => {
    const alive = await probe(port);
    if (alive) { misses = 0; return; }
    misses += 1;
    if (misses >= 2) {
      clearInterval(timer);
      if (!activeServer) listen(port, 0, 0);
    }
  }, 2000);
}

function listen(port, portAttempt = 0, samePortRetry = 0) {
  const server = http.createServer(handleRequest);
  activeServer = server;

  server.once('error', async (err) => {
    activeServer = null;
    if (!err || err.code !== 'EADDRINUSE') {
      console.error('[serve] server error:', err && err.message ? err.message : err);
      process.exit(1);
    }

    if (await probe(port)) {
      reuseExistingServer(port);
      return;
    }
    if (samePortRetry < SAME_PORT_RETRIES) {
      setTimeout(() => listen(port, portAttempt, samePortRetry + 1), 250);
      return;
    }
    if (portAttempt < MAX_PORT_ATTEMPTS) {
      listen(port + 1, portAttempt + 1, 0);
      return;
    }
    console.error(`[serve] no free port found near ${PORT}`);
    process.exit(1);
  });

  server.listen(port, HOST, () => {
    if (port !== PORT) console.log(`[serve] port ${PORT} is busy — using next free port ${port}`);
    console.log(`[serve] static preview at http://localhost:${port}`);
  });
}

listen(PORT);
