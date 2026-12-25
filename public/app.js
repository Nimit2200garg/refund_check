import { amount, explain, decide, formAlone, hours, late, PAY } from './shared/amount.js';
import { CASES, RECORDED } from './shared/cases.js';
import { DEFAULT_POLICY, NEUTRAL } from './shared/policy.js';
import { EXAMPLE_ANSWERS } from './shared/recorded.js';

/* ---------- Drawings that stand in for photos: real JPEG files, so the examples are real image inputs ---------- */
const PIC = {
  r28: 'two-bowls',
  r12: 'serum',
  r23: 'spatula',
  r30: 'spice-jars',
  r11: 'lamp',
  r01: 'canisters',
  r08: 'diffuser',
  r05: 'candle-stand',
  r03: 'face-cream',
  r26: 'tea-strainer',
};
let AI = RECORDED; /* the recorded answers, or the answers of a live run */

/* area of the photo that conflicts with the claim, in percent of the picture: x, y, width, height; py = crop for small views */
const FOCUS = {
  r28: { x: 65, y: 48, w: 34, h: 38, py: 78 },
  r12: { x: 7.5, y: 37, w: 43, h: 31, py: 56 },
  r23: { x: 61, y: 58, w: 25, h: 40, py: 100 },
  r30: { x: 49.5, y: 51, w: 23.5, h: 38, py: 92 },
  r01: { x: 26, y: 27, w: 24, h: 43, py: 70 },
  r03: { x: 13, y: 56, w: 53, h: 34, py: 85 },
  r05: { x: 12, y: 38, w: 67, h: 48, py: 78 },
  r08: { x: 59, y: 26, w: 33, h: 63, py: 75 },
  r26: { x: 27, y: 30, w: 46, h: 44, py: 50 },
  r11: { py: 62 },
};
const ALT = {
  r28: 'Two clear glass bowls on a checked cloth. The large one is whole and holds lemons. The small one, with a 1L sticker, is cracked from rim to base.',
  r12: 'A broken frosted bottle in a shallow bowl. Its label reads Hyaluronic Acid Serum 30ml. A sleeve of cotton pads and a hair clip are beside it.',
  r23: 'A baking tray with a whisk on it. To the right, a grey spatula is partly under a heap of bubble wrap.',
  r11: 'A brass lamp stem in two parts on a carpet, broken where it meets the round base. A cream shade, two boxed bulbs and a gift bag are beside it.',
  r01: 'Four white canisters on a shelf, marked Tea, Sugar, Coffee and Rice. The Sugar one has a large piece missing from its side, and the piece is on its lid.',
  r08: 'A brown carton with one corner caved in and torn tape. Beside it on a bed, a white diffuser stands upright with its blue light on.',
  r05: 'One white candle stand lying on its side on a table, with a piece of its base broken off. An incense packet and a matchbox are behind it.',
  r03: 'An open jar labelled Ubtan Face Cream 50g with a finger mark in the cream. Its lid, a lip scrub pot and a comb are next to it.',
  r26: 'A very dark, blurred picture with a grey smudge in the middle and a streak of light at the top right.',
  r30: 'Eight small jars on a steel tray. In the front row two have broken rims, one is whole with a crooked label, and one is split down the side.',
};
const src = (id) => (PIC[id] ? `examples/${PIC[id]}.jpg` : null);

/* ---------- Plain-word summaries of each hold, and the words to highlight. Written by hand from the recorded AI reason. ---------- */
const HOLD = {
  r28: {
    say: 'Claim says *large* bowl. Photo shows the *small* one cracked.',
    claim: ['Large 3L'],
    msg: [],
    photo: ['The narrow one has a crack from the rim to the base'],
    note: 'The message does not say which bowl.',
  },
  r12: {
    say: 'Claim says *Vitamin C*. The broken bottle is labelled *Hyaluronic Acid*.',
    claim: ['Vitamin C Serum'],
    msg: ['vitamin c serum'],
    photo: ["'Hyaluronic Acid Serum 30ml'"],
  },
  r23: {
    say: 'Claim says the spatula is *missing*. Photo shows one *under the bubble wrap*.',
    claim: ['missing'],
    msg: ['spatula was not in the parcel'],
    photo: ['grey silicone spatula partly under it'],
  },
  r30: {
    say: 'Claim says *4* jars broken. Photo shows *3*.',
    claim: ['4 units'],
    msg: ['4 of the 8 spice jars are broken'],
    photo: ['the third has its label stuck on at a slant and the glass is whole'],
  },
  r01: {
    say: 'Claim is for the *whole set*. Only the *sugar* canister is broken.',
    claim: ['Whole set'],
    msg: ['sugar wala tuta hua hai', 'Baaki teen use kar rahi hoon'],
    photo: ['The Sugar one has a large piece gone from its side'],
  },
  r03: {
    say: 'Claim says *wrong item*. The label matches the order, and the customer *did not like it*.',
    claim: ['wrong item'],
    msg: ['Smell is too strong', 'wrong product for my skin'],
    photo: ["'Ubtan Face Cream 50g'"],
  },
  r05: {
    say: 'Claim says *2* candle stands broken. The message says one is *already in use*.',
    claim: ['2 units'],
    msg: ['doosra wala to mandir ke paas laga diya hai'],
    photo: ['A white ceramic candle stand lying on its side'],
  },
  r08: {
    say: 'Claim says the diffuser is *broken*. Only the *carton* looks damaged.',
    claim: ['broken'],
    msg: ['Corner is fully smashed, tape torn'],
    photo: ['white ceramic diffuser standing upright, lid on, its blue indicator light glowing'],
  },
  r11: {
    say: 'Claim asks for *money*. The message asks for a *new lamp*.',
    claim: ['Wants a refund'],
    msg: ['Money back is of no use to me, I only want the same lamp sent again'],
    photo: [],
  },
  r26: {
    say: 'The photo is *too dark* to see the tea strainer.',
    claim: ['broken'],
    msg: ['jaali tooti hui aayi hai'],
    photo: ['Very dark picture with motion blur'],
  },
};
const HOLD_ORDER = ['r28', 'r12', 'r23', 'r30', 'r11', 'r01', 'r08', 'r05', 'r03', 'r26'];

/* ---------- Simulated customer replies, written for this demo ---------- */
const REPLY = {
  r28: {
    text: 'The small one, 1L. I chose the wrong bowl in the form, sorry.',
    lines: [{ sku: 'MBS', qty: 1, issue: 'broken' }],
    end: 'pay',
  },
  r12: {
    text: 'Yes, this is the bottle that came. I had ordered Vitamin C.',
    lines: [{ sku: 'VTC30', qty: 1, issue: 'wrong' }],
    end: 'pay',
    note: 'The store sent the wrong serum, and it was broken. The customer was right to claim, so the full price is due.',
  },
  r23: {
    text: 'Found it, it was under the bubble wrap. Please close this.',
    lines: [{ sku: 'SPTG', qty: 1, issue: 'other' }],
    end: 'close',
    note: 'The spatula arrived. The customer has asked to close the claim.',
  },
  r30: {
    text: 'It is 3. One jar only has a crooked label, I counted it by mistake.',
    lines: [{ sku: 'SPJ100', qty: 3, issue: 'broken' }],
    end: 'pay',
  },
  r01: { text: 'Yes, only the sugar one is broken.', lines: [{ sku: 'CAN4', part: 'sugar', qty: 1, issue: 'broken' }], end: 'pay' },
  r05: { text: 'Only one came broken. The other is fine.', lines: [{ sku: 'CSTK', qty: 1, issue: 'broken' }], end: 'pay' },
  r03: { text: 'It is the cream I ordered. It just did not suit me.', end: 'decline' },
  r08: { text: 'The diffuser is working. Only the box was crushed.', end: 'decline' },
  r11: { text: 'Yes, a new lamp please, before the 27th.', end: 'replace' },
  r26: {
    text: 'Here is a new photo, taken near the window.',
    newPhoto: 'Steel tea strainer on a white plate in daylight. The mesh has come away from the ring along one side.',
    end: 'check',
  },
};

/* ---------- Policy ---------- */
const RULES = {
  2: 'Problems must be reported within 48 hours of delivery. Later than that, no refund.',
  3: 'If the outer box is damaged but the product is fine, no refund.',
  6: 'If the customer changed their mind or did not like it, no refund.',
};
const DECLINE = {
  r03: {
    rule: 6,
    tell: 'Thank you for writing to us. The cream you received is the one you ordered, so we cannot refund it because it did not suit you. If we have understood this wrongly, reply here and we will look again.',
  },
  r08: {
    rule: 3,
    tell: 'We are sorry the box reached you crushed. As the diffuser itself is fine, there is no refund for the box. If anything does not work, reply here and we will look again.',
  },
};
const RULENAME = { 2: 'reported too late', 3: 'only the box is damaged', 6: 'the customer did not like it' };
const LATE_TELL =
  'Thank you for writing to us. This was reported more than 48 hours after delivery, so we cannot refund it. If the date is wrong, reply here and we will look again.';

/* ---------- What to change next time, when Farah overrules a hold. Only one pattern is clear enough to suggest a change. ---------- */
const LEARN = {
  r12: {
    rule: 'If the label shows another product that this store sells, the refund is under ₹600, and it is the same for a broken or a wrong item, mark the claim ready with a note.',
    a: ['Rose face wash, claimed as leaking. Label says neem face wash.', '₹260 either way'],
    b: ['Gift set, claimed as broken. Label shows a single cream.', 'Refund could change'],
  },
};
const ONE_CASE = 'No change suggested. Paying this one does not show the hold was wrong, so claims like this will still be held.';

/* ---------- Results of our two earlier tests, added together (30 claims, then 100). Counted from the test files. ---------- */
const TESTS = {
  claims: 130,
  wrong: 30,
  right: 100,
  rows: [
    ['Claim form alone', 30, 0],
    ['Simple rule', 16, 33],
    ['AI check', 0, 0],
  ],
};

/* ---------- State, in memory only ---------- */
const C = Object.fromEntries(CASES.map((c) => [c.id, c]));
const FORM = Object.fromEntries(CASES.map((c) => [c.id, formAlone(c)[1]]));
const fresh = () => ({
  screen: 'today',
  cur: null,
  ai: true,
  all: false,
  panel: null,
  edit: null,
  msg: null,
  approved: null,
  notice: null,
  learn: {},
  cl: Object.fromEntries(
    CASES.map((c) => [c.id, { st: 'new', how: null, lines: null, pulled: false, q: null, amt: null, replied: false, msg: null }]),
  ),
});
let S = fresh(),
  undo = [];
const snap = () => {
  undo.push(JSON.stringify(S));
  if (undo.length > 40) undo.shift();
};
const held = (id) => AI[id].verdict === 'hold';
/* the hand-written headline and highlights were made for the recorded reasons, so a live answer is shown in its own words */
const hand = (id) => AI === RECORDED && HOLD[id];
const sayOf = (id) => (hand(id) ? HOLD[id].say : AI[id].reason.replace(/\*/g, ''));
const REPLIED = () => HOLD_ORDER.filter((i) => (held(i) && S.cl[i].st === 'new') || ['asked', 'replied'].includes(S.cl[i].st));
/* where a claim sits now */
function bucket(id) {
  const k = S.cl[id];
  if (k.st !== 'new') return k.st;
  if (k.replied) return 'replied';
  if (k.pulled) return 'look';
  if (!S.ai) return 'manual';
  return held(id) ? 'look' : 'ready';
}
const inB = (...b) => CASES.map((c) => c.id).filter((id) => b.includes(bucket(id)));
const due = (id) => (S.cl[id].st === 'new' ? FORM[id] : S.cl[id].amt);
const sum = (ids, f) => ids.reduce((s, i) => s + f(i), 0);
const payable = () => inB('ready', 'topay');

/* ---------- Text helpers ---------- */
const esc = (s) => String(s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]);
const rs = (n) => (n < 0 ? '−' : '') + '₹' + Math.abs(n).toLocaleString('en-IN');
const n1 = (n, a, b) => n + ' ' + (n === 1 ? a : b);
const starred = (s) => esc(s).replace(/\*(.+?)\*/g, '<i>$1</i>');
const plain = (s) => s.replace(/\*/g, '');
const marked = (t, ph, on) => {
  let h = esc(t);
  if (on)
    (ph || []).forEach((p) => {
      const e = esc(p);
      h = h.replace(e, '<mark>' + e + '</mark>');
    });
  return h;
};
const ISSUE = { broken: 'broken', leaking: 'leaking', wrong: 'wrong item', missing: 'missing', other: 'nothing wrong' };
const item = (c, sku) => c.order.items.find((i) => i.sku === sku);
const short = (n) => n.replace(' (works only as a set)', '');
const names = (c) => c.form.lines.map((l) => short(item(c, l.sku).name)).join(', ');
/* what the reply says is due, and whether a finished claim follows it */
const replyAmt = (id) => {
  const R = REPLY[id];
  return R.end === 'pay' ? amount(C[id].order, R.lines) : R.end === 'check' ? FORM[id] : 0;
};
const confirmed = (id) => S.cl[id].replied && (S.cl[id].amt || 0) === replyAmt(id);
const said = (id) => (S.cl[id].replied ? `Customer answered: "${REPLY[id].text}"` : '');
const nowNames = (id) => (S.cl[id].lines || C[id].form.lines).map((l) => short(item(C[id], l.sku).name)).join(', ');
const lineText = (c, l) => {
  const it = item(c, l.sku);
  return (
    (it.parts ? (l.part ? l.part[0].toUpperCase() + l.part.slice(1) + ' only' : 'Whole set') + ', ' : '') +
    n1(l.qty, 'unit', 'units') +
    ', ' +
    ISSUE[l.issue]
  );
};
const question = (id) => S.cl[id].q ?? (S.ai && held(id) ? AI[id].question : NEUTRAL);
const canDecline = (id) => (late(C[id]) ? { rule: 2, tell: LATE_TELL } : DECLINE[id] || null);
const AILAB = (t) => `<p class="ai">${t}</p>`;

const calcHTML = (c, lines, label = 'Refund') => {
  const e = explain(c.order, lines);
  return `<dl class="calc">${e.rows.map((r) => `<div><dt>${esc(r[0])}</dt><dd>${rs(r[1])}</dd></div>`).join('')}<div class="t"><dt>${label}</dt><dd>${rs(e.total)}</dd></div></dl>${e.note ? `<p class="small soft">${e.note}</p>` : ''}`;
};
const picHTML = (id, ring) => {
  const f = FOCUS[id];
  return `<span class="pic" style="--py:${f.py}%"><img src="${src(id)}" width="960" height="720" alt="${esc(ALT[id])}">${ring ? `<span class="ring" style="left:${f.x}%;top:${f.y}%;width:${f.w}%;height:${f.h}%"></span>` : ''}</span>`;
};
const noticeHTML = () =>
  S.notice
    ? `<div class="notice ${S.notice.warn ? 'warn' : ''}" role="status"><p>${esc(S.notice.t)}</p>${S.notice.undo && undo.length ? '<button class="btn bare" data-a="undo" id="undo">Undo</button>' : ''}</div>`
    : '';

