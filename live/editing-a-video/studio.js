'use strict';

const $ = id => document.getElementById(id);
const {calculate, formats, label, units, time, length: runtime} = Cut;
const key = 'video-edit-quote.v1';
const steps = {
  speed: ['Review speed (×)', 0.25, 8, 'Playback speed for one pass'],
  setup: ['Set up (min)', 0, 6000, 'Ingest, sort, plan'],
  assembly: ['Cut (min per final min)', 0, 6000, 'Select shots and set the pace'],
  finishing: ['Finish (min)', 0, 6000, 'Mix, balance, check and export'],
  reframe: ['Extra format (min each)', 0, 6000, 'Reposition shots and graphics'],
  trimming: ['Vertical edit (min each)', 0, 6000, 'Resequence and export a short'],
  subtitling: ['Captions (min per min)', 0, 6000, 'Transcribe, time and check'],
  revision: ['Revision (min per round)', 0, 6000, 'Apply one batch of notes'],
  packaging: ['Handoff (min)', 0, 6000, 'Collect media and relink']
};
const presets = {
  promo: {},
  social: {raw:15,duration:30,format:'9:16',captions:true,deadline:3},
  youtube: {raw:80,duration:600,rounds:2,finishing:60,revision:45,deadline:7},
  interview: {raw:120,duration:1200,captions:true,count:3,short:30,finishing:90,revision:60,deadline:10}
};
const fresh = id => ({...Cut.initial, ...presets[id],preset:id,changed:false});
let state = fresh('promo'), draft = null, original = '', firstLoad = true, saved = true;
try {
  const existing = JSON.parse(localStorage.getItem(key));
  if (existing && presets[existing.state?.preset]) {
    state = {...state,...existing.state};
    if(existing.state.exampleRate===undefined)state.exampleRate=!state.changed && state.rate===Cut.initial.rate;
    if(state.agreed && !state.agreed.scope) {
      const fixed = state.price ?? state.agreed.total/100;
      state.agreed = Cut.agreement({...state,agreed:null,price:fixed});
      state.price = null;
    }
    draft = existing.draft;
    original = existing.original;
  }
} catch { saved = false; }
let result;
const ranges = {raw:[90,180,360,720,1440],cut:[90,180,300,600,900,1800,3600,7200,21600]};
const money = val => new Intl.NumberFormat('en-US', {
  style:'currency',currency:state.currency,maximumFractionDigits:2,
  minimumFractionDigits:val%100?2:0
}).format(val/100);

