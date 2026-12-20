'use strict'

;(function (lab) {
  const { money, duration } = lab
  const cents = n => Math.round(n * 100)
  const up = n => Math.ceil(n * 100 - 1e-7)
  const dollars = c => money(c / 100)
  const count = (n, unit) => n.toLocaleString('en-US') + ' ' + unit + (n === 1 ? '' : 's')
  const label = s => s.name.trim() || 'Custom print'
  const material = s => s.material.trim() || 'Material to agree'
  const asRate = (n, mins) => dollars(Math.round(n * 60 / mins)) + '/h'

  function breakdown(s, r) {
    const price = cents(r.sales)
    const floor = up(r.cost)
    const target = Math.min(floor, cents(r.labor))
    const outlay = floor - target
    const available = price - outlay
    const perPiece = Math.ceil(floor / s.qty)
    const offer = s.offer === '' ? null : cents(Number(s.offer))
    return { price, floor, perPiece, outlay, target, available, offer,
      usingOffer: offer !== null && s.basis === 'offer',
      margin: price - floor }
  }

  function reply(s, b) {
    const open = s.to === 'Friend' ? 'Hey! I can help with the print.' :
      s.to === 'School' ? 'Here’s the estimate for the school.' : 'Thanks for asking! Here’s my quote.'
    const parts = [label(s), 'Qty ' + s.qty, material(s)].join(' · ')
    const unit = !b.usingOffer && s.qty > 1 ? ' (' + money(s.price) + ' each)' : ''
    return [open, parts, s.scope.trim(), s.delivery.trim(),
      'Total ' + dollars(b.price) + ' USD before tax' + unit + '.',
      s.note.trim() || 'Does that work for you?'].filter(Boolean).join('\n')
  }

  function pinned(raw) {
    try {
      const q = JSON.parse(raw)
      if (typeof q.message === 'string' && Number.isSafeInteger(q.price) && q.price >= 0) return q
    } catch {}
    return null
  }

  function compare(q, b, message) {
    const diff = b.price - q.price
    if (diff) return dollars(Math.abs(diff)) + (diff > 0 ? ' more' : ' less') + ' than the earlier quote.'
    return message === q.message ? 'Same price and wording.' : 'The price stayed the same. The reply changed.'
  }

  function gap(n) {
    return n === 0 ? 'Meets the floor.' :
      dollars(Math.abs(n)) + (n > 0 ? ' above your floor.' : ' below your floor.')
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { breakdown, reply, pinned, compare }
    return
  }

  const byId = id => document.getElementById(id)
  const text = (id, value) => { byId(id).textContent = value }
  const show = (id, visible) => { byId(id).hidden = !visible }
  let current
  const adaptSubs = []
  function notifyAdapt() { for (const fn of adaptSubs) { try { fn() } catch {} } }
  function render(s, r, change) {
    const ready=s.basis==='offer' || s.priceSet
    const trial=breakdown(s,r)
    const minimum=trial.perPiece
    const b=ready?trial:breakdown(s,{...r,sales:minimum*s.qty/100})
    const input=document.querySelector('[data-val="price"]')
    if (!ready) {
      input.value=''
      input.placeholder=minimum<=100000000?(minimum/100).toFixed(2):'Price'
    }
    const original = pinned(s.pinned)
    const message = reply(s, b)
    current = { s, b, message, change }

    text('sample', r.example ? 'Sample order' : 'Working quote')
    text('jobTag', count(s.qty, 'piece'))
    text('load', count(r.plates, 'full plate') + (s.extra ? ' + ' + s.extra + ' extra' : '') +
      ' · ' + duration(r.totalMinutes) + ' of printer time')
    show('spares', !!r.surplus)
    text('spares', 'Printing ' + r.plates * s.pieces + ' for an order of ' + s.qty + '. The quote covers the cost of ' +
      count(r.surplus, 'spare') + ' too.')
    text('inquiry', 'Could you send me the model file, final size and quantity' +
      (s.to === 'School' ? ' for the school' : '') +
      '? What finish do you want, and when do you need it? I’ll check the print time before quoting.')
    text('spool', material(s) + ' · ' + money(s.perKg) + '/kg')
    text('count', count(s.qty, 'piece'))
    const isRoundedUp = b.perPiece * s.qty > b.floor
    text('kind', b.usingOffer ? 'Buyer’s offer' : s.priceSet ? 'Quote' : isRoundedUp ? 'Rounded minimum' : 'Minimum')
    text('total', dollars(b.price))
    byId('total').classList.toggle('long', dollars(b.price).length > 8)
    show('each', !b.usingOffer)
    show('perPiece', b.usingOffer)
    text('perPiece', s.priceSet?'Use '+money(s.price)+' each':'Try a price each')
    const segments = [b.outlay, b.target, Math.max(0, b.margin)]
    document.querySelectorAll('.board .bar i').forEach((el, i) => {
      el.style.width = (100 * segments[i] / Math.max(1, b.floor, b.price)) + '%'
    })
    const bar = document.querySelector('.board .bar')
    bar.classList.toggle('short', b.margin < 0)
    bar.style.setProperty('--covered', 100 * b.price / Math.max(b.floor, 1) + '%')
    text('expensesTotal', dollars(b.outlay))
    text('pay', s.labor ? dollars(b.target) : 'Excluded')
    text('left', dollars(Math.abs(b.margin)))
    text('side', b.margin < 0 ? 'Short by' : 'Above floor')
    byId('balance').classList.toggle('short', b.margin < 0)
    text('minimum', dollars(b.floor))
    text('reason', (s.labor ? 'Costs + ' + duration(r.hands) + ' at ' + money(s.wage) + '/h' : 'Costs only · your pay excluded') + (b.perPiece * s.qty > b.floor ? ' · Round up to sell by the piece' : ''))
    const alreadyAtFloor = !b.usingOffer && (!s.priceSet || Math.round(s.price * 100) === b.perPiece)
    show('match', b.perPiece <= 100000000 && !alreadyAtFloor)
    text('match', 'Use ' + dollars(b.perPiece) + (s.qty > 1 ? ' each' : ''))
    text('earning', b.available < 0 ? dollars(-b.available) + ' short of covering costs and allowances, even before paying yourself.' :
      r.hands ? (b.outlay > 0 ? 'After costs, that leaves ' : 'That pays ') + asRate(b.available, r.hands) + ' for your ' + duration(r.hands) + ' of work.' :
        'No hands-on time entered. ' + dollars(b.available) + (b.outlay > 0 ? ' left after costs.' : ' total.'))
    text('yourTime', 'Adjust your time ↓')
    if (!byId('schedule').textContent.startsWith('Apply to ')) text('schedule', 'Schedule ' + duration(r.elapsed) + ' →')

    show('offered', b.offer !== null)
    if (b.offer !== null) {
      const take = b.offer - b.outlay
      text('trial', gap(b.offer - b.floor) + (take < 0 ? ' Short by ' + dollars(-take) + ' even before your pay.' :
        r.hands ? ' Leaves ' + asRate(take, r.hands) + ' for your time.' : ''))
      text('accept', b.usingOffer ? 'In your draft' : 'Quote ' + dollars(b.offer) + ' total')
      byId('accept').disabled = b.usingOffer
    }

    text('setups', 'Per plate × ' + r.runs)
    text('finishes', 'Per ordered piece × ' + s.qty)
    text('handTime', duration(r.hands) + ' hands-on')
    text('wages', money(r.labor))
    show('donation', !s.labor)
    text('donation', 'Leaving out ' + money(s.wage * r.hands / 60) + ' of your time at ' + money(s.wage) + '/h.')
    text('mass', r.totalGrams.toLocaleString('en-US') + ' g total')
    text('runTime', 'Filament for ' + count(r.runs, 'plate'))
    text('filament', money(r.filament))
    text('upkeep', money(r.power + r.machine))
    text('powerCost', 'Power for ' + duration(r.totalMinutes) + ' of printing · ' + money(r.power))
    text('wear', 'Set aside ' + money(r.machine) + ' for the printer at about ' + money(r.rate) + ' per print hour.')
    text('held', money(r.reserve))
    text('weeks', duration(r.totalMinutes) + ' of printer time across ' + count(Math.min(r.runs, s.machines), 'printer') +
      '. Would you have to give up another job?')
    text('outlay', dollars(b.outlay))

    show('choosePrice',!ready)
    show('chooseFloor',b.perPiece<=100000000)
    show('chooseOffer',b.offer!==null)
    text('chooseTitle','Choose a price for '+count(s.qty,'piece'))
    text('chooseFloor','Cover my minimum · '+dollars(b.perPiece*s.qty))
    text('chooseOffer','Use offer · '+dollars(b.offer))
    for (const id of ['slip','send','slipHelp']) show(id,ready)
    text('message', ready?message:'')
    const notes = []
    if (r.example) notes.push('Example order. Check the item and slicer settings before sharing.')
    if (!s.name.trim() || !s.material.trim()) notes.push('Confirm the item and material with the buyer.')
    if (ready && b.margin < 0) notes.push(gap(b.margin))
    if (ready && b.offer !== null && !b.usingOffer && b.offer !== b.price)
      notes.push('The reply quotes ' + dollars(b.price) + '. The offer is ' + dollars(b.offer) + '.')
    show('check', notes.length > 0)
    text('check', notes.join(' '))

    show('prior', !!original)
    show('memory', !!original)
    show('release', !!original)
    show('pin', !original && ready)
    if (original) {
      text('originalText', original.message)
      const summary=ready?compare(original,b,message):'Earlier quote kept. Choose a price for this quantity.'
      text('difference',summary)
      text('revision',summary)
    }
    notifyAdapt()
  }

  window.PricingAdaptHost = {
    getSnapshot() {
      if (!current) return { visible: true, summary: '3D prints order', vars: {}, raw: {}, patchable_fields: [] }
      const { s, b } = current
      const vars = {
        qty: s.qty, pieces: s.pieces, grams: s.grams, mins: s.hours * 60 + s.mins,
        perKg: s.perKg, extra: s.extra, wage: s.wage, other: s.other,
        floor: b.floor / 100, price: b.price / 100, perPiece: b.perPiece / 100,
        outlay: b.outlay / 100, target: b.target / 100, margin: b.margin / 100,
        offer: b.offer !== null ? b.offer / 100 : 0
      }
      return {
        visible: true,
        summary: `${s.qty} × ${s.name || '3D print'} (${s.material}) · ${dollars(b.price)}`,
        vars,
        raw: vars,
        patchable_fields: [
          { key: 'qty', type: 'number', desc: 'Order quantity' },
          { key: 'pieces', type: 'number', desc: 'Pieces per full plate' },
          { key: 'extra', type: 'number', desc: 'Extra reprint plates' },
          { key: 'wage', type: 'number', desc: 'Hourly pay ($/h)' },
          { key: 'other', type: 'number', desc: 'Flat extra order costs ($)' },
          { key: 'price', type: 'number', desc: 'Selling price per piece ($)' },
          { key: 'offer', type: 'number', desc: 'Buyer whole-order offer ($)' },
          { key: 'labor', type: 'boolean', desc: 'Include hands-on pay target' }
        ]
      }
    },
    applyPatch(patches) {
      if (!current || !patches || typeof patches !== 'object') return false
      const next = {}
      for (const k of ['qty', 'pieces', 'extra', 'wage', 'other', 'price', 'offer', 'labor']) {
        if (patches[k] !== undefined) next[k] = patches[k]
      }
      if (!Object.keys(next).length) return false
      if (next.offer !== undefined) next.basis = 'offer'
      else if (next.price !== undefined) next.basis = 'piece'
      current.change(next)
      return true
    },
    subscribe(fn) { if (typeof fn === 'function') adaptSubs.push(fn) }
  }

  lab.mount('price', render)
  for (const link of document.querySelectorAll('.bench a[href^="#"]')) {
    link.onclick = event => {
      event.preventDefault()
      const target = byId(link.hash.slice(1))
      target.tabIndex = -1
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'start' })
    }
  }
  byId('chooseFloor').onclick = byId('match').onclick = () => current.change({ price: current.b.perPiece / 100, basis: 'piece' })
  byId('chooseOffer').onclick = byId('accept').onclick = () => current.change({ basis: 'offer' })
  byId('perPiece').onclick = () => current.change({ basis: 'piece' })
  byId('ask').onclick = () => lab.copy(byId('inquiry').textContent, byId('ask'))
  byId('copy').onclick = () => lab.copy(current.message, byId('copy'))
  byId('download').onclick = () => {
    const link = document.createElement('a')
    const file = new Blob([current.message], {type: 'text/plain;charset=utf-8'})
    link.href = URL.createObjectURL(file)
    link.download = '3d-print-quote.txt'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 10000)
  }
  byId('print').onclick = () => window.print()
  byId('pin').onclick = () => {
    const pinned = JSON.stringify({ message: current.message, price: current.b.price })
    if (pinned.length > 2000) {
      text('check', 'Shorten the note or save the earlier reply as a text file.')
      show('check', true)
      return
    }
    current.change({ pinned })
  }
  byId('release').onclick = () => current.change({ pinned: '' })
})(typeof module === 'object' && module.exports ? require('../print/lab.js') : PrintLab)
