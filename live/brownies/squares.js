const usd = (c) => (c < 0 ? '−' : '') + '$' + (Math.abs(c) / 100).toFixed(c % 100 ? 2 : 0)
const dim = (n) => Number(n.toFixed(2))
const id = (k) => document.getElementById(k)
id('cake').style.setProperty('--crust', `url(${crustTexture()})`)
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
let previous = 0
worksheet('brownies-v1', tray, (s, update, el) => {
  const b = cut(s)
  if ((b.sold !== s.sell && s.sale) || (previous && b.units !== previous && s.sell === previous)) {
    previous = b.units
    return update({ sell: b.units })
  }
  previous = b.units
  const txt = (k, t) => (el(k).textContent = t)
  el('sell').max = b.units
  el('sell').value = b.sold
  const btn = (node, selected, fn) => {
    node.setAttribute('aria-pressed', selected)
    node.onclick = fn
  }
  btn(el('whole'), !s.sale, () => update({ sale: false }))
  btn(el('slices'), s.sale, () => update({ sale: true }))
  presets.forEach(([x, y], i) =>
    btn(el('cuts').children[i], x === s.across && y === s.down, () =>
      update({ across: x, down: y, sell: x * y }),
    ),
  )
  for (const k of ['sales', 'each', 'wrap', 'pack', 'placard', 'print']) el(k).hidden = !s.sale
  for (const k of ['pan', 'box', 'pickup']) el(k).hidden = s.sale
  el('testing').hidden = !s.own
  txt('cols', s.across)
  txt('rows', s.down)
  txt('pieces', `${b.units} ${b.units === 1 ? 'piece' : 'pieces'}`)
  txt('dims', `≈ ${dim(b.w / s.across)}″ × ${dim(b.h / s.down)}″ each`)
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
    if (s.sale) piece.setAttribute('aria-pressed', i < b.sold)
  })
  txt('price', usd(b.ask))
  txt('unit', s.sale ? 'each' : 'per pan')
  txt('amount', `${b.sold} of ${b.units}`)
  txt('taking', s.sale ? 'Sales' : 'Order total')
  txt('total', usd(b.revenue))
  txt('costs', usd(b.expenses))
  txt('keep', usd(b.left))
  txt('duration', `Left for ${dim(b.seconds / 60)} min`)
  const pay = b.hourly === null ? 'No labor time set.' : `${usd(b.hourly)}/hr before tax.`
  const reach = (n, which) =>
    n > b.units ? `Even selling out won’t cover ${which}.` : `${n} to cover ${which}.`
  const breakEven =
    b.cash > b.units ? reach(b.cash, 'costs') : `${reach(b.cash, 'costs')} ${reach(b.paid, 'costs and time')}`
  txt('worth', `${pay} ${s.sale ? breakEven : `${usd(Math.round(b.ask / b.units))} per piece, rounded.`}`)
  txt(
    'vs',
    `Suggested ${usd(b.suggested)} ${s.sale ? 'each' : 'per pan'}. ${b.revenue === b.goal ? 'Right at' : usd(Math.abs(b.revenue - b.goal)) + (b.revenue > b.goal ? ' above' : ' below')} your goal.`,
  )
  const alt = recut(s)
  el('recut').hidden = !alt
  if (alt) {
    txt(
      'recut',
      `Try ${alt.across * alt.down} smaller pieces at ${usd(b.ask)} · ${dim(alt.width)}″ × ${dim(alt.height)}″ · sell ${alt.sell} to hit your goal →`,
    )
    el('recut').onclick = () => {
      previous = alt.across * alt.down
      update({ across: alt.across, down: alt.down, sell: alt.sell })
      el('tin').scrollIntoView({ block: 'center' })
    }
  }
  txt(
    'basis',
    `Set the actual costs for your ${s.size}″ pan. Changing size changes the cut dimensions. It keeps your recipe costs.`,
  )
  txt(
    'math',
    `${usd(b.base)} to bake + ${usd(b.packaging)} to pack ${s.sale ? `all ${b.units}` : 'the pan'} + ${usd(b.wages)} for time = ${usd(b.goal)}. ${s.sale ? `Divide by ${b.sold} expected sales, then round up to a quarter.` : 'Round up to a dollar.'}`,
  )
  const name = s.small.trim() || 'Brownies'
  txt('name', name)
  txt('tag', `${usd(b.ask)} each`)
  txt('output', s.sale ? 'For the table' : 'For your customer')
  txt('jump', s.sale ? 'Make a price sign ↓' : 'Review pickup message ↓')
  el('reply').value = s.sale
    ? `${name} are ${usd(b.ask)} each. Each piece is about ${dim(b.w / s.across)}″ × ${dim(b.h / s.down)}″. How many would you like?`
    : `I can make a ${s.size}″ pan (${name}) for ${usd(b.ask)}, ${b.units === 1 ? 'uncut' : `cut into ${b.units} pieces`}. ${s.when.trim() ? `Does pickup ${s.when.trim()} work?` : 'What time works for pickup?'}`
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
