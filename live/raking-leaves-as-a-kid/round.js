'use strict'
;(() => {
  const {yards, sections, toggle, plan, cover, defaults, estimate, pay, counter, fromOffer, reply, money, duration, plural} = Raking
  const el = id => document.getElementById(id)
  const text = (id, value) => {el(id).textContent = value}
  const key = 'leaf-round-v1'
  const state = {...defaults}
  const choices = ['yard', 'depth', 'finish']
  const modes = ['quote','take','cap','both']
  let mode = 'quote', imageKey = '', saved = false
  const numberFields = Object.keys(defaults).filter(id => !choices.includes(id) && id !== 'own' && id !== 'offerMore' && id !== 'yardScale')
  const row = (left, right) => `<div class="line"><span>${left}</span><b>${right}</b></div>`
  const timeRate = (s, job, price) => money(pay(s,job,price).hourly) + '/hr'

  function sanitize(id, value) {
    const input = el(id)
    if ((value === '' || value == null) && ['offer','count'].includes(id)) return null
    const n = Number(value)
    if (!Number.isFinite(n)) return defaults[id]
    if (id === 'round') return n === 1 ? 1 : 5
    if (id === 'yardScale') return n > 0 && n <= 25000 ? n : 1
    if (id === 'own' || id === 'offerMore') return value === true
    if (id === 'yard') return sections[n] ? n : defaults.yard
    if (choices.includes(id) || id === 'person') return [0,1,2].includes(n) ? n : defaults[id]
    const precision = input.step === '0.01' ? 100 : 1
    return Math.round(Math.max(+input.min, Math.min(+input.max,n)) * precision) / precision
  }
  function sync() {
    numberFields.forEach(id => {el(id).value = state[id] ?? ''})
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
  const tasks = ['Piles', 'Bags on lawn', 'Bags at curb']
  const task = j => j.timed ? duration(j.rake) + ' max · piles only' : tasks[j.finish]
  const supplied = j => j.bags ? (state.own ? 'I bring ' : 'They supply ') + plural(j.bags) : ''
  function showSample() {
    const mins = el('sampleMinutes').valueAsNumber, strips = el('strips').valueAsNumber
    const ready = el('sampleMinutes').validity.valid && el('strips').validity.valid && mins > 0 && strips > 0 && mins * strips <= 600
    el('useSample').hidden = !ready
    const graphic = el('stripPicture')
    graphic.replaceChildren()
    if (ready) {
      const size = Raking.timedYard(state,mins,strips)
      const preview = estimate({...state, yardScale:size})
      for(let i=0;i<strips;i++) graphic.append(document.createElement('span'))
      text('useSample', 'Use ' + duration(preview.rake) + ' · ' + money(preview.price) + ' total')
    } else if (mins && strips) {
      graphic.textContent = 'Enter 1 to 100 strips and whole minutes, up to 600 minutes in all.'
    }
  }
  function clearInputs() {
    el('sampleMinutes').value = el('strips').value = ''
    showSample()
  }
  el('sampleMinutes').oninput = el('strips').oninput = showSample
  el('useSample').onclick = () => {
    update('yardScale',Raking.timedYard(state, +el('sampleMinutes').value, +el('strips').value))
    el('timing').open = false
    clearInputs()
    el('timing').scrollIntoView({block:'nearest'})
  }
  el('clearSample').onclick = () => { update('yardScale',1); clearInputs() }
  document.querySelector('a[href="#timing"]').onclick = () => {el('timing').open=true}
  function draw(job, current) {
    text('yardTime', duration(job.rake) + ' of raking' + (state.yardScale===1 ? '' : ' · ' + money(job.price)))
    el('clearSample').hidden = state.yardScale===1
    text('fillGuide', state.count===null ? 'Estimate for this part of the yard. Change it to the number you can fill.' : 'Leave any extra leaves in piles.')
    showSample()
    const id = [state.yard,state.depth,current.finish,current.bags].join('-')
    if (id !== imageKey) {
      el('picture').innerHTML = street(state.yard,state.depth,current.finish,current.bags)
      imageKey = id
    }
    const parts = sections[state.yard]
    buttons('scene',0,(button,i) => {
      button.setAttribute('aria-pressed',parts.includes(i))
      button.setAttribute('aria-disabled',parts.length===1 && parts.includes(i))
    })
    text('ask', money(current.price))
    text('scope', current.timed?'Stop after '+duration(current.rake)+' of raking':yards[state.yard] + ' · ' + task(current))
    text('duration', [supplied(current)+(current.supplies?' for '+money(current.supplies):''),duration(current.time)+(state.walk?' with walk & setup':''),timeRate(state,current)+(current.supplies?' after bags':'')].filter(Boolean).join(' · '))
    text('alternative',mode === 'both' ? ['Or ' + money(job.price) + ' · ' + yards[state.yard],tasks[state.finish],supplied(job)].filter(Boolean).join(' · ') : '')
    const custom = mode === 'take'
    text('finishTitle',['quote','take'].includes(mode) ? 'Where do they go?' : 'Regular prices by cleanup')
    text('status',custom ? 'Your offer · ' + money(current.price) : state.yardScale!==1 ? 'Your yard · '+money(state.rate)+'/hr goal' : 'Example · '+money(state.rate)+'/hr goal')
    buttons('yard', ['quote','take'].includes(mode) ? state.yard : -1,(button,i) => {
      const other = custom && i === state.yard ? current : estimate(state,i)
      button.querySelector('strong').textContent = money(other.price)
      button.querySelector('small').textContent = (custom ? i === state.yard ? 'Offer · ' : 'Regular · ' : '') + (other.bags ? plural(other.bags) + (custom ? '' : ' · ' + duration(other.time)) : duration(other.time))
    })
    buttons('depth',state.depth)
    buttons('finish',state.finish,(button,i) => {
      button.querySelector('small').textContent = custom && i === state.finish ? 'Offer ' + money(current.price) : (custom ? 'Regular ' : '') + money(estimate(state,state.yard,i).price)
    })
    el('bringing').hidden = !job.bags
    el('bagHint').hidden = !!job.bags
    const bagChoice=estimate(state,state.yard,1)
    text('bagHint', 'If you bag the leaves, '+(state.own?'you bring ':'ask for ')+plural(bagChoice.bags)+(state.own?' ('+money(bagChoice.supplies)+')': '')+'.')
    const suggested = estimate({...state,count:null}).bags
    if (document.activeElement !== el('count')) el('count').value = job.bags || ''
    buttons('provider',Number(state.own))
    el('provider').lastElementChild.textContent = 'I bring bags · ' + money(state.cost * job.bags)
    el('auto').hidden = state.count === null
    el('offerMore').checked=state.offerMore
    text('moreRate','Offer extra bags at '+money(Raking.extraBag(state))+' each')
    text('auto', 'Use yard estimate · ' + plural(suggested))
    el('result').innerHTML = (mode === 'quote' ? '' : '<b>Regular price · ' + money(job.price) + '</b> · ') +
      job.rake + ' min raking' + (job.bags ? ' + ' + (job.fill + job.carry) + ' min for ' + plural(job.bags) : '') +
      (state.walk ? ' + ' + state.walk + ' min walk &amp; setup.' : '.') + ' <a href="#pace">See math</a>' +
      (mode === 'quote' ? '' : ' <button class="link" id="full">Use regular price</button>')
    if (el('full')) el('full').onclick = () => choose(0)
  }
  function readOffer(job) {
    const ask = state.offer
    const option = counter(state)
    const p = pay(state,job,ask)
    const gap = job.price - ask
    const comparison = !gap ? 'That matches the full quote.' :
      `That’s ${money(Math.abs(gap))} ${gap > 0 ? 'below' : 'above'} the full quote.`
    const bags = job.supplies ? ` leaves ${money(p.net)} after bags, or` : ' works out to'
    el('offerRead').innerHTML = ask === null ? '' : `<p><b>${money(ask)}</b>${bags} <b>${timeRate(state,job,ask)}</b> for the full job. ${comparison}</p>`
    const minutes = option && duration(option.rake)
    text('simulator', ask === null ? 'Enter their offer or a price you’ve heard nearby for the same work.' :
      option?.timed ? `Offer ${minutes} of raking only. With the walk and setup, that pays ${timeRate(state,option)}.` :
      option ? `${task(option)} fits their budget at ${money(option.price)}. That pays ${timeRate(state,option)}.` :
      p.net < 0 ? 'The bags alone cost more than that offer.' :
      p.hourly < state.rate ? 'This comes in under your hourly goal. Try a smaller yard or keep the full quote.' :
      'This meets your hourly goal for the whole job.')
    el('counter').hidden = el('both').hidden = !option
    el('take').hidden = ask === null
    if (option) {
      text('counter','Offer ' + task(option).toLowerCase() + ' for ' + money(option.price))
      text('both','Offer both · ' + money(option.price) + ' or ' + money(job.price))
      el('mode').children[2].textContent = task(option)
    }
    text('take','Use ' + money(ask || 0) + ' for it all')
    el('mode').hidden = ask === null
    el('mode').children[1].textContent = money(ask || 0) + ' for it all'
    el('mode').children[2].hidden = el('mode').children[3].hidden = !option
    if (ask === null || (['cap','both'].includes(mode) && !option)) mode = 'quote'
    const tune = fromOffer(state)
    el('baseOffer').hidden = !tune
    if (tune) text('goal',`Want ${money(ask)} as your regular price? Set your goal to ${money(tune.rate)}/hr and round up to ${money(tune.round)} to price all yards from this one.`)
    buttons('mode',modes.indexOf(mode))
    text('reply', reply(state,mode))
    text('copy','Copy reply')
    text('tip',mode === 'both' ? 'Weekly pay uses the smaller job. Your reply includes both choices.' :
      mode === 'cap' && option.timed ? 'Walk the lawn together and agree on where to start.' :
      ['First job? Start with a neighbor you know and make the plan with a trusted adult. Point out the edges of the job together.',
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
      (job.extra ? row(mode === 'quote' ? 'Round up' : 'Difference from your goal',money(job.extra)) : '') + row('One visit',money(job.price))
    const basis = mode === 'quote' ? (job.extra?'Rounded up to the next '+money(state.round)+'. ':'') :
      mode === 'both' ? 'For the smaller of your two offers.' : 'Using the price in your reply.'
    text('rounding', (basis+' '+timeRate(state,job)+(job.supplies?' after '+money(job.supplies)+' for bags':'')+' before tax.').trim())
    const full=estimate(state)
    text('scale',yards[state.yard]+' with '+cover[state.depth]+' takes about '+duration(full.rake)+' to rake.'+
      (job.timed?' For '+money(job.price)+', stop after '+duration(job.rake)+' of raking even if leaves remain.':' Walk and setup count once per visit.'))
    const bagJob = estimate(state,state.yard,1)
    text('bagsNote', job.bags
      ? state.own ? `You bring ${plural(job.bags)}. That adds ${money(job.supplies)} to your costs.`
        : `Ask the neighbor to have ${plural(job.bags)} ready.`
      : `For piles you won’t need bags. To bag this yard, plan on ${plural(bagJob.bags)}.`)
  }
  function project(job) {
    const price = job.price
    const p = pay(state,job,price)
    text('projection',`At ${money(price)} per ${job.timed ? 'timed visit' : 'yard'} in your reply, ${state.jobs} ${state.jobs === 1 ? 'visit takes' : 'visits take'} about ${duration(job.time * state.jobs)} a week, walks included.`)
    el('takehome').innerHTML = row('Per visit', money(p.keep)) + row('Per hour', money(p.keep * 60 / job.time)) +
      row('Per week', money(p.week)) + row('This fall', money(p.season))
    text('loss',[job.supplies && money(job.supplies)+' for bags per visit.',state.aside && 'Save '+state.aside+'% of what you earn.'].filter(Boolean).join(' '))
  }
  function render() {
    const job = estimate(state)
    readOffer(job)
    const current = plan(state,mode)
    draw(job,current)
    ledger(current)
    project(current)
  }
  function update(id,value) {
    if (value === state[id]) return
    if (id === 'bags') state.count = null
    if (id === 'rake') state.yardScale = 1
    if (['depth','yard'].includes(id)) clearInputs()
    state[id] = value
    if (!['jobs','weeks','aside','person','offerMore'].includes(id)) mode = 'quote'
    persist()
    render()
  }
  function choose(index) {
    mode = modes[index]
    persist()
    render()
  }
  function card(list = false) {
    const job = plan(state,mode)
    const both = !list && mode === 'both'
    const art = !list && !both
    el('strip').hidden = !art
    el('strip').innerHTML = art ? street(state.yard,state.depth,job.finish,job.bags,'print',true) : ''
    text('posterTitle', list ? 'Leaf raking' : yards[state.yard])
    text('posterScope', (list ? tasks[state.finish] : 'One leaf-raking visit') + ' · ' + cover[state.depth])
    const jobs = list ? [0,1,2].map(i => ({...estimate(state,i),finish:state.finish})) : both ? [job,plan(state,'quote')] : [job]
    const label = j => list ? yards[j.yard] : j.timed ? task(j) : 'Finish the area · ' + task(j)
    el('prices').innerHTML = jobs.map(j => row(label(j) + (j.bags ? ' · up to ' + plural(j.bags) : ''),money(j.price))).join('')
    const bags = jobs.some(j => j.bags)
    text('posterTerms', (job.timed && !list ? 'Timed raking stops when time’s up, even if leaves remain. ' : '') +
      (bags ? (state.own ? 'I bring the bags.' : 'You supply the bags.') + ' Extra leaves stay in piles unless we agree on more bags.' : 'No bagging.') + ' No haul-away.')
    text('closing', (list ? 'One visit. ' : '') + (list || [0,3,5,6].includes(state.yard) ? 'Left and right as you face the house. ' : '') + 'Let’s walk the yard first.')
    text('saved','')
    el('poster').showModal()
  }

  async function saveCard() {
    const scene = el('strip').firstElementChild?.cloneNode(true)
    const canvas = document.createElement('canvas')
    canvas.width = 1080
    canvas.height = 3200
    const ctx = canvas.getContext('2d')
    let url, y = 0
    try {
      await document.fonts.ready
      ctx.fillStyle = '#fff4d9'
      ctx.fillRect(0,0,1080,canvas.height)
      if (scene) {
        scene.setAttribute('width','1080')
        scene.setAttribute('height','732')
        const art = new XMLSerializer().serializeToString(scene)
        url = URL.createObjectURL(new Blob([art],{type:'image/svg+xml'}))
        const img = new Image()
        img.src = url
        await img.decode()
        ctx.drawImage(img,0,0)
        y = 732
      }
      ctx.fillStyle = '#173e32'
      function paragraph(id, font, height) {
        ctx.textAlign = 'center'
        ctx.font = font
        let line = ''
        for (const word of el(id).textContent.split(' ')) {
          if (line && ctx.measureText(line + ' ' + word).width > 960) {
            ctx.fillText(line,540,y += height)
            line = ''
          }
          line += (line ? ' ' : '') + word
        }
        ctx.fillText(line,540,y += height)
      }
      y += 25
      paragraph('posterTitle','900 88px Fraunces, Georgia, serif',100)
      paragraph('posterScope','600 42px system-ui',68)
      y += 55
      for (const line of el('prices').children) {
        ctx.fillRect(66,y,948,2)
        ctx.textAlign = 'left'
        ctx.font = '600 43px system-ui'
        ctx.fillText(line.firstElementChild.textContent,66,y+81,680)
        ctx.textAlign = 'right'
        ctx.font = '850 71px Fraunces, Georgia, serif'
        ctx.fillText(line.lastElementChild.textContent,1014,y+86,238)
        y += 130
      }
      ctx.fillRect(66,y,948,2)
      y += 22
      paragraph('posterTerms','500 42px system-ui',56)
      y += 25
      paragraph('closing','750 41px system-ui',56)
      const target = document.createElement('canvas')
      target.width = 1080
      target.height = y+61
      target.getContext('2d').drawImage(canvas,0,0)
      const link = document.createElement('a')
      link.download = 'Leaf-raking.png'
      link.href = target.toDataURL()
      link.click()
      text('saved','If the download didn’t open, take a screenshot of this card.')
    } catch {
      text('saved','Use Print or take a screenshot to keep your card.')
    } finally {
      if (url) URL.revokeObjectURL(url)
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
  el('scene').querySelectorAll('button').forEach((b,i) => b.onclick = () => {
    const next = toggle(state.yard,i)
    if (next !== state.yard) update('yard',next)
  })
  el('provider').querySelectorAll('button').forEach((b,i) => b.onclick = () => update('own',!!i))
  el('offerMore').onchange=()=>update('offerMore',el('offerMore').checked)
  el('auto').onclick = () => update('count',null)
  numberFields.forEach(id => {
    const input = el(id)
    input.oninput = () => {
      if (input.value !== '' || id === 'offer') update(id,sanitize(id,input.value))
    }
    input.onblur = () => {input.value = id === 'count' ? estimate(state).bags : state[id] ?? ''}
  })
  el('reset').onclick = () => {
    Object.assign(state,defaults)
    mode = 'quote'
    saved = false
    clearInputs()
    el('timing').open=false
    try {localStorage.removeItem(key)} catch {}
    sync()
    render()
  }
  function goToReply(index) {
    choose(index)
    el('message').scrollIntoView({block:'start'})
    el('mode').children[index].focus({preventScroll:true})
  }
  el('both').onclick = () => goToReply(3)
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
  document.querySelectorAll('.cardButton').forEach(b => b.onclick = () => card())
  el('list').onclick = () => card(true)
  el('close').onclick = () => el('poster').close()
  el('print').onclick = () => window.print()
  el('save').onclick = saveCard
  sync()
  render()
})()
