const byId = (id) => document.getElementById(id)
byId('art').innerHTML = crust(false) + crust(true)
function fields(id, labels) {
  byId(id).innerHTML = labels
    .map(
      ([key, label, max, min = 0, step = 1]) =>
        `<label>${label}<input type="number" data-field="${key}" inputmode="${step === 1 ? 'numeric' : 'decimal'}" step="${step}" min="${min}" max="${max}"></label>`,
    )
    .join('')
}
fields('dough', [
  ['flour', 'Flour per loaf (g)', 3000, 1],
  ['starter', 'Starter per loaf (g)', 2000],
  ['bagSize', 'Flour bag (lb)', 100, 0.1, 0.01],
  ['bagPrice', 'Bag price ($)', 999, 0, 0.01],
  ['supplies', 'Basics & wrap / loaf ($)', 100, 0, 0.01],
  ['oven', 'Energy / load ($)', 100, 0, 0.01],
])
fields('work', [
  ['rate', 'My hourly goal ($)', 500, 0, 0.01],
  ['bowl', 'Loaves per mix', 48, 1],
  ['setup', 'Mix & clean (min/mix)', 180],
  ['shape', 'Shape & bag (min/loaf)', 120],
  ['load', 'Handle oven (min/load)', 90],
  ['fold', 'Mix-in time (min/loaf)', 90],
])
function drawOven(s, groups) {
  const oven = byId('rack')
  oven.setAttribute(
    'aria-label',
    groups
      .map((g) => `${g.times} × ${g.plain} plain, ${g.special} ${s.flavor}, ${g.empty} spaces`)
      .join('. '),
  )
  oven.innerHTML = groups
    .map((g) => {
      const slot = (kind) => `<svg viewBox="0 0 234 184"><use href="#bread-${kind}"/></svg>`
      return `<div class="load">
      ${g.times > 1 ? `<b>× ${g.times} loads</b>` : ''}
      <div class="shelf" style="--cols:${Math.min(8, s.capacity)}">
      ${slot('round').repeat(g.plain)}${slot('mix').repeat(g.special)}${'<i></i>'.repeat(g.empty)}
      </div>
    </div>`
    })
    .join('')
}
const outcome = (b) =>
  b.left < 0
    ? `${money(-b.left)} out of pocket`
    : b.hourly === null
      ? 'no active time entered'
      : `${money(b.hourly)}/hr before tax`