/* ---------- Screens ---------- */
function headline() {
  const r = payable().length,
    all = inB('look'),
    pulled = all.filter((i) => S.cl[i].pulled).length,
    q = all.length - pulled,
    w = inB('asked').length,
    rep = inB('replied').length,
    cl = inB('closed', 'declined', 'replace').length,
    p = inB('paid').length,
    m = inB('manual').length,
    a = [];
  if (p) a.push(p + ' refunded');
  if (r) a.push(r + (r === 1 ? ' is' : ' are') + ' ready to pay');
  if (q) a.push(q + (q === 1 ? ' needs' : ' need') + ' one question');
  if (m === CASES.length) a.push('All need your own check');
  else if (m) a.push(m + (m === 1 ? ' needs' : ' need') + ' your own check');
  if (pulled) a.push(pulled + ' you are checking');
  if (rep) a.push(rep + (rep === 1 ? ' has' : ' have') + ' a reply');
  if (w) a.push(w + (w === 1 ? ' waits' : ' wait') + ' for the customer');
  if (cl) a.push(cl + ' closed with no refund');
  return CASES.length + ' refund claims. ' + a.join(', ') + '.';
}
const HOWT = {
  corrected: 'You corrected this claim.',
  asclaimed: 'You chose to pay this as claimed.',
  reply: 'Corrected after the customer replied.',
  confirmed: 'Paid in full after the customer replied.',
  newphoto: 'You checked the new photo.',
};
function whyRow(id) {
  const k = S.cl[id];
  return k.st === 'new' || !k.how ? AI[id].reason : HOWT[k.how] + (k.replied ? ' ' + said(id) : '');
}
function rowDone(id, label) {
  const k = S.cl[id];
  return `<button class="lrow" data-a="open" data-v="${id}" id="o-${id}"><span class="say">${esc(names(C[id]))}</span><span class="meta"><span>${esc(label)}${S.cl[id].replied ? '<br>' + esc(said(id)) : ''}</span><b>${rs(FORM[id])} claimed</b></span></button>`;
}
function today() {
  const look = inB('look', 'manual'),
    scripted = [...HOLD_ORDER, ...look.filter((i) => !HOLD_ORDER.includes(i))].filter(
      (i) => look.includes(i) && !S.cl[i].pulled && held(i) && S.ai,
    ),
    other = look.filter((i) => !scripted.includes(i));
  const big = ['r28', 'r12', 'r23', 'r30'],
    pics = scripted.filter((i) => big.includes(i)),
    rows = scripted.filter((i) => !big.includes(i));
  const rep = inB('replied'),
    ask = inB('asked'),
    shut = inB('replace', 'declined', 'closed'),
    mine = inB('topay'),
    ready = inB('ready'),
    paid = inB('paid');
  const show = S.all ? ready : ready.slice(0, Math.max(5, 9 - mine.length)),
    pay = payable(),
    tot = sum(pay, due);
  const rr = (id, act) =>
    `<div class="rr"><button class="nm" data-a="open" data-v="${id}" id="o-${id}">${esc(nowNames(id))}</button><span class="amt">${rs(due(id))}</span><p class="why">${esc(whyRow(id))}</p>${act}</div>`;
  const left = [];
  if (!S.ai)
    left.push(
      `<div class="notice warn" style="margin:0 0 16px"><p><b>The AI is not available.</b> No claim has been checked, so none is marked ready and nothing will be paid unless you decide it.</p></div>`,
    );
  if (scripted.length)
    left.push(`<div class="gh"><h2>Needs a look</h2></div>
  ${pics.length ? `<div class="pics">${pics.map((id) => `<button class="card" data-a="open" data-v="${id}" id="o-${id}">${picHTML(id)}<span class="cb"><span class="say">${starred(sayOf(id))}</span><span class="meta"><span>${esc(names(C[id]))}</span><b>${rs(FORM[id])} claimed</b></span></span></button>`).join('')}</div>` : ''}
  ${rows.length ? `<div class="sheet">${rows.map((id) => `<button class="lrow${PIC[id] ? ' th' : ''}" data-a="open" data-v="${id}" id="o-${id}">${PIC[id] ? picHTML(id) : ''}<span class="tx"><span class="say">${starred(sayOf(id))}</span><span class="meta"><span>${esc(names(C[id]))}</span><b>${rs(FORM[id])} claimed</b></span></span></button>`).join('')}</div>` : ''}`);
  if (other.length)
    left.push(
      `<div class="gh${left.length && S.ai ? ' gap' : ''}"><h2>${S.ai ? 'You are checking these' : 'Needs your own check'}</h2></div><div class="sheet">${other.map((id) => rowDone(id, S.cl[id].pulled && S.ai ? 'Waiting for your decision' : C[id].form.lines.map((l) => lineText(C[id], l)).join('; '))).join('')}</div>`,
    );
  if (rep.length)
    left.unshift(
      `<div class="gh"><h2>The customer replied</h2></div><div class="sheet" style="margin-bottom:26px">${rep.map((id) => rowDone(id, 'Check and decide')).join('')}</div>`,
    );
  if (ask.length)
    left.push(
      `<div class="gh gap"><h2>Waiting for the customer</h2></div><div class="sheet">${ask.map((id) => rowDone(id, 'Question sent. Nothing refunded yet')).join('')}</div>`,
    );
  if (shut.length)
    left.push(
      `<div class="gh gap"><h2>Closed with no refund</h2></div><div class="sheet">${shut.map((id) => rowDone(id, shutLabel(id))).join('')}</div>`,
    );
  if (!left.length)
    left.push('<div class="gh"><h2>Needs a look</h2></div><div class="box"><p>No open claims. Every claim has a decision.</p></div>');
  const right = [];
  if (mine.length)
    right.push(
      `<div class="gh"><h2>Decided by you</h2></div><div class="sheet" style="margin-bottom:22px">${mine.map((id) => rr(id, `<button class="btn bare" data-a="reopen" data-v="${id}" aria-label="Take back your decision on ${esc(names(C[id]))}">Take back</button>`)).join('')}</div>`,
    );
  if (ready.length)
    right.push(
      `<div class="gh"><h2>Ready to pay</h2></div><div class="sheet">${show.map((id) => rr(id, `<button class="btn bare" data-a="pull" data-v="${id}" id="p-${id}" aria-label="Check this one: ${esc(names(C[id]))}">Check this one</button>`)).join('')}${ready.length > show.length || (S.all && ready.length > 9) ? `<button class="btn bare more" data-a="all" id="all">${S.all ? 'Show fewer' : 'Show all ' + ready.length}</button>` : ''}</div>`,
    );
  if (paid.length)
    right.push(
      `<div class="gh${right.length ? ' gap' : ''}"><h2>Refunded today (simulated)</h2></div><div class="sheet">${paid.map((id) => rr(id, '')).join('')}</div>`,
    );
  if (!right.length)
    right.push(
      `<div class="gh"><h2>Ready to pay</h2></div><div class="box"><p>${S.ai ? 'Nothing is ready to pay yet.' : 'Nothing is ready, because no claim has been checked by the AI.'}</p></div>`,
    );
  const dock = pay.length
    ? `<div class="dock"><div class="wrap"><p><b>${rs(tot)}</b> <span class="soft wd">for ${n1(pay.length, 'refund', 'refunds')}</span><span class="small soft"><br>You see the full list before anything is approved.</span></p><button class="btn pri" data-a="go" data-v="pay" id="review">Review ${n1(pay.length, 'refund', 'refunds')}</button></div></div>`
    : `<div class="dock"><div class="wrap"><p>${paid.length ? 'The ready refunds are done.' : 'Nothing is ready to pay.'}</p>${paid.length ? '<button class="btn pri" data-a="go" data-v="result" id="review">See end of day</button>' : look.length ? `<button class="btn pri" data-a="open" data-v="${look[0]}" id="review">Check the first claim</button>` : '<button class="btn pri" data-a="go" data-v="result" id="review">See end of day</button>'}</div></div>`;
  return {
    dock,
    html: `${noticeHTML()}<div class="lead"><h1 tabindex="-1">${headline()}</h1><p class="soft">The claim form alone would pay all ${rs(sum(CASES, (c) => FORM[c.id]))}. Here, nothing is paid until you approve it, Farah.</p>${S.ai ? AILAB(AI === RECORDED ? 'Reasons are recorded AI answers, some shortened. Pictures are drawings. All demo data.' : (D.source === 'test' ? 'Reasons are test answers, not real AI.' : 'Reasons are live AI answers.') + ' The AI read a written description of each photo. Pictures are drawings.') : ''}${dayBar()}</div><div class="cols"><section>${left.join('')}</section><section>${right.join('')}</section></div>`,
  };
}
function shutLabel(id) {
  const k = S.cl[id];
  return k.st === 'replace' ? 'New item to be sent' : k.st === 'declined' ? 'Declined: ' + RULENAME[k.rule] : 'Closed, nothing to refund';
}

function evidence(id) {
  const c = C[id],
    k = S.cl[id],
    h = hand(id) || {},
    on = !!(S.ai && held(id) && hand(id)),
    hrs = Math.round(hours(c) * 10) / 10;
  const claimed = c.form.lines
    .map((l) => `<p class="big">${marked(short(item(c, l.sku).name), h.claim, on)}</p><p>${marked(lineText(c, l), h.claim, on)}</p>`)
    .join('');
  const dark = id === 'r26';
  const photo = PIC[id]
    ? `<figure class="photo">${picHTML(id, on && FOCUS[id].w)}<figcaption>Drawing standing in for the customer's photo</figcaption></figure>`
    : `<figure class="photo"><div class="words${dark ? ' dark' : ''}">${c.photo === 'none' ? 'No photo sent.' : marked(c.photo, h.photo, on)}</div><figcaption>${c.photo === 'none' ? 'Missing items need no photo.' : 'Written description of the photo. There is no picture in this demo.'}</figcaption></figure>`;
  return `<div class="src"><section class="ev e-claim"><h3>What was claimed</h3>${claimed}<p class="soft">${on && h.claim[0] === 'Wants a refund' ? '<mark>Wants a refund</mark>' : 'Wants a refund'} of ${rs(FORM[id])}</p></section>
 <section class="ev e-msg"><h3>What the message says</h3><p class="msg">${marked(c.message, h.msg, on)}</p>${on && h.note ? `<p class="small soft" style="margin-top:6px">${h.note}</p>` : ''}</section>
 ${k.replied ? `<section class="ev e-ans"><h3>What the customer answered</h3><p class="msg"><b>${esc(REPLY[id].text)}</b></p>${REPLY[id].newPhoto ? `<p class="small" style="margin-top:5px">New photo, in words: ${esc(REPLY[id].newPhoto)}</p>` : ''}</section>` : ''}
 <section class="ev e-order"><h3>What was ordered</h3><ul class="olist">${c.order.items.map((i) => `<li><span>${i.qty} x ${esc(short(i.name))}</span><span>${rs(i.price)}${i.qty > 1 ? ' each' : ''}</span></li>`).join('')}${c.order.discount ? `<li class="soft"><span>Order discount</span><span>${rs(-c.order.discount)}</span></li>` : ''}${c.order.shipping ? `<li class="soft"><span>Shipping</span><span>${rs(c.order.shipping)}</span></li>` : ''}${c.order.already_refunded ? `<li class="soft"><span>Already refunded</span><span>${rs(c.order.already_refunded)}</span></li>` : ''}</ul><p class="small soft" style="margin-top:5px">Reported ${n1(hrs, 'hour', 'hours')} after delivery. The limit is 48.</p></section></div>
 <div class="e-photo"><h3 class="sr">What the photo shows</h3>${photo}
 ${S.ai ? `<div class="ev say2"><h3>${held(id) ? 'Why it was held' : 'Why it was marked ready'}</h3><p>${esc(AI[id].reason)}</p>${AILAB(AI !== RECORDED ? (D.source === 'test' ? 'Test answer, not real AI.' : 'Live AI answer, from the written description of the photo.') : held(id) ? 'The reason and the question are recorded AI answers, demo data.' : 'Recorded AI answer, demo data.')}</div>` : `<div class="ev say2"><p><b>The AI is not available.</b> Compare the four parts yourself.</p></div>`}
 ${PIC[id] ? `<details><summary>${S.ai ? 'Description the AI was given' : 'Photo in words'}</summary><p class="small">${marked(c.photo, h.photo, on)}</p></details>` : ''}</div>`;
}
/* "Nothing wrong" is offered only after the customer has said so */
const saysNothingWrong = (id) => S.cl[id].replied && REPLY[id].end === 'close';
function editor(id) {
  const c = C[id],
    L = S.edit,
    e = check(c, L),
    good = L.filter((l) => PAY.has(l.issue));
  const lines = L.map((l, i) => {
    const it = item(c, l.sku);
    return `<div class="fl"><label>Item<select data-e="sku" data-i="${i}" id="e-s${i}">${c.order.items.map((x) => `<option value="${x.sku}" ${x.sku === l.sku ? 'selected' : ''}>${esc(short(x.name))}</option>`).join('')}</select></label>
 ${it.parts ? `<label>Part<select data-e="part" data-i="${i}" id="e-p${i}"><option value="">Whole set</option>${it.parts.map((p) => `<option ${p.name === l.part ? 'selected' : ''} value="${p.name}">${p.name}</option>`).join('')}</select></label>` : ''}
 <div class="two"><div><span class="small soft">Units</span><div class="stp"><button data-a="dec" data-v="${i}" id="e-d${i}" aria-label="One unit fewer" ${l.qty < 2 ? 'disabled' : ''}>−</button><b aria-live="polite">${l.qty}</b><button data-a="inc" data-v="${i}" id="e-u${i}" aria-label="One unit more" ${l.qty >= it.qty ? 'disabled' : ''}>+</button></div></div>
 <label>Problem<select data-e="issue" data-i="${i}" id="e-i${i}">${Object.keys(ISSUE)
   .filter((k) => k !== 'other' || saysNothingWrong(id))
   .map((k) => `<option value="${k}" ${k === l.issue ? 'selected' : ''}>${ISSUE[k][0].toUpperCase() + ISSUE[k].slice(1)}</option>`)
   .join(
     '',
   )}</select></label></div>${L.length > 1 ? `<button class="btn bare" data-a="rmline" data-v="${i}" style="justify-self:start">Remove this item</button>` : ''}</div>`;
  }).join('');
  return `<div class="act"><h2>Change the claim</h2>${lines}${c.order.items.length > L.length ? '<button class="btn bare" data-a="addline" id="e-add">Add another item</button>' : ''}
 ${e ? `<p class="err" role="alert">${e}</p>` : calcHTML(c, L, 'New refund')}
 <div class="btns" style="margin-top:10px"><button class="btn pri" data-a="panel" data-v="edit2" id="useedit" ${e ? 'disabled style="opacity:.5"' : ''}>${good.length ? 'Next, refund ' + rs(e ? 0 : amount(c.order, good)) : 'Next, no refund'}</button><button class="btn" data-a="panel" data-v="" id="cancel">Cancel</button></div></div>`;
}
function check(c, L) {
  const hit = {},
    seen = new Set();
  for (const l of L) {
    const it = item(c, l.sku),
      k = l.sku + '|' + (l.part || '');
    if (seen.has(k)) return 'The same item is listed twice. Change one or remove it.';
    seen.add(k);
    if (it.parts && l.part) {
      hit[l.sku] = hit[l.sku] || 0;
    } else hit[l.sku] = (hit[l.sku] || 0) + l.qty;
    if (it.parts && !l.part && L.some((x) => x !== l && x.sku === l.sku)) return 'The whole set is already listed. Remove the single part.';
    if (hit[l.sku] > it.qty) return 'That is more than was ordered.';
  }
  return '';
}
function actPanel(id) {
  const b = bucket(id),
    k = S.cl[id],
    c = C[id];
  if (S.panel === 'edit') return editor(id);
  const dec = canDecline(id);
  if (S.panel === 'edit2' || S.panel === 'replace' || S.panel === 'decline') {
    const good = (S.edit || []).filter((l) => PAY.has(l.issue)),
      a = good.length ? amount(c.order, good) : 0;
    const [t, body, btn, act] = {
      edit2: [
        'Tell the customer',
        `<p>${good.length ? `Refund ${rs(a)}, instead of ${rs(FORM[id])} claimed.` : 'Close the claim with no refund.'}</p>`,
        good.length ? 'Save, refund ' + rs(a) : 'Save, no refund',
        'useedit',
      ],
      replace: [
        'Send a replacement',
        `<p>No money is refunded. The store sends the same item again.</p>`,
        'Save, send replacement',
        'replace',
      ],
      decline: [
        'Decline this claim',
        dec ? `<div class="rule"><b>Policy: ${RULENAME[dec.rule]}</b><p>${RULES[dec.rule]}</p></div>` : '',
        'Decline, no refund',
        'decline',
      ],
    }[S.panel];
    return `<div class="act"><h2>${t}</h2>${body}<label for="m" style="margin-top:12px">What the customer is told</label><textarea id="m">${esc(S.msg)}</textarea><div class="btns"><button class="btn pri" data-a="${act}" id="save">${btn}</button><button class="btn" data-a="panel" data-v="${S.panel === 'edit2' ? 'edit1' : ''}" id="cancel">${S.panel === 'edit2' ? 'Back' : 'Cancel'}</button></div></div>`;
  }
  if (b === 'ready')
    return `<div class="act"><h2>Ready to pay ${rs(FORM[id])}</h2>${calcHTML(c, c.form.lines)}<p style="margin:8px 0 12px">It is paid only after you approve the full list.</p><button class="btn pri wide" data-a="go" data-v="today" id="keep">Keep it ready</button><button class="btn bare wide" data-a="pull" data-v="${id}" id="p-${id}">Check this one</button></div>`;
  const opts = `<button class="opt" data-a="panel" data-v="edit" id="x-edit"><span>Change the claim</span><b class="soft">New amount</b></button>
 <button class="opt" data-a="panel" data-v="replace" id="x-rep"><span>Mark as replacement</span><b>${rs(0)}</b></button>
 <button class="opt" data-a="asclaimed" id="x-pay"><span>Pay as claimed anyway</span><b>${rs(FORM[id])}</b></button>
 ${dec ? `<button class="opt" data-a="panel" data-v="decline" id="x-dec"><span>Decline, ${RULENAME[dec.rule]}</span><b>${rs(0)}</b></button>` : `<p class="small soft" style="border-top:1px solid var(--line);padding-top:8px">You cannot decline this one yet. No policy rule says no to it.</p>`}`;
  if (b === 'replied')
    return `<div class="act"><h2>The customer answered</h2><p class="rule">${esc(REPLY[id].text)}</p><button class="btn pri wide" data-a="toreply" id="toreply">Use this answer</button><p class="or">Or decide something else</p>${opts}</div>`;
  if (b === 'look' || b === 'manual')
    return `<div class="act"><label for="q">${b === 'manual' || k.pulled ? 'Question for the customer' : 'One question for the customer'}</label><span class="small soft">You can edit it.</span><textarea id="q">${esc(question(id))}</textarea>
 <button class="btn pri wide" data-a="ask" id="ask">Ask customer</button>
 <p class="or">Or decide now</p>
 ${opts}
 ${k.pulled && !held(id) && S.ai ? `<button class="opt" data-a="putback" id="x-back"><span>Put back in ready to pay</span><b>${rs(FORM[id])}</b></button>` : ''}</div>`;
  const what = {
    topay: ["In today's refunds", `${HOWT[k.how] || ''} ${rs(k.amt || 0)} will be refunded after you approve the list.`],
    replace: ['Marked as replacement', 'No money is refunded. The store sends the same item again.'],
    declined: ['Declined: ' + RULENAME[k.rule], 'No refund. The customer can reply if we have it wrong.'],
    closed: ['Closed', 'There is nothing to refund.'],
    paid: ['Refunded, simulated', rs(k.amt || 0) + ' was sent in the simulation. This cannot be undone here.'],
  }[b];
  return `<div class="act"><h2>${what[0]}</h2><p style="margin:6px 0 12px">${what[1]}</p>${k.replied ? `<p class="rule">${esc(said(id))}</p>` : ''}${k.msg ? `<p class="lab">What the customer is told</p><p style="margin:3px 0 12px">${esc(k.msg)}</p>` : ''}${b === 'topay' || b === 'paid' ? calcHTML(c, k.lines) : ''}${b === 'paid' ? '' : `<button class="btn wide" data-a="reopen" data-v="${id}" id="reopen" style="margin-top:12px">Take back this decision</button>`}</div>`;
}
const sorry = ' If this is not right, reply here and we will look again.';
function draft(id, kind, lines) {
  const c = C[id];
  if (kind === 'decline') return canDecline(id).tell;
  if (kind === 'replace')
    return `We are sorry the ${names(c)} reached you this way. We will send you a new one, so there is no money refund. If you would rather have a refund, reply here.`;
  const g = lines.filter((l) => PAY.has(l.issue));
  return g.length
    ? `Thank you for writing to us. We are refunding ${rs(amount(c.order, g))} for ${g.map((l) => l.qty + ' x ' + short(item(c, l.sku).name) + (l.part ? ' (' + l.part + ')' : '')).join(', ')}.` +
        sorry
    : `Thank you for telling us. We are closing this claim, as there is nothing to refund.` + sorry;
}
function claim() {
  const id = S.cur,
    k = S.cl[id],
    h = held(id) && S.ai;
  const t = h
    ? plain(sayOf(id))
    : !S.ai
      ? 'Check this claim yourself: ' + names(C[id]) + '.'
      : C[id].form.photo_attached
        ? 'The message and photo match this claim.'
        : 'The message matches this claim.';
  return {
    html: `${noticeHTML()}<div class="chead"><button class="btn bare" data-a="go" data-v="today" id="back">Back to all claims</button><h1 tabindex="-1">${esc(t)}</h1></div><div class="look${S.ai && hand(id) && !HOLD[id].photo.length ? ' mfirst' : ''}" id="look">${evidence(id)}${actPanel(id)}</div>`,
    dock:
      ['look', 'manual', 'replied'].includes(bucket(id)) && !S.panel
        ? '<div class="dock jump"><div class="wrap"><button class="btn pri wide" data-a="jump" id="jump">Go to your decision</button></div></div>'
        : '',
  };
}

