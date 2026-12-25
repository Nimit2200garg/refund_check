/* Everything that comes in is checked here: the request from the browser, and the answer from the AI. */
import { amount, PAY, LIMIT_HOURS } from './amount.js';
import { DEFAULT_POLICY, NEUTRAL } from '../public/shared/policy.js';

export const ISSUES = ['broken', 'leaking', 'wrong', 'missing', 'box_only', 'changed_mind', 'customer_damage'];
export const MAX = {
  items: 8,
  name: 80,
  message: 2000,
  policy: 4000,
  images: 3,
  imageBytes: 3 * 1024 * 1024,
  corrections: 5,
  correction: 520,
  turns: 9,
};

const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const str = (x, n) => (typeof x === 'string' ? x.trim().slice(0, n) : null);
const num = (x, lo, hi) => typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi;

/* the first bytes have to match the type, so a renamed file is refused */
function imageOk(type, buf) {
  if (type === 'image/jpeg') return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (type === 'image/png') return buf.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (type === 'image/webp') return buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP';
  return false;
}

export class BadRequest extends Error {
  constructor(message, code = 'bad_request') {
    super(message);
    this.code = code;
  }
}
const need = (ok, message, code) => {
  if (!ok) throw new BadRequest(message, code);
};

/* returns a clean copy of the request, or throws BadRequest */
export function readRequest(b) {
  need(isObj(b), 'The request was not in the expected form.');
  const o = b.order;
  need(isObj(o) && Array.isArray(o.items) && o.items.length >= 1 && o.items.length <= MAX.items, `An order needs 1 to ${MAX.items} items.`);
  const items = o.items.map((i) => {
    const name = str(i?.name, MAX.name);
    need(name, 'Give every item in the order a name.');
    need(Number.isInteger(i.qty) && num(i.qty, 1, 99), 'Units must be a whole number from 1 to 99.');
    need(Number.isInteger(i.price) && num(i.price, 0, 1e6), 'Prices must be whole rupees.');
    return { name, qty: i.qty, price: i.price };
  });
  const sub = items.reduce((s, i) => s + i.qty * i.price, 0);
  need(sub > 0, 'Put in the price of the items.');
  need(Number.isInteger(o.discount) && num(o.discount, 0, 1e8), 'The discount must be whole rupees.');
  need(o.discount <= sub, 'The discount is more than the items cost.');
  need(Number.isInteger(o.shipping) && num(o.shipping, 0, 1e6), 'Shipping must be whole rupees.');
  need(num(o.hours, 0, 9999), 'Hours since delivery must be a number.');

  const list = b.images ?? [];
  need(Array.isArray(list) && list.length <= MAX.images, `At most ${MAX.images} photos can be sent.`);
  let bytes = 0;
  const images = list.map((im) => {
    need(isObj(im) && ['image/jpeg', 'image/png', 'image/webp'].includes(im.type), 'Photos must be JPEG, PNG or WebP.', 'bad_image');
    need(
      typeof im.data === 'string' && im.data.length > 0 && im.data.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(im.data),
      'A photo could not be read.',
      'bad_image',
    );
    const buf = Buffer.from(im.data, 'base64');
    bytes += buf.length;
    need(bytes <= MAX.imageBytes, 'The photos are too large together.', 'too_big');
    need(imageOk(im.type, buf), 'A photo could not be read. Use a JPEG, PNG or WebP photo.', 'bad_image');
    return { type: im.type, data: im.data };
  });

  need(Array.isArray(b.turns) && b.turns.length % 2 === 1 && b.turns.length <= MAX.turns, 'Five checks is the most for one claim.');
  const turns = b.turns.map((t, n) => {
    const from = n % 2 ? 'store' : 'customer';
    need(isObj(t) && t.from === from && typeof t.text === 'string', 'The conversation was not in the expected form.');
    need(t.text.length <= MAX.message, `A message can have at most ${MAX.message} letters.`);
    const photos = t.photos ?? [];
    need(
      Array.isArray(photos) && photos.length <= 3 && photos.every((p) => Number.isInteger(p) && p >= -1 && p < images.length),
      'The conversation was not in the expected form.',
    );
    need(t.text.trim() || photos.length, 'The message is empty.');
    return { from, text: t.text.trim() || '(photo only)', photos };
  });
  const used = turns.flatMap((t) => t.photos).filter((p) => p >= 0);
  need(new Set(used).size === images.length && used.length === images.length, 'The conversation was not in the expected form.');

  need(
    b.policy == null || (typeof b.policy === 'string' && b.policy.length <= MAX.policy),
    `The policy can have at most ${MAX.policy} letters.`,
  );
  const corrections = b.corrections ?? [];
  need(
    Array.isArray(corrections) &&
      corrections.length <= MAX.corrections &&
      corrections.every((c) => typeof c === 'string' && c.length <= MAX.correction),
    'The corrections were not in the expected form.',
  );
  const earlier = b.earlier ?? [];
  need(Array.isArray(earlier) && earlier.length === (turns.length - 1) / 2, 'The conversation was not in the expected form.');

  return {
    order: { items, discount: o.discount, shipping: o.shipping, hours: o.hours },
    images,
    turns,
    policy: b.policy?.trim() || DEFAULT_POLICY,
    corrections: corrections.map((c) => c.trim()).filter(Boolean),
    earlier: earlier.map((e) => ({
      photo_shows: str(e?.photo_shows, 700) ?? '',
      decision: ['pay', 'ask', 'no_refund', 'replace'].includes(e?.decision) ? e.decision : 'ask',
      affected: (Array.isArray(e?.affected) ? e.affected : [])
        .filter(
          (l) => isObj(l) && Number.isInteger(l.item_index) && items[l.item_index] && Number.isInteger(l.units) && ISSUES.includes(l.issue),
        )
        .slice(0, 20)
        .map(({ item_index, units, issue }) => ({ item_index, units, issue })),
      reason: str(e?.reason, 500) ?? '',
    })),
  };
}