function scenery(i,prefix) {
  const palette = [
    ['#65579e','#ffac72','#ffd97c','#b56974','#543d6a','#251f47'],
    ['#e65e4a','#ffb75d','#ffeb99','#ab5243','#702f4c','#2e1d39'],
    ['#7fc9bc','#ffddb0','#fdf2c0','#598f91','#285d64','#133943'],
    ['#ffa06c','#ffc979','#ffe890','#dd7558','#864559','#472846'],
    ['#5db6c1','#f9df9d','#ffefb6','#6f909e','#30566a','#112e42'],
    ['#d85a77','#ffc684','#ffe8a3','#b8646e','#643451','#291f3f'],
    ['#6c79bb','#f69d88','#ffe8ab','#915476','#573f74','#2d264e']
  ][i];
  const [sky,haze,light,hill,ridge,shade] = palette;
  const id = prefix+i;
  let trees='';
  for(let n=0;n<18;n++) {
    const x = -5+n*11, y=85 + 9*Math.sin(i+n*.43);
    trees += '<path fill="'+ridge+'" transform="translate('+x+' '+y+') scale('+(0.3+0.7*Math.cos(n*5)**2)+')" d="M-8 0l5-10h-3l4-8h-2l4-10 4 10h-2l4 8H3l5 10Z"/>';
  }
  const rider='<g stroke="#151a29" stroke-width="2" fill="none"><circle cx="-17" cy="-11" r="11"/><circle cx="17" cy="-11" r="11"/><path stroke="#f1b452" d="M-17 -11H0l10-14 7 14M-17 -11l12-11 5 11-6-15m1 3h14"/><path d="M10 -25l5-3m-25 2h7"/><path d="M-6 -26l11 6-4 8m-6-14-6 10 9 8" stroke-width="4"/><path d="M-6 -27l7-13L9 -36 3-25Z" fill="#ef4d36" stroke="#f44831"/><circle cx="8" cy="-41" r="4" fill="#14202f"/><path d="M5 -37l5 7 5 2" stroke-width="3"/></g>';
  const cyclist= [1,2,4,5].includes(i);
  return '<svg viewBox="0 0 180 116" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+
    '<defs><linearGradient id="'+id+'" x1="0" y1="0" x2="0" y2="1"><stop stop-color="'+sky+'"/><stop offset=".64" stop-color="'+haze+'"/></linearGradient></defs>'+
    '<rect width="180" height="116" fill="url(#'+id+')"/>'+
    '<circle fill="'+light+'" cx="'+[91,106,69,97,101,68,88][i]+'" cy="'+(37+(i%3)*5)+'" r="'+(17+i%4*3)+'"/>'+
    '<path d="M0 32h47l19 2H6ZM128 21l20-2h32v2ZM71 12h36l12 1H92Z" opacity=".45" fill="'+light+'"/>'+
    '<g transform="'+(i%2?'translate(180 0) scale(-1 1)':'')+'">'+
    '<path fill="'+hill+'" d="M0 43l10 6 21-16 12 5 10-4 26 25 12-6 15 5 18-19 17 7 29-18 15 9v81H0Z"/>'+
    '<path fill="'+light+'" opacity=".5" d="M14 47l17-14 12 5 10-4 13 13-13-8-13 9 3-6-10-5Z"/>'+
    '<path fill="'+ridge+'" d="M0 47Q23 54 41 62T96 72Q136 49 180 46V116H0Z"/>'+
    '<path fill="'+hill+'" d="M0 63Q80 93 113 73T180 57V116H0Z"/>'+
    '<path fill="'+haze+'" opacity=".7" d="M53 79Q111 79 141 73L98 81l13 3-55 3 34-5Z"/>'+
    trees+'</g>'+
    '<path fill="'+shade+'" d="M0 76Q43 85 86 91T180 78V116H0Z"/>'+
    '<path fill="'+hill+'" d="M0 96L180 91V102L0 106Z"/>'+
    '<path stroke="'+light+'" stroke-width="1.5" stroke-dasharray="16 9" d="M0 102L180 97"/>'+
    (cyclist?'<g transform="translate('+[0,91,104,0,86,93][i]+' 98) scale('+[1,1.5,.86,1,1.05,1.8][i]+')">'+rider+'</g>':
      '<path stroke="'+shade+'" fill="none" stroke-width="1.5" d="M62 20q5-1 7 3 3-4 8-4M95 28q3 0 5 2 2-3 7-3"/>')+
    '</svg>';
}

$('sourceArt').innerHTML=[0,1,2,3,4,5,6].map(i=>scenery(i,'raw')).join('');
$('masterArt').innerHTML=[1,0,4,2,5].map(i=>scenery(i,'cut')).join('');
$('wave').innerHTML='<svg viewBox="0 0 900 36" preserveAspectRatio="none">'+Array.from({length:300},(_,i)=>{
  const h=3+Math.abs(30*Math.cos(i*2.7)*Math.sin(i*.11)*Math.cos(i*.023));
  return '<rect x="'+3*i+'" y="'+(18-h/2)+'" width="2" height="'+h+'"/>';
}).join('')+'</svg>';

