const scene = document.getElementById('scene')
scene.innerHTML = neighborhood()
worksheet('driveway-snow-v2', snow, (s, update, el) => {
  const v = visit(s)
  const txt = (k, t) => (el(k).textContent = t)
  const money = dollars
  const trips = v.back ? 2 : 1
  if (!s.driveway && !s.walk && !s.sidewalk) {
    const toggled = document.activeElement?.dataset.field
    return update({ [toggled === 'walk' ? 'sidewalk' : 'walk']: true })
  }
  const { art, height } = surfaces(s)
  scene.setAttribute('viewBox', '0 0 600 ' + height)
  el('surface').innerHTML = art
  el('map').setAttribute('viewBox', '0 0 600 ' + height)
  el('map').innerHTML = scene.innerHTML.replaceAll('id="', 'id="copy-').replaceAll('url(#', 'url(#copy-')
  const select = (driveway, lane, position = 0) =>
    update({ driveway, lane, position, ...(!driveway && !s.walk && !s.sidewalk ? { walk: true } : {}) })
  el('one').disabled = s.wide < 2
  el('one').onclick = () => select(true, true, laneNumber(s))
  el('all').onclick = () => select(true, false)
  el('none').onclick = () => select(false, false)
  for (const key of ['all', 'one', 'none'])
    el(key).setAttribute('aria-pressed', key === (!s.driveway ? 'none' : laneOnly(s) ? 'one' : 'all'))
  el('parking').hidden = el('additions').hidden = el('pile').hidden = !s.driveway
  el('paths').hidden = s.driveway
  for (const [i, button] of Array.from(el('paths').children).entries()) {
    const walk = i !== 1,
      sidewalk = i !== 0
    button.setAttribute('aria-pressed', s.walk === walk && s.sidewalk === sidewalk)
    button.onclick = () => update({ walk, sidewalk })
  }
  el('which').hidden = !laneOnly(s)
  const pos = laneNumber(s)
  const names = ['By the door', 'Middle', 'Far side']
  for (const [i, button] of Array.from(el('which').children).entries()) {
    button.hidden = i >= s.wide
    button.textContent = i === s.wide - 1 ? 'Far side' : names[i]
    button.setAttribute('aria-pressed', pos === i)
    button.onclick = () => select(true, true, i)
  }
  txt('bankLabel', laneOnly(s) ? 'Cut through pile for this lane' : 'Clear pile at end of driveway')
  txt('walkLabel', laneOnly(s) ? 'Front door to that lane' : 'Front door to driveway')
  const toggle = (key, column) => {
    if (key === 'driveway') {
      if (!s.driveway || (laneOnly(s) && column === pos)) select(true, false)
      else if (s.wide > 1) select(true, true, column)
      else if (s.walk || s.sidewalk) select(false, false)
      return
    }
    if (!s.driveway && (key === 'bank' || (s[key] && !s[key === 'walk' ? 'sidewalk' : 'walk']))) return
    if (key) update({ [key]: !s[key] })
  }
  scene.onclick = (e) =>
    toggle(e.target.closest('[data-area]')?.dataset.area, Number(e.target.dataset.position || 0))
  for (const [key, id] of [
    ['walk', 'pathTime'],
    ['sidewalk', 'streetTime'],
    ['bank', 'pileTime'],
  ]) {
    const change = visit({ ...s, [key]: !s[key], accepted: false }).target - v.target
    txt(
      id,
      s.done || s.accepted
        ? ''
        : s[key]
          ? clock(v.first.work[key] + (v.back?.work[key] || 0))
          : change
            ? '+' + money(change)
            : '+$0',
    )
  }
  txt('phonePrice', money(v.now))
  txt('phoneTime', v.back ? '+' + money(v.later) + ' if needed' : clock(v.time) + ' · 1 visit')
  el('notice').hidden = s.done || v.first.time < 240
  txt(
    'notice',
    'That’s a big job for one person. Time one car space and check when they need it finished before you agree.',
  )
  el('destination').hidden = s.done
  txt('across', s.wide)
  txt('deep', s.long)
  txt('level', s.depth + '″')
  txt(
    'per',
    `${s.accepted ? 'Your price' : s.done ? 'For the work done' : 'Suggested'} · ${v.back ? 'first visit' : 'one visit'}`,
  )
  txt('price', money(v.now))
  el('conditional').hidden = !v.back
  if (v.back) txt('conditional', '+' + money(v.later) + ' only if you return · ' + money(v.ask) + ' for both')
  txt(
    'duration',
    `${clock(v.time)} ${s.done ? 'actual time' : v.back ? 'for both with travel' : 'including travel'} · ${money(v.hourly)}/hr after expenses`,
  )
  el('tasks').innerHTML = s.done
    ? `<div>${scope(s)}<b>${clock(s.actual)}</b></div>`
    : Object.entries({
        drive:
          (laneOnly(s) ? 'One lane' : 'Driveway') + ' · ' + v.cars + (v.cars === 1 ? ' space' : ' spaces'),
        walk: laneOnly(s) ? 'Door to that lane' : 'Door to driveway',
        sidewalk: 'Street sidewalk',
        bank: 'Pile at the end',
        travel: 'There and back',
      })
        .filter(([k]) => v.first.work[k])
        .map(
          ([k, label]) =>
            `<div>${label}<b>${clock(v.first.work[k])}${v.back?.work[k] ? ' + ' + clock(v.back.work[k]) : ''}</b></div>`,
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
      `Only ${money(v.now)} if it stops. Add ${money(v.later)} to clear the same areas again with ${s.returnDepth}″ of new snow. Each includes travel. Any new plow pile is extra.`,
    )
  el('bid').hidden = !s.check
  const lower = counteroffer(s)
  el('reduce').hidden = !lower
  if (lower) {
    txt(
      'reduce',
      `Use ${lower.changes.repeat ? 'two visits' : 'one visit'} · ${scope({ ...s, ...lower.changes })} for ${money(lower.price)}`,
    )
    el('reduce').onclick = () => update({ ...lower.changes, check: false })
  }
  const delta = v.offer - v.target
  txt(
    'offer',
    `At ${money(v.offer)} you earn ${money(v.offerPay)}/hr after costs. Suggested ${money(v.target)}. ${delta === 0 ? 'That matches.' : `${money(Math.abs(delta))} ${delta < 0 ? 'under' : 'over'}.`}${!s.done && delta < 0 && !lower ? ' A smaller job within these choices won’t fit.' : ''}`,
  )
  txt(
    'accept',
    s.accepted
      ? `Return to ${money(v.target)}`
      : `Use ${money(v.offer)} for ${v.back ? 'both visits' : 'this visit'}`,
  )
  el('accept').onclick = () => update({ accepted: !s.accepted })
  el('accept').hidden = !delta && !s.accepted
  txt(
    'toReply',
    `Review ${v.back ? 'both prices' : money(v.ask)} ${v.back ? '' : s.done ? 'request' : 'quote'} ↓`,
  )
  txt('heading', s.done ? 'Ask for payment' : 'To the neighbor')
  el('reply').value = plan(s, v)
})
