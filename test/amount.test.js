import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { amount, decide, explain, formAlone } from '../lib/amount.js';
import { CASES } from '../public/shared/cases.js';

const values = JSON.parse(readFileSync(new URL('./fixtures/calc-values.json', import.meta.url)));

test('400 random orders give the same amount and decision as the Python version', () => {
  for (const v of values) {
    assert.equal(amount(v.case.order, v.lines), v.amount, JSON.stringify(v));
    assert.deepEqual(decide(v.case, v.lines, v.wants), v.decide, JSON.stringify(v));
  }
});
test('the rows shown to the seller add up to the refund', () => {
  for (const c of CASES) {
    const e = explain(c.order, c.form.lines);
    if (!c.form.lines.some((l) => l.part))
      assert.equal(
        e.rows.reduce((s, r) => s + r[1], 0),
        e.total,
        c.id,
      );
  }
});
test('shipping goes back only if everything is affected', () => {
  const o = { items: [{ sku: 'a', name: 'A', qty: 2, price: 100 }], discount: 0, shipping: 49, already_refunded: 0 };
  assert.equal(amount(o, [{ sku: 'a', qty: 1, issue: 'broken' }]), 100);
  assert.equal(amount(o, [{ sku: 'a', qty: 2, issue: 'broken' }]), 249);
});
test('the 30 claims, paid by the form alone, come to 27,138', () => {
  assert.equal(
    CASES.reduce((s, c) => s + formAlone(c)[1], 0),
    27138,
  );
});
