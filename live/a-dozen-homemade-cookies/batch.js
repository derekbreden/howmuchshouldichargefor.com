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
    inches: null,
    goal: null,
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
    sixes: false,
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
    const perBox = s.sixes ? 6 : 12;
    const boxes = Math.ceil(count / perBox);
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
    const groceries = Math.round(batches * recipe * share);
    const chosen = s.quoted ? Math.round(cents(s.quoted.offer)*(s.quoted.basis==='dozen'?count/12:1)) : offer;
    const total =
      s.choice === 'offer' && chosen !== null
        ? chosen
        : s.choice === 'gift'
          ? outlay
          : s.choice === 'ingredients'
            ? groceries
            : ask;
    const left = total - outlay;
    const saved = Math.round((Math.max(0, left) * s.reserve) / 100);
    const hourly = (amount) => (minutes ? Math.round(((amount - outlay) * 60) / minutes) : null);
    return {
      count,
      batches,
      made,
      extra,
      boxes, perBox,
      recipe,
      groceries,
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

  function plan(s, r = price(s)) {
    const other = s.split ? secondOrder(s, r) : null;
    const minutes = Number((r.minutes + (other?.minutes ?? 0)).toFixed(2));
    const saved = r.saved + (other?.saved ?? 0);
    const left = r.left + (other?.left ?? 0);
    const net = left - saved;
    const repeats = s.goal && net > 0 ? Math.ceil(cents(s.goal) / net) : null;
    return { minutes, saved, left, net, repeats };
  }

  function oneDozen(s) {
    return price({ ...s, count: 12, split: false, choice: 'ask' });
  }

  function secondOrder(s, r) {
    if (!r.extra) return null;
    const buyer = { ...s, choice: 'ask', sixes:false, split: true, trip: false, offer: null };
    return price(buyer, r.extra, r);
  }

  function pickupReply(s, other) {
    const item = recipes[s.kind].name.toLowerCase() + (other.count === 1 ? ' cookie' : ' cookies');
    const size = s.inches ? ' (about ' + s.inches + ' in across)' : '';
    const order = other.count + ' homemade ' + item + size + ' for ' + money(other.total) + ' total';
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
      inches: s.inches || undefined,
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
    if (s.choice === 'offer' && (s.quoted || s).basis === 'order') next.choice = 'ask';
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
    const cookies = (n) =>
      n +
      ' homemade ' +
      flavor +
      ' cookie' +
      (n === 1 ? '' : 's') +
      (s.inches ? ' (about ' + s.inches + ' in across)' : '');
    const handoff = s.trip ? 'delivery' : 'pickup';
    const pack = r.boxes + ' box' + (r.boxes === 1 ? '' : 'es') + (s.sixes && !(r.count % 6) ? ' of six' : '');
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
      if (s.choice === 'ingredients') body += ' That covers the ingredients. The rest is on me.';
      return body;
    }
    if (s.choice === 'ingredients') {
      body =
        'I’d love to bake ' +
        cookies(r.count) +
        ' for you! Just ' +
        amount +
        ' for ingredients. The rest is on me.';
    } else if (s.choice === 'gift') {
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
        Math.ceil(r.made / r.perBox) +
        (r.made <= r.perBox ? ' box.' : ' boxes.');
    }
    return body + ' Would that work for you?';
  }

  function prepList(s, r) {
    const lines = [
      recipes[s.kind].name +
        (s.inches ? ' · ' + s.inches + ' in' : '') +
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
    plan,
    oneDozen,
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
