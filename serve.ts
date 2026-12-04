// serve.ts — tiny Node-stdlib-only static server for play-testing.
// Serves game/ at http://localhost:8080 . Run: deno run -A serve.ts
// or: node --experimental-strip-types serve.ts (Node 22+).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';

const ROOT = join(import.meta.dirname, 'game');
const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://localhost:8080');
    let path = normalize(decodeURIComponent(url.pathname));
    if (path === '/' || path === '') path = '/index.html';
    if (path.includes('..')) { res.writeHead(400); res.end('bad path'); return; }
    const file = join(ROOT, path);
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found');
  }
});

server.listen(8080, () => console.log('Vela Reach at http://localhost:8080'));
