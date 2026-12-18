const tray = {
  size: '9 × 13',
  across: 4,
  down: 3,
  sale: true,
  sell: 12,
  each: 2.25,
  pan: 23,
  panOwn: false,
  fees: 0,
  selling: 0,
  own: false,
  ingredients: 11,
  oven: 1,
  box: 1.25,
  wrap: 0.15,
  prep: 30,
  pack: 30,
  rate: 18,
  hasGoal: false,
  target: 0,
  payFirst: false,
  pieceCosts: -1,
  panCosts: -1,
  small: 'Fudge brownies',
  benefit: '',
  when: '',
}
function cut(s) {
  const [h, w] = s.size.split(' × ').map(Number)
  const units = s.across * s.down
  const sale = s.sale
  const sold = sale ? Math.min(s.sell, units) : units
  const base = Math.round(s.ingredients * 100) + Math.round(s.oven * 100)
  const packaging = sale ? Math.round(s.wrap * 100) * units : Math.round(s.box * 100)
  const table = sale ? Math.round(s.fees * 100) : 0
  const itemized = base + packaging + table
  const override = sale ? s.pieceCosts : s.panCosts
  const expenses = override >= 0 ? Math.round(override * 100) : itemized
  const seconds = 60 * s.prep + (sale ? s.pack * units + 60 * s.selling : 0)
  const wages = Math.round((seconds * s.rate) / 36)
  const pay = !s.hasGoal || s.payFirst ? wages : 0
  const target = s.hasGoal ? Math.round(s.target * 100) : 0
  const goal = expenses + pay + target
  const step = sale ? 25 : 100
  const suggested = Math.ceil(goal / (sale ? sold : 1) / step) * step
  const sellout = sale ? Math.ceil(goal / units / step) * step : suggested
  const manual = sale ? s.hasGoal || s.own : s.panOwn
  const ask = manual ? Math.round((sale ? s.each : s.pan) * 100) : sellout
  const revenue = ask * (sale ? sold : 1)
  const left = revenue - expenses
  const hourly = seconds ? Math.round((left * 3600) / seconds) : null
  const needed = (cents) => (!cents ? 0 : !ask ? Infinity : Math.ceil(cents / ask))
  const capacity = sale ? units : 1
  const perPan = capacity * ask - expenses - pay
  const pans = perPan > 0 ? Math.max(1, Math.ceil(target / perPan)) : null
  return {
    h,
    w,
    units,
    sold,
    base,
    packaging,
    expenses,
    itemized,
    custom: override >= 0,
    seconds,
    wages,
    pay,
    target,
    cleared: left - pay,
    gap: revenue - goal,
    perPan,
    pans,
    salesNeeded: pans ? needed(pans * (expenses + pay) + target) : null,
    atSuggested: suggested * (sale ? sold : 1) - expenses - pay,
    goal,
    table,
    manual,
    sellout,
    suggested,
    ask,
    revenue,
    left,
    hourly,
    cash: needed(expenses),
    paid: needed(goal),
    unsold: units - sold,
  }
}
function marks(dim, n) {
  return Array.from({ length: n - 1 }, (_, i) => Number(((dim * (i + 1)) / n).toFixed(2)))
}
function recut(s) {
  const b = cut(s)
  if (!s.sale || !s.own || !b.ask || b.paid <= b.units) return
  const options = []
  for (let x = 1; x <= 10; x++)
    for (let y = 1; y <= 8; y++) {
      const width = b.w / x,
        height = b.h / y
      if (
        x * y <= b.units ||
        Math.min(width, height) < 1.25 ||
        Math.max(width / height, height / width) > 1.55
      )
        continue
      const alternative = { across: x, down: y, sell: b.sold }
      const c = cut({ ...s, ...alternative })
      if (c.paid <= c.units) options.push({ ...alternative, needed: c.paid, width, height })
    }
  return options.sort((a, b) => a.down * a.across - b.down * b.across || b.width - a.width)[0]
}
if (typeof module === 'object') module.exports = { tray, cut, marks, recut }
