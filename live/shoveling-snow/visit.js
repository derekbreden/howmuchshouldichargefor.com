const snow = {
  wide: 2,
  long: 2,
  depth: 4,
  kind: 'Fresh',
  walk: true,
  sidewalk: false,
  bank: false,
  pace: 11,
  approach: 6,
  supply: 2,
  rate: 30,
  minimum: 15,
  done: false,
  actual: 60,
  check: false,
  accepted: false,
  budget: 30,
  repeat: false,
  returnDepth: 2,
  when: '',
}
function visit(s) {
  const cars = s.wide * s.long
  const minutes = (depth) => {
    const factor = (s.kind === 'Wet & heavy' ? 1.5 : 1) * (0.5 + depth / 8)
    const task = (spaces) => Math.ceil(spaces * s.pace * factor)
    return {
      drive: task(cars),
      walk: s.walk ? task(0.65) : 0,
      sidewalk: s.sidewalk ? task(1.25) : 0,
      bank: s.bank ? Math.ceil(s.pace * s.wide * 0.66) : 0,
      travel: s.approach,
    }
  }
  function total(depth) {
    const work = minutes(depth)
    const estimated = Object.values(work).reduce((a, b) => a + b, 0)
    const time = s.done ? s.actual : estimated
    const wage = Math.round((time * s.rate * 100) / 60)
    const cost = Math.round(100 * s.supply)
    const price = Math.max(Math.round(s.minimum * 100), Math.ceil((wage + cost) / 500) * 500)
    return { work, estimated, time, wage, cost, price }
  }
  const first = total(s.depth)
  const back = s.repeat && !s.done ? total(s.returnDepth) : null
  const add = (key) => first[key] + (back?.[key] || 0)
  const time = add('time')
  const target = add('price')
  const offer = Math.round(100 * s.budget)
  const offerPay = Math.round(((offer - add('cost')) * 60) / time)
  const ask = s.check && s.accepted ? offer : target
  const left = ask - add('cost')
  const hourly = Math.round((left * 60) / time)
  return { first, back, target, offer, offerPay, ask, time, left, hourly, cars }
}
function counteroffer(s) {
  if (s.done || !s.check) return
  const limit = Math.round(s.budget * 100)
  if (visit(s).target <= limit) return
  const options = []
  for (const repeat of s.repeat ? [true, false] : [false])
    for (const walk of s.walk ? [true, false] : [false])
      for (const sidewalk of s.sidewalk ? [true, false] : [false])
        for (const bank of s.bank ? [true, false] : [false]) {
          const changes = { repeat, walk, sidewalk, bank }
          const v = visit({ ...s, ...changes })
          if (v.target <= limit) options.push({ changes, time: v.time, price: v.target })
        }
  return options.sort((a, b) => b.time - a.time)[0]
}
if (typeof module === 'object') module.exports = { snow, visit, counteroffer }
