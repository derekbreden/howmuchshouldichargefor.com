const test = require('node:test')
const assert = require('node:assert/strict')
const { commentTime, lanes, progress, clock } = require('../live/3d-print-time-calculator/time.js')
const { calc, defaults } = require('../live/print/lab.js')

test('Read explicit times in sliced text, rounding up to a whole minute', () => {
  for (const [comment,h,m] of [
    [';TIME:19200', 5,20],
    [';TIME:3600.25', 1,1],
    ['G1 X37\n; estimated printing time (normal mode) = 2d 7h 33m 04s\r\n; estimated printing time (silent mode) = 4d', 55,34],
    ['; model printing time: 1h 32m; total estimated time: 1h 34m 22s', 1,35],
    ['; total estimated time: 59m 59s',1,0],
    ['; estimated printing time = 151h',151,0],
  ]) {
    const {hours,mins} = commentTime(comment)
    assert.deepEqual([hours,mins],[h,m])
  }
  for (const comment of ['G1 X37', ';TIME_ELAPSED:42', ';TIME:0', '; model printing time: 43m', ';TIME:wat', ';TIME:36000000','; estimated printing time (silent mode) = 4d']) {
    assert.equal(commentTime(comment),null)
  }
})

test('Full plates and extra runs use machine time, elapsed changes with the fleet', () => {
  const s = {...defaults, qty:17,pieces:4,extra:1,machines:2}
  const r = calc(s)
  assert.deepEqual([r.runs,r.plates,r.surplus],[6,5,3])
  assert.equal(r.totalMinutes,6*320)
  assert.equal(r.elapsed,3*320+2*10)
  const serial=calc({...s,machines:1})
  assert.equal(serial.elapsed,6*320+5*10)
  assert.equal(serial.cost,r.cost)
  assert.deepEqual(progress(s,r,320),{done:2,gap:true,fraction:1})
  assert.deepEqual(progress(s,r,330),{done:2,gap:false,fraction:0})
  assert.deepEqual(progress(s,r,r.elapsed),{done:6,gap:false,fraction:1})
})

test('Draw every run once in grouped lanes, including extra-only machines', () => {
  for (let machines=1; machines<=50; machines++)
    for (const qty of [1,6,31,10000])
      for (const extra of [0,1,6,50]) {
        const s = {...defaults,qty,extra,machines}
        const r = calc(s)
        const rows = lanes(s,r)
        assert.ok(rows.length<=4)
        assert.ok(rows.every(row=>row.needed>=0 && row.needed<=row.jobs))
        const n = kind => rows.reduce((acc,row)=>acc+(row.end-row.first+1)*row[kind],0)
        assert.equal(n('jobs'),r.runs)
        assert.equal(n('needed'),r.plates)
      }
})

test('An extra printer may solve a deadline but cannot shorten one run', () => {
  const s={...defaults,hours:1,mins:0,qty:5,start:'2027-06-01T08:00',deadline:'2027-06-01T10:10'}
  const c = clock(s,calc(s))
  assert.equal(c.slack,-210)
  assert.equal(c.required,3)
  assert.equal(c.latest,Date.parse('2027-06-01T04:30'))
  assert.equal(clock(s,calc({...s,machines:c.required})).slack,0)
  assert.equal(clock({...s,deadline:'2027-06-01T10:09'},calc(s)).required,5)
  assert.equal(clock({...s,deadline:'2027-06-01T08:59'},calc(s)).required,null)
  assert.equal(clock(defaults,calc(defaults),120001).begin,180000)
})

test('Reject normalized calendar inputs instead of changing the date', () => {
  assert.ok(Number.isNaN(clock({...defaults,start:'2027-02-30T07:30'},calc(defaults)).begin))
})
