/* What every API route does: method, same-origin, size and limit checks, then one JSON reply. */
import { AiError } from './provider.js';
import { BadRequest } from './validate.js';
import { allowIp, takeDaily } from './limits.js';

export const MAX_BODY = 4_300_000; // Vercel accepts 4.5 MB

/* code: [HTTP status, words for the person, off]. off: trying again will not help until the owner changes something. */
export const ERRORS = {
  not_configured: [503, 'The live AI is not set up on this server yet.', true],
  bad_key: [502, 'The AI provider did not accept the key of this server. The owner needs to fix it.', true],
  bad_model: [502, 'The AI model set on this server was not found. The owner needs to fix it.', true],
  daily_limit: [429, 'This page has used up its AI checks for today.', true],
  ip_limit: [429, 'You have made many checks in a short time. Please try again in an hour.'],
  quota: [503, "The AI provider's quota is used up for now. Please try again later."],
  busy: [503, 'The AI is busy right now. Please try again in a minute.'],
  timeout: [504, 'The AI took too long, so nothing was decided. Please try again.'],
  refused: [422, 'The AI did not answer for this claim. Decide this one yourself, or use another photo.'],
  bad_answer: [502, 'Could not read the answer, so nothing was decided. Try again, or decide this one yourself.'],
  rejected: [502, 'The AI provider did not accept this request, so nothing was decided.'],
  bad_image: [400, 'A photo could not be read. Use a JPEG, PNG or WebP photo.'],
  too_big: [413, 'The photos are too large. Use fewer or smaller photos.'],
  wrong_origin: [403, 'This can only be used from its own page.'],
  method: [405, 'This address does not accept that kind of request.'],
  bad_request: [400, 'The request was not in the expected form.'],
  stopped: [499, 'Stopped. Nothing was decided.'],
  failed: [500, 'Something went wrong on the server, so nothing was decided.'],
};

export function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.setHeader('x-content-type-options', 'nosniff');
  res.end(JSON.stringify(data));
}
export function sendError(res, code, message) {
  const [status, words, off] = ERRORS[code] ?? ERRORS.failed;
  send(res, status, { ok: false, code, message: message || words, off: !!off });
}

/* a browser always sends Origin with a POST. It has to be this site. */
export function sameOrigin(req) {
  try {
    const host = new URL(req.headers.origin).host;
    return host === req.headers.host || host === req.headers['x-forwarded-host'];
  } catch {
    return false;
  }
}
/* the forwarded address is only trusted behind a proxy that sets it */
export function clientIp(req) {
  if (process.env.VERCEL || process.env.TRUST_PROXY) {
    const f = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '')
      .split(',')[0]
      .trim();
    if (f) return f;
  }
  return req.socket?.remoteAddress || 'unknown';
}

async function readBody(req) {
  if (Number(req.headers['content-length']) > MAX_BODY) throw new BadRequest('', 'too_big');
  let raw;
  if ('body' in req) {
    try {
      raw = req.body; // Vercel has read it already
    } catch {
      throw new BadRequest('');
    }
    if (raw && typeof raw === 'object' && !Buffer.isBuffer(raw)) return raw;
  } else {
    const parts = [];
    let size = 0;
    for await (const c of req) {
      size += c.length;
      if (size > MAX_BODY) throw new BadRequest('', 'too_big');
      parts.push(c);
    }
    raw = Buffer.concat(parts);
  }
  try {
    return JSON.parse(String(raw ?? ''));
  } catch {
    throw new BadRequest('');
  }
}

export function post(name, work) {
  return async function handler(req, res) {
    const start = Date.now();
    const gone = new AbortController();
    res.on?.('close', () => {
      if (!res.writableEnded) gone.abort();
    });
    let code = 'ok';
    try {
      if (req.method !== 'POST') {
        res.setHeader('allow', 'POST');
        throw new BadRequest('', 'method');
      }
      if (!sameOrigin(req)) throw new BadRequest('', 'wrong_origin');
      if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) throw new BadRequest('');
      const body = await readBody(req);
      const spend = () => {
        if (!takeDaily()) throw new AiError('daily_limit');
      };
      const guard = () => {
        if (!allowIp(clientIp(req))) throw new AiError('ip_limit');
      };
      const out = await work(body, { signal: gone.signal, spend, guard });
      send(res, 200, { ok: true, ...out, seconds: Math.max(1, Math.round((Date.now() - start) / 1000)) });
    } catch (e) {
      code = e instanceof AiError || e instanceof BadRequest ? e.code : 'failed';
      if (!res.destroyed) sendError(res, code, e instanceof BadRequest ? e.message : '');
    }
    // one line per request, without any content from the claim
    if (process.env.NODE_ENV !== 'test') console.log(JSON.stringify({ route: name, result: code, ms: Date.now() - start }));
  };
}
