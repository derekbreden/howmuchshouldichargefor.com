(() => {
  'use strict'
  const el = id => document.getElementById(id)
  const text = (id, value) => { el(id).textContent = value }
  const dur = minutes => minutes ? PrintLab.duration(minutes) : '0 min'
  const count = (n, noun) => n + ' ' + noun + (n === 1 ? '' : 's')
  const stamp = time => new Date(time).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', ...(new Date(time).getFullYear()<1 ? {era:'short'} : {}),
    hour: 'numeric', minute: '2-digit', timeZoneName: 'short'
  })
  const scrub = el('scrub')
  let s, r, change, frame, suggested, comment

  function pots() {
    // The silhouette is a layer preview, independent of the user’s geometry.
    const n = s.pieces > 5 ? 1 : s.pieces
    text('multiple',s.pieces > 5 ? '×' + s.pieces : '')
    const scale = Math.min(1, 1.73 / n)
    const outline = 'M-54 -96 L-39 -5 Q-38 0 -33 0 H33 Q38 0 39 -5 L54 -96 Z'
    const part = '<path d="' + outline + '" fill="url(#clay)"/>' +
      '<path d="' + outline + '" fill="url(#layers)"/>' +
      '<path d="M-52 -82H52" stroke="#632f29" stroke-width="4" opacity=".32"/>' +
      '<rect x="-58" width="116" y="-99" height="16" rx="4" fill="url(#clay)"/>' +
      '<path d="M-54 -96H54" stroke="#fecc92" stroke-width="2"/>'
    el('pots').innerHTML = Array.from({length:n}, (_, i) =>
      '<g transform="translate(' + (140+(i-(n-1)/2)*123*scale) + ' 180) scale(' + scale + ')">' + part + '</g>'
    ).join('')
    el('pots').dataset.scale = scale
    el('pots').dataset.span = (123*n-18)*scale/2
  }

  function preview(t) {
    const { fraction, done, gap } = PrintSchedule.progress(s,r,t)
    const y = 180 - fraction*100*Number(el('pots').dataset.scale)
    const travel = Number(el('pots').dataset.span)
    const x = done === r.runs || gap ? 226 : 140 + travel * Math.sin(t / r.minutes * Math.PI * 12)
    el('gantry').setAttribute('transform', 'translate(0 ' + y + ')')
    el('head').setAttribute('transform', 'translate(' + x + ')')
    el('wire').setAttribute('d', 'M240 17 Q' + x + ' -6 ' + x + ' ' + (y-39))
    el('reveal').setAttribute('y',y)
    el('rule').style.left = (t / r.elapsed * 100) + '%'
    scrub.value = Math.round(t)
    const status = dur(Math.floor(t)) + ' · ' + done + '/' + r.runs + ' plates done' + (gap ? ' · Changeover' : '')
    text('at',status)
    scrub.setAttribute('aria-valuetext', status)
  }
  function stop() {
    cancelAnimationFrame(frame)
    frame = null
    text('play','▶ Preview')
  }
  el('play').onclick = () => {
    if (frame) return stop()
    const from = +scrub.value === r.elapsed ? 0 : +scrub.value
    const begin = performance.now()
    text('play','Ⅱ Pause')
    const run = t => {
      const next = Math.min(r.elapsed, from + r.elapsed * Math.max(0,t - begin)/9000)
      preview(next)
      if (next === r.elapsed) stop()
      else frame = requestAnimationFrame(run)
    }
    frame = requestAnimationFrame(run)
  }
  scrub.oninput = () => { stop(); preview(+scrub.value) }

  function tracks() {
    const rows = PrintSchedule.lanes(s,r)
    const pct = n => n / r.elapsed * 100 + '%'
    const cycle = r.minutes + s.turnaround
    el('lanes').replaceChildren(...rows.map(row => {
      const track = document.createElement('div')
      const label = 'P' + row.first + (row.end === row.first ? '' : '–' + row.end)
      track.className = 'lane'
      track.dataset.label = label
      track.setAttribute('role','img')
      track.setAttribute('aria-label', label + ' · ' + count(row.jobs,'plate') + ' each, including ' + (row.jobs-row.needed) + ' extra')
      function block(first, n, kind) {
        if (!n) return
        const bars = document.createElement('span')
        bars.className = kind
        const len = cycle*n - s.turnaround
        bars.style.left = pct(first*cycle)
        bars.style.width = pct(len)
        if (n < 80) {
          bars.style.backgroundSize = cycle/len*100 + '% 100%'
          bars.style.setProperty('--length',r.minutes/cycle*100 + '%')
        } else bars.style.background = 'var(--color)'
        track.appendChild(bars)
      }
      block(0,row.needed,'required')
      block(row.needed,row.jobs-row.needed,'extra')
      return track
    }))
    text('scaleEnd',dur(r.elapsed))
    scrub.max = r.elapsed
    preview(r.elapsed)
  }

  function dates() {
    const {begin,finish,slack,latest,required} = PrintSchedule.clock(s,r)
    const valid = Number.isFinite(finish)
    const badDeadline = s.deadline && !Number.isFinite(slack)
    const start = valid ? stamp(begin) : 'Choose a valid local start'
    const end = valid ? stamp(finish) : ''
    text('end',valid ? 'Finish · ' + end : start)
    text('origin',s.start ? (valid ? 'Starts ' + start : start) : 'Starting now · ' + start)
    let decision = ''
    if (!valid || badDeadline) decision = 'That time doesn’t exist on the local clock. Pick another time.'
    else if (s.deadline) {
      decision = (slack === 0 ? 'Exactly on time' : dur(Math.abs(slack)) + (slack < 0 ? ' late' : ' to spare')) + '. Latest start · ' + stamp(latest)
      if (!required) decision += '. Even one plate misses this deadline from your start.'
      else if (required > 50) decision += '. You’d need ' + required + ' printers at this start time.'
    }
    text('margin',decision)
    el('margin').classList.toggle('late', slack < 0 || !valid || !!badDeadline)
    suggested = slack < 0 && required && required <= 50 ? required : null
    el('rescue').hidden = !suggested
    if (suggested) text('rescue','Try ' + suggested + ' printers to finish on time')
    const job = (s.name || 'Print') + ' · ' + count(s.qty,'piece') + ' requested. '
    const estimate = count(r.runs,'full plate') + ' of ' + count(s.pieces,'piece') +
      ' at ' + dur(r.minutes) + ' per plate' +
      (s.extra ? ' (includes ' + s.extra + ' extra)' : '') + ' on ' + count(Math.min(r.runs,s.machines),'printer') + '. ' +
      (r.runs > s.machines ? dur(s.turnaround) + ' between plates. ' : '')
    text('message',valid ? job + estimate + 'Estimated elapsed time ' + dur(r.elapsed) +
      ' from ' + start + ' to ' + end + ', before finishing or delivery.' : start)
    el('copy').disabled = !valid
  }

  function render(state,result,update) {
    s = state
    r = result
    change = update
    stop()
    text('job',r.example ? 'Example · Planter' : s.name || 'Print plan')
    text('carry',s.grams === PrintLab.defaults.grams ?
      '127 g is the example weight. Check it against your slicer before pricing.' :
      'Pricing uses ' + Number(r.totalGrams.toFixed(2)).toLocaleString('en-US') + ' g over ' + count(r.runs,'plate') + '.')
    el('minus').disabled = s.machines === 1
    el('plus').disabled = s.machines === 50
    text('preset',s.qty === 12 ? 'Try 1' : 'Try 12')
    text('elapsed',dur(r.elapsed))
    text('batchSize',count(r.runs,'plate') + ' · ' + count(Math.min(r.runs,s.machines),'printer'))
    text('machineTime',dur(r.totalMinutes) + ' total on printers')
    text('math',count(r.plates,'full plate') + ' × ' + count(s.pieces,'piece') + ' = ' + r.plates*s.pieces +
      (r.surplus ? ' (' + r.surplus + ' spare)' : '') + '. ' + (s.extra ? 'Plus ' + count(s.extra,'extra plate') + ' in blue.' : ''))
    const changes = Math.ceil(r.runs / s.machines) - 1
    text('details', (s.machines > r.runs ? count(s.machines-r.runs,'printer') + ' idle. ' : '') +
      (changes ? count(changes+1,'round') + ' of ' + dur(r.minutes) + ' with ' + dur(s.turnaround) + ' between rounds. ' : '') +
      (changes ? 'Plan for continuous runs, including overnight swaps.' : r.runs === 1 ? 'One plate runs on one printer.' : 'Start all plates together.') +
      (s.extra ? ' Extra plates can run alongside the others.' : ''))
    el('saving').hidden = r.runs < 2
    if (r.runs > 1) {
      const next = changes ? Math.ceil(r.runs / changes) : 0
      const advantage = next > 0 && next <= 50
      el('saving').disabled = !advantage
      text('saving', advantage ?
        'Save ' + dur(r.elapsed - PrintLab.calc({...s,machines:next}).elapsed) + ' with ' + next + ' printers →' :
        next ? 'Next time saving takes ' + next + ' printers' : 'Every plate can start at once')
      el('saving').onclick = advantage ? () => change({machines:next}) : null
    }
    pots()
    tracks()
    dates()
    for (const fn of adaptSubs) { try { fn() } catch {} }
  }

  const adaptSubs = []
  window.PricingAdaptHost = {
    getSnapshot() {
      if (!s || !r) return { visible: true, summary: '3D print time schedule', vars: {}, raw: {}, patchable_fields: [] }
      const vars = {
        qty: s.qty, pieces: s.pieces, machines: s.machines, extra: s.extra,
        turnaround: s.turnaround, plateMins: r.minutes, elapsedMins: r.elapsed,
        totalPrinterMins: r.totalMinutes, runs: r.runs, grams: s.grams
      }
      return {
        visible: true,
        summary: `${s.qty} pcs · ${dur(r.elapsed)} elapsed across ${Math.min(r.runs, s.machines)} printer(s)`,
        vars,
        raw: vars,
        patchable_fields: [
          { key: 'qty', type: 'number', desc: 'Copies needed' },
          { key: 'pieces', type: 'number', desc: 'Copies per plate' },
          { key: 'machines', type: 'number', desc: 'Identical parallel printers' },
          { key: 'turnaround', type: 'number', desc: 'Minutes between plates' },
          { key: 'extra', type: 'number', desc: 'Extra full plates' }
        ]
      }
    },
    applyPatch(patches) {
      if (!change || !patches || typeof patches !== 'object') return false
      const next = {}
      for (const k of ['qty', 'pieces', 'machines', 'turnaround', 'extra']) {
        if (patches[k] !== undefined) next[k] = patches[k]
      }
      if (!Object.keys(next).length) return false
      change(next)
      return true
    },
    subscribe(fn) { if (typeof fn === 'function') adaptSubs.push(fn) }
  }

  el('minus').onclick = () => change({machines:s.machines - 1})
  el('plus').onclick = () => change({machines:s.machines + 1})
  el('preset').onclick = () => change({qty:s.qty === 12 ? 1 : 12})
  el('rescue').onclick = () => { if(suggested) change({machines:suggested}) }
  el('now').onclick = () => change({start:''})
  el('clear').onclick = () => change({deadline:''})
  el('copy').onclick = () => PrintLab.copy(el('message').textContent,el('copy'))
  el('choose').onclick = () => el('file').click()
  el('file').onchange = async () => {
    const file = el('file').files[0]
    if (!file) return
    el('import').hidden = false
    el('useTime').hidden = true
    el('choose').disabled = true
    text('found','Looking for a time estimate…')
    try {
      const head = await file.slice(0,262144).text()
      const tail = file.size > 262144 ? await file.slice(-262144).text() : ''
      const source = file.size > 262144
        ? head.slice(0,head.lastIndexOf('\n')+1) + tail.slice(tail.indexOf('\n')+1)
        : head
      comment = PrintSchedule.commentTime(source)
      if (comment) {
        text('found',file.name + ' · ' + comment.source + '. Check the copies on this plate. Only time changes.')
        text('useTime','Use ' + dur(comment.hours*60+comment.mins))
        el('useTime').hidden = false
      } else text('found','No slicer time found. Use the hours and minutes in your slicer preview.')
    } catch {
      text('found','Couldn’t read the file. Enter the time from your slicer instead.')
    } finally {
      el('choose').disabled = false
      el('file').value = ''
    }
  }
  el('cancel').onclick = () => { el('import').hidden = true }
  el('useTime').onclick = () => {
    change({hours:comment.hours,mins:comment.mins})
    el('import').hidden = true
  }
  PrintLab.mount('time',render)
  const refresh = () => { if (!s.start && !document.hidden) dates() }
  document.addEventListener('visibilitychange', refresh)
  setInterval(refresh, 10000)
})()
