'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { initial, calculate, comparison, message, agreement } = require('../live/editing-a-video/estimate.js');

function quote(over = {}) {
  const state = {...initial, ...over};
  const r = calculate(state);
  assert.equal(r.total, r.lines.reduce((sum,line)=>sum+line.amount,0));
  assert.equal(r.mins, r.lines.reduce((sum,line)=>sum+line.mins,0));
  assert.equal(r.net, r.total - Math.round(state.cost*100) - r.fee - r.reserve);
  const letter = message(state,r,n=>'$'+(n/100).toFixed(2));
  assert.doesNotMatch(letter, /undefined|null|NaN|Infinity/);
  assert.ok(letter.includes('$'+(r.total/100).toFixed(2)));
  return {...r,letter};
}

test('An hour of source material makes a one-minute promo',()=>{
  const a=quote();
  assert.equal(a.mins,180);
  assert.equal(a.total,12000);
  assert.equal(a.hourly,4000);
  assert.match(a.letter,/60 min of supplied footage/);
  assert.match(a.letter,/1 min landscape master/);
  assert.equal(quote({raw:120}).total,16000);
  assert.equal(quote({duration:120}).mins,205);
  assert.equal(quote({raw:120,speed:2}).total,a.total);
  assert.equal(quote({duration:30}).mins,168);
});

test('Matching versions share the cut and captions, short edits add unique time',()=>{
  const vertical=quote({versions:['9:16']});
  assert.equal(vertical.mins,270);
  assert.equal(vertical.total,18000);
  assert.equal(vertical.files,2);
  assert.equal(quote({versions:['9:16'],captions:true}).mins,285);
  const pack=quote({versions:['9:16','1:1'],captions:true,count:2,short:30,rounds:2});
  assert.equal(pack.files,5);
  assert.equal(pack.mins,180+180+90+30+30);
  assert.match(pack.letter,/2 vertical cutdowns of 30 sec each/);
  assert.match(pack.letter,/2 rounds of consolidated feedback/);
  assert.equal(quote({duration:15,short:30,count:2}).shorts,15);
});

test('An agreed fixed amount carries forward when the client adds an export',()=>{
  const data = {agreed:agreement({...initial,price:100}),versions:['9:16']};
  const b=quote(data);
  assert.equal(b.extra,6000);
  assert.equal(b.total,16000);
  assert.deepEqual(comparison(data,b),[{name:'Reframe 9:16',amount:6000}]);
  assert.match(b.letter,/Reframe 9:16 \+\$60/);
  const c=quote({...data,rounds:0,price:145});
  assert.equal(c.extra,4500);
  assert.equal(comparison(data,c).reduce((n,row)=>n+row.amount,0),4500);
});

test('Costs, a friend discount and platform fees recover the right amounts',()=>{
  const s=quote({client:'Friend',cost:20,discount:25,fee:20,reserve:10,budget:100});
  assert.equal(s.total,13750);
  assert.equal(s.standard,17500);
  assert.equal(s.net,8100);
  assert.equal(s.hourly,2700);
  assert.equal(s.offerPay.hourly,1800);
  assert.equal(s.offerMinutes,120);
  assert.equal(s.gross,2500);
  assert.match(s.letter,/regular quote would be \$175/);
  const loss=quote({budget:0,price:0,cost:30,reserve:15});
  assert.equal(loss.offerMinutes,0);
  assert.equal(loss.reserve,0);
  assert.equal(loss.net,-3000);
});

test('Already completed work uses the recorded total even with extra outputs',()=>{
  const a=quote({invoice:true,client:'Business',already:4.25,rate:20,count:3,project:true,rounds:0});
  assert.equal(a.total,8500);
  assert.equal(a.mins,255);
  assert.match(a.letter,/completed edit/);
  assert.doesNotMatch(a.letter,/first cut|ready within/);
  assert.match(a.letter,/editable project/);
  assert.match(a.letter,/No revisions/);
});

test('Rounded line items always reconcile with mixed rates, time and fees',()=>{
  for (let n=1;n<=100;n++) {
    const a=quote({duration:n*5,rate:n*.33,fee:9.2,cost:1.29,discount:20,rush:40,
      count:n%5,rounds:n%4,captions:n%2===1,raw:n,versions:['9:16'],reserve:14.5});
    assert.equal(a.net+a.reserve,a.labour+Math.round(a.labour*.4)-Math.round(a.labour*.2));
  }
});

