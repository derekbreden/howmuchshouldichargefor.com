'use strict'

const {test}=require('node:test')
const assert=require('node:assert/strict')
const {calc,checked,edit,defaults,money,payback,failureCost}=require('../live/print/lab.js')
const {breakdown,reply}=require('../live/3d-prints/order.js')
const compare=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' differs from '+b)

test('A planter separates plastic, power, ownership and minutes at the bench',()=>{
  const r=calc(defaults)
  assert.equal(money(r.filament),'$2.92')
  assert.equal(r.power,.08)
  assert.equal(money(r.cost-r.labor),'$4.03')
  assert.equal(money(r.unit),'$8.53')
  assert.equal(r.labor,4.5)
  assert.equal(money(r.machine),'$1.03')
  const p=payback(defaults,r)
  assert.equal(p.orders,89)
  assert.equal(p.payoff,30)
  assert.equal(p.budget,324)
  assert.equal(p.balance,-76)
  const slow={...defaults,monthly:3}
  assert.equal(payback(slow,r).budget,324)
  assert.equal(payback({...slow,monthly:4},r).budget,432)
})

test('A full plate can leave a spare, or take another machine without delaying pickup',()=>{
  const sample={...defaults,pieces:3,machines:2}
  const [eight,nine,ten]=[8,9,10].map(qty=>calc({...sample,qty}))
  assert.deepEqual([eight,nine,ten].map(r=>r.elapsed),[650,650,650])
  assert.deepEqual([eight,nine,ten].map(r=>r.surplus),[1,0,2])
  assert.deepEqual([eight,nine,ten].map(r=>r.totalMinutes),[960,960,1280])
  assert.equal(eight.hands,70)
  compare(nine.cost-eight.cost,1.5)
  assert.equal(ten.totalGrams-nine.totalGrams,127)
  assert.equal(calc({...sample,qty:10,machines:1}).elapsed,1310)
})

test('Sub-cent proceeds cannot create a payback date or contradict a paid-off printer',()=>{
  const s={...defaults,qty:10,pieces:4,extra:1,price:3.90}
  const p=payback(s,calc(s))
  assert.equal(p.available,0)
  assert.equal(p.orders,null)
  assert.equal(p.payoff,null)
  const t={...s,price:4}
  assert.equal(payback(t,calc(t)).payoff,134)
  const paid={...defaults,printer:0,labor:false,grams:180,hours:3,mins:45}
  const q=payback(paid,calc(paid))
  assert.equal(q.available,7.81)
  assert.equal(q.balance,562.32)
})

test('Failed runs repeat setup without finishing the lost pieces or counting extra plates twice',()=>{
  const sample={...defaults,failure:50,design:25,other:5,reserve:1}
  const retry={...sample,extra:1}
  const r=calc(retry)
  assert.equal(failureCost(sample,calc(sample)).failed,1)
  compare(failureCost(sample,calc(sample)).unit,r.unit)
  compare(failureCost(retry,r).unit,r.unit)
  assert.equal(r.hands,50)
})

test('Revising an accepted offer cannot silently write an example price to the buyer',()=>{
  const original={...defaults,qty:8,pieces:3,offer:'32',basis:'offer',priceSet:true}
  const b=breakdown(original,calc(original))
  assert.equal(b.floor,3308)
  const pinned=JSON.stringify({price:b.price,message:reply(original,b)})
  const changed=edit({...original,pinned},{qty:10})
  assert.equal(changed.priceSet,false)
  assert.equal(changed.basis,'piece')
  assert.equal(changed.pinned,pinned)
  assert.equal(changed.offer,'')
  const agreed=edit(changed,{price:4.32})
  assert.equal(agreed.priceSet,true)
  assert.equal(calc(agreed).sales,43.2)
  assert.equal(breakdown(agreed,calc(agreed)).floor,4311)
})

test('File restoration keeps only the calculator fields and rejects broken assumptions',()=>{
  const state={...defaults,scope:'finishing',basis:'offer',offer:'20.00',start:'2026-12-19T14:10'}
  assert.deepEqual(checked(JSON.parse(JSON.stringify({...state,unknown:true}))),state)
  for(const patch of [{hours:0,mins:0},{mins:60},{qty:2.1},{offer:''},{offer:'0.001'},{start:'bad'},{price:Infinity},{monthly:-1},{failure:100},{pieces:0},{weekly:0}]){
    assert.equal(checked({...state,...patch}),null)
  }
})

test('The payback date follows the lower of likely sales and print capacity',()=>{
  const low={...defaults,monthly:3,price:13.06}
  const p=payback(low,calc(low))
  assert.equal(p.orders,72)
  assert.equal(p.payoff,24)
  assert.equal(p.balance,.32)
  const high={...low,monthly:500}
  const q=payback(high,calc(high))
  assert.equal(q.capacity,390)
  assert.equal(q.payoff,5)
})
