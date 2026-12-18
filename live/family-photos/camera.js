'use strict'
const el=id=>document.getElementById(id)
const {usd,duration,pricing,draft}=Portrait
const E=photoEvidence
const all=document.querySelectorAll.bind(document)
const fields=Array.from(all('.fields input,.fields select:not(#where),#count,#region'))
const clean=(v,min,max)=>Math.min(max,Math.max(min,v))
let j={stage:0,offer:null}, r, held=null, previousRegion
const blank=fields.map(f=>f.value)
for(const [k,name] of Object.entries(E.names))el('region').add(new Option(name,k))
el('where').innerHTML=el('region').innerHTML

function getJob(){
 for(const f of fields){
   const id=f.id==='clientName'?'client':f.id
   if(f.type!=='number')j[id]=f.value
   else if(id==='hour'&&f.value==='')j[id]=null
   else j[id]=clean(Math.round(Number(f.value)*(id==='hour'?10:1))/(id==='hour'?10:1),+f.min,+f.max)
 }
}
function setJob(values){
 fields.forEach((f,i)=>f.value=values?values[f.id==='clientName'?'client':f.id]??'':blank[i])
 j={stage:values?.stage??0,offer:values?.offer??null}
 getJob()
 render()
}
const line=(x,y,z,t,color,w=1)=>'<path d="M'+x+' '+y+'L'+z+' '+t+'" stroke="'+color+'" stroke-width="'+w+'"/>'
function chart(){
 const x=v=>7+Math.min(1000,v)*.386
 const bins=Array(41).fill(0)
 r.pages.forEach(a=>bins[Math.min(40,Math.floor(a[1]/25))]++)
 const scale=31/Math.max(...bins,1)
 let graph=''
 bins.forEach((n,i)=>{if(n)graph+=line(x(i*25),40,x(i*25),40-n*scale,'#fff8',8)})
 const stack={}
 for(const {price} of E.posts){
  stack[price]=(stack[price]||0)+1
  graph+='<circle cx="'+x(price)+'" cy="'+(42-6*stack[price])+'" r="2.6" fill="white"/>'
 }
 for(let n=0;n<=1000;n+=200){
  graph+='<text x="'+x(n)+'" y="55" font-size="10" font-family="Condensed" fill="#fff" text-anchor="'+(!n?'start':n===1000?'end':'middle')+'">'+(n===1000?'1k+':n)+'</text>'
 }
 const at=x(r.price)
 el('graph').innerHTML=graph+line(5,41,395,41,'#fffa')+line(at,5,at,45,'#ff8945',2)+'<path fill="#ff8945" d="M'+at+' 10l-6 -8h12Z"/>'
}
function sources(){
 if(j.region===previousRegion)return
 previousRegion=j.region
 el('where').value=j.region
 el('total').textContent=r.pages.length+' price pages'
 el('market').textContent=r.whole.length+' with files'
 const local=j.region?E.names[j.region]:'the US'
 el('context').textContent=(r.whole.length?'The middle price among '+r.whole.length+' packages with digital photos in '+local+' is '+usd(r.market)+'.':'No complete digital packages here. We used the US middle price of '+usd(r.market)+'.')+' Use these as comparisons, especially when your job is shorter or larger.'
 const refs=r.pages.slice().sort((a,b)=>a[1]-b[1]).map(([state,price,from,city,minutes,images,included,fee,url])=>{
  const a=document.createElement('a')
  a.href=url;a.target='_blank';a.rel='noopener noreferrer'
  a.textContent=[city+', '+state,(from?'from ':'')+usd(price),minutes?minutes+' min':'',included?images?images+' images':'files included':fee?'sitting only':'files unclear'].filter(Boolean).join(' · ')
  return a
 })
 el('studios').replaceChildren(...refs)
}
function reference(container,url,name){
 const a=document.createElement('a')
 a.href=url.startsWith('https:')?url:'https://www.reddit.com/comments/'+url+'/'
 a.target='_blank';a.rel='noopener noreferrer';a.textContent=name
 el(container).append(a)
}
for(const post of E.posts)reference('posts',post.id,usd(post.price)+' · '+post.said.replaceAll('_',' '))
E.work.sources.forEach((u,i)=>reference('timing',u,'Account '+(i+1)))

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
el('where').onchange=e=>{el('region').value=e.target.value;getJob();render()}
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
 j.stage=i;j.offer=null
 el('hour').value='';getJob();render()
}
all('.stages button').forEach((b,i)=>b.onclick=()=>stage(i))
el('knob').onclick=()=>stage((j.stage+1)%3)
for(let n=5;n<=50;n+=5){
 const b=document.createElement('button')
 b.innerHTML='<img alt="" src="sunset.svg" style="transform:scale('+(1+((n/5)%4)*.23)+');transform-origin:'+(n%3?58:77)+'% 60%"><span>'+n+'</span>'
 b.setAttribute('aria-label',n+' edited photos')
 b.onclick=()=>{el('count').value=n;getJob();render()}
 el('film').append(b)
}
function openDetails(which){
 const d=el(which); d.open=true; d.scrollIntoView({block:'start'})
}
el('spec').onclick=()=>{
 el('session').open=true
 el('gallery').scrollIntoView({block:'start'})
}
el('backToPrice').onclick=()=>el('ask').scrollIntoView({block:'center'})
new IntersectionObserver(([entry])=>{
 el('quick').hidden=entry.boundingClientRect.bottom>0
}).observe(document.querySelector('.numbers'))
el('labor').onclick=()=>openDetails('time')
el('reset').onclick=()=>{
 held=null;setJob(null);memo.clear()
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
 const gap=r.price-r.full
 const light=r.price<j.cash?'Out of pocket':gap===0?'On target':gap<0?'Below target':'Above target'
 el('light').textContent=light
 el('light').style.setProperty('--signal',gap===0?'#dcffad':gap<0?'#8ac1f8':'#ffe09c')
 el('spec').textContent=j.shoot+' min · '+j.count+' edits ↓'
 const ev=clean((r.price-r.full)/Math.max(r.full,20),-.8,1.5)
 el('scene').style.filter='brightness('+(1+.69*ev)+') saturate('+(1-.43*Math.abs(ev))+')'
 el('mode').textContent=checking?'Your price':'Session estimate'
 el('pay').textContent=usd(Math.round(100*r.hourly)/100)
 if(document.activeElement!==el('ask')) el('ask').value=r.price
 const n=String(r.price).length
 el('ask').style.width=(Math.max(n,3)+.2)+'ch'
 el('ask').style.fontSize=n>5?'32px':n>3?'clamp(36px,'+(n>=5?'9vw':'12vw')+','+(n>=5?'52px':'67px')+')':''
 el('meter').innerHTML=r.work.map(([name,v])=>'<i title="'+name+'" style="flex:'+v+';background:'+(name==='Shoot'?'#ff994e':name==='Edit'?'#eae8d8':'#a5a69e')+'"></i>').join('')
 el('labor').textContent=duration(r.minutes)+' of work ↓'
 el('why').textContent=checking?
   (diff===0?'At your estimate.':usd(Math.abs(diff))+(diff<0?' under':' over')+' the '+usd(r.auto)+' estimate.')+' '+(r.price<j.cash?'Costs alone exceed that price.':r.maxImages!==null&&r.maxImages<j.count?(r.maxImages<1?'Try a shorter shoot.':'Room for '+r.maxImages+' edits at your target.'):''):
   (j.stage===2?'Based on packages with files.':j.hour===null?(j.stage===0?'Based on the middle of 13 beginner examples.':'Based on the upper quarter of 13 beginner examples.'):'Using your hourly target.')+' '+duration(j.shoot)+' shooting, '+duration(r.minutes-j.shoot)+' behind the scenes.'
 if(r.price<j.cash)el('why').textContent='You cover '+usd(j.cash-r.price)+' of expenses and give '+duration(r.minutes)+' of your time.'
 else if(held&&!checking)el('why').textContent='Original '+usd(held.price)+' plus changes at '+usd(held.rate)+'/hour. The full estimate today is '+usd(r.auto)+'.'
 else if(j.gift>0&&!checking)el('why').textContent='You’re giving '+usd(r.full-r.price)+' of the '+usd(r.full)+' session price.'
 else if(!checking&&j.hour!==null)el('why').textContent='Your '+usd(j.hour)+'/hour target over '+duration(r.minutes)+' plus costs and any rush premium.'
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
  el('change').textContent=usd(held.price)+' for '+held.job.count+' edits → '+usd(r.price)+' for '+j.count+'. '+(difference===0?'Same price.':usd(Math.abs(difference))+(difference>0?' more.':' less.'))+' '+duration(held.minutes)+' → '+duration(r.minutes)+'.'
 }
 el('sessionTitle').textContent=j.people+(j.people===1?' person':' people')+' · '+j.count+' edits'
 el('hours').textContent=duration(r.minutes)
 el('hour').placeholder=String(+r.rate.toFixed(2))
 const max=Math.max(...r.work.map(a=>a[1]))
 el('ledger').innerHTML=r.work.map(([name,v])=>'<div>'+duration(v)+'<i style="height:'+v*44/max+'px;'+(name==='Shoot'?'background:#ff994e':'')+'"></i>'+name+'</div>').join('')
 el('fit').textContent=(j.people>5?'For a larger group, add time for each grouping to your shoot and sorting. ':'')+(j.days<7?'For a short turnaround, include the cost of moving other work. ':'')+(j.gift>0&&checking?'Your typed price overrides the discount. ':j.gift>0?'Full price '+usd(r.full)+'. Discount requested '+usd(j.gift)+'. ':j.who!=='client'?'Set a discount to see what you’d give away. ':'')+'Group size and deadline appear in the reply. Adjust time and rush premium yourself.'
 el('math').textContent=duration(r.minutes)+' × '+usd(r.rate)+'/hour + '+usd(j.cash)+' expenses + '+usd(j.rush)+' rush, rounded up to $5 = '+usd(r.full)+'. '+(j.hour!==null?'Your own hourly target replaces the starting rate.':'The starting rate spreads '+usd(r.anchor)+' minus $10 of example costs over a five-hour job.')+' Hourly pay includes any rush premium and excludes expenses.'
 sources();drawRing();chart()
}
const memo=new Map()
let key='',invoice=false
function openPrint(bill){
 invoice=bill
 const text=draft(j,r,held,bill)
 key=text
 el('label').textContent=bill?'Invoice':'Your reply'
 el('stamp').textContent=usd(r.price)
 el('copy').textContent=bill?'Copy invoice':'Copy reply'
 el('reply').value=memo.get(key)??text
 el('copyState').textContent='Edit the wording before you copy.'
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)el('glass').animate([{opacity:1},{opacity:.02},{opacity:1}],{duration:280})
 el('print').showModal()
}
el('release').onclick=el('quickReply').onclick=el('review').onclick=()=>openPrint(false)
el('invoice').onclick=()=>openPrint(true)
el('reply').oninput=()=>{memo.set(key,el('reply').value); el('copyState').textContent='Edited for this version.'}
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

el('saveJob').onclick=()=>{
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
  el('saved').textContent='Session loaded. Save to keep changes.'
 }else setJob(null)
}catch{held=null;setJob(null)}