test('Five recorded hours against a $100 agreement change pay, not the fee',()=>{
  const agreed=agreement({...initial,price:100});
  const paid=quote({agreed,already:5,invoice:true});
  assert.equal(paid.total,10000);
  assert.equal(paid.extra,0);
  assert.equal(paid.hourly,2000);
  assert.equal(paid.payMinutes,300);
  assert.doesNotMatch(paid.letter,/\$180|Hours worked|previous price/);
  const rebill=quote({agreed,already:5,invoice:true,price:200});
  assert.equal(rebill.extra,10000);
  assert.equal(rebill.total,20000);
  assert.equal(quote({agreed,rate:75,speed:2,setup:90,fee:10,discount:20}).total,10000);
});

test('An agreement based on recorded time still prices newly requested exports',()=>{
  for(const already of [3,5]){
    const agreed=agreement({...initial,already});
    const changed=quote({agreed,already,versions:['9:16']});
    assert.equal(changed.total,already*4000+6000);
    assert.equal(changed.extra,6000);
    assert.equal(changed.hourly,Math.round(changed.total/already));
    assert.deepEqual(comparison({agreed},changed),[{name:'Reframe 9:16',amount:6000}]);
    assert.equal(quote({agreed,already:null,versions:['9:16']}).total,changed.total);
  }
});

test('A change order names only the added or removed clips and rounds',()=>{
  const agreed=agreement({...initial,count:1,rounds:1});
  const plus=quote({agreed,count:2,rounds:2});
  assert.match(plus.letter,/Added 1 vertical cutdown \+\$30/);
  assert.match(plus.letter,/Added 1 revision round \+\$20/);
  assert.equal(plus.extra,5000);
  const less=quote({agreed,count:0,rounds:0});
  assert.match(less.letter,/Removed 1 vertical cutdown −\$30/);
  assert.match(less.letter,/Removed 1 revision round −\$20/);
  assert.equal(less.extra,-5000);
});

test('Accepting a revised scope carries the negotiated price into the next change',()=>{
  const first=agreement({...initial,price:100});
  const second=agreement({...initial,agreed:first,versions:['9:16'],price:145});
  const edit={agreed:second,versions:['9:16']};
  assert.equal(quote(edit).total,14500);
  assert.equal(quote(edit).extra,0);
  const next=quote({...edit,rounds:2});
  assert.equal(next.total,16500);
  assert.equal(next.extra,2000);
  assert.doesNotMatch(next.letter,/Reframe 9:16/);
  const third=agreement({...initial,...edit,rounds:2});
  assert.equal(quote({...edit,rounds:2,agreed:third,count:1}).total,19500);
});

test('Hourly examples change the quote, a longer job at the same price changes earnings',()=>{
  const first=quote({rate:20});
  assert.equal(first.total,6000);
  assert.equal(quote({rate:20,count:1}).total,7500);
  assert.equal(quote({rate:60}).total,18000);
  const sample=quote({});
  assert.equal(sample.total,12000);
  assert.deepEqual(sample.deductions,[]);
  assert.equal(sample.hourly,4000);
  assert.equal(sample.longerHourly,3000);
  const adjusted=quote({cost:15,fee:10});
  assert.equal(adjusted.total,15000);
  assert.deepEqual(adjusted.deductions.map(row=>row.amount),[1500,1500]);
  assert.equal(adjusted.longerHourly,3000);
  const fixed=quote({price:120,fee:10,reserve:25});
  assert.deepEqual(fixed.deductions.map(row=>row.amount),[1200,2700]);
  assert.equal(fixed.hourly,2700);
  assert.equal(fixed.longerHourly,2025);
});
test('Timing separates first cut, each set of comments and actual delivery',()=>{
  const {schedule}=require('../live/editing-a-video/estimate.js');
  assert.deepEqual(schedule(initial),{first:5,revisions:2,days:7});
  const a=quote({deadline:4,rounds:2,roundDays:3});
  assert.match(a.letter,/within 4 business days/);
  assert.match(a.letter,/3 business days after each set of notes, so 10 business days in all plus your feedback time/);
  assert.doesNotMatch(quote({rounds:0}).letter,/after each set/);
  const b=quote({deadline:1,roundDays:1,agreed:agreement(initial)});
  assert.match(b.letter,/from 7 business days to 2 business days/);
  assert.match(b.letter,/Allow 1 business day after/);
  assert.equal(b.extra,0);
  assert.doesNotMatch(quote({invoice:true,deadline:2,agreed:agreement(initial)}).letter,/business day/);
});

