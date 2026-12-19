const usd = (c) => (c < 0 ? '−' : '') + '$' + (Math.abs(c) / 100).toFixed(c % 100 ? 2 : 0)
const dim = (n) => Number(n.toFixed(2))
const inches = (n) => {
  const fraction = ['', '¼', '½', '¾'][(n % 1) * 4]
  return (fraction ? (Math.floor(n) || '') + fraction : dim(n)) + '″'
}
const id = (k) => document.getElementById(k)
id('cake').closest('.top').style.setProperty('--crust', `url(${crustTexture()})`)
const presets = [
  [3, 3],
  [4, 3],
  [4, 4],
  [5, 4],
  [6, 4],
  [6, 6],
]
id('cuts').innerHTML = presets.map(([a, d]) => `<button>${a * d}</button>`).join('')
id('print').onclick = () => {
  document.body.className = 'poster'
  window.print()
}
id('printGuide').onclick = () => {
  document.body.className = 'cutting'
  window.print()
}
let editing = false
let previous = 0
worksheet('brownies-v2', tray, (s, update, el) => {
  const b = cut(s)
  if (s.sale && !b.manual && previous && b.units !== previous && s.sell === previous) {
    previous = b.units
    return update({ sell: b.units })
  }
  previous = b.units
  const txt = (k, t) => (el(k).textContent = t)
  const locked = b.reserved > 0
  const full = b.reserved === b.units
  el('reserved').max = b.units
  el('sell').min = Math.max(1,b.reserved)
  el('sell').max = b.units
  txt('promises', locked ? `${b.reserved} reserved for ${usd(b.booked)} total` : 'Already promised a price?')
  txt('lockedHint',locked ? 'These orders count toward sales. Their price and cut stay the same when you change the sign.' : 'Include these pieces in the number you expect to sell.')
  el('unbook').hidden = !locked
  const clearOffer = () => {
    el('another').open=false
    el('extras').value=el('extraOffer').value=''
  }
  el('unbook').onclick = () => {clearOffer();update({reserved:0,promised:0})}
  el('another').hidden=!locked || full
  const preview = () => {
    const pieces = el('extras').valueAsNumber, amount=el('extraOffer').valueAsNumber
    const deal=addOffer(s,pieces,amount)
    el('addOrder').hidden=!deal
    if (!deal) {
      txt('offerPreview',pieces>b.units-b.reserved ? 'Only '+(b.units-b.reserved)+' available.' : 'Enter the number of pieces and the price for the whole order.')
      return
    }
    const result=cut({...s,...deal})
    txt('offerPreview',`If you accept, you’ll have ${result.reserved} reserved for ${usd(result.booked)}. ` +
      (result.open ? `${result.open} more at ${usd(result.ask)} each. ` : '') +
      `${usd(result.cleared)} left ${s.hasGoal && !s.payFirst ? 'after costs' : 'after costs and pay'} · ` +
      (result.gap<0 ? usd(-result.gap)+' short' : result.gap ? usd(result.gap)+' over goal' : 'goal met'))
    txt('addOrder',`Reserve ${pieces} more for ${usd(Math.round(amount*100))}`)
    el('addOrder').onclick=()=>{clearOffer();update(deal)}
  }
  el('another').ontoggle=()=>update({})
  el('extras').oninput=el('extraOffer').oninput=preview
  preview()
  for(const input of document.querySelectorAll('.board input, .board select, #cuts button, #whole')) input.disabled=locked
  el('edit').disabled=full
  el('sell').value = b.sold
  const btn = (node, selected, fn) => {
    node.setAttribute('aria-pressed', selected)
    node.onclick = fn
  }
  const change = (sale) => {
    editing = false
    update({ sale })
  }
  btn(el('whole'), !s.sale, () => change(false))
  btn(el('slices'), s.sale, () => change(true))
  presets.forEach(([x, y], i) =>
    btn(el('cuts').children[i], x === s.across && y === s.down, () => update({ across: x, down: y })),
  )
  for (const k of ['sales', 'each', 'wrap', 'pack', 'placard', 'print', 'stallFee', 'stallTime', 'panRead'])
    el(k).hidden = !s.sale
  for (const k of ['pan', 'box']) el(k).hidden = s.sale
  const field = s.sale ? 'each' : 'pan'
  const flag = s.sale ? 'own' : 'panOwn'
  const costField = s.sale ? 'pieceCosts' : 'panCosts'
  const quick = el('quickCost')
  el('setGoal').setAttribute('aria-expanded', s.hasGoal)
  txt('setGoal', s.hasGoal ? 'Remove goal' : 'Set a $ goal')
  el('setGoal').onclick = () => {
    editing = false
    if (s.hasGoal) return update({ hasGoal: false })
    update({ hasGoal: true, payFirst:true, each: cut({ ...s, sale: true }).ask / 100 })
    el('goals').scrollIntoView({ block: 'nearest' })
    el('goalAmount').focus({ preventScroll: true })
    el('goalAmount').select()
  }
  el('plan').hidden = el('goals').hidden = !s.hasGoal
  btn(el('raise'), !s.payFirst, () => update({ payFirst: false }))
  btn(el('profit'), s.payFirst, () => update({ payFirst: true }))
  txt('goalLabel', s.payFirst ? 'Extra profit ($)' : 'Cash goal ($)')
  txt('laborBasis',s.payFirst
    ? 'Cover '+usd(b.expenses)+' in costs and '+usd(b.wages)+' for your time first.'
    : 'Your goal includes the money you keep for your time.')
  const restore = () => update({ [costField]: -1 })
  el('itemize').onclick = el('restoreCosts').onclick = restore
  el('itemize').hidden = !b.custom
  txt(
    'costBasis',
    b.custom
      ? s.sale
        ? 'Total for wrapped pieces'
        : 'Total for one boxed pan'
      : s.sale
        ? 'Recipe, wrappers & fees'
        : 'Recipe & box',
  )
  if (document.activeElement !== quick) quick.value = b.expenses / 100
  quick.onfocus = () => quick.select()
  quick.oninput = () => {
    if (quick.value === '') return
    update({ [costField]: Math.min(99999, Math.max(0, Math.round(quick.valueAsNumber * 100) / 100)) })
  }
  quick.onblur = () => {
    quick.value = b.expenses / 100
  }
  el('testing').hidden = !editing
  el('edit').hidden = editing
  el('edit').onclick = () => {
    editing = true
    update({ [field]: b.ask / 100 })
    const input = el(field).querySelector('input')
    input.focus()
    input.select()
  }
  el('testing').onfocusout = (event) => {
    if (editing && !el('testing').contains(event.relatedTarget)) {
      editing = false
      update({})
    }
  }
  el('testing').oninput = (event) => {
    if (event.target.value && !s[flag]) update({ [flag]: true })
  }
  el('finish').onclick = () => {
    editing = false
    update({})
    el('edit').focus({ preventScroll: true })
  }
  el('testing').onkeydown = (e) => {
    if (e.key === 'Enter') el('finish').click()
  }
  el('reset').onclick = () => {
    editing = false
    previous = 0
    clearOffer()
    el('orders').open=false
    update(tray)
  }
  const short = b.gap < 0
  const margin =
    !s.hasGoal || !s.target
      ? short
        ? usd(-b.gap) + (s.payFirst || !s.hasGoal ? ' short of costs & pay' : ' short of costs')
        : 'Costs' + (s.payFirst || !s.hasGoal ? ' & pay' : '') + ' covered'
      : b.gap === 0
        ? 'Goal met'
        : usd(Math.abs(b.gap)) + (short ? ' short' : ' over goal')
  txt(
    'mode',
    s.hasGoal
      ? margin + (s.sale ? ` if ${b.sold} sell` : ' for one pan')
      : usd(b.revenue)+' − '+usd(b.expenses)+' costs = '+(b.left<0?usd(-b.left)+' loss':usd(b.left)+' left'),
  )
  txt(
    'priceBasis',
    !b.manual
      ? b.custom ||
        ['ingredients', 'oven', 'prep', 'pack', 'box', 'wrap', 'selling', 'fees', 'rate'].some(
          (k) => tray[k] !== s[k],
        )
        ? 'Edit your costs and pay ↓'
        : 'Edit example costs and pay ↓'
      : s.hasGoal
        ? 'Your sign price'
        : 'Your price',
  )
  if (s.sale && !s.hasGoal) txt('priceBasis', (b.manual?'Your price':'Suggested if all '+b.units+' sell')+' · Edit costs & pay ↓')
  if (!s.sale && s.hasGoal) txt('priceBasis', b.manual ? 'Your pan price' : 'Pan price for your goal')
  if (s.sale && s.hasGoal && !s.own) txt('priceBasis', 'Trying this price')
  if (b.manual && (!s.sale || s.hasGoal)) el('priceBasis').removeAttribute('href')
  else el('priceBasis').href = '#recipe'
  el('warning').hidden = !short
  txt('warning', margin + (s.sale ? ' at ' + b.sold + ' sales' : ' for this pan') + ' · Review goal ↑')
  el('warning').href = s.hasGoal ? '#plan' : '#outcome'
  if (!s.hasGoal) txt('warning', margin + ' · Review price ↑')
  el('compare').hidden = !s.sale
  el('outcome').classList.toggle('short', b.revenue < b.goal)
  el('edit').classList.toggle('low', b.unsold && b.revenue < b.goal)
  txt('guide', (b.unsold ? b.unsold + ' left over' : 'All sold') + ' at ' + usd(b.ask) + ' each')
  if (s.sell > b.units) txt('guide', `Only ${b.units} pieces for ${s.sell} possible sales`)
  txt('tap', locked ? `${b.reserved} reserved` : 'Tap how many sell')
  txt('subtotal', b.sold + ' × ' + usd(b.ask) + ' = ' + usd(b.revenue))
  if(locked) {
    txt('priceBasis', full ? 'All pieces reserved' : 'Price for the rest')
    txt('mode', `${b.reserved} reserved for ${usd(b.booked)}` + (b.open ? ` + ${b.open} more at ${usd(b.ask)}` : ''))
    txt('guide', full ? 'All pieces reserved' : `${b.open} more at ${usd(b.ask)} each · ${b.unsold} left over`)
    txt('subtotal', full ? usd(b.booked) + ' total' : `${usd(b.booked)} + ${b.open} × ${usd(b.ask)} = ${usd(b.revenue)}`)
  }
  el('outcome').hidden = !s.sale && (s.hasGoal || !short)
  const enough = b.paid<=b.units
  const covers = ' to cover costs'+(b.wages?' and pay yourself '+usd(b.wages):'')
  const threshold = b.paid ? b.paid+(b.paid===1?' sale covers ':' sales cover ')+'costs'+(b.wages?' and '+usd(b.wages)+' for your time':'') : 'Costs covered'
  txt('cashResult', s.sale && !s.hasGoal && !short ? threshold : margin)
  if (short && !s.hasGoal && s.sale && enough) {
    txt('cashResult', 'Sell '+(b.paid-b.sold)+' more at '+usd(b.ask)+covers)
  }
  el('suggest').hidden = !short || !b.open
  const hold = b.suggested !== b.ask && (b.unsold > 0 || s.hasGoal)
  txt('suggest',s.sale ? 'Try '+usd(b.suggested)+' each for '+b.open : 'Use '+usd(b.suggested)+' for the pan')
  if (locked) {
    el('outcome').hidden=false
    if (!short) txt('cashResult',s.hasGoal?margin:usd(b.left)+' left after '+usd(b.expenses)+' in costs')
    el('suggest').hidden=!short || !b.open
    txt('suggest', 'Use '+usd(b.suggested)+' for the next '+b.open)
  }
  el('suggest').disabled = b.suggested > 9999900
  el('suggest').onclick = () => {
    editing = false
    update({ [flag]: hold, [field]: (hold ? b.suggested : b.sellout) / 100 })
  }
  for(const button of document.querySelectorAll('.adopt')) {
    button.hidden = !short || !b.open || el('suggest').disabled
    button.textContent = s.sale ? 'Use ' + usd(b.suggested) + ' each for ' + (locked ? 'the next ' : '') + b.open : 'Use ' + usd(b.suggested) + ' for this pan'
    button.onclick = () => { editing=false; update({[flag]:true,[field]:b.suggested/100}) }
  }
  txt('cols', s.across)
  txt('rows', s.down)
  txt('pieces', `${b.units} ${b.units === 1 ? 'piece' : 'pieces'}`)
  txt('dims', `≈ ${inches(b.w / s.across)} × ${inches(b.h / s.down)} each`)
  const cutView = el('cutView')
  const cake = el('cake')
  for (const node of [cake, cutView]) {
    node.style.aspectRatio = `${b.w}/${b.h}`
    node.style.gridTemplateColumns = `repeat(${s.across},1fr)`
    node.style.gridTemplateRows = `repeat(${s.down},1fr)`
    node.style.maxWidth = `${(b.w / b.h) * 310}px`
  }
  if (b.units !== cake.children.length || cake.dataset.sale !== String(s.sale)) {
    cake.dataset.sale = s.sale
    cake.replaceChildren()
    cutView.replaceChildren()
    for (let i = 1; i <= b.units; i++) {
      const piece = document.createElement(s.sale ? 'button' : 'span')
      if (s.sale) {
        piece.setAttribute('aria-label', `Sell ${i} of ${b.units}`)
        piece.onclick = () => update({ sell: i })
      }
      cake.append(piece)
      cutView.append(document.createElement('span'))
    }
  }
  Array.from(cake.children).forEach((piece, i) => {
    const col = i % s.across
    const row = Math.floor(i / s.across)
    piece.style.backgroundPosition = `${(col * 100) / Math.max(1, s.across - 1)}% ${(row * 100) / Math.max(1, s.down - 1)}%`
    piece.style.backgroundSize = `${s.across * 100}% ${s.down * 100}%`
    piece.classList.toggle('spare', i >= b.sold)
    const reaches = s.sale && s.hasGoal && i + 1 === b.paid
    piece.classList.toggle('reaches', reaches)
    if (s.sale) {
      piece.classList.toggle('booked', i < b.reserved)
      piece.disabled = i < b.reserved
      if(i === b.reserved-1) piece.disabled=false
      piece.setAttribute('aria-pressed', i < b.sold)
      piece.setAttribute('aria-label', (i < b.reserved ? 'Reserved piece ' : 'Sell ') + `${i + 1} of ${b.units}` + (reaches ? ' and reach goal' : ''))
    }
  })
  txt('price', usd(full ? b.booked : b.ask))
  txt('unit', full ? 'total' : s.sale ? 'each' : 'per pan')
  txt('amount', `${b.sold} of ${b.units}`)
  txt('taking', s.sale ? 'Sales' : 'Order total')
  txt('total', usd(b.revenue))
  txt('costs', usd(b.expenses))
  txt('costLink', b.custom ? 'My total costs ↓' : 'Costs for the pan ↓')
  el('payLine').hidden = !s.hasGoal || !s.payFirst
  txt('payAmount', usd(b.pay))
  el('worth').hidden = s.hasGoal
  txt('keep', usd(s.hasGoal ? b.cleared : Math.abs(b.left)))
  txt(
    'duration',
    s.hasGoal
      ? s.payFirst
        ? 'Profit after pay'
        : 'Left after costs'
      : b.left<0 ? 'Still needed for costs' : `Pay for ${dim(b.seconds / 60)} min`,
  )
  if (s.hasGoal) {
    const unit = s.sale ? ' each' : ' a pan'
    const at = usd(b.ask) + unit
    const units = s.sale ? b.units : 1
    const reached = b.gap >= 0
    const missing = b.paid > units
    txt('balance', (locked && el('another').open ? 'Current plan · ' : '') + usd(b.cleared) + (s.payFirst ? ' profit' : ' left') + ' · ' + margin)
    el('plan').classList.toggle('short', !reached)
    let capacity = ''
    if (missing && b.pans) {
      const qty = s.sale ? ` Sell ${b.salesNeeded} of ${b.pans * b.units} pieces.` : ''
      capacity = `One pan leaves ${usd(b.perPan)} at best. At ${at}, you’d need ${b.pans} pans with the same costs.${qty}`
    } else if (missing) {
      capacity =
        'Even a sellout ' +
        (b.perPan < 0 ? 'loses ' + usd(-b.perPan) : 'leaves $0') +
        ' per pan at ' +
        at +
        '.'
    } else if (s.sale && b.paid) {
      capacity = `At ${at}, you need ${b.paid} of ${units}.`
      txt('tap', '★ Need ' + b.paid + ' sales')
    } else if (s.sale) capacity = 'No sales needed to cover $0.'
    if(locked){
      if(!missing) capacity = b.paid===b.reserved ? 'Your reserved orders cover the goal.' : `After the reserved orders, sell ${b.paid-b.reserved} more at ${at}.`
      else if (!b.pans) capacity = 'A full pan leaves '+usd(b.perPan)+'. Another pan at this price won’t cover its costs and pay.'
      else capacity = `Sell ${b.salesNeeded - b.reserved} more at ${at} across ${b.pans} pans in all, keeping the same costs per pan.`
    }
    txt('capacity', capacity)
    if (missing) el('plan').append(el('capacity'))
    else el('balance').after(el('capacity'))
    const fragile = s.sale && b.open && reached && b.gap < b.ask
    txt('risk', fragile ? `One fewer sale would put you ${usd(b.ask - b.gap)} short.` : '')
    el('capacity').hidden = !capacity
    el('changeSales').hidden = !s.sale || missing || !b.paid || b.paid === b.sold
    if (!el('changeSales').hidden) {
      txt(
        'changeSales',
        `Try ${b.paid} sales${locked ? " in all" : " at " + usd(b.ask)} → ${usd(b.booked + b.ask * (b.paid - b.reserved) - b.expenses - b.pay)} left`,
      )
      el('changeSales').onclick = () => {
        editing = false
        update({ sell: b.paid })
      }
    }
    const change = el('changePrice')
    change.hidden = b.suggested === b.ask || !b.suggested
    change.disabled = b.suggested > 9999900
    const qty = locked ? ` for the next ${b.open}` : s.sale ? ` for all ${b.sold} sales` : ' per pan'
    txt(
      'changePrice',
      (change.disabled ? 'Would need ' : 'Use ') +
        usd(b.suggested) +
        (s.sale ? ' each' : '') +
        qty +
        ' → ' +
        usd(b.atSuggested) +
        ' left',
    )
    change.onclick = () => {
      editing = false
      update({ [flag]: true, [field]: b.suggested / 100 })
    }
  }
  const pay =
    b.left<0 ? 'Your time is unpaid.' : b.hourly === null
      ? 'No labor time set.'
      : `${usd(b.hourly)}/hr before tax. Goal ${usd(Math.round(s.rate * 100))}/hr.`
  const reach = (n, which) =>
    n > b.units ? `Even selling out won’t cover ${which}.` : `${n} to cover ${which}.`
  const breakEven =
    b.cash > b.units ? reach(b.cash, 'costs') : `${reach(b.cash, 'costs')} ${reach(b.paid, 'costs and time')}`
  txt('worth', `${pay} ${s.sale ? breakEven : `${usd(Math.round(b.ask / b.units))} per piece, rounded.`}`)
  el('vs').hidden = s.hasGoal || !short
  txt(
    'vs',
    `${b.revenue === b.goal ? 'Right at' : usd(Math.abs(b.revenue - b.goal)) + (b.revenue > b.goal ? ' above' : ' below')} your costs and hourly pay.`,
  )
  const alt = s.hasGoal || b.custom ? null : recut(s)
  el('recut').hidden = !alt
  if (alt) {
    txt(
      'recut',
      `Try ${alt.across * alt.down} smaller pieces · keep ${alt.sell} sales at ${usd(b.ask)}. You’d need ${alt.needed} sales to hit your goal →`,
    )
    el('recut').onclick = () => {
      previous = alt.across * alt.down
      update({ across: alt.across, down: alt.down, sell: alt.sell })
      el('tin').scrollIntoView({ block: 'center' })
    }
  }
  txt('basis', `One ${s.size}″ pan`)
  el('batter').hidden = b.custom || s.size === tray.size
  el('override').hidden = !b.custom
  el('moneyFields').hidden = b.custom
  el('laborFields').hidden = s.hasGoal && !s.payFirst
  txt(
    'allCosts',
    usd(b.expenses) + ' covers this pan, including all packaging' + (s.sale ? ' and fees.' : '.'),
  )
  txt('restoreCosts', 'Use itemized estimate · ' + usd(b.itemized))
  const direct = b.custom
    ? usd(b.expenses) + ' in total costs'
    : `${usd(b.base)} to bake + ${usd(b.packaging)} to pack ${s.sale ? 'all ' + b.units : 'the pan'}${b.table ? ' + ' + usd(b.table) + ' for the table' : ''}`
  const labor = s.hasGoal && !s.payFirst ? '' : ' + ' + usd(b.pay) + ' for time'
  const target = s.hasGoal && b.target ? ' + ' + usd(b.target) + (s.payFirst ? ' profit' : ' to keep') : ''
  const round = s.sale ? `Divide by ${b.sold} sales and round up to a quarter.` : 'Round up to a dollar.'
  txt(
    'math',
    `${direct}${labor}${target} = ${usd(b.goal)} in sales needed. ${round} That’s ${usd(b.suggested)}${s.sale ? ' each.' : ' per pan.'}`,
  )
  if(locked) txt('math', `${direct}${labor}${target} = ${usd(b.goal)} in sales needed. You have ${usd(b.booked)} in orders.` +
    (b.booked>=b.goal ? ' That meets your goal.' : b.open ? ` Divide the remaining ${usd(b.goal-b.booked)} by ${b.open} and round up to ${usd(b.suggested)} each.` : ` You still need ${usd(b.goal-b.booked)}.`))
  const name = s.small.trim() || 'Brownies'
  txt('name', name)
  txt('tag', `${usd(b.ask)} each`)
  const fundraiser = s.sale && s.hasGoal && !s.payFirst
  const benefit = fundraiser ? s.benefit.trim() : ''
  if (s.sale) showComparison(s, b, name, benefit)
  if (full) el('compare').hidden=el('print').hidden=el('placard').hidden=true
  el('cause').hidden = !fundraiser
  el('benefit').hidden = !benefit
  txt('benefit', benefit ? 'For ' + benefit : '')
  txt('output', full ? 'For your order book' : s.sale ? 'For the table' : 'For your customer')
  txt('jump', full ? 'Review reserved orders ↓' : s.sale ? 'Make a price sign ↓' : 'Review pickup message ↓')
  el('reply').value = s.sale
    ? `${name} are ${usd(b.ask)} each.${benefit ? ' We’re raising money for ' + benefit + '.' : ''} Each piece is about ${inches(b.w / s.across)} × ${inches(b.h / s.down)}.${s.when.trim() ? ' Pickup ' + s.when.trim() + '.' : ''} How many would you like?`
    : `I can make a ${s.size}″ pan (${name}) for ${usd(b.ask)}, ${b.units === 1 ? 'uncut' : `cut into ${b.units} pieces`}. ${s.when.trim() ? `Does pickup ${s.when.trim()} work?` : 'What time works for pickup?'}`
  if(full) el('reply').value = `${name} · ${b.reserved} reserved for ${usd(b.booked)} total.`
  txt('knife', `Cutting guide · ${s.size}″ · ${b.units} ${b.units === 1 ? 'piece' : 'pieces'}`)
  for (const [k, side, n, edge] of [
    ['widths', b.w, s.across, 'left'],
    ['heights', b.h, s.down, 'top'],
  ]) {
    txt(
      k,
      n === 1
        ? `No cuts from the ${edge}.`
        : `Mark from the ${edge} along ${side}″ at ${marks(side, n)
            .map((x) => x + '″')
            .join(', ')}.`,
    )
  }
})

