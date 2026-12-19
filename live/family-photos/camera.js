'use strict'
const el=id=>document.getElementById(id)
const {usd,duration,pricing,draft,comparePackages}=Portrait
const E=photoEvidence
const all=document.querySelectorAll.bind(document)
const fields=Array.from(all('.fields input,.fields select,#count,#region'))
const clean=(v,min,max)=>Math.min(max,Math.max(min,v))
let j={stage:0,offer:null}, r, held=null, previousComparison
const blank=fields.map(f=>f.value)
for(const [k,name] of Object.entries(E.names))el('region').add(new Option(name,k))

function getJob(){
 for(const f of fields){
   const id=f.id==='clientName'?'client':f.id
   if(f.type!=='number')j[id]=f.value
   else if(id==='hour'&&f.value==='')j[id]=null
   else j[id]=clean(Math.round(Number(f.value)*(id==='hour'?10:1))/(id==='hour'?10:1),+f.min,+f.max)
 }
}
function setJob(values){
 fields.forEach((f,i)=>f.value=values?values[f.id==='clientName'?'client':f.id]??blank[i]:blank[i])
 j={stage:values?.stage??0,offer:values?.offer??null,businessRegion:values?.businessRegion??values?.region??''}
 getJob()
 render()
}
const line=(x,y,z,t,color,w=1)=>'<path d="M'+x+' '+y+'L'+z+' '+t+'" stroke="'+color+'" stroke-width="'+w+'"/>'
function chart(){
 const x=v=>7+Math.min(1000,v)*.386
 const bins=Array(41).fill(0)
 r.whole.forEach(a=>bins[Math.min(40,Math.floor(a[1]/25))]++)
 const scale=31/Math.max(...bins,1)
 let graph=''
 bins.forEach((n,i)=>{if(n)graph+=line(x(i*25),40,x(i*25),40-n*scale,'#fff8',8)})
 for(let n=0;n<=1000;n+=200){
  graph+='<text x="'+x(n)+'" y="55" font-size="10" font-family="Condensed" fill="#fff" text-anchor="'+(!n?'start':n===1000?'end':'middle')+'">'+(n===1000?'1k+':n)+'</text>'
 }
 const at=x(r.price)
 el('graph').innerHTML=graph+line(5,41,395,41,'#fffa')+line(at,5,at,45,'#ff8945',2)+'<path fill="#ff8945" d="M'+at+' 10l-6 -8h12Z"/>'
}
function packageRow([state,price,from,city,minutes,images,included,fee,url,terms,note,high]){
 const a=document.createElement('a')
 a.href=url;a.target='_blank';a.rel='noopener noreferrer'
 const label=document.createElement('b')
 label.textContent=city+', '+state+' · '+(from?'from ':'')+usd(price)+(high?'–'+usd(high):'')
 const kind=included?(images?images+' digital photos':'digitals included'):fee?'sitting fee':'files unclear'
 const detail=document.createElement('small')
 detail.textContent=[terms,note].filter(Boolean).join(' · ')
 a.append(label,(minutes?minutes+' min':'Time unspecified')+' · '+kind,detail)
 return a
}
function sources(){
 const {region,shoot,count}=j
 const n=r.whole.length
 const local=E.names[region]||'US'
 el('useMarket').hidden=j.stage!==2||region===j.businessRegion||j.hour!==null
 el('useMarket').textContent='Use '+usd(r.market)+' for the five-hour example'
 el('marker').textContent='Set quote · '+usd(r.price)
 el('comparison').textContent='Your '+duration(shoot)+' shoot · '+count+(count===1?' edited file · ':' edited files · ')+usd(r.price)+'. Listings with both numbers come first, closest by length and photo count.'
 const key=[region,shoot,count].join('-')
 if(previousComparison===key)return
 previousComparison=key
 el('total').textContent=n+' packages · last bar $1k+'
 el('market').textContent=local+' · '+n+' with files'
 el('context').textContent='Median '+usd(r.market)+' among '+n+' '+local+' listings including digital photos.'+' Asking prices collected Dec 17, 2026, six pages per state and DC.'
 el('studios').replaceChildren(...comparePackages(j,r.whole).map(packageRow))
 el('studios').scrollTop=0
 const extra=r.pages.filter(a=>!a[6])
 el('others').textContent=extra.length+(extra.length===1?' sitting fee or unclear package':' sitting fees or unclear packages')
 el('others').parentElement.hidden=!extra.length
 el('separate').replaceChildren(...extra.map(packageRow))
}
function reference(container,url,name){
 const a=document.createElement('a')
 a.href=url.startsWith('https:')?url:'https://www.reddit.com/comments/'+url+'/'
 a.target='_blank';a.rel='noopener noreferrer';a.textContent=name
 el(container).append(a)
}
for(const [type,title] of [['plans','Considering'],['charges','Asking'],['was_paid','Paid'],['was_told','Advice']]){
 const h=document.createElement('h3')
 h.textContent=title
 el('posts').append(h)
 for(const post of E.posts.filter(a=>a.said===type)){
  reference('posts',post.id,usd(post.price)+(post.high?'–'+usd(post.high):'')+' '+post.note+' · '+post.month)
 }
}
for(const a of E.editing)reference('timing',a.source,a.value+(a.value_high?'–'+a.value_high:'')+'h · '+a.kind+' · '+a.note)

