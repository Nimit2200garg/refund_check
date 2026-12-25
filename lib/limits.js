/* Simple limits for a public link. They live in memory: on serverless hosting each instance has its own
   counters and they start again when it restarts. Set a spending cap at the AI provider as the real safety net. */
const HOUR = 3600_000;
let ips = new Map();
let day = { date: '', used: 0 };

const setting = (name, fallback) => {
  const n = Number.parseInt(process.env[name] ?? '', 10);
  return Number.isInteger(n) && n >= 0 ? n : fallback;
};
export const dailyLimit = () => setting('DAILY_LIMIT', 200);
export const hourlyLimit = () => setting('HOURLY_LIMIT_PER_IP', 30);

/* true if this address may make another request now */
export function allowIp(ip, now = Date.now()) {
  if (ips.size > 5000) for (const [k, v] of ips) if (now - v.start > HOUR) ips.delete(k);
  if (ips.size > 20000) ips = new Map();
  let e = ips.get(ip);
  if (!e || now - e.start > HOUR) ips.set(ip, (e = { start: now, n: 0 }));
  return ++e.n <= hourlyLimit();
}

const today = (now) => new Date(now).toISOString().slice(0, 10);
export const dailyLeft = (now = Date.now()) => Math.max(0, dailyLimit() - (day.date === today(now) ? day.used : 0));
/* counts one AI request. False when the day's limit is used up. */
export function takeDaily(now = Date.now()) {
  if (day.date !== today(now)) day = { date: today(now), used: 0 };
  if (day.used >= dailyLimit()) return false;
  day.used++;
  return true;
}
export function resetLimits() {
  ips = new Map();
  day = { date: '', used: 0 };
}
