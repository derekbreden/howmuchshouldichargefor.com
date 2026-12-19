const test = require('node:test')
const assert = require('node:assert/strict')
const { recipe, racks, quote, pickupNote } = require('../live/a-loaf-of-sourdough/bake.js')

test('Changing the count or recipe keeps the seller’s prices and cheddar in the note', () => {
  const s = { ...recipe, useMine: true, flavor: 'Cheddar', pickup: 'Saturday at 9' }
  assert.equal(quote(s).order.total, 1000)
  s.special = 1
  assert.equal(quote(s).order.total, 2200)
  s.plain = 2
  assert.equal(quote(s).order.total, 3200)
  s.capacity = 3
  s.additions = 2
  const r = quote(s)
  assert.equal(r.order.total, 3200)
  assert.match(
    pickupNote(s, r),
    /2 plain at \$10 each and 1 cheddar at \$12 each\) for \$32 total.*Saturday at 9/,
  )
  assert.equal(r.space, 0)
  assert.equal(r.full, null)
})

test('An empty space never counts as a sale. Low quotes condition pickup on a matching order', () => {
  const s = { ...recipe, useMine: true }
  const r = quote(s)
  assert.deepEqual([r.order.left, r.order.gap, r.order.hourly], [686, -114, 1715])
  assert.deepEqual([r.full.total, r.full.expenses, r.full.hourly], [2000, 568, 2864])
  assert.equal(r.shared.orders, 2)
  const text = pickupNote(s, r)
  assert.match(text, /\$10 total if I get 1 more matching order/)
  assert.doesNotMatch(text, /\$20|2 loaves/)
  assert.doesNotMatch(pickupNote(s, r, true), /matching order/)
  s.simple = 1
  const low = quote(s)
  assert.equal(low.shared, null)
  assert.match(pickupNote(s, low), /can’t do \$1 .* for \$12 total/)
  assert.match(pickupNote(s, low, true), /for \$1 total/)
})

test('A full load of flavored loaves uses the flavored rate, time and ingredients', () => {
  const s = { ...recipe, useMine: true, plain: 0, special: 1, capacity: 4, loaded: 11.5 }
  const { full, order } = quote(s)
  assert.equal(order.total, 1150)
  assert.deepEqual(full, quote({ ...s, special: 4 }).order)
  const gift = { ...s, useMine: false, favor: true }
  assert.equal(quote(gift).order.total, 500)
  assert.match(pickupNote(gift, quote(gift)), /\$5 total.*give my time/)
  assert.equal(quote({ ...gift, favor: false }).order.total, 1500)
})

test('Each oven picture accounts for every loaf, empty space and repeated load', () => {
  for (const capacity of [1, 2, 3, 7, 12, 48]) {
    for (const plain of [0, 1, 2, 48, 96]) {
      for (const special of [0, 1, 8, 47, 96]) {
        const s = { ...recipe, capacity, plain, special }
        const groups = racks(s)
        const r = quote(s)
        const sum = (k) => groups.reduce((acc, g) => acc + g[k] * g.times, 0)
        assert.deepEqual([sum('plain'), sum('special'), sum('empty')], [plain, special, r.space])
        assert.equal(
          groups.reduce((n, g) => n + g.times, 0),
          r.order.loads,
        )
        for (const g of groups) assert.equal(g.plain + g.special + g.empty, capacity)
        if (!plain && !special) assert.equal(pickupNote(s, r), '')
      }
    }
  }
})

test('Shared prices are practical to collect, including orders that divide unevenly', () => {
  const s = { ...recipe, plain: 2, special: 1 }
  const { order } = quote(s)
  assert.equal(order.total, 2550)
  assert.equal(order.p * 2 + order.q, order.total)
  assert.equal(order.p % 25, 0)
})

test('Two buyers can each receive just their share of a confirmed mixed bake',()=>{
  const s={...recipe, special:1,flavor:'Cheddar'}
  const q=quote(s)
  assert.match(pickupNote(s,q),/\$19 total/)
  assert.match(pickupNote(s,q,false,'plain'),/1 plain sourdough loaf for \$8 total as part of this shared bake/)
  assert.match(pickupNote(s,q,false,'special'),/1 cheddar sourdough loaf for \$11 total/)
})
