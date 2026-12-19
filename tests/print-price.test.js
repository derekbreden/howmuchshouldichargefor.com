'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const { calc, defaults } = require('../live/print/lab.js')
const { breakdown, reply, pinned, compare } = require('../live/3d-prints/order.js')

function quote(changes = {}) {
  const s = { ...defaults, ...changes }
  const r = calc(s)
  const b = breakdown(s, r)
  return { s, r, b, text: reply(s, b) }
}

test('Sample order pays for 15 minutes of work, with a separate 320 minutes of printing', () => {
  const { b, r, text } = quote()
  assert.equal(r.hands, 15)
  assert.equal(r.totalMinutes, 320)
  assert.equal(b.outlay, 403)
  assert.equal(b.target, 450)
  assert.equal(b.margin, 347)
  assert.equal(b.available, 797)
  assert.equal(b.floor, 853)
  assert.match(text, /Planter · Qty 1 · PLA/)
  assert.match(text, /Total \$12.00 USD/)
  assert.doesNotMatch(text, /8\.53|4\.50|3\.47|floor|pay|[Hh]ours/)
})

test('An exact offer is an alternative to the piece price, including a gift and thirds of a dollar', () => {
  const sample = { qty:3, pieces:2, offer:'20' }
  const before = quote(sample)
  assert.equal(before.b.price, 3600)
  assert.equal(before.b.offer, 2000)
  assert.doesNotMatch(before.text, /20\.00/)
  const accepted = quote({ ...sample, basis:'offer' })
  assert.equal(accepted.b.price, 2000)
  assert.match(accepted.text, /Total \$20.00 USD/)
  assert.doesNotMatch(accepted.text, /each/)
  const free = quote({ ...sample, offer:'0', basis:'offer', to:'Friend' })
  assert.equal(free.b.price, 0)
  assert.equal(free.b.margin, -free.b.floor)
  assert.match(free.text, /Hey!.*\$0\.00/s)
})

test('An extra plate needs another setup and more stock, while finishing and the customer count stay fixed', () => {
  const base = { qty:5, pieces:4, extra:1, design:24, setup:8, finish:5 }
  const { s, b, r, text } = quote(base)
  assert.equal(r.plates, 2)
  assert.equal(r.runs, 3)
  assert.equal(r.hands, 73)
  assert.equal(r.surplus, 3)
  assert.match(text, /Qty 5/)
  assert.ok(b.perPiece * 5 >= b.floor)
  assert.ok((b.perPiece - 1) * 5 < b.floor)
  const gift = quote({ ...s, labor:false })
  assert.equal(gift.b.target, 0)
  assert.equal(gift.r.hands, r.hands)
  assert.equal(gift.b.outlay, b.outlay)
  assert.equal(gift.text, text)
})

test('A school project that displaces paid work keeps that private reserve out of the buyer’s reply', () => {
  const longJob = { name:'Mascot', hours:1440, mins:0, to:'School', delivery:'Pickup in April', scope:'Printed in four sections', price:4000 }
  const regular = quote(longJob)
  const busy = quote({ ...longJob, reserve:2 })
  assert.equal(busy.b.floor - regular.b.floor, 288000)
  assert.equal(busy.text, regular.text)
  assert.match(busy.text, /school.*Mascot.*four sections.*April/s)
})

test('Changing the work at the old price is a revision, and the earlier message is immutable', () => {
  const prior = quote()
  const snapshot = pinned(JSON.stringify({ message:prior.text, price:prior.b.price }))
  assert.equal(pinned('{"price":1200}'), null)
  assert.equal(pinned('bad save'), null)
  assert.match(compare(snapshot, prior.b, prior.text), /Same price and wording/)
  const revised = quote({ qty:2, price:6, material:'PETG', note:'Ready Friday.' })
  assert.match(compare(snapshot, revised.b, revised.text), /reply changed/)
  const reduced = quote({ price:10 })
  assert.match(compare(snapshot, reduced.b, reduced.text), /\$2\.00 less/)
  assert.equal(snapshot.message, prior.text)
})
