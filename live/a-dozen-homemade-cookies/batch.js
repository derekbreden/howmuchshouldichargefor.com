'use strict';

const CookieBatch = (() => {
  const recipes = {
    chip: { name: 'Chocolate chip', mix: ['Chocolate chips', 'g', 170, 340, 4], minutes: 28, finish: 0 },
    sugar: { name: 'Sugar', mix: ['Sanding sugar', 'g', 25, 100, 3], minutes: 26, finish: 0 },
    iced: { name: 'Iced sugar', mix: ['Icing & colors', 'g', 180, 300, 5], minutes: 36, finish: 4 },
  };
  const starter = {
    kind: 'chip',
    count: 12,
    yield: 18,
    cost: null,
    box: 1,
    overhead: 0.6,
    work: 28,
    cleanup: 12,
    pack: 3,
    decorate: 0,
    wage: 20,
    keep: 0.25,
    trip: false,
    travel: 20,
    gas: 3,
    offer: null,
    basis: 'order',
    choice: 'ask',
    stage: 'quote',
    alt: false,
    split: false,
    weeks: 48,
    orders: 1,
    reserve: 0,
    rows: [
      ['Flour', 'g', 240, 2000, 3.5],
      ['Butter', 'g', 114, 454, 4],
      ['Sugar', 'g', 180, 1000, 2.4],
      ['Eggs', 'each', 1, 12, 3.6],
      recipes.chip.mix,
      ['Vanilla, soda, salt', 'batch', 1, 1, 0.5],
    ],
  };
  const money = (cents) =>
    (cents < 0 ? '−' : '') +
    '$' +
    (Math.abs(cents) / 100).toLocaleString('en-US', {
      minimumFractionDigits: cents % 100 ? 2 : 0,
      maximumFractionDigits: 2,
    });
  const cents = (dollars) => Math.round(100 * dollars);
  const portion = ([, , used, pack, cost]) => Math.round((used * cents(cost)) / pack);
  function price(s, count = s.count, bake = null) {
    const batches = bake ? bake.batches : Math.ceil(count / s.yield);
    const made = batches * s.yield;
    const extra = made - count;
    const boxes = Math.ceil(count / 12);
    const recipe = s.cost === null ? s.rows.reduce((t, r) => t + portion(r), 0) : cents(s.cost);
    // A confirmed second order shares the bake. Boxes, finishing and the trip belong to this buyer.
    const share = s.split ? count / made : 1;
    const fullBake = batches * (recipe + cents(s.overhead));
    const baking = bake ? fullBake - bake.baking : Math.round(fullBake * share);
    const packaging = boxes * cents(s.box);
    const delivery = s.trip ? cents(s.gas) : 0;
    const minutes =
      Math.round(
        ((batches * s.work + s.cleanup) * share +
          s.pack * boxes +
          count * s.decorate +
          (s.trip ? s.travel : 0)) *
          100,
      ) / 100;
    const labor = Math.round((minutes * cents(s.wage)) / 60);
    const extraPay = cents(s.keep) * count;
    const outlay = baking + packaging + delivery;
    const ask = Math.ceil((outlay + labor + extraPay) / 100) * 100;
    const offer =
      s.offer === null ? null : Math.round(cents(s.offer) * (s.basis === 'dozen' ? count / 12 : 1));
    const total = s.choice === 'offer' && offer !== null ? offer : s.choice === 'gift' ? outlay : ask;
    const left = total - outlay;
    const saved = Math.round((Math.max(0, left) * s.reserve) / 100);
    const hourly = (amount) => (minutes ? Math.round(((amount - outlay) * 60) / minutes) : null);
    return {
      count,
      batches,
      made,
      extra,
      boxes,
      recipe,
      baking,
      packaging,
      delivery,
      minutes,
      labor,
      extraPay,
      outlay,
      ask,
      offer,
      total,
      left,
      saved,
      pay: hourly(total),
      offerPay: offer === null ? null : hourly(offer),
      rounding: ask - outlay - labor - extraPay,
    };
  }

  function secondOrder(s, r) {
    if (!r.extra) return null;
    const buyer = { ...s, choice: 'ask', split: true, trip: false, offer: null };
    return price(buyer, r.extra, r);
  }

  function pickupReply(s, other) {
    const item = recipes[s.kind].name.toLowerCase() + (other.count === 1 ? ' cookie' : ' cookies');
    const order = other.count + ' homemade ' + item + ' for ' + money(other.total) + ' total';
    return s.split
      ? 'I’ve got you down for ' + order + '. What time works for pickup?'
      : 'I’m planning a batch. Would you like to pick up ' + order + '? I’ll confirm once the bake is set.';
  }

  function terms(s) {
    const shared = price({ ...s, split: true });
    const other = secondOrder(s, shared);
    if (!other) return null;
    return JSON.stringify({
      kind: s.kind,
      recipe: s.rows,
      count: s.count,
      yield: s.yield,
      cost: s.cost,
      overhead: s.overhead,
      box: s.box,
      work: s.work,
      cleanup: s.cleanup,
      pack: s.pack,
      decorate: s.decorate,
      wage: s.wage,
      keep: s.keep,
      trip: s.trip,
      travel: s.travel,
      gas: s.gas,
      pickup: other.total,
    });
  }

  function resolveAgreement(s) {
    if (!s.split || s.count % s.yield === 0 || s.agreement !== terms(s)) {
      s.split = false;
      delete s.agreement;
    }
  }

  function repack(s, count) {
    count = Math.max(1, Math.min(1200, count));
    if (count === s.count) return s;
    const next = { ...s, count };
    if (s.choice === 'offer' && s.basis === 'order') next.choice = 'ask';
    resolveAgreement(next);
    return next;
  }

  function fits(s) {
    if (s.offer === null || s.basis !== 'order') return null;
    if (price(s).ask <= cents(s.offer)) return s.count;
    // A smaller order needs a fresh commitment before its extras count as sold.
    let low = 0,
      high = s.count;
    const solo = { ...s, split: false };
    while (high - low > 1) {
      const n = Math.floor((low + high) / 2);
      if (price(solo, n).ask <= cents(s.offer)) low = n;
      else high = n;
    }
    return low;
  }

  function reply(s, r, { note = '', stage = 'quote', alternative = false } = {}) {
    const flavor = recipes[s.kind].name.toLowerCase();
    const cookies = (n) => n + ' homemade ' + flavor + ' cookie' + (n === 1 ? '' : 's');
    const handoff = s.trip ? 'delivery' : 'pickup';
    const pack = r.boxes + ' box' + (r.boxes === 1 ? '' : 'es');
    const where = handoff + (note.trim() ? ' ' + note.trim() : '');
    const amount = money(r.total);
    let body;
    if (stage === 'done') {
      body =
        'Thanks for ordering! For your ' +
        cookies(r.count) +
        ' (' +
        pack +
        ', ' +
        where +
        '), the total comes to ' +
        amount +
        '.';
      if (s.choice === 'gift') body += ' That just covers expenses. My time is a gift.';
      return body;
    }
    if (s.choice === 'gift') {
      body =
        'I’d love to bake these for you! I can do ' +
        cookies(r.count) +
        ' for ' +
        amount +
        ' to cover expenses. My time is a gift.';
    } else {
      body = 'I can make ' + cookies(r.count) + ' for ' + amount + ' total.';
    }
    body += ' That’s ' + pack + ' for ' + where + '.';
    if (alternative && r.extra && !s.split && s.choice === 'ask') {
      body +=
        ' If you’d like the last ' +
        r.extra +
        ' too, I can do all ' +
        r.made +
        ' for ' +
        money(price(s, r.made).total) +
        ' total in ' +
        Math.ceil(r.made / 12) +
        (r.made <= 12 ? ' box.' : ' boxes.');
    }
    return body + ' Would that work for you?';
  }

  function prepList(s, r) {
    const lines = [
      recipes[s.kind].name +
        ' · ' +
        r.batches +
        (r.batches === 1 ? ' batch' : ' batches') +
        ' × ' +
        s.yield +
        ' = ' +
        r.made +
        ' cookies',
    ];
    const amount = (n, unit) => n + ' ' + unit + (n === 1 ? '' : 's');
    const packing = (n, boxes) => amount(n, 'cookie') + ' in ' + boxes + (boxes === 1 ? ' box' : ' boxes');
    if (s.cost !== null) lines.push(money(r.recipe * r.batches) + ' ingredients for the whole bake.');
    else
      for (const [name, unit, used] of s.rows) {
        if (used <= 0) continue;
        const quantity = Number((r.batches * used).toFixed(2));
        const label = unit === 'each' ? '' : unit === 'batch' && quantity !== 1 ? 'batches' : unit;
        lines.push((name + ' · ' + quantity + ' ' + label).trim());
      }
    lines.push(
      'Order · ' +
        packing(r.count, r.boxes) +
        ' · ' +
        money(r.total) +
        ' · ' +
        (s.trip ? 'delivery' : 'pickup'),
    );
    if (r.extra) {
      if (s.split) {
        const other = secondOrder(s, r);
        lines.push(
          'Second order · ' + packing(other.count, other.boxes) + ' · ' + money(other.total) + ' · pickup',
        );
      } else lines.push(amount(r.extra, 'spare cookie'));
    }
    const packMin = s.pack * (r.boxes + (s.split ? Math.ceil(r.extra / 12) : 0));
    lines.push(
      [
        ['Set up & clean', s.cleanup],
        ['Mix & bake', s.work * r.batches],
        ['Finish', s.decorate * (s.split ? r.made : r.count)],
        ['Pack', packMin],
        ['Drive', s.trip ? s.travel : 0],
      ]
        .filter(([, n]) => n > 0)
        .map(([name, n]) => name + ' ' + Number(n.toFixed(2)) + ' min')
        .join(' · '),
    );
    return lines.join('\n');
  }

  return {
    starter,
    recipes,
    price,
    money,
    portion,
    fits,
    reply,
    secondOrder,
    pickupReply,
    prepList,
    terms,
    resolveAgreement,
    repack,
  };
})();
if (typeof module !== 'undefined') module.exports = CookieBatch;