function reply() {
  const id = S.cur,
    k = S.cl[id],
    c = C[id],
    R = REPLY[id],
    got = k.st === 'replied',
    f = FORM[id];
  const fone = `<div class="fone" role="group" aria-label="What the customer sees on the phone"><div class="bar"><b>Aangan Living</b><span class="small soft">About your order</span></div><div class="chat">
 <div class="bub">${PIC[id] ? picHTML(id) : ''}Hello, thank you for writing to us about your order. ${esc(k.q)}</div>
 ${got ? `<div class="bub me">${R.newPhoto ? '<b>New photo</b><br>' + esc(R.newPhoto) + '<br><br>' : ''}${esc(R.text)}</div>` : ''}</div><div class="ft">Your claim is open. Nothing has been refused.</div></div>`;
  let side;
  if (!got)
    side = `<h1 tabindex="-1">Question sent. ${rs(f)} waits for the answer.</h1><p>The customer gets one polite question and sees that the claim is still open.</p>
  ${R ? `<div class="btns"><button class="btn pri" data-a="simreply" id="simreply">Simulate reply</button><button class="btn" data-a="go" data-v="today" id="later">Leave it waiting</button></div>` : `<p>There is no written reply for this claim in the demo, so it stays waiting.</p><button class="btn pri" data-a="go" data-v="today" id="later">Back to all claims</button>`}
  <button class="btn bare" data-a="takeback" id="takeback" style="margin-left:-8px">Take back the question</button>`;
  else {
    const to = R.end === 'pay' ? amount(c.order, R.lines) : R.end === 'check' ? f : 0,
      L = R.lines || c.form.lines,
      same = to === f;
    const head = {
      pay: same ? `The claim is right. Refund the full ${rs(to)}.` : `Claim corrected. Refund ${rs(to)}, not ${rs(f)}.`,
      close: 'Nothing to refund. The item was found.',
      decline: 'No refund is due under policy.',
      replace: 'Send a new one. No refund is due.',
      check: 'A new photo is here. Please check it yourself.',
    }[R.end];
    const was = lineText(c, c.form.lines[0]),
      l = L[0],
      now = R.end === 'decline' ? 'Not covered' : R.end === 'replace' ? 'Replacement' : lineText(c, l);
    const nm = (x) => esc(short(item(c, x.sku).name));
    side =
      `<h1 tabindex="-1">${head}</h1>` +
      (R.end === 'check'
        ? `<p>The first photo was too dark, so nothing was guessed and nothing was paid. There is no AI answer for the new photo in this demo.</p><div class="ev" style="width:100%"><h3>New photo, written description</h3><p>${esc(R.newPhoto)}</p></div>`
        : `<div class="ba"><div><span class="soft">Claimed</span><span class="n ${same ? '' : 'struck'}">${rs(f)}</span><b>${nm(c.form.lines[0])}</b><br>${was}</div><div class="new"><span>After the reply</span><span class="n">${rs(to)}</span><b>${nm(l)}</b><br>${now}</div></div>`) +
      (R.note ? `<p>${R.note}</p>` : '') +
      (R.end === 'decline'
        ? `<div class="rule" style="margin:0;width:100%"><b>Policy: ${RULENAME[DECLINE[id].rule]}</b><p>${RULES[DECLINE[id].rule]}</p></div>`
        : '') +
      (R.end === 'pay' || R.end === 'check' ? calcHTML(c, L) : '') +
      (S.msg != null
        ? `<div style="width:100%"><label class="lab" for="m">What the customer is told</label><textarea id="m" class="low">${esc(S.msg)}</textarea></div>`
        : '') +
      `<div class="btns">${{ pay: `<button class="btn pri" data-a="acceptreply" id="accept">Add ${rs(to)} to today's refunds</button>`, check: `<button class="btn pri" data-a="acceptreply" id="accept">Photo is clear, add ${rs(f)}</button>`, close: '<button class="btn pri" data-a="acceptreply" id="accept">Close claim, no refund</button>', decline: '<button class="btn pri" data-a="acceptreply" id="accept">Decline politely, no refund</button>', replace: '<button class="btn pri" data-a="acceptreply" id="accept">Mark as replacement</button>' }[R.end]}<button class="btn" data-a="reviewself" id="reviewself">Decide something else</button></div><p class="small soft">The reply was written for this demo${AI === RECORDED ? '' : ', for the recorded question. It may not fit the live one'}.</p>`;
  }
  return {
    html: `${noticeHTML()}<div class="chead" style="padding-bottom:6px"><button class="btn bare" data-a="go" data-v="today" id="back">Back to all claims</button></div><div class="rep">${fone}<div class="side">${side}</div></div>`,
  };
}

function pay() {
  const mine = inB('topay'),
    ready = inB('ready'),
    ids = [...mine, ...ready],
    tot = sum(ids, due),
    ap = S.approved,
    out = [];
  const add = (b, t) => {
    const x = inB(...b);
    if (x.length) out.push(`<li>${x.length} ${t}, ${rs(sum(x, (i) => FORM[i]))}</li>`);
  };
  add(['look', 'manual'], 'still to check');
  add(['asked', 'replied'], 'waiting on the customer');
  add(['replace', 'declined', 'closed'], 'closed with no refund');
  add(['paid'], 'already refunded');
  const row = (id) => {
    const k = S.cl[id],
      c = C[id],
      L = k.lines || c.form.lines,
      d = due(id);
    return `<div class="pr"><div class="w"><b>${esc(L.map((l) => short(item(c, l.sku).name)).join(', '))}</b><div class="small soft">${esc(L.map((l) => lineText(c, l)).join('; '))}${k.how ? '. ' + HOWT[k.how] : ''}${k.replied ? ' ' + esc(said(id)) : ''}</div></div><span class="m">${d !== FORM[id] ? `<s>${rs(FORM[id])}</s>` : ''}${rs(d)}</span>${ap ? '' : `<button class="btn bare" data-a="${k.st === 'new' ? 'pull' : 'reopen'}" data-v="${id}" id="t-${id}" aria-label="Take out ${esc(names(c))}">Take out</button>`}</div>`;
  };
  if (!ids.length) {
    const p = inB('paid').length;
    return {
      html: `${noticeHTML()}<div class="lead"><h1 tabindex="-1">${p ? 'Nothing more to pay right now.' : 'Nothing is ready to pay.'}</h1><p class="soft">${S.ai ? 'Decide a claim first, and it will show up here.' : 'The AI is not available, so no claim was marked ready. You can still decide claims one by one.'}</p></div><div class="btns"><button class="btn pri" data-a="go" data-v="today" id="b1">Back to all claims</button>${p ? '<button class="btn" data-a="go" data-v="result" id="b2">See end of day</button>' : ''}</div>`,
    };
  }
  const box = ap
    ? `<p class="lab">Approved, not sent</p><p class="tot">${rs(tot)}</p><p>${n1(ids.length, 'refund', 'refunds')}. No money has moved.</p><button class="btn pri wide" data-a="simpay" id="simpay">Simulate Razorpay refund</button><button class="btn wide" data-a="unapprove" id="unapprove">Undo approval</button><p class="small soft desk" style="margin-top:10px">In a live store, Razorpay would send each refund back the way the customer paid. This prototype is not connected to Razorpay.</p>`
    : `<p class="lab">Total to refund</p><p class="tot">${rs(tot)}</p><p>${n1(ids.length, 'refund', 'refunds')}</p><button class="btn pri wide" data-a="approve" id="approve">Approve refunds</button><div class="desk"><p class="small soft" style="margin-top:10px">Approving does not send money. You get one more step, and you can undo.</p>${out.length ? `<p class="lab" style="margin-top:14px">Not in this list</p><ul>${out.join('')}</ul>` : ''}</div>`;
  return {
    cls: 'paying',
    html: `${noticeHTML()}<div class="lead"><h1 tabindex="-1">${ap ? `${n1(ids.length, 'refund is', 'refunds are')} approved. Send ${ids.length === 1 ? 'it' : 'them'} when you are ready.` : `Check ${n1(ids.length, 'refund', 'refunds')} before you approve.`}</h1></div><div class="pay${ap ? ' done' : ''}"><div>
 ${mine.length ? `<div class="gh"><h2>Decided by you</h2><span class="soft">${rs(sum(mine, due))}</span></div><div class="sheet" style="margin-bottom:24px">${mine.map(row).join('')}</div>` : ''}
 ${ready.length ? `<div class="gh"><h2>The AI found no mismatch</h2><span class="soft">${rs(sum(ready, due))}</span></div><div class="sheet">${ready.map(row).join('')}</div>` : ''}</div>
 <aside class="act sum" aria-label="Total">${box}</aside></div>`,
  };
}