$('timings').innerHTML = Object.entries(steps).map(([id,[name,min,max,hint]])=>
  '<label>'+name+'<input id="'+id+'" type="number" min="'+min+'" max="'+max+'" step="'+(id==='speed'?'.25':'1')+'"><span>'+hint+'</span></label>'
).join('');
const fields = [...document.querySelectorAll('input[type=number]:not(#confirmedPrice)')];
const names = ['currency','client'];
const put = (id,t) => {$(id).textContent=t;};
const button = (text, fn) => {
  const btn=document.createElement('button');
  btn.type='button';btn.textContent=text;btn.addEventListener('click',fn);
  return btn;
};
const signed = n => (n < 0 ? '−':'+' )+money(Math.abs(n));
function mark(id,value) {
  return id==='cut' ? Math.floor(value/60)+':'+String(value%60).padStart(2,'0') : value+'m';
}
function scale(id,value) {
  const max=ranges[id].find(limit=>limit>=value) ?? ranges[id].at(-1);
  $(id+'Slide').max=max;
  $(id+'Scale').innerHTML=[0,1,2,3,4,5].map(n=>'<span>'+mark(id,max*n/5)+'</span>').join('');
}
function trim(id,n) {
  const node=$(id+'Slide'), max=Number(node.max), f=(n-1)/(max-1);
  node.value=n;
  node.setAttribute('aria-valuetext', id==='raw'?units(n,'minute'):runtime(n));
  node.parentNode.style.setProperty('--end','calc('+100*f+'% + '+(12-24*f)+'px)');
  const extend=$(id+'Extend'), next=ranges[id].find(limit=>limit>max);
  extend.hidden=n!==max || !next;
  if(!extend.hidden) extend.textContent='Extend ruler to '+mark(id,next)+' →';
}
for(const id of ['raw','cut']) {
  $(id+'Extend').onclick=()=>{
    const slider=$(id+'Slide'), value=Number(slider.value);
    scale(id,value+1);
    trim(id,value);
    slider.focus();
  };
}
function ratioButton(format,master) {
  const b=button('',()=>{
    if(master) {
      state.versions=state.versions.map(f=>f===format?state.format:f);
      state.format=format;
    } else {
      const list=new Set(state.versions);
      if(list.has(format))list.delete(format);else list.add(format);
      state.versions=[...list];
    }
    redraw();
  });
  b.dataset.format=format;
  b.innerHTML='<span class="shape '+label[format]+'"></span>'+format;
  b.setAttribute('aria-label',(master?'Master ':'Also deliver ')+label[format]+' '+format);
  return b;
}
for(const f of formats){
  $('format').append(ratioButton(f,true));
  $('versions').append(ratioButton(f,false));
}
function stepper(id,word,max) {
  const panel = $(id+'Step');
  panel.className='step';
  const num=document.createElement('b');
  num.id=id;
  const btn = n=>{
    const el=button(n===1?'+':'−',()=>{state[id]+=n;redraw();});
    el.setAttribute('aria-label',(n===1?'Add ':'Remove ')+word);
    return el;
  };
  const down=btn(-1), up=btn(1);
  panel.append(down,num,up);
  return ()=>{
    down.disabled=state[id]<=0;up.disabled=state[id]>=max;put(id,state[id]);
  };
}
const countControl=stepper('count','a separate vertical edit',30);
const roundControl=stepper('rounds','a revision round',20);
function previews(s,r) {
  const signature=[s.format,...r.variants,s.count,r.shorts===s.duration,s.captions,r.shortCaptions].join('|');
  if($('outputs').dataset.signature===signature)return;
  $('outputs').dataset.signature=signature;
  const figure=(ratio,kind,caption,index,count=1)=>{
    const captioned=kind==='short'?r.shortCaptions:s.captions;
    const figure=document.createElement('figure');
    figure.dataset.kind=kind;
    const frames=document.createElement('div');
    frames.className='frames';
    const [w,h]=ratio.split(':').map(Number);
    for(let i=0;i<Math.min(count,3);i++){
      const holder=document.createElement('div');
      holder.innerHTML=scenery(index+i,'export'+ratio.replace(':','x')+kind);
      const frame=holder.firstElementChild;
      const width=Math.min(180,116*w/h);
      const height=width*h/w;
      frame.setAttribute('viewBox',[(180-width)/2,(116-height)/2,width,height].join(' '));
      frame.style.aspectRatio=w+' / '+h;
      if(captioned)frame.insertAdjacentHTML('beforeend','<rect x="68" y="91" width="44" height="10" fill="#17171e"/><path d="M71 96h17m3 0h14" stroke="#fff" stroke-width="3"/>');
      frames.append(frame);
    }
    const title=document.createElement('figcaption');
    title.textContent=caption+' · '+ratio+(captioned?' · CC':'');
    figure.append(frames,title);
    return figure;
  };
  put('outputCount','· '+units(r.files,'video'));
  $('outputs').replaceChildren(figure(s.format,'master','Master',1),
    ...r.variants.map(f=>figure(f,'copy','Same cut',1)),
    ...(s.count?[figure('9:16','short',units(s.count,r.shorts===s.duration?'alternate':'cutdown'),2,s.count)]:[]));
}
function next() {
  const s=state, r=result;
  const checklist = s.invoice ?
    ['Send '+units(r.files,'export')+' and the agreed invoice for '+money(r.total)+'.','Keep the linked media together until acceptance.'] :
    ['Collect '+s.raw+' min of source footage and confirm the client can use the supplied assets.',
     Cut.workDays(s,r).impossible?'Agree on a longer deadline for the first cut.':'Book '+time(r.mins).trim()+' for the edit and agree on a first cut within '+units(s.deadline,'business day')+'.',
     ...(s.rounds?['Ask for one timecoded list per round. Keep '+units(s.rounds,'round')+' in scope.']:['Get approval before starting any extra changes.']),
     'Check '+units(r.files,'export')+' for framing, sound and playback.' ];
  checklist.push(r.captionText);
  if(s.project)checklist.push('Open the packaged project from its new location to check for missing assets.');
  $('handoff').replaceChildren(...checklist.map(t=>{const li=document.createElement('li');li.textContent=t;return li;}));
}
function budget() {
  const s=state,r=result;
  $('budgetActions').replaceChildren();
  put('offerPreview',r.offer!==null?money(r.offer):'');
  if(s.price!==null) $('budgetActions').append(button('Use calculated price',()=>{s.price=null;redraw();}));
  if (r.offer===null) {
    put('budgetNote','Compare an offer with this edit, or set a fixed total. Clear the total to let the timeline set the price.');
    return;
  }
  const maxTime = time(r.offerMinutes).trim();
  put('budgetNote','At '+money(r.offer)+', you keep '+hourly(r.offerPay.hourly)+'. '+
    (r.offer<r.gross?'The offer won’t cover your expenses.':
    r.offer<r.estimate?'That covers '+maxTime+' at your rate, '+money(r.estimate-r.offer)+' short of this edit.':'That covers the estimate.'));
  if(r.offer < r.estimate && (!s.already || s.agreed)) {
    const options = [
      ...r.variants.map(f=>['Remove '+f,{versions:r.variants.filter(a=>a!==f)}]),
      ...(s.count?[['Drop one edit',{count:s.count-1}]]:[]),
      ...(s.captions?[['Remove master captions',{captions:false,shortCaptions:r.shortCaptions}]]:[]),
      ...(r.shortCaptions?[['Remove separate edit captions',{shortCaptions:false}]]:[]),
      ...(s.rounds?[['Remove one round',{rounds:s.rounds-1}]]:[]),
      ...(s.project?[['Keep project files',{project:false}]]:[])
    ];
    for(const [name,delta] of options) {
      const reduced=calculate({...s,...delta,price:null});
      $('budgetActions').append(button(name+' → '+money(reduced.total),()=>{Object.assign(s,delta,{price:null});redraw();}));
    }
  }
  if (s.price!==s.budget) $('budgetActions').append(button('Quote their offer',()=>{s.price=s.budget;redraw();}));
}

