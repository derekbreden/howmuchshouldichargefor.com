const test = require('node:test')
const assert = require('node:assert/strict')
const { tray, cut } = require('../live/brownies/pan.js')

const stand = {
  ...tray,
  hasGoal: true,
  target: 30,
  pieceCosts: 8,
  across: 5,
  down: 4,
  sell: 16,
  own: true,
  each: 2,
}

test('A fundraiser can work from a price, a turnout estimate or a cash goal', () => {
  const b = cut(stand)
  assert.deepEqual([b.revenue, b.expenses, b.pay, b.cleared, b.gap], [3200, 800, 0, 2400, -600])
  assert.deepEqual([b.paid, b.suggested, b.atSuggested], [19, 250, 3200])
  assert.equal(cut({ ...stand, sell: b.paid }).gap, 0)
  const sign = { ...stand, each: b.suggested / 100 }
  assert.equal(cut(sign).gap, 200)
  assert.equal(cut({ ...sign, sell: 15 }).gap, -50)
  const noGoal = cut({ ...stand, hasGoal: false })
  assert.deepEqual([noGoal.ask, noGoal.expenses, noGoal.target, noGoal.pay], [200, 800, 0, noGoal.wages])
})

test('The profit comes after wrapping every piece and paying for time', () => {
  const plan = { ...tray, hasGoal: true, payFirst: true, target: 12, down: 4, sell: 9, each: 4.25, own: true }
  const b = cut(plan)
  assert.deepEqual([b.expenses, b.pay, b.suggested, b.paid, b.cleared], [1440, 1140, 425, 9, 1245])
  const more = cut({ ...plan, across: 6 })
  assert.deepEqual([more.sold, more.paid, more.ask], [9, 10, 425])
  const order = { ...plan, sale: false, pieceCosts: 8 }
  const pan = cut(order)
  assert.deepEqual([pan.ask, pan.expenses, pan.pay, pan.cleared], [3500, 1325, 900, 1275])
  assert.equal(cut({ ...order, panOwn: true, pan: 23 }).gap, -1125)
  assert.equal(cut({ ...order, panCosts: 10 }).ask, 3100)
})

test('Repeat every expense per pan and flag a price that cannot pay for the next batch', () => {
  const large = { ...stand, across: 3, down: 3, target: 50 }
  const b = cut(large)
  assert.deepEqual([b.perPan, b.pans, b.salesNeeded], [1000, 5, 45])
  for (const each of [0, 0.25, 1]) {
    const loss = cut({ ...large, each, pieceCosts: 9 })
    assert.deepEqual([loss.pans, loss.salesNeeded], [null, null])
  }
  const donated = cut({ ...large, each: 0, target: 0, pieceCosts: 0 })
  assert.deepEqual([donated.cash, donated.paid, donated.gap], [0, 0, 0])
})

test('At the minimum price or quantity, one smaller increment misses the goal', () => {
  for (const sale of [true, false])
    for (const payFirst of [true, false])
      for (const sell of [1, 7, 13, 20])
        for (const each of [0.01, 1.5, 3.25, 10])
          for (const target of [0, 0.01, 10, 31.18, 300, 50000]) {
            const b = cut({
              ...stand,
              sale,
              payFirst,
              sell,
              each,
              target,
              pieceCosts: -1,
              fees: 1.67,
              selling: 24,
              panOwn: true,
              pan: each,
            })
            const cost = b.expenses + b.pay
            const qty = sale ? sell : 1
            assert.ok(b.suggested * qty >= cost + b.target)
            assert.ok((b.suggested - (sale ? 25 : 100)) * qty < cost + b.target)
            assert.ok(b.paid * b.ask >= cost + b.target && (b.paid - 1) * b.ask < cost + b.target)
            if (b.pans) {
              assert.ok(b.salesNeeded <= b.pans * (sale ? b.units : 1))
              assert.ok(b.pans === 1 || (b.pans - 1) * b.perPan < b.target)
              assert.ok(b.salesNeeded * b.ask - b.pans * cost >= b.target)
              assert.ok((b.salesNeeded - 1) * b.ask - b.pans * cost < b.target)
            } else assert.ok(b.perPan <= 0)
          }
})