test('An alternate edit as long as the master is distinct from a straight crop',()=>{
  const alt=quote({duration:30,versions:['9:16'],count:1,short:30});
  assert.equal(alt.files,3);
  assert.match(alt.letter,/alternate vertical edit of 30 sec/);
  assert.doesNotMatch(alt.letter,/cutdown/);
});

test('Master captions cover matching formats while separate edits are optional',()=>{
  const edit={count:1,short:30,versions:['9:16','1:1']};
  const bare=quote(edit);
  const master=quote({...edit,captions:true,shortCaptions:false});
  const short=quote({...edit,shortCaptions:true});
  const both=quote({...edit,captions:true,shortCaptions:true});
  assert.equal(master.mins-bare.mins,15);
  assert.equal(short.mins-bare.mins,8);
  assert.equal(both.mins-bare.mins,23);
  assert.match(master.letter,/master and matching versions only/);
  assert.match(short.letter,/separate vertical edit only/);
  assert.match(both.letter,/Burned-in captions on every video/);
  assert.match(quote({count:0,shortCaptions:true}).letter,/No captions/);
  const teaser=quote({count:1,short:30,shortCaptions:true,rate:20,price:180});
  assert.equal(teaser.estimate,7767);
  assert.equal(teaser.total,18000);
  assert.match(teaser.letter,/separate vertical edit only/);
});
test('Agreed caption locations survive a fixed fee, a scope change and an equal-length swap',()=>{
  const original={...initial,count:1,shortCaptions:true,price:180};
  const agreed=agreement(original);
  const expanded=quote({agreed,count:1,shortCaptions:true,captions:true});
  assert.equal(expanded.extra,1000);
  assert.match(expanded.letter,/Master captions \+\$10/);
  const removed=quote({agreed,count:1,shortCaptions:false});
  assert.equal(removed.extra,-533);
  assert.match(removed.letter,/Separate vertical edit captions −\$5.33/);
  const sameLength=agreement({...original,short:60});
  const swap=quote({agreed:sameLength,count:1,short:60,shortCaptions:false,captions:true});
  assert.equal(swap.extra,0);
  assert.match(swap.letter,/alternate vertical edit/);
  assert.match(swap.letter,/master only/);
  assert.match(swap.letter,/Separate vertical edit captions −\$10/);
  const legacy=agreement({...initial,captions:true,count:1});
  delete legacy.scope.shortCaptions;
  assert.equal(quote({agreed:legacy,count:1,captions:true,shortCaptions:false}).extra,-533);
});

test('An agreed clip can change length without changing the total',()=>{
  const job={...initial,duration:180,count:1,short:30,price:195};
  const agreed=agreement(job);
  const same=quote({...job,price:null,agreed});
  assert.equal(same.revised,false);
  const longer=quote({...job,price:null,agreed,short:50});
  assert.equal(longer.total,19500);
  assert.equal(longer.scopeChanged,true);
  assert.equal(longer.revised,true);
  assert.match(longer.letter,/same price/);
  assert.match(longer.letter,/50 sec/);
  const later=quote({...job,price:null,agreed,deadline:8});
  assert.equal(later.revised,true);
  assert.match(later.letter,/7 business days to 10 business days/);
});

test('A one-day deadline cannot promise a first cut that needs more than 24 hours',()=>{
  const job={raw:180,duration:3600,deadline:1};
  assert.match(quote(job).letter,/agree on a delivery date/);
  assert.doesNotMatch(quote(job).letter,/within 1 business day/);
  assert.match(quote({...job,deadline:4}).letter,/within 4 business days/);
});
