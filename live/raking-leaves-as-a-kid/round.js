'use strict'
;(() => {
  const {yards, cover, defaults, estimate, pay, counter, fromOffer, reply, money, duration, plural} = Raking
  const el = id => document.getElementById(id)
  const text = (id, value) => {el(id).textContent = value}
  const key = 'leaf-round-v1'
  const state = {...defaults}
  const choices = ['yard', 'depth', 'finish']
  const modes = ['quote','take','cap']
  let mode = 'quote', imageKey = '', saved = false
  const numberFields = Object.keys(defaults).filter(id => !choices.includes(id) && id !== 'own')
  const row = (left, right) => `<div class="line"><span>${left}</span><b>${right}</b></div>`
  const timeRate = (s, job, price) => money(pay(s,job,price).hourly) + '/hr'

  function sanitize(id, value) {
    const input = el(id)
    if ((value === '' || value == null) && id === 'offer') return null
    const n = Number(value)
    if (!Number.isFinite(n)) return defaults[id]
    if (id === 'round') return n === 1 ? 1 : 5
    if (id === 'own') return value === true
    if (choices.includes(id) || id === 'person') return [0,1,2].includes(n) ? n : defaults[id]
    const precision = input.step === '0.01' ? 100 : 1
    return Math.round(Math.max(+input.min, Math.min(+input.max,n)) * precision) / precision
  }
  function sync() {
    numberFields.forEach(id => {el(id).value = state[id] ?? ''})
    el('own').checked = state.own
  }
  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify({...state, mode}))
      saved = true
    } catch {
      saved = false
      text('privacy', 'Storage unavailable. Save your price card before you leave.')
    }
  }
  function buttons(id, index, update) {
    el(id).querySelectorAll('button').forEach((button, i) => {
      button.setAttribute('aria-pressed', i === index)
      if (update) update(button,i)
    })
  }
  function draw(job) {
    const id = [state.yard,state.depth,state.finish,Math.min(3,job.bags)].join('-')
    if (id !== imageKey) {
      el('picture').innerHTML = street(state.yard,state.depth,state.finish,job.bags)
      imageKey = id
    }
    text('ask', money(job.price))
    el('ask').style.setProperty('--digits', Math.max(3,money(job.price).length))
    text('duration', duration(job.time))
    text('hint', state.depth < 2 ? '+ More leaves' : '↺ Fewer leaves')
    el('scene').setAttribute('aria-label', `${state.depth < 2 ? 'More leaves' : 'Fewer leaves'}. ${yards[state.yard]}, ${cover[state.depth]}. ${money(job.price)} for ${duration(job.time)}.`)
    text('status', saved ? 'Saved here · USD' : 'US example · pick a yard above')
    buttons('yard',state.yard,(button,i) => {
      const other = estimate(state,i)
      button.querySelector('strong').textContent = money(other.price)
      button.querySelector('small').textContent = duration(other.time)
    })
    buttons('depth',state.depth)
    const base = estimate(state,state.yard,0).price
    buttons('finish',state.finish,(button,i) => {
      button.querySelector('small').textContent = money(estimate(state,state.yard,i).price)
    })
    el('bringing').hidden = !job.bags
    text('ownLabel', state.own ? `I bring ${plural(job.bags)} · ${money(job.supplies)}` : `I bring ${plural(job.bags)} instead of them`)
    el('result').innerHTML = `<b>${money(job.price)} for ${duration(job.time)}</b> · ${timeRate(state,job)}${job.supplies ? ' after bags' : ''}<br>` +
      `${job.rake} min raking` + (job.bags ? ` + ${job.fill + job.carry} min for ${plural(job.bags)}` : '') +
      (state.walk ? ` + ${state.walk} min walk &amp; setup.` : '.') +
      (job.bags ? ` ${money(job.price - base)} extra over piles.` : '') + ' <a href="#pace">See math</a>'
  }
  function readOffer(job) {
    const ask = state.offer
    const option = counter(state)
    const actual = ask ?? 15
    const p = pay(state,job,actual)
    const gap = job.price - actual
    const comparison = !gap ? 'That matches the yard sign.' :
      `That’s ${money(Math.abs(gap))} ${gap > 0 ? 'below' : 'above'} the yard sign.`
    const bags = job.supplies ? ` leaves ${money(p.net)} after bags, or` : ' works out to'
    el('offerRead').innerHTML = `<p>${ask === null ? 'For example, ' : ''}<b>${money(actual)}</b>${bags} <b>${timeRate(state,job,actual)}</b> for the full job. ${comparison}</p>`
    const minutes = option && duration(option.time - state.walk)
    text('simulator', option?.timed ?
      `You could offer ${minutes} of raking only. With the walk and setup, that keeps you at or above ${money(state.rate)}/hr.` :
      option ? `Their budget covers the raking if you skip bagging. That pays ${timeRate(state,option)}.` :
      p.net < 0 ? 'The bags alone cost more than that offer.' :
      ask === null ? 'Enter their offer or a price you’ve heard nearby for the same work. Try it in your reply before you decide.' :
      p.hourly < state.rate ? 'This comes in under your hourly goal. Try a smaller yard or quote the price on the sign.' :
      'This meets your hourly goal. Choose their price or yours in the reply.')
    el('counter').hidden = !option
    el('take').hidden = ask === null
    if (option) text('counter',option.timed ? 'Offer ' + minutes + ' instead' : 'Offer piles for ' + money(option.price))
    text('take','Use ' + money(actual) + ' for it all')
    el('mode').hidden = ask === null
    el('mode').children[2].hidden = !option
    el('mode').children[2].textContent = option?.timed ? 'Time limit' : 'Piles only'
    if (ask === null || (mode === 'cap' && !option)) mode = 'quote'
    const tune = fromOffer(state)
    el('baseOffer').hidden = !tune
    if (tune) text('goal',`Want ${money(ask)} as your regular price? Set your goal to ${money(tune.rate)}/hr and round up to ${money(tune.round)} to price all three yards from this one.`)
    buttons('mode',modes.indexOf(mode))
    text('reply', reply(state,mode))
    text('copy','Copy reply')
    text('tip', mode === 'take' ? `This reply uses ${money(ask)}. Your neighborhood card keeps the regular price.` :
      mode === 'cap' ? (option.timed ? 'Agree on which part to rake first. The price card still shows complete yards.' : 'This reply leaves out bagging. Your card keeps the bagged prices.') :
      ['First job? Start with a neighbor you know and make the plan with a trusted adult. Show the card and point out the edges of the job together.',
       'If you want to make some of the work a gift, try the lower price and see what you’d keep.',
       'If they want a second visit, check how much has fallen before you quote again.'][state.person])
  }
  function ledger(job) {
    text('yardPrice', money(job.price))
    el('lines').innerHTML = row('Rake into piles', duration(job.rake)) +
      (job.fill ? row('Fill and tie ' + plural(job.bags),duration(job.fill)) : '') +
      (job.carry ? row('Carry to curb', duration(job.carry)) : '') +
      row('Walk & setup', duration(state.walk)) + row(duration(job.time) + ' at ' + money(state.rate) + '/hr',money(job.labor)) +
      (job.bags ? row(state.own ? plural(job.bags) + ' × ' + money(state.cost) : 'They supply bags',money(job.supplies)) : '') +
      row('Rounding',money(job.extra)) + row('One visit',money(job.price))
    text('rounding',`Time plus supplies, rounded up to the next ${money(state.round)} for easy payment. ${timeRate(state,job)} after supplies, before tax.`)
    text('scale', `${yards[state.yard]} with ${cover[state.depth]} takes ${job.rake} minutes of raking in this estimate. Walk and setup count once per visit.`)
    const bagJob = estimate(state,state.yard,1)
    text('bagsNote', `For this yard, allow ${plural(bagJob.bags)}. If you supply them, that’s ${money(bagJob.bags * state.cost)}. Pick a bagging option above to include the work.`)
  }
  function project(job) {
    const plan = mode === 'cap' ? counter(state) : job
    const price = mode === 'take' ? state.offer : plan.price
    const p = pay(state,plan,price)
    text('projection',`At ${money(price)} per ${plan.timed ? 'timed visit' : 'yard'} in your reply, ${state.jobs} ${state.jobs === 1 ? 'visit takes' : 'visits take'} about ${duration(plan.time * state.jobs)} a week, walks included.`)
    el('takehome').innerHTML = row('Per visit', money(p.keep)) + row('Per hour', money(p.keep * 60 / plan.time)) +
      row('Per week', money(p.week)) + row('This fall', money(p.season))
    text('loss',`After ${money(plan.supplies)} per visit for bags and ${state.aside}% set aside from positive earnings. Assumes the same job each time.`)
  }
  function render() {
    const job = estimate(state)
    draw(job)
    readOffer(job)
    ledger(job)
    project(job)
  }
  function update(id,value) {
    state[id] = value
    if (!['jobs','weeks','aside','person'].includes(id)) mode = 'quote'
    persist()
    render()
  }
  function choose(index) {
    mode = modes[index]
    persist()
    render()
  }
  function card() {
    el('strip').innerHTML = el('picture').innerHTML.replaceAll('id="leaf"','id="posterLeaf"').replaceAll('#leaf','#posterLeaf')
      .replaceAll('id="tooth"','id="posterTooth"').replaceAll('#tooth','#posterTooth')
    const task = ['Raked into piles', 'Bagged by the lawn', 'Bagged and set at the curb'][state.finish]
    text('posterScope', task + ' · ' + cover[state.depth])
    el('prices').innerHTML = yards.map((label,i) => {
      const job = estimate(state,i)
      return row(label + (job.bags ? ' · up to ' + plural(job.bags) : ''),money(job.price))
    }).join('')
    text('posterTerms', 'One visit. ' + (state.finish ? (state.own ? 'I bring the bags.' : 'You provide bags.') : 'Bagging is separate.') + ' No haul-away.')
    text('saved','')
    el('poster').showModal()
  }

  // Use the same drawing, lettering and prices as the on-screen card.
  async function saveCard() {
    const scene = el('strip').firstElementChild.cloneNode(true)
    scene.setAttribute('width','720')
    scene.setAttribute('height','436')
    const art = new XMLSerializer().serializeToString(scene)
    const url = URL.createObjectURL(new Blob([art],{type:'image/svg+xml'}))
    const canvas = document.createElement('canvas')
    canvas.width = 1080
    canvas.height = 1410
    const ctx = canvas.getContext('2d')
    try {
      const img = new Image()
      img.src = url
      await Promise.all([img.decode(),document.fonts.ready])
      ctx.fillStyle = '#fff4d9'
      ctx.fillRect(0,0,1080,1410)
      ctx.drawImage(img,0,0,720,270,0,0,1080,405)
      ctx.textAlign = 'center'
      ctx.fillStyle = '#173e32'
      ctx.font = '900 112px Fraunces, Georgia, serif'
      ctx.fillText('Leaf raking',540,548)
      ctx.font = '600 42px system-ui'
      ctx.fillText(el('posterScope').textContent,540,629,960)
      ;[...el('prices').children].forEach((line,i) => {
        const y = 770 + 133*i
        ctx.fillRect(66,y-88,948,2)
        ctx.textAlign = 'left'
        ctx.font = '600 48px system-ui'
        ctx.fillText(line.firstElementChild.textContent,66,y,680)
        ctx.textAlign = 'right'
        ctx.font = '850 71px Fraunces, Georgia, serif'
        ctx.fillText(line.lastElementChild.textContent,1014,y,238)
      })
      ctx.fillRect(66,1081,948,2)
      ctx.textAlign = 'center'
      ctx.font = '500 43px system-ui'
      ctx.fillText(el('posterTerms').textContent,540,1191,950)
      ctx.font = '800 43px system-ui'
      ctx.fillText(el('printCard').lastElementChild.textContent,540,1306,950)
      const link = document.createElement('a')
      link.download = 'Leaf-raking.png'
      link.href = canvas.toDataURL()
      link.click()
      text('saved','If the download didn’t open, take a screenshot of this card.')
    } catch {
      text('saved','Use Print or take a screenshot to keep your card.')
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  try {
    const prior = JSON.parse(localStorage.getItem(key))
    if (prior) {
      for (const id of Object.keys(state)) if (id in prior) state[id] = sanitize(id,prior[id])
      if (modes.includes(prior.mode)) mode = prior.mode
      saved = true
    }
  } catch {
    text('privacy','Storage unavailable. Save your price card before you leave.')
  }
  choices.concat('mode').forEach(id => {
    el(id).querySelectorAll('button').forEach(b => b.onclick = () => id === 'mode' ? choose(+b.dataset.index) : update(id,+b.dataset.index))
  })
  el('scene').onclick = () => update('depth',(state.depth + 1) % 3)
  numberFields.forEach(id => {
    const input = el(id)
    input.oninput = () => {
      if (input.value !== '' || id === 'offer') update(id,sanitize(id,input.value))
    }
    input.onblur = () => {input.value = state[id] ?? ''}
  })
  el('own').onchange = () => update('own',el('own').checked)
  el('reset').onclick = () => {
    Object.assign(state,defaults)
    mode = 'quote'
    saved = false
    try {localStorage.removeItem(key)} catch {}
    sync()
    render()
  }
  function goToReply(index) {
    choose(index)
    el('message').scrollIntoView({block:'start'})
    el('mode').children[index].focus({preventScroll:true})
  }
  el('counter').onclick = () => goToReply(2)
  el('take').onclick = () => goToReply(1)
  el('retune').onclick = () => {
    Object.assign(state,fromOffer(state))
    sync()
    choose(0)
    card()
  }
  el('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(el('reply').textContent)
      text('copy','Copied!')
    } catch {
      const range = document.createRange()
      range.selectNodeContents(el('reply'))
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      text('copy','Select & copy text')
    }
  }
  document.querySelectorAll('.cardButton').forEach(b => b.onclick = card)
  el('close').onclick = () => el('poster').close()
  el('print').onclick = () => window.print()
  el('save').onclick = saveCard
  sync()
  render()
})()
