const recipe = {
  plain: 1,
  special: 0,
  flavor: 'Jalapeño cheddar',
  favor: false,
  flour: 600,
  starter: 227,
  bagPrice: 6.5,
  bagSize: 5,
  supplies: 0.5,
  oven: 0.6,
  additions: 1.6,
  fold: 3,
  setup: 15,
  shape: 6,
  load: 3,
  capacity: 2,
  bowl: 4,
  rate: 20,
  test: false,
  accepted: false,
  simple: 10,
  loaded: 12,
  pickup: '',
}
function bake(s) {
  const loaves = s.plain + s.special
  const bowls = Math.ceil(loaves / s.bowl)
  const loads = Math.ceil(loaves / s.capacity)
  const flour = Math.round((100 * (s.flour + s.starter / 2) * s.bagPrice) / (453.59237 * s.bagSize))
  const base = (flour + Math.round(s.supplies * 100)) * loaves + Math.round(s.oven * 100) * loads
  const extra = Math.round(s.additions * 100)
  const expenses = base + extra * s.special
  const minutes = bowls * s.setup + s.shape * loaves + loads * s.load
  const hands = minutes + s.special * s.fold
  const wages = Math.round((hands * s.rate * 100) / 60)
  const step = s.favor ? 25 : 100
  const target = (money, time) =>
    Math.ceil((money + (s.favor ? 0 : (time * s.rate * 100) / 60)) / step - 1e-10) * step
  const plain = Math.ceil(target(base, minutes) / loaves)
  const loaded = plain + target(extra, s.fold)
  const p = s.test && s.accepted ? Math.round(s.simple * 100) : plain
  const q = s.test && s.accepted ? Math.round(s.loaded * 100) : loaded
  const total = s.plain * p + s.special * q
  const left = total - expenses
  return {
    loaves,
    bowls,
    loads,
    flour,
    base,
    expenses,
    hands,
    wages,
    plain,
    loaded,
    p,
    q,
    total,
    left,
    hourly: hands ? Math.round((left * 60) / hands) : null,
    gap: left - (s.favor ? 0 : wages),
  }
}
function sharedBake(s) {
  if (!s.test || bake({ ...s, accepted: true }).gap >= 0) return null
  for (let orders = 2; orders <= 12; orders++) {
    const combined = bake({ ...s, accepted: true, plain: s.plain * orders, special: s.special * orders })
    if (combined.gap >= 0) return { ...combined, orders }
  }
  return null
}
if (typeof module === 'object') module.exports = { recipe, bake, sharedBake }