/* the AI's text to a value. Accepts plain JSON, a code fence, or one sentence around the JSON. Otherwise null. */
export function parseJson(text) {
  if (typeof text !== 'string') return null;
  const tries = [
    text,
    /```(?:json)?\s*([\s\S]*?)```/.exec(text)?.[1],
    text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1),
    text.slice(text.indexOf('['), text.lastIndexOf(']') + 1),
  ];
  for (const t of tries) {
    try {
      const v = JSON.parse(t);
      if (v && typeof v === 'object') return v;
    } catch {
      /* try the next shape */
    }
  }
  return null;
}

/* Checks the AI's answer strictly. Returns null if anything needed is missing.
   An item that is not in the order is never swapped for another one, it is only marked as unknown. */
export function readAnswer(r, order) {
  if (!isObj(r)) return null;
  const a = {
    photo_shows: str(r.photo_shows, 700),
    wants: r.customer_wants,
    agrees: r.agrees,
    decision: r.decision,
    policy_line: str(r.policy_line, 300),
    question: str(r.question, 500),
    reason: str(r.reason, 500),
    lines: [],
    evidence: [],
    notes: [],
    unknown: false,
  };
  if (a.photo_shows === null || a.policy_line === null || a.question === null || !a.reason) return null;
  if (!['refund', 'replacement', 'unclear'].includes(a.wants) || !['yes', 'no', 'cannot_tell'].includes(a.agrees)) return null;
  if (!['pay', 'ask', 'no_refund', 'replace'].includes(a.decision)) return null;
  if (!Array.isArray(r.affected) || r.affected.length > 30 || !Array.isArray(r.evidence)) return null;

  const left = order.items.map((i) => i.qty);
  for (const l of r.affected) {
    if (
      !isObj(l) ||
      !Number.isInteger(l.item_index) ||
      typeof l.units !== 'number' ||
      !Number.isFinite(l.units) ||
      !ISSUES.includes(l.issue)
    )
      return null;
    const n = l.item_index;
    const it = order.items[n];
    const units = Math.floor(l.units);
    if (!it) {
      a.unknown = true;
      continue;
    }
    if (units < 1) continue;
    const q = Math.min(units, left[n]);
    if (units > q) a.notes.push(`The AI counted more units of ${it.name} than were ordered. Limited to ${it.qty}.`);
    if (!q) continue;
    left[n] -= q;
    const same = a.lines.find((x) => x.sku === 'i' + n && x.issue === l.issue);
    if (same) same.qty += q;
    else a.lines.push({ sku: 'i' + n, qty: q, issue: l.issue });
  }
  a.evidence = r.evidence
    .filter((e) => isObj(e) && ['message', 'photo', 'order'].includes(e.from) && str(e.detail, 300))
    .slice(0, 8)
    .map((e) => ({ from: e.from, detail: str(e.detail, 300) }));
  return a.evidence.length ? a : null;
}

/* the first look at the photos, checked. Returns null if it is not usable. */
export function readLook(r, order) {
  if (!isObj(r) || !Array.isArray(r.units) || r.units.length > 200) return null;
  const units = [];
  for (const u of r.units) {
    if (!isObj(u) || !['intact', 'broken', 'leaking', 'unclear'].includes(u.condition) || !Number.isInteger(u.item_index)) return null;
    units.push({
      where: str(u.where, 60) ?? '',
      seen: str(u.seen, 160) ?? '',
      condition: u.condition,
      item_index: order.items[u.item_index] ? u.item_index : -1,
    });
  }
  return { units, packaging: str(r.packaging, 200) ?? '' };
}

