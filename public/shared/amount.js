/* Refund maths. Pure functions, no AI. Used by the server for every live answer,
   and by the browser for the recorded day and when the seller edits a result. */
export const PAY = new Set(['broken', 'leaking', 'wrong', 'missing']);
export const LIMIT_HOURS = 48;

/* rounds a half to the even number, the way Python does, so the tests can compare exactly */
const roundHalfEven = (x) => {
  const f = Math.floor(x);
  const d = x - f;
  if (d > 0.5) return f + 1;
  if (d < 0.5) return f;
  return f % 2 ? f + 1 : f;
};
const rupees = (n) => (n < 0 ? '−' : '') + '₹' + Math.abs(n).toLocaleString('en-IN');
const isPart = (line, item) => line.part && item.parts && !item.only_as_set;

/* order: {items:[{sku,name,qty,price,parts?,only_as_set?}], discount, shipping, already_refunded}
   lines: [{sku, qty, issue, part?}]
   returns whole rupees */
export function amount(order, lines) {
  const sub = order.items.reduce((s, i) => s + i.qty * i.price, 0);
  const keep = 1 - (order.discount || 0) / sub; // share left after the order discount
  const hit = {};
  let total = 0;
  for (const l of lines) {
    if (!PAY.has(l.issue)) continue;
    const it = order.items.find((i) => i.sku === l.sku);
    const q = Math.min(l.qty, it.qty);
    if (isPart(l, it)) {
      const all = it.parts.reduce((a, p) => a + p.value, 0);
      const v = it.parts.find((p) => p.name === l.part).value;
      total += (q * it.price * v) / all;
      hit[it.sku] = (hit[it.sku] || 0) + (q * v) / all;
    } else {
      total += q * it.price;
      hit[it.sku] = (hit[it.sku] || 0) + q;
    }
  }
  total *= keep;
  // shipping goes back only if every unit in the order is affected
  if (lines.length && order.items.every((i) => (hit[i.sku] || 0) >= i.qty - 1e-9)) total += order.shipping || 0;
  const paid = sub - (order.discount || 0) + (order.shipping || 0);
  return roundHalfEven(Math.min(total, paid - (order.already_refunded || 0)));
}

/* the same sum, as rows a person can read */
export function explain(order, lines) {
  const good = lines.filter((l) => PAY.has(l.issue));
  const total = good.length ? amount(order, good) : 0;
  const rows = [];
  const hit = {};
  let raw = 0;
  for (const l of good) {
    const it = order.items.find((i) => i.sku === l.sku);
    const q = Math.min(l.qty, it.qty);
    let v = q * it.price;
    let share = q;
    if (isPart(l, it)) {
      const all = it.parts.reduce((a, p) => a + p.value, 0);
      const pv = it.parts.find((p) => p.name === l.part).value;
      v = (q * it.price * pv) / all;
      share = (q * pv) / all;
    }
    hit[l.sku] = (hit[l.sku] || 0) + share;
    raw += Math.round(v);
    const name = it.name.replace(' (works only as a set)', '');
    rows.push([`${q} x ${name}${isPart(l, it) ? `, ${l.part} share of the set` : ''}`, Math.round(v)]);
  }
  if (!good.length) rows.push(['Nothing to refund', 0]);
  const all = good.length > 0 && order.items.every((i) => (hit[i.sku] || 0) >= i.qty - 1e-9);
  const ship = all ? order.shipping || 0 : 0;
  const sub = order.items.reduce((s, i) => s + i.qty * i.price, 0);
  const uncut = roundHalfEven(raw * (1 - (order.discount || 0) / sub) + ship);
  if (ship) rows.push(['Shipping, as every item is affected', ship]);
  if (order.discount && good.length) rows.push(['Share of the order discount', uncut - raw - ship]);
  if (total < uncut) rows.push([order.already_refunded ? 'Already refunded earlier' : 'Limited to what was paid', total - uncut]);
  const note =
    good.length && !all && order.shipping
      ? `Shipping of ${rupees(order.shipping)} is not refunded, because the rest of the order is fine.`
      : '';
  return { rows, total, note };
}

const time = (s) => Date.parse(s.replace(' ', 'T') + ':00Z');
export const hours = (c) => (time(c.messaged) - time(c.delivered)) / 36e5;
export const late = (c) => hours(c) > LIMIT_HOURS;

export function decide(c, lines, wants = 'refund', action = null) {
  if (action === 'ask') return ['ask', 0];
  if (late(c)) return ['none', 0];
  const good = lines.filter((l) => PAY.has(l.issue));
  if (!good.length) return ['none', 0];
  if (wants === 'replacement' || action === 'replace') return ['replace', 0];
  const a = amount(c.order, good);
  return a > 0 ? ['refund', a] : ['none', 0];
}
/* what a claim form alone would pay, with nobody reading the message or the photo */
export function formAlone(c) {
  const f = c.form;
  if (f.lines.some((l) => l.issue === 'other')) return ['manual', 0];
  if (!f.photo_attached && f.lines.some((l) => PAY.has(l.issue) && l.issue !== 'missing')) return ['ask', 0];
  return decide(c, f.lines, f.wants || 'refund');
}