/* every claim falls in exactly one row; the rows always add up to what the form alone would have paid */
function ledger() {
  const p = inB('paid'),
    r = { paid: { n: p.length, a: sum(p, due) } };
  const less = p.filter((i) => due(i) < FORM[i]),
    more = p.filter((i) => due(i) > FORM[i]),
    fin = [...less, ...inB('declined', 'closed')],
    gap = (i) => FORM[i] - (S.cl[i].st === 'paid' ? due(i) : 0);
  /* avoided counts only what the customer confirmed; the seller's own cuts are kept apart */
  const yes = fin.filter(confirmed),
    own = fin.filter((i) => !confirmed(i));
  r.avoid = { n: yes.length, a: sum(yes, gap), ids: yes };
  r.cut = { n: own.length, a: sum(own, gap), ids: own };
  r.over = { n: more.length, a: sum(more, (i) => FORM[i] - due(i)) };
  const b = (...x) => {
    const i = inB(...x);
    return { n: i.length, a: sum(i, (k) => FORM[k]) };
  };
  r.repl = b('replace');
  r.wait = b('asked', 'replied');
  r.open = b('look', 'manual');
  r.unsent = b('ready', 'topay');
  r.total = sum(CASES, (c) => FORM[c.id]);
  return r;
}
function result() {
  const L = ledger(),
    rows = [
      ['Refunded today', '#1b6a4c', L.paid],
      ['Overpayment avoided', '#ffc21f', L.avoid],
      ['Cut or declined by you, not confirmed', '#d58a5a', L.cut],
      ['Paid above the claim', '#9c2a22', L.over],
      ['Sent as replacement, no cash', '#8f5f86', L.repl],
      ['Waiting for the customer', '#a99eb2', L.wait],
      ['Still to check', '#cfc7d6', L.open],
      ['Ready or approved, not sent', '#8fc0a8', L.unsent],
    ].filter((r) => r[2].n);
  const full = inB('paid').filter((i) => due(i) >= FORM[i]),
    heldFull = full.filter((i) => held(i) && S.cl[i].ai),
    pc = full.length ? Math.round((heldFull.length / full.length) * 1000) / 10 : 0,
    chose = heldFull.filter((i) => !confirmed(i)).length;
  const over = CASES.map((c) => c.id).filter(
    (i) =>
      held(i) &&
      S.cl[i].ai &&
      ['topay', 'paid'].includes(S.cl[i].st) &&
      (S.cl[i].how === 'asclaimed' || (i === 'r12' && S.cl[i].how === 'confirmed')),
  );
  const missed = CASES.map((c) => c.id).filter(
    (i) =>
      !held(i) &&
      S.cl[i].ai &&
      (['declined', 'closed', 'replace'].includes(S.cl[i].st) || (['topay', 'paid'].includes(S.cl[i].st) && due(i) < FORM[i])),
  );
  const open = L.wait.n + L.open.n;
  const h = L.paid.n
    ? `${rs(L.paid.a)} refunded. ${L.avoid.a ? rs(L.avoid.a) + ' of overpayment avoided.' : 'No overpayment avoided yet.'}${open ? ` ${n1(open, 'claim is', 'claims are')} still open.` : ''}`
    : 'Nothing has been refunded yet.';
  const lrn = over
    .map((i) => {
      const x = LEARN[i],
        v = S.learn[i],
        nm = esc(names(C[i]));
      const t =
        S.cl[i].how === 'confirmed'
          ? `${nm}: asking was right, and the full refund was due.`
          : `${nm}: you paid it as claimed, though it was held.`;
      if (!x) return `<div class="lrn"><h3>${t}</h3><p style="margin-top:4px">${ONE_CASE}</p></div>`;
      return `<div class="lrn"><h3>${t}</h3><p style="margin-top:8px">Suggested trial for the next 10 claims like this</p><p class="chg">${x.rule}</p>
  ${v ? `<div class="btns" style="align-items:center"><b role="status">${v === 'yes' ? 'Change accepted.' : 'Change rejected. Claims like this will still be held.'}</b><button class="btn bare" data-a="unlearn" data-v="${i}" id="ul-${i}">Undo</button></div>` : `<div class="btns"><button class="btn pri" data-a="learn" data-v="${i}:yes" id="ly-${i}">Accept change</button><button class="btn" data-a="learn" data-v="${i}:no" id="ln-${i}">Reject</button></div>`}
  <p class="small soft" style="margin-top:14px">The next two similar claims, made up</p><div class="nx"><div class="${v === 'yes' ? 'new' : ''}"><span>${x.a[0]}<br><span class="soft">${x.a[1]}</span></span>${v === 'yes' ? '<span class="tag">Ready, with a note</span>' : '<span class="tag y">Held, one question</span>'}</div><div><span>${x.b[0]}<br><span class="soft">${x.b[1]}</span></span><span class="tag y">Held, one question</span></div></div><p class="small soft" style="margin-top:8px">One claim is not proof, so this is only a trial, and it is a narrow exception to asking when details do not match. You still approve every refund.</p></div>`;
    })
    .join('');
  const todo = over.some((i) => LEARN[i] && !S.learn[i]);
  const pct = (a) => (Math.max(0, a) / L.total) * 100;
  const next = `<div class="btns">${L.unsent.n ? `<button class="btn ${todo ? '' : 'pri'}" data-a="go" data-v="pay" id="b1">Review ${n1(L.unsent.n, 'refund', 'refunds')}</button>` : ''}${open ? `<button class="btn ${todo || L.unsent.n ? '' : 'pri'}" data-a="go" data-v="today" id="b2">Go to the ${n1(open, 'open claim', 'open claims')}</button>` : ''}<button class="btn bare" data-a="restart" id="b3">Start the demo again</button></div>`;
  return {
    html: `${noticeHTML()}<div class="lead"><h1 tabindex="-1">${h}</h1><p class="soft">Refunds and customer replies here are simulated.</p></div><div class="end"><section><div class="box"><h2 class="sr">Where the money went</h2><div class="bars"><div class="bl"><span>If the claim form alone had paid, unchecked</span><b>${rs(L.total)}</b></div><div class="hb" aria-hidden="true"><i style="--c:#5e5067;width:100%"></i></div><div class="bl"><span>With refund check, the same ${CASES.length} claims</span><b>${rs(L.paid.a)} paid</b></div><div class="hb" aria-hidden="true">${rows
      .filter((r) => r[2].a > 0)
      .map((r) => `<i style="--c:${r[1]};width:${pct(r[2].a)}%"></i>`)
      .join('')}</div></div>
 <table class="led"><tbody>${rows.map((r) => `<tr><th scope="row"><span class="sw" style="--c:${r[1]}"></span>${r[0]}</th><td>${r[0][0] === 'O' ? 'in ' : ''}${n1(r[2].n, 'claim', 'claims')}</td><td>${rs(r[2].a)}</td></tr>`).join('')}<tr class="t"><th scope="row">Total claimed</th><td>${CASES.length} claims</td><td>${rs(L.total)}</td></tr></tbody></table>
 <p class="small soft" style="margin-top:8px">Overpayment avoided is the claimed amount minus the correct amount, only where the customer confirmed it. A corrected claim is in both of the first two rows. Waiting claims and your own cuts are not counted as avoided.</p>
 ${L.avoid.n ? `<details><summary>See the ${n1(L.avoid.n, 'claim', 'claims')} behind it</summary><ul class="held">${L.avoid.ids.map((i) => `<li><span>${esc(names(C[i]))}<br><span class="small soft">${rs(FORM[i])} claimed, ${rs(S.cl[i].st === 'paid' ? due(i) : 0)} paid</span></span><b>${rs(FORM[i] - (S.cl[i].st === 'paid' ? due(i) : 0))}</b></li>`).join('')}</ul></details>` : ''}</div>
 <div class="box mt"><h2>How it did against simpler checks</h2><p>Two earlier tests, ${TESTS.claims} invented claims. By the store policy, ${TESTS.wrong} should be questioned first.</p>
 <table class="cmp"><thead><tr><th scope="col">Check</th><th scope="col">Should be held, missed</th><th scope="col">Safe to pay, but held</th></tr></thead><tbody>${TESTS.rows.map(([n, m, f]) => `<tr><th scope="row">${n}</th><td><b>${m}</b> of ${TESTS.wrong}</td><td><b>${f}</b> of ${TESTS.right}</td></tr>`).join('')}</tbody></table>
 <p>The photos were written descriptions and AI wrote the claims. This is not real-world accuracy.</p><p class="small soft" style="margin-top:6px">Simple rule: hold if above ₹800, 3 or more units, or a needed photo is missing.</p></div>
 <div class="box mt"><h2>Held, then paid in full: ${heldFull.length}${full.length ? ` of ${full.length}, ${pc}%` : ''}</h2>${full.length ? `<p>${pc < 5 ? 'Under the target of 5%.' : `<b>Over the target of 5%.</b> Too many claims paid in full had to wait today.`}</p>` : '<p class="soft">Nothing has been paid in full yet. The target is under 5%.</p>'}${heldFull.length ? `<ul class="held">${heldFull.map((i) => `<li><span>${esc(names(C[i]))}<br><span class="small soft">${S.cl[i].replied ? esc(said(i)) : 'Paid because you chose to. The customer was not asked.'}</span></span><b>${rs(due(i))}</b></li>`).join('')}</ul>${heldFull.some((i) => S.cl[i].replied) ? '<p class="small soft">The policy required asking, but the customer still waited.</p>' : ''}` : ''}</div></section>
 <section>${next}<div class="mt"></div><div class="box"><h2 style="margin-bottom:8px">What to change next time</h2>${lrn || '<p>You have not overruled a hold, so there is nothing to change.</p>'}${missed.length ? `<div class="lrn"><h3>${n1(missed.length, 'claim', 'claims')} marked ready by the AI, then changed by you</h3><p>${missed.map((i) => esc(names(C[i]))).join(', ')}. This counts as a miss for the AI.</p></div>` : ''}</div>
 </section></div>`,
  };
}

const ABOUT = `<details class="about" id="about"><summary>About this prototype</summary><div class="in"><div><h3>What is live</h3><ul><li>"Check a claim" sends the order, the message, the photos, your policy and your last corrections to an AI model through this site's server when you press the button. The AI looks at the photos first without being told the claim, and counts what it sees. The answer on the screen is what the AI sent back, after fixed rules checked it.</li><li>"Run these 30 live" sends the 30 invented claims to the AI, with a written description of each photo.</li><li>The number of live checks per day is limited. Answers can be wrong.</li></ul></div>
<div><h3>What is recorded</h3><ul><li>The day of claims starts with recorded AI answers. That AI read written descriptions, not photos.</li><li>Short headlines, yellow highlights and customer replies in the day of claims were written by hand for the demo.</li><li>The four examples have a recorded answer, shown only if live checking is off or fails and you ask for it. It is always marked.</li></ul></div>
<div><h3>What is simulated</h3><ul><li>No money moves and no message is sent. This is a student concept. It is not a Razorpay product and is not connected to Razorpay.</li><li>Aangan Living, Farah, and all sample customers, orders and messages are invented. The example pictures are drawings.</li><li>One claim in three is wrong in the day of claims, on purpose. 30 claims a day is an assumption, 1.5% of 2,000 orders. Invented claims cannot show how accurate this would be in a real store.</li></ul></div>
<div><h3>Who decides what</h3><ul><li>Fixed rules work out every amount, the 48 hour limit, discount shares and the most that can be refunded.</li><li>The AI works out what happened and suggests one question. If anything does not agree, the page asks first and pays nothing.</li><li>The seller approves every refund and can change or reject every answer.</li><li>It does not try to spot edited photos, and it does not score customers.</li><li>This site's server keeps no photos or messages. The AI provider handles them under its own terms, so use made-up claims here. Finished claims and corrections stay in this browser, without photos.</li></ul></div></div></details>`;

/* ---------- The live AI, through this site's own server. Only ever called from a click. The browser never sees a key. ---------- */
let mode; /* undefined: still finding out, 'live', 'test' (fixed answers) or 'off' */
let liveOff = ''; /* why it cannot be used, in plain words */
const MAX_PICS = 3;
const NO_SERVER = 'Live checking needs the server part of this project, and it did not answer.';
const LONGEST_MS = 100_000; /* the server gives up at 90 seconds, so past this no answer is coming */
async function call(path, data, stop) {
  let r, d;
  const late = AbortSignal.timeout(LONGEST_MS);
  const signal = stop ? AbortSignal.any([stop, late]) : late;
  try {
    r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data), signal });
    d = await r.json();
  } catch (e) {
    if (stop?.aborted) throw { message: 'Stopped. Nothing was decided.' };
    if (late.aborted) throw { message: 'The AI took too long, so nothing was decided. Please try again.' };
    throw {
      message:
        r?.status === 413
          ? 'The photos are too large. Use fewer or smaller photos.'
          : r?.status === 504
            ? 'The AI took too long, so nothing was decided. Please try again.'
            : 'The server could not be reached, so nothing was decided. Check your connection and try again.',
    };
  }
  if (!r.ok || !d?.ok) throw { message: String(d?.message || 'Something went wrong, so nothing was decided.'), off: !!d?.off };
  return d;
}
const SRC = { live: ['Live', ''], test: ['Test', 'y'], recorded: ['Recorded', 'g'] };
const srcTag = (k) => `<span class="tag ${(SRC[k] || SRC.recorded)[1]}">${(SRC[k] || SRC.recorded)[0]}</span>`;
async function liveConnect() {
  try {
    const r = await fetch('api/health', { cache: 'no-store' });
    if (!r.ok) throw 0;
    const d = await r.json();
    mode = ['live', 'test'].includes(d.mode) ? d.mode : 'off';
    liveOff = mode === 'off' ? String(d.message || NO_SERVER) : '';
  } catch (e) {
    mode = 'off';
    liveOff = NO_SERVER;
  }
  $('#testbar').hidden = mode !== 'test';
  if (S.screen === 'check') kPart();
  else if (S.screen === 'today') dayPart();
}
/* turns a failed call into words. Some failures switch live checking off for this visit. */
function liveFail(e) {
  if (e?.off) {
    liveOff = e.message;
    return '';
  }
  return e?.message || 'The check did not finish, so nothing was decided.';
}
const clock = (d) =>
  new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });

/* ---------- Check a claim: the working product. It never touches S or the recorded day. ---------- */
const KISS = {
  broken: 'broken',
  leaking: 'leaking',
  wrong: 'wrong item',
  missing: 'missing',
  box_only: 'only the box is damaged',
  changed_mind: 'did not like it',
  customer_damage: 'damaged after delivery',
};
const KDEC = { pay: 'Refund', ask: 'Ask first', no_refund: 'No refund', replace: 'Send a replacement' };
const EX = {
  r28: { t: 'Two glass bowls', s: 'Which one is cracked?', reply: 'The small one, 1L.' },
  r23: { t: 'Missing spatula', s: 'Is it really missing?', reply: 'Found it, it was under the bubble wrap. Please close this.' },
  r12: { t: 'Broken serum', s: 'Is it the right bottle?', reply: 'Yes, this is the bottle that came. I had ordered Vitamin C.' },
  r30: { t: 'Eight spice jars', s: 'How many are broken?', reply: 'It is 3. One jar only has a crooked label, I counted it by mistake.' },
};
const kOrderOf = (id) => ({
  items: C[id].order.items.map(({ name, qty, price }) => ({ name, qty, price })),
  discount: C[id].order.discount,
  shipping: C[id].order.shipping,
  hours: Math.round(hours(C[id]) * 10) / 10,
});
const kBlank = () => ({
  key: 'own',
  order: { items: [{ name: '', qty: 1, price: 0 }], discount: 0, shipping: 0, hours: 5 },
  editing: true,
  message: '',
  photos: [],
  ex: null,
  st: 'idle',
  err: '',
  t0: 0,
  secs: 0,
  ctl: null,
  turns: [],
  rounds: [],
  msg: null,
  fix: null,
  fixOpen: false,
  rej: null,
  done: null,
  sent: false,
  reply: '',
  rphotos: [],
  learnt: null,
  json: '',
});
let K = kBlank(),
  KP = DEFAULT_POLICY,
  kRun = 0;
const KO = { pol: false, ai: false, conv: true };
const KMAX = 5;

/* what this browser remembers: finished claims and the seller's corrections. Never photos. */
const KS = 'refund-check-1';
let KD = { claims: [], fixes: [] },
  kSaves = true,
  kClearing = false;
(() => {
  try {
    const d = JSON.parse(localStorage.getItem(KS) || 'null'),
      ok = (x) => (Array.isArray(x) ? x.filter((i) => i && typeof i === 'object') : []);
    if (d)
      KD = {
        claims: ok(d.claims).slice(0, 50),
        fixes: ok(d.fixes)
          .filter((f) => typeof f.text === 'string')
          .slice(0, 5),
      };
  } catch (e) {
    kSaves = false;
  }
})();
function kSave() {
  KD.claims = KD.claims.slice(0, 50);
  KD.fixes = KD.fixes.slice(0, 5);
  try {
    localStorage.setItem(KS, JSON.stringify(KD));
    kSaves = true;
  } catch (e) {
    kSaves = false;
  }
}

/* photos: opened, turned the right way up, shrunk to 1024 px and saved as JPEG in the page */
async function toJpeg(im, drawing, alt) {
  const w = im.width || im.naturalWidth,
    h = im.height || im.naturalHeight,
    paint = (max) => {
      const k = Math.min(1, max / Math.max(w, h)),
        c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w * k));
      c.height = Math.max(1, Math.round(h * k));
      const g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(im, 0, 0, c.width, c.height);
      return [c];
    };
  const [c] = paint(1024),
    make = (q) => new Promise((ok) => c.toBlob(ok, 'image/jpeg', q));
  let blob = await make(0.85);
  if (blob?.size > 9e5) blob = await make(0.6);
  if (!blob || blob.size > 1e6) throw 0;
  return { blob, thumb: paint(560)[0].toDataURL('image/jpeg', 0.8), drawing: !!drawing, alt: alt || "The customer's photo" };
}
const loadImg = (u) =>
  new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = u;
  });
