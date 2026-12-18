const test = require('node:test')
const assert = require('node:assert/strict')
const { snow, visit, counteroffer } = require('../live/shoveling-snow/visit.js')

test('Travel, driveway and front path all count. The $30 offer buys the driveway.', () => {
  const s = { ...snow, check: true }
  const v = visit(s)
  assert.deepEqual([v.time, v.target, v.offerPay], [58, 3500, 2897])
  const less = counteroffer(s)
  assert.equal(less.changes.walk, false)
  assert.equal(visit({ ...s, ...less.changes }).ask, 3000)
  assert.equal(counteroffer({ ...s, budget: 10 }), undefined)
})
test('Checking a bid cannot silently discount two visits', () => {
  const s = { ...snow, check: true, repeat: true }
  const v = visit(s)
  assert.deepEqual([v.first.price, v.back.price, v.target, v.ask, v.left], [3500, 2500, 6000, 6000, 5600])
  assert.equal(counteroffer(s).changes.repeat, false)
  assert.equal(visit({ ...s, accepted: true }).ask, 3000)
  assert.equal(visit({ ...s, check: false, accepted: true }).ask, 6000)
})
test('Done uses actual minutes and one trip regardless of depth or a planned return', () => {
  const s = { ...snow, done: true, actual: 90, repeat: true, kind: 'Wet & heavy', depth: 9 }
  assert.deepEqual([visit(s).time, visit(s).ask, visit(s).back], [90, 5000, null])
  assert.equal(visit({ ...s, actual: 1 }).ask, 1500)
})
test('A fit cannot add work or exceed the budget', () => {
  for (const repeat of [true, false])
    for (const walk of [true, false])
      for (const depth of [1, 4, 6, 13])
        for (let budget = 10; budget < 200; budget += 5) {
          const s = { ...snow, walk, depth, check: true, repeat, sidewalk: true, bank: true, budget }
          const alt = counteroffer(s)
          if (!alt) continue
          const v = visit({ ...s, ...alt.changes })
          assert.ok(v.ask <= budget * 100)
          assert.ok(v.time < visit(s).time)
          assert.ok(walk || !alt.changes.walk)
          assert.ok(repeat || !alt.changes.repeat)
        }
})
