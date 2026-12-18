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