let portraitCount
function portrait(people){
 if(portraitCount===people)return
 portraitCount=people
 let group=''
 if(people>5){
  const cols=people<=7?people:Math.ceil(Math.sqrt(people*2.2))
  const rows=Math.ceil(people/cols)
  const width=Math.min(51,223/cols,136/(rows+1.3))
  const colors=['#d4553a','#448190','#db9d3d','#e5cf9a','#566295']
  for(let i=0;i<people;i++){
   const row=Math.floor(i/cols)
   const size=Math.min(cols,people-row*cols)
   const x=195+(i%cols-(size-1)/2)*width
   const y=288-(rows-row-1)*width*.8
   const skin=['#bc7652','#e5ac86','#995a3b'][i%3]
   const h=(i%3===2?.83:1)*(rows===1?1.49:1.05)
   group+='<g transform="translate('+x+' '+y+') scale('+width/35+' '+width*h/35+')"><ellipse cx="-10" cy="1" rx="19" ry="3" opacity=".22"/><path d="M-7 0v-28H7V0" stroke="#333d50" stroke-width="9" fill="none"/><path d="M-9 -46Q-16 -39 -14 -23M9 -46Q16 -40 15 -23" stroke="'+skin+'" stroke-width="5" stroke-linecap="round" fill="none"/><rect x="-11" y="-52" width="22" height="30" rx="6" fill="'+colors[i%5]+'"/><circle cy="-62" r="11" fill="'+skin+'"/><path d="M-11 -62a11 11 0 0 1 22 0Q3 -72 -11 -62" fill="#493124"/></g>'
  }
 }
 const hide=[['family',people>5],['mom',people<2],['baby',people<3],['child',people<4],['runner',people<5]].filter(a=>a[1]).map(([name])=>'--'+name+':none').join(';')
 const svg='<svg viewBox="-20 55 405 318" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="'+hide+'"><use href="sunset.svg#sceneroot" transform="translate(0 -7)"/>'+group+'</svg>'
 el('scene').innerHTML=svg
 el('proof').innerHTML=svg
 for(const frame of all('#film i'))frame.innerHTML=svg
}

function setPrice(p){
 j.offer=clean(Math.round(p),0,99999)
 render()
}
function drawRing(){
 let ticks=''
 const start=Math.floor(r.price/5)*5
 for(let q=Math.max(0,start-120);q<=start+120;q+=5){
  const pos='left:calc(50% + '+(q-r.price)*2.1+'px)'
  ticks+='<i style="'+pos+';height:'+(q%25===0?13:5)+'px"></i>'
  if(q%50===0)ticks+='<span style="'+pos+'">'+q+'</span>'
 }
 el('ticks').innerHTML=ticks
 const dial=el('price')
 dial.max=Math.max(1000,Math.ceil(r.price/500)*500)
 dial.value=el('spot').value=r.price
}
const dial=el('price')
let press
dial.addEventListener('pointerdown',e=>{
 e.preventDefault()
 dial.setPointerCapture(e.pointerId)
 press={x:e.clientX,p:r.price}
})
dial.addEventListener('pointermove',e=>{
 if(press&&dial.hasPointerCapture(e.pointerId))setPrice(Math.round((press.p+(press.x-e.clientX)/2.1)/5)*5)
})
dial.addEventListener('lostpointercapture',()=>press=null)
dial.oninput=()=>setPrice(+dial.value)
el('spot').oninput=()=>setPrice(+el('spot').value)
el('more').onclick=()=>setPrice(r.price+5)
el('less').onclick=()=>setPrice(r.price-5)
el('ask').oninput=e=>{if(e.target.value!=='')setPrice(Number(e.target.value))}
el('ask').onchange=el('ask').onblur=()=>el('ask').value=r.price
el('auto').onclick=()=>{j.offer=null;render()}