let lastOrder
worksheet('sourdough-v1', { ...recipe, useMine: false }, (s, update, el) => {
  const r = quote(s)
  const { order: b, paid, costs, own, space, shared, full } = r
  const txt = (id, v) => (el(id).textContent = v)
  for (const [id, favor, useMine] of [
    ['standard', false, false],
    ['friends', true, false],
    ['mine', false, true],
  ]) {
    el(id).setAttribute('aria-pressed', s.useMine === useMine && (useMine || s.favor === favor))
    el(id).onclick = () => update({ favor, useMine })
  }
  txt('pricePaid', money(paid.total))
  txt('priceCosts', money(costs.total))
  txt('priceOwn', money(own.total))
  el('trials').hidden = !s.useMine
  el('mixCost').hidden = !s.special
  for (const [type, key, loaf] of [
    ['Plain', 'plain', 'plainLoaf'],
    ['Flavor', 'special', 'flavorLoaf'],
  ]) {
    const next = { [key]: s[key] + 1 }
    el('add' + type).onclick = el(loaf).onclick = () => update(next)
    el('add' + type).disabled = el(loaf).disabled = s[key] >= 96
    el('less' + type).onclick = () => update({ [key]: s[key] - 1 })
    el('less' + type).disabled = !s[key]
    const after = quote({ ...s, ...next }).order
    txt(loaf, s[key] >= 96 ? '96 loaf limit' : `+1 → ${money(after.total)} total`)
    el('add' + type).setAttribute('aria-describedby', loaf)
  }
  drawOven(s, racks(s))
  const example = !s.useMine && Object.keys(recipe).every((k) => s[k] === recipe[k])
  txt('loads', `${example ? 'Example · ' : ''}${b.loads} load${b.loads === 1 ? '' : 's'}`)
  txt(
    'next',
    !b.loaves
      ? 'Add a loaf below'
      : space
        ? `Room for ${space} more in this load`
        : 'One more starts a new load',
  )
  txt('howmany', `${count(b.loaves)} · ${s.useMine ? 'My prices' : s.favor ? 'Just costs' : 'Costs + time'}`)
  txt(
    'items',
    [
      s.plain && `${s.plain} plain × ${money(b.p)}`,
      s.special && `${s.special} ${s.flavor.toLowerCase()} × ${money(b.q)}`,
    ]
      .filter(Boolean)
      .join('\n'),
  )
  txt('total', money(b.total))
  const row = (name, cost) => `<div><span>${name}</span><b>${money(cost)}</b></div>`
  el('lines').innerHTML =
    row(s.special ? 'Dough, mix-ins, wrap & oven' : 'Dough, wrap & oven', b.expenses) +
    row(`Left for ${b.hands} min of work`, b.left)
  const gap = b.left - b.wages
  txt(
    'pay',
    !b.loaves
      ? 'Choose plain or a flavor to start.'
      : `${outcome(b)}. Your time at ${money(cents(s.rate))}/hr is worth ${money(b.wages)}${gap < 0 ? ' (' + money(-gap) + ' short)' : ''}.`,
  )
  el('compare').hidden = !s.useMine || !b.loaves
  txt(
    'compare',
    full
      ? `If you sell ${space} more ${s.plain ? 'plain' : s.flavor.toLowerCase()} at ${money(s.plain ? b.p : b.q)} each, ${count(full.loaves)} would bring in ${money(full.total)}. After ${money(full.expenses)} in costs, ${money(full.left)} for ${full.hands} min (${outcome(full)}).`
      : 'This order fills every oven space.',
  )
  const short = b.gap < 0
  el('shared').hidden = !short
  txt(
    'shared',
    shared
      ? `To meet your goal at ${money(b.total)}, wait for ${shared.orders - 1} more matching order${shared.orders === 2 ? '' : 's'} (${shared.orders} total).` +
          (shared.loaves === full?.loaves
            ? ''
            : ` Together, ${count(shared.loaves)} leave ${money(shared.left)} for ${shared.hands} min (${outcome(shared)}).`)
      : `No group of up to 48 matching orders meets your goal. Counter at ${money(paid.total)} for this order.`,
  )
  const signature = JSON.stringify({ ...s, pickup: '' })
  const absorb = el('absorb')
  if (signature !== lastOrder) absorb.checked = false
  lastOrder = signature
  el('gift').hidden = !short
  txt(
    'giftText',
    `Offer ${money(b.total)} anyway and ${b.left < 0 ? 'give my time plus ' + money(-b.left) + ' in costs' : 'take ' + money(-b.gap) + ' less pay'}`,
  )
  const reply = () => {
    const hold = short && !absorb.checked
    const counter = hold && !shared
    el('reply').value = pickupNote(s, r, absorb.checked)
    el('shared').hidden = !hold
    txt(
      'go',
      `Review ${money(counter ? paid.total : b.total)} ${counter ? 'counter' : hold ? 'conditional offer' : 'pickup note'} ↓`,
    )
    txt('copy', el('copy').dataset.label)
  }
  absorb.onchange = reply
  reply()
  el('go').hidden = el('note').hidden = !b.loaves
  txt('cash', `${money(b.expenses)} in costs · edit recipe`)
  txt('time', `${b.hands} active minutes · edit time & pay`)
  txt(
    'ingredients',
    `${money(b.flour)} flour per loaf including starter, plus ${money(cents(s.supplies))} for basics and wrap. The oven costs ${money(b.loads * cents(s.oven))} for ${b.loads} load${b.loads !== 1 ? 's' : ''}. Mix-ins add ${money(s.special * cents(s.additions))}. Suggested prices round the bake and each mix-in charge up to quarters for costs or whole dollars with time, then split the base evenly, rounding up to the next quarter per loaf.`,
  )
  txt(
    'clock',
    `${b.bowls * s.setup} min to mix and clean, ${b.loaves * s.shape} to shape and bag, ${b.loads * s.load} at the oven and ${s.special * s.fold} for mix-ins. At ${money(cents(s.rate))}/hr, your active time is worth ${money(b.wages)}.`,
  )
})
