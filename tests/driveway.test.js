const test = require('node:test');
const assert = require('node:assert/strict');
const {defaults,price,letter,cents,unitBid} = require('../live/pressure-washing-a-driveway/math.js');

const job = changes => ({ ...defaults, ...changes });
const estimate = changes => price(job(changes));

test('One visit includes round trip, setup, supplies and time for every pass', () => {
  const drive = estimate();
  assert.equal(drive.quote,220);
  assert.equal(drive.expenses,26);
  assert.equal(drive.time,194);
  assert.equal(drive.perHour,60);
  assert.equal(drive.week,582);
  assert.equal(drive.season,23280);
  assert.equal(drive.walkDelta,24);
  const walk = estimate({walk:true});
  assert.equal(walk.quote,244);
  assert.equal(walk.totalArea,920);
  assert.equal(walk.fixed,drive.fixed);
  const stains = estimate({walk:true,stains:0b1000000001,passes:2});
  assert.equal(stains.quote,436);
  assert.equal(stains.totalArea,920);
  assert.equal(stains.fullWork,1880);
  assert.equal(stains.stainArea,160);
  assert.equal(stains.treatment,32);
  assert.equal(stains.perHour,60);
  assert.equal(stains.walk,24);
});
test('The minimum absorbs some or all of the optional walk', () => {
  for(const [area,added] of [[100,0],[200,0],[250,9],[300,19],[325,24],[400,24]]) {
    const base={sizeMode:'area',area};
    const plan=estimate(base);
    const extra=estimate({...base,walk:true});
    assert.equal(plan.walkDelta,added);
    assert.equal(extra.walkDelta,added);
    assert.equal(extra.quote-plan.quote,added);
    assert.equal(extra.minimumThreshold.toFixed(3),'325.000');
  }
});
test('A large area-only driveway does not require invented sides', () => {
  const s=job({sizeMode:'area',area:6400});
  const p=price(s);
  assert.equal(p.area,6400);
  assert.equal(p.quote,1340);
  assert.match(letter(s),/6,400 sq ft, 1 pass/);
  assert.doesNotMatch(letter(s),/40 × 20/);
  assert.match(letter(s),/Walkway and walls excluded/);
});
test('A neighbor’s $150 and eight actual hours show take-home. A completed job can have credit',()=>{
  const s=job({stage:'done',actual:8,outlay:30,override:150,deposit:160,customer:'neighbor',reserved:20});
  const p=price(s);
  assert.equal(p.time,480);
  assert.equal(p.margin,120);
  assert.equal(p.perHour,12);
  assert.equal(p.recommended,510);
  assert.equal(p.billBalance,-10);
  const note=letter(s);
  assert.match(note,/Hi neighbor!/);
  assert.match(note,/Credit of \$10/);
  assert.doesNotMatch(note,/\$510/);
  assert.match(letter({...s,deposit:150}),/Paid in full/);
  assert.equal(estimate({...s,stage:'quote',override:''}).quote,220);
});
test('Water, travel, helper pay, extra prep and custom pace affect the calculation once',()=>{
  const s=job({bring:true,block:true,extraTime:10,extraCost:4,helper:15,minutes:12,patch:80,rental:25});
  const p=price(s);
  assert.equal(p.fixedCost,54);
  assert.equal(p.fixedMin,80);
  assert.equal(p.washMin,120);
  assert.equal(p.time,200);
  assert.equal(p.expenses,120);
  assert.equal(p.quote,320);
  assert.equal(p.perHour,60);
  const discounted=estimate({...s,override:100,reserved:30});
  assert.equal(discounted.net,-20);
  assert.equal(discounted.reserve,0);
  assert.equal(discounted.perHour,-6);
  assert.match(letter(s),/Water supplied by me/);
});
test('A changed job shows the difference and the surface to confirm',()=>{
  const note=letter(job({stage:'change',prior:220,walk:true,customer:'company',stains:1}));
  assert.match(note,/Revised driveway estimate/);
  assert.match(note,/\$260/);
  assert.match(note,/\$40 above the original \$220/);
  assert.match(note,/Walkway · 30 × 4 ft/);
  assert.match(note,/Extra pass over about 80 sq ft/);
  assert.doesNotMatch(note,/Walkway and walls excluded/);
});
test('Line items reconcile to the cent, including a pinned zero or a free job with no expenses',()=>{
  const free=estimate({hourly:0,minimum:0,consumables:0,truck:0});
  assert.equal(free.quote,0);
  assert.equal(free.perHour,0);
  assert.equal(free.minimumThreshold,null);
  for(const walk of [false,true]){
    for(const override of ['',0,184.12]){
      for(let stains=0;stains<1024;stains+=7){
        const p=estimate({length:15.4,width:7.9,patch:177,minutes:17.3,walk,override,stains});
        assert.equal(cents(p.fixed+p.base+p.treatment+(walk?p.walk:0)+p.minimumGap+p.adjusted),p.quote);
        assert.equal(cents(p.net+p.expenses+p.reserve),p.quote);
      }
    }
  }
});
test('A revision keeps the negotiated amount while allowing explicit full repricing',()=>{
  const {stage,selectPricing}=require('../live/pressure-washing-a-driveway/math.js');
  const revision=stage(job({override:150}),'change');
  assert.equal(revision.priorCalc,220);
  assert.equal(revision.prior,150);
  assert.equal(price(revision).quote,150);
  const added={...revision,walk:true};
  assert.equal(price(added).quote,174);
  assert.match(letter(added),/\$24 above the original \$150/);
  assert.doesNotMatch(letter(added),/\$220|\$244/);
  const repriced=selectPricing(added,true);
  assert.equal(price(repriced).quote,244);
  assert.equal(price(selectPricing(repriced,false)).quote,174);
  assert.equal(price(stage(added,'done')).quote,174);
  assert.equal(price({...revision,hourly:80}).quote,150);
  assert.equal(price({...revision,walk:true,hourly:80}).quote,181.2);
  assert.equal(price(stage(job({override:0}),'change')).quote,0);
});
test('When the scope shrinks, credit only the removed work, without a negative quote',()=>{
  const {stage}=require('../live/pressure-washing-a-driveway/math.js');
  const revised=stage(job({walk:true,override:160}),'change');
  assert.equal(price({...revised,walk:false}).quote,136);
  assert.equal(price({...revised,walk:false,prior:12}).quote,0);
});
test('Actual expenses affect earnings on an agreed job, with a separate no-price option',()=>{
  const {stage,selectPricing}=require('../live/pressure-washing-a-driveway/math.js');
  const held={...stage(job(),'done'),actual:8,outlay:30,deposit:150};
  assert.equal(price(held).quote,220);
  assert.equal(price(held).billBalance,70);
  assert.equal(price(held).recommended,510);
  assert.match(letter(held),/Balance due \$70/);
  const proposed=selectPricing(held,true);
  assert.equal(price(proposed).quote,510);
  assert.match(letter(proposed),/propose \$510/);
  assert.doesNotMatch(letter(proposed),/Balance due/);
  assert.equal(price(selectPricing(proposed,false)).billBalance,70);
});
test('Blocked access adds an editable explanation and the net total, never individual expenses',()=>{
  const {stage}=require('../live/pressure-washing-a-driveway/math.js');
  const current={...stage(job({override:150}),'change'),block:true,extraTime:45,extraCost:20,prepReason:'Move the stacked patio chairs before washing'};
  assert.equal(price(current).quote,215);
  assert.match(letter(current),/\$65 above the original \$150/);
  assert.match(letter(current),/Move the stacked patio chairs/);
  assert.doesNotMatch(letter(current),/\$20\b|\$45\b|\$60\b/);
  assert.doesNotMatch(letter({...current,block:false}),/patio chairs/);
});

test('A price per square foot can include one trip or add it once, regardless of extra passes',()=>{
  const s=job({walk:true,stains:1});
  const bid=unitBid(s,.2,false);
  assert.equal(bid.total,184);
  assert.equal(bid.difference,-76);
  const trip=unitBid(s,.2,true);
  assert.equal(trip.total,244);
  assert.equal(trip.difference,-16);
  assert.equal(trip.hourly,price({...s,override:244}).perHour);
  assert.equal(unitBid(job({}),.275,false).difference,0);
  assert.equal(unitBid(job({area:6400,sizeMode:'area'}),.275,false).difference,420);
});

test('An unnamed prep charge never promises unrelated access work',()=>{
  const s=job({block:true,extraCost:5,extraTime:15});
  assert.equal(price(s).quote,240);
  assert.match(letter(s),/Extra prep/);
  assert.doesNotMatch(letter(s),/Clearing access/);
  assert.match(letter({...s,prepReason:'Treat the oil spot'}),/Treat the oil spot/);
});
