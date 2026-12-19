"use strict";

const Driveway = (() => {
  const defaults = {
    sizeMode: 'sides', length: 40, width: 20, area: 800, stains: 0,
    walk: false, walkLength: 30, walkWidth: 4, passes: 1,
    patch: 100, minutes: 18, hourly: 60, helper: 0,
    travel: 30, setup: 20, truck: 10, rental: 0, consumables: 2,
    bring: false, waterCost: 15, waterTime: 20,
    minimum: 125, override: '', comparison: '', reserved: 0, weekly: 3, weeks: 40,
    stage: 'quote', customer: 'homeowner', actual: '', outlay: '', prior: '',
    priorCalc: '', priorScope: null, reprice: false, agreed: '', prepReason: '',
    currency: 'USD', deposit: 0, block: false, extraCost: 0, extraTime: 0
  };
  const ranges = {
    length:[1,2000], width:[1,2000], area:[1,4000000], walkLength:[1,2000], walkWidth:[1,2000],
    patch:[1,100000], minutes:[0.1,1440], hourly:[0,10000], helper:[0,10000], passes:[1,4],
    travel:[0,1440], setup:[0,1440], truck:[0,100000], rental:[0,100000], consumables:[0,10000],
    waterCost:[0,100000], waterTime:[0,1440], minimum:[0,100000], override:[0,100000000],
    comparison:[0,100000000], reserved:[0,100], weekly:[0,1000], weeks:[0,52], actual:[0.01,10000],
    outlay:[0,100000000], prior:[0,100000000], deposit:[0,100000000], extraCost:[0,100000], extraTime:[0,1440]
  };
  const cents = x => {
    const value = Math.round((x + Number.EPSILON * Math.abs(x)) * 100);
    return value === 0 ? 0 : value / 100;
  };
  const scopeKeys = ['sizeMode','length','width','area','walk','walkLength','walkWidth','stains','passes',
    'block','extraCost','extraTime','bring','waterCost','waterTime','travel','setup','rental','truck'];
  function stage(s,next) {
    const p=price(s);
    const updated={...s,stage:next};
    if(next==='change'){
      updated.prior=p.quote;
      updated.priorCalc=price({...s,stage:'quote'}).recommended;
      updated.priorScope=Object.fromEntries(scopeKeys.map(k=>[k,s[k]]));
      updated.override='';
      updated.reprice=false;
    }else if(next==='done'){
      updated.agreed=p.quote;
      updated.override=p.quote;
    }else if(s.stage==='change'){
      updated.override=p.quote;
    }
    return updated;
  }
  function selectPricing(s,useCalculation) {
    const updated={...s,override:''};
    if(s.stage==='change') updated.reprice=useCalculation;
    if(s.stage==='done'){
      if(s.override!=='')updated.agreed=s.override;
      if(!useCalculation)updated.override=updated.agreed!==''?updated.agreed:price({...s,stage:'quote'}).recommended;
    }
    return updated;
  }
  const pop = mask => mask.toString(2).replace(/0/g,'').length;
  function dimensions(s) {
    const length = s.sizeMode === 'area' ? Math.sqrt(s.area * 2) : s.length;
    const width = s.sizeMode === 'area' ? s.area / length : s.width;
    return {length, width, area: s.sizeMode === 'area' ? s.area : cents(length * width)};
  }
  function price(s) {
    const {length,width,area} = dimensions(s);
    const marked = pop(s.stains);
    const stainArea = area * marked / 10;
    const walkArea = cents(s.walkLength * s.walkWidth);
    const totalArea = area + (s.walk ? walkArea : 0);
    const driveWork = area * s.passes;
    const fullWork = driveWork + stainArea + (s.walk ? walkArea : 0);
    const waterMin = s.bring ? s.waterTime : 0;
    const fixedMin = s.travel + s.setup + waterMin + (s.block ? s.extraTime : 0);
    const fixedCost = cents(s.truck + s.rental + (s.bring ? s.waterCost : 0) + (s.block ? s.extraCost : 0));
    const pace = s.minutes / s.patch;
    const washMin = fullWork * pace;
    const forecastMin = fixedMin + washMin;
    const actualTime = s.stage === 'done' && s.actual !== '';
    const actualCost = s.stage === 'done' && s.outlay !== '';
    const time = actualTime ? s.actual * 60 : forecastMin;
    const expenses = actualCost ? s.outlay : cents(fixedCost + fullWork * s.consumables / 100 + time * s.helper / 60);
    const rate = (s.hourly + s.helper) * pace / 60 + s.consumables / 100;
    const fixed = cents(fixedCost + fixedMin * (s.hourly + s.helper) / 60);
    const base = cents(driveWork * rate);
    const treatment = cents(stainArea * rate);
    const walk = cents(walkArea * rate);
    const rawDrive = cents(fixed + base + treatment);
    const raw = cents(rawDrive + (s.walk ? walk : 0));
    // A minimum applies once to the whole visit, even when it includes two surfaces.
    const due = amount => Math.max(s.minimum, amount);
    const customActual = actualTime || actualCost;
    const subtotal = customActual ? cents(expenses + time * s.hourly / 60) : raw;
    const minimumGap = cents(due(subtotal) - subtotal);
    const recommended = due(subtotal);
    const revising=s.stage==='change' && s.prior!=='' && s.priorCalc!=='';
    // Compare both sets of work at today's rates so a rate edit can't reprice the agreed part.
    const originalAtCurrentRates=revising && s.priorScope
      ? price({...s,...s.priorScope,stage:'quote',override:''}).recommended : s.priorCalc;
    const changeAmount=revising?cents(recommended-originalAtCurrentRates):0;
    const carry=revising && !s.reprice && s.override==='';
    const quote = s.override!==''?s.override:carry?Math.max(0,cents(s.prior+changeAmount)):recommended;
    const adjusted = cents(quote - recommended);
    const walkDelta = cents(due(cents(rawDrive + walk)) - due(rawDrive));
    const margin = cents(quote - expenses);
    const reserve = cents(Math.max(0,margin) * s.reserved / 100);
    const net = cents(margin - reserve);
    const perHour = net * 60 / time;
    const week = cents(net * s.weekly);
    const season = cents(week * s.weeks);
    const billBalance = cents(quote - s.deposit);
    const minimumThreshold = rate > 0 ? Math.max(0, (s.minimum - fixed) / rate) : null;
    return {changeAmount,carry,originalAtCurrentRates,length,width,area,marked,stainArea,walkArea,totalArea,driveWork,fullWork,waterMin,
      fixedMin,fixedCost,pace,washMin,forecastMin,actualTime,actualCost,time,expenses,rate,fixed,
      base,treatment,walk,rawDrive,customActual,subtotal,minimumGap,recommended,quote,adjusted,
      walkDelta,margin,reserve,net,perHour,week,season,billBalance,minimumThreshold};
  }

  function unitBid(s, rate, plusTrip) {
    const p=price(s);
    const total=cents(p.totalArea*rate+(plusTrip?p.fixed:0));
    const offer=price({...s,override:total});
    return {total,hourly:offer.perHour,difference:cents(total-p.recommended)};
  }

  function format(s) {
    const n = (x, decimals=2) => x.toLocaleString('en-US',{maximumFractionDigits:decimals});
    const money = (x, places=2) => {
      const exact = Number(x.toFixed(places)) || 0;
      return exact.toLocaleString('en-US',{style:'currency',currency:s.currency,
        maximumFractionDigits:places,minimumFractionDigits:Number.isInteger(exact) ? 0 : 2});
    };
    const elapsed = x => {
      if (x > 0 && x < 1) return '<1 min';
      const minutes = Math.round(x);
      return (minutes >= 60 ? Math.floor(minutes/60)+' hr ' : '') + (minutes % 60 || !minutes ? minutes % 60 + ' min' : '');
    };
    return {n,money,elapsed};
  }
  function letter(s,p=price(s)) {
    const {n,money}=format(s);
    const done=s.stage==='done', change=s.stage==='change', neighbor=s.customer==='neighbor', business=s.customer==='company';
    const currency=s.currency==='USD'?'':' '+s.currency;
    const fee=money(p.quote)+currency;
    const subject=done?'Driveway wash summary':change?'Revised driveway estimate':'Driveway estimate';
    const hi=business?subject+'\n':neighbor?'Hi neighbor! ':done||change?'Hi! ':'Hi, ';
    const proposal=done && s.override==='';
    const lead=proposal?'For the completed wash I propose '+fee+'.':done?'The total for the completed wash is '+fee+'.':change?'The updated total is '+fee+'.':business?'The proposed total is '+fee+'.':'I can wash the driveway'+(s.walk?' and walkway':'')+' for '+fee+'.';
    let compare='';
    if(change && s.prior!=='') {
      const delta=cents(p.quote-s.prior);
      compare=delta?' That’s '+money(Math.abs(delta))+(delta>0?' above':' below')+' the original '+money(s.prior)+'.':' The price is unchanged.';
    }
    const scope=['Driveway · '+n(p.area)+' sq ft'+(s.sizeMode==='sides'?' ('+n(p.length)+' × '+n(p.width)+' ft)':'')+', '+s.passes+(s.passes===1?' pass':' passes')];
    if(p.marked)scope.push('Extra pass over about '+n(p.stainArea,3)+' sq ft of marked areas');
    if(s.walk)scope.push('Walkway · '+n(s.walkLength)+' × '+n(s.walkWidth)+' ft, one pass');
    if(s.block)scope.push('Extra prep'+(s.prepReason.trim()?' · '+s.prepReason.trim():''));
    scope.push((s.bring?'Water supplied by me':'Water from your outdoor tap')+', setup and rinse');
    const exceptions=(s.walk?'Walls':'Walkway and walls')+' excluded. '+(done?'':'Some marks may remain. I’ll check with you before adding any work.');
    const bill=p.billBalance<0?'Credit of '+money(-p.billBalance)+'.':p.billBalance===0?'Paid in full.':'Balance due '+money(p.billBalance)+'.';
    const end=proposal?(s.deposit?'Received '+money(s.deposit)+'. ':'')+'Please confirm this price before we settle up.':done?(s.deposit?'Received '+money(s.deposit)+'. ':'')+bill+' Thank you!':change?'Please confirm the revised scope and total before I proceed.':neighbor?'Would that work for you? Tell me what day suits you.':'If this looks good, please confirm the scope and a day that works.';
    return hi+lead+compare+'\n\n• '+scope.join('\n• ')+'\n\n'+exceptions.trim()+'\n'+end;
  }
  return {defaults,ranges,cents,dimensions,price,unitBid,format,letter,scopeKeys,stage,selectPricing};
})();
if (typeof module === 'object' && module.exports) module.exports=Driveway;
