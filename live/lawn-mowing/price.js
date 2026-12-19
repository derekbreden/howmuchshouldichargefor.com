'use strict';

const Mowing = (() => {
  const acre = 43560;
  const profiles = {
    neighbor: {target: 24, minimum: 15, travel: 4, setup: 4, overhead: 0, machine: 'push', theirs: false},
    route: {target: 42, minimum: 35, travel: 15, setup: 6, overhead: 5, machine: 'walk', theirs: false}
  };
  const machines = {
    push: {width: 21, speed: 2, running: 4},
    walk: {width: 30, speed: 2.5, running: 7},
    rider: {width: 48, speed: 4, running: 12}
  };
  const defaults = {
    ...profiles.route, ...machines.walk, myTools:false, myBlower:false, profile: 'route', stage: 'bid',
    front: true, back: true, frontArea: 2000, backArea: 3000,
    property: '', house: '', paving: '', beds: '',
    pace: 2.5, unit: 'steps', frontW: 20, frontD: 16, backW: 24, backD: 20,
    interval: 1, weeks: 26, skips: 0, regularExtra: 25, firstExtra: 0,
    efficiency: 70, obstacles: 0, trim: true, trimFeet: '', allSides: false, trimSpeed: 35,
    blow: true, clearMin: 4, bag: false, bagMin: 10, bags: 3, bagCost: 1,
    reserve: 0, actual: '', spent: '', paid: '', offer: '', offerFor: 'each', accept: false
  };
  const ranges = {
    property:[0,50], house:[0,acre*50], paving:[0,acre*50], beds:[0,acre*50],
    frontArea:[1,acre*50], backArea:[1,acre*50], pace:[1,5], frontW:[0,10000], frontD:[0,10000],
    backW:[0,10000], backD:[0,10000], weeks:[1,52], skips:[0,51],
    regularExtra:[0,200], firstExtra:[0,300], width:[6,180], speed:[0.1,20], efficiency:[5,100],
    running:[0,1000], obstacles:[0,600], trimFeet:[0,100000], trimSpeed:[1,500],
    clearMin:[0,600], bagMin:[0,600], bags:[0,1000], bagCost:[0,100],
    travel:[0,600], setup:[0,600], overhead:[0,9999], target:[1,2000], minimum:[0,9999],
    reserve:[0,100], actual:[1,10080], spent:[0,99999], paid:[0,99999], offer:[0,99999]
  };
  const cents = n => Math.round((n+Number.EPSILON)*100)/100;
  const clamp = (key, value) => {
    if (value === '' && defaults[key] === '') return '';
    if (value === '' || !Number.isFinite(+value)) return defaults[key];
    const [lo,hi] = ranges[key];
    const x = Math.min(Math.max(lo, +value), hi);
    if (key==='property') return Math.round(x*1000000)/1000000;
    return ['weeks','skips','bags','frontArea','backArea'].includes(key) ? Math.round(x) : cents(x);
  };
  function fromLot(s) {
    const lot=Math.round(s.property*acre);
    const excluded=Math.round(+s.house + +s.paving + +s.beds);
    const grass=lot-excluded;
    return {lot,excluded,grass,frontArea:Math.round(grass*.4),backArea:grass-Math.round(grass*.4)};
  }
  function estimate(s) {
    const done = s.stage === 'done';
    const interval = done ? 0 : s.interval;
    const front = s.front ? s.frontArea : 0, back = s.back ? s.backArea : 0;
    const area = front + back;
    const perMinute = (s.width/12) * (s.speed*88) * s.efficiency/100;
    const perimeter = Math.round(2 * (s.unit==='steps'?s.pace:1) *
      ((s.front?s.frontW+s.frontD:0) + (s.back?s.backW+s.backD:0)));
    const trimFeet = s.allSides ? perimeter : s.trimFeet !== '' ? s.trimFeet : Math.round(4*Math.sqrt(area));
    const trim = s.trim ? Math.ceil(trimFeet/s.trimSpeed) : 0;
    const blow = s.blow ? s.clearMin : 0, bag = s.bag ? s.bagMin : 0;
    const fixed = trim + blow + bag + s.travel + s.setup + s.obstacles;
    const repeats = interval > 1 ? cents((interval-1)*s.regularExtra) : 0;
    const visits = interval ? Math.ceil(s.weeks*7/Math.round(interval*7)) : 1;
    const skips = Math.min(s.skips,visits-1);
    const cuts = visits - skips;
    const paid = done && s.paid !== '';
    const hasOffer = !done && s.offer !== '';
    const each = s.offerFor === 'each' && cuts>1;
    function visit(extra, first) {
      const mow = Math.ceil(area/perMinute * (1+extra/100));
      const time = done && s.actual !== '' ? s.actual : fixed + mow;
      const tools = (s.myTools ? trim : 0) + (s.myBlower ? blow : 0);
      const running = s.theirs ? (tools ? cents(s.running*tools/60) : 0) : cents(s.running*(done && s.actual !== '' ? Math.max(0, time-s.travel-s.setup) : mow+trim+blow)/60);
      const materials = s.bag ? cents(s.bags*s.bagCost) : 0;
      const expenses = done && s.spent !== '' ? s.spent : cents(running+materials+s.overhead);
      const labor = cents(time*s.target/60);
      const needed = cents(labor + expenses);
      const recommended = Math.ceil(Math.max(needed,s.minimum));
      const price = paid ? s.paid : hasOffer && s.accept && (first || each) ? s.offer : recommended;
      const net = cents(price-expenses);
      const kept = cents(net - cents(Math.max(net,0)*s.reserve/100));
      return {extra, mow, time, running, materials, expenses, labor, needed, recommended, price,
        net, kept, hourly:cents(net*60/time)};
    }
    const first = visit(s.firstExtra,true);
    const regular = visit(repeats,false);
    const later = cuts-1;
    const sum = key => cents(first[key]+regular[key]*later);
    const season = {cuts, skips, visits, time:sum('time'), billed:sum('price'), kept:sum('kept'), expenses:sum('expenses'), net:sum('net')};
    const compare = visit => ({
      difference:cents(s.offer-visit.recommended),
      net:cents(s.offer-visit.expenses),
      hourly:cents((s.offer-visit.expenses)*60/visit.time),
      minutes: Math.max(0,Math.floor((s.offer-visit.expenses)*60/s.target))
    });
    const offer = hasOffer ? {...compare(first), later:each?compare(regular):null} : null;
    return {area, front, back, perMinute, perimeter, trimFeet, trim, blow, bag, fixed, first, regular, season, offer, interval, done, paid};
  }
  const money = n => n.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:Number.isInteger(n)?0:2});
  const cadence = {0:'one visit',1:'weekly',[10/7]:'every ten days',2:'every two weeks'};
  function withinBudget(s,p) {
    if (p.done || !p.offer || s.accept || s.offer < s.minimum) return null;
    if (p.offer.difference>=0 && (!p.offer.later || p.offer.later.difference>=0)) return null;
    const patches = [
      [{bag:false},'Leave clippings on the grass'],
      [{trim:false},'Skip edge trimming'],
      [{blow:false},'Skip surface clearing'],
      [{trim:false,blow:false,bag:false},'Mow only']
    ];
    if (s.front && s.back) {
      patches.push([{back:false},'Front only'],[{front:false},'Back only'],
        [{back:false,trim:false,blow:false,bag:false},'Mow front only'],
        [{front:false,trim:false,blow:false,bag:false},'Mow back only']);
    }
    const fits=patches.map(([patch,label])=>{
      const alt=estimate({...s,...patch});
      return {patch,label,area:alt.area,price:alt.first.recommended,regular:alt.regular.recommended};
    }).filter(option=>option.price<=s.offer && (!p.offer.later || option.regular<=s.offer));
    return fits.sort((a,b)=>b.area-a.area || b.price-a.price || b.regular-a.regular)[0] || null;
  }
  function reply(s,p) {
    const {done,interval,first,regular,season} = p;
    const lawn = p.front && p.back ? 'front and back lawns' : p.front ? 'front lawn only' : 'back lawn only';
    const included = [], excluded = [];
    (s.trim?included:excluded).push('edge trimming');
    (s.blow?included:excluded).push('clearing clippings from paving');
    if (s.bag) included.push('bagging clippings for your curbside pickup');
    const list = new Intl.ListFormat('en-US');
    const scope = (included.length ? ' That includes '+list.format(included)+'.':'')+
      (excluded.length ? (done?' This excludes ':' You’d handle ')+list.format(excluded)+'.':'')+
      (s.bag?'':done?' I left the clippings on the lawn.':' Clippings stay on the lawn.');
    const hello = 'Hi! ';
    const price = money(first.price);
    const recurring = interval && season.cuts > 1;
    const equipment = s.theirs && ((s.myTools && s.trim) || (s.myBlower && s.blow))
      ? (done ? ' You provided the mower and fuel. I brought ' : ' You provide the mower and fuel. I’ll bring ') +
          list.format([s.trim && s.myTools && 'a trimmer', s.blow && s.myBlower && 'a blower'].filter(Boolean)) + '.'
      : s.theirs ? (done?' You supplied the equipment and fuel.':' You supply the equipment and fuel.') : '';
    if (p.paid) return hello + 'Thanks! I received ' + price + ' for mowing the ' + lawn + '.' + scope + equipment;
    if (done) return hello + 'For mowing the ' + lawn + ', I’d put this visit at ' + price + '.' + scope + equipment + ' Does that work for you?';
    const regularPrice = recurring && first.price !== regular.price ?
      price + ' for the first cut, then ' + money(regular.price) + ' ' + cadence[interval] :
      price + (recurring ? ' per cut, ' + cadence[interval] : ' for one visit');
    const offer = s.accept && p.offer ? (p.offer.later?'That works for each cut. ':'That works for the first visit. ') :
      p.offer && (p.offer.difference<0 || p.offer.later?.difference<0) ? 'Thanks for the offer. Here’s what I can do. ' : '';
    const rain = recurring ? ' If we skip a cut, there’s no charge. I’ll check with you before any extra work.' : '';
    return hello + offer + 'To mow the ' + lawn + ', I’d charge ' + regularPrice + '.' + scope + equipment + rain + ' Shall we pick a day?';
  }
  return {acre, fromLot, defaults, profiles, machines, ranges, clamp, estimate, money, cadence, reply, withinBudget};
})();
if (typeof module !== 'undefined') module.exports = Mowing;