/* the order in the shape amount() expects */
export const toCase = (o) => ({
  items: o.items.map((i, n) => ({ ...i, sku: 'i' + n })),
  discount: o.discount,
  shipping: o.shipping,
  already_refunded: 0,
});

/* Holds the claim against the first look, which was made without knowing the claim.
   Returns null if they fit, or the smaller count, the reason and a question if they do not. */
function compare(lines, order, look) {
  for (const l of lines) {
    const n = Number(l.sku.slice(1));
    const it = order.items[n];
    const mine = look.units.filter((u) => u.item_index === n);
    if (l.issue === 'broken' || l.issue === 'leaking') {
      const bad = mine.filter((u) => u.condition === 'broken' || u.condition === 'leaking').length;
      if (bad >= l.qty) continue;
      return {
        lines: lines.map((x) => (x === l ? { ...l, qty: bad } : x)).filter((x) => x.qty),
        why: `Looking at the photo without knowing the claim, the AI saw damage on ${bad} of this item, not ${l.qty}. So the page asks first.`,
        question: bad
          ? `We can see damage on ${bad} x ${it.name} in the photo, and you mentioned ${l.qty}. Could you please check, or send a closer photo of the ${l.qty - bad === 1 ? 'other one' : 'others'}?`
          : `We could not see the damage to ${it.name} in the photo. Could you please send a closer photo of it?`,
      };
    }
    if (l.issue === 'missing' && mine.length > it.qty - l.qty)
      return {
        lines,
        why: `The AI saw ${it.name} in the photo without knowing it was reported missing. So the page asks first.`,
        question: `There seems to be ${it.name} in your photo. Could you please check again?`,
      };
  }
  return null;
}

/* Fixed rules. They work out the money, and they can only make the AI's answer more careful. */
export function judge(ai, order, photoCount, look = null) {
  const seen = look && compare(ai.lines, order, look);
  if (seen) ai = { ...ai, lines: seen.lines };
  const good = ai.lines.filter((l) => PAY.has(l.issue));
  const due = good.length ? amount(toCase(order), good) : 0;
  let decision = ai.decision;
  let question = ai.question;
  let rule = '';
  const ask = (why, fallback = NEUTRAL) => {
    if (decision !== 'ask') rule = why;
    decision = 'ask';
    question ||= fallback;
  };

  if (ai.unknown) ask('The AI named an item that is not in this order. So the page asks first and pays nothing.');
  else if (ai.agrees !== 'yes') ask('The message, photo and order do not clearly agree, so the page asks first.');
  else if (decision === 'pay' && !ai.lines.length) ask('The AI did not say which item is affected, so the page asks first.');
  else if (decision === 'pay' && !good.length) {
    decision = 'no_refund';
    rule = 'The problems found here are not ones the store refunds.';
  } else if (decision === 'pay' && ai.wants === 'replacement') {
    decision = 'replace';
    rule = 'The customer asked for a new item, so no money is refunded.';
  } else if (decision === 'replace' && ai.wants !== 'replacement') {
    ask(
      'It is not clear that the customer wants a new item, so the page asks first.',
      'Would you like a refund, or should we send you a new one?',
    );
  }
  if (seen && (decision === 'pay' || decision === 'replace')) ask(seen.why, seen.question);
  if ((decision === 'pay' || decision === 'replace') && !photoCount && good.some((l) => l.issue !== 'missing')) {
    ask(
      'A broken, leaking or wrong item needs a photo, and none was sent.',
      'Could you please send one clear photo that shows the problem?',
    );
  }
  if (decision === 'pay' && !due) {
    decision = 'no_refund';
    rule = 'Nothing was paid for this, so there is nothing to refund.';
  }
  const isLate = order.hours > LIMIT_HOURS;
  if (isLate) {
    decision = 'no_refund';
    rule = `Reported ${order.hours} hours after delivery. The limit is ${LIMIT_HOURS} hours, so there is no refund.`;
  }
  if (decision === 'ask') question ||= NEUTRAL;
  return {
    decision,
    lines: ai.lines,
    amount: decision === 'pay' ? due : 0,
    maybe: decision === 'ask' ? due : 0,
    rule,
    late: isLate,
    question: decision === 'ask' ? question : '',
  };
}

/* ten answers for ten claims, each exactly once, or null */
export function readBatch(r, cases) {
  const list = Array.isArray(r) ? r : r?.answers;
  if (!Array.isArray(list)) return null;
  const out = {};
  for (const c of cases) {
    const found = list.filter((x) => isObj(x) && x.id === c.id);
    const x = found[0];
    const reason = str(x?.reason, 400);
    if (found.length !== 1 || !['clear', 'hold'].includes(x.verdict) || !reason) return null;
    out[c.id] = { verdict: x.verdict, reason, ...(x.verdict === 'hold' ? { question: str(x.question, 400) || NEUTRAL } : {}) };
  }
  return out;
}
