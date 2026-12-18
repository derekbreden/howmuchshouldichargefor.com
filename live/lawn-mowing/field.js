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
  let state = {...defaults};
  let changed = false;
  let edited = '';
  const settings = ['front','back','trim','blow','bag','theirs'];
  const choices = {stage:['bid','done'],interval:[0,1,2],unit:['steps','feet','area','acres'],profile:Object.keys(profiles),machine:Object.keys(machines)};
  const fields = Object.keys(ranges);
  function restore() {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey));
      if (!stored) return;
      for (const key of fields) if (key in stored) state[key] = clamp(key,stored[key]);
      for (const key of [...settings,'accept']) if (typeof stored[key] === 'boolean') state[key] = stored[key];
      for (const [key, list] of Object.entries(choices)) if (list.includes(stored[key])) state[key] = stored[key];
      if (!(state.front && state.frontArea || state.back && state.backArea)) state={...defaults};
      else {
        if (typeof stored.edited === 'string') edited = stored.edited;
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
    $('running').disabled = state.theirs;
  }
  function sizing() {
    const s = state;
    const sides = ['steps','feet'].includes(s.unit);
    $('sides').hidden=!sides;
    $('direct').hidden=sides;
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
    text('measureApply',valid ? 'Use '+number(total)+' ft² of grass' : 'Use 1 ft² to 50 acres per lawn');
  }
  function updatePins(p) {
    const s=state;
    for (const key of ['front','back']) {
      const pin=$(key);
      const active = !!p[key];
      stripe(key,s[key+'Area'],s.width);
      pin.setAttribute('aria-pressed', active);
      const mins = p.area ? Math.round(p.first.mow*p.front/p.area) : 0;
      const share = key==='front' ? mins : p.first.mow-mins;
      pin.querySelector('span').textContent = active ? (share ? share+'m' : '<1m') : '';
      pin.setAttribute('aria-label',(key==='front'?'Front lawn':'Back lawn')+', '+number(s[key+'Area'])+' square feet'+(active?', '+(share||'under one')+' mowing minutes':''));
      document.querySelector('[data-zone="'+key+'"]').classList.toggle('off',!active);
      $(key+'Mower').style.display = active ? '' : 'none';
    }
    const acres=+(p.area/acre).toFixed(3);
    const showAcres=p.area>=acre || s.unit==='acres' && acres>0;
    text('totalArea',showAcres ? acres+' acre'+(acres===1?'':'s')+' of grass' : number(p.area)+' ft² of grass');
    if (!$('testArea').value) $('testArea').placeholder=p.area;
    for (const group of ['area','extra','profile','unit','stage','interval','machine']) {
      let value=group==='area' ? p.area : group==='extra'?s.firstExtra:s[group];
      if (group==='machine' && Object.keys(machines[s.machine]).some(k=>s[k]!==machines[s.machine][k])) value=null;
      for (const el of all('[data-'+group+']')) el.setAttribute('aria-pressed',String(value)===el.dataset[group]);
    }
    text('profileNote',s.width+'″ mower · '+money(s.target)+'/hr ↓');
    $('profileNote').title='Edit equipment, pay and travel';
    text('state',changed?'Your yard':'US example');
    sizing();
  }
  const receipt = rows=>rows.filter(Boolean).map(([label,amount,big])=>'<div class="receipt'+(big?' big':'')+'"><span>'+label+'</span><b>'+amount+'</b></div>').join('');
  function details(p) {
    const s=state, f=p.first;
    const actual=p.done&&nonempty('actual'), spent=p.done&&nonempty('spent');
    $('trimSettings').hidden = $('trimNote').hidden = !s.trim;
    $('trimFeet').placeholder = number(p.trimFeet);
    text('trimNote',nonempty('trimFeet')?'Your edge length applies to all selected grass together. Clear it to estimate a square perimeter.':'Estimate uses a square perimeter of '+number(p.trimFeet)+' feet. Enter the actual length for fences, beds and sidewalks.');
    $('clearLabel').hidden=!s.blow;
    $('bagSettings').hidden=!s.bag;
    for (const k of ['trim','blow','bag']) {
      const alt = estimate({...s,[k]:!s[k]}).first.recommended;
      const gap = s[k]?f.recommended-alt:alt-f.recommended;
      text(k+'Delta',(s[k]?'':'Add ')+priceDifference(gap));
    }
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
      ['Suggested first cut',money(f.recommended),true],
      f.price!==f.recommended&&['Your chosen price',money(f.price),true]
    ]);
    text('why', (actual?'Actual total time replaces all estimated minutes. ':'')+
      (spent?'Your expenses replace the estimated costs. ':s.theirs?'No equipment costs charged to you. ':actual?'Fuel and wear use the actual minutes less estimated travel and setup. ':'Fuel and wear cover mowing, trimming and clearing time. ')+
      'The visit minimum applies once. Round the suggestion up to a whole dollar.');
    const band = p.area<=acre/4?[41,61]:p.area<=acre/2?[49,69]:p.area<=acre?[59,114]:p.area<=2*acre?[99,264]:null;
    const range = band?money(band[0])+'–'+money(band[1]):'';
    const compare = band?(f.price<band[0]?'below':f.price>band[1]?'above':'within'):'';
    text('benchmark',band?'Pro reference '+range+' / visit ↘':'How to check a local price ↓');
    text('range',band?'Your '+money(f.price)+' is '+compare+' the '+range+' US pro range per visit for '+(p.area<=acre/4?'up to ¼ acre':p.area<=acre/2?'¼ to ½ acre':p.area<=acre?'½ to 1 acre':'1 to 2 acres')+'. Compare the same trimming, trip and grass height. This range never changes your quote.':'Above two acres the types of property vary widely. Use a local comparison for a similarly sized job.');
  }
  function board(p) {
    const s=state, f=p.first, r=p.regular, o=p.offer, span=p.season;
    $('worked').hidden=!p.done;
    $('frequency').hidden=p.done;
    text('boardName',p.done?'Visit check':'Your quote');
    for (const button of all('[data-interval]')) {
      const interval = Number(button.dataset.interval);
      const alt = estimate({...s,interval});
      button.querySelector('strong').textContent=money(interval ? alt.regular.price : f.price);
    }
    text('ask',money(f.price));
    text('followPrice',money(f.price)+' · '+minutes(f.time)+' ↑');
    $('ask').className = $('ask').textContent.length>7?'long':$('ask').textContent.length>4?'medium':'';
    const repeat = span.cuts>1;
    const different=repeat&&r.price!==f.price;
    text('per',p.done?(s.accept?'Price received':'Visit estimate'):different?'First cut':repeat?'Each cut':'One cut');
    text('then',different?'Then '+money(r.price)+' '+Mowing.cadence[p.interval]:repeat?span.cuts+' visits · '+money(span.billed):'For this yard');
    text('take',money(f.hourly)+'/hr after costs');
    $('take').href='#costs';
    text('duration',minutes(f.time)+' total');
    const actual=p.done&&nonempty('actual');
    const groups=actual?[[f.time,'Total incl. trip']]:[[f.mow,'Mow'],[p.trim+p.blow+p.bag+s.obstacles,'Extras'],[s.travel+s.setup,'Trip & setup']];
    all('.split span').forEach((bar,i)=>{
      bar.hidden=!groups[i]?.[0];
      bar.style.flex=groups[i]?.[0]||0;
    });
    $('key').innerHTML=groups.map(([m,label])=>'<span>'+label+' '+number(m)+'m</span>').join('');
    text('offerLabel',p.done?'What they paid':'Check a first-cut offer');
    $('offerResult').hidden=!o;
    if (o) {
      const reason = o.net<0?'It leaves '+money(-o.net)+' of your expenses unpaid.':
        o.hourly<s.target?'At your pay goal, this buys '+minutes(o.minutes)+' with the same costs.':
        s.offer<s.minimum?'This covers your time but falls below your visit minimum.':'That meets your pay goal and minimum.';
      text('verdict', money(s.offer)+' pays '+money(o.hourly)+'/hr after costs. '+reason+' Suggested '+money(f.recommended)+'.');
      text('accept',s.accept?'Use the suggested price':p.done?'Use actual payment':'Use offer for first cut');
      $('accept').setAttribute('aria-pressed',s.accept);
      const alternative=Mowing.withinBudget(s,p);
      $('fit').hidden=!alternative;
      if (alternative) {
        text('fit',alternative.label+' for '+money(alternative.price)+' →');
        $('fit').onclick=()=>change(alternative.patch);
      }
    }
    text('teaser', p.done?s.accept?'The message confirms receipt of payment.':'Check the time and costs above before sending. Keep any price you already agreed.':
      repeat ? (span.expenses?'After '+money(span.expenses)+' in costs, you earn ':'You earn ')+money(span.net)+' across '+span.cuts+' visits before tax.':
      'After '+money(f.expenses)+' in costs, you earn '+money(f.net)+' before tax.');
    all('[data-copy]').forEach(el=>el.textContent=p.done?'Copy message':'Copy quote');
    text('messageTitle',p.done?s.accept?'Confirm payment':'Agree on payment':'Your quote');
  }
  function season(p) {
    const a=p.season, recurring=p.interval>0;
    $('calendar').hidden=$('tally').hidden=!recurring;
    $('skips').max=a.visits-1;
    text('runTitle',recurring?'Over the season':'What you keep');
    $('tally').innerHTML=recurring?Array.from({length:state.weeks},(_,i)=>'<i class="'+(i%p.interval?'betweenCuts':i/p.interval>=a.cuts?'skip':'')+'"></i>').join(''):'';
    text('seasonDetail',recurring?state.weeks+' weeks · '+a.visits+' planned, '+a.skips+' skipped without charge. Each mark is one week. Skips are shown at the end.':'Select a repeating schedule to compare seasonal earnings.');
    $('results').innerHTML=receipt([
      [a.cuts+' '+(a.cuts===1?'visit':'visits')+' · '+minutes(a.time), money(a.billed)],
      ['Costs',money(a.expenses)],
      ['Pay before tax',money(a.net)],
      state.reserve&&['Set aside',money(Math.round((a.net-a.kept)*100)/100)],
      ['You keep',money(a.kept),true],
      ['Per hour',money(Math.round(a.kept*6000/a.time)/100)],
      recurring&&['Per week, averaged',money(Math.round(a.kept*100/state.weeks)/100)]
    ]);
    text('leave','Set aside a share of positive earnings per visit for taxes or savings. No tax rate is assumed.');
  }
  function render() {
    state.skips=state.interval ? Math.min(state.skips,Math.ceil(state.weeks/state.interval)-1) : state.skips;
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
    changed=true;
    const draft=reply(state,estimate(state));
    state={...state,...updates};
    if (draft!==reply(state,estimate(state))) edited='';
    text('yardNotice','');
    text('calibration','');
    render(); save();
  }
  function setBoth(total) {
    const frontArea=state.back?Math.round(total*.4):total;
    change({...(state.front?{frontArea}:{}),...(state.back?{backArea:state.front?total-frontArea:total}:{})});
  }
  function toggle(zone) {
    const other=zone==='front'?'back':'front';
    if(state[zone] && !state[other]) {
      text('yardNotice','Keep at least one lawn selected. Add the other lawn first.');
      document.querySelector('.instruction').textContent='Add the other lawn before removing this one.';
      return;
    }
    document.querySelector('.instruction').textContent='Tap a lawn to add or remove it.';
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
    if (profile!==state.profile) change({profile,...choice,...machines[choice.machine]});
  });
  all('[data-machine]').forEach(el=>el.onclick=()=>{
    const machine=el.dataset.machine;
    change({machine,...machines[machine]});
  });
  all('[data-stage]').forEach(el=>el.onclick=()=>change({stage:el.dataset.stage,accept:false}));
  all('[data-interval]').forEach(el=>el.onclick=()=>change({interval:+el.dataset.interval}));
  all('[data-area]').forEach(el=>el.onclick=()=>setBoth(+el.dataset.area));
  all('[data-extra]').forEach(el=>el.onclick=()=>change({firstExtra:+el.dataset.extra}));
  all('[data-unit]').forEach(el=>el.onclick=()=>change({unit:el.dataset.unit}));
  function toggleSize() {
    $('sizing').hidden=!$('sizing').hidden;
    $('measure').setAttribute('aria-expanded',!$('sizing').hidden);
    text('measure',$('sizing').hidden?'Use steps or exact size ↗':'Close measurement ×');
  }
  $('measure').onclick=$('closeSize').onclick=toggleSize;
  $('measureApply').onclick=()=>{
    const updates={};
    for (const zone of ['front','back']) if (state[zone]) updates[zone+'Area']=Math.round(state[zone+'W']*state[zone+'D']*(state.unit==='feet'?1:state.pace**2));
    change(updates); toggleSize(); $('measure').focus();
  };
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
    $('testArea').value=$('testTime').value='';
    text('calibration','');
    document.querySelector('.instruction').textContent='Tap a lawn to add or remove it.';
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
  const stripe=drawLot($('lot'));
  all('[data-tap]').forEach(el=>el.addEventListener('click',()=>toggle(el.dataset.tap)));
  restore();
  render();
  const follow=()=>{ $('follow').hidden=$('score').getBoundingClientRect().bottom>0; };
  window.addEventListener('scroll',follow,{passive:true});
  window.addEventListener('resize',follow);
  follow();
})();
