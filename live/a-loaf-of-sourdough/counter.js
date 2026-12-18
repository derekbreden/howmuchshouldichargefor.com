const byId = (id) => document.getElementById(id)
byId('roundArt').innerHTML = crust(false)
byId('flavorArt').innerHTML = crust(true)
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
  ['capacity', 'Loaves per oven load', 48, 1],
  ['additions', 'Mix-ins / loaf ($)', 100, 0, 0.01],
])
fields('work', [
  ['rate', 'My hourly goal ($)', 500, 0, 0.01],
  ['bowl', 'Loaves per mix', 48, 1],
  ['setup', 'Mix & clean (min/mix)', 180],
  ['shape', 'Shape & bag (min/loaf)', 120],
  ['load', 'Handle oven (min/load)', 90],
  ['fold', 'Mix-in time (min/loaf)', 90],
])
const money = (c) => (c < 0 ? '−' : '') + '$' + (Math.abs(c) / 100).toFixed(c % 100 ? 2 : 0)
const count = (n) => (n === 1 ? '1 loaf' : `${n} loaves`)
worksheet('sourdough-v1', recipe, (s, update, el) => {
  if (!s.plain && !s.special) {
    return update({ [document.activeElement?.dataset.field === 'special' ? 'special' : 'plain']: 1 })
  }
  const b = bake(s)
  for (const [id, favor] of [
    ['standard', false],
    ['friends', true],
  ]) {
    el(id).setAttribute('aria-pressed', s.favor === favor)
    el(id).onclick = () => update({ favor, test: false })
  }
  for (const [type, key, loaf] of [
    ['Plain', 'plain', 'plainLoaf'],
    ['Flavor', 'special', 'flavorLoaf'],
  ]) {
    const inc = () => update({ [key]: s[key] + 1 })
    el('add' + type).onclick = el(loaf).onclick = inc
    el('add' + type).disabled = el(loaf).disabled = s[key] >= 96
    el('less' + type).onclick = () => update({ [key]: s[key] - 1 })
    el('less' + type).disabled = !s[key] || b.loaves === 1
  }
  const txt = (id, v) => (el(id).textContent = v)
  txt('plainPrice', money(b.p))
  txt('flavorPrice', money(b.q))
  const more = s.plain < 96 ? 'plain' : 'special'
  const both = bake({ ...s, accepted: false, [more]: s[more] + 1 })
  const seats = s.capacity - ((b.loaves - 1) % s.capacity)
  el('rack').innerHTML = Array.from(
    { length: Math.min(6, s.capacity) },
    (_, i) => `<i class="${i < s.capacity - seats + 1 ? 'full' : ''}"></i>`,
  ).join('')
  txt(
    'next',
    seats === 1 ? 'The next loaf starts another oven load.' : `Room for ${seats - 1} more in this load.`,
  )
  const pp = more === 'plain' ? both.p : both.q
  txt(
    'pair',
    `Add one ${more === 'plain' ? 'plain' : 'with mix-ins'} → ${money(both.total)} total (${money(pp)} each${s.special && more === 'plain' ? ' plain' : ''})`,
  )
  el('pair').hidden = s[more] === 96
  el('pair').onclick = () => update({ [more]: s[more] + 1 })
  txt(
    'howmany',
    `${s.accepted ? 'My prices' : s.favor ? 'Cover costs' : 'Pickup price'} · ${count(b.loaves)}`,
  )
  txt('total', money(b.total))
  const row = (name, cost) => `<div><span>${name}</span><b>${money(cost)}</b></div>`
  el('lines').innerHTML =
    row('Dough, wrap & oven', b.base) +
    (s.special ? row('Mix-ins', b.expenses - b.base) : '') +
    row(`Left for ${b.hands} min of work`, b.left)
  const result =
    b.left < 0
      ? `${money(-b.left)} short on supplies alone.`
      : b.hourly === null
        ? 'No active minutes entered.'
        : `${money(b.hourly)}/hr before tax.`
  txt(
    'pay',
    `${result} ${s.favor && !s.accepted ? `You’re giving your time.` : `At ${money(Math.round(s.rate * 100))}/hr, your time is worth ${money(b.wages)}.`}`,
  )
  el('trials').hidden = !s.test
  const threshold = s.favor ? 'expenses' : 'your goal after costs'
  const trial = bake({ ...s, accepted: true })
  const suggested = bake({ ...s, accepted: false })
  txt(
    'compare',
    `${money(trial.total)} for this order${trial.hourly === null ? '' : ` pays ${money(trial.hourly)}/hr`}. ${trial.gap === 0 ? 'You cover' : money(Math.abs(trial.gap)) + (trial.gap < 0 ? ' below' : ' over')} ${threshold}. Suggested ${money(b.plain)} plain, ${money(b.loaded)} with mix-ins.`,
  )
  txt(
    'apply',
    s.accepted ? `Use suggested ${money(suggested.total)}` : `Use ${money(trial.total)} in my reply`,
  )
  el('apply').onclick = () => update({ accepted: !s.accepted })
  txt('go', `Review ${money(b.total)} pickup note ↓`)
  const shared = sharedBake(s)
  el('shared').hidden = !shared
  if (shared)
    txt(
      'shared',
      `This price works with ${shared.orders} confirmed orders like this in one bake. That’s ${count(shared.loaves)}, ${shared.hands} active minutes and ${money(shared.left)} left after costs. Your note quotes one order.`,
    )
  txt('cash', `${money(b.expenses)} in costs · edit recipe`)
  txt('time', `${b.hands} active minutes · edit time & pay`)
  txt(
    'ingredients',
    `${money(b.flour)} flour per loaf including starter, plus ${money(Math.round(s.supplies * 100))} for basics and wrap. The oven costs ${money(b.loads * Math.round(s.oven * 100))} for ${b.loads} load${b.loads !== 1 ? 's' : ''}. Round the bake and each mix-in charge up to ${s.favor ? 'quarters' : 'whole dollars'}, then split the bake evenly, rounding up to cents.`,
  )
  txt(
    'clock',
    `${b.bowls * s.setup} min to mix and clean, ${b.loaves * s.shape} to shape and bag, ${b.loads * s.load} at the oven and ${s.special * s.fold} for mix-ins. Only active minutes count.`,
  )
  const items = [s.plain && `${s.plain} plain`, s.special && `${s.special} ${s.flavor.toLowerCase()}`]
    .filter(Boolean)
    .join(' and ')
  const order =
    b.loaves === 1
      ? `a sourdough loaf (${s.plain ? 'plain' : s.flavor.toLowerCase()})`
      : `${count(b.loaves)} of sourdough (${items})`
  const condition =
    s.accepted && shared
      ? ` if I can fill ${shared.orders} similar orders for the same bake. I’ll let you know when the bake is full`
      : ''
  el('reply').value =
    `I can bake ${order} for ${money(b.total)} total${condition}.${s.favor && !s.accepted ? ' Just covering costs is plenty!' : ''}${s.pickup.trim() ? ` Does pickup ${s.pickup.trim()} work for you?` : ' What time works for pickup?'}`
})
