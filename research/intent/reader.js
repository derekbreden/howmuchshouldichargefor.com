const el = (id) => document.getElementById(id)
const labels = { A: 'Ordinary searchers', B: 'Different events', C: 'Revised after misses' }
const safe = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const counts = (n, singular, plural = singular + 's') => n + ' ' + (n === 1 ? singular : plural)
let stage = 2,
  position = 0
const methods = () => (stage === 1 ? ['A', 'B'] : ['A', 'B', 'C'])
const picked = (c) =>
  el('rule').value === 'shared'
    ? c.votes[0].filter((x) => c.votes[1].includes(x))
    : [...new Set(c.votes.flat())]
const covers = (c, m) => picked(c).some((x) => x.startsWith(m))
const extra = (c) => covers(c, 'C') && !covers(c, 'A') && !covers(c, 'B')
const tests = {
  all: () => true,
  hit: (c) => picked(c).length > 0,
  miss: (c) => !picked(c).length,
  split: (c) => c.votes[0].join(' ') !== c.votes[1].join(' '),
  extra,
}
const round = () => evidence.cases.filter((c) => c.stage === stage)
const byJob = () => round().filter((c) => !el('job').value || el('job').value === c.job)
const filtered = () => byJob().filter(tests[el('filter').value])
function chart() {
  const rows = round(),
    hit = rows.filter(tests.hit).length
  document
    .querySelectorAll('[data-stage]')
    .forEach((b) => b.setAttribute('aria-pressed', +b.dataset.stage === stage))
  el('union').innerHTML = hit + ' <span>of ' + rows.length + '</span>'
  el('dots').innerHTML = '<i></i>'.repeat(hit) + '<i class="empty"></i>'.repeat(rows.length - hit)
  el('unmatched').textContent =
    rows.length - hit + ' without a match across ' + (stage === 2 ? 'all three' : 'both') + ' prompts'
  const numbers = methods().map((k) => rows.filter((c) => covers(c, k)).length)
  el('scale').textContent = 'Full bar = all ' + hit + ' matched posts. Some match more than one prompt.'
  el('bars').innerHTML = methods()
    .map(
      (k, i) =>
        `<div class="bar"><span>${k} · ${labels[k]}</span><strong>${numbers[i]}</strong><div><i style="width:${(100 * numbers[i]) / hit}%"></i></div></div>`,
    )
    .join('')
  const n = stage === 2 ? rows.filter(extra).length : hit - numbers[0]
  el('marginal').innerHTML =
    stage === 2
      ? `The first two prompts found <b>${hit - n}</b> distinct cases. The revision added <b>${n}</b>. Its other ${numbers[2] - n} matches overlapped.`
      : `Imagining different events added <b>${n}</b> cases that the first prompt missed. We used the misses to write a third prompt.`
  el('filter').querySelector('[value="extra"]').disabled = stage === 1
  if (stage === 1 && el('filter').value === 'extra') el('filter').value = 'all'
  show()
}
function show() {
  const rows = filtered()
  position = rows.length ? (position + rows.length) % rows.length : 0
  const c = rows[position],
    job = c?.job || el('job').value
  const scope = byJob()
  const strict = el('rule').value === 'shared'
  const mode = stage === 1 ? 'First test' : 'Held back'
  for (const k of ['next', 'previous']) el(k).disabled = rows.length < 2
  let text = `<div class="toolbar"><strong class="kicker">${mode} · ${strict ? 'Strict rule' : 'Either judge'}</strong><span>${c ? position + 1 + ' of ' + rows.length : '0 posts'}</span></div>`
  if (c) {
    const vote = (x) => (x.length ? x.join(', ') : 'None')
    const hits = picked(c)
    text += `<h3>How much should I charge for ${job}?</h3>
      <blockquote>${safe(c.summary)}</blockquote>
      <div class="toolbar"><a target="_blank" rel="noopener" href="https://www.reddit.com/comments/${c.id}">Source post ↗</a><span>Judge 1 · ${vote(c.votes[0])} &nbsp; / &nbsp; Judge 2 · ${vote(c.votes[1])}</span></div>
      <div class="matches">${hits.length ? hits.map((k) => `<p><b>${k}</b> ${safe(evidence.ideas[job][k])}</p>`).join('') : '<b>No match under this rule.</b>'}</div>`
  } else {
    text += `<h3>${job ? 'How much should I charge for ' + job + '?' : 'No results'}</h3><p>${scope.length ? 'No posts in this selection. Change the filter to see the other readings.' : 'No account available to test these predictions. Every idea here is a hypothesis.'}</p>`
  }
  el('case').innerHTML = text
  const same = round().filter((x) => x.job === job)
  el('lists').innerHTML = job
    ? methods()
        .map((k) => {
          const items = Object.entries(evidence.ideas[job]).filter(([key]) => key.startsWith(k))
          return `<details ${!same.length ? 'open' : ''}><summary>${k} · ${labels[k]} <small>${same.length ? same.filter((x) => covers(x, k)).length + ' of ' + same.length + ' posts' : 'Untested'}</small></summary>${items
            .map(([key, idea]) => {
              const matched = same.filter((x) => picked(x).includes(key))
              return `<div class="idea"><b>${key}</b><span>${safe(idea)}</span>${same.length ? (matched.length ? `<button data-found="${matched[0].id}" title="See a matching account">${counts(matched.length, 'post')} ↑</button>` : '<small>0 posts</small>') : ''}</div>`
            })
            .join('')}</details>`
        })
        .join('')
    : ''
}
function reveal(id) {
  const match = evidence.cases.find((c) => c.id === id)
  stage = match.stage
  el('job').value = match.job
  el('filter').value = 'all'
  position = filtered().indexOf(match)
  chart()
  el('case').scrollIntoView({ block: 'nearest' })
}
for (const j of Object.keys(evidence.ideas).sort()) el('job').add(new Option(j, j))
el('previous').onclick = () => {
  position--
  show()
}
el('next').onclick = () => {
  position++
  show()
}
el('rule').onchange = () => {
  position = 0
  chart()
}
el('job').onchange = () => {
  el('filter').value = 'all'
  position = 0
  show()
}
el('filter').onchange = () => {
  position = 0
  show()
}
document.querySelectorAll('[data-stage]').forEach(
  (b) =>
    (b.onclick = () => {
      stage = +b.dataset.stage
      position = 0
      chart()
    }),
)
document.querySelectorAll('[data-id]').forEach((b) => (b.onclick = () => reveal(b.dataset.id)))
el('lists').onclick = (e) => {
  if (e.target.dataset.found) reveal(e.target.dataset.found)
}
el('bake').onclick = () => {
  stage = 2
  el('job').value = 'brownies'
  el('filter').value = 'all'
  position = 0
  chart()
  document.querySelector('.desk').scrollIntoView()
}
const choices = [
  [
    'Brownies',
    'Could I clear $30 if four don’t sell?',
    'One model hypothesis and a competing goal tool. No brownie accounts.',
    'The club comes up short.',
    'Fundraisers, profit, a fixed offer.',
    'Keep one optional goal beside the price. Watch for accidental repricing.',
  ],
  [
    'Sourdough',
    'What will cover just the flour and extras?',
    'Two accounts about friends, one in each test. Both missed.',
    'A favor turns into an unwanted business.',
    'Gifts, cost sharing, repeated requests.',
    'Offer ingredient recovery where pay is set. Check how a second loaf changes it.',
  ],
  [
    'Cookies',
    'Will a buyer take the spare six?',
    'A simulated baker with an 18-cookie batch.',
    'An imaginary second sale subsidizes the first order.',
    'Split orders and other batches.',
    'Keep unconfirmed sales separate. Ask what happens if nobody picks them up.',
  ],
  [
    'Mowing',
    'How much lawn is actually grass?',
    'An area estimate is a hypothesis to test on a real lot.',
    'A quote includes the house or misses a second patch.',
    'First cuts, regular visits, leaf cleanup.',
    'Test an optional subtraction against a walk around the yard before asking for measurements.',
  ],
  [
    'Snow',
    'Can someone get from the door to the car?',
    'The first visual review confused a path with a sidewalk.',
    'A person thinks a blocked route will be clear.',
    'Shovel jobs and other partial visits.',
    'Ask for a route from the picture alone. Leave the first reader free to miss the controls.',
  ],
  [
    'Leaves',
    'If the bags run out, what happens?',
    'An initial simulated buyer read a partial job as the full yard.',
    'Two people agree to different work.',
    'Bagging, hauling and restricted areas.',
    'Read the reply to a fresh buyer. Show the limit when bagging is chosen.',
  ],
]
el('choices').innerHTML = choices
  .map(
    ([work, ask, source, loss, reach, burden]) =>
      `<details><summary><span>${work}</span>${ask}</summary><dl>${[
        ['Evidence', source],
        ['Consequence', loss],
        ['Reach', reach],
        ['Burden & test', burden],
      ]
        .map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`)
        .join('')}</dl></details>`,
  )
  .join('')
position = round().findIndex((c) => c.id === '1v8i3j5')
chart()
