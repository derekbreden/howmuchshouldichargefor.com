const snow = {
  wide: 2,
  long: 2,
  depth: 4,
  kind: 'Fresh',
  driveway: true,
  lane: false,
  position: 0,
  walk: true,
  sidewalk: false,
  bank: false,
  pace: 11,
  timed: false,
  timedSpace: 11,
  timedDepth: 4,
  timedHeavy: false,
  approach: 6,
  supply: 0,
  rate: 30,
  minimum: 15,
  done: false,
  actual: 60,
  check: false,
  accepted: false,
  budget: 30,
  repeat: false,
  pileOnly: false,
  returnDepth: 2,
  when: '',
  pileAt: '',
}
const laneOnly = (s) => s.driveway && s.lane && s.wide > 1
const laneNumber = (s) => (laneOnly(s) ? Math.min(s.position, s.wide - 1) : 0)
const laneName = (s) =>
  laneNumber(s) === 0
    ? 'nearest the front door'
    : laneNumber(s) === s.wide - 1
      ? 'farthest from the front door'
      : 'in the middle'

const effort = (depth, heavy) => (heavy ? 1.5 : 1) * (0.5 + depth / 8)
function visit(s) {
  const pace = s.timed ? s.timedSpace / effort(s.timedDepth, s.timedHeavy) : s.pace
  const width = !s.driveway ? 0 : s.lane ? 1 : s.wide
  const cars = width * s.long
  const pileReturn = s.pileOnly && s.driveway && s.repeat && !s.done
  const minutes = (depth, firstVisit) => {
    const factor = effort(depth, s.kind === 'Wet & heavy')
    const task = (spaces) => !firstVisit && pileReturn ? 0 : Math.ceil(spaces * pace * factor - 1e-8)
    return {
      drive: task(cars),
      walk: s.walk ? task(0.65 + 0.4 * laneNumber(s)) : 0,
      sidewalk: s.sidewalk ? task(1.25) : 0,
      bank: (firstVisit ? s.bank : pileReturn) ? Math.ceil(pace * width * 0.66 - 1e-8) : 0,
      travel: s.approach,
    }
  }
  function total(depth, firstVisit) {
    const work = minutes(depth, firstVisit)
    const estimated = Object.values(work).reduce((a, b) => a + b, 0)
    const time = s.done ? s.actual : estimated
    const wage = Math.round((time * s.rate * 100) / 60)
    const cost = Math.round(100 * s.supply)
    const price = Math.max(Math.round(s.minimum * 100), Math.ceil((wage + cost) / 500) * 500)
    return { work, estimated, time, wage, cost, price }
  }
  const first = total(s.depth, true)
  const back = s.repeat && !s.done ? total(s.returnDepth) : null
  const add = (key) => first[key] + (back?.[key] || 0)
  const time = add('time')
  const target = add('price')
  const offer = Math.round(100 * s.budget)
  const offerPay = Math.round(((offer - add('cost')) * 60) / time)
  const ask = s.check && s.accepted ? offer : target
  const now = back ? Math.round((ask * first.price) / target) : ask
  const left = ask - add('cost')
  const hourly = Math.round((left * 60) / time)
  return { first, back, pileReturn, target, offer, offerPay, ask, time, left, hourly, cars, width, now, later: ask - now }
}
function counteroffer(s) {
  if (s.done || !s.check) return
  const limit = Math.round(s.budget * 100)
  if (visit(s).target <= limit) return
  const options = []
  const subset = (enabled) => (enabled ? [true, false] : [false])
  // Preserve a route to the street through any pile the neighbor actually has.
  for (const repeat of subset(s.repeat))
    for (const driveway of subset(s.driveway))
      for (const walk of subset(s.walk))
        for (const sidewalk of subset(s.sidewalk))
          for (const lane of driveway && s.wide > 1 ? (s.lane ? [true] : [false, true]) : [false]) {
            if (!driveway && !walk && !sidewalk) continue
            const changes = { repeat, driveway, walk, sidewalk, lane }
            const v = visit({ ...s, ...changes })
            if (v.target <= limit) options.push({ changes, time: v.time, price: v.target })
          }
  return options.sort((a, b) => Number(b.changes.driveway) - Number(a.changes.driveway) || b.time - a.time)[0]
}