for(const f of fields){
 f.addEventListener('input',()=>{
  if(f.type==='number'&&f.id!=='hour'&&!f.value)return
  getJob();render()
 })
 f.addEventListener('change',()=>{
  getJob();if(f.type==='number')f.value=j[f.id]??''
  render()
 })
}
function stage(i){
 j.stage=i;if(i===2)j.businessRegion=j.region;render()
}
all('.stages button').forEach((b,i)=>b.onclick=()=>stage(i))
el('knob').onclick=()=>stage((j.stage+1)%3)
for(let n=5;n<=50;n+=5){
 const b=document.createElement('button')
 b.innerHTML='<i style="transform:scale('+(1+((n/5)%4)*.23)+');transform-origin:'+(n%3?58:77)+'% 60%"></i><span>'+n+'</span>'
 b.setAttribute('aria-label',n+' edited photos')
 b.onclick=()=>{el('count').value=n;getJob();render()}
 el('film').append(b)
}
function openDetails(which){
 const d=el(which); d.open=true; d.scrollIntoView({block:'start'})
}
el('party').onclick=el('spec').onclick=()=>{
 el('session').open=true
 el('gallery').scrollIntoView({block:'start'})
}
el('delivery').onclick=()=>{
 el('session').open=true
 el('gallery').scrollIntoView({block:'start'})
}
function evidence(id){
 el('rates').open=true
 el(id).scrollIntoView({block:'start'})
}
el('formula').onclick=()=>{el('session').open=true;el('cash').focus()}
el('basis').onclick=()=>evidence('beginner')
el('local').onclick=()=>evidence('packages')
el('useMarket').onclick=()=>{j.businessRegion=j.region;render();el('backToPrice').click()}
el('fullFee').onclick=()=>{el('gift').value=0;getJob();j.offer=held?r.full:null;render()}
el('expenses').onclick=()=>setPrice(r.expenses)
el('free').onclick=()=>setPrice(0)
el('resize').onclick=()=>{el('count').value=r.maxImages;getJob();render()}
el('backToPrice').onclick=()=>el('ask').scrollIntoView({block:'center'})
new IntersectionObserver(([entry])=>{
 el('quick').hidden=entry.boundingClientRect.bottom>0
}).observe(document.querySelector('.numbers'))
el('laborStrip').onclick=el('labor').onclick=()=>openDetails('time')
el('reset').onclick=()=>{
 held=null;memo.clear();setJob(null)
 try{localStorage.removeItem('portrait-session')}catch{}
 el('saved').textContent='Session cleared'
}
function hold(){
 held={job:{...j},price:r.price,minutes:r.minutes,full:r.full,rate:r.rate}
 j.offer=null
 render()
}
el('pin').onclick=()=>{
 if(!held)return hold()
 held=null
 if(r.price!==r.auto)j.offer=r.price
 render()
}
el('approve').onclick=hold
el('flat').onclick=()=>setPrice(held.price)
el('delta').onclick=()=>{j.offer=null;render()}
el('restore').onclick=()=>{if(held)setJob({...held.job,offer:null})}

