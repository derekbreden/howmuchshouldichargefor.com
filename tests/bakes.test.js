const test = require('node:test')
const assert = require('node:assert/strict')
const { bake, recipe, sharedBake } = require('../live/a-loaf-of-sourdough/bake.js')
const { tray, cut, marks, recut } = require('../live/brownies/pan.js')

test('A second loaf shares the active work of one mix and one load', () => {
  const single = bake(recipe),
    two = bake({ ...recipe, plain: 2 })
  assert.deepEqual([single.flour, single.expenses, single.hands, single.total], [204, 314, 24, 1200])
  assert.deepEqual([two.expenses, two.hands, two.total], [568, 30, 1600])
  const third = bake({ ...recipe, plain: 2, special: 1 })
  assert.deepEqual([third.loads, third.bowls, third.hands, third.expenses], [2, 1, 42, 1042])
  assert.equal(third.q - third.p, 300)
  assert.equal(bake({ ...recipe, plain: 5 }).bowls, 2)
})

test('Checking $10 leaves the $12 order intact. It takes two confirmed orders to make $10 work', () => {
  const s = { ...recipe, test: true }
  assert.equal(bake(s).total, 1200)
  const offer = bake({ ...s, accepted: true })
  assert.equal(offer.total, 1000)
  assert.equal(offer.gap, -114)
  const shared = sharedBake(s)
  assert.equal(shared.orders, 2)
  assert.equal(shared.left, 1432)
  assert.equal(sharedBake({ ...s, simple: 1 }), null)
  assert.equal(sharedBake({ ...s, simple: 12 }), null)
})
test('The cost-only bake covers every mix-in, with no charge for labor', () => {
  const s = { ...recipe, favor: true, plain: 0, special: 1 }
  assert.equal(bake(s).total, 500)
  assert.equal(bake({ ...s, rate: 80 }).total, 500)
  for (let plain = 1; plain < 40; plain++)
    for (let special = 0; special < 8; special++)
      for (const favor of [true, false]) {
        const b = bake({ ...recipe, plain, special, favor })
        assert.ok(b.gap >= 0)
        assert.equal(b.left + b.expenses, b.p * plain + b.q * special)
      }
})
test('A brownie stand covers all the wrappers even if only eight sell', () => {
  const all = cut(tray),
    some = cut({ ...tray, sell: 8 })
  assert.deepEqual([all.expenses, all.wages, all.ask, all.paid], [1380, 1080, 225, 11])
  assert.equal(some.unsold, 4)
  assert.equal(some.expenses, all.expenses)
  assert.equal(some.seconds, all.seconds)
  assert.equal(some.suggested, 325)
  assert.equal(some.ask, all.ask)
  assert.equal(some.revenue, 1800)
})
test('Selling a whole pan uses a box and no individual wrapping time', () => {
  const b = cut({ ...tray, sale: false, sell: 2 })
  assert.deepEqual([b.expenses, b.seconds, b.sold, b.revenue], [1325, 1800, 12, 2300])
  assert.deepEqual(marks(13, 4), [3.25, 6.5, 9.75])
  assert.deepEqual(marks(9, 1), [])
})
test('A $2 price calls for smaller cuts, and the new count pays for each added wrapper', () => {
  const s = { ...tray, each: 2, own: true, sell: 8 }
  assert.ok(cut(s).left < cut(s).wages)
  const option = recut(s)
  assert.deepEqual([option.across, option.down, option.needed], [5, 3, 13])
  const preview = cut({ ...s, ...option })
  assert.deepEqual([option.sell, preview.revenue, preview.left], [8, 1600, 175])
  const t = cut({ ...s, ...option, sell: option.needed })
  assert.ok(t.left >= t.wages)
  assert.ok(t.left - t.ask < t.wages)
  assert.equal(recut({ ...s, each: 0 }), undefined)
})

test('The sign price stays put as expected sales change. A second price would cover those sales', () => {
  const s = { ...tray, across: 6, down: 6, sell: 9 }
  const nine = cut(s)
  assert.equal(nine.ask, cut({ ...s, sell: 36 }).ask)
  assert.deepEqual([nine.ask, nine.revenue, nine.left, nine.suggested], [100, 900, -840, 375])
  const table = cut({ ...s, own: true, each: 2, fees: 4, selling: 15 })
  assert.deepEqual([table.expenses, table.seconds, table.revenue], [2140, 3780, 1800])
  const whole = cut({ ...s, sale: false, own: true, each: 2, fees: 4, selling: 15 })
  assert.deepEqual([whole.ask, whole.expenses, whole.seconds], [2300, 1325, 1800])
})

test('Friend can pay for ingredients alone without contributing to wrapping or power', () => {
  const { quote, pickupNote } = require('../live/a-loaf-of-sourdough/bake.js')
  const s = { ...recipe, favor: true, groceries: true, special: 1, plainSize: 850, mixedSize: 950 }
  const r = quote(s)
  assert.deepEqual([r.order.total, r.order.expenses, r.order.gap, r.order.left], [618, 728, 0, -110])
  const note = pickupNote(s, r)
  assert.match(note, /850 g.*950 g.*\$6.18 total.*covers the ingredients/)
  assert.doesNotMatch(note, /each|matching order/)
  const paid = { ...s, favor: false }
  const pair = pickupNote(paid, quote(paid))
  assert.match(pair, /\$19 total/)
  assert.doesNotMatch(pair, /\$8|\$11/)
  const done = { ...recipe, ready: true, useMine: true }
  assert.match(pickupNote(done, quote(done)), /I’ve baked.*\$10 total/)
  assert.doesNotMatch(pickupNote(done, quote(done)), /matching/)
})
