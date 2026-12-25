/* Small local server: the files in public/ and the same API handlers that run on Vercel. */
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HEADERS } from './lib/headers.js';
import { config } from './lib/provider.js';
import check from './api/check.js';
import batch from './api/batch.js';
import health from './api/health.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const API = { '/api/check': check, '/api/batch': batch, '/api/health': health };
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

export const server = http.createServer(async (req, res) => {
  for (const [k, v] of Object.entries(HEADERS)) res.setHeader(k, v);
  const end = (status, text) => {
    res.statusCode = status;
    res.setHeader('content-type', TYPES['.txt']);
    res.end(text);
  };
  let p;
  try {
    p = decodeURIComponent(new URL(req.url, 'http://local').pathname);
  } catch {
    return end(400, 'Bad address');
  }
  if (Object.hasOwn(API, p)) return API[p](req, res);
  if (!['GET', 'HEAD'].includes(req.method)) return end(405, 'Not allowed');
  const file = path.join(ROOT, p === '/' ? 'index.html' : p);
  if (!file.startsWith(ROOT + path.sep) || p.includes('\0')) return end(404, 'Not found');
  try {
    const data = await readFile(file);
    res.setHeader('content-type', TYPES[path.extname(file)] || 'application/octet-stream');
    res.setHeader('cache-control', 'no-cache');
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch {
    end(404, 'Not found');
  }
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    process.loadEnvFile(path.join(path.dirname(ROOT), '.env'));
  } catch {
    /* no .env file: the settings come from the environment, or live checking stays off */
  }
  const port = Number(process.env.PORT) || 3000;
  server.listen(port, process.env.HOST || 'localhost', () => {
    const c = config();
    console.log(`Refund check is on http://localhost:${port}`);
    if (c.mode === 'live') console.log(`Live AI: ${c.provider}, model ${c.model}${c.fallback ? `, fallback ${c.fallback}` : ''}`);
    else if (c.mode === 'test') console.log('Test mode. Answers are fixed and do not come from a real AI.');
    else
      console.log(
        `Live AI is off. Set ${c.missing.join(', ')} in a file named .env (see .env.example). The page still works with recorded answers.`,
      );
  });
}