function hourly(value) {
  return value===null?'no hourly result':money(value)+'/h';
}
function payment() {
  const s=state,r=result;
  const charges=s.agreed ? [{name:'Agreed price',amount:s.agreed.total},...Cut.comparison(s,r)] : r.lines;
  const lineList=charges.map(l=>{
    const line=document.createElement('div');line.className='bill';
    for(const [i,t] of [l.name,l.mins?time(l.mins).trim():'',money(l.amount)].entries()) {
      const el=document.createElement(i===2?'b':'span');el.textContent=t;line.append(el);
    }
    return line;
  });
  $('lines').replaceChildren(...lineList);
  put('quoteCurrency',s.currency);
  put('quoteLabel',s.invoice?'Completed project total':s.price!==null?'Fixed project total':s.agreed?(r.revised?'Revised total':'Agreed total'):s.exampleRate?'Example project total':'Project total');
  for(const id of ['total','dockAmount']){
    put(id,money(r.total));
    $(id).classList.toggle('long',money(r.total).length>7);
  }
  const rate=hourly(Math.round(s.rate*100));
  const hours=time(r.payMinutes).trim()+(s.already!==null?' worked':'');
  const fixed=s.price!==null?'Fixed':s.agreed?(r.revised?'Revised':'Agreed'):'';
  const adjusted=fixed || s.cost || s.fee || s.discount || s.rush;
  const detail=[fixed,units(r.files,'video'),s.exampleRate?'example':''].filter(Boolean).join(' · ');
  put('dockHours',hours+(adjusted?' ·':' ×'));
  put('dockRate',(adjusted?'base ':'')+rate);
  put('dockDetail',detail);
  $('dockTime').setAttribute('aria-label',[hours,detail,'Edit base rate '+rate].filter(Boolean).join(', '));
  put('workTime',s.agreed && s.already===null ? time(r.mins).trim()+' estimated · '+units(r.files,'video') : s.agreed && s.already!==null ?
    time(r.payMinutes).trim()+' worked · '+time(r.mins).trim()+' estimated' :
    time(r.mins).trim()+(adjusted?' · base ':' × ')+rate+' · '+units(r.files,'video'));
  const deductions=r.deductions.map(line=>money(line.amount)+' '+line.name);
  const remaining=deductions.length?money(r.total)+' − '+deductions.join(' − ')+' = '+money(r.net):'';
  put('pay',remaining);
  put('expectedTime',s.already!==null?hours:'If it takes '+hours);
  put('expectedPay',hourly(r.hourly));
  $('overrun').hidden=s.already!==null || s.invoice;
  put('longerTime',time(r.payMinutes+60).trim()+' at the same price');
  put('longerPay',hourly(r.longerHourly));
  put('expensesButton',s.fee || s.cost?'Edit expenses & platform fee':'Add expenses or a platform fee');
  put('delta',s.price!==null?'Fixed at '+money(r.total)+' · Estimate '+money(r.estimate):
    s.agreed?(r.extra?signed(r.extra)+' from the agreed price':r.scopeChanged?'New scope at the same price. Confirm it with your client.':r.datesChanged?'New delivery schedule at the same price.':''):
    s.already!==null?'Using recorded hours. Scope changes won’t add hours.':'');
  $('rebill').hidden = !s.agreed || s.already===null;
  if (!$('rebill').hidden) {
    const amount=calculate({...s,agreed:null,price:null}).total;
    put('rebill',s.price!==null?'Use agreed price plus scope changes':'Requote at '+money(amount)+' for time worked');
  }
  put('recordedNote',s.agreed?'Time worked changes your hourly pay. Your agreement stays fixed and extra work is priced separately. To change the price to actual hours, choose Requote.' : 'Entered time replaces estimated minutes, including extras. Clear the field to price the timeline again.');
  put('keepPreview',hourly(r.hourly));
  put('keepNote',(remaining?remaining+' per edit. ':money(r.net)+' per edit. ')+
    money(Math.round(r.net*s.weekly))+' a week for '+time(Math.round(r.payMinutes*s.weekly)).trim()+' of editing. That’s '+money(Math.round(r.net*s.weekly*52))+' over 52 weeks.'+
    (r.gross?' A price of '+money(r.gross)+' covers the expenses alone.':''));
  put('discountNote',[
    s.discount?'Without the labor discount, the estimate is '+money(r.standard)+'.':'',
    s.fee?'The platform takes '+s.fee+'% of the full price. At '+money(r.total)+' that’s '+money(r.fee)+'.':'',
    s.agreed?'Expenses affect your pay. To renegotiate the price, set a fixed total.':''
  ].filter(Boolean).join(' '));
}

