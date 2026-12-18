'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  starter,
  price,
  money,
  portion,
  reply,
  secondOrder,
  fits,
  prepList,
} = require('../live/a-dozen-homemade-cookies/batch.js');

function order(overrides) {
  const s = { ...starter, ...overrides };
  const r = price(s);
  assert.equal(r.outlay, r.baking + r.packaging + r.delivery);
  assert.equal(r.ask, r.outlay + r.labor + r.extraPay + r.rounding);
  assert.equal(r.total, r.outlay + r.left);
  assert.ok(r.rounding >= 0 && r.rounding < 100);
  return r;
}

test('The receipt prices a full bake even when only one dozen is spoken for', () => {
  const r = order();
  assert.equal(portion(['Butter', 'sticks', 0.5, 4, 4]), 50);
  assert.equal(r.recipe, 465);
  assert.equal(r.minutes, 43);
  assert.equal(r.ask, 2400);
  assert.equal(r.extra, 6);
  assert.equal(r.left, 1775);
  assert.equal(r.pay, 2477);
  assert.equal(order({ cost: 0 }).recipe, 0);
  assert.equal(order({ cost: 12.25 }).recipe, 1225);
});

test('Asking for a fourth dozen needs a third batch. Adding six more needs one extra box', () => {
  const three = order({ count: 36 });
  const four = order({ count: 48 });
  const full = order({ count: 54 });
  assert.equal(three.batches, 2);
  assert.equal(four.batches, 3);
  assert.equal(four.extra, 6);
  assert.equal(four.ask - three.ask, 1900);
  assert.equal(full.batches, four.batches);
  assert.equal(full.boxes, four.boxes + 1);
  assert.equal(full.ask - four.ask, 400);
  const text = reply({ ...starter, count: 48 }, four, { alternative: true, note: 'on Saturday' });
  assert.match(text, /48 homemade chocolate chip cookies for \$68/);
  assert.match(text, /pickup on Saturday/);
  assert.match(text, /all 54 for \$72/);
  assert.doesNotMatch(text, /hour|\$19.75|profit/);
});

test('Two buyers share one bake and cleanup. Only the delivered order pays for the trip', () => {
  const s = { ...starter, count: 48, split: true, trip: true };
  const a = order(s);
  const b = secondOrder(s, a);
  const unsplit = order({ ...s, count: 54, split: false });
  assert.equal(a.baking + b.baking, unsplit.baking);
  assert.equal(a.minutes + b.minutes, unsplit.minutes);
  assert.equal(b.delivery, 0);
  assert.equal(b.boxes, 1);
  assert.equal(a.delivery, 300);
  assert.equal(b.batches, 3);
  assert.match(prepList(s, a), /Flour · 720 g/);
  assert.match(prepList(s, a), /Second order · 6 cookies in 1 box/);
  assert.doesNotMatch(reply(s, a, { alternative: true }), /last 6/);
  assert.equal(order({ split: true }).ask, 1800);
  assert.equal(order({ count: 36, split: true }).ask, order({ count: 36 }).ask);
});

test('The buyer’s budget can rule out the order, cap it at three dozen or set the quote', () => {
  const s = { ...starter, count: 48, offer: 49 };
  assert.equal(fits(s), 36);
  assert.equal(fits({ ...s, offer: 10 }), 0);
  assert.equal(fits({ ...s, offer: 70 }), 48);
  assert.equal(fits({ ...s, basis: 'dozen' }), null);
  assert.equal(order({ ...s, basis: 'dozen', offer: 15, choice: 'offer' }).total, 6000);
  assert.equal(order({ ...s, choice: 'offer' }).total, 4900);
  assert.equal(order({ ...s, choice: 'offer', offer: 0 }).left, -1975);
  assert.equal(order({ ...s, choice: 'offer', offer: 0, reserve: 10 }).saved, 0);
  assert.equal(order({ reserve: 20 }).saved, 355);
});

test('Gifting time, finishing by hand and quoting completed work', () => {
  const s = { ...starter, choice: 'gift', kind: 'iced', decorate: 4 };
  const r = order(s);
  assert.equal(r.total, r.outlay);
  assert.equal(r.left, 0);
  assert.equal(r.minutes, 91);
  const text = reply(s, r, { stage: 'done' });
  assert.match(text, /iced sugar/);
  assert.match(text, /My time is a gift/);
  assert.doesNotMatch(text, /would|can make/i);
  assert.ok(text.includes(money(r.total)));
  assert.equal(order({ pack: 0, work: 0, cleanup: 0 }).pay, null);
});

test('Each quote balances across tiny, partial and many-batch orders', () => {
  for (const count of [1, 7, 12, 13, 36, 48, 54, 65, 100, 1000, 1200]) {
    for (const batch of [1, 3, 12, 18, 23, 100, 240]) {
      const s = { ...starter, count, yield: batch, split: true };
      const a = order(s);
      if (!a.extra) continue;
      const b = secondOrder(s, a);
      assert.equal(a.count + b.count, a.made);
      assert.equal(a.baking + b.baking, order({ ...s, split: false }).baking);
      assert.equal(a.batches, b.batches);
    }
  }
});
