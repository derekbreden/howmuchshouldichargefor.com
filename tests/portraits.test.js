const test = require('node:test')
const assert = require('node:assert/strict')
const {pricing,draft}=require('../live/family-photos/price.js')
require('../live/family-photos/evidence.js')
const sample={people:4,shoot:60,days:14,place:'',date:'',who:'client',client:'',payment:'',paid:0,region:'',stage:0,prep:30,drive:15,setup:15,cull:20,count:25,edit:5,send:20,cash:10,rush:0,gift:0,hour:null,offer:null}
const price=(changes={},held=null)=>pricing({...sample,...changes},photoEvidence,held)
const held=(offer)=>({job:{...sample,offer},...price({offer})})
test('default photos count editing, round-trip and everything else',()=>{
 const r=price()
 assert.equal(r.minutes,300);assert.equal(r.price,100);assert.equal(r.hourly,18)
 assert.equal(r.pages.length,306);assert.equal(r.whole.length,214)
 assert.equal(price({stage:2}).price,500)
 assert.equal(price({region:'NE'}).pages.length,6)
 assert.equal(price({count:30}).price,110)
})
test('a price offered for the shoot sets a limit on edits',()=>{
 const r=price({offer:95,count:30})
 assert.equal(r.maxImages,21);assert.equal(r.price,95)
 assert.equal(price({offer:95,count:21}).auto,95)
 assert.equal(price({offer:95,count:22}).auto,100)
})
test('a negotiated quote carries through extra work and a tighter deadline',()=>{
 const baseline=held(90),job={...sample,count:50,days:2,rush:20}
 assert.equal(price({},baseline).price,90)
 const r=price(job,baseline)
 assert.equal(r.full,160);assert.equal(r.price,150)
 const reply=draft(job,r,baseline)
 assert.match(reply,/\$60 above the previous \$90/)
 assert.match(reply,/\$20 for rush delivery/);assert.match(reply,/within 2 days/)
 assert.doesNotMatch(draft(sample,price({},baseline),baseline),/updated|change/)
 assert.equal(price({...job,offer:90},baseline).price,90)
})
test('gift, credit and negative earnings remain legible',()=>{
 const j={...sample,who:'family',gift:100}
 const r=price(j)
 assert.equal(r.hourly,-2)
 assert.match(draft(j,r,null),/as a gift/)
 assert.doesNotMatch(draft(j,r,null),/discount/)
 assert.match(draft({...sample,paid:110},price(),null,true),/Credit \$10/)
})
test('a zero target and a discounted rush calculation remain finite',()=>{
 assert.equal(price({hour:0}).maxImages,null)
 assert.equal(price({rush:50,gift:10}).hourly,26)
})