async function openFile(file) {
  let im;
  try {
    im = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch (e) {
    im = await new Promise((ok, no) => {
      const rd = new FileReader();
      rd.onerror = no;
      rd.onload = () => loadImg(rd.result).then(ok, no);
      rd.readAsDataURL(file);
    });
  }
  return toJpeg(im);
}
async function kPick(input, reply) {
  const files = [...input.files],
    me = K,
    list = reply ? 'rphotos' : 'photos';
  input.value = '';
  if (!files.length) return;
  let bad = 0;
  const room = 3 - me[list].length,
    got = [];
  for (const f of files.slice(0, room)) {
    try {
      got.push(await openFile(f));
    } catch (e) {
      bad++;
    }
  }
  if (K !== me) return;
  me[list] = me[list].concat(got).slice(0, 3);
  if (!reply) kTouch();
  me.err = bad
    ? 'This file could not be opened as a photo. Try a JPEG or PNG photo.'
    : files.length > room
      ? 'Three photos at most. The extra ones were left out.'
      : '';
  if (S.screen === 'check') draw();
}
/* any change to the input after an example was loaded means the recorded answer no longer fits */
const kTouch = () => {
  K.ex = null;
  K.err = '';
};
function kLeave() {
  K.ctl?.abort();
  kRun++;
  if (K.sent && !K.done) kLog('Question sent, no answer yet', 0);
  kSave();
}
async function kLoad(id) {
  kLeave();
  K = kBlank();
  const me = K;
  K.key = id;
  K.order = kOrderOf(id);
  K.editing = false;
  K.message = C[id].message;
  K.ex = id;
  K.loading = true;
  if (S.screen === 'check') draw();
  try {
    const p = await toJpeg(await loadImg(src(id)), true, ALT[id]);
    if (K === me) K.photos = [p];
  } catch (e) {
    if (K === me) K.err = 'The drawing could not be prepared. Add a photo of your own instead.';
  }
  if (K !== me) return;
  K.loading = false;
  if (S.screen === 'check') draw();
}

/* ---------- The order, in the shape the shared amount rules expect ---------- */
const kCase = (o) => ({
  order: { items: o.items.map((i, n) => ({ sku: 'i' + n, ...i })), discount: o.discount, shipping: o.shipping, already_refunded: 0 },
});
function kOrderErr(o) {
  const sub = o.items.reduce((s, i) => s + i.qty * i.price, 0);
  if (!o.items.length || o.items.some((i) => !i.name.trim())) return 'Give every item in the order a name.';
  if (sub <= 0) return 'Put in the price of the items.';
  if (o.discount > sub) return 'The discount is more than the items cost.';
  return '';
}

/* what goes to the server: the order, the policy, the conversation, up to 3 photos and the seller's last corrections */
const b64 = (blob) =>
  new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1));
    r.onerror = no;
    r.readAsDataURL(blob);
  });
async function kRequest(turns) {
  const pics = turns.flatMap((t) => t.photos || []).slice(-MAX_PICS);
  return {
    order: K.order,
    policy: KP,
    images: await Promise.all(pics.map(async (p) => ({ type: 'image/jpeg', data: await b64(p.blob) }))),
    turns: turns.map((t) => ({ from: t.from, text: t.text, photos: (t.photos || []).map((p) => pics.indexOf(p)) })),
    earlier: K.rounds.map((r) => ({
      photo_shows: r.ai.photo_shows,
      decision: r.res.decision,
      affected: r.ai.lines.map((l) => ({ item_index: +l.sku.slice(1), units: l.qty, issue: l.issue })),
      reason: r.ai.reason,
    })),
    corrections: KD.fixes.map((f) => f.text),
  };
}
const kLast = () => K.rounds.at(-1);
const kCur = () => (K.fix?.use ? K.fix.use : kLast()?.res);
const kLine = (o, l) => `${l.qty} x ${o.items[+l.sku.slice(1)].name}, ${KISS[l.issue]}`;
const kSay = (o, r) =>
  (r.decision === 'pay' ? 'Refund ' + rs(r.amount) : KDEC[r.decision]) +
  (r.lines.length ? ': ' + r.lines.map((l) => kLine(o, l)).join('; ') : '');
function kDraft(r) {
  const o = K.order;
  if (r.decision === 'ask') return r.question || NEUTRAL;
  const nm = (l) => `${l.qty} x ${o.items[+l.sku.slice(1)].name}`,
    has = (k) => r.lines.some((l) => l.issue === k);
  if (r.decision === 'pay')
    return (
      `Thank you for writing to us. We are refunding ${rs(r.amount)} for ${r.lines
        .filter((l) => PAY.has(l.issue))
        .map(nm)
        .join(', ')}.` + sorry
    );
  if (r.decision === 'replace')
    return `We are sorry about this. We will send you ${r.lines.length ? r.lines.map(nm).join(', ') : 'a new one'} again, so there is no money refund. If you would rather have a refund, reply here.`;
  if (r.late) return LATE_TELL;
  if (has('customer_damage'))
    return (
      'Thank you for writing to us. From what you told us, the damage happened after delivery, and our refund policy does not cover that.' +
      sorry
    );
  if (has('box_only'))
    return 'We are sorry the box reached you damaged. As the product inside is fine, there is no refund for the box.' + sorry;
  if (has('changed_mind'))
    return 'Thank you for writing to us. You received the item you ordered, so we cannot refund it because it did not suit you.' + sorry;
  return 'Thank you for telling us. We are closing this claim, as there is nothing to refund.' + sorry;
}

/* ---------- The call ---------- */
/* moves to the result, and scrolls only if the result does not fit on the screen as it is */
function kFocus(id) {
  const e = $(id);
  if (!e) return;
  e.focus({ preventScroll: true });
  const b = $('#kout').getBoundingClientRect();
  if (innerWidth <= 860 || b.bottom > innerHeight || b.top < 0) scrollBy(0, b.top - 12);
}
function kFail(m, id) {
  K.st = K.rounds.length ? 'done' : 'idle';
  K.err = m;
  if (S.screen === 'check') {
    draw();
    kFocus(id || '#kerr');
  }
}
async function kGo(recorded) {
  const me = K;
  if (K.st === 'busy' || K.loading || (!recorded && (!mode || liveOff))) return;
  K.err = '';
  const next = K.rounds.length > 0;
  if (!next) {
    const e = kOrderErr(K.order);
    if (e) {
      K.editing = true;
      return kFail(e);
    }
    if (!K.message.trim()) return kFail("Paste the customer's message first.");
  } else if (!K.reply.trim() && !K.rphotos.length) return kFail("Write the customer's reply, or add the new photo, first.");
  if (K.rounds.length >= KMAX) return kFail('Five checks were used on this claim. Decide this one yourself.');
  const turns = [
    ...K.turns,
    { from: 'customer', text: (next ? K.reply : K.message).trim() || '(photo only)', photos: next ? K.rphotos : K.photos },
  ];
  const run = ++kRun,
    mine = () => run === kRun && K === me;
  let r;
  if (recorded) r = { ...EXAMPLE_ANSWERS[K.ex], source: 'recorded', seconds: 0, corrections_used: 0 };
  else {
    K.st = 'busy';
    K.t0 = Date.now();
    K.ctl = new AbortController();
    draw();
    kFocus('#kbusy');
    try {
      r = await call('api/check', await kRequest(turns), K.ctl.signal);
    } catch (e) {
      if (mine()) kFail(liveFail(e));
      return;
    }
    if (!mine()) return;
  }
  K.turns = turns;
  K.rounds.push({ ai: r.ai, res: r.result, secs: r.seconds, source: r.source, model: r.model || '', used: r.corrections_used });
  Object.assign(K, { st: 'done', sent: false, reply: '', rphotos: [], fix: null, fixOpen: false, rej: null, json: '', err: '' });
  K.msg = kDraft(kCur());
  if (S.screen === 'check') {
    draw();
    kFocus('#khero');
  }
}
function kTick() {
  const s = $('#ksecs');
  if (s && K.st === 'busy') s.textContent = n1(Math.round((Date.now() - K.t0) / 1000), 'second', 'seconds');
}
setInterval(() => {
  kTick();
  dayTick();
}, 500);

/* ---------- Seller's record ---------- */
const kKey = (r) =>
  r.decision +
  '|' +
  r.lines
    .map((l) => l.sku + l.qty + l.issue)
    .sort()
    .join();
function kLearn(what, why) {
  const r = kLast();
  K.learnt = Date.now() + Math.random();
  const text = (
    `Order: ${K.order.items.map((i) => i.name).join(', ')}. The AI said: ${kSay(K.order, r.res)}. The seller ${what}.` +
    (why ? ` Why: ${why.trim().slice(0, 160)}` : '')
  ).slice(0, 520);
  KD.fixes.unshift({ id: K.learnt, text });
  KD.fixes = KD.fixes.slice(0, 5);
}
function kLearnFix() {
  if (K.fix?.use && kKey(K.fix.use) !== kKey(kLast().res)) {
    kLearn('changed it to: ' + kSay(K.order, K.fix.use), K.fix.why);
    return true;
  }
  K.learnt = null;
  return false;
}
function kUnlearn() {
  if (K.learnt) KD.fixes = KD.fixes.filter((f) => f.id !== K.learnt);
  K.learnt = null;
}
function kLog(you, amt) {
  const r = kLast(),
    id = Date.now() + Math.random();
  KD.claims.unshift({
    id,
    at: Date.now(),
    what: K.order.items
      .map((i) => i.qty + ' x ' + i.name)
      .join(', ')
      .slice(0, 160),
    msg: K.message.slice(0, 140),
    photos: K.turns.reduce((s, t) => s + (t.photos?.length || 0), 0),
    ai: kSay(K.order, r.res),
    you,
    amount: amt,
    source: r.source,
    secs: K.rounds.reduce((s, x) => s + x.secs, 0),
    checks: K.rounds.length,
  });
  return id;
}
function kFinish(kind) {
  const r = kCur(),
    changed = kind !== 'rejected' && kLearnFix();
  const [you, t] = {
    pay: ['Approved ' + rs(r.amount), `Refund of ${rs(r.amount)} approved`],
    no_refund: ['Closed, no refund', 'Closed with no refund'],
    replace: ['Replacement, no money refunded', 'Marked as replacement'],
    rejected: ["Rejected the AI's answer", 'Answer rejected. This claim is yours to decide.'],
  }[kind];
  const a = kind === 'pay' ? r.amount : 0;
  K.done = { kind, title: t, amount: a, id: kLog(you + (changed ? ', after a change' : ''), a), learnt: !!K.learnt };
  kSave();
}
function kJSON() {
  const r = kLast(),
    u = kCur(),
    o = K.order,
    L = (l) => ({ item: o.items[+l.sku.slice(1)].name, units: l.qty, issue: l.issue }),
    e = u.decision === 'pay' ? explain(kCase(o), u.lines) : null;
  return JSON.stringify(
    {
      currency: 'INR',
      order: o,
      customer_message: K.message,
      photos: K.turns.reduce((s, t) => s + (t.photos?.length || 0), 0),
      ai: {
        source: r.source,
        model: r.model || null,
        seconds: r.secs,
        checks: K.rounds.length,
        photo_shows: r.ai.photo_shows,
        affected: r.ai.lines.map(L),
        customer_wants: r.ai.wants,
        agrees: r.ai.agrees,
        evidence: r.ai.evidence,
        decision: r.ai.decision,
        policy_line: r.ai.policy_line,
        reason: r.ai.reason,
      },
      result: {
        decision: u.decision,
        affected: u.lines.map(L),
        refund_inr: u.amount,
        refund_if_confirmed_inr: u.maybe || 0,
        worked_out: e ? e.rows.map((x) => ({ what: x[0], inr: x[1] })) : [],
        rule_applied: u.rule || null,
        changed_by_seller: !!K.fix?.use,
        message_to_customer: K.msg,
      },
      seller: K.done
        ? { action: K.done.kind, refund_inr: K.done.amount, simulated: true }
        : K.sent
          ? { action: 'question_sent', refund_inr: 0, simulated: true }
          : null,
    },
    null,
    2,
  );
}

/* ---------- Screen ---------- */
const kTiles = (list, where, lock) =>
  list
    .map(
      (p, i) =>
        `<figure class="tile"><img src="${p.thumb}" alt="${esc(p.alt)}">${p.drawing ? '<figcaption>Drawing</figcaption>' : ''}${lock ? '' : `<button type="button" class="tdel" data-a="kdrop" data-v="${where}:${i}" id="kx-${where}-${i}" aria-label="Remove photo ${i + 1}"><span aria-hidden="true">×</span></button>`}</figure>`,
    )
    .join('');
const kAdd = (id, list) =>
  list.length < 3
    ? `<span class="addp"><input type="file" id="${id}" class="sr" accept="image/*" multiple><label class="btn" for="${id}">${list.length ? 'Add another photo' : 'Add a photo'}</label></span>`
    : '';
