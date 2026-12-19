'use strict';

const $=id=>document.getElementById(id);
const {parse,price,cents,money,plural,time,listing,income,message,delta,trim}=Identity;
let job=parse(), pinned=null, focused=0, beforeTrim=null, touched=false, lastText='', alertTimer;
const draftKey='logo-quote.v1';
let loading=true;
function readDraft(raw) {
  try {
    const data=JSON.parse(raw);
    if(data?.job && typeof data.job==='object' && !Array.isArray(data.job))return data;
  } catch {}
  return null;
}
const incomingHash=location.hash;
let linked=null, localDraft=null;
try {linked=readDraft(decodeURIComponent(incomingHash.slice(1)))} catch {}
if(!linked){
  try {localDraft=readDraft(localStorage.getItem(draftKey))} catch {}
}
const initial=linked||localDraft;
if(initial){
  job=parse(initial.job);
  if(initial.pinned)pinned=parse(initial.pinned);
  if(initial.beforeTrim)beforeTrim=parse(initial.beforeTrim);
  if(Number.isInteger(initial.mark)&&initial.mark>=0&&initial.mark<job.concepts)focused=initial.mark;
  if(initial.format==='text'){
    $('format').value='text';
    $('message').rows=8;
  }
  touched=true;
}
function snapshot(){
  return {job,pinned,beforeTrim,mark:focused,format:$('format').value};
}
function saveDraft(){
  if(loading)return;
  const edited=$('message').value!==lastText;
  const empty=!touched && !edited && $('format').value==='full';
  try {
    if(empty)localStorage.removeItem(draftKey);
    else localStorage.setItem(draftKey,JSON.stringify({...snapshot(),draft:edited?$('message').value:null}));
    $('draftNote').textContent=empty?'Changes save in this browser.':'Draft saved in this browser.';
  } catch {
    $('draftNote').textContent='Browser storage unavailable. Copy your reply before leaving.';
    return;
  }
  if(linked){
    if(location.hash===incomingHash)history.replaceState(null,'',location.pathname+location.search);
    linked=null;
  }
}
const fmt=n=>money(job,n);
const ink='#22251f', blue='#243fae', orange='#f3481e', cream='#fffdf3';
const draw=(w,h,content)=>'<svg viewBox="0 0 '+w+' '+h+'" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">'+content+'</svg>';
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const g=(transform,children)=>'<g transform="'+transform+'">'+children+'</g>';
const at=(x,y,s,body,rot=0)=>g('translate('+x+' '+y+') rotate('+rot+') scale('+s+')',body);
const label=(x,y,s,text,fill=ink,more='')=>'<text x="'+x+'" y="'+y+'" font-size="'+s+'" fill="'+fill+'" '+more+'>'+text+'</text>';
const rect=(x,y,w,h,fill,rad=0,more='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rad+'" fill="'+fill+'" '+more+'/>';
const path=(d,fill=ink,stroke='none',w=0,more='')=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" '+more+'/>';
const circle=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
const line=(d,c=ink,w=1)=>path(d,'none',c,w,'stroke-linecap="round" stroke-linejoin="round"');
const swatches=[orange,blue,'#2f7859','#8f2b41','#282822','#de7c00'];

function fruit(n,color=orange,base=cream,detail=ink){
  const face=c=>circle(39,48,3,c)+circle(65,46,3,c)+line('M29 62Q51 86 75 58',c,5);
  const sprig=path('M9 1Q45 -2 51 23Q16 34 9 1Z',detail)+path('M52 21Q61 1 84 5Q76 26 52 21Z',detail);
  switch(n){
    case 0:return circle(50,59,39,color)+face(base)+sprig+line('M20 8L44 20',base,1.7);
    case 1:return g('rotate(-26 50 54)',path('M3 46A47 47 0 0 0 97 46Z',color)+
      repeat(5,k=>g('rotate('+k*36+' 50 46)',path('M49 48L9 48L18 69Z',base)))+line('M10 36Q15 11 43 16',detail,5)+path('M52 43Q39 10 81 11Q84 40 52 43',detail));
    case 2:return repeat(8,k=>g('rotate('+45*k+' 50 50)',path('M50 50Q17 3 50 2Q83 3 50 50',color)))+circle(50,50,26,base)+line('M36 45Q50 70 64 45',detail,4);
    case 3:return path('M15 12H59A34 34 0 0 1 57 80H42V98H15Z',color)+circle(55,46,16,base)+path('M58 47Q57 24 81 24Q82 47 58 47Z',detail);
    case 4:return circle(50,51,45,color)+repeat(4,k=>line('M19 '+(36+k*8)+'Q44 '+(22+k*8)+' 52 '+(37+k*8)+'T82 '+(36+k*8),base,3.6));
    default:return repeat(5,k=>g('rotate('+k*72+' 50 50)',path('M28 24Q50 -25 72 24L50 50Z',color)))+circle(50,50,15,base);
  }
}
const word=(c)=>'<g fill="'+c+'" fill-rule="evenodd"><path d="M0 33V1H7V4C12 -4 25 -1 25 12S13 28 7 21V33ZM7 12A5.2 5.9 0 1 0 17.4 12A5.2 5.9 0 1 0 7 12"/>'+
  repeat(2,i=>g('translate('+(27+i*25)+' 0)',path('M23 14H7Q8 21 17 17L22 21C14 29 0 25 0 12C0 -5 26 -4 23 14ZM7 9H16Q12 1 7 9Z',c)))+
  path('M78 -6H86V25H78Z',c)+'</g>';
const grid=repeat(9,i=>path('M'+(10+i*15)+' 8V142M7 '+(12+i*15)+'H134','none','#a8b0ae',.45));
const crosses=path('M4 10H16M10 4V16M124 10H136M130 4V16M4 140H16M10 134V146M124 140H136M130 134V146','none',ink,.7);
function sheet(n,sketch,round){
  const main=swatches[Math.max(0,round-1)%6];
  const fruitMark=fruit(n,sketch?'#888781':main,cream,sketch?'#555657':ink);
  const drawing=at(29,12,.82,fruitMark)+at(29,104,.95,word(sketch?'#666760':ink));
  const penciled=sketch?'<g opacity=".34">'+drawing+'</g>'+grid+
    '<g fill="none" stroke="#474747" stroke-width="1.1" opacity=".84"><circle cx="70" cy="60" r="33"/><circle cx="68" cy="60" r="33.5"/><path d="M36 58C50 77 72 94 101 53M39 16L72 36M16 93L120 92M18 126H118M110 103L111 127M11 16H131M25 27L24 135" stroke-width=".8"/></g>'+
    path('M9 104l10 10L32 89M87 15Q119 8 119 26L114 21M119 26L124 18','none',blue,2):drawing+crosses;
  return rect(1,3,140,150,'#302d2230',1)+rect(0,0,140,150,cream,1,'stroke="#cecaba" stroke-width=".8"')+penciled;
}
const tape=path('M0 0L56 0L55 4L57 6L55 9L56 14H0L2 12L0 10L2 5Z','#edc04f99');
function board(){
  const {concepts,rounds}=job;
  const studies=repeat(concepts,i=>at(15+Math.min(i,4)*6,30-.7*i,.92,sheet(i,true,0),-10+Math.min(i,5)*3));
  $('rough').innerHTML=draw(190,185,studies+at(50,12,1,tape,-4)+at(120,113,.75,
    path('M0 52L48 2L58 12L10 62L-5 67Z','#f7c345',ink,.9)+path('M-5 67L0 52L10 62Z','#ead7a9')+path('M-5 67L-3 60L2 64Z')+path('M48 2L56 -6L66 4L58 12Z',orange)+line('M5 55L55 5',ink,1.3)));
  const stack=repeat(Math.min(5,rounds),i=>at(34-i,14,.96,rect(1,3,140,150,'#17172026',2)+rect(0,0,140,150,'#f9f6e9',2,'stroke="#c4bfb1"'),4+i*.9));
  $('proof').innerHTML=draw(190,185,rounds
    ? stack+at(20,19,1.03,sheet(focused,false,rounds),-3)+at(127,9,.7,path('M10 36V0Q10 -6 17 -6H24Q31 -6 31 0V56Q31 68 19 68H14Q3 68 3 56V17Q3 9 10 9H15Q22 9 22 17V48','none',blue,3.4),14)
    : rect(25,17,140,150,'none',3,'stroke="#867f73" stroke-width="2" stroke-dasharray="6 6"')+line('M79 92H111M95 76V108',blue,4));
  $('folderArt').innerHTML=draw(190,185,at(7,25,.99,path('M4 44V21Q4 17 9 17H65L78 30H169Q173 30 173 36V144H4Z','#da982c')+
    [0,1,...(job.print?[2]:[]),...(job.source?[3]:[])].map((k,i)=>at(12+23*i,21-5*i,.71,rect(0,0,125,129,cream,1,'stroke="#bcb3a5"')+
    label(9,22,15,['PNG','SVG','PDF','SRC'][k],blue,'font-weight="700"')+at(14,26,.8,fruit(focused,swatches[k])),-11+7*i)).join('')+
    path('M0 56Q0 50 6 50H175Q180 50 180 55L172 146Q172 151 165 151H11Q5 151 5 146Z','#f9c052','#cb9630',.7)+
    line('M7 53H175','#ffdb8b',1.7)+at(52,66,.75,fruit(focused,ink,'#f9c052'))+at(127,116,.42,word(ink),-5),-3));
  $('selectMark').hidden=concepts<2;
  $('selectMark').innerHTML='<b>Choose one</b>'+repeat(concepts,i=>'<button type="button" aria-label="Choose concept '+(i+1)+'" data-mark="'+i+'" aria-pressed="'+(focused===i)+'">'+draw(110,110,at(5,5,1,fruit(i)))+'</button>');
  const tint=swatches[Math.max(0,rounds-1)%6];
  const imprint=fruit(focused,tint);
  $('mockups').innerHTML=draw(164,89,
    at(4,7,1,rect(0,0,44,78,ink,6)+rect(3,5,38,65,cream,3)+at(7,15,.3,imprint)+at(9,50,.3,word(ink)), -4)+
    at(58,22,1,line('M10 8V-4C10-21 36-21 36-4V8',ink,2.4)+path('M0 0H44L51 60H-6Z','#f1be5b')+at(4,10,.37,fruit(focused,ink,'#f1be5b')),5)+
    at(107,8,1,line('M2 77V0H53M14 0V13M45 0V13',ink,2.4)+rect(5,11,48,42,cream,3,'stroke="'+ink+'"')+at(12,15,.34,imprint)));
  const sample=[
    at(25,13,.8,rect(0,0,68,82,cream,0,'stroke="#ccc7bd"')+at(10,8,.49,fruit(focused))+at(15,65,.45,word(ink)),-9),
    at(19,7,.75,fruit(focused,blue))+at(23,5,.74,rect(0,0,94,104,'none',0,'stroke="'+ink+'" stroke-dasharray="3 2"')+
      repeat(4,i=>rect(i%2*94-4,i<2?-4:100,8,8,cream,0,'stroke="'+ink+'"'))),
    at(13,18,.7,rect(0,0,120,80,ink)+at(14,18,.45,fruit(focused,cream,ink,cream))+line('M68 29H104M68 40H93M68 51H101',cream,3),-4),
    path('M10 46Q58 -12 106 46Q58 104 10 46Z',cream,ink,3)+circle(58,46,18,blue)+circle(58,46,7,cream)+line('M22 77L94 12',ink,5)
  ];
  for(const [i,key] of ['print','source','transfer','private'].entries()){
    const b=$(key);
    b.querySelector('.swatch').innerHTML=draw(116,88,sample[i]);
    b.setAttribute('aria-pressed',job[key]);
    const cost=i<2?job[key+'Time']*job.rate:job[key+'Fee'];
    b.querySelector('b').textContent=(job[key]?'✓ ':'+ ')+fmt(cents(cost));
  }
  for(const b of document.querySelectorAll('[data-adjust]')){
    const [key,step]=b.dataset.adjust.split(':');
    const [min,max]=Identity.limits[key];
    b.disabled=(+step>0?job[key]>=max:job[key]<=min);
  }
  $('rough').disabled=concepts===6;
  $('proof').disabled=rounds===12;
}

function notify(text){
  $('feedback').textContent=text;
  clearTimeout(alertTimer);
  alertTimer=setTimeout(()=>$('feedback').textContent='',4600);
}
function updateQuote(force=false){
  const value=message(job,pinned,$('format').value==='text');
  const edited=$('message').value!==lastText && $('message').value!==value;
  if(!edited || force){
    $('message').value=value;
    lastText=value;
  }
  const stale=$('message').value!==value;
  $('regenerate').hidden=!stale;
  $('editNote').textContent=stale?'You edited this draft. Review the '+fmt(price(job,pinned).total)+' fee and scope, or use updated text to replace your edits.':'Edit the wording here before you send it.';
  $('preview').firstChild.textContent=stale?'Check edited reply ':'Read & copy quote ';
  $('printText').textContent=$('message').value;
  saveDraft();
}
function refresh(){
  const q=price(job,pinned);
  board();
  const net=income(job,q.total,q.hours);
  $('status').textContent=touched?(job.done?'Completed logo':pinned?'Revising your quote':'One business logo'):'Sample · one business logo';
  $('feeHeading').textContent=job.done?'Project total':pinned?'Revised total':job.sampleRate?'Example total':'Quote total';
  $('rateKind').textContent=pinned?'Pinned rate':job.sampleRate?'Example rate':'Your rate';
  for(const id of ['rate','briefTime','conceptTime','roundTime','finishTime','printTime','sourceTime']) $(id).disabled=!!pinned;
  $('examples').hidden=job.currency!=='USD'||!!pinned;
  for(const button of $('rateChoices').children){
    const rate=Number(button.dataset.rate);
    const preview=price(Identity.rateTrial(job,rate));
    button.innerHTML='$'+rate+'/h → <strong>'+fmt(preview.total)+'</strong>';
    button.setAttribute('aria-pressed',rate===job.rate);
  }
  const afterDiscount=cents(job.rate*(1-job.discount/100)/2);
  const later=income(job,q.total,q.hours+job.roundTime);
  $('extraTime').textContent=job.done||!job.roundTime?'':('An extra '+time(job.roundTime)+' of free edits would take your pay from '+fmt(net.hourly)+'/h to '+fmt(later.hourly)+'/h.');
  if(later.hourly>=net.hourly)$('extraTime').textContent='';
  $('rateBasis').textContent='If half your week goes to finding work and admin, '+fmt(cents(job.rate))+' per design hour'+(job.discount?' with a '+job.discount+'% discount':'')+' averages '+fmt(afterDiscount)+' per hour across the week before expenses.';
  $('ideasLabel').textContent=plural(job.concepts,'concept');
  $('roundsLabel').textContent=plural(job.rounds,'revision');
  const part=k=>q.lines.find(x=>x.key===k)?.amount||0;
  $('conceptCost').textContent=fmt(part('ideas')+part('brief'));
  $('roundCost').textContent=job.rounds?fmt(part('rounds')):'';
  $('editScope').textContent=job.rounds?'Edits to one':'No edits included';
  $('exportCost').textContent=fmt(part('finish')+part('source')+part('print'));
  $('fileSummary').textContent='PNG + SVG'+(job.print?' + PDF':'')+(job.source?' + source':'');
  $('tip').textContent=job.done?'Use your actual hours below if you tracked the work.':'Another idea adds '+fmt(cents(job.rate*job.conceptTime))+'. One more round adds '+fmt(cents(job.rate*job.roundTime))+(job.discount?' before discounts.':'.');
  $('ownership').textContent=job.transfer?'Include a separate written transfer for the chosen logo only. Unused ideas stay yours.':'You keep ownership. If they want to own the chosen logo too, add a written transfer.';
  $('feeNote').textContent=(job.customTransfer?'Ownership fee fixed. ':'The ownership example uses two hours of pay. ')+(job.customPrivacy?'Privacy fee fixed. ':'The privacy example uses one hour of pay. ')+(job.customTransfer && job.customPrivacy?'':'Change either fee to hold it steady when testing rates.');
  $('rights').textContent=(job.private?'Keep the work out of your portfolio.':'Ask before showing the logo in your portfolio.')+(job.source?' Deliver the organized layers.':' Keep the layered working file.');
  $('total').textContent=fmt(q.total);
  $('runningFee').textContent=fmt(q.total)+' · '+time(q.hours);
  $('total').style.setProperty('--digits',Math.max(5,$('total').textContent.length));
  const additions=q.lines.filter(x=>['transfer','private','expenses','discount'].includes(x.key)&&x.amount)
    .map(x=>(x.amount<0?' − ':' + ')+fmt(Math.abs(x.amount))+' '+({expenses:'expenses',discount:'discount',transfer:'ownership',private:'privacy'})[x.key]);
  $('basis').textContent=pinned&&job.done&&job.actual!==null?time(q.hours)+' worked · '+fmt(net.hourly)+'/h kept':
    time(q.hours)+' × '+fmt(cents(job.rate))+'/h'+(additions.join('')||' · Edit hours');
  $('items').innerHTML=q.lines.map(x=>'<div><span>'+x.name+'</span><span>'+(x.hours?time(x.hours):'')+'</span><b>'+fmt(x.amount)+'</b></div>').join('');
  $('paceNote').textContent=pinned?'The original hours set the price of any extra ideas and rounds. Use Actual hours below to check your pay for the finished logo.':'At this pace, '+time(q.hours)+' of work'+(job.expenses?' and '+fmt(cents(job.expenses))+' in expenses':'')+'. '+(q.cut?'Your discount gives up '+fmt(q.cut)+'. ':'')+(job.client==='friend'?'Check what a friend discount would cost before deciding.':'');
  function takeHome(total,work) {
    return [fmt(total),job.expenses&&fmt(cents(job.expenses))+' expenses',work.saved&&fmt(work.saved)+' set aside'].filter(Boolean).join(' − ')+
      (work.keep!==total?' = '+fmt(work.keep):'')+' for '+time(q.hours);
  }
  $('pay').innerHTML='<strong>'+fmt(net.hourly)+'/h</strong><p>'+takeHome(q.total,net)+'. '+(net.busy?'That many jobs would take more hours than a week has.':fmt(net.week)+' per working week and '+fmt(net.year)+' over '+job.weeks+' weeks.')+'</p>';
  const cap=job.budget===null?null:cents(job.budget);
  const fit=trim(job,pinned);
  const proposed=cap===null?null:income(job,cap,q.hours);
  $('check').textContent=cap===null?'Check how much work their budget covers.':(cap<q.total?fmt(q.total-cap)+' short. ':fmt(cap-q.total)+' to spare. ')+takeHome(cap,proposed)+' ('+fmt(proposed.hourly)+'/h).'+
   (cap<q.total && !fit && !job.done?' Even one concept with only the core files and no revisions exceeds this budget at your terms.':'');
  $('trim').hidden=!fit || (cap!==null && cap>=q.total);
  if(fit){
    const changes=[];
    if(fit.concepts!==job.concepts)changes.push(plural(fit.concepts,'concept'));
    if(fit.rounds!==job.rounds)changes.push(plural(fit.rounds,'round'));
    if(fit.print!==job.print)changes.push('no PDF');
    if(fit.source!==job.source)changes.push('no working file');
    $('trim').textContent='Try '+listing(changes)+' for '+fmt(price(fit,pinned).total)+' ↗';
  }
  const canOffer=!!fit && !pinned && cap!==null && cap<q.total;
  $('bothOption').hidden=!canOffer;
  if(!canOffer)job.offerBoth=false;
  else $('bothLabel').textContent='Offer both '+fmt(q.total)+' and '+fmt(price(fit).total)+' in my reply';
  $('offerBoth').checked=job.offerBoth;
  $('restore').hidden=!beforeTrim;
  $('pin').textContent=pinned?'Release original quote':'Keep '+fmt(q.total)+' as my original quote';
  $('changes').textContent=pinned?'Original '+fmt(price(pinned).total)+'. '+(delta(job,pinned).schedule||'Change the scope to see each difference in the reply.')+' '+(q.total!==price(pinned).total?'Net change '+fmt(delta(job,pinned).difference)+'.':''):'';
  $('actualLine').hidden=!job.done;
  $('actual').placeholder=String(q.estimate);
  $('finishedNote').textContent=job.done?(pinned?'The fee uses '+time(q.estimate)+' of planned work. Actual hours show your effective pay. Confirm changes in scope before billing.':'The actual time replaces our '+time(q.estimate)+' estimate. If you already quoted a fee, pin the original before entering actual hours.'):'';
  const scope=plural(job.concepts,'concept')+', '+plural(job.rounds,'revision')+', '+$('fileSummary').textContent+
    (job.transfer?', ownership transfer':', business use')+(job.private?', kept private':'');
  $('market').innerHTML='<p><b>'+fmt(q.total)+' · This logo</b><br>'+scope+'.</p>'+
    (job.currency==='USD'?
    '<p><b>$280 · <a href="https://www.softriver.co/services/logo-design">Softriver</a></b><br>1 concept, 2 revisions, PNG + SVG + PDF + EPS, copyright. One studio’s advertised package.</p>'+
    '<p><a href="https://www.upwork.com/hire/logo-designers/cost/">Upwork</a> reports $15–$30/h for past logo contracts worldwide. Try both rates on your hours to see what you’d earn.</p>':
    '<p>Enter comparable prices in '+job.currency+'. When you switch currencies, replace the rate, fees and costs with local amounts.</p>');
  $('comparison').textContent=job.local===null?'Use the same number of ideas, revisions and deliverables to compare.':q.total===cents(job.local)?'Same price as your comparison.':fmt(Math.abs(q.total-cents(job.local)))+(q.total>cents(job.local)?' above':' below')+' your comparison.';
  $('roundPrice').textContent=job.done?'Confirm final scope and payment before delivering the files.':'Another round after approval? At your full rate, ask '+fmt(cents(job.roundTime*job.rate))+' more for '+time(job.roundTime)+'. A new direction starts at '+fmt(cents(job.conceptTime*job.rate))+'.';
  $('replyHeading').textContent=job.done?'Confirm the fee':pinned?'Updated reply':'Your reply';
  $('replyFeedback').textContent='';
  updateQuote();
}
function sync(){
  for(const [k,x] of Object.entries(job)){
    if(!$(k) || $(k).tagName==='BUTTON') continue;
    if($(k).type==='checkbox') $(k).checked=x;
    else $(k).value=x??'';
  }
}
function change(key,x){
  if(key==='transferFee'||key==='privateFee'){
    const flag=key==='transferFee'?'customTransfer':'customPrivacy';
    job[flag]=true;
    if(beforeTrim)beforeTrim[flag]=true;
  }
  if(job[key]===x && !(key==='rate' && job.sampleRate) && key!=='transferFee' && key!=='privateFee')return;
  if(key==='rate'){
    job=Identity.rateTrial(job,x);
    if(beforeTrim)beforeTrim=Identity.rateTrial(beforeTrim,x);
    $('transferFee').value=job.transferFee;
    $('privateFee').value=job.privateFee;
  }
  if(key==='currency')notify('Currency changed. Enter local amounts for the rate, costs and fees.');
  if(key==='currency'&&pinned){
    pinned=null;
    notify('Currency changed. The old quote is no longer a comparison.');
  }
  if(beforeTrim && !['concepts','rounds','print','source'].includes(key))beforeTrim[key]=x;
  job[key]=x;
  touched=true;
  if(key==='concepts')focused=x-1;
  refresh();
}
$('currency').innerHTML=Identity.currencies.map(x=>'<option>'+x+'</option>').join('');
for(const [k,[min,max,step]] of Object.entries(Identity.limits)){
  if(k==='concepts'||k==='rounds')continue;
  const box=$(k);
  Object.assign(box,{min,max,step,inputMode:step===1?'numeric':'decimal'});
  box.addEventListener('input',()=>{
    if(!box.value && Identity.defaults[k]===null)return change(k,null);
    if(box.value && box.validity.valid)change(k,box.valueAsNumber);
  });
  box.addEventListener('change',()=>{
    if(!box.value || !box.validity.valid) {
      box.value=job[k]??'';
      if(job[k]!==null)notify('Enter '+min+' to '+max+'. Kept your last valid number.');
    }
  });
}
$('rateChoices').onclick=e=>{
  const b=e.target.closest('[data-rate]');
  if(b){change('rate',Number(b.dataset.rate));sync()}
};
for(const k of ['currency','client'])$(k).onchange=()=>change(k,$(k).value);
$('done').onchange=()=>change('done',$('done').checked);
$('offerBoth').onchange=()=>{
  if($('message').value!==lastText && !confirm('Replace your edited wording with the new draft?')){
    $('offerBoth').checked=job.offerBoth;
    return;
  }
  change('offerBoth',$('offerBoth').checked);
  updateQuote(true);
};
function adjust(k,by){
  change(k,job[k]+by);
}
for(const b of document.querySelectorAll('[data-adjust]'))b.onclick=()=>{
  const [k,by]=b.dataset.adjust.split(':');
  adjust(k,+by);
};
for(const k of ['print','source','transfer','private'])$(k).onclick=()=>change(k,!job[k]);
$('rough').onclick=()=>adjust('concepts',1);
$('proof').onclick=()=>adjust('rounds',1);
$('selectMark').onclick=e=>{
  const b=e.target.closest('[data-mark]');
  if(b){focused=+b.dataset.mark;board();saveDraft();$('selectMark').querySelector('[aria-pressed="true"]').focus({preventScroll:true})}
};
$('folder').onclick=()=>{$('delivery').scrollIntoView({block:'center'});$('print').focus({preventScroll:true})};
$('trim').onclick=()=>{
  const smaller=trim(job,pinned);
  if(!smaller)return;
  beforeTrim=beforeTrim||{...job};
  job=smaller;focused=0;touched=true;sync();refresh();
  notify('Smaller quote · '+fmt(price(job,pinned).total));
};
$('restore').onclick=()=>{
  job=beforeTrim;beforeTrim=null;focused=0;
  sync();refresh();notify('Full quote · '+fmt(price(job,pinned).total));
};
$('pin').onclick=()=>{pinned=pinned?null:{...job};touched=true;refresh()};
$('format').onchange=()=>{
  if($('message').value!==lastText && !confirm('Replace your edited wording with another draft?')){
    $('format').value=$('format').value==='text'?'full':'text';return;
  }
  $('message').rows=$('format').value==='text'?8:13;
  updateQuote(true)
};
$('message').oninput=()=>{updateQuote();$('replyFeedback').textContent=''};
$('regenerate').onclick=()=>updateQuote(true);
$('paper').onclick=()=>window.print();
addEventListener('beforeprint',()=>{$('printText').textContent=$('message').value});
$('download').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([$('message').value],{type:'text/plain;charset=utf-8'}));
  a.download='logo-quote.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
};
$('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('message').value);$('replyFeedback').textContent='Reply copied.'}
  catch{$('message').focus();$('message').select();$('replyFeedback').textContent='Text selected. Use Copy on your device.'}
};
$('save').onclick=$('saveBottom').onclick=async()=>{
  const url=location.href.split('#')[0]+'#'+encodeURIComponent(JSON.stringify(snapshot()));
  try{await navigator.clipboard.writeText(url);notify('Link copied. Edited wording stays out of the link.')}
  catch{window.prompt('Copy your working link. It excludes edited wording.',url)}
};
$('reset').onclick=()=>{
  if((touched||$('message').value!==lastText||$('format').value==='text')&&!confirm('Start over with the example and clear the saved draft in this browser?'))return;
  job=parse();pinned=null;focused=0;beforeTrim=null;touched=false;
  $('format').value='full';$('message').rows=13;
  $('message').value=lastText;
  sync();refresh()
};
sync();refresh();
if(localDraft){
  if(typeof localDraft.draft==='string'){
    $('message').value=localDraft.draft;
    updateQuote();
  }
  $('draftNote').textContent='Draft saved in this browser.';
  $('status').textContent=pinned?'Saved · revising quote':job.done?'Saved · completed logo':'Saved logo draft';
}
loading=false;
if('IntersectionObserver' in window){
  const visible=new Set(['total']);
  const observer=new IntersectionObserver(entries=>{
    for(const e of entries){
      if(e.isIntersecting)visible.add(e.target.id);
      else visible.delete(e.target.id);
    }
    $('carry').hidden=visible.size>0 || $('total').getBoundingClientRect().bottom>0;
  });
  observer.observe($('total'));
  observer.observe($('reply'));
}
