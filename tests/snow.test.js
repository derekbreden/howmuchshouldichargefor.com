const test = require('node:test')
const assert = require('node:assert/strict')
const { snow, visit, counteroffer } = require('../live/shoveling-snow/visit.js')

test('Shoveling with a shovel on hand does not assume a purchase',()=>{
  const v=visit(snow)
  assert.deepEqual([v.first.cost,v.first.wage,v.ask,v.left],[0,2900,3000,3000])
  const again=visit({...snow,repeat:true,pileOnly:true,bank:true,sidewalk:true})
  assert.deepEqual([again.now,again.later,again.ask],[4500,1500,6000])
})

test('Travel, driveway and front path all count. The $30 offer buys the driveway.', () => {
  const s = { ...snow, supply: 2, check: true }
  const v = visit(s)
  assert.deepEqual([v.time, v.target, v.offerPay], [58, 3500, 2897])
  const less = counteroffer(s)
  assert.equal(less.changes.walk, false)
  assert.equal(visit({ ...s, ...less.changes }).ask, 3000)
  assert.equal(counteroffer({ ...s, budget: 10 }), undefined)
})
test('Checking a bid cannot silently discount two visits', () => {
  const s = { ...snow, supply: 2, check: true, repeat: true }
  const v = visit(s)
  assert.deepEqual([v.first.price, v.back.price, v.target, v.ask, v.left], [3500, 2500, 6000, 6000, 5600])
  assert.equal(counteroffer(s).changes.repeat, false)
  assert.equal(visit({ ...s, accepted: true }).ask, 3000)
  assert.equal(visit({ ...s, check: false, accepted: true }).ask, 6000)
})
test('Done uses actual minutes and one trip regardless of depth or a planned return', () => {
  const s = { ...snow, supply: 2, done: true, actual: 90, repeat: true, kind: 'Wet & heavy', depth: 9 }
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

const { plan, clock } = require('../live/shoveling-snow/visit.js')
const { lot, surfaces } = require('../live/shoveling-snow/street.js')

test('A smaller drive-out job retains the real pile and clears one continuous lane through it', () => {
  const full = { ...snow, supply: 2, sidewalk: true, bank: true, check: true }
  assert.equal(visit(full).ask, 5000)
  const offer = counteroffer(full)
  const chosen = { ...full, ...offer.changes }
  assert.equal(chosen.bank, true)
  assert.equal(chosen.lane, true)
  const v = visit(chosen)
  assert.equal(v.first.work.bank, 8)
  assert.ok(v.ask <= 3000)
  assert.match(plan(chosen, v), /one car-wide lane/)
  assert.match(plan(chosen, v), /through the pile/)
  assert.match(plan(snow, visit(snow)), /snowplow would be extra/)
})

test('All drawing sizes leave room for an independent walk and a street sidewalk. Car count follows the cleared width.', () => {
  for (let wide = 1; wide <= 3; wide++)
    for (let long = 1; long <= 6; long++)
      for (const lane of [false, true]) {
        const g = lot(wide, long, lane)
        assert.ok(g.left > 193)
        assert.ok(g.sidewalk > 291 && g.curb > g.sidewalk + 48)
        if (long > 1) assert.ok(g.curb > lot(wide, long - 1, lane).curb)
        for (const driveway of [true, false])
          for (const walk of [true, false])
            for (const sidewalk of [true, false])
              for (const bank of [true, false]) {
                if (!driveway && !walk && !sidewalk) continue
                const s = { ...snow, wide, long, driveway, lane, walk, sidewalk, bank }
                const v = visit(s)
                const { art } = surfaces(s)
                assert.doesNotMatch(art, /NaN|undefined|<text/)
                assert.equal((art.match(/width="42" height="82"/g) || []).length, v.cars)
                assert.equal(Boolean(v.first.work.drive), driveway)
                assert.equal(Boolean(v.first.work.bank), bank && driveway)
                assert.equal(Boolean(v.first.work.walk), walk)
                assert.equal(Boolean(v.first.work.sidewalk), sidewalk)
                const message = plan(s, v)
                assert.equal(message.includes('to the street'), driveway)
                assert.equal(message.includes('from the front door to'), walk)
                assert.equal(message.includes('sidewalk along'), sidewalk)
              }
      }
})

test('No automatic second plow pile or unconditional charge for the return', () => {
  const s = { ...snow, bank: true, repeat: true, budget: 50, accepted: true, check: true }
  const v = visit(s)
  assert.equal(v.back.work.bank, 0)
  assert.equal(v.now + v.later, 5000)
  assert.match(plan(s, v), /If you need a second visit/)
  assert.match(plan(s, v), /\$50 for both/)
  assert.equal(clock(932), '15 hr 32 min')
})

test('The walk reaches whichever lane the driver needs, with time for the extra crossing', () => {
  for (const position of [0, 1, 2]) {
    const s = { ...snow, wide: 3, lane: true, position }
    const g = lot(3, 2, true, position)
    const v = visit(s)
    assert.equal(g.from - g.left, 88 * position)
    assert.ok(surfaces(s).art.includes(`M${g.from} ${g.start}H${g.end}V${g.curb}H${g.from}Z`))
    assert.equal(v.first.work.walk, [8, 12, 16][position])
    assert.ok(g.spaces.filter((x) => x.cleared).every((x) => x.x > g.from && x.x < g.end))
    assert.match(plan(s, v), [/nearest/, /in the middle/, /farthest/][position])
  }
})

test('Time a space once in actual snow, then use that pace for a lighter return',()=>{
  const s={...snow,timed:true,timedSpace:18,timedDepth:8,timedHeavy:true,kind:'Wet & heavy',depth:8,repeat:true,returnDepth:4}
  const v=visit(s)
  assert.deepEqual([v.first.work.drive,v.back.work.drive],[72,48])
  assert.equal(visit({...s,kind:'Fresh',depth:4}).first.work.drive,32)
  const path={...s,driveway:false,bank:true}
  assert.doesNotMatch(require('../live/shoveling-snow/visit.js').plan(path,visit(path)),/plow pile/)
})

test('A plow coming back needs just the pile, a new trip and a fresh minimum',()=>{
  const s={...snow,supply:2,sidewalk:true,bank:true,repeat:true,pileOnly:true}
  const v=visit(s)
  assert.deepEqual([v.now,v.later,v.ask,v.back.time],[5000,1500,6500,21])
  assert.match(plan(s,v),/just to clear the new pile.*\$15/)
  const paths=visit({...s,driveway:false})
  assert.equal(paths.pileReturn,false)
  assert.equal(paths.back.work.bank,0)
})
