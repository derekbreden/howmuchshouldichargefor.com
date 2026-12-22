const PrintLab = (() => {
  const defaults = Object.freeze({
    name:'Planter', qty:1, pieces:1, grams:127, hours:5, mins:20, extra:0,
    machines:1, turnaround:10, start:'', deadline:'',
    material:'PLA', perKg:22.99, printer:400, watts:100, electric:.15, weekly:20, months:24,
    design:0, setup:10, finish:5, wage:18, labor:true, other:0, reserve:0,
    price:12, priceSet:false, monthly:3, failure:0, offer:'', basis:'piece', to:'Customer', delivery:'Local pickup', scope:'', note:'', pinned:''
  })
  const limits = {
    monthly:[1,10000], failure:[0,95], qty:[1,10000], pieces:[1,500], grams:[.01,100000,100], hours:[0,9999], mins:[0,59],
    extra:[0,50], machines:[1,50], turnaround:[0,360], perKg:[0,10000,100], printer:[0,50000,100],
    watts:[0,5000], electric:[0,10,1000], weekly:[1,168], months:[1,120], design:[0,10000],
    setup:[0,720], finish:[0,720], wage:[0,1000,100], other:[0,100000,100],
    reserve:[0,10000,100], price:[0,1000000,100], offer:[0,10000000000,100]
  }
  const lengths = {name:70, material:40, delivery:90, scope:400, note:500, pinned:2000}
  const slugs = {cost:'3d-printing-cost-calculator', time:'3d-print-time-calculator', price:'3d-prints'}
  const titles = {cost:'Print cost', time:'Schedule', price:'Selling price'}
  const usd = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})
  const money = value => usd.format(Math.abs(value)<.00000001 ? 0 : value)
  function duration(mins) {
    const m = Math.round(mins), h = Math.floor(m/60)
    return [h && h.toLocaleString('en-US')+' h', (!h || m%60) && (m%60)+' min'].filter(Boolean).join(' ')
  }
  function valid(k,v) {
    if (k==='offer' && v==='') return true
    if (Object.hasOwn(limits,k)) {
      const [min,max,scale=1] = limits[k]
      if (k==='offer' && typeof v==='string' && /^\d+(\.\d{1,2})?$/.test(v)) v=Number(v)
      return Number.isFinite(v) && v>=min && v<=max && Math.abs(v*scale-Math.round(v*scale))<=Number.EPSILON*Math.max(1,v*scale)
    }
    if (k==='labor'||k==='priceSet') return typeof v==='boolean'
    if (k==='to') return ['Customer','Friend','School'].includes(v)
    if (k==='basis') return ['piece','offer'].includes(v)
    if (k==='deadline'||k==='start') return v==='' || typeof v==='string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v) && Number.isFinite(Date.parse(v))
    return typeof v==='string' && v.length<=lengths[k]
  }
  function checked(s) {
    if (s && typeof s==='object') s={monthly:defaults.monthly,failure:defaults.failure,priceSet:s.price!==defaults.price,...s}
    if (!s || !Object.keys(defaults).every(k=>valid(k,s[k])) || !s.hours && !s.mins || s.basis==='offer' && s.offer==='') return null
    return Object.fromEntries(Object.keys(defaults).map(k=>[k,s[k]]))
  }
  function edit(s,patch) {
    const next={...s,...patch}
    if (!('priceSet' in patch) && 'price' in patch) next.priceSet=true
    if (!('basis' in patch)) {
      if (s.qty!==next.qty && !('offer' in patch)) next.offer=''
      if ('price' in patch) next.basis='piece'
      else if (s.basis==='offer' && (s.qty!==next.qty || s.offer!==next.offer)) {
        next.basis='piece'
        next.priceSet=false
      }
    }
    return next
  }
  function calc(s) {
    const plates = Math.ceil(s.qty/s.pieces), runs = plates+s.extra, minutes=s.hours*60+s.mins
    const waves = Math.ceil(runs/s.machines), elapsed = waves*minutes+(waves-1)*s.turnaround
    const totalMinutes = runs*minutes, totalGrams = runs*s.grams
    const filament = totalGrams*s.perKg/1000
    const power = totalMinutes*s.watts*s.electric/60000
    const rate = s.printer*12/(s.weekly*52*s.months)
    const machine = totalMinutes/60*rate, reserve = totalMinutes/60*s.reserve
    const hands = s.design + s.setup*runs + s.finish*s.qty
    const labor = s.labor ? hands*s.wage/60 : 0
    const operating = filament+power+labor+s.other+reserve
    const cost = operating+machine, sales = s.basis==='offer' && s.offer!=='' ? Number(s.offer) : Math.round(s.price*100)*s.qty/100
    const example = ['grams','hours','mins','qty','pieces','name'].every(k=>s[k]===defaults[k])
    return {plates,runs,surplus:plates*s.pieces-s.qty,minutes,totalMinutes,totalGrams,elapsed,rate,
      filament,power,machine,reserve,hands,labor,operating,cost,unit:cost/s.qty,sales,example}
  }
  function payback(s,r) {
    const active=Math.min(s.machines,r.runs)
    const availableCents=Math.round(r.sales*100)-Math.round(r.operating*100)
    const orders=availableCents>0 ? Math.ceil(Math.round(s.printer*active*100)/availableCents) : null
    const minutesPerMonth=active*s.weekly*52*60/12
    const capacity=Math.floor(minutesPerMonth*s.months/r.totalMinutes)
    const demand=s.monthly*s.months
    const budgetCents=Math.min(capacity,demand)*availableCents
    const budget=budgetCents/100
    const balance=(budgetCents-Math.round(s.printer*active*100))/100
    const payoff=orders ? Math.ceil(Math.max(orders/s.monthly,orders*r.totalMinutes/minutesPerMonth)) : null
    return {available:availableCents/100,active,orders,payoff,balance,capacity,demand,budget}
  }
  function failureCost(s,r) {
    const failed=s.failure/(100-s.failure)*r.plates
    const perRun=(r.filament+r.power+r.machine+r.reserve)/r.runs+(s.labor?s.setup*s.wage/60:0)
    return {failed,unit:(r.cost+(failed-s.extra)*perRun)/s.qty}
  }
  async function copy(text, button) {
    try {
      await navigator.clipboard.writeText(text)
      const label=button.textContent
      button.textContent='Copied ✓'
      setTimeout(()=>{if (button.textContent==='Copied ✓') button.textContent=label},1800)
    } catch {
      const dialog=document.createElement('dialog')
      dialog.className='print-shelf'
      dialog.innerHTML='<p>Copy the selected text</p><textarea rows="8" readonly aria-label="Text to copy"></textarea><button>Done</button>'
      document.body.append(dialog)
      const field=dialog.querySelector('textarea')
      field.value=text
      dialog.querySelector('button').onclick=()=>dialog.close()
      dialog.onclose=()=>dialog.remove()
      dialog.showModal()
      field.select()
    }
  }
  const store = typeof location!=='undefined' && location.pathname.endsWith('.html') ? 'printbench.'+new URL('.',location.href).pathname : 'printbench.'
  function read(key,tab=false) {
    try {return JSON.parse((tab?sessionStorage:localStorage).getItem(store+key))} catch {return null}
  }
  function write(key,value,tab=false) {
    try {(tab?sessionStorage:localStorage).setItem(store+key,JSON.stringify(value));return true} catch {return false}
  }
  function mount(page, render) {
    const shelf=document.querySelector('[data-shelf]')
    shelf.id='experiments'
    shelf.classList.add('print-shelf')
    shelf.innerHTML=`
      <div class="ps-row"><h2>My experiments</h2><span data-saveinfo></span></div>
      <div class="ps-row"><input aria-label="Name this experiment" maxlength="60" placeholder="Name this version"><button data-keep>Keep this version</button></div>
      <div data-list></div>
      <div class="ps-row"><button data-export>Save file</button><button data-import>Open file</button><button data-start>New example</button>
      <input type="file" accept=".json" hidden></div>
      <p>Editable files include your private notes and costs.</p><p role="status" data-msg></p>`
    const at=q=>shelf.querySelector(q)
    const message=text=>{at('[data-msg]').textContent=text}
    const fields=[...document.querySelectorAll('[data-val]')]
    const direct=location.protocol==='file:'
    const key='draft.'+page
    const ticket=new URLSearchParams(location.hash.slice(1)).get('print')
    let journey = ticket && (direct ? null : read(ticket,true))
    if (direct && ticket) {try {journey=JSON.parse(ticket)} catch {}}
    let stack=[]
    if (checked(journey?.s) && Array.isArray(journey.stack) && journey.stack.length<=2 &&
        journey.stack.every(p=>Object.hasOwn(slugs,p.page)&&checked(p.s))) stack=journey.stack
    else journey=null
    let s=checked(journey?.s)||checked(read(key))||{...defaults}
    const pending=new Map()
    const parent=stack.at(-1)
    const warning=document.createElement('div')
    warning.setAttribute('role','alert')
    warning.className='ps-error'
    warning.hidden=true
    warning.innerHTML='<span></span> <button type="button">Undo edit</button>'
    document.body.append(warning)
    warning.lastElementChild.onclick=()=>draw(null,false)
    document.addEventListener('click',event=>{
      if (!pending.size || warning.contains(event.target) || !event.target.closest('button,a')) return
      event.preventDefault()
      event.stopImmediatePropagation()
      pending.keys().next().value.focus()
    },true)
    function goto(target, next, trail) {
      if (target === 'cost') {
        const dest = new URL('https://bomcad.com/3d-printing-cost-calculator/')
        if (next.grams > 0) dest.searchParams.set('g', String(next.grams))
        if (next.hours >= 0) dest.searchParams.set('h', String(next.hours))
        if (next.mins >= 0) dest.searchParams.set('m', String(next.mins))
        if (next.material) dest.searchParams.set('mat', String(next.material))
        if (next.perKg >= 0) dest.searchParams.set('price', String(next.perKg))
        location.assign(dest.toString())
        return
      }
      const path=(location.pathname.endsWith('/')?'../':'')+slugs[target]+(location.pathname.endsWith('.html')?'.html':'')
      const model={s:next,stack:trail}
      const id=direct ? JSON.stringify(model) : 'visit.'+crypto.getRandomValues(new Uint32Array(3)).join('-')
      if (!direct && !write(id,model,true)) {
        window.alert('This browser is blocking transfers. Save a file under My experiments and open it in the other calculator.')
        return
      }
      location.assign(path+'#print='+encodeURIComponent(id))
    }
    if (parent) {
      const bar=document.createElement('div')
      bar.className='print-shelf ps-return'
      bar.innerHTML='<span>Trying a copy</span><button></button><button>Discard changes</button>'
      const [apply,cancel]=bar.querySelectorAll('button')
      apply.textContent='Apply to '+titles[parent.page]
      apply.onclick=()=>goto(parent.page,s,stack.slice(0,-1))
      cancel.onclick=()=>goto(parent.page,parent.s,stack.slice(0,-1))
      document.body.prepend(bar)
    }
    document.querySelectorAll('[data-go]').forEach(button=>{
      const target=button.dataset.go
      const ancestor=stack.findIndex(entry=>entry.page===target)
      if (ancestor!==-1) button.textContent='Apply to '+titles[target]+' →'
      button.onclick=()=>goto(target,s,ancestor!==-1?stack.slice(0,ancestor):[...stack,{page,s}])
    })
    function draw(active,save) {
      warning.hidden=true
      pending.clear()
      for (const input of fields) {
        const k=input.dataset.val
        input.removeAttribute('aria-invalid')
        if (input===active) continue
        if (input.type==='checkbox') input.checked=s[k]
        else if (input.value!==String(s[k])) input.value=s[k]
      }
      render(s,calc(s),change)
      if (save) {
        let ok
        if (parent) ok=!direct && write(ticket,{s,stack},true)
        else {
          ok=write(key,s)
          if (ticket && !direct && journey) write(ticket,{s,stack},true)
        }
        at('[data-saveinfo]').textContent=parent?(ok?'Trial in this tab':'Unsaved trial'):(ok?'Draft saved on this device':'Draft only in this tab')
      }
    }
    function change(patch,active) {
      const next=edit(s,patch)
      if (!checked(next)) return false
      s=next
      draw(active,true)
      return true
    }
    for (const field of fields) {
      const k=field.dataset.val
      const limit=limits[k]
      if (limit) {
        field.min=limit[0]
        field.max=limit[1]
        if (field.type!=='range') field.step=1/(limit[2]||1)
      }
      if (lengths[k]) field.maxLength=lengths[k]
      field.addEventListener('keydown',e=>{if(e.key==='Escape' && pending.size) draw(null,false)})
      field.addEventListener('input',()=>{
        const value=field.type==='checkbox'?field.checked:limit&&k!=='offer'?field.valueAsNumber:field.value
        pending.set(field,value)
        const invalid=[...pending].find(([input,v])=>!input.validity.valid || !valid(input.dataset.val,v))
        const patch=Object.fromEntries([...pending].map(([input,v])=>[input.dataset.val,v]))
        if (!invalid && change(patch,field)) return
        const problem=invalid?.[0]||field
        for (const input of pending.keys()) input.setAttribute('aria-invalid',String(input===problem))
        warning.firstElementChild.textContent='Results paused. '+(!invalid?'Allow at least one minute per plate.':
          problem.validationMessage || 'Enter a value from '+problem.min+' to '+problem.max+'.')
        warning.hidden=false
      })
    }
    function versions() {
      const rows=read('kept')
      return Array.isArray(rows)?rows.filter(x=>x&&typeof x.title==='string'&&checked(x.s)):[]
    }
    function list() {
      const container=at('[data-list]')
      container.replaceChildren()
      const rows=versions()
      rows.forEach(({title,s:stored},i)=>{
        const item=document.createElement('div')
        const r=calc(stored)
        item.className='ps-record'
        item.innerHTML='<div><strong></strong><p></p><span></span></div><button>Open</button><button>Remove</button>'
        item.querySelector('strong').textContent=title
        item.querySelector('p').textContent=stored.qty+' × '+stored.name+' · '+stored.material+' at '+money(stored.perKg)+'/kg · '+stored.grams+' g/plate · '+money(stored.printer)+' printer · '+stored.months+' mo · '+stored.weekly+' h/wk'
        item.querySelector('span').textContent=money(r.unit)+' each · '+duration(r.elapsed)+' elapsed · '+money(r.sales)+' order'
        const [open,remove]=item.querySelectorAll('button')
        open.onclick=()=>{change(stored);message('Opened '+title);window.scrollTo(0,0)}
        remove.onclick=()=>{
          if(!confirm('Remove “'+title+'” from this browser?'))return
          if (write('kept',versions().filter(x=>x.id!==rows[i].id))) list()
        }
        container.append(item)
      })
    }
    const name=at('input')
    at('[data-keep]').onclick=()=>{
      const title=name.value.trim()||[s.name,s.material,money(s.printer)].join(' · ')
      const row={s,title,id:Date.now()}
      if (!write('kept',[row,...versions()])) return message('Could not keep this version. Use Save file instead.')
      name.value=''
      list()
      message('Kept on this device. Open a version to try changes on a copy.')
    }
    at('[data-start]').onclick=()=>{change(defaults);message('Opened the planter example.');window.scrollTo(0,0)}
    at('[data-export]').onclick=()=>{
      const link=document.createElement('a')
      link.href=URL.createObjectURL(new Blob([JSON.stringify({printPlan:s},null,2)],{type:'application/json'}))
      link.download=(s.name.replace(/[^a-z0-9_-]+/gi,'-')||'3d')+'-print-plan.json'
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),10000)
    }
    const picker=at('[type=file]')
    at('[data-import]').onclick=()=>picker.click()
    picker.onchange=async()=>{
      const file=picker.files[0]
      if(!file)return
      picker.value=''
      try {
        if(file.size>64000)throw Error()
        const plan=checked(JSON.parse(await file.text()).printPlan)
        if(!plan)throw Error()
        change(plan)
        message('Opened '+file.name)
        window.scrollTo(0,0)
      } catch {message('Choose a print plan saved by one of these calculators. Your draft is unchanged.')}
    }
    window.addEventListener('storage',list)
    list()
    draw(null,Boolean(journey))
    if (journey && !parent && !direct) {
      try {history.replaceState(null,'',location.pathname+location.search)} catch {}
    }
    if (ticket && !journey) {
      const status=document.createElement('p')
      status.className='print-shelf'
      status.textContent='This trial is unavailable here. Open a saved print plan below to restore your numbers.'
      document.body.prepend(status)
    }
    if(!journey && read(key)) at('[data-saveinfo]').textContent='Draft on this device'
    return change
  }
  return {mount,edit,calc,payback,failureCost,defaults,money,duration,checked,copy}
})()
if (typeof module==='object') module.exports=PrintLab
