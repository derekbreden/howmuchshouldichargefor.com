const test = require('node:test')
const assert = require('node:assert/strict')
const {defaults, timedYard, estimate, sections, toggle, pay, plan, counter, fromOffer, reply, money} = require('../live/raking-leaves-as-a-kid/estimate.js')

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
  const timed = counter(s)
  assert.equal(timed.timed,true)
  assert.equal(timed.price,15)
  assert.equal(timed.time,45)
  assert.equal(timed.rake,35)
  assert.equal(timed.supplies,0)
  assert.match(reply(s,'cap'),/\$15.*35 min/)
  assert.equal(pay(s,counter(s)).hourly,20)
  assert.equal(pay(s,estimate(s),s.offer).hourly,15)
  assert.equal(counter({...s,offer:1}),null)
  assert.equal(counter({...s,offer:20}),null)
  const bag = {...s,offer:25,finish:2,own:true}
  const piles = counter(bag)
  assert.equal(piles.timed,false)
  assert.equal(piles.time,60)
  assert.equal(piles.price,20)
  assert.equal(piles.supplies,0)
  assert.equal(piles.finish,0)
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
  for (const yard of sections.keys()) for (const depth of [0,1,2]) for (const finish of [0,1,2]) {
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

test('Every visible piece of grass can be added or removed, leaving at least one', () => {
  assert.equal(sections.length,7)
  for (const [yard,parts] of sections.entries()) {
    const job = estimate({...defaults,yard})
    assert.equal(job.rake,parts.reduce((sum,i) => sum + [30,20,50][i],0))
    for (const section of [0,1,2]) {
      const next = toggle(yard,section)
      if (parts.length === 1 && parts.includes(section)) assert.equal(next,yard)
      else {
        assert.notEqual(sections[next].includes(section),parts.includes(section))
        assert.equal(toggle(next,section),yard)
      }
    }
  }
  assert.match(reply({...defaults,yard:6}),/back lawn and the right side/)
})

test('A lower offer first keeps curb service, then bagging, then the most raking it can buy', () => {
  const s = {...defaults,offer:34,finish:2,own:true}
  assert.equal(counter(s),null)
  assert.equal(pay(s,plan(s,'take')).hourly,20.61)
  assert.match(reply(s,'take'),/\$34.*curb.*bring 4 bags/)
  const lawn = {...s,offer:30}
  assert.equal(counter(lawn).finish,1)
  assert.match(reply(lawn,'both'),/\$30.*on the lawn.*\$35.*curb/)
  const budget = {...s,finish:1,offer:15,own:false}
  assert.match(reply(budget,'both'),/\$15.*35 min.*piles.*stop.*\$30.*lawn.*have 4 bags ready/)
  const count = {...s,count:7}
  assert.equal(estimate(count).bags,7)
  assert.equal(estimate(count).supplies,4.2)
  assert.equal(estimate(count,2).bags,7)
  assert.equal(estimate(count,1,0).bags,0)
  assert.match(reply(count),/bring 7 bags/)
})

test('Accepted and timed plans carry their own minutes, pay and supplies through the ledger', () => {
  for (const yard of sections.keys()) for (const offer of [0,1,9,14.25,17,25,28,34,50,85]) {
    const s = {...defaults,yard,offer,finish:2,own:true}
    for (const mode of ['quote','take','cap','both']) {
      const job = plan(s,mode)
      assert.equal(Math.round(100 * (job.labor + job.supplies + job.extra)), job.price*100)
      assert.equal(job.rake + job.fill + job.carry + s.walk,job.time)
      assert.equal(job.labor,Math.ceil(job.time*2000/60)/100)
      if (mode !== 'take') assert.ok(pay(s,job).hourly >= s.rate)
    }
  }
})

test('A manually chosen bag limit never disappears when adding the rest of the front yard', () => {
  const s={ ...defaults, finish:2, yard:6, depth:2, own:true, count:23 }
  assert.equal(estimate(s,2).bags, 23)
  assert.ok(estimate(s,2).price >= estimate(s).price)
  assert.equal(estimate({...s,count:null},2).bags,16)
})

test('A second finish option covers exactly the same patch, with a limit on bagging', () => {
  const text = reply({...defaults, yard:0, finish:2, count:2, own:true, offer:15}, 'both')
  assert.match(text,/left side.*\$15.*piles.*same area.*\$20.*curb.*2 bags.*Extra leaves stay in piles/)
  assert.doesNotMatch(text,/whole front|rake it all/)
})

test('Time a strip once, then change the work or the bag limit', () => {
  const s = {...defaults, yardScale:timedYard(defaults, 5, 6)}
  const job = estimate(s)
  assert.deepEqual([job.rake,job.time,job.price],[30,40,15])
  const curb = estimate({...s, finish:2,own:true})
  assert.deepEqual([curb.bags,curb.supplies,curb.time],[4,2.4,72])
  assert.equal(estimate({...s, finish:2,count:7}).bags,7)
  assert.equal(estimate({...s, yard:0,depth:2}).rake,32)
  const deep = {...s,yard:3,depth:2}
  assert.equal(estimate({...deep,yardScale:timedYard(deep,7,5)}).rake,35)
})

test('Changing the raker’s speed does not change the bag count or optional overflow price',()=>{
  const s={...defaults,finish:2,depth:2,offerMore:true}
  const slower={...s,yardScale:timedYard(s,10,12)}
  assert.equal(estimate(slower).bags,8)
  assert.match(reply(slower),/extra bags at \$3 each/)
  assert.match(reply({...slower,own:true}),/extra bags at \$4 each/)
  assert.doesNotMatch(reply({...s,finish:0}),/extra bags/)
})
