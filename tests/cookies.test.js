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
  terms,
  resolveAgreement,
  repack,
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

test('The second pickup is only a preview until the seller confirms the exact order', () => {
  const s = structuredClone(starter);
  const preview = order({ ...s, split: true });
  const second = secondOrder(s, preview);
  assert.equal(preview.total, 1800);
  assert.equal(second.count, 6);
  assert.equal(second.total, 1000);
  assert.equal(second.packaging, 100);
  assert.match(reply(s, order(s)), /12 homemade chocolate chip cookies for \$24 total/);
  assert.match(prepList(s, order(s)), /6 spare cookies/);

  const oldSave = { ...s, split: true };
  resolveAgreement(oldSave);
  assert.equal(order(oldSave).total, 2400);
  const agreed = { ...s, split: true, agreement: terms(s) };
  const reopened = JSON.parse(JSON.stringify(agreed));
  resolveAgreement(reopened);
  assert.equal(order(reopened).total, 1800);
  assert.match(prepList(reopened, order(reopened)), /Second order · 6 cookies in 1 box · \$10/);
  assert.doesNotMatch(reply(reopened, order(reopened)), /\$10/);
  for (const change of [
    { count: 30 },
    { yield: 24 },
    { kind: 'sugar' },
    { rows: s.rows.map(([name, ...values]) => [name + ' A', ...values]) },
    { box: 1.01 },
    { wage: 21 },
    { pack: 4 },
    { trip: true },
    { keep: 0.5 },
  ]) {
    const updated = { ...agreed, ...change };
    resolveAgreement(updated);
    assert.equal(updated.split, false);
    assert.equal(updated.agreement, undefined);
    assert.equal(order(updated).total, order(change).total);
    assert.doesNotMatch(prepList(updated, order(updated)), /Second order/);
  }
});

test('Packing actions preserve per-dozen or gift pricing and release a fixed offer or pickup', () => {
  const dozen = { ...starter, count: 36, choice: 'offer', basis: 'dozen', offer: 18 };
  assert.equal(order(dozen).total, 5400);
  const next = repack(dozen, 37);
  assert.equal(order(next).total, 5550);
  const full = repack(next, order(next).made);
  assert.equal(order(full).total, 8100);
  assert.match(reply(full, order(full)), /54 homemade chocolate chip cookies for \$81 total/);
  assert.equal(order(repack({ ...dozen, basis: 'order' }, 37)).total, 6500);
  assert.equal(order(repack({ ...dozen, choice: 'gift' }, 37)).total, 1975);
  const confirmed = { ...starter, split: true, agreement: terms(starter) };
  assert.equal(order(repack(confirmed, 25)).total, 4600);
  assert.equal(order(confirmed).total, 1800);
  assert.equal(order(repack(repack(confirmed, 13), 12)).total, 2400);
  assert.match(reply(starter, order(), { alternative: true }), /all 18 for \$28 total in 2 boxes/);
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

test('A separate pickup invitation never promises the order prematurely or shares the first buyer’s terms', () => {
  const { pickupReply } = require('../live/a-dozen-homemade-cookies/batch.js');
  const s = { ...starter, count: 25, trip: true };
  const other = secondOrder(s, price({ ...s, split: true }));
  const text = pickupReply(s, other);
  assert.match(text, /pick up 11 homemade chocolate chip cookies for \$15 total/);
  assert.doesNotMatch(text, /delivery|\$46|25 homemade/);
  assert.match(pickupReply({ ...s, split: true }, other), /got you down/);
});

test('One dozen sold alone earns a fresh quote independent of a larger or shared order', () => {
  const { oneDozen } = require('../live/a-dozen-homemade-cookies/batch.js');
  const larger = { ...starter, count: 18 };
  assert.equal(order(larger).total, 2800);
  assert.equal(oneDozen(larger).total, 2400);
  const shared = { ...starter, split: true, agreement: terms(starter) };
  assert.equal(order(shared).total, 1800);
  assert.equal(oneDozen(shared).total, 2400);
  assert.equal(shared.split, true);
  assert.equal(oneDozen({ ...larger, trip: true, choice: 'offer', offer: 15 }).total, 3400);
});

test('A friend can cover only the ingredients and both buyers get the measured size', () => {
  const { pickupReply } = require('../live/a-dozen-homemade-cookies/batch.js');
  const solo = { ...starter, inches: 3.25, choice: 'ingredients' };
  const r = order(solo);
  assert.deepEqual([r.total, r.left], [465, -160]);
  assert.match(reply(solo, r), /3.25 in.*\$4.65 for ingredients/);
  assert.match(reply(solo, r, { stage: 'done' }), /3.25 in.*\$4.65.*ingredients/);
  const confirmed = { ...solo, split: true, agreement: terms(solo) };
  const other = secondOrder(confirmed, order(confirmed));
  assert.equal(order(confirmed).total, 310);
  assert.match(pickupReply(confirmed, other), /3.25 in.*\$10 total/);
  confirmed.inches = 2;
  resolveAgreement(confirmed);
  assert.equal(confirmed.split, false);
});

test('The savings plan earns from booked orders after reserve and never from unclaimed spares', () => {
  const { plan } = require('../live/a-dozen-homemade-cookies/batch.js');
  const solo = { ...starter, goal: 300 };
  assert.deepEqual(plan(solo), { minutes: 43, saved: 0, left: 1775, net: 1775, repeats: 17 });
  assert.deepEqual(plan({ ...solo, split: true }), {
    minutes: 46,
    saved: 0,
    left: 2075,
    net: 2075,
    repeats: 15,
  });
  assert.equal(plan({ ...solo, choice: 'ingredients' }).repeats, null);
  assert.equal(plan({ ...solo, reserve: 100 }).repeats, null);
  for (const reserve of [0, 8, 36, 77, 99]) {
    const { net, repeats } = plan({ ...solo, reserve });
    assert.ok(repeats * net >= 30000);
    assert.ok((repeats - 1) * net < 30000);
  }
});

test('Splitting a gift into two boxes leaves the second pickup intact',()=>{
  const s={...starter,split:true}
  s.agreement=terms(s)
  s.sixes=true
  resolveAgreement(s)
  const r=price(s)
  assert.equal(s.split,true)
  assert.deepEqual([r.boxes,r.total,secondOrder(s,r).total],[2,2000,1000])
  assert.match(reply(s,r),/2 boxes of six/)
})

test('Comparing a new price leaves the confirmed order and its units alone', () => {
  const s={...starter,choice:'offer',quoted:{offer:18,basis:'order'},offer:36,basis:'dozen'};
  assert.deepEqual([price(s).offer,price(s).total],[3600,1800]);
  assert.equal(price({...s,offer:null}).total,1800);
  assert.equal(repack(s,24).choice,'ask');
  const byDozen=repack({...s,quoted:{offer:18,basis:'dozen'},basis:'order'},24);
  assert.equal(price(byDozen).total,3600);
});
