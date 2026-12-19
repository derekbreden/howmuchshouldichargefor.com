'use strict'
;(() => {
  const {money, duration, calc}=PrintLab
  const get=id=>document.getElementById(id)
  const put=(id,v)=>{get(id).textContent=v}
  const materials=[
    ['PLA',22.99,'#f28a50','#ffcc91','#a74b1a'],
    ['PETG',18,'#4ac3c8','#b4f4f1','#257685'],
    ['Silk PLA',29,'#d9aa48','#fff7b4','#925a2b'],
    ['TPU',34,'#b79dea','#f7dbff','#67588f']
  ]
  const machines=[['Paid off',0],['Mini',225],['Desktop',400],['Enclosed',900]]
  const each=(n,word)=>n.toLocaleString('en-US')+' '+word+(n===1?'':'s')
  const colors=['#df7141','#f2bd52','#37988a','#304f6c','#88729d']
  const swatches=materials.map(([name,price,color])=>{
    const button=document.createElement('button')
    button.dataset.fil=name
    button.style.setProperty('--chip',color)
    button.innerHTML=name+'<small>'+money(price)+'</small>'
    button.onclick=()=>change({material:name,perKg:price})
    get('materials').append(button)
    return button
  })
  const printers=machines.map(([name,price],i)=>{
    const button=document.createElement('button')
    const frame=i===1?'M10 47V6H42':'M7 47V6H47V47'
    button.innerHTML=`<svg aria-hidden="true" viewBox="0 0 54 54" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linejoin="round">
      <path d="${frame}" fill="${i===3?'#b5d6c7':'none'}"/><path d="M7 17H46M3 48H51M11 42H43"/>
      <path fill="#f9f7ef" d="M20 13H32V21L26 26L20 21Z"/>
      <path fill="#eb8658" d="M19 41L16 29H37L34 41Z"/>
      ${i===3?'<path d="M42 24V33M10 11H40" stroke-width="1.4"/>':''}
      ${!i?'<circle cx="40" cy="15" r="12" fill="#145648"/><path d="M34 15L38 19L46 10" stroke="white"/>':''}
    </svg><span>${name}<small>$${price}</small><b></b></span>`
    button.onclick=()=>change({printer:price})
    get('printers').append(button)
    return button
  })
  const lines=['Filament','Electricity','Printer recovery','Hands-on work','Extras & lost earnings'].map((text,i)=>{
    const line=document.createElement('div')
    line.className='line'
    line.style.setProperty('--color',colors[i])
    line.innerHTML='<i></i><span>'+text+'</span><strong></strong>'
    get('lines').append(line)
    return line
  })
  let origin, selecting=false
  const shortMoney=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',maximumSignificantDigits:3})
  function grid(s,r,plan) {
    get('map').hidden=s.basis==='offer'
    if (get('map').hidden) return
    const cents=Math.round(s.price*100)
    const operating=Math.round(r.operating*100)
    const equipment=Math.round(plan.active*s.printer*100)
    const remaining=plan.balance
    put('horizon','After '+each(s.months,'month')+' of these orders, including the cost of '+each(plan.active,'printer')+' at '+money(s.printer)+' each.')
    put('outcome',money(Math.abs(remaining))+(remaining<0?' short':' left over'))
    const canMake=Math.min(plan.capacity,plan.demand)
    const needed=canMake ? Math.ceil((operating*canMake+equipment)/(canMake*s.qty))/100 : 0
    put('minimum',canMake?'To cover it at '+each(s.monthly,'order')+' a month, charge at least '+money(needed)+' each.' : 'One order needs more hours than you have.')
    if(plan.capacity<plan.demand)put('minimum','You have hours for '+each(plan.capacity,'order')+' across '+each(s.months,'month')+'.')
    const tryMinimum=get('tryMinimum')
    tryMinimum.hidden=plan.capacity<plan.demand || needed>1000000 || needed===s.price
    tryMinimum.textContent='Try '+money(needed)+' each'
    tryMinimum.onclick=()=>change({price:needed})
    if (!selecting) origin={price:Math.max(0,Math.min(99999600,cents-200)),monthly:Math.max(1,Math.min(9996,s.monthly-2))}
    const table=get('grid')
    const focused=table.contains(document.activeElement)
    table.replaceChildren()
    function heading(text) {
      const node=document.createElement('b')
      node.textContent=text
      table.append(node)
    }
    heading('↓ / →')
    const prices=Array.from({length:5},(_,i)=>origin.price+i*100)
    prices.forEach(p=>heading('$'+Number((p/100).toFixed(2))))
    for(let i=0;i<5;i++){
      const n=origin.monthly+i
      heading(n)
      for(const price of prices){
        const cell=document.createElement('button')
        const fits=n*s.months<=plan.capacity
        const delta=((price*s.qty-operating)*n*s.months-equipment)/100
        const selected=n===s.monthly && price===cents
        cell.textContent=!fits?'—':delta===0?'$0':Math.abs(delta)<.5?(delta<0?'−<1':'+<1'):(delta>0?'+':'−')+shortMoney.format(Math.abs(delta))
        cell.disabled=!fits
        cell.className=delta<0?'loss':'gain'
        cell.setAttribute('aria-pressed',selected)
        cell.title=each(n,'order')+' a month at '+money(price/100)+' each · '+(fits?money(delta)+' after equipment':'Not enough printer hours')
        cell.setAttribute('aria-label',cell.title)
        cell.onclick=()=>{
          selecting=true
          change({price:price/100,monthly:n})
          selecting=false
        }
        table.append(cell)
        if(focused && selected)cell.focus({preventScroll:true})
      }
    }
    get('center').onclick=()=>grid(s,r,plan)
  }
  function render(s,r) {
    put('example',r.example?'Planter example':'Your slice')
    const selected=materials.findIndex(([name])=>name===s.material)
    const color=materials[selected]||['',0,'#a1b0be','#fff','#51606b']
    ;['--thread','--shine','--shade'].forEach((name,i)=>document.body.style.setProperty(name,color[i+2]))
    swatches.forEach((btn,i)=>btn.setAttribute('aria-pressed',i===selected && s.perKg===materials[i][1]))
    put('stamp',s.material.slice(0,6))
    put('filament',money(s.grams*s.perKg/1000))
    put('usage','of '+(s.material||'filament')+' per plate')
    put('plan',each(s.qty,'piece')+' · '+s.pieces+' per plate · Edit batch')
    put('unit',money(r.unit))
    lines[2].querySelector('span').textContent=s.printer?'Printer at '+s.weekly+' h/week for '+s.months+' mo':'Printer paid off'
    put('piece',s.name)
    const amounts=[r.filament,r.power,r.machine,r.labor,s.other+r.reserve]
    const pieces=s.qty>1
    const strip=document.querySelector('.strip').children
    put('split',money((r.cost-r.labor)/s.qty)+' before pay'+(s.labor?'\n+ '+money(r.labor/s.qty)+' for your time':'\nYour pay excluded'))
    const retry=get('retry')
    retry.hidden=s.extra>=50
    retry.textContent='Add a failed plate · +'+money(calc({...s,extra:s.extra+1}).cost-r.cost)+' per order'
    retry.onclick=()=>change({extra:s.extra+1})
    const risk=PrintLab.failureCost(s,r)
    put('failPct',s.failure+'%')
    put('expected',money(risk.unit)+' per piece on average · '+Number(risk.failed.toFixed(2)).toLocaleString('en-US')+' failed plates per order.')
    const result=[]
    lines.forEach((line,i)=>{
      strip[i].style.setProperty('--color',colors[i])
      strip[i].style.width=(r.cost ? amounts[i]/r.cost*100 : 0)+'%'
      line.hidden=(i===4 && !amounts[i]) || (i===3 && !s.labor)
      line.lastElementChild.textContent=money(amounts[i]/s.qty)
      if (!line.hidden) result.push(line.querySelector('span').textContent+' '+line.lastElementChild.textContent)
    })
    get('rounding').hidden=amounts.reduce((n,a)=>n+Math.round(a*100/s.qty),0)===Math.round(r.unit*100) && Math.round(r.cost*100)===Math.round(r.unit*100)*s.qty
    put('total','Whole order · '+each(s.qty,'piece'))
    const sum=document.createElement('b')
    sum.textContent=money(r.cost)
    get('total').append(sum)
    put('runs',each(r.runs,'full plate')+' · '+Number(r.totalGrams.toFixed(2)).toLocaleString('en-US')+' g · '+duration(r.totalMinutes)+' of printing'+(s.extra?' including '+s.extra+' extra':'')+(r.surplus?' · '+r.surplus+' spare':''))
    put('hands',duration(r.hands)+' at '+money(s.wage)+'/h')
    put('rate',money(r.rate)+'/print hour')
    put('week',s.weekly+' h')
    put('period',s.months+' mo')
    printers.forEach((btn,i)=>{
      btn.setAttribute('aria-pressed',s.printer===machines[i][1])
      btn.querySelector('b').textContent=money(calc({...s,printer:machines[i][1]}).unit)
    })
    put('spread','Cost per piece with each example printer, using the same slice and power draw. '+(s.printer?
      'At '+s.weekly+' h/week for '+s.months+' months, spread '+money(s.printer)+' over '+Math.round(s.weekly*52*s.months/12).toLocaleString('en-US')+' printing hours per machine.':'No purchase cost left to recover.'))
    const offer=s.basis==='offer'
    get('offerRow').hidden=!offer
    get('sellRow').hidden=offer
    put('bid','Testing a buyer’s offer of '+money(r.sales)+' for '+each(s.qty,'piece')+'.')
    if (document.activeElement!==get('sale')) get('sale').max=Math.max(40,Math.ceil(s.price))
    get('sale').value=s.price
    const plan=PrintLab.payback(s,r)
    const {available,active,orders:count,payoff,balance,capacity,demand,budget}=plan
    grid(s,r,plan)
    put('goal',money(Math.abs(balance))+(balance<0?' short':' left')+' after '+each(s.months,'month')+' at '+each(s.monthly,'order')+'/month'+(capacity<demand?' requested':''))
    get('goal').classList.toggle('miss',balance<0)
    const canMake=Math.min(capacity,demand)
    put('budget',(capacity<demand?'Only '+each(capacity,'order')+' fit in your printing hours. ':'')+
      (budget<=0?'Nothing left for the printer.':each(canMake,'order')+' in '+each(s.months,'month')+' could cover '+money(budget)+' of equipment'+(s.printer?' · '+money(Math.abs(budget-s.printer*active))+(budget>=s.printer*active?' above the purchase price.':' still to recover.'):'.')))
    const job=pieces?'order':'sale'
    put('orders',!s.printer?'Printer paid off':count?each(count,job)+(active>1?' to pay off '+each(active,'printer'):' to pay it off'):'No payback at this price')
    put('margin',money(r.sales)+' in sales, less '+money(r.operating)+' for materials, power'+(s.labor?', your time':'')+(s.other+r.reserve?', extras and lost work':'')+'. '+(available<0?money(-available)+' short before the printer.':money(available)+' left per '+job+' before printer recovery.'))
    put('target',count&&s.printer?
      'About '+each(payoff,'month')+' at '+each(s.monthly,'order')+' a month, limited to '+s.weekly+' print hours a week per machine.':
      'Your cost including printer recovery is '+money(r.cost)+' per order.')
    get('copyCost').onclick=()=>PrintLab.copy([
      (s.name||'Print')+' · '+each(s.qty,'piece')+' in '+s.material,
      get('runs').textContent,
      'Per piece in USD',...result,'Cost per piece '+money(r.unit),'Whole order '+money(r.cost),
      'Filament '+money(s.perKg)+'/kg · Printer '+money(s.printer)+' over '+s.months+' months at '+s.weekly+' h/week',
      s.labor?'Hands-on work per order '+get('hands').textContent:'Hands-on work excluded'
    ].join('\n'),get('copyCost'))
  }
  const change=PrintLab.mount('cost',render)
  for (const [trigger,id] of [['compare','experiments'],['comparePrinters','machines'],['payback','payoff']]) {
    get(trigger).onclick=()=>{
      const target=get(id)
      target.tabIndex=-1
      target.focus({preventScroll:true})
      target.scrollIntoView()
    }
  }
  get('keep').onclick=()=>{
    document.querySelector('[data-keep]').click()
    get('compare').textContent=document.querySelector('[data-msg]').textContent.startsWith('Kept')?'Compare saved setups ↓':'Check save options ↓'
  }
  get('sale').oninput=e=>change({price:e.target.valueAsNumber})
  get('unbid').onclick=()=>change({basis:'piece'})
})()
