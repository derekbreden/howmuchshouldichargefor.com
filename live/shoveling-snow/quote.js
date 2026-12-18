document.getElementById('scene').innerHTML = neighborhood()
const dollars = (c) => (c < 0 ? '−' : '') + '$' + (Math.abs(c) / 100).toFixed(c % 100 ? 2 : 0)
const extras = { walk: 'front path', sidewalk: 'sidewalk', bank: 'plow ridge' }
const scope = (s) =>
  [
    'driveway',
    ...Object.keys(extras)
      .filter((k) => s[k])
      .map((k) => extras[k]),
  ].join(' + ')
worksheet('driveway-snow-v1', snow, (s, update, el) => {
  const v = visit(s)
  const txt = (k, t) => (el(k).textContent = t)
  const money = dollars
  const trips = v.back ? 2 : 1
  el('surface').innerHTML = surfaces(s)
  txt('cars', `${v.cars} car space${v.cars === 1 ? '' : 's'}`)
  txt('across', s.wide)
  txt('deep', s.long)
  txt('level', s.depth + '″')
  txt(
    'per',
    `${s.accepted ? 'Your price' : s.done ? 'For the work done' : 'Suggested'} · ${v.back ? 'two visits' : 'one visit'}`,
  )
  txt('price', money(v.ask))
  txt(
    'duration',
    `${v.time} min ${s.done ? 'actual time' : 'including travel'} · ${money(v.hourly)}/hr after expenses`,
  )
  el('tasks').innerHTML = s.done
    ? `<div>${scope(s)}<b>${s.actual} min</b></div>`
    : Object.entries({ drive: 'Driveway', ...extras, travel: 'Round trip' })
        .filter(([k]) => v.first.work[k])
        .map(
          ([k, label]) =>
            `<div>${label}<b>${v.first.work[k]}${v.back ? ' + ' + v.back.work[k] : ''} min</b></div>`,
        )
        .join('')
  const expenses = trips * v.first.cost
  txt('rate', `${money(v.left)} left before tax after ${money(expenses)} in expenses.`)
  txt(
    'formula',
    `${money(v.first.wage)} for ${v.first.time} min + ${money(v.first.cost)} expenses${v.back ? ' on the first visit' : ''}. Round up to $5, then apply your minimum to each visit.`,
  )
  el('again').hidden = el('timing').hidden = s.done
  el('record').hidden = !s.done
  el('second').hidden = !v.back
  if (v.back)
    txt(
      'return',
      `Suggested split · ${money(v.first.price)} now + ${money(v.back.price)} to clear the same areas again with ${s.returnDepth}″ of new snow. Each includes travel.`,
    )
  el('bid').hidden = !s.check
  const lower = counteroffer(s)
  el('reduce').hidden = !lower
  if (lower) {
    txt(
      'reduce',
      `Use ${lower.changes.repeat ? 'two visits' : 'one visit'} · ${scope(lower.changes)} for ${money(lower.price)}`,
    )
    el('reduce').onclick = () => update({ ...lower.changes, check: false })
  }
  const delta = v.offer - v.target
  txt(
    'offer',
    `At ${money(v.offer)} you earn ${money(v.offerPay)}/hr after costs. Suggested ${money(v.target)}. ${delta === 0 ? 'That matches.' : `${money(Math.abs(delta))} ${delta < 0 ? 'under' : 'over'}.`}${!s.done && delta < 0 && !lower ? ' Even one driveway pass is above that offer.' : ''}`,
  )
  txt(
    'accept',
    s.accepted
      ? `Return to ${money(v.target)}`
      : `Use ${money(v.offer)} for ${v.back ? 'both visits' : 'this visit'}`,
  )
  el('accept').onclick = () => update({ accepted: !s.accepted })
  el('accept').hidden = !delta && !s.accepted
  txt('toReply', `Review ${money(v.ask)} ${s.done ? 'request' : 'quote'} ↓`)
  txt('heading', s.done ? 'Ask for payment' : 'To the neighbor')
  const areas = new Intl.ListFormat('en-US').format([
    `driveway (${s.wide} ${s.wide === 1 ? 'car' : 'cars'} across, ${s.long} deep)`,
    ...Object.keys(extras)
      .filter((k) => s[k])
      .map((k) => extras[k]),
  ])
  const depth = `${s.depth}″ of ${s.kind.toLowerCase()} snow`
  const when = s.when.trim() ? ` ${s.when.trim()}` : ''
  const extra = v.back
    ? ` I’ll also return once for up to ${s.returnDepth}″ of new snow${s.accepted ? '' : ` (${money(v.first.price)} first visit + ${money(v.back.price)} return)`}.`
    : ''
  el('reply').value = s.done
    ? `I cleared the ${areas} in ${depth}. Would ${money(v.ask)} work for that visit?`
    : `I can shovel the ${areas}${when} for ${money(v.ask)} total. That covers up to ${depth}.${extra} No salt or ice removal. I’ll check with you before charging for deeper snow or another trip. Does that work?`
})