function restoreText() {
  draft=null;
  original='';
  letter();
  save();
}
function letter() {
  const s=state,r=result;
  const plan=Cut.schedule(s);
  $('promise').hidden=$('delivery').hidden=s.invoice;
  $('perRound').hidden=!s.rounds;
  $('timeline').style.setProperty('--first',100*plan.first/plan.days+'%');
  $('timeline').style.setProperty('--rounds',Math.max(1,s.rounds));
  const delivery=units(plan.days,'business day')+(s.rounds?' + feedback time':' after files and approval');
  put('deliveryPlan',s.rounds?units(s.rounds,'round')+' · '+delivery:delivery);
  put('delivery',delivery+' · Edit timing ↑');
  put('roundUnit',(s.roundDays===1?'day':'days')+' per round');
  put('firstUnit',s.deadline===1?'day':'days');
  const {daily,first,impossible}=Cut.workDays(s,r);
  if(impossible){
    put('deliveryPlan',time(first).trim()+' of work before the first cut');
    put('delivery','Choose a later delivery date ↑');
  }
  const days=Math.ceil(first/480);
  $('extendDeadline').hidden=s.already!==null || daily<=480 || days>365;
  put('extendDeadline','Allow '+units(days,'business day')+' at 8h/day');
  $('extendDeadline').onclick=()=>{s.deadline=days;redraw();};
  put('checkHours',s.already!==null?'':daily>1440?'That first cut needs more than 24 hours of work per day. Extend the deadline.':daily>240?'Book '+time(daily).trim()+' a day to make that first cut.':'');
  $('itemize').checked=s.itemize;
  $('itemizeLabel').hidden=!!s.agreed;
  const latest=Cut.message(s,r,money);
  if(draft===null){original=latest;$('message').value=latest;}
  else if($('message').value!==draft)$('message').value=draft;
  const stale=draft!==null && original!==latest;
  $('refresh').hidden=draft===null;
  $('copy').disabled=$('print').disabled=stale || !$('message').value.trim();
  put('copyStatus',stale?'Check the new total of '+money(r.total)+' and the work in your draft before copying.':'');
  if(stale) $('copyStatus').append(' ',button('I checked the '+money(r.total)+' draft',()=>{original=latest;letter();save();}));
  put('printed',$('message').value);
  put('agreedNote',s.agreed?'Saved at '+money(s.agreed.total)+'. Extra work uses the agreed rate and timings.':draft===null?'If they accept, save the price and scope to quote any changes.':'Save the price from your edited reply with the work selected above.');
  $('confirmAmount').hidden=draft===null;
  $('pin').disabled=stale || impossible || !$('message').value.trim();
  put('pin',draft!==null?'Save agreed total':(s.agreed?'Save updated price of ':'Save agreement at ')+money(r.total));
  $('release').hidden=!s.agreed;
}