function kOrderHTML() {
  const o = K.order;
  if (!K.editing)
    return `<ul class="olist ksum">${o.items.map((i) => `<li><span>${i.qty} x ${esc(i.name)}</span><span>${rs(i.price)}${i.qty > 1 ? ' each' : ''}</span></li>`).join('')}<li class="soft small"><span>${o.discount ? 'Discount ' + rs(o.discount) + '. ' : ''}Shipping ${rs(o.shipping)}. Reported ${n1(o.hours, 'hour', 'hours')} after delivery.</span></li></ul>`;
  const f = (k, l, v, x = '') =>
    `<label>${l}<input id="ko-${k}" data-k="o:${k}" type="number" inputmode="numeric" min="0" value="${v}" ${x}></label>`;
  return `<div class="kedit"><div class="ki kih" aria-hidden="true"><span>Item</span><span>Units</span><span>Price each, ₹</span></div>${o.items.map((i, n) => `<div class="ki"><input id="ki-n${n}" data-k="n:${n}" maxlength="80" value="${esc(i.name)}" aria-label="Item ${n + 1} name" placeholder="Item name" autocomplete="off"><input id="ki-q${n}" data-k="q:${n}" type="number" inputmode="numeric" min="1" max="99" value="${i.qty}" aria-label="Item ${n + 1} units"><input id="ki-p${n}" data-k="p:${n}" type="number" inputmode="numeric" min="0" value="${i.price}" aria-label="Item ${n + 1} price each in rupees"><button type="button" class="btn bare" data-a="kdel" data-v="${n}" id="ki-x${n}" aria-label="Remove item ${n + 1}" ${o.items.length < 2 ? 'disabled' : ''}>×</button></div>`).join('')}
 ${o.items.length < 8 ? '<button type="button" class="btn bare" data-a="kaddi" id="kaddi">Add an item</button>' : ''}<div class="k3">${f('discount', 'Order discount, ₹', o.discount)}${f('shipping', 'Shipping paid, ₹', o.shipping)}${f('hours', 'Hours since delivery', o.hours, 'step="any"')}</div></div>`;
}
function claimTab() {
  const lock = K.rounds.length > 0 || K.st === 'busy';
  return {
    html: `<div class="lead kl"><h1 tabindex="-1">Check a refund claim before you pay it.</h1><p class="soft">AI reads the customer's message and photo, live. Fixed rules work out the rupees. You decide.</p></div>
 <div class="exs" role="group" aria-label="Load an example">${Object.keys(EX)
   .map(
     (id) =>
       `<button class="ex" data-a="kload" data-v="${id}" id="kex-${id}" aria-pressed="${K.key === id && (K.ex === id || lock)}"><img src="${src(id)}" width="960" height="720" alt=""><span><b>${EX[id].t}</b><span class="small soft">${EX[id].s}</span></span></button>`,
   )
   .join('')}<button class="btn bare" data-a="kempty" id="kempty">Start empty</button></div>
 <div class="ck"><section class="ev kin" aria-label="The claim"><fieldset id="kform" ${lock ? 'disabled' : ''}>
 <div class="kh"><label class="lab" for="korder">Order</label><select id="korder" data-k="order">${Object.keys(EX)
   .map((id) => `<option value="${id}" ${K.key === id ? 'selected' : ''}>${esc(names2(id))}</option>`)
   .join(
     '',
   )}<option value="own" ${K.key === 'own' ? 'selected' : ''}>Your own order</option></select><button type="button" class="btn bare" data-a="kedit" id="kedit">${K.editing ? 'Done' : 'Edit'}</button></div>
 ${kOrderHTML()}
 <div class="kmp"><div><label class="lab" for="kmsg">Customer's message</label><textarea id="kmsg" data-k="message" maxlength="2000" placeholder="Paste it as it came, English or Hinglish">${esc(K.message)}</textarea></div>
 <div><span class="lab">Photo</span><div class="tiles n${K.photos.length}">${K.loading ? '<p class="small soft">Preparing the drawing.</p>' : kTiles(K.photos, 'p', lock)}</div>${lock ? '' : kAdd('kfile', K.photos)}</div></div></fieldset>
 <div id="krun">${kRunHTML()}</div>
 <details data-o="pol" ${KO.pol ? 'open' : ''}><summary id="kpols">Refund policy the AI follows</summary><label class="sr" for="kpol">Refund policy</label><textarea id="kpol" data-k="policy" maxlength="4000">${esc(KP)}</textarea><p class="small soft">The AI follows your wording. Amounts, the 48 hour limit and the photo rule are fixed in the page and do not change with this text.</p><button class="btn bare" data-a="kpolreset" id="kpolreset">Put the default policy back</button></details></section>
 <section id="kout" aria-label="The result">${kOutHTML()}</section></div>
 ${kListHTML()}`,
  };
}
const names2 = (id) => EX[id].t + ' (' + n1(C[id].order.items.length, 'item', 'items') + ')';
function kPart() {
  if (K.st === 'busy') {
    return;
  }
  const f = document.activeElement?.id;
  const a = $('#krun'),
    b = $('#kout');
  if (a) a.innerHTML = kRunHTML();
  if (b) b.innerHTML = kOutHTML();
  if (f) document.getElementById(f)?.focus({ preventScroll: true });
}
const recBtn = (pri) => `<button class="btn ${pri ? 'pri ' : ''}wide" data-a="krec" id="krec">Show a recorded answer</button>`;
function kRunHTML() {
  if (K.st === 'busy') return '<button class="btn wide" data-a="kstop" id="kstop">Stop</button>';
  if (K.rounds.length)
    return K.done ? '' : '<button class="btn wide" data-a="kreedit" id="kreedit">Change the claim and start over</button>';
  if (liveOff) return K.ex ? recBtn(true) : '<button class="btn pri wide" disabled>Check this claim</button>';
  return `<button class="btn pri wide" data-a="kgo" id="kgo" ${!mode || K.loading ? 'disabled' : ''}>${!mode ? 'Connecting' : 'Check this claim'}</button>`;
}
function kOutHTML() {
  if (K.st === 'busy')
    return `<div class="act"><h2 id="kbusy" tabindex="-1">Checking this claim</h2><p id="ksecs" class="soft">0 seconds</p><ol class="steps"><li class="ok">${K.rounds.length ? 'Reply added to the conversation so far' : 'Order, message and ' + (K.photos.length ? n1(K.photos.length, 'photo', 'photos') : 'no photo') + ' ready'}</li><li class="on">The AI reads them with your policy${KD.fixes.length ? ' and ' + n1(KD.fixes.length, 'past correction', 'past corrections') : ''}</li><li>Fixed rules check the answer and work out the refund</li></ol><p class="small soft">This often takes 5 to 40 seconds.</p></div>`;
  if (K.rounds.length) return kResult();
  const err = K.err ? `<p class="err" id="kerr" role="alert" tabindex="-1">${esc(K.err)}</p>` : '';
  const off = liveOff
    ? `<div class="rule"><p id="kliveoff"><b>${esc(liveOff)}</b></p><p style="margin-top:6px">${K.ex ? 'You can see a recorded answer for this example instead. The day of claims works everywhere.' : 'Load one of the four examples to see a recorded answer. The day of claims works everywhere.'}</p></div>`
    : '';
  return `<div class="act kidle">${err || off ? `<h2>${err ? 'Not checked' : 'Live checking is off here'}</h2>${err}${off}${err && !liveOff && K.ex ? recBtn(false) : ''}` : ''}<h2${err || off ? ' style="margin-top:18px"' : ''}>What you get back</h2>
 <dl class="gets"><div><dt>What to do</dt><dd>Refund, ask, no refund or replacement</dd></div><div><dt>What is wrong</dt><dd>Which item, how many, and the evidence for it</dd></div><div><dt>How much</dt><dd>The exact refund in rupees, line by line</dd></div><div><dt>What to say</dt><dd>One question, or the message to send</dd></div></dl>
 <p class="small soft">There is no claim form. The AI works out the claim from the message, the photo and the order.</p></div>`;
}
function kConv() {
  if (K.turns.length < 2) return '';
  return `<details class="conv" data-o="conv" ${KO.conv ? 'open' : ''}><summary>Conversation so far</summary><div class="talk">${K.turns
    .slice(1)
    .map(
      (t) =>
        `<div class="bub${t.from === 'store' ? ' me' : ''}"><span class="sr">${t.from === 'store' ? 'You' : 'Customer'}: </span>${t.photos?.length ? `<span class="mini">${t.photos.map((p) => `<img src="${p.thumb}" alt="${esc(p.alt)}">`).join('')}</span>` : ''}${esc(t.text)}</div>`,
    )
    .join('')}</div></details>`;
}
function kResult() {
  const r = kLast(),
    a = r.ai,
    u = kCur(),
    o = K.order,
    c = kCase(o),
    mineNow = !!K.fix?.use,
    src2 =
      r.source === 'live'
        ? `Live AI answer, ${n1(r.secs, 'second', 'seconds')}. It can be wrong. You decide.`
        : r.source === 'test'
          ? 'Test answer, not real AI.'
          : 'Recorded answer, written earlier for this drawing. Not live.';
  const jsonBox = K.json
    ? `<label class="lab" for="kjson" style="margin-top:10px">Copying was blocked here. Copy it from this box.</label><textarea id="kjson" readonly>${esc(K.json)}</textarea>`
    : '';
  const foot = `<div class="kfoot"><p class="ai" id="klabel">${src2}${r.used ? ` It was given ${n1(r.used, 'past correction', 'past corrections')} of yours.` : ''}${r.source === 'live' && r.model ? `<br>Answered by ${esc(r.model)}` : ''}</p><button class="btn bare" data-a="kcopy" id="kcopy">Copy result as JSON</button></div><p id="kcopied" class="small" role="status"></p>${jsonBox}`;
  const err = K.err ? `<p class="err" id="kerr" role="alert" tabindex="-1">${esc(K.err)}</p>` : '';
  if (K.done)
    return `<div class="act"><span class="tag${K.done.kind === 'rejected' ? ' g' : ''}">Done</span><h2 id="khero" class="kbig" tabindex="-1">${esc(K.done.title)}</h2><p>${K.done.kind === 'rejected' ? 'Nothing was paid and nothing was sent.' : 'This is simulated. No money moved, and no message was sent.'}${K.done.learnt ? ' Your correction goes with the next checks.' : ''}</p><div class="btns" style="margin:14px 0 4px"><button class="btn pri" data-a="kempty" id="knew">Check another claim</button><button class="btn" data-a="kundo" id="kundo">Undo</button></div>${foot}</div>`;
  const conv = kConv();
  if (K.sent)
    return `<div class="act"><span class="tag y">Waiting</span><h2 id="khero" class="kbig" tabindex="-1">Question sent. Nothing is paid yet.</h2><p class="soft">Sending is simulated. Paste the customer's answer here to check again.</p>${conv}
 ${liveOff ? `<p class="rule"><b>${esc(liveOff)}</b> Checking a reply only works live.</p>` : ''}${err}
 <div class="kmp kr"><div><label class="lab" for="kreply">Customer's reply</label><textarea id="kreply" data-k="reply" maxlength="2000">${esc(K.reply)}</textarea>${EX[K.key] && K.ex ? '<button class="btn bare" data-a="kexreply" id="kexreply">Fill in an example reply</button>' : ''}</div><div><span class="lab">New photo, if any</span><div class="tiles n${K.rphotos.length}">${kTiles(K.rphotos, 'r')}</div>${kAdd('kfile2', K.rphotos)}</div></div>
 <div class="btns"><button class="btn pri" data-a="kgo" id="kagain" ${!mode || liveOff ? 'disabled' : ''}>Check again</button><button class="btn" data-a="kunsend" id="kunsend">Take back the question</button></div>${foot}</div>`;
  if (K.fixOpen) return kFixHTML();
  if (K.rej != null)
    return `<div class="act"><h2 id="khero" tabindex="-1">Reject the AI's answer</h2><p>It said: ${esc(kSay(o, r.res))}.</p>${err}<label class="lab" for="krej" style="margin-top:12px">What was wrong with it?</label><p class="small soft">Your reason is sent with later checks, so a similar claim can be handled your way.</p><textarea id="krej" data-k="rej" maxlength="160">${esc(K.rej)}</textarea><div class="btns"><button class="btn pri" data-a="krejok" id="krejok">Reject the answer</button><button class="btn" data-a="krejno" id="krejno">Cancel</button></div></div>`;
  const prev = K.rounds.at(-2),
    shown = u.decision === 'ask' ? u.maybe : u.amount,
    calc = u.decision === 'pay' || u.maybe > 0;
  const tag = {
    pay: '<span class="tag">Ready to approve</span>',
    ask: '<span class="tag y">Ask first</span>',
    no_refund: '<span class="tag g">Nothing to pay</span>',
    replace: '<span class="tag g">No money back</span>',
  }[u.decision];
  const head = {
    pay: `Refund ${rs(u.amount)}`,
    ask: 'Ask one question. Pay nothing yet.',
    no_refund: `No refund, ${rs(0)}`,
    replace: `Send a new one, refund ${rs(0)}`,
  }[u.decision];
  const lateLine = u.late && !mineNow, // the 48 hour rule is fixed in code, so its line is shown, not the AI's
    pl = lateLine ? 'Problems must be reported within 48 hours of delivery. Later than that, no refund.' : a.policy_line,
    inPol =
      lateLine ||
      (pl &&
        KP.replace(/\s+/g, ' ')
          .toLowerCase()
          .includes(
            pl
              .replace(/^\d+\.\s*/, '')
              .replace(/\s+/g, ' ')
              .toLowerCase(),
          ));
  const go = {
    pay: `<button class="btn pri" data-a="kapprove" id="kapprove">Approve refund of ${rs(u.amount)}</button>`,
    ask: K.rounds.length >= KMAX ? '' : '<button class="btn pri" data-a="ksend" id="ksend">Send question</button>',
    no_refund: '<button class="btn pri" data-a="kapprove" id="kapprove">Close with no refund</button>',
    replace: '<button class="btn pri" data-a="kapprove" id="kapprove">Mark as replacement</button>',
  }[u.decision];
  return `<div class="act kres k-${u.decision}">${tag}${mineNow ? ' <span class="tag g">Changed by you</span>' : ''}<h2 id="khero" class="kbig" tabindex="-1">${head}</h2>
 ${u.decision === 'ask' && u.maybe ? `<p class="kmaybe">${rs(u.maybe)} would be due if the customer confirms what the AI read.</p>` : ''}
 ${mineNow ? `<p>You changed the AI's answer, which was: ${esc(kSay(o, r.res))}. <button class="lnk" data-a="kback" id="kback">Go back to it</button></p>` : u.rule ? `<p>${esc(u.rule)}</p>` : `<p id="kreason">${esc(a.reason)}</p>`}
 ${prev && !mineNow ? `<p class="kwas">Before the reply: ${esc(kSay(o, prev.res))}</p>` : ''}${err}
 <div class="kcols"><div><h3>What the AI found</h3>${a.lines.length ? `<ul class="found">${a.lines.map((l) => `<li><b>${esc(o.items[+l.sku.slice(1)].name)}</b><span>${l.qty} of ${o.items[+l.sku.slice(1)].qty}, ${KISS[l.issue]}</span></li>`).join('')}</ul>` : `<p>${u.decision === 'ask' ? 'Not settled yet. It depends on the answer.' : 'No item with a problem.'}</p>`}${a.notes.map((n) => `<p class="small">${esc(n)}</p>`).join('')}
 <h3 class="lh">Evidence</h3><ul class="evd">${a.evidence.map((e) => `<li><span class="from f-${e.from}">${e.from[0].toUpperCase() + e.from.slice(1)}</span><span>${esc(e.detail)}</span></li>`).join('')}</ul>${u.rule && !mineNow ? `<p class="small soft" style="margin-top:8px">The AI's own reason: ${esc(a.reason)}</p>` : ''}</div>
 <div><h3>${u.decision === 'ask' && calc ? 'What it would come to' : 'How the amount was worked out'}</h3>${calc ? calcHTML(c, u.lines, u.decision === 'ask' ? 'If confirmed' : 'Refund') : `<p>${u.decision === 'ask' ? 'Nothing yet. The amount is worked out after the answer.' : 'No money goes back, so there is nothing to work out.'}</p>`}
 ${pl ? `<h3 class="lh">${inPol ? 'Policy line used' : "Policy, in the AI's words"}</h3><p class="rule">${esc(pl)}</p>` : ''}</div></div>
 ${a.photo_shows ? `<details data-o="ai" ${KO.ai ? 'open' : ''}><summary>What the AI saw in the photo</summary><p style="padding-bottom:8px">${esc(a.photo_shows)}</p></details>` : ''}${conv}
 <label class="lab" for="kout-m">${u.decision === 'ask' ? 'Question for the customer' : 'Message to the customer'}</label><textarea id="kout-m" class="low" data-k="msg" maxlength="1000">${esc(K.msg)}</textarea>
 ${u.decision === 'ask' && K.rounds.length >= KMAX ? '<p class="rule">Five checks were used on this claim. Use "Change the result" to decide it yourself.</p>' : ''}
 <div class="btns kact">${go}<button class="btn" data-a="kfix" id="kfix">Change the result</button><button class="btn" data-a="kreject" id="kreject">Reject the AI's answer</button></div>${foot}</div>`;
}
/* the seller's own version. Fixed rules still work out the money. */
function kFixRes() {
  const f = K.fix,
    c = kCase(K.order),
    good = f.lines.filter((l) => PAY.has(l.issue)),
    a = good.length ? amount(c.order, good) : 0;
  return {
    decision: f.decision,
    lines: f.lines,
    amount: f.decision === 'pay' ? a : 0,
    maybe: f.decision === 'ask' ? a : 0,
    rule: '',
    late: f.decision === 'no_refund' && K.order.hours > 48,
    question: kLast().res.question || NEUTRAL,
  };
}
function kFixErr() {
  const f = K.fix,
    n = {};
  for (const l of f.lines) {
    n[l.sku] = (n[l.sku] || 0) + l.qty;
    if (n[l.sku] > K.order.items[+l.sku.slice(1)].qty) return 'That is more units than were ordered.';
  }
  if (f.decision === 'pay' && !kFixRes().amount) return 'Add an item with a problem the store refunds, or choose no refund.';
  return '';
}
function kFixHTML() {
  const f = K.fix,
    o = K.order,
    u = kFixRes(),
    e = kFixErr();
  return `<div class="act"><h2 id="khero" tabindex="-1">Change the result</h2><div class="fl"><label>What to do<select id="kf-d" data-k="fd">${Object.keys(
    KDEC,
  )
    .filter((k) => k !== 'ask' || K.rounds.length < KMAX)
    .map((k) => `<option value="${k}" ${k === f.decision ? 'selected' : ''}>${KDEC[k]}</option>`)
    .join('')}</select></label></div>
 ${f.lines
   .map(
     (l, i) =>
       `<div class="fl kfl"><label>Item<select id="kf-s${i}" data-k="fs:${i}">${o.items.map((x, n) => `<option value="i${n}" ${l.sku === 'i' + n ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label><div><span class="small soft">Units</span><div class="stp"><button data-a="kfdec" data-v="${i}" id="kf-m${i}" aria-label="One unit fewer" ${l.qty < 2 ? 'disabled' : ''}>−</button><b aria-live="polite">${l.qty}</b><button data-a="kfinc" data-v="${i}" id="kf-p${i}" aria-label="One unit more" ${l.qty >= o.items[+l.sku.slice(1)].qty ? 'disabled' : ''}>+</button></div></div><label>Problem<select id="kf-i${i}" data-k="fi:${i}">${Object.keys(
         KISS,
       )
         .map((k) => `<option value="${k}" ${k === l.issue ? 'selected' : ''}>${KISS[k][0].toUpperCase() + KISS[k].slice(1)}</option>`)
         .join('')}</select></label><button class="btn bare" data-a="kfrm" data-v="${i}" id="kf-x${i}">Remove</button></div>`,
   )
   .join('')}
 <button class="btn bare" data-a="kfadd" id="kf-add">Add an item</button>
 ${e ? `<p class="err" role="alert">${e}</p>` : f.decision === 'pay' ? calcHTML(kCase(o), f.lines, 'New refund') : `<p style="margin:8px 0"><b>${KDEC[f.decision]}. ${rs(0)} is refunded.</b></p>`}
 ${f.decision === 'pay' && o.hours > 48 ? '<p class="rule">This was reported after the 48 hour limit. Paying it goes against your policy.</p>' : ''}
 <label class="lab" for="kf-w">Why? The AI reads this next time.</label><textarea id="kf-w" class="low" data-k="fw" maxlength="160" placeholder="For example: we always replace serum bottles, never refund">${esc(f.why)}</textarea>
 <div class="btns" style="margin-top:10px"><button class="btn pri" data-a="kfok" id="kf-ok" ${e ? 'disabled' : ''}>${f.decision === 'pay' && !e ? 'Use this, refund ' + rs(u.amount) : 'Use this'}</button><button class="btn" data-a="kfno" id="kf-no">Cancel</button></div></div>`;
}
function kListHTML() {
  const L = KD.claims,
    paid = L.reduce((s, c) => s + (+c.amount || 0), 0);
  return `<div class="kbottom"><section><div class="gh"><h2>Your claims</h2>${L.length ? `<span class="soft">${n1(L.length, 'claim', 'claims')}, ${rs(paid)} approved, simulated</span>` : ''}</div><div class="sheet">${L.length ? L.map((c) => `<div class="kc"><div><b>${esc(c.what)}</b><p class="small soft">"${esc(c.msg)}${String(c.msg).length >= 140 ? '...' : ''}" ${n1(+c.photos || 0, 'photo', 'photos')}</p><p class="small"><b>AI:</b> ${esc(c.ai)} ${srcTag(c.source)}</p><p class="small"><b>You:</b> ${esc(c.you)}</p></div><div class="kcr"><b>${rs(+c.amount || 0)}</b><span class="small soft">${esc(clock(+c.at || 0))}${+c.secs ? `<br>${n1(+c.checks || 1, 'check', 'checks')}, ${+c.secs} s` : ''}</span></div></div>`).join('') : '<p class="kc soft">Claims you finish are listed here.</p>'}</div>
 <p class="small soft" style="margin-top:8px">${kSaves ? 'Kept in this browser only. Photos are never kept.' : 'This browser does not allow saving, so the list is gone when you close the page.'}</p>
 ${L.length || KD.fixes.length ? (kClearing ? '<div class="btns" style="align-items:center"><b>Clear all claims and corrections?</b><button class="btn" data-a="kclear2" id="kclear2">Yes, clear</button><button class="btn bare" data-a="kclear0" id="kclear0">Keep them</button></div>' : '<button class="btn bare" data-a="kclear" id="kclear" style="margin-left:-8px">Clear claims and corrections</button>') : ''}</section>
 <section><div class="gh"><h2>How you decided before</h2><span class="soft">${KD.fixes.length} of 5</span></div><div class="sheet">${KD.fixes.length ? KD.fixes.map((f, i) => `<div class="kc"><p class="small">${esc(f.text)}</p><button class="btn bare" data-a="kforget" data-v="${i}" id="kforget-${i}" aria-label="Remove correction ${i + 1}">Remove</button></div>`).join('') : '<p class="kc soft">When you change or reject an answer, it is listed here and sent with every later check.</p>'}</div></section></div>`;
}
/* typing in the form. Only changes that alter the layout redraw the page. */
function kInput(t) {
  const [k, x] = t.dataset.k.split(':'),
    v = t.value,
    o = K.order,
    num = (d, lo, hi) => {
      const n = parseFloat(v);
      return Number.isFinite(n) ? Math.min(hi, Math.max(lo, d ? n : Math.round(n))) : lo;
    };
  if (k === 'message') {
    K.message = v;
    kTouch();
    kPart();
  } else if (k === 'policy') {
    KP = v;
    if (!K.rounds.length) {
      kTouch();
      kPart();
    }
  } else if (k === 'reply') K.reply = v;
  else if (k === 'msg') K.msg = v;
  else if (k === 'rej') K.rej = v;
  else if (k === 'fw') K.fix.why = v;
  else if ('nqpo'.includes(k)) {
    K.key = 'own';
    $('#korder').value = 'own';
    kTouch();
    if (k === 'n') o.items[x].name = v;
    if (k === 'q') o.items[x].qty = num(0, 1, 99);
    if (k === 'p') o.items[x].price = num(0, 0, 1e6);
    if (k === 'o') o[x] = x === 'hours' ? num(1, 0, 9999) : num(0, 0, 1e6);
    kPart();
  }
}
function kChange(t) {
  const [k, x] = t.dataset.k.split(':'),
    v = t.value;
  if (k === 'order') {
    K.key = v;
    kTouch();
    if (v === 'own') {
      K.order = kBlank().order;
      K.editing = true;
    } else {
      K.order = kOrderOf(v);
      K.editing = false;
    }
    draw();
    return;
  }
  if (k === 'fd') {
    K.fix.decision = v;
    draw();
  } else if (k === 'fs') {
    const l = K.fix.lines[x];
    l.sku = v;
    l.qty = Math.min(l.qty, K.order.items[+v.slice(1)].qty);
    draw();
  } else if (k === 'fi') {
    K.fix.lines[x].issue = v;
    draw();
  } else if ('qpo'.includes(k)) {
    const s = { q: () => K.order.items[x].qty, p: () => K.order.items[x].price, o: () => K.order[x] }[k]();
    if (String(s) !== t.value) t.value = s;
  }
}
const KACT = {
  kload(v) {
    kLoad(v);
    return 0;
  },
  kempty() {
    kLeave();
    K = kBlank();
    draw();
    kFocusIn('#kmsg');
    return 0;
  },
  kedit() {
    K.editing = !K.editing;
  },
  kaddi() {
    K.order.items.push({ name: '', qty: 1, price: 0 });
    K.key = 'own';
    kTouch();
    draw();
    $('#ki-n' + (K.order.items.length - 1))?.focus();
    return 0;
  },
  kdel(v) {
    K.order.items.splice(+v, 1);
    K.key = 'own';
    kTouch();
    draw();
    $('#kaddi')?.focus({ preventScroll: true });
    return 0;
  },
  kdrop(v) {
    const [w, i] = v.split(':');
    (w === 'p' ? K.photos : K.rphotos).splice(+i, 1);
    if (w === 'p') kTouch();
    draw();
    $(w === 'p' ? '#kfile' : '#kfile2')?.focus({ preventScroll: true });
    return 0;
  },
  kpolreset() {
    KP = DEFAULT_POLICY;
    if (!K.rounds.length) K.err = '';
  },
  kgo() {
    kGo();
    return 0;
  },
  krec() {
    kGo(true);
    return 0;
  },
  kstop() {
    K.ctl?.abort();
    return 0;
  },
  kreedit() {
    kLeave();
    Object.assign(K, {
      turns: [],
      rounds: [],
      st: 'idle',
      sent: false,
      fix: null,
      fixOpen: false,
      rej: null,
      msg: null,
      err: '',
      reply: '',
      rphotos: [],
    });
    draw();
    kFocusIn('#kmsg');
    return 0;
  },
  ksend() {
    const q = K.msg.trim();
    if (!q) {
      K.err = 'Write a question first.';
      return;
    }
    K.err = '';
    kLearnFix();
    kSave();
    K.turns.push({ from: 'store', text: q, photos: [] });
    K.sent = true;
    KO.conv = true;
    draw();
    kFocus('#khero');
    return 0;
  },
  kunsend() {
    kUnlearn();
    kSave();
    K.msg = K.turns.pop().text;
    K.sent = false;
    K.err = '';
  },
  kexreply() {
    K.reply = EX[K.key].reply;
    draw();
    $('#kreply').focus({ preventScroll: true });
    return 0;
  },
  kapprove() {
    K.err = '';
    kFinish(kCur().decision);
    draw();
    kFocus('#khero');
    return 0;
  },
  kundo() {
    KD.claims = KD.claims.filter((c) => c.id !== K.done.id);
    kUnlearn();
    K.done = null;
    kSave();
    draw();
    kFocus('#khero');
    return 0;
  },
  kfix() {
    const u = kCur();
    if (!K.fix) K.fix = { decision: u.decision, lines: u.lines.map((l) => ({ ...l })), why: '', use: null };
    K.fixOpen = true;
    K.err = '';
    draw();
    kFocus('#khero');
    return 0;
  },
  kfinc(v) {
    K.fix.lines[v].qty++;
  },
  kfdec(v) {
    K.fix.lines[v].qty--;
  },
  kfrm(v) {
    K.fix.lines.splice(+v, 1);
    draw();
    $('#kf-add').focus({ preventScroll: true });
    return 0;
  },
  kfadd() {
    const n = K.order.items.findIndex((x, i) => !K.fix.lines.some((l) => l.sku === 'i' + i));
    K.fix.lines.push({ sku: 'i' + Math.max(0, n), qty: 1, issue: 'broken' });
  },
  kfok() {
    if (kFixErr()) return;
    K.fix.use = JSON.parse(JSON.stringify(kFixRes()));
    K.fixOpen = false;
    K.msg = kDraft(K.fix.use);
    draw();
    kFocus('#khero');
    return 0;
  },
  kfno() {
    K.fixOpen = false;
    const u = K.fix.use;
    if (u) Object.assign(K.fix, { decision: u.decision, lines: u.lines.map((l) => ({ ...l })) });
    else K.fix = null;
    draw();
    $('#kfix')?.focus({ preventScroll: true });
    return 0;
  },
  kback() {
    K.fix = null;
    K.msg = kDraft(kCur());
    draw();
    kFocus('#khero');
    return 0;
  },
  kreject() {
    K.rej = '';
    K.err = '';
    draw();
    $('#krej').focus({ preventScroll: true });
    return 0;
  },
  krejno() {
    K.rej = null;
    K.err = '';
    draw();
    $('#kreject')?.focus({ preventScroll: true });
    return 0;
  },
  krejok() {
    if (!K.rej.trim()) {
      K.err = 'Write a short reason first.';
      draw();
      $('#krej').focus({ preventScroll: true });
      return 0;
    }
    K.err = '';
    kLearn('rejected this answer', K.rej);
    K.fix = null;
    kFinish('rejected');
    K.rej = null;
    draw();
    kFocus('#khero');
    return 0;
  },
  kforget(v) {
    KD.fixes.splice(+v, 1);
    kSave();
    draw();
    return 0;
  },
  kclear() {
    kClearing = true;
    draw();
    $('#kclear0').focus({ preventScroll: true });
    return 0;
  },
  kclear0() {
    kClearing = false;
  },
  kclear2() {
    KD = { claims: [], fixes: [] };
    K.learnt = null;
    kClearing = false;
    kSave();
  },
  kcopy() {
    const t = kJSON(),
      show = (m) => {
        const e = $('#kcopied');
        if (e) e.textContent = m;
      };
    const bad = () => {
      K.json = t;
      draw();
      const b = $('#kjson');
      b?.focus();
      b?.select();
    };
    try {
      navigator.clipboard.writeText(t).then(() => show('Copied. A refund system could read this.'), bad);
    } catch (e) {
      bad();
    }
    return 0;
  },
};
function kFocusIn(s) {
  $(s)?.focus({ preventScroll: innerWidth > 960 });
}

/* ---------- Run the 30 claims live. All or nothing: a failed batch leaves every recorded answer in place. ---------- */
let D = { st: 'idle', n: 0, t0: 0, ctl: null, err: '', at: 0, diff: [], source: 'live', model: '' };
let dRun = 0;
const isLive = () => AI !== RECORDED;
function dayReset() {
  D.ctl?.abort();
  dRun++;
  AI = RECORDED;
  D = { st: 'idle', n: 0, t0: 0, ctl: null, err: '', at: 0, diff: [], source: 'live', model: '' };
}
async function dayGo() {
  if (D.st === 'busy' || !mode || liveOff) return;
  const run = ++dRun,
    mine = () => run === dRun,
    out = {};
  D = { ...D, st: 'busy', n: 0, t0: Date.now(), ctl: new AbortController(), err: '' };
  dayPart();
  $('#dstop')?.focus({ preventScroll: true });
  for (let g = 1; g <= 3; g++) {
    D.n = g;
    dayPart();
    let got = null,
      why = '';
    try {
      got = await call('api/batch', { group: g }, D.ctl.signal);
    } catch (e) {
      why = liveFail(e) || liveOff;
    }
    if (!mine()) return;
    if (!got || !CASES.slice(g * 10 - 10, g * 10).every((c) => got.answers?.[c.id])) {
      D.st = 'idle';
      D.err = `${why || 'The answer for some claims could not be read.'} ${g > 1 ? `Group ${g} of 3 did not finish. ` : ''}All 30 claims keep the ${isLive() ? 'earlier live' : 'recorded'} answers.`;
      dayPart();
      $('#dgo')?.focus({ preventScroll: true });
      return;
    }
    Object.assign(out, got.answers);
    D.source = got.source;
    D.model = got.model;
  }
  AI = out;
  undo = [];
  const t = touch();
  if (S.notice) S.notice = t ? { t: t.trim(), undo: false } : null;
  else if (t) say(t.trim(), false);
  Object.assign(D, {
    st: 'idle',
    at: Date.now(),
    secs: Math.round((Date.now() - D.t0) / 1000),
    diff: CASES.map((c) => c.id).filter((id) => AI[id].verdict !== RECORDED[id].verdict),
  });
  if (['today', 'pay', 'result'].includes(S.screen)) draw();
  $('#dgo')?.focus({ preventScroll: true });
}
function dayTick() {
  const e = $('#dsecs');
  if (e && D.st === 'busy') e.textContent = n1(Math.round((Date.now() - D.t0) / 1000), 'second', 'seconds');
}
function dayPart() {
  const b = $('#dbar');
  if (b) {
    b.outerHTML = dayBar();
  }
}
function dayBar() {
  if (!S.ai) return '<div id="dbar" hidden></div>';
  const L = isLive(),
    err = D.err ? `<p class="err" role="alert">${esc(D.err)}</p>` : '';
  if (D.st === 'busy')
    return `<div class="dbar" id="dbar"><p role="status"><span class="tag y">Running</span> The AI is reading claims ${D.n * 10 - 9} to ${D.n * 10} of 30. <span id="dsecs" class="soft">${n1(Math.round((Date.now() - D.t0) / 1000), 'second', 'seconds')}</span></p><button class="btn" data-a="dstop" id="dstop">Stop</button></div>`;
  return `<div class="dbar" id="dbar"><div><p>${L ? `${srcTag(D.source)} The AI answered all 30 at ${clock(D.at)}, in ${n1(D.secs, 'second', 'seconds')}. ${D.diff.length ? `${n1(D.diff.length, 'verdict differs', 'verdicts differ')} from the recorded ones: ${D.diff.map((i) => esc(names(C[i]))).join(', ')}.` : 'Every verdict is the same as the recorded one.'}${D.source === 'live' && D.model ? ` <span class="small soft">Answered by ${esc(D.model)}</span>` : ''}` : srcTag('recorded') + ' These 30 answers were recorded earlier. A live run uses 3 AI requests.'}</p>${err}${liveOff ? `<p class="small soft">${esc(liveOff)}</p>` : ''}</div><div class="btns">${L ? '<button class="btn bare" data-a="drec" id="drec">Use the recorded answers</button>' : ''}<button class="btn" data-a="dgo" id="dgo" ${!mode || liveOff ? 'disabled' : ''}>${L ? 'Run the 30 again' : 'Run these 30 live'}</button></div></div>`;
}
Object.assign(KACT, {
  dgo() {
    dayGo();
    return 0;
  },
  dstop() {
    D.ctl?.abort();
    return 0;
  },
  drec() {
    dayReset();
    undo = [];
    const t = touch();
    if (t) say(t.trim(), false);
  },
});

/* ---------- Draw ---------- */
const $ = (s) => document.querySelector(s);
const SC = { check: claimTab, today, claim, reply, pay, result };
const nav = (list, on) =>
  list
    .map(([k, t, id]) => `<button data-a="go" data-v="${k}" id="tab-${id || k}" ${on(k) ? 'aria-current="page"' : ''}>${t}</button>`)
    .join('');
function draw(newScreen) {
  const f = document.activeElement?.id,
    r = SC[S.screen]();
  const day = S.screen !== 'check',
    sub = ['claim', 'reply'].includes(S.screen) ? 'today' : S.screen;
  $('#tabs').innerHTML = nav(
    [
      ['check', 'Check a claim'],
      ['today', 'A day of claims', 'day'],
    ],
    (k) => (k === 'check') !== day,
  );
  const subs = day
    ? `<nav class="subs" aria-label="A day of claims">${nav(
        [
          ['today', 'Claims'],
          ['pay', 'Pay'],
          ['result', 'End of day'],
        ],
        (k) => k === sub,
      )}</nav>`
    : '';
  $('#aiswitch').textContent = S.ai ? 'Turn the AI off' : 'Turn the AI back on';
  $('#finish').hidden = !S.ai || !REPLIED().length;
  $('#demo').hidden = S.screen === 'check';
  const m = $('main');
  m.className = (r.dock ? 'docked ' : '') + (r.cls || '');
  const ab = $('#about')?.open;
  m.innerHTML = `<div class="wrap">${subs}${r.html}${ABOUT}</div>${r.dock || ''}`;
  if (ab && !newScreen) $('#about').open = true;
  if (newScreen) {
    scrollTo(0, 0);
    $('main h1')?.focus({ preventScroll: true });
  } else if (f) {
    const e = document.getElementById(f);
    (e || $('main h1'))?.focus({ preventScroll: true });
  }
  document.title = ($('main h1')?.textContent || '') + ' Refund check';
  wire(newScreen);
  jumpBar();
}
function jumpBar() {
  const j = $('.jump');
  if (j) j.style.visibility = $('.act').getBoundingClientRect().top < innerHeight - 150 ? 'hidden' : '';
}
addEventListener('scroll', jumpBar, { passive: true });
/* line from the words in the claim to the part of the photo or message that differs */
function wire(anim) {
  $('.wire')?.remove();
  const g = $('#look');
  if (!g || !S.ai || !held(S.cur) || !hand(S.cur)) return;
  const G = g.getBoundingClientRect(),
    m = g.querySelector('.e-claim mark'),
    card = g.querySelector('.e-claim'),
    ring = g.querySelector('.ring');
  if (!m) return;
  const pm = g.querySelector('.photo mark'),
    mm = g.querySelector('.e-msg mark'),
    R = (e) => {
      const r = e.getClientRects()[0] || e.getBoundingClientRect();
      return {
        l: r.left - G.left,
        t: r.top - G.top,
        r: r.right - G.left,
        b: r.bottom - G.top,
        x: (r.left + r.right) / 2 - G.left,
        y: (r.top + r.bottom) / 2 - G.top,
      };
    };
  const M = R(m),
    K = R(card),
    stack = innerWidth <= 860;
  let d, a, z;
  if (ring || pm) {
    const T = ring ? R(ring) : R(pm),
      P = R(g.querySelector('.photo').firstElementChild);
    if (stack) {
      a = [M.x, K.b];
      z = ring ? [T.x, T.t] : [Math.min(T.x, P.r - 24), P.t];
      const h = (z[1] - a[1]) / 2;
      d = `M${a} C${a[0]} ${a[1] + h} ${z[0]} ${z[1] - h} ${z}`;
    } else {
      a = [K.r, M.y];
      z = ring ? (T.l - K.r > 150 ? [T.x - (T.r - T.l) * 0.36, T.t + (T.b - T.t) * 0.12] : [T.l, T.y]) : [P.l, T.y];
      const w = (z[0] - a[0]) / 2;
      d = `M${a} C${a[0] + Math.max(w, 20)} ${a[1]} ${z[0] - Math.max(w, 20)} ${z[1]} ${z}`;
    }
  } else if (mm) {
    const T = R(mm);
    a = [K.r, M.y];
    z = [K.r, T.y];
    if (stack) {
      a = [K.r - 2, M.y];
      z = [K.r - 2, T.y];
    }
    const o = stack ? 12 : 20;
    d = `M${a} C${a[0] + o} ${a[1]} ${z[0] + o} ${z[1]} ${z}`;
  } else return;
  g.insertAdjacentHTML(
    'beforeend',
    `<svg class="wire ${anim ? 'go' : ''}" aria-hidden="true"><path class="a" pathLength="1" d="${d}"/><path class="b" pathLength="1" d="${d}"/><circle cx="${a[0]}" cy="${a[1]}" r="5"/><circle cx="${z[0]}" cy="${z[1]}" r="5"/></svg>`,
  );
}

/* ---------- Actions ---------- */
/* a message goes with every change the customer did not ask for word by word */
function replyMsg(id) {
  const R = REPLY[id];
  S.msg =
    R.end === 'decline' || R.end === 'replace'
      ? draft(id, R.end)
      : R.end === 'pay' && replyAmt(id) < FORM[id]
        ? draft(id, 'edit', R.lines)
        : null;
}
function useReply(id) {
  const R = REPLY[id],
    msg = S.msg;
  if (R.end === 'pay') put(id, 'topay', R.lines, replyAmt(id) < FORM[id] ? 'reply' : 'confirmed', { msg });
  if (R.end === 'check') put(id, 'topay', C[id].form.lines, 'newphoto');
  if (R.end === 'close') put(id, 'closed', R.lines, 'reply');
  if (R.end === 'decline') put(id, 'declined', null, null, { rule: DECLINE[id].rule, msg });
  if (R.end === 'replace') put(id, 'replace', null, null, { msg });
}
function put(id, st, lines, how, extra) {
  S.cl[id] = { ...S.cl[id], st, lines, how, ai: S.ai, amt: st === 'topay' ? amount(C[id].order, lines) : 0, ...extra };
}
const say = (t, u = true, warn = false) => {
  S.notice = { t, undo: u, warn };
};
function sendAll() {
  const a = S.approved;
  if (!a) return null;
  a.ids.forEach((id) => {
    const k = S.cl[id];
    S.cl[id] = { ...k, amt: due(id), lines: k.lines || C[id].form.lines, st: 'paid' };
  });
  S.approved = null;
  undo = [];
  return [a.ids.length, a.total];
}
/* any change to the list cancels an approval, so nothing unseen can be sent */
function touch() {
  if (S.approved) {
    S.approved = null;
    return ' The approval was cancelled, because the list changed.';
  }
  return '';
}
function toToday() {
  S.screen = 'today';
  S.cur = null;
  S.panel = null;
  S.edit = null;
  S.msg = null;
}
const ACT = {
  ...KACT,
  go(v) {
    S.screen = v;
    S.panel = null;
    S.edit = null;
    S.msg = null;
    S.notice = null;
    return 1;
  },
  open(v) {
    $('#demo').open = false;
    S.cur = v;
    S.panel = null;
    S.edit = null;
    S.msg = null;
    S.notice = null;
    S.screen = ['asked', 'replied'].includes(S.cl[v].st) ? 'reply' : 'claim';
    if (S.cl[v].st === 'replied') replyMsg(v);
    return 1;
  },
  jump() {
    $('.act').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    $('#q').focus({ preventScroll: true });
    return 0;
  },
  all() {
    S.all = !S.all;
  },
  pull(v) {
    snap();
    S.cl[v].pulled = true;
    const t = touch();
    say(`${names(C[v])}: ${rs(FORM[v])} will not be paid until you have checked it.` + t);
    if (S.screen === 'claim') return 1;
  },
  putback() {
    const id = S.cur;
    snap();
    S.cl[id].pulled = false;
    const t = touch();
    toToday();
    say(`${names(C[id])} is back in ready to pay.` + t);
    return 1;
  },
  reopen(v) {
    if (S.cl[v].st === 'paid') return;
    snap();
    const was = S.cl[v];
    S.cl[v] = { ...was, st: 'new', how: null, lines: null, amt: null, rule: null, msg: null, pulled: !held(v) };
    const t = touch();
    say(`Your decision on ${names(C[v])} was taken back.` + t);
    if (S.screen === 'claim') {
      S.panel = null;
      return 1;
    }
  },
  ask() {
    const id = S.cur,
      q = $('#q').value.trim();
    if (!q) {
      $('#q').focus();
      say('Write a question first.', false, true);
      draw();
      $('#q').focus();
      return 0;
    }
    snap();
    S.cl[id].q = q;
    put(id, 'asked', null, null);
    S.notice = null;
    const t = touch();
    if (t) say(t.trim(), false);
    S.screen = 'reply';
    return 1;
  },
  takeback() {
    const id = S.cur;
    snap();
    S.cl[id].st = 'new';
    if (!held(id)) S.cl[id].pulled = true;
    S.screen = 'claim';
    say('The question was taken back.', false);
    return 1;
  },
  simreply() {
    const id = S.cur;
    if (S.cl[id].st !== 'asked') return;
    S.cl[id].st = 'replied';
    S.cl[id].replied = true;
    S.notice = null;
    replyMsg(id);
    return 1;
  },
  toreply() {
    const id = S.cur;
    S.cl[id].st = 'replied';
    S.screen = 'reply';
    S.notice = null;
    replyMsg(id);
    return 1;
  },
  reviewself() {
    const id = S.cur;
    snap();
    S.cl[id].st = 'new';
    if (!held(id)) S.cl[id].pulled = true;
    S.screen = 'claim';
    S.notice = null;
    S.msg = null;
    return 1;
  },
  acceptreply() {
    const id = S.cur,
      R = REPLY[id];
    if (S.cl[id].st !== 'replied') return;
    snap();
    const t = touch(),
      n = names(C[id]);
    useReply(id);
    const a = due(id);
    say(
      {
        pay: `${rs(a)} added to today's refunds for ${nowNames(id)}${a < FORM[id] ? ', down from ' + rs(FORM[id]) : ', in full'}.`,
        check: `${rs(a)} added to today's refunds for ${n}.`,
        close: `${n}: closed, nothing to refund.`,
        decline: `${n}: declined, ${RULENAME[S.cl[id].rule]}.`,
        replace: `${n}: marked as replacement. No cash refund.`,
      }[R.end] + t,
    );
    toToday();
    return 1;
  },
  panel(v) {
    const back = v === 'edit1';
    if (back) v = 'edit';
    S.panel = v || null;
    if (v === 'edit' && !back) S.edit = JSON.parse(JSON.stringify(C[S.cur].form.lines));
    if (!v) S.edit = null;
    S.msg = v === 'edit2' ? draft(S.cur, 'edit', S.edit) : v === 'replace' || v === 'decline' ? draft(S.cur, v) : null;
    S.notice = null;
    setTimeout(() => {
      const e = v === 'edit' ? $('#e-s0') : v ? $('#m') : $('#ask') || $('#toreply');
      e?.focus({ preventScroll: true });
      $('.act')?.scrollIntoView({ block: 'nearest' });
    }, 0);
  },
  inc(v) {
    S.edit[v].qty++;
  },
  dec(v) {
    S.edit[v].qty--;
  },
  rmline(v) {
    S.edit.splice(+v, 1);
  },
  addline() {
    const c = C[S.cur],
      u = c.order.items.find((i) => !S.edit.some((l) => l.sku === i.sku)) || c.order.items[0];
    S.edit.push({ sku: u.sku, qty: 1, issue: 'broken' });
  },
  useedit() {
    const id = S.cur,
      L = S.edit;
    if (check(C[id], L)) return;
    snap();
    const t = touch(),
      good = L.filter((l) => PAY.has(l.issue)),
      n = names(C[id]);
    const msg = S.msg;
    if (good.length) {
      put(id, 'topay', good, 'corrected', { msg });
      const a = S.cl[id].amt;
      say(
        `${n}: claim changed. ${rs(a)} added to today's refunds, ${a === FORM[id] ? 'the same as claimed' : 'instead of ' + rs(FORM[id])}.` +
          t,
      );
    } else {
      put(id, 'closed', L, 'corrected', { msg });
      say(`${n}: closed, nothing to refund.` + t);
    }
    toToday();
    return 1;
  },
  replace() {
    const id = S.cur;
    snap();
    const t = touch();
    put(id, 'replace', null, null, { msg: S.msg });
    toToday();
    say(`${names(C[id])}: marked as replacement. No cash refund.` + t);
    return 1;
  },
  asclaimed() {
    const id = S.cur;
    snap();
    const t = touch();
    put(id, 'topay', C[id].form.lines, 'asclaimed');
    toToday();
    say(`${rs(FORM[id])} added to today's refunds for ${names(C[id])}, as claimed.` + t);
    return 1;
  },
  decline() {
    const id = S.cur,
      d = canDecline(id);
    if (!d) return;
    snap();
    const t = touch();
    put(id, 'declined', null, null, { rule: d.rule, msg: S.msg });
    toToday();
    say(`${names(C[id])}: declined, ${RULENAME[d.rule]}.` + t);
    return 1;
  },
  approve() {
    const ids = payable();
    if (!ids.length) return;
    S.approved = { ids, total: sum(ids, due) };
    S.notice = null;
    return 1;
  },
  unapprove() {
    S.approved = null;
    say('Approval undone. No money has moved.', false);
    return 1;
  },
  simpay() {
    const n = sendAll();
    if (!n) return;
    S.screen = 'result';
    say(`${n1(n[0], 'refund', 'refunds')} sent in the simulation, ${rs(n[1])}.`, false);
    return 1;
  },
  /* demo shortcut: uses the written replies for every open hold, then approves and simulates in one go */
  finish() {
    const left = REPLIED();
    $('#demo').open = false;
    left.forEach((id) => {
      S.cl[id].q = question(id);
      S.cl[id].replied = true;
      replyMsg(id);
      useReply(id);
    });
    S.msg = null;
    S.panel = null;
    S.edit = null;
    S.cur = null;
    const ids = payable();
    S.approved = { ids, total: sum(ids, due) };
    const n = sendAll() || [0, 0];
    S.screen = 'result';
    say(
      `Demo shortcut: ${n1(left.length, 'written reply was', 'written replies were')} used, and ${n1(n[0], 'refund', 'refunds')} approved and simulated in one go. In real use you approve the list yourself.`,
      false,
    );
    return 1;
  },
  learn(v) {
    const [i, x] = v.split(':');
    S.learn[i] = x;
  },
  unlearn(v) {
    delete S.learn[v];
  },
  undo() {
    if (undo.length) {
      S = JSON.parse(undo.pop());
      S.notice = null;
      S.panel = null;
      S.edit = null;
      S.msg = null;
      S.approved = null;
      if (S.screen === 'reply' && S.cl[S.cur].st === 'replied') replyMsg(S.cur);
      say('Undone.', false);
      return 1;
    }
  },
  ai() {
    S.ai = !S.ai;
    S.approved = null;
    undo = [];
    S.panel = null;
    toToday();
    S.notice = S.ai ? { t: 'The AI is back on.' } : null;
    $('#demo').open = false;
    return 1;
  },
  restart() {
    S = fresh();
    undo = [];
    dayReset();
    $('#demo').open = false;
    return 1;
  },
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (!$('#demo').contains(e.target)) $('#demo').open = false;
  if (!b || b.disabled) return;
  const r = ACT[b.dataset.a](b.dataset.v);
  if (r === 0) return;
  draw(!!r);
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'kfile' || e.target.id === 'kfile2') {
    kPick(e.target, e.target.id === 'kfile2');
    return;
  }
  if (e.target.dataset.k) {
    kChange(e.target);
    return;
  }
  const k = e.target.dataset.e;
  if (!k) return;
  const l = S.edit[e.target.dataset.i];
  if (k === 'sku') {
    l.sku = e.target.value;
    delete l.part;
    l.qty = Math.min(l.qty, item(C[S.cur], l.sku).qty);
  } else if (k === 'part') {
    if (e.target.value) l.part = e.target.value;
    else delete l.part;
  } else l.issue = e.target.value;
  draw();
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'q') S.cl[S.cur].q = e.target.value;
  if (e.target.id === 'm') S.msg = e.target.value;
  if (e.target.dataset.k) kInput(e.target);
});
document.addEventListener(
  'toggle',
  (e) => {
    if (e.target.dataset?.o) KO[e.target.dataset.o] = e.target.open;
  },
  true,
);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('#demo').open) {
    $('#demo').open = false;
    $('#demo summary').focus();
  }
});
addEventListener('resize', () => wire(false));
document.fonts?.ready.then(() => wire(false));
S.screen = 'check';
draw(true);
liveConnect();
kLoad('r28');
