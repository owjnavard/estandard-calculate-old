// سرور استاتیک ساده برای پیش‌نمایش محلی و v0 preview
// مسیرهای تمیز (clean URLs) مثل /pages/login و /auth/callback را مانند Vercel پشتیبانی می‌کند.
import http from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';

const ROOT = resolve(process.cwd());
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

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

const server = http.createServer((req, res) => {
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
});

server.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE') {
    console.error(`[serve] port ${PORT} is already in use`);
  } else {
    console.error('[serve] server error:', err && err.message ? err.message : err);
  }
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  console.log(`[serve] static preview at http://localhost:${PORT}`);
});
