"use strict";
(() => {
  const $=id=>document.getElementById(id);
  const text=(id,value)=>$(id).textContent=value;
  const hide=(id,value)=>$(id).hidden=!!value;
  const pressed=(id,value)=>$(id).setAttribute('aria-pressed',String(value));
  const {defaults,ranges,cents,price,format,letter}=Driveway;
  const key='driveway-wash-v1';
  const options={currency:['USD','GBP','EUR','CAD','AUD','NZD'],customer:['homeowner','neighbor','company'],stage:['quote','change','done'],sizeMode:['sides','area']};
  const clean=(id,val)=>{
    if(id==='prepReason')return typeof val==='string'?val.slice(0,150):'';
    if(id==='priorCalc'||id==='agreed')return Number.isFinite(val)&&val>=0?cents(val):'';
    if(id==='priorScope')return val&&typeof val==='object'
      ?Object.fromEntries(Driveway.scopeKeys.map(k=>[k,clean(k,val[k]??defaults[k])])):null;
    if(id==='stains')return Number.isInteger(val)&&val>=0&&val<=1023?val:0;
    if(options[id])return options[id].includes(val)?val:defaults[id];
    if(typeof defaults[id]==='boolean')return !!val;
    if(val===''&&defaults[id]==='')return val;
    const [min,max]=ranges[id],num=Number(val);
    if(!Number.isFinite(num)||val==='')return defaults[id];
    const v=Math.min(max,Math.max(min,num));
    if(['passes','weeks'].includes(id))return Math.round(v);
    if(['length','width','walkLength','walkWidth','minutes'].includes(id))return Math.round(v*10)/10;
    return cents(v);
  };
  let s={...defaults},custom=null,baseline='',example=true,expanded=false,notifyTimeout;
  try {
    const data=JSON.parse(localStorage.getItem(key));
    if(data?.s) {
      for(const id in defaults)s[id]=clean(id,data.s[id]??defaults[id]);
      example=false;
      if(typeof data.custom==='string')custom=data.custom;
      if(typeof data.baseline==='string')baseline=data.baseline;
    }
  } catch {}
  function save() {
    try{
      localStorage.setItem(key,JSON.stringify({s,custom,baseline}));
      text('saved','Saved on this browser. Reset clears the job and message.');
    }catch{text('saved','Storage is unavailable here. Keep a copy before leaving.')}
  }
  function notify(message){
    clearTimeout(notifyTimeout);
    text('notice',message);hide('notice',false);
    notifyTimeout=setTimeout(()=>hide('notice',true),3400);
  }
  function refreshValues(){
    for(const id in defaults) {
      if(['stains','sizeMode','walk','priorCalc','priorScope','reprice','agreed'].includes(id))continue;
      if(typeof defaults[id]==='boolean')$(id).checked=s[id];
      else $(id).value=s[id];
    }
  }
  let last,geometry,drag=null;
  function line(label,value,note='',cls=''){
    return '<div class="line '+cls+'"><span>'+label+(note?'<small>'+note+'</small>':'')+'</span><strong>'+value+'</strong></div>';
  }
  function updateMessage(p){
    const {money}=format(s);
    const auto=letter(s,p);
    const stale=custom!==null&&baseline!==auto;
    if(custom===null)$('note').value=auto;
    hide('stale',!stale);
    hide('regenerate',custom===null||stale);
    $('copy').disabled=stale||!$('note').value.trim();
    $('print').disabled=$('copy').disabled;
    text('copied','');
    text('draftStatus',(example?'Example • ':'')+money(p.quote)+' • '+(custom===null?'Edit this message before sending, or copy it as written.':'Your wording is saved separately from the drawing.'));
  }
  function render() {
    const p=price(s),{n,money,elapsed}=format(s);
    last=p;
    const done=s.stage==='done',change=s.stage==='change',sides=s.sizeMode==='sides';
    const selected=s.override!=='';
    const stage=done?'Completed wash':change?'Revised estimate':'Estimate';
    text('jobState',example?'Example · Two-car drive':'Your plan · '+n(p.totalArea)+' ft²');
    text('priceKind',selected?'Your price':stage+' · '+money(s.hourly)+'/hr goal');
    text('total',money(p.quote));
    $('total').className=money(p.quote).length>10?'longer':money(p.quote).length>5?'long':'';
    text('perFoot',p.customActual||selected||p.carry||p.minimumGap
      ? money(p.quote/p.totalArea,3)+'/ft² avg. ↓'
      : money(p.rate,4)+'/ft² per pass\n+ '+money(p.fixed)+' trip & setup ↓');
    $('perFoot').onclick=()=>{$('unitBid').open=true};
    showUnit(p);
    const outlays=p.actualCost?[p.expenses && money(p.expenses)+' spent']:[
      s.truck && money(s.truck)+' travel',s.rental && money(s.rental)+' rental & overhead',
      s.bring && s.waterCost && money(s.waterCost)+' water',s.block && s.extraCost && money(s.extraCost)+' prep',
      s.consumables && money(cents(p.fullWork*s.consumables/100))+' supplies',s.helper && money(cents(p.time*s.helper/60))+' help'
    ];
    if(p.reserve)outlays.push(money(p.reserve)+' set aside');
    text('outlayLine',outlays.some(Boolean)?'− '+outlays.filter(Boolean).join(' − ')+' ↓':'Add job expenses ↓');
    text('quick',money(p.net)+' for '+elapsed(p.time)+' · '+money(p.perHour)+'/hr');
    text('dockTotal',money(p.quote)+' · '+(selected?money(p.perHour)+'/hr':n(p.totalArea)+' ft²')+' ↑');
    text('dockMessage',done&&selected?'See bill ↗':'See quote ↗');
    text('reply',done&&selected?'See my bill ↗':'See my quote ↗');
    text('check',selected?'Check my price':'Check a price');
    const tape=p.actualTime?[['wash',p.time]]:[['trip',s.travel],['setup',p.fixedMin-s.travel],['wash',p.washMin]];
    $('tape').innerHTML=tape.filter(t=>t[1]).map(([cls,v])=>'<span class="'+cls+'" style="flex:'+v+'"></span>').join('');
    $('tape').setAttribute('aria-label',tape.filter(t=>t[1]).map(([cls,v])=>cls+' '+elapsed(v)).join(', '));
    let itemized='';
    if(p.customActual) {
      itemized=line('Job costs',money(p.expenses),p.actualCost?'Entered expenses':'Based on the drawing and your hours')+
        line('Your time',money(p.time*s.hourly/60),elapsed(p.time)+' at '+money(s.hourly)+'/hr');
    } else {
      itemized=line('Trip & setup',money(p.fixed),elapsed(p.fixedMin)+' · '+(s.bring?'bringing water':'tap on site'))+
        line('Driveway',money(p.base),n(p.area)+' ft² × '+s.passes+(s.passes===1?' pass':' passes')+' · '+elapsed(p.driveWork*p.pace));
      if(p.marked)itemized+=line('Extra pass on stains',money(p.treatment),n(p.stainArea,3)+' ft² · '+elapsed(p.stainArea*p.pace));
      if(s.walk)itemized+=line('Walkway',money(p.walk),n(p.walkArea)+' ft² · '+elapsed(p.walkArea*p.pace));
    }
    if(p.minimumGap)itemized+=line('To meet your minimum','+'+money(p.minimumGap));
    if(p.adjusted)itemized+=line('Your price adjustment',(p.adjusted>0?'+':'')+money(p.adjusted),'Calculated '+money(p.recommended),'adjusted');
    if(done&&selected&&s.deposit)itemized+=line(p.billBalance>=0?'Balance due':'Credit',money(Math.abs(p.billBalance)),money(s.deposit)+' paid');
    $('lines').innerHTML=itemized;
    const otherWalk=price({...s,walk:!s.walk});
    const otherSpots=price({...s,stains:p.marked?0:1});
    const walkChange=cents(s.walk?p.quote-otherWalk.quote:otherWalk.quote-p.quote);
    const spotChange=cents(p.marked?p.quote-otherSpots.quote:otherSpots.quote-p.quote);
    const threshold=p.minimumThreshold;
    const minimumText=p.minimumGap?'Your '+money(s.minimum)+' minimum '+(threshold===null?'applies once.':'covers the first '+n(Math.floor(threshold+1e-7))+' ft² of washing.'):(s.minimum===p.subtotal?'At':'Above')+' the '+money(s.minimum)+' visit minimum.';
    if(!selected)text('floor',p.customActual?'Using the finished job with a '+money(s.minimum)+' minimum.':minimumText+
      (s.walk?' Without the walkway, quote '+money(otherWalk.quote)+'.':' With the walkway, quote '+money(otherWalk.quote)+'.'));
    if(selected)text('floor',p.quote<s.minimum?
      money(s.minimum-p.quote)+' below your '+money(s.minimum)+' visit minimum.':
      p.quote===s.minimum?'Matches your visit minimum.':'Your fixed price covers the '+money(s.minimum)+' visit minimum.');
    if(change&&p.carry){
      const delta=p.changeAmount;
      text('floor','Agreed '+money(s.prior)+' · scope change '+(delta>0?'+':'')+money(delta)+' · new total '+money(p.quote)+'.');
    }
    if(p.carry && p.quote<s.minimum)text('floor',$('floor').textContent+' '+money(s.minimum-p.quote)+' below your visit minimum.');
    text('rateHint','This job averages '+money(p.quote/p.totalArea,3)+'/ft² including the trip.'+(p.customActual||selected||p.carry?'':' Each pass is priced at '+money(p.rate,4)+'/ft² at your pace, before '+money(p.fixed)+' for the trip and setup.'));
    const g=drag?draggingBox():Survey.locate(s,p);
    geometry=g;
    $('ink').innerHTML=Survey.paint(s,p,g);
    text('drawingTitle',n(p.area)+' sq ft drive with '+p.marked+' of 10 sections marked. Walkway '+(s.walk?'included.':'excluded.'));
    text('dragHint',sides?(g.approximate?'Schematic. Drag yellow handles.':'Drag the yellow handles.'):'Area only. Outline approximate.');
    hide('sides',!sides);hide('areaBox',sides);
    document.querySelectorAll('[data-size]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.size===s.sizeMode)));
    text('walkLabel',s.walk?'✓ Walkway':'+ Walkway');
    text('walkPrice',selected?'Price held':'+'+money(walkChange));
    pressed('walkButton',s.walk);
    hide('walkBox',!s.walk);
    text('walkNote',n(p.walkArea)+' ft² · one pass'+(p.actualTime?'':' · +'+elapsed(p.walkArea*p.pace))+
      (selected?'':' · '+money(otherWalk.quote)+' without it'));
    hide('marked',!expanded);
    $('spotsButton').setAttribute('aria-expanded',String(expanded));
    text('spotsLabel',p.marked?p.marked+' marked':'Extra pass');
    text('spotsPrice',selected?'Price held':p.marked?'+'+money(spotChange):'0 marked');
    $('slabCount').value=p.marked;
    const markedArea=p.marked?p.stainArea:otherSpots.stainArea;
    text('stainNote',(p.marked?'':'One slab · ')+n(markedArea,3)+' ft²'+(p.actualTime?'':' · +'+elapsed(markedArea*p.pace))+
      (selected?'':p.marked?' · '+money(otherSpots.quote)+' without marks':' · '+money(otherSpots.quote)+' with one mark'));
    hide('water',!s.bring);hide('prep',!s.block);hide('prepDetails',!s.block);
    hide('prepTotal',!s.block)
    if(s.block) {
      const extra=cents(s.extraCost+s.extraTime*(s.hourly+s.helper)/60)
      const diff=cents(p.quote-price({...s,block:false}).quote)
      text('prepTotal',money(extra)+' in time and supplies beyond the wash. '+(selected?'Your price is fixed.':diff?'Adds '+money(diff)+' to the quote.':'Covered by your current total.'))
    }
    text('paceText',n(60/p.pace,0)+' ft²/hr at this pace. Allow '+elapsed(p.washMin)+' for '+n(p.fullWork,3)+' ft² of passes, plus '+elapsed(p.fixedMin)+' for the trip and setup.');
    const grossHour=s.hourly+s.helper;
    $('ledger').innerHTML=line('Fixed expenses',money(p.fixedCost),'Travel, rental and selected extras')+
      line('Fixed time',money(p.fixedMin*grossHour/60),elapsed(p.fixedMin)+' × '+money(grossHour)+'/hr'+(s.helper?' including help':''))+
      line('Washing per 100 ft²',money(p.rate*100,3),n(p.pace*100,2)+' min of labor + '+money(s.consumables)+' supplies')+
      line('Before minimum',money(p.subtotal),p.customActual?'Based on hours and expenses above or on the completed job':'One setup plus all passes');
    $('override').placeholder=money(p.quote);
    const hourlyPay=cents(p.margin*60/p.time);
    text('trialRate',money(hourlyPay)+'/hr');
    $('trialRate').classList.toggle('below',hourlyPay<s.hourly);
    text('trialBasis',(p.expenses>0?'after costs · ':'')+money(s.hourly)+'/hr target'+(s.reserved?' · '+money(p.perHour)+'/hr after reserve':''));
    $('follow').disabled=!selected&&!p.carry;
    text('follow',change?'Reprice the full visit':done?'No price agreed · propose from costs':'Use the calculated price');
    if(change){
      text('changeRule',p.carry?'Reprice the full visit':'Apply just the scope change');
      $('changeRule').disabled=s.prior===''||s.priorCalc==='';
      const delta=p.changeAmount;
      const summary=s.priorCalc!==''&&s.prior!==''?
        'Original calculation '+money(s.priorCalc)+'. '+(p.originalAtCurrentRates!==s.priorCalc?'At current rates '+money(p.originalAtCurrentRates)+'. ':'')+
        'Scope change '+(delta>0?'+':'')+money(delta)+'. ':'';
      text('revisionSummary',summary+(selected?'Your entered total is fixed.':p.carry?
        'The change applies to your agreed price.':'The whole visit is repriced at current rates.')+' New total '+money(p.quote)+'.');
    }
    if(done){
      $('noAgreement').checked=!selected;
      hide('agreedField',!selected);
      if(document.activeElement!==$('agreedInput'))$('agreedInput').value=s.override;
      text('billingRule',selected?'Held at '+money(p.quote)+'. Actual time and costs affect your earnings. Calculated value '+money(p.recommended)+'.':
        'A proposal based on your time and costs. Confirm the price with your customer before billing.');
    }
    let why=p.adjusted<0?'That gives up '+money(-p.adjusted)+' against the calculated total.':p.adjusted>0?'That adds '+money(p.adjusted)+' above the calculated total.':'This covers your target and the minimum.';
    if(p.margin<0)why='You would pay '+money(-p.margin)+' out of pocket before paying yourself.';
    else if(p.adjusted<0&&!p.customActual&&p.rate>0){
      const spare=Math.floor((p.quote-p.fixed)/p.rate+.0000001);
      why+=p.quote<s.minimum?' It falls below your minimum.':spare<=0?' It covers no washing time.':' At your target, it buys about '+n(spare)+' ft² of one-pass washing after setup.';
    }
    text('budget',money(p.quote)+' for '+n(p.totalArea)+' ft². '+why);
    const levels=[['Expenses',p.expenses,''],['Calculated',p.recommended,'target'],['Your price',p.quote,'selected']];
    if(s.comparison!=='')levels.push(['Local comparison',s.comparison,'']);
    const top=Math.max(1,...levels.map(v=>v[1]));
    $('compareBars').innerHTML=levels.map(([label,value,cls])=>line(label,money(value))+'<i class="'+cls+'" style="width:'+value*100/top+'%"></i>').join('');
    text('local',s.comparison===''?'Have another price for the same job? Add it above. Check that it covers the same surfaces, water access and passes.':
      p.quote===s.comparison?'This matches the other price.':money(Math.abs(cents(p.quote-s.comparison)))+(p.quote>s.comparison?' above':' below')+' the comparison. Matching it leaves '+money((s.comparison-p.expenses)*60/p.time)+'/hr before reserves.');
    $('kept').innerHTML=line(p.reserve?'Pay before reserve':'For your work',money(p.margin),money(p.quote)+' less '+money(p.expenses)+' expenses')+
      (s.reserved?line('Held back',money(p.reserve),s.reserved+'% of positive earnings'):'')+
      line('Per hour',money(p.perHour),money(p.net)+' over '+elapsed(p.time))+line('Per week',money(p.week),n(s.weekly)+' visits · '+elapsed(s.weekly*p.time))+line('Per year',money(p.season),s.weeks+' weeks');
    const longerMargin=cents(p.margin-s.helper);
    const longerNet=longerMargin-cents(Math.max(0,longerMargin)*s.reserved/100);
    text('shift','An extra hour on site at the same price leaves '+money(longerNet*60/(p.time+60))+'/hr assuming the same supplies.'+(p.time*s.weekly>10080?' This schedule exceeds the hours in a week.':''));
    text('returnTrip',p.customActual?'For next time, compare your '+elapsed(p.time)+' with the original time estimate of '+elapsed(p.forecastMin)+'.':
      'A second identical visit over the same area would take another '+elapsed(p.time)+'. Both visits at this price total '+money(p.quote*2)+'.');
    hide('changed',!change);hide('finished',!done);hide('complete',done);hide('revisit',done);
    text('letterTitle',done?(selected?'Settle the bill':'Agree on a price'):change?'Confirm the change':'Quote the work');
    updateMessage(p);
  }
  function showUnit(p) {
    const {money,n}=format(s);
    const rate=$('unitRate').valueAsNumber;
    const plus=$('tripMode').value==='plus';
    const ready=Number.isFinite(rate)&&$('unitRate').validity.valid;
    $('useUnit').hidden=true;
    if (!ready) {
      text('unitResult','Price all '+n(p.totalArea)+' ft² once, including any extra passes. Your trip and setup charge is '+money(p.fixed)+'.');
      return;
    }
    const bid=Driveway.unitBid(s,rate,plus);
    const afterPart=p.expenses>0?(s.reserved?' after costs and reserve':' after costs'):(s.reserved?' after reserve':'');
    text('unitResult',n(p.totalArea)+' ft² × '+money(rate,5)+(plus?' + '+money(p.fixed):'')+
      ' = '+money(bid.total)+' for all passes. You keep '+money(bid.hourly)+'/hr'+afterPart+'. '+
      (bid.difference===0?'That meets your target.':money(Math.abs(bid.difference))+(bid.difference<0?' below':' above')+' the calculated price.'));
    if (bid.total>ranges.override[1] || bid.total===s.override) return;
    $('useUnit').hidden=false;
    text('useUnit','Use '+money(bid.total)+' as a flat price');
    $('useUnit').onclick=()=>{s.override=bid.total; refreshValues();revise();$('override').focus()};
  }
  $('unitRate').oninput=$('tripMode').onchange=()=>showUnit(last);
  function revise(){
    example=false;render();save();
  }
  $('slabCount').innerHTML=Array.from({length:11},(_,i)=>'<option>'+i+'</option>').join('');
  for(const id in ranges) {
    if(id==='passes')continue;
    const input=$(id);
    [input.min,input.max]=ranges[id];
    input.step='any';
    input.addEventListener('input',()=>{
      if(input.validity.badInput||(!input.value&&defaults[id]!==''))return;
      const value=clean(id,input.value);
      if(input.value&&+input.value!==value)return;
      s[id]=value;revise();
    });
    input.addEventListener('change',()=>{
      let value=input.value===''&&defaults[id]!==''?s[id]:clean(id,input.value);
      if(input.value!==''&&Number(input.value)!==value)notify('Adjusted to '+value+' for this field.');
      s[id]=value;
      input.value=value;
      revise();
    });
    input.addEventListener('blur',()=>{input.value=s[id]});
  }
  function moveTo(next){
    s=Driveway.stage(s,next);
    refreshValues();revise();
  }
  function setPriceRule(auto){
    s=Driveway.selectPricing(s,auto);
    refreshValues();revise();
  }
  $('stage').onchange=()=>moveTo($('stage').value);
  $('changeRule').onclick=()=>setPriceRule(last.carry);
  $('noAgreement').onchange=()=>setPriceRule($('noAgreement').checked);
  $('agreedInput').oninput=()=>{
    const input=$('agreedInput');
    if(input.value===''||input.validity.badInput)return;
    s.agreed=s.override=clean('override',input.value);
    $('override').value=s.override;
    revise();
  };
  $('agreedInput').onblur=()=>{$('agreedInput').value=s.override};
  $('prepReason').oninput=()=>{
    s.prepReason=$('prepReason').value;
    revise();
  };
  for(const id of ['customer','currency','passes','bring','block']) {
    $(id).onchange=()=>{
      s[id]=clean(id,$(id).type==='checkbox'?$(id).checked:$(id).value);
      revise();
      if(id==='currency')notify('Currency label changed. Enter your own local costs.');
    };
  }
  document.querySelectorAll('[data-size]').forEach(b=>b.onclick=()=>{
    if(b.dataset.size===s.sizeMode)return;
    if(s.sizeMode==='sides')s.area=last.area;
    else if(cents(s.length*s.width)!==s.area){
      s.length=clean('length',last.length);
      s.width=clean('width',s.area/s.length);
      notify('Approximate sides. Check the measurements.');
    }
    s.sizeMode=b.dataset.size;
    refreshValues();revise();
    $(s.sizeMode==='area'?'area':'length').select();
  });
  $('spotsButton').onclick=()=>{expanded=!expanded;render()};
  $('oil').onclick=()=>{
    if(!s.block || !s.prepReason) {
      s.block=true;
      if(!s.prepReason) s.prepReason='Treat the oil spot before washing';
      refreshValues();revise();
    }
    $('prep').scrollIntoView({block:'center'}); $('extraTime').select()
  };
  $('clear').onclick=()=>{s.stains=0;expanded=false;revise()};
  $('slabCount').onchange=()=>{s.stains=(1<<Number($('slabCount').value))-1;revise()};
  $('walkButton').onclick=()=>{s.walk=!s.walk;revise()};
  $('follow').onclick=()=>setPriceRule(true);
  $('check').onclick=()=>{$('override').focus();$('override').scrollIntoView({block:'center'});$('override').select()};
  $('revisit').onclick=()=>{
    moveTo('change');$('title').scrollIntoView();
    notify('Original price saved. Change the drawing to revise the estimate.');
  };
  $('complete').onclick=()=>{
    moveTo('done');$('deposit').focus();
    notify('Price held at the quoted amount. Add your hours and payment.');
  };
  function draggingBox(){
    const g=drag.g;
    const width=Math.max(60,s.length*g.scale);
    const height=Math.max(40,s.width*g.scale);
    return {...g,width:Math.min(442,width),height:Math.min(255,height)};
  }
  const svg=$('drawing');
  svg.addEventListener('pointerdown',e=>{
    const grip=e.target.closest('[data-drag]');
    if(!grip||drag||e.button!==0)return;
    const id=grip.dataset.drag;
    drag={g:geometry,pointer:e.pointerId,id,start:s[id],x:e.clientX,y:e.clientY};
    svg.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  svg.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.pointer)return;
    const dx=drag.id==='length'?e.clientX-drag.x:e.clientY-drag.y;
    const step=dx*560/svg.getBoundingClientRect().width/drag.g.scale;
    const val=clean(drag.id,Math.round(drag.start+step));
    if(val===s[drag.id])return;
    s[drag.id]=val;$(drag.id).value=val;
    example=false;render();
  });
  function finish(e){
    if(!drag||e.pointerId!==drag.pointer)return;
    drag=null;revise();
  }
  svg.addEventListener('pointerup',finish);
  svg.addEventListener('pointercancel',finish);
  svg.addEventListener('lostpointercapture',finish);
  svg.addEventListener('click',e=>{
    if(drag)return;
    if(e.target.closest('[data-walk]'))$('walkButton').click();
    else if(e.target.dataset.slab!==undefined){
      s.stains^=1<<Number(e.target.dataset.slab);
      expanded=s.stains!==0;revise();
    }
  });
  let begin=0,ms=0,tick;
  function showTime(){
    const seconds=Math.floor((begin?Date.now()-begin:ms)/1000);
    text('clock',[Math.floor(seconds/60),seconds%60].map(v=>String(v).padStart(2,'0')).join(':'));
  }
  function resetTimer(){
    begin=ms=0;clearInterval(tick);showTime();text('timer','Time one pass');
    hide('useTime',true);hide('restart',true);
  }
  $('timer').onclick=()=>{
    if(begin) {
      ms=Date.now()-begin;begin=0;clearInterval(tick);showTime();
      text('timer','Resume');hide('useTime',false);
    }else{
      begin=Date.now()-ms;tick=setInterval(showTime,250);
      text('timer','Stop');hide('useTime',true);hide('restart',false);
    }
  };
  $('restart').onclick=resetTimer;
  $('useTime').onclick=()=>{
    if(ms<6000||ms>86400000){notify('Use a test lasting at least 6 seconds and at most a day.');return}
    s.minutes=clean('minutes',ms/60000);refreshValues();revise();
    notify('Pace updated for '+s.patch+' ft² in '+s.minutes+' minutes.');
    resetTimer();
  };
  $('note').oninput=()=>{
    if(custom===null)baseline=letter(s,last);
    custom=$('note').value;
    updateMessage(last);save();
  };
  $('regenerate').onclick=$('rebuild').onclick=()=>{
    custom=null;baseline='';updateMessage(last);save();
  };
  $('reviewed').onclick=()=>{baseline=letter(s,last);updateMessage(last);save()};
  $('copy').onclick=async()=>{
    try{
      await navigator.clipboard.writeText($('note').value);
      text('copied','Copied. Paste it into your conversation.');
    }catch{
      $('note').select();text('copied','Message selected. Choose Copy on your device.');
    }
  };
  function printPage(){
    if($('print').disabled){
      $('paperPlan').replaceChildren();
      text('paperTitle','Review the message before printing');
      text('paperKey','');text('paperNote','Confirm that the message covers the current plan and total.');
      return;
    }
    const sketch=svg.cloneNode(true);
    sketch.querySelector('#ink').innerHTML=Survey.paint(s,last,Survey.locate(s,last),true);
    sketch.removeAttribute('id');
    sketch.removeAttribute('aria-labelledby');
    sketch.querySelectorAll('[id]').forEach(node=>node.id='print-'+node.id);
    sketch.querySelectorAll('[fill^="url"]').forEach(node=>node.setAttribute('fill',node.getAttribute('fill').replace('url(#','url(#print-')));
    $('paperPlan').replaceChildren(sketch);
    text('paperTitle',s.stage==='done'?'Driveway wash summary':s.stage==='change'?'Revised driveway estimate':'Driveway estimate');
    text('paperKey','Scope sketch • '+format(s).n(last.totalArea)+' ft²'+(s.stains?' • Hatched slabs get one extra pass.':'')+(s.walk?' • Pale green shows the walkway.':''));
    text('paperNote',$('note').value);
  }
  window.addEventListener('beforeprint',printPage);
  $('print').onclick=()=>{printPage();window.print()};
  $('reset').onclick=()=>{
    if((!example||custom!==null)&&!confirm('Clear this drawing, prices and message and start the example again?'))return;
    try{localStorage.removeItem(key)}catch{}
    s={...defaults};example=true;expanded=false;custom=null;baseline='';
    $('unitRate').value='';$('tripMode').value='all';$('unitBid').open=false;
    resetTimer();refreshValues();render();
    text('saved','Changes save in this browser.');
    $('title').scrollIntoView();
  };
  const dock=document.querySelector('.dock');
  function docking(){
    dock.classList.toggle('show',$('total').getBoundingClientRect().bottom<8);
    dock.classList.toggle('hide',$('message').getBoundingClientRect().top<window.innerHeight*.5);
  }
  window.addEventListener('scroll',docking,{passive:true});
  window.addEventListener('resize',docking);
  text('saved',example?'Changes save in this browser.':'Restored from this browser. Reset clears the job and message.');
  $('note').value=custom||'';
  expanded=!!s.stains;
  refreshValues();render();docking();
})();
