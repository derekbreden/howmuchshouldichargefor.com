const test = require('node:test')
const assert = require('node:assert/strict')
const {initial,read,compare,change} = require('./orders.js')

test('same sign and sales, different agreement', () => {
  const a=compare(initial)
  assert.equal(a.current.cleared,3200)
  assert.equal(a.required,16)
  assert.equal(a.bulk.cleared,2800)
  assert.equal(a.bulk.paid,17)
  const b=compare({...initial,agreed:1})
  assert.equal(b.current.cleared,2800)
  assert.equal(b.current.suggested,275)
  assert.equal(compare({...initial,agreed:1},275).current.cleared,3100)
  assert.equal(compare(initial,200).required,19)
  assert.equal(compare({...initial,agreed:1},200).required,20)
})
test('a return can change the sign but keeps what the buyer was promised',()=>{
  const changed={...initial,agreed:1,price:300,sell:14}
  const s=read(new URLSearchParams(changed).toString())
  assert.deepEqual(s,changed)
  assert.equal(compare(s).current.revenue,3600)
  assert.equal(read('agreed=1&qty=6&sell=2').sell,6)
  assert.deepEqual(read('price=0&sell=21&qty=-2&agreed=yes&goal=3e9'),initial)
})
test('one pan must be enough, and a reservation can cover the goal on its own',()=>{
  assert.equal(compare({...initial,price:100}).required,null)
  const s={...initial,agreed:1,offer:4000}
  assert.equal(compare(s).required,4)
  const all=read('agreed=1&qty=20&offer=0')
  assert.equal(compare(all).required,null)
  assert.equal(compare(all).current.open,0)
})
test('a different buyer’s original $4 is protected when countering',()=>{
  assert.equal(compare(initial).counter,800)
  const s={...initial,prior:1}
  const {retail,bulk,counter}=compare(s)
  assert.equal(retail.cleared,3100)
  assert.equal(bulk.cleared,2700)
  assert.equal(counter,900)
  assert.equal(compare({...s,agreed:1,offer:counter}).current.gap,0)
  assert.equal(compare({...s,agreed:1}).required,18)
  assert.equal(read('prior=1&qty=20&sell=1&agreed=1').sell,20)
})
test('one action while the buyer decides, only if both futures cover the goal',()=>{
  assert.equal(compare(initial).either,275)
  assert.equal(compare({...initial,prior:1}).either,300)
  assert.equal(compare({...initial,qty:16}).either,null)
  for(const prior of [0,1]) for(const qty of [1,4,8,15,16]) for(const offer of [0,600,4000]){
    const state={...initial,qty,offer,prior}
    const {either}=compare(state)
    if (either===null) continue
    const {retail,bulk}=compare(state,either)
    assert.ok(retail.gap>=0 && bulk.gap>=0)
  }
})

test('removing a large agreement restores the real forecast even after reopening',()=>{
  const draft={...initial,sell:1}
  const agreed=change(change(draft,{prior:1}),{agreed:1})
  assert.equal(agreed.sell,6)
  const reopened=read(new URLSearchParams(agreed))
  assert.equal(change(reopened,{agreed:0}).sell,2)
  assert.deepEqual(change(change(reopened,{agreed:0}),{prior:0}),draft)
})
