/**
 * Zero-dependency local static server for previewing the docs/ website.
 * Run with: `npm run serve`
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = 4173;
const HOST = 'localhost';
const ROOT_DIR = resolve(fileURLToPath(new URL('../docs', import.meta.url)));

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
};

/**
 * Resolve a URL pathname to a file inside ROOT_DIR while blocking path traversal.
 * Returns null if the resolved path escapes ROOT_DIR.
 */
function resolveSafePath(urlPathname) {
  let decoded = '/';
  try {
    decoded = decodeURIComponent(urlPathname);
  } catch {
    return null;
  }

  const relativePath = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  const candidate = resolve(ROOT_DIR, normalize(relativePath));

  // Containment check: allow exact ROOT_DIR or children strictly under ROOT_DIR + sep
  if (candidate !== ROOT_DIR && !candidate.startsWith(ROOT_DIR + sep)) {
    return null;
  }

  if (existsSync(candidate) && statSync(candidate).isDirectory()) {
    const dirIndex = resolve(candidate, 'index.html');
    return existsSync(dirIndex) ? dirIndex : null;
  }

  return candidate;
}

const server = createServer((req, res) => {
  const reqUrl = new URL(req.url ?? '/', `http://${HOST}:${PORT}`);
  const filePath = resolveSafePath(reqUrl.pathname);

  if (!filePath) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  if (!existsSync(filePath) || !statSync(filePath).isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  const mime = MIME_TYPES[extname(filePath).toLowerCase()] ?? 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': mime });
  createReadStream(filePath).pipe(res);
});

server.listen(PORT, HOST, () => {
  console.log(`Serving docs/ at http://${HOST}:${PORT}/`);
});
