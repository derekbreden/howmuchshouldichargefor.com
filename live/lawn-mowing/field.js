'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const text = (id, value) => { $(id).textContent = value; };
  const {defaults, profiles, machines, ranges, estimate, clamp, money, reply, acre} = Mowing;
  const number = n => n.toLocaleString('en-US',{maximumFractionDigits:2});
  const minutes = m => m < 60 ? number(m)+' min' : Math.floor(m/60)+'h'+(m%60 ? ' '+number(m%60)+'m' : '');
  const priceDifference = n => (n>0 ? '+' : '')+money(n);
  const storageKey = 'lawn.mowing.1';
  let bandChoice = null;
  let state = {...defaults};
  let changed = false;
  let edited = '';
  const settings = ['front','back','trim','blow','bag','theirs','myTools','myBlower'];
  const choices = {stage:['bid','done'],offerFor:['first','each'],interval:[0,1,10/7,2],unit:['steps','feet','area','acres','lot'],profile:Object.keys(profiles),machine:Object.keys(machines)};
  const fields = Object.keys(ranges);
  function restore() {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey));
      if (!stored) return;
      for (const key of fields) if (key in stored) state[key] = clamp(key,stored[key]);
      for (const key of [...settings,'accept','allSides']) if (typeof stored[key] === 'boolean') state[key] = stored[key];
      for (const [key, list] of Object.entries(choices)) if (list.includes(stored[key])) state[key] = stored[key];
      if (!('paid' in stored)) {
        if (state.stage==='done') {
          state.paid=state.offer;
          state.offer='';
          state.accept=false;
        }
        state.offerFor='first';
      }
      if (!(state.front && state.frontArea || state.back && state.backArea)) state={...defaults};
      else {
        if (typeof stored.edited === 'string' && ('paid' in stored || state.stage==='bid')) edited = stored.edited;
        changed = true;
      }
    } catch { text('storage','Storage is unavailable. Keep this tab open to keep the quote.'); }
  }
  function save() {
    try {
      if (changed) localStorage.setItem(storageKey,JSON.stringify({...state,edited}));
      else localStorage.removeItem(storageKey);
    } catch { text('storage','Changes only last until you close or reload this tab.'); }
  }

  function inputValue(key) {
    if (key==='trimFeet' && state.allSides) return '';
    if (state.unit==='acres' && (key==='frontArea'||key==='backArea')) return +(state[key]/acre).toFixed(6);
    return state[key];
  }
  const nonempty = key => state[key] !== '';
  const isArea = key => key==='frontArea'||key==='backArea';
  function sync() {
    for (const key of fields) {
      const el = $(key);
      if (el !== document.activeElement) el.value=inputValue(key);
      if (isArea(key)) el.max = state.unit==='acres' ? 50 : ranges[key][1];
    }
    for (const key of settings.slice(2)) $(key).checked = state[key];
    const extras = state.theirs && (state.trim || state.blow);
    $('toolsChoice').hidden=!extras || !state.trim;
    $('blowerChoice').hidden=!extras || !state.blow;
    $('running').closest('label').hidden=state.theirs && !(state.trim && state.myTools || state.blow && state.myBlower);
    text('wearLabel',state.theirs?'My tools ($/hr)':'Fuel & wear ($/hr)');
    for (const el of all('[data-machine]')) {
      const m=machines[el.dataset.machine];
      el.querySelector('small').textContent=m.speed+' mph'+(state.theirs?'':' · '+money(m.running)+'/hr');
    }
  }
  function sizing(p=estimate(state)) {
    const s = state;
    const sides = ['steps','feet'].includes(s.unit);
    $('sides').hidden=!sides;
    $('closeSize').hidden=sides || s.unit==='lot';
    $('direct').hidden=sides||s.unit==='lot';
    $('fromLot').hidden=s.unit!=='lot';
    if (s.unit==='lot') {
      const {lot,excluded,grass,frontArea,backArea}=Mowing.fromLot(s);
      text('measureHint','Start with the whole property. Subtract everything you won’t mow. Use the ground floor of the house, counting the garage.');
      $('lotShare').style.setProperty('--grass',lot ? Math.max(0,grass/lot*100)+'%' : '0%');
      $('lotShare').hidden=!lot;
      text('lotMath',!lot?'':grass<2?'Leave some grass on the lot.':number(lot)+' ft² − '+number(excluded)+' ft² = '+number(grass)+' ft² of grass. Allow '+number(frontArea)+' in front and '+number(backArea)+' in back. You can adjust the split next.');
      $('applyLot').disabled=grass<2;
      text('applyLot',grass<2?'Enter the lot and deductions':'Check '+number(grass)+' ft² by lawn →');
      return;
    }
    $('wholeExact').hidden=!s.front||!s.back;
    const whole=$('wholeArea');
    if (whole!==document.activeElement) whole.value = s.unit==='acres' ? +((s.frontArea+s.backArea)/acre).toFixed(6) : s.frontArea+s.backArea;
    whole.max=s.unit==='acres'?50:acre*50;
    $('stride').hidden=s.unit!=='steps';
    for (const zone of ['front','back']) {
      $(zone+'Sides').hidden = !s[zone];
      $(zone+'Exact').hidden = !s[zone];
    }
    text('measureHint',sides ?
      'Walk two sides of each grassy rectangle. Leave out the house, paving and beds. '+(s.unit==='steps' ? 'Use normal steps, one footfall at a time.' : 'Enter each distance in feet.') :
      'Enter grass only, in '+(s.unit==='area' ? 'square feet.' : 'acres. Use 0.25 for ¼ acre.')+
      (s.front&&s.back?' A total assigns 40% to the front and 60% to the back. Adjust each below.':''));
    if (!sides) return;
    const scale = s.unit==='steps' ? s.pace:1;
    let total=0, valid=true;
    for (const zone of ['front','back']) {
      if (!s[zone]) continue;
      const area = Math.round(s[zone+'W']*s[zone+'D']*scale*scale);
      if (area < 1 || area > acre*50) valid=false;
      total+=area;
    }
    $('measureApply').disabled=!valid;
    $('trimMeasurement').hidden=!valid || !s.trim || !sides;
    $('allSides').checked=s.allSides;
    text('edgeBasis',s.allSides?'':(nonempty('trimFeet')?'Your edge length':'Estimated trimming for a square lawn')+' · '+number(p.trimFeet)+' ft');
    text('edgeChoice','Trim all four sides of '+(s.front&&s.back?'each lawn':'the lawn')+' · '+number(p.perimeter)+' ft');
    text('measureApply',valid ? 'Done · '+number(total)+' ft² of grass' : 'Use 1 ft² to 50 acres per lawn');
  }
  function updatePins(p) {
    const s=state;
    const fraction = s.frontArea / (s.frontArea + s.backArea || 1);
    const shift = Math.round(145 * (.4 - fraction));
    if (shift !== lastShape) {
      lastShape = shift;
      stripe = drawLot($('lot'),shift);
    }
    for (const key of ['front','back']) {
      const pin=$(key);
      const active = !!p[key];
      stripe(key,s[key+'Area'],s.width);
      pin.setAttribute('aria-pressed', active);
      pin.querySelector('span').textContent = active ? number(s[key+'Area'])+' ft²' : '';
      pin.setAttribute('aria-label',(key==='front'?'Front lawn':'Back lawn')+', '+number(s[key+'Area'])+' square feet');
      document.querySelector('[data-zone="'+key+'"]').classList.toggle('off',!active);
      $(key+'Mower').style.display = active ? '' : 'none';
    }
    $('lot').classList.toggle('trimmed',s.trim);
    $('curbBags').style.display=s.bag?'':'none';
    $('pavingClippings').style.display=!s.blow && s.front?'':'none';
    const acres=+(p.area/acre).toFixed(3);
    const showAcres=p.area>=acre || s.unit==='acres' && acres>0;
    text('totalArea',showAcres ? acres+' acre'+(acres===1?'':'s')+' of grass' : number(p.area)+' ft² of grass');
    if (!$('testArea').value) $('testArea').placeholder=p.area;
    for (const group of ['area','extra','profile','unit','stage','interval','machine']) {
      let value=group==='area' ? p.area : group==='extra'?s.firstExtra:s[group];
      if (group==='interval') value=Math.round(value*7);
      if (group==='machine' && Object.keys(machines[s.machine]).some(k=>s[k]!==machines[s.machine][k])) value=null;
      for (const el of all('[data-'+group+']')) el.setAttribute('aria-pressed',String(value)===el.dataset[group]);
    }
    for (const el of all('[data-profile]')) {
      const trip=el.dataset.profile===s.profile?s.travel:profiles[el.dataset.profile].travel;
      el.querySelector('small').textContent=trip+' min trip';
    }
    for (const el of all('[data-budget]')) {
      el.setAttribute('aria-pressed',['target','minimum','overhead'].every(k=>s[k]===profiles[el.dataset.budget][k]));
    }
    for (const el of all('[data-offer-for]')) el.setAttribute('aria-pressed',el.dataset.offerFor===s.offerFor);
    for (const el of all('[data-extra]')) el.querySelector('small').textContent=minutes(estimate({...s,firstExtra:+el.dataset.extra}).first.mow);
    text('growthLabel',p.done && nonempty('actual')?'Estimated mowing time':p.done?'Mowing time':'First cut · mowing time');
    text('profileNote',money(s.target)+'/hr · '+money(s.minimum)+' minimum · '+money(s.overhead)+' overhead ↓');
    text('mowerNote',(s.theirs?'Their ':'My ')+s.width+'″ mower ↓');
    text('destination',s.bag?'Clippings bagged at the curb.':'Clippings stay on the lawn.');
    text('state',changed?'Your yard':'US example');
    sizing(p);
  }
  const receipt = rows=>rows.filter(Boolean).map(([label,amount,big])=>'<div class="receipt'+(big?' big':'')+'"><span>'+label+'</span><b>'+amount+'</b></div>').join('');
  function details(p) {
    const s=state, f=p.first;
    const actual=p.done&&nonempty('actual'), spent=p.done&&nonempty('spent');
    $('trimSettings').hidden = $('trimNote').hidden = !s.trim;
    $('trimFeet').placeholder = number(p.trimFeet);
    text('trimNote',!s.allSides && nonempty('trimFeet')?'This length covers all selected grass. Clear it to estimate a square perimeter.':
      (s.allSides?'All four sides of each measured lawn':'Estimate for a square lawn')+' · '+number(p.trimFeet)+' feet. Enter the actual length for fences, beds and sidewalks.');
    $('clearLabel').hidden=!s.blow;
    $('bagSettings').hidden=!s.bag;
    const tasks={trim:'Trim edges',blow:'Clear paving',bag:'Bag to curb'};
    $('scopeCosts').innerHTML=receipt(Object.entries(tasks).map(([k,label])=>{
      const alt=estimate({...s,[k]:!s[k]});
      const delta=visit=>priceDifference(Math.abs(p[visit].recommended-alt[visit].recommended));
      return [(s[k]?'✓ ':'Add ')+label, actual?'':minutes((s[k]?p:alt)[k])+' · '+delta('first')+(p.season.cuts>1?' / '+delta('regular'):'')];
    }));
    text('scopeHint',actual?'Your total time covers all work. Change what you did on the lawn above.':
      'Each amount shows what one task adds to the suggested '+(p.season.cuts>1?'first / repeat prices':'price')+', including your minimum.');
    text('paceNote','At '+number(p.perMinute)+' ft²/min, the '+number(p.area)+' ft² lawn takes about '+minutes(f.mow)+' to mow'+(s.firstExtra?' including '+s.firstExtra+'% extra for this cut.':'.'));
    $('work').innerHTML=receipt([
      !actual&&['Mow + obstacles',minutes(f.mow+s.obstacles)],
      !actual&&['Trim, clear, bag',minutes(p.trim+p.blow+p.bag)],
      !actual&&['Round trip + setup',minutes(s.travel+s.setup)],
      [minutes(f.time)+(actual?' actual':'')+' × '+money(s.target)+'/hr',money(f.labor)],
      !spent&&['Fuel & wear',money(f.running)],
      !spent&&s.bag&&['Bags',money(f.materials)],
      !spent&&['Trip & overhead',money(s.overhead)],
      spent&&['Your expenses',money(f.expenses)],
      ['Cost + pay goal',money(f.needed)],
      f.recommended>f.needed&&[s.minimum>f.needed?'Minimum & rounding':'Round up',priceDifference(f.recommended-f.needed)],
      [p.paid?'Pay goal with costs & minimum':'Suggested first cut',money(f.recommended),true],
      (p.paid||f.price!==f.recommended)&&[p.paid?'Payment received':'Your chosen price',money(f.price),true]
    ]);
    text('why', (actual?'Actual total time replaces all estimated minutes. ':'')+
      (spent?'Your expenses replace the estimated costs. ':s.theirs?((s.myTools && s.trim || s.myBlower && s.blow)?'Fuel and wear cover your own tools only. ':'They cover the equipment and fuel. '):actual?'Fuel and wear use the actual minutes less estimated travel and setup. ':'Fuel and wear cover mowing, trimming and clearing time. ')+
      'The visit minimum applies once. Round the suggestion up to a whole dollar.');
    const bands = [[41,61],[49,69],[59,114],[99,264]];
    const choice = bandChoice ?? (s.property ? [0.25,0.5,1,2].findIndex(x=>s.property<=x) : -1);
    const band = bands[choice];
    text('benchmark','Compare with pro prices by lot size ↘');
    text('range',money(f.price)+' for your first cut · '+number(p.area)+' ft² of grass.');
    for (const el of all('[data-band]')) {
      el.disabled = p.area > acre*[.25,.5,1,2][el.dataset.band];
      el.setAttribute('aria-pressed',!el.disabled && choice===+el.dataset.band);
    }
    text('proRange',band && p.area<=acre*[.25,.5,1,2][choice] ? money(band[0])+'–'+money(band[1])+' per visit for that lot size. Check whether a local price includes trimming and cleanup.' : 'For a closer comparison, try a local quote for the same cut in the offer box.');
  }
  function board(p) {
    const s=state, f=p.first, r=p.regular, o=p.offer, span=p.season;
    $('worked').hidden=!p.done;
    $('frequency').hidden=p.done;
    const repeat=span.cuts>1, actual=p.done&&nonempty('actual');
    const estimated=p.done&&(!actual||!nonempty('spent'));
    text('boardName',p.paid?'Receipt':p.done?'Visit check':'Your quote');
    text('ask',money(f.price));
    text('laterPrice',money(r.price));
    $('next').hidden=!repeat;
    for (const id of ['ask','laterPrice']) $(id).className=$(id).textContent.length>7?'long':$(id).textContent.length>4?'medium':'';
    text('followPrice',money(f.price)+(repeat?' → '+money(r.price):p.paid?' paid':' · '+minutes(f.time))+' ↑');
    text('per',p.paid?'Payment received':p.done?'Suggested price':repeat?'First cut':'One cut');
    text('then',p.interval===2?'Then every 2 weeks':p.interval===1?'Then weekly':'Then every 10 days');
    text('smallQuote', $('per').textContent+' '+money(f.price)+(repeat?' · '+$('then').textContent+' '+money(r.price):'')+' ↓');
    text('take',(estimated?'Est. ':'')+money(f.hourly)+'/hr ↓');
    const outlays=p.done&&nonempty('spent')?[f.expenses&&money(f.expenses)+' spent']:[
      f.running&&money(f.running)+' fuel & wear',
      f.materials&&money(f.materials)+' bags',
      s.overhead&&money(s.overhead)+' trip & overhead'
    ];
    text('cutPay',(outlays.some(Boolean)?money(f.price)+' − '+outlays.filter(Boolean).join(' − ')+' = ':'')+
      (f.net<0?money(-f.net)+' loss.':money(f.net)+' for your time.'));
    $('take').href='#costs';
    text('duration',minutes(f.time)+(repeat?' first cut':actual?' actual':' total'));
    const groups=actual?[[f.time,'Total incl. trip']]:[
      [f.mow,'Mow'],[p.trim,'Trim'],[p.blow,'Clear paving'],[p.bag,'Bag'],[s.obstacles,'Obstacles'],[s.travel,'Trip'],[s.setup,'Setup']
    ];
    const parts=groups.filter(([m])=>m);
    document.querySelector('.split').innerHTML=parts.map(([m])=>'<span style="flex:'+m+'"></span>').join('');
    $('key').innerHTML=parts.map(([m,label])=>'<span>'+label+' '+number(m)+' min</span>').join('');
    text('regularInfo',repeat?'Later cuts · '+minutes(r.time)+' total · '+money(r.net)+' for you ('+money(r.hourly)+'/hr)'+
      (r.mow!==f.mow?' · '+minutes(r.mow)+' mowing':''):p.interval?'No repeat visits in the selected season.':'');
    $('proposed').hidden=p.done;
    $('forCuts').hidden=!repeat;
    text('offerLabel',repeat?'Their offer ($ per visit)':'Check an offer');
    $('offerResult').hidden=!o&&!p.paid;
    $('accept').hidden=$('fit').hidden=true;
    if (p.paid) {
      text('verdict',money(f.price)+' received − '+money(f.expenses)+(nonempty('spent')?' spent':' estimated costs')+
        ' = '+money(f.net)+' before tax. '+(f.price<f.recommended?money(f.recommended-f.price)+' below your target.':'You met your target.'));
    } else if (o) {
      const check=(name,comparison)=>name+' · '+money(comparison.hourly)+'/hr. '+
        (comparison.net<0?money(-comparison.net)+' of costs unpaid.':
        s.offer<s.minimum?'Below your '+money(s.minimum)+' minimum.':
        comparison.difference<0?money(-comparison.difference)+' short of the suggested price.':'Covers pay and costs.');
      text('verdict',check('First cut',o)+(o.later?'\n'+check('Later cuts',o.later):''));
      $('accept').hidden=false;
      text('accept',s.accept?'Restore suggested prices':'Use '+money(s.offer)+(o.later?' every cut':repeat?' for first cut only':' for this cut'));
      $('accept').setAttribute('aria-pressed',s.accept);
      const alternative=Mowing.withinBudget(s,p);
      $('fit').hidden=!alternative;
      if (alternative) {
        text('fit',alternative.label+' · '+money(alternative.price)+(repeat?' first, then '+money(alternative.regular):'')+' →');
        $('fit').onclick=()=>change(alternative.patch);
      }
    }
    text('teaser',p.done?p.paid?'Receipt only. No payment request.':'Keep any price already agreed. Enter a payment above for a receipt.':
      repeat ? span.cuts+' cuts in '+s.weeks+' weeks · '+money(span.net)+' for you before tax.'+(s.skips?' Skipped cuts are free.':''):
      'One visit · '+money(f.net)+' before tax.');
    const type=p.paid?'receipt':p.done?'request':'quote';
    text('read','Review '+type+' ↓');
    all('[data-copy]').forEach(el=>el.textContent='Copy '+type);
    text('messageTitle',p.paid?'Payment receipt':p.done?'Agree on payment':'Your quote');
  }
  function season(p) {
    const a=p.season, recurring=p.interval>0;
    $('calendar').hidden=$('tally').hidden=!recurring;
    $('skips').max=a.visits-1;
    text('seasonEyebrow',a.expenses>0?'03 / After costs':'03 / Take-home');
    text('runTitle',recurring?'Over the season':'What you keep');
    $('tally').innerHTML=recurring?Array.from({length:a.visits},(_,i)=>'<i class="'+(i>=a.cuts?'skip':'')+'"></i>').join(''):'';
    text('seasonDetail',recurring?state.weeks+' weeks · '+a.visits+' planned, '+a.skips+' skipped without charge. Each mark is one visit. Skips are shown at the end.':p.done?'One completed visit.':'Select a repeating schedule to compare seasonal earnings.');
    $('results').innerHTML=receipt([
      [a.cuts+' '+(a.cuts===1?'visit':'visits')+' · '+minutes(a.time), money(a.billed)],
      ['Costs',money(a.expenses)],
      ['Pay before tax',money(a.net)],
      state.reserve&&['Set aside',money(Math.round((a.net-a.kept)*100)/100)],
      ['You keep',money(a.kept),true],
      ['Per hour',money(Math.round(a.kept*6000/a.time)/100)],
      recurring&&['Per week, averaged',money(Math.round(a.kept*100/state.weeks)/100)]
    ]);
    text('leave','Set aside a share of what you earn on each cut for taxes or savings.');
  }
  function render() {
    state.skips=state.interval ? Math.min(state.skips,Math.ceil(state.weeks*7/Math.round(state.interval*7))-1) : state.skips;
    const p=estimate(state);
    sync();
    updatePins(p);
    details(p);
    board(p);
    season(p);
    $('message').value=edited||reply(state,p);
    text('paper',$('message').value);
    all('.copyStatus').forEach(el=>el.textContent='');
  }
  function change(updates) {
    const next={...state,...updates};
    const keys=Object.keys(updates);
    if('trimFeet' in updates || !['steps','feet'].includes(next.unit)) updates.allSides=false;
    if(next.unit==='lot' && keys.some(k=>['property','house','paving','beds','unit'].includes(k))){
      const {grass,frontArea,backArea}=Mowing.fromLot(next);
      if(grass>=2)Object.assign(updates,{front:true,back:true,frontArea,backArea});
    }
    if(['steps','feet'].includes(next.unit) && keys.some(k=>['frontW','frontD','backW','backD','pace','unit'].includes(k))){
      const scale=next.unit==='steps'?next.pace:1;
      for(const zone of ['front','back']){
        const area=Math.round(next[zone+'W']*next[zone+'D']*scale*scale);
        if(area>=1 && area<=acre*50) updates[zone+'Area']=area;
      }
    }
    changed=true;
    const draft=reply(state,estimate(state));
    const resetAcceptance=Object.keys(updates).some(k=>state[k]!==updates[k] && ![
      'accept','actual','spent','paid','reserve','unit','frontW','frontD','backW','backD','pace','property','house','paving','beds'
    ].includes(k));
    state={...state,...updates};
    if (resetAcceptance) state.accept=false;
    if (draft!==reply(state,estimate(state))) edited='';
    text('yardNotice','');
    text('calibration','');
    render(); save();
  }
  $('applyLot').onclick=()=>{
    const {frontArea,backArea}=Mowing.fromLot(state);
    bandChoice=null;
    change({front:true,back:true,frontArea,backArea,unit:'area'});
    $('frontArea').focus({preventScroll:true});
  };
  all('[data-band]').forEach(el=>el.onclick=()=>{bandChoice=+el.dataset.band;render();});
  function setBoth(total,unit=state.unit) {
    const frontArea=state.back?Math.round(total*.4):total;
    change({unit,...(state.front?{frontArea}:{}),...(state.back?{backArea:state.front?total-frontArea:total}:{})});
  }
  function toggle(zone) {
    const other=zone==='front'?'back':'front';
    if(state[zone] && !state[other]) {
      text('yardNotice','Keep at least one lawn selected. Add the other lawn first.');
      return;
    }
    text('yardNotice','');
    change({[zone]:!state[zone]});
  }
  for (const key of fields) {
    const el=$(key);
    el.type='number'; el.inputMode='decimal'; el.step='any';
    [el.min,el.max]=ranges[key];
    el.addEventListener('input',()=>{
      if (el.value==='' && defaults[key]!=='') return;
      let val=el.value;
      if (isArea(key)) {
        val=Math.max(1,Math.round(+val*(state.unit==='acres'?acre:1)));
      }
      change({[key]:clamp(key,val), ...(key==='offer'?{accept:false}:{})});
    });
    el.addEventListener('blur',()=>{el.value=inputValue(key);});
  }
  for (const key of ['front','back']) $(key).onclick=()=>toggle(key);
  $('wholeArea').oninput=e=>{
    if (e.target.value==='') return;
    const sqft=Math.round(e.target.value*(state.unit==='acres'?acre:1));
    setBoth(Math.max(2,Math.min(acre*50,sqft)));
  };
  $('wholeArea').onblur=()=>sizing();
  for (const key of settings.slice(2)) $(key).onchange=e=>change({[key]:e.target.checked});
  all('[data-profile]').forEach(el=>el.onclick=()=>{
    const profile=el.dataset.profile, choice=profiles[profile];
    if (profile!==state.profile) change({profile,travel:choice.travel});
  });
  all('[data-budget]').forEach(el=>el.onclick=()=>{
    const {target,minimum,overhead}=profiles[el.dataset.budget];
    change({target,minimum,overhead});
  });
  all('[data-machine]').forEach(el=>el.onclick=()=>{
    const machine=el.dataset.machine;
    change({machine,...machines[machine]});
  });
  all('[data-stage]').forEach(el=>el.onclick=()=>{
    if (state.stage!==el.dataset.stage) change({stage:el.dataset.stage,offer:'',accept:false});
  });
  all('[data-offer-for]').forEach(el=>el.onclick=()=>change({offerFor:el.dataset.offerFor}));
  all('[data-interval]').forEach(el=>el.onclick=()=>change({interval:+el.dataset.interval/7}));
  all('[data-area]').forEach(el=>el.onclick=()=>setBoth(+el.dataset.area,+el.dataset.area>=acre/4?'acres':'area'));
  all('[data-extra]').forEach(el=>el.onclick=()=>change({firstExtra:+el.dataset.extra}));
  all('[data-unit]').forEach(el=>el.onclick=()=>{
    const unit=el.dataset.unit;
    if (unit===state.unit) return;
    const updates={unit};
    if (['steps','feet'].includes(unit)) {
      const scale=unit==='steps'?state.pace:1;
      for (const zone of ['front','back']) {
        const w=zone+'W', d=zone+'D';
        if (['steps','feet'].includes(state.unit)) {
          const ratio=(state.unit==='steps'?state.pace:1)/scale;
          updates[w]=clamp(w,state[w]*ratio);
          updates[d]=clamp(d,state[d]*ratio);
        } else {
          const area=state[zone+'Area']/scale**2;
          updates[w]=clamp(w,Math.sqrt(area));
          updates[d]=clamp(d,area/updates[w]);
        }
      }
    }
    change(updates);
  });
  function toggleSize() {
    $('sizing').hidden=!$('sizing').hidden;
    $('measure').setAttribute('aria-expanded',!$('sizing').hidden);
    text('measure',$('sizing').hidden?'Measure the grass ↗':'Close measurement ×');
  }
  $('measure').onclick=toggleSize;
  $('allSides').onchange=e=>change({allSides:e.target.checked});
  $('measureApply').onclick=$('closeSize').onclick=()=>{toggleSize();$('measure').focus()};
  $('accept').onclick=()=>change({accept:!state.accept});
  $('calibrate').onclick=()=>{
    const area=Number($('testArea').value||$('testArea').placeholder);
    const time=Number($('testTime').value);
    const speed=area/time/(state.width/12*88*state.efficiency/100);
    if (!Number.isFinite(speed) || time<=0 || speed<ranges.speed[0] || speed>ranges.speed[1]) {
      text('calibration','Check your test area, minutes and mower. These values need a speed outside 0.1–20 mph.');
      return;
    }
    change({speed:clamp('speed',speed)});
    text('calibration','Using '+state.speed+' mph with your deck width and efficiency.');
  };
  $('message').oninput=e=>{changed=true;edited=e.target.value;text('paper',edited);save();};
  $('restore').onclick=()=>{edited='';change({});};
  $('print').onclick=()=>window.print();
  $('reset').onclick=()=>{
    state={...defaults}; changed=false; edited='';
    bandChoice=null;
    $('testArea').value=$('testTime').value='';
    text('calibration','');
    text('yardNotice','');
    if (!$('sizing').hidden) toggleSize();
    render();save();
  };
  all('[data-copy]').forEach(el=>el.onclick=async()=>{
    const output=el.closest('section').querySelector('.copyStatus');
    if (!$('message').value.trim()) {output.textContent='Write a message or use Rewrite first.';return;}
    try {
      await navigator.clipboard.writeText($('message').value);
      output.textContent='Copied. Ready to paste.';
    } catch {
      $('message').focus();$('message').select();
      $('reply').querySelector('.copyStatus').textContent='Message selected. Choose Copy on your device.';
    }
  });
  let stripe, lastShape;
  $('lot').onclick=e=>{
    const zone=e.target.closest('[data-tap]');
    if (zone) toggle(zone.dataset.tap);
  };
  restore();
  render();
  const follow=()=>{ $('follow').hidden=$('score').getBoundingClientRect().bottom>0; };
  window.addEventListener('scroll',follow,{passive:true});
  window.addEventListener('resize',follow);
  follow();
})();
