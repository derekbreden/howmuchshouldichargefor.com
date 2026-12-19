const tray = {
  size: '9 × 13',
  across: 4,
  down: 3,
  sale: true,
  sell: 12,
  reserved: 0,
  promised: 0,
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
  const reserved = sale ? Math.min(s.reserved || 0, units) : 0
  const booked = reserved ? Math.round(s.promised * 100) : 0
  const sold = sale ? Math.max(reserved, Math.min(s.sell, units)) : units
  const open = sale ? sold - reserved : 1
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
  const due = Math.max(0, goal - booked)
  const priceFor = count => count ? Math.ceil(due / count / step) * step : 0
  const suggested = priceFor(open)
  const sellout = sale ? priceFor(units - reserved) : suggested
  const manual = sale ? s.hasGoal || s.own : s.panOwn
  const ask = manual ? Math.round((sale ? s.each : s.pan) * 100) : sellout
  const revenue = booked + ask * open
  const left = revenue - expenses
  const hourly = seconds ? Math.round((left * 3600) / seconds) : null
  const needed = cents => reserved + (cents <= booked ? 0 : !ask ? Infinity : Math.ceil((cents - booked) / ask))
  const capacity = sale ? units : 1
  const next = capacity * ask - expenses - pay
  const perPan = next + booked - reserved * ask
  const pans = perPan >= target && (perPan > 0 || reserved) ? 1 :
    next > 0 ? 1 + Math.ceil((target - perPan) / next) : null
  return {
    h,
    w,
    units,
    reserved, booked, open, next,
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
    atSuggested: booked + suggested * open - expenses - pay,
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
function addOffer(s, pieces, total) {
  const b=cut(s)
  if (!s.sale || !Number.isInteger(pieces) || pieces<=0 || pieces+b.reserved>b.units ||
      !Number.isFinite(total) || total<0 || b.booked+Math.round(total*100)>9999900) return null
  const reserved=b.reserved+pieces
  return {
    reserved, promised:(b.booked+Math.round(total*100))/100, sell:Math.max(b.sold,reserved),
    each:b.ask/100, own:true,
  }
}
function marks(dim, n) {
  return Array.from({ length: n - 1 }, (_, i) => Number(((dim * (i + 1)) / n).toFixed(2)))
}
function recut(s) {
  const b = cut(s)
  if (b.reserved || !s.sale || !s.own || !b.ask || b.paid <= b.units) return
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
if (typeof module === 'object') module.exports = { tray, cut, marks, recut, addOffer }