function render(){
 r=pricing(j,E,held)
 const checking=j.offer!==null
 const diff=r.price-r.auto
 portrait(j.people)
 el('fileUnit').textContent=j.count===1?'file':'files'
 el('party').textContent=j.people+(j.people===1?' person':' people')+' ↓'
 el('spec').textContent=j.shoot+' min shoot ↓'
 el('files').textContent=j.count+' edited digital '+(j.count===1?'photo':'photos')
 el('deadline').textContent='Personal use · within '+j.days+(j.days===1?' day':' days')+' ↓'
 el('mode').textContent=checking?'Your price':held?'Updated quote':j.hour===null?'Example quote':'Your estimate'
 el('pay').textContent=usd(Math.round(100*r.hourly)/100)
 if(document.activeElement!==el('ask')) el('ask').value=r.price
 const n=String(r.price).length
 el('ask').style.width=(Math.max(n,3)+.2)+'ch'
 el('ask').style.fontSize=n>5?'32px':n>3?'clamp(36px,'+(n>=5?'9vw':'12vw')+','+(n>=5?'52px':'67px')+')':''
 const edit=j.count*j.edit
 const prep=j.prep+j.setup+2*j.drive
 const finish=edit+j.cull+j.send
 el('meter').innerHTML=[prep,j.shoot,finish].map(v=>'<i style="flex:'+v+'"></i>').join('')
 el('parts').innerHTML='<span>Prep & trip '+duration(prep)+'</span><span>Shoot '+duration(j.shoot)+'</span><span>Sort, edit, send '+duration(finish)+' ↓</span>'
 el('labor').textContent=duration(r.minutes)+' of work ↓'
 el('payLabel').textContent=usd(r.price-r.expenses)+' before tax'
 const deductions=[j.cash && usd(j.cash)+' travel',j.venue && usd(j.venue)+' venue'].filter(Boolean)
 el('formula').textContent=deductions.length?usd(r.price)+' − '+deductions.join(' − ')+' = '+usd(r.price-r.expenses)+' ↓':'Add travel or a venue fee ↓'
 const fit=r.maxImages!==null&&r.maxImages<j.count
 el('resize').hidden=!checking||!fit||r.maxImages<1
 el('resize').textContent='Fit '+Math.max(0,r.maxImages)+' edits at '+usd(r.rate)+'/h'
 let why='Target '+usd(r.rate)+'/h for '+duration(r.minutes)+(j.rush?' + '+usd(j.rush)+' rush':'')+'. '+(j.hour!==null?'':j.stage===2?usd(r.anchor)+' median among '+r.business.length+' '+(j.businessRegion||'US')+' packages.':j.stage===0?'A beginner considered $100 for 20 maternity photos for friends.':'A beginner asked $150 for graduation photos.')
 if(checking)why=(diff===0?'Matches the estimate.':usd(Math.abs(diff))+(diff<0?' under':' over')+' the '+usd(r.auto)+' estimate.')+(fit&&r.maxImages<1?' At '+usd(r.rate)+'/h, even one edit with a '+j.shoot+' min shoot needs '+usd(pricing({...j,count:1,offer:null,gift:0},E).full)+'.':'')
 else if(held)why='Original '+usd(held.price)+' with changes at '+usd(held.rate)+'/hour. Today’s estimate is '+usd(r.auto)+'.'
 else if(j.gift)why='You’re giving '+usd(r.full-r.price)+' of the '+usd(r.full)+' session price.'
 if(r.price<r.expenses)why='You cover '+usd(r.expenses-r.price)+' of expenses and give '+duration(r.minutes)+' of your time.'
 el('why').textContent=why
 el('basis').textContent='13 beginner posts ↓'
 el('local').textContent=(j.region?j.region+' · '+r.whole.length+' with files':'Compare by state')+' ↓'
 el('auto').textContent=held?'Use '+usd(r.onOriginal)+' with changes':'Use '+usd(r.auto)+' estimate'
 el('auto').hidden=!checking
 el('nowPrice').textContent=el('priceTag').textContent=usd(r.price)
 el('nowPay').textContent=el('pay').textContent+'/hr'
 el('knob').firstElementChild.style.transform='rotate('+((j.stage-1)*36)+'deg)'
 all('.stages button').forEach((b,i)=>b.setAttribute('aria-pressed',j.stage===i))
 all('#film button').forEach((b,i)=>b.setAttribute('aria-pressed',(i+1)*5<=j.count))
 const more=pricing({...j,count:j.count+5},E,held)
 el('trade').textContent=duration(j.edit*j.count)+' editing at '+j.edit+' min each. '+(j.count>1995?'': 'Five more add '+duration(j.edit*5)+(checking?' and leave '+usd(Math.round(more.hourly*100)/100)+'/hour at this price.':' and '+usd(more.price-r.price)+' to the estimate.'))
 el('pin').textContent=held?'Release saved quote':'Hold this quote to compare changes'
 el('restore').hidden=el('compare').hidden=!held
 if(held){
  const difference=r.price-held.price
  el('delta').textContent='Include changes · '+usd(r.onOriginal)
  el('flat').textContent='Keep '+usd(held.price)+' budget'
  el('card').hidden=held.job.place!==j.place||held.job.date!==j.date||held.job.people!==j.people||!['count','shoot','days'].some(k=>held.job[k]!==j[k])
  el('change').textContent=usd(held.price)+' for '+held.job.shoot+' min and '+held.job.count+' edits → '+usd(r.price)+' for '+j.shoot+' min and '+j.count+' edits. '+(difference===0?'Same price.':usd(Math.abs(difference))+(difference>0?' more.':' less.'))+' '+duration(held.minutes)+' → '+duration(r.minutes)+'.'
 }
 el('sessionTitle').textContent=j.people+(j.people===1?' person':' people')+' · '+j.count+' edits'
 el('hours').textContent=duration(r.minutes)
 el('hour').placeholder=String(+r.rate.toFixed(2))
 const max=Math.max(...r.work.map(a=>a[1]))
 el('ledger').innerHTML=r.work.map(([name,v])=>'<div>'+duration(v)+'<i style="height:'+v*44/max+'px;'+(name==='Shoot'?'background:#ff994e':'')+'"></i>'+name+'</div>').join('')
 el('fit').textContent=(j.people>5?'Allow time for each smaller group you’ll photograph. ':'')+(j.days<7?'Include any cost of moving other work in your rush premium. ':'')+(j.gift>0&&checking?'Your typed price overrides the discount. ':j.gift>0?'Full price '+usd(r.full)+' before your discount. ':'')+'Group size and deadline go in your reply. Add time or a rush fee here to change the estimate.'
 el('favor').hidden=j.who==='client'
 el('forWhom').textContent='What would you give '+({neighbor:'a neighbor',family:'family',friend:'a friend'}[j.who]||'')+'?'
 el('fullFee').textContent='Full fee · '+usd(r.full)
 el('expenses').textContent='Costs only · '+usd(r.expenses)
 el('give').textContent='At '+usd(r.price)+' you keep '+usd(r.price-r.expenses)+' for '+duration(r.minutes)+' of work.'+(r.price<r.full?' That gives up '+usd(r.full-r.price)+' of the full fee.':'')
 el('math').textContent=duration(r.minutes)+' × '+usd(r.rate)+'/hour'+(r.expenses?' + '+usd(r.expenses)+' expenses':'')+(j.rush?' + '+usd(j.rush)+' rush':'')+' → '+usd(r.full)+' rounded up to the nearest $5.'+(j.hour!==null?' Your target applies across experience levels.':' To get the example rate, take '+usd(r.anchor)+' for a five-hour session and allow $10 for travel.')
 el('pace').textContent='At '+j.edit+' min each you’ll spend '+duration(edit)+' editing. An extra minute per photo would take '+duration(j.count)+' more and leave '+usd((r.price-r.expenses)*60/(r.minutes+j.count))+'/hour at this price.'
 el('left').textContent=usd(r.keep)+' per session'
 const heldBack=r.price-r.expenses-r.keep
 el('income').textContent=(heldBack?'Set aside '+usd(heldBack)+' for tax per session. ':'')+usd(r.keep/r.hours)+'/hour for '+duration(r.minutes)+' of work. '+j.jobs+(j.jobs===1?' booking':' bookings')+' a week pays '+usd(r.weekly)+'.'+(j.weeks>1?' Over '+j.weeks+' booked weeks that’s '+usd(r.yearly)+'.':'')
 sources();drawRing();chart()
 if (ready) saveSession()
}
const memo=new Map()
let key='',invoice=false
function openPrint(bill,card=false){
 invoice=bill
 const text=card?Portrait.rateCard(held,{job:j,price:r.price}):draft(j,r,held,bill)
 key=text
 el('label').textContent=bill?'Invoice':card?'Two options':'Your reply'
 el('stamp').textContent=card?'':usd(r.price)
 el('copy').textContent=bill?'Copy invoice':'Copy reply'
 el('reply').value=memo.get(key)??text
 el('copyState').textContent='Edit the wording before you copy.'
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)el('glass').animate([{opacity:1},{opacity:.02},{opacity:1}],{duration:280})
 el('print').showModal()
}
el('release').onclick=el('quickReply').onclick=el('review').onclick=()=>openPrint(false)
el('invoice').onclick=()=>openPrint(true)
el('card').onclick=()=>openPrint(false,true)
el('reply').oninput=()=>{memo.delete(key);memo.set(key,el('reply').value);saveSession(); el('copyState').textContent='Edited for this version.'}
el('close').onclick=()=>el('print').close()
el('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(el('reply').value);el('copyState').textContent='Copied.'}
 catch{el('reply').select();el('copyState').textContent='Selected. Use Copy to finish.'}
}
el('save').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([el('reply').value],{type:'text/plain;charset=utf-8'}))
 a.download='family-photos-'+(invoice?'invoice':'quote')+'.txt'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
el('printBtn').onclick=()=>{
 el('receipt').textContent=el('reply').value
 el('print').close()
 window.print()
}

let ready=false
function saveSession(){
 try{
  localStorage.setItem('portrait-session',JSON.stringify({j,held,notes:[...memo].slice(-6)}))
  el('saved').textContent='Saved here. Start over clears this copy.'
 }catch{el('saved').textContent='Saving unavailable. Save the reply as text.'}
}
try{
 const saved=JSON.parse(localStorage.getItem('portrait-session'))
 if(saved){
  held=saved.held
  setJob(saved.j)
  for(const [k,v] of saved.notes)memo.set(k,v)
  el('saved').textContent='Session restored. Changes save in this browser.'
 }else setJob(null)
}catch{held=null;setJob(null)}
ready=true