function orderAdvice(s, b, loss) {
  if (loss > 0) return `Even if you sell the whole pan, you’re ${usd(loss)} short on costs.`
  const count = (n) => (n === b.units && n > 1 ? 'all ' + n : n)
  const costs = b.cash ? `Sell ${count(b.cash)} to cover costs.` : ''
  const aim = b.target
    ? `reach your ${usd(b.target)} goal`
    : b.pay
      ? `pay yourself ${usd(Math.round(s.rate * 100))} an hour`
      : ''
  if (!aim) return costs || 'Take orders before you bake'
  if (b.paid > b.units)
    return `${costs} A full pan still leaves you ${usd(b.target - b.perPan)} short of ${b.target ? 'your goal' : 'your pay'}.`.trim()
  if (b.cash === b.paid) return `Sell ${count(b.paid)} to cover costs and ${aim}.`
  return `${costs} Sell ${count(b.paid)} to ${aim}.`.trim()
}

function showComparison(s, b, name, benefit) {
  const width = b.w / s.across
  const height = b.h / s.down
  const price = usd(b.ask)
  id('comparisonTitle').textContent = `How does ${price} compare?`
  const scale = id('compare').style
  scale.setProperty('--piece-width', width)
  scale.setProperty('--piece-height', height)
  scale.setProperty('--longest', Math.max(2.5, width, height))
  id('compareSize').textContent = `${inches(width)} × ${inches(height)}`
  id('comparePrice').textContent = price
  const loss = b.expenses - b.booked - (b.units - b.reserved) * b.ask
  id('offer').hidden = loss > 0
  id('orderCount').textContent = orderAdvice(s, b, loss)
  if(b.reserved) id('orderCount').textContent = b.paid <= b.units
    ? b.paid===b.reserved ? 'Your reserved orders cover the goal.' : `You need ${b.paid-b.reserved} more at ${price} each.`
    : `Selling the remaining ${b.units-b.reserved} at ${price} leaves you ${usd(b.target-b.perPan)} short.`
  const item = name === tray.small ? 'fudge brownies' : name
  const purpose = benefit ? ` to raise money for ${benefit}` : ''
  const pickup = s.when.trim() ? ` Pickup ${s.when.trim()}.` : ''
  id('invitation').textContent =
    `I’m making ${item}${b.ask ? ' for ' + price + ' each' : ''}${purpose}.${pickup} Want me to save you one?`
  id('copyOffer').textContent = 'Copy message'
}

id('copyOffer').onclick = async () => {
  const invitation = id('invitation')
  const message = invitation.textContent
  try {
    await navigator.clipboard.writeText(message)
    if (invitation.textContent === message) id('copyOffer').textContent = 'Copied ✓'
  } catch {
    if (invitation.textContent !== message) return
    window.getSelection().selectAllChildren(invitation)
    id('copyOffer').textContent = 'Selected · copy manually'
  }
}