function clock(min) {
  if (min < 60) return min + ' min'
  return Math.floor(min / 60) + ' hr' + (min % 60 ? ' ' + (min % 60) + ' min' : '')
}
const dollars = (c) => (c < 0 ? '−' : '') + '$' + (Math.abs(c) / 100).toFixed(c % 100 ? 2 : 0)
function scope(s) {
  return [
    s.driveway && (laneOnly(s) ? 'one lane ' + laneName(s) : 'whole driveway'),
    s.walk && 'door to driveway',
    s.sidewalk && 'street sidewalk',
    s.driveway && s.bank && 'pile at the end',
  ]
    .filter(Boolean)
    .join(' + ')
}

function plan(s, v) {
  const list = new Intl.ListFormat('en-US')
  const path = laneOnly(s)
    ? 'one car-wide lane to the street (' + laneName(s) + ')'
    : 'the whole driveway to the street (' +
      s.wide +
      (s.wide === 1 ? ' car' : ' cars') +
      ' across, ' +
      s.long +
      ' deep)'
  const areas = list.format(
    [
      s.driveway && path,
      s.walk &&
        (laneOnly(s)
          ? 'a path from the front door to that lane'
          : 'the walk from the front door to the driveway'),
      s.sidewalk && 'the sidewalk along the front of the property',
    ].filter(Boolean),
  )
  const drive = s.driveway ? '' : ' This leaves the driveway unshoveled.'
  const end = !s.driveway
    ? drive
    : s.bank
      ? ' That includes cutting through the pile at the street' + (laneOnly(s) ? ' for that lane.' : '.')
      : s.done
        ? ''
        : ' A pile left by a snowplow would be extra.'
  const excludes = !s.sidewalk ? ' The sidewalk isn’t included.' : ''
  const depth = s.depth + '″ of ' + s.kind.toLowerCase() + ' snow'
  if (s.done)
    return (
      'I shoveled ' +
      areas +
      ' in ' +
      depth +
      '.' +
      end +
      ' Would ' +
      dollars(v.ask) +
      ' work for that visit?'
    )
  const when = s.when.trim() ? ' ' + s.when.trim() : ''
  const pile = s.pileAt.trim() ? ' I’ll put the snow ' + s.pileAt.trim() + '.' : ''
  const back = v.pileReturn
    ? ' If the plow comes back, I can return just to clear the new pile ' + (laneOnly(s) ? 'across that lane' : 'at the end of the driveway') + ' for another ' + dollars(v.later) + ' (' + dollars(v.ask) + ' for both). I’ll confirm first.'
    : v.back
    ? ' If you need a second visit for up to ' +
      s.returnDepth +
      '″ more, I can do the same areas for another ' +
      dollars(v.later) +
      ' (' +
      dollars(v.ask) +
      ' for both). I’ll confirm first.' + (s.driveway ? ' A new plow pile is extra.' : '')
    : ''
  const start =
    v.first.time >= 240
      ? 'Can we check the size and timing together first? I estimate ' +
        clock(v.first.time) +
        ' including travel. '
      : ''
  return (
    start +
    'I can shovel' +
    when +
    ' for ' +
    dollars(v.now) +
    '. That covers one visit for up to ' +
    depth +
    '. I’ll clear ' +
    areas +
    '.' +
    end +
    excludes +
    pile +
    back +
    ' No salt or ice removal. I’ll check with you if it gets deeper. Sound good?'
  )
}
if (typeof module === 'object') module.exports = { snow, visit, counteroffer, plan, scope, clock, laneNumber }