function save(){
  try {
    localStorage.setItem(key,JSON.stringify({state,draft,original}));
    saved=true;
  } catch { saved=false; }
  put('savedNote',saved?'This edit and reply stay in this browser.':'Local saving is unavailable. Copy your reply before leaving.');
}
function redraw(active='',edited=true){
  const s=state;
  if(edited)s.changed=true;
  const r=result=calculate(s);
  for(const input of fields){
    const k=input.id;
    if(k===active)continue;
    input.value=k==='minutes'?Math.floor(s.duration/60):k==='seconds'?s.duration%60:k==='short'?r.shorts:s[k]??'';
  }
  for(const k of names)$(k).value=s[k];
  $('mode').value=s.invoice?'done':'quote';
  $('project').checked=s.project;
  for(const id of ['currency','rate','rush','discount',...Object.keys(steps)]) $(id).disabled=!!s.agreed;
  $('rateButton').hidden=!!s.agreed;
  $('dockTime').disabled=!!s.agreed;
  $('preset').value=s.changed?'':s.preset;
  put('save',s.changed?'Your edit':'Example edit');
  trim('raw',s.raw);
  trim('cut',s.duration);
  for(const b of $('format').children)b.setAttribute('aria-pressed',s.format===b.dataset.format);
  for(const b of $('versions').children){
    b.hidden=s.format===b.dataset.format;b.setAttribute('aria-pressed',r.variants.includes(b.dataset.format));
  }
  countControl();roundControl();
  $('shortLength').hidden=!s.count;
  $('short').max=Math.min(3600,s.duration);
  $('captions').setAttribute('aria-pressed',s.captions);
  $('editCaptionLane').hidden=!s.count;
  $('shortCaptions').setAttribute('aria-pressed',r.shortCaptions);
  put('masterCaptionsLabel',r.variants.length?'Captions on master + matching versions':'Captions on master');
  put('editCaptionLabel','Captions on separate vertical '+(s.count===1?'edit':'edits'));
  $('masterArt').classList.toggle('subtitles',s.captions);
  function change(d) {
    if(s.already!==null && !s.agreed) return 'In recorded time';
    const diff=calculate({...s,...d}).estimate-r.estimate;
    return signed(diff)+' to estimate';
  }
  put('versionNote',s.already!==null && !s.agreed?'Matching length':time(s.reframe).trim()+' each · same cut');
  put('cutsNote',s.count && r.shorts!==r.basis?.shorts && s.agreed?.scope.count?'Length changed · '+s.trimming+' editing min per clip':s.count?(r.shorts===s.duration?'Different edit, same length':'Shorter edit from the master'):change({count:1}));
  put('captionsNote',(s.captions?'Turn off · ':'Burn in · ')+change({captions:!s.captions,shortCaptions:r.shortCaptions}));
  put('editCaptionNote',(r.shortCaptions?'Turn off · ':'Burn in · ')+change({shortCaptions:!r.shortCaptions}));
  put('roundsNote',s.rounds?'One list of changes per round':change({rounds:1}));
  previews(s,r);
  put('summary',s.raw+' min in → '+runtime(s.duration).trim()+' '+label[s.format]+' master'+
    r.variants.map(f=>' + '+label[f]).join('')+
    (s.count?' + '+s.count+' × '+runtime(r.shorts).trim()+(r.shorts===s.duration?' alternate vertical edit':' vertical cutdown')+(s.count===1?'':'s'):'')+
    (s.duration>s.raw*60?'. Longer than the footage. Allow for added material.':'')+
    (s.already!==null && !s.agreed?' Using actual hours.':s.price!==null?' Fixed price. Track changes affect the estimate only.':''));
  const local=s.currency!=='USD';
  $('samples').hidden=local || !!s.agreed;
  for(const b of $('samples').querySelectorAll('button')) b.setAttribute('aria-pressed',Number(b.dataset.rate)===s.rate);
  put('rateLabel',s.agreed?'Base rate / h':'Hourly rate');
  put('rateHint',s.agreed?'The agreed price covers the original work. Enter hours worked to check your pay, or set a new total for a change in scope.':'Time one minute of a similar edit to check the hours.'+
    (s.client==='Friend'?' Try a discount on the editing time.':s.client==='Business'?' Agree on who supplies music and other licensed assets.':''));
  $('rates').hidden=local || !!s.agreed;
  $('localHint').hidden=!local;
  $('source').hidden=local || !!s.agreed || $('rates').getAttribute('aria-expanded')!=='true';
  if(!$('source').hidden){
    put('firstJob','First paid edit? Try $20/h. For '+time(r.mins).trim()+' of work the estimate is '+money(calculate({...s,rate:20,price:null}).total)+'.');
    put('trialLabel',s.price!==null?'These estimates leave your fixed quote in place.':'Try each rate on the same '+time(r.mins).trim()+' job.');
    for(const b of $('source').querySelectorAll('button')){
      const rate=Number(b.dataset.rate);
      const trial=calculate({...s,rate,price:null});
      b.setAttribute('aria-pressed',rate===s.rate);
      b.innerHTML='Try $'+rate+'/h <b>'+money(trial.total)+'</b>';
    }
  }
  payment();budget();letter();next();
  if(!firstLoad||s.changed)save();
  else if(!saved)put('savedNote','This browser may block local saving. Copy your reply before leaving.');
  firstLoad=false;
}
$('rates').onclick=()=>{
  $('rates').setAttribute('aria-expanded',$('source').hidden);
  redraw('',false);
};
$('samples').onclick=$('source').onclick=e=>{
  const b=e.target.closest('[data-rate]');
  if(!b)return;
  state.rate=Number(b.dataset.rate);
  state.exampleRate=$('samples').contains(b);
  redraw();
};
for(const field of fields) {
  const k=field.id;
  const update=()=>{
    const empty=field.value==='';
    if(empty&&Cut.initial[k]===null&&!field.validity.badInput) {state[k]=null;redraw();return;}
    if(empty) return;
    if(k==='rate')state.exampleRate=false;
    const step=Number(field.step)||1;
    const n=Math.max(Number(field.min),Math.min(Number(field.max),Number(field.value)));
    const adjusted=Number((Math.round(n/step)*step).toFixed(2));
    if(k==='minutes'||k==='seconds'){
      state.duration=Math.min(21600,Math.max(1,k==='minutes'?adjusted*60+state.duration%60:Math.floor(state.duration/60)*60+adjusted));
    } else state[k]=adjusted;
    if(k==='minutes'||k==='seconds')scale('cut',state.duration);
    if(k==='raw')scale('raw',state.raw);
    redraw(k);
  };
  field.addEventListener('input',update);
  field.addEventListener('blur',()=>{
    const actual = k==='minutes'?Math.floor(state.duration/60):k==='seconds'?state.duration%60:k==='short'?result.shorts:state[k];
    field.value=actual??'';
  });
  field.addEventListener('focus',()=>field.select());
  field.addEventListener('keydown',ev=>{if(ev.key==='Enter')field.blur();});
}
$('rawSlide').oninput=()=>{state.raw=Number($('rawSlide').value);redraw();};
$('cutSlide').oninput=()=>{state.duration=Number($('cutSlide').value);redraw();};
$('captions').onclick=()=>{
  state.shortCaptions=result.shortCaptions;
  state.captions=!state.captions;
  redraw();
};
$('shortCaptions').onclick=()=>{state.shortCaptions=!result.shortCaptions;redraw();};
$('itemize').onchange=e=>{state.itemize=e.target.checked;redraw();};
$('project').onchange=e=>{state.project=e.target.checked;redraw();};
$('mode').onchange=e=>{state.invoice=e.target.value==='done';redraw();};
for(const id of names)$(id).onchange=()=>{
  state[id]=$(id).value;
  if(id==='currency')state.exampleRate=false;
  redraw();
};
function reset(id) {
  if((state.changed||draft!==null) && !window.confirm('Replace this edit and any saved agreement with the example?')) {
    $('preset').value=state.changed?'':state.preset;return;
  }
  state=fresh(id);
  draft=null;
  original='';
  showEdit();
}
$('preset').onchange=()=>reset($('preset').value);
$('reset').onclick=()=>reset('promo');
$('pin').onclick=()=>{
  if(draft!==null) {
    if(!$('confirmedPrice').reportValidity())return;
    state.price=$('confirmedPrice').valueAsNumber;
    $('confirmedPrice').value='';
  }
  state.agreed=Cut.agreement(state);
  state.price=null;
  redraw();
};
$('release').onclick=()=>{
  if(!window.confirm('Clear the saved comparison? The current edit stays.'))return;
  state.agreed=null;
  redraw();
};
$('rebill').onclick=()=>{
  state.price=state.price!==null?null:calculate({...state,agreed:null,price:null}).total/100;
  redraw();
};
$('dockTime').onclick=$('rateButton').onclick=()=>$('rate').focus();
$('expensesButton').onclick=()=>{$('expenseBox').open=true;$('cost').focus();};
$('workButton').onclick=()=>{$('paceBox').open=true;$('paceBox').scrollIntoView();};
$('offerButton').onclick=()=>{$('budgetBox').open=true;$('budget').focus();};
$('message').oninput=()=>{
  $('confirmedPrice').value='';
  draft=$('message').value;letter();save();
};
$('refresh').onclick=restoreText;
$('copy').onclick=async()=>{
  const msg=$('message');
  try {
    await navigator.clipboard.writeText(msg.value);
    put('copyStatus','Copied. The reply is ready to paste.');
  } catch {
    msg.focus();msg.select();
    put('copyStatus','Text selected. Choose Copy on your device.');
  }
};
$('print').onclick=()=>window.print();
function showEdit() {
  scale('raw',state.raw);
  scale('cut',state.duration);
  redraw('',false);
}
showEdit();
