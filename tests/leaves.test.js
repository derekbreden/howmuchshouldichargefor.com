const test = require('node:test')
const assert = require('node:assert/strict')
const {defaults, estimate, pay, counter, fromOffer, reply, money} = require('../live/raking-leaves-as-a-kid/estimate.js')

test('A new raker can compare three lawns in one visit each', () => {
  const jobs = [0,1,2].map(i => estimate(defaults,i))
  assert.deepEqual(jobs.map(j => j.price), [15,20,40])
  assert.deepEqual(jobs.map(j => j.time), [40,60,110])
  assert.deepEqual(pay(defaults, jobs[1]), {net:20,hourly:20,keep:20,week:60,season:240})
  assert.match(reply(defaults), /whole front lawn.*\$20/)
  assert.match(reply(defaults), /piles/)
})

test('Fill and carry are distinct. Bags are only charged when supplied.', () => {
  const s = {...defaults,finish:2}
  assert.equal(estimate(s).price,35)
  assert.equal(estimate(s,1,1).price,30)
  assert.equal(estimate(s).supplies,0)
  assert.match(reply(s),/Please have 4 bags ready/)
  const mine = {...s,own:true}
  assert.deepEqual(estimate(mine),{yard:1,rake:50,bags:4,fill:20,carry:12,time:92,price:35,labor:30.67,supplies:2.4,extra:1.93})
  assert.match(reply(mine),/I’ll bring 4 bags/)
  assert.equal(estimate(mine,1,0).supplies,0)
  assert.equal(estimate({...mine,depth:2,yard:2}).bags,16)
})

test('A lower offer can buy a timed visit, piles only, or the full job at lower pay', () => {
  const s = {...defaults,offer:15}
  assert.deepEqual(counter(s), {timed:true,price:15,time:45,supplies:0})
  assert.match(reply(s,'cap'),/\$15.*35 min/)
  assert.equal(pay(s,counter(s)).hourly,20)
  assert.equal(pay(s,estimate(s),s.offer).hourly,15)
  assert.equal(counter({...s,offer:1}),null)
  assert.equal(counter({...s,offer:20}),null)
  const bag = {...s,offer:25,finish:2,own:true}
  assert.deepEqual(counter(bag),{timed:false,time:60,price:20,supplies:0})
  assert.match(reply(bag,'cap'),/\$20.*piles/)
  assert.doesNotMatch(reply(bag,'cap'),/bring 4 bags|curb/)
  assert.match(reply(bag,'take'),/\$25.*curb/)
  assert.match(reply(bag),/\$35.*curb/)
})

test('A known dollar amount can anchor all three prices while leaving supplies intact', () => {
  assert.deepEqual(fromOffer({...defaults,offer:15}),{rate:15,round:5})
  assert.deepEqual(fromOffer({...defaults,offer:18}),{rate:18,round:1})
  const s = {...defaults,finish:2,own:true,offer:27}
  const revised = {...s,...fromOffer(s)}
  assert.equal(estimate(revised).price,27)
  assert.equal(estimate(revised).supplies,2.4)
  assert.equal(fromOffer({...s,offer:1}),null)
  assert.equal(fromOffer({...s,offer:13.12}),null)
})

test('A set-aside reduces only positive earnings, with cents carried through the season', () => {
  const s = {...defaults,finish:2,own:true,aside:15}
  assert.deepEqual(pay(s,estimate(s)), {net:32.6,hourly:21.26,keep:27.71,week:83.13,season:332.52})
  assert.equal(pay(s,estimate(s),1).keep,-1.4)
})

test('All yard signs and replies cover the time and materials shown to the penny', () => {
  for (const yard of [0,1,2]) for (const depth of [0,1,2]) for (const finish of [0,1,2]) {
    for (const own of [false,true]) for (const rate of [12.34,20,37]) for (const round of [1,5]) {
      const s = {...defaults,yard,depth,finish,own,rate,round}
      const j = estimate(s)
      assert.equal(Math.round((j.labor + j.supplies + j.extra) * 100),j.price * 100)
      assert.ok(j.extra >= 0 && j.extra < round)
      assert.ok(pay(s,j).hourly >= rate)
      assert.ok(reply(s).includes(money(j.price)))
      assert.ok(estimate(s,yard,0).price <= estimate(s,yard,1).price)
      assert.ok(estimate(s,yard,1).price <= estimate(s,yard,2).price)
    }
  }
})

test('A free visit is explicit and a missing or expired offer cannot appear in the reply', () => {
  assert.match(reply({...defaults,offer:0},'take'), /for free/)
  assert.equal(reply(defaults,'take'),reply(defaults))
  assert.equal(reply({...defaults,offer:22},'cap'),reply(defaults))
})
