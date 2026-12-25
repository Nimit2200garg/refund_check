import { Readable } from 'node:stream';
process.env.NODE_ENV = 'test';
/* the smallest thing that passes as a JPEG here */
export const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]).toString('base64');

export const request = (change = {}) => ({
  order: {
    items: [
      { name: 'Mug', qty: 2, price: 200 },
      { name: 'Jug', qty: 1, price: 500 },
    ],
    discount: 0,
    shipping: 49,
    hours: 5,
  },
  policy: '1. Broken items are refunded.',
  images: [{ type: 'image/jpeg', data: JPEG }],
  turns: [{ from: 'customer', text: 'One mug is broken.', photos: [0] }],
  earlier: [],
  corrections: [],
  ...change,
});
/* calls a handler the way Node or Vercel would */
export async function hit(handler, { method = 'POST', body, headers = {}, ip = '1.1.1.1', vercel = false } = {}) {
  const raw = typeof body === 'string' ? body : JSON.stringify(body ?? {});
  const req = Readable.from([Buffer.from(raw)]);
  Object.assign(req, {
    method,
    headers: { host: 'shop.test', origin: 'https://shop.test', 'content-type': 'application/json', ...headers },
  });
  Object.defineProperty(req, 'socket', { value: { remoteAddress: ip } });
  if (vercel) Object.defineProperty(req, 'body', { get: () => JSON.parse(raw) });
  const res = {
    headers: {},
    setHeader(k, v) {
      this.headers[k] = v;
    },
    end(t) {
      this.text = t;
      this.writableEnded = true;
    },
    on() {},
  };
  await handler(req, res);
  return { status: res.statusCode, json: JSON.parse(res.text), text: res.text, headers: res.headers };
}
export function env(values) {
  for (const k of [
    'AI_PROVIDER',
    'AI_API_KEY',
    'AI_MODEL',
    'AI_FALLBACK_MODEL',
    'DAILY_LIMIT',
    'HOURLY_LIMIT_PER_IP',
    'VERCEL',
    'TRUST_PROXY',
    'MOCK_FAIL',
    'MOCK_MS',
  ])
    delete process.env[k];
  Object.assign(process.env, values);
}
