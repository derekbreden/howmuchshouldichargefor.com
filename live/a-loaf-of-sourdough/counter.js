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
  ['supplies', 'Salt, feed, etc. / loaf ($)', 100, 0, 0.01],
  ['wrap', 'Wrap per loaf ($)', 100, 0, 0.01],
  ['oven', 'Energy / load ($)', 100, 0, 0.01],
])
fields('sizes', [
  ['plainSize', 'My plain loaf (g)', 5000],
  ['mixedSize', 'My flavored loaf (g)', 5000],
])
function weightLine(label, grams, price) {
  return `<div class="weight"><span>${label} · ${grams} g · ${money(price)}</span><b>${money(Math.round((price * 100) / grams))}/100 g</b></div>`
}
byId('rates').innerHTML = [
  ['Plain', 850, 1000],
  ['Jalapeño cheddar', 960, 1200],
  ['Olive rosemary', 950, 1200],
  ['Cinnamon raisin', 1090, 1600],
]
  .map((row) => weightLine(...row))
  .join('')
for (const id of ['cash', 'time']) {
  byId('edit' + (id === 'time' ? 'Time' : 'Cash')).onclick = () => (byId(id).parentElement.open = true)
}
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
const storageKey = 'sourdough-v1'
const flavors = {}
byId('reset').addEventListener('click',()=>{
  lastFlavor=null
  for(const name of Object.keys(flavors))delete flavors[name]
})
try {
  const old = JSON.parse(localStorage.getItem(storageKey))
  for(const o of document.querySelector('[data-field="flavor"]').options){
    const item=old?.flavors?.[o.value]
    if(!item)continue
    const fields=['mixedSize','additions','loaded']
    if(fields.every(field=>{
      const input=document.querySelector('[data-field="'+field+'"]')
      return Number.isFinite(item[field]) && item[field]>=+input.min && item[field]<=+input.max
    }))flavors[o.value]={mixedSize:item.mixedSize,additions:item.additions,loaded:item.loaded,fixed:!!item.fixed,useMine:!!item.useMine}
  }
  if (old && !('wrap' in old)) {
    old.wrap = Math.min(old.supplies, recipe.wrap)
    old.supplies -= old.wrap
    old.fixed = old.useMine || old.simple !== recipe.simple || old.loaded !== recipe.loaded
    localStorage.setItem(storageKey, JSON.stringify(old))
  }
} catch {}
let lastFlavor
worksheet(storageKey, { ...recipe, useMine: false, fixed: false }, (s, update, el) => {
  if(lastFlavor && lastFlavor!==s.flavor){
    lastFlavor=s.flavor
    const saved=flavors[s.flavor] || {mixedSize:0,additions:recipe.additions,loaded:recipe.loaded,fixed:false,useMine:false}
    return update({...saved,useMine:saved.useMine&&!s.favor})
  }
  lastFlavor=s.flavor
  flavors[s.flavor]={mixedSize:s.mixedSize,additions:s.additions,loaded:s.loaded,fixed:s.fixed,useMine:s.useMine}
  s.flavors=flavors
  const r = quote(s)
  const { order: b, paid, costs, own, space, shared, full } = r
  const txt = (id, v) => (el(id).textContent = v)
  for (const [id, favor, useMine] of [
    ['standard', false, false],
    ['friends', true, false],
    ['mine', false, true],
  ]) {
    el(id).setAttribute('aria-pressed', s.useMine === useMine && (useMine || s.favor === favor))
    el(id).onclick = () => {
      if (useMine && !s.fixed) {
        const seed = paid.loaves ? paid : bake({ ...s, plain: 1, favor: false })
        update({ favor, useMine, fixed: true, simple: seed.p / 100, loaded: seed.q / 100 })
      } else update({ favor, useMine })
      if (useMine) el('trials').querySelector('input').select()
    }
  }
  txt('pricePaid', money(paid.total))
  txt('priceCosts', money(costs.total))
  txt('priceOwn', s.fixed ? money(own.total) : 'Enter →')
  el('friendMode').hidden = !s.favor
  txt(
    'foodOnly',
    `Ingredients only · ${money(b.ingredients)}. I’ll cover ${money(b.overhead)} for wrap and power.`,
  )
  el('mineWeights').innerHTML =
    (s.plain && s.plainSize ? weightLine('My plain', s.plainSize, b.p) : '') +
    (s.special && s.mixedSize ? weightLine('My flavored', s.mixedSize, b.q) : '')
  el('trials').hidden = !s.useMine
  el('mixCost').hidden = !s.special
  el('mixCost').querySelector('span').textContent=s.flavor+' · '+(s.additions===recipe.additions?'example cost':'per loaf')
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
    const same = key==='plain' ? !s.special : !s.plain
    txt(loaf, s[key]>=96 ? '96 loaf limit' : after.loaves>1 && same
      ? count(after.loaves)+' · '+money(key==='plain'?after.p:after.q)+' each'
      : '+1 → '+money(after.total)+' total')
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
  txt(
    'howmany',
    `${count(b.loaves)} · ${s.useMine ? 'My prices' : s.favor ? (s.groceries ? 'Ingredients' : 'Costs only') : 'Costs + time'}`,
  )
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
  const donated = s.favor && s.groceries
  const gap = b.left - b.wages
  el('lines').innerHTML =
    row(donated ? 'Ingredients' : 'Ingredients, wrap & oven', donated ? b.ingredients : b.expenses) +
    (s.favor
      ? donated
        ? ''
        : b.left ? row('Rounding', b.left) : ''
      : s.useMine
        ? row(`Left for ${b.hands} active min`, b.left)
        : row(`${b.hands} active min at ${money(cents(s.rate))}/hr`, b.wages) + (gap ? row('Rounding', gap) : ''))
  txt(
    'pay',
    !b.loaves
      ? 'Choose plain or a flavor to start.'
      : s.favor
        ? `You give ${b.hands} min of work worth ${money(b.wages)}. That’s ${money(paid.total - b.total)} off the full price.`
        : s.useMine
          ? `${outcome(b)}. Your time at ${money(cents(s.rate))}/hr is worth ${money(b.wages)}${gap < 0 ? ' (' + money(-gap) + ' short)' : ''}.`
          : `${money(b.left)} left for you · ${outcome(b)}`,
  )
  const extra=bake({...s,plain:s.plain+1})
  const more=extra.hands-b.hands
  const shares=extra.loads===b.loads && extra.bowls===b.bowls
  const explain=b.loaves && !s.useMine && !s.favor && s.plain<96 && shares
  el('sharing').hidden=!explain
  if(explain)txt('sharing','One more plain loaf adds '+more+' minutes of work. '+(b.loaves===1?'You mix once and bake both together.':'It shares the mixing and oven time.'))
  el('compare').hidden = !s.useMine || !b.loaves || s.ready
  txt(
    'compare',
    full
      ? `If you sell ${space} more ${s.plain ? 'plain' : s.flavor.toLowerCase()} at ${money(s.plain ? b.p : b.q)} each, ${count(full.loaves)} would bring in ${money(full.total)}. After ${money(full.expenses)} in costs, ${money(full.left)} for ${full.hands} min (${outcome(full)}).`
      : 'The oven is full. An extra loaf needs another load.',
  )
  const short = b.gap < 0 && !s.ready
  el('shared').hidden = !short
  txt(
    'shared',
    shared
      ? 'At '+money(b.total)+' per order, you’ll reach '+money(cents(s.rate))+'/hr with '+shared.orders+' orders like this one. That’s '+shared.bowls+(shared.bowls===1?' mix':' mixes')+' and '+shared.loads+(shared.loads===1?' oven load.':' oven loads.') +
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
    const choice = el('recipient')
    el('buyerChoice').hidden = hold || !s.plain || !s.special
    if (el('buyerChoice').hidden) choice.value='both'
    choice.options[1].textContent = s.plain + ' plain · ' + money(s.plain * b.p)
    choice.options[2].textContent = s.special + ' ' + s.flavor.toLowerCase() + ' · ' + money(s.special * b.q)
    el('reply').value = pickupNote(s, r, absorb.checked, choice.value)
    el('shared').hidden = !hold
    txt(
      'go',
      `Review ${money(counter ? paid.total : b.total)} ${counter ? 'counter' : hold ? 'conditional offer' : 'pickup note'} ↓`,
    )
    txt('copy', el('copy').dataset.label)
  }
  el('recipient').onchange = reply
  absorb.onchange = reply
  reply()
  el('go').hidden = el('note').hidden = !b.loaves
  txt('cash', `${money(b.expenses)} in costs · edit recipe`)
  txt('time', `${b.hands} active minutes · edit time & pay`)
  txt(
    'ingredients',
    `${money(b.flour)} flour per loaf including starter, plus ${money(cents(s.supplies))} for salt, feed and other ingredients.` +
      (s.special && s.additions ? ` Mix-ins add ${money(s.special * cents(s.additions))} for this order.` : '') +
      ` Wrapping and ${b.loads} oven load${b.loads !== 1 ? 's' : ''} cost ${money(b.overhead)} together.`,
  )
  txt(
    'plan',
    s.ready
      ? 'Set a pickup time for the finished bake.'
      : 'Allow for rising and cooling. The King Arthur recipe takes 12 h 35 min from start to finish for one loaf. Only active minutes count toward pay.',
  )
  txt(
    'clock',
    `${b.bowls * s.setup} min to mix and clean, ${b.loaves * s.shape} to shape and bag` +
      (s.special && s.fold ? `, ${s.special * s.fold} for mix-ins` : '') +
      ` and ${b.loads * s.load} at the oven. At ${money(cents(s.rate))}/hr, your active time is worth ${money(b.wages)}.`,
  )
})
