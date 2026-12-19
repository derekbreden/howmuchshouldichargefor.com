const recipe = {
  plain: 1,
  special: 0,
  flavor: 'Jalapeño cheddar',
  flour: 600,
  starter: 227,
  bagPrice: 6.5,
  bagSize: 5,
  supplies: 0.25,
  wrap: 0.25,
  oven: 0.6,
  additions: 1.6,
  fold: 3,
  setup: 15,
  shape: 6,
  load: 3,
  capacity: 2,
  bowl: 4,
  rate: 20,
  favor: false,
  groceries: false,
  ready: false,
  plainSize: 0,
  mixedSize: 0,
  simple: 10,
  loaded: 12,
  pickup: '',
}

const cents = (amount) => Math.round(amount * 100)
const money = (c) => (c < 0 ? '−' : '') + '$' + (Math.abs(c) / 100).toFixed(c % 100 ? 2 : 0)
const count = (n) => (n === 1 ? '1 loaf' : `${n} loaves`)
function bake(s) {
  const loaves = s.plain + s.special
  const bowls = Math.ceil(loaves / s.bowl)
  const loads = Math.ceil(loaves / s.capacity)
  const flour = Math.round((100 * (s.flour + s.starter / 2) * s.bagPrice) / (453.59237 * s.bagSize))
  const ingredient = flour + cents(s.supplies)
  const overhead = cents(s.wrap) * loaves + cents(s.oven) * loads
  const base = ingredient * loaves + overhead
  const extra = cents(s.additions)
  const expenses = base + extra * s.special
  const minutes = bowls * s.setup + s.shape * loaves + loads * s.load
  const hands = minutes + s.special * s.fold
  const wages = Math.round((hands * cents(s.rate)) / 60)
  const step = s.favor ? 25 : 100
  const target = (cash, time) =>
    Math.ceil((60 * cash + (s.favor ? 0 : time * cents(s.rate))) / (60 * step)) * step
  const plain = loaves ? Math.ceil(target(base, minutes) / (25 * loaves)) * 25 : 0
  const loaded = plain + target(extra, s.fold)
  const gift = s.favor && s.groceries
  const p = gift ? ingredient : s.test && s.accepted ? cents(s.simple) : plain
  const q = gift ? ingredient + extra : s.test && s.accepted ? cents(s.loaded) : loaded
  const total = s.plain * p + s.special * q
  const left = total - expenses
  return {
    loaves,
    bowls,
    loads,
    flour,
    base,
    expenses,
    ingredients: expenses - overhead,
    overhead,
    hands,
    wages,
    plain,
    loaded,
    p,
    q,
    total,
    left,
    hourly: hands ? Math.round((left * 60) / hands) : null,
    gap: gift ? left + overhead : left - (s.favor ? 0 : wages),
  }
}

function sharedBake(s) {
  if (!s.test || bake({ ...s, accepted: true }).gap >= 0) return null
  for (let orders = 2; orders <= 48; orders++) {
    const combined = bake({ ...s, accepted: true, plain: s.plain * orders, special: s.special * orders })
    if (combined.gap >= 0) return { ...combined, orders }
  }
  return null
}

// Pack plain loaves first. Repeated identical loads share one drawing with a multiplier.
function racks(s) {
  const groups = []
  let { plain, special, capacity } = s
  while (plain || special) {
    const p = Math.min(plain, capacity)
    const q = Math.min(special, capacity - p)
    const prev = groups.at(-1)
    if (prev && prev.plain === p && prev.special === q) prev.times++
    else groups.push({ plain: p, special: q, empty: capacity - p - q, times: 1 })
    plain -= p
    special -= q
  }
  return groups
}

function quote(state) {
  const s = { ...state, test: true }
  const paid = bake({ ...s, favor: false, accepted: false })
  const costs = bake({ ...s, favor: true, accepted: false })
  const own = bake({ ...s, favor: false, accepted: true })
  const order = s.useMine ? own : s.favor ? costs : paid
  const shared = s.useMine && !s.ready ? sharedBake({ ...s, favor: false }) : null
  const space = order.loads * s.capacity - order.loaves
  const full = space
    ? bake({
        ...s,
        accepted: true,
        favor: false,
        plain: s.plain + (s.plain ? space : 0),
        special: s.special + (s.plain ? 0 : space),
      })
    : null
  return { order, paid, costs, own, shared, space, full }
}

function pickupNote(s, { order, paid, shared }, absorb = false, forBuyer = 'both') {
  if (!order.loaves) return ''
  const short = order.gap < 0 && !absorb && !s.ready
  const counter = short && !shared
  const b = counter ? paid : order
  const size = (grams) => (grams ? ' (~' + grams + ' g)' : '')
  const plain = 'plain' + size(s.plainSize)
  const mixed = s.flavor.toLowerCase() + size(s.mixedSize)
  if (forBuyer !== 'both' && s.plain && s.special && !short) {
    const first = forBuyer === 'plain'
    const quantity = first ? s.plain : s.special
    const amount = quantity * (first ? b.p : b.q)
    const timing = s.pickup.trim() ? ' Does pickup ' + s.pickup.trim() + ' work for you?' : ' What time works for pickup?'
    return `${s.ready ? 'I’ve baked' : 'I can bake'} ${quantity} ${first ? plain : mixed} sourdough ${quantity === 1 ? 'loaf' : 'loaves'} for ${money(amount)} total${s.ready ? '.' : ' as part of this shared bake.'}${timing}`
  }
  const fixed = s.useMine && !counter && b.loaves > 1
  const items = [
    s.plain && `${s.plain} ${plain}${fixed ? ' at ' + money(b.p) + ' each' : ''}`,
    s.special && `${s.special} ${mixed}${fixed ? ' at ' + money(b.q) + ' each' : ''}`,
  ]
    .filter(Boolean)
    .join(' and ')
  const description =
    b.loaves === 1
      ? `a ${s.plain ? 'plain' : s.flavor.toLowerCase()} sourdough loaf${size(s.plain ? s.plainSize : s.mixedSize)}`
      : `${count(b.loaves)} of sourdough (${items})`
  const pickup = s.pickup.trim()
  if (short && shared) {
    const more = shared.orders - 1
    return `I can do ${description} for ${money(b.total)} total if I get ${more} more matching order${more === 1 ? '' : 's'} for the same bake. For your order alone it’s ${money(paid.total)}. I’ll confirm ${pickup ? 'pickup ' + pickup : 'a pickup time'} once the orders are in. Would that work for you?`
  }
  const offer = counter ? `I can’t do ${money(order.total)} for this bake. I can offer` : 'I can bake'
  const favor =
    s.favor && !s.useMine
      ? s.groceries
        ? ' That covers the ingredients. The rest is on me.'
        : ' I’m happy to give my time if you cover the costs.'
      : ''
  const opener = s.ready ? 'I’ve baked' : offer
  return `${opener} ${description} for ${money(b.total)} total.${favor}${pickup ? ' Does pickup ' + pickup + ' work for you?' : ' What time works for pickup?'}`
}
if (typeof module === 'object') module.exports = { recipe, bake, sharedBake, racks, quote, pickupNote }
