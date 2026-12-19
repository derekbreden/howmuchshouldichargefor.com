'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {parse,price,trim,message,delta,income,money}=require('../live/a-logo-as-a-beginner/quote.js');

function run(input,expected){
  const job=parse(input),q=price(job),text=message(job);
  assert.equal(q.lines.reduce((sum,x)=>sum+x.amount,0),q.total);
  assert.ok(Math.abs(q.lines.reduce((sum,x)=>sum+x.hours,0)-q.hours)<.001);
  assert.ok(text.includes(money(job,q.total)+' '+job.currency));
  assert.doesNotMatch(text,/undefined|Infinity|NaN|null/);
  if(expected!=null)assert.equal(q.total,expected);
  return {job,q,text};
}
test('One brief and one finished logo, even when the client asks for three directions',()=>{
  const {q,text}=run({},18000);
  assert.equal(q.hours,4.5);
  assert.match(text,/Another round would be \$40 and a new concept \$80/);
  run({concepts:2},26000);
  run({concepts:2,rounds:2},30000);
  assert.match(run({concepts:3,rounds:2,print:true},40000).text,/3 original concepts, 2 rounds of changes to the chosen design and one finished logo/);
});
test('Check a smaller offer without giving up ownership or promising extra work',()=>{
  const {job}=run({budget:150},18000);
  const smaller=trim(job);
  assert.equal(smaller.rounds,0);
  assert.equal(price(smaller).total,14000);
  assert.equal(trim({...job,budget:139}),null);
  assert.equal(trim({...job,transfer:true}),null);
  const mid=trim({...job,transfer:true,rounds:2,concepts:2,budget:260});
  assert.equal(mid.transfer,true);
  assert.equal(mid.rounds,1);
  assert.equal(mid.concepts,1);
});
test('A brand changes the deal, requests the working file, transfer and no portfolio use',()=>{
  const {job}=run({},18000);
  const {job:changed,text}=run({transfer:true,private:true,source:true},32000);
  const diff=delta(changed,job);
  assert.equal(diff.difference,14000);
  assert.equal(diff.changes.length,3);
  assert.match(message(changed,job),/Working file  \+\$20/);
  assert.match(text,/separate written transfer/);
  assert.doesNotMatch(text,/May I show/);
  const credit=delta(job,changed);
  assert.equal(credit.difference,-14000);
  assert.equal(credit.changes.reduce((sum,x)=>sum+x.amount,0),-14000);
});
test('Friend discount leaves expenses intact and a reserve only comes out of profit',()=>{
  const {job,q,text}=run({client:'friend',expenses:20,discount:20,reserve:25},16400);
  assert.match(text,/taken \$36 off my \$200 price for you/);
  const kept=income(job,q.total,q.hours);
  assert.deepEqual(kept,{net:14400,saved:3600,keep:10800,hourly:2400,week:10800,year:496800,busy:false});
  assert.equal(income(job,500,q.hours).saved,0);
  run({...job,discount:100},2000);
});
test('Finished logo uses actual hours and retains negotiated fees and costs',()=>{
  const {job,q,text}=run({done:true,actual:8,transfer:true,print:true,expenses:10},41000);
  assert.equal(q.hours,8);
  assert.equal(q.estimate,5);
  assert.match(text,/completed logo/);
  assert.equal(trim(job),null);
  run({...job,actual:2},17000);
});
test('Foreign currencies, unusual numbers and edits survive a working link',()=>{
  const job=parse({currency:'PHP',rate:155.25,conceptTime:2.33,rounds:3,discount:21.35,expenses:3.51,private:true});
  assert.deepEqual(parse(JSON.parse(JSON.stringify(job))),job);
  run(job);
  run({concepts:1000,client:'bad',rounds:-12,transfer:'yes',rate:Infinity,discount:NaN},54000);
  assert.equal(parse(null).rate,40);
  for(let i=0;i<48;i++){
    const {job:s,q}=run({concepts:i%6+1,rounds:i%7,rate:20+i*.13,source:i%2===0,transfer:i%3===0,discount:i%9,budget:75+i*7,roundTime:.35,private:i%4===0});
    const t=trim(s);
    if(t){
      assert.ok(price(t).total<q.total&&price(t).total<=Math.round(s.budget*100));
      assert.equal(t.transfer,s.transfer);
      assert.equal(t.private,s.private);
      assert.equal(delta(s,t).changes.reduce((n,x)=>n+x.amount,0),q.total-price(t).total);
    }
  }
});

test('Numeric controls have matching inputs except the illustrated counters',()=>{
  const fs=require('node:fs');
  const html=fs.readFileSync(require.resolve('../live/a-logo-as-a-beginner.html'),'utf8');
  const limits=require('../live/a-logo-as-a-beginner/quote.js').limits;
  for(const key of Object.keys(limits)){
    if(['concepts','rounds'].includes(key)){
      assert.ok(html.includes('data-adjust="'+key+':1"'));
      assert.ok(html.includes('data-adjust="'+key+':-1"'));
    } else {
      assert.ok(new RegExp('<input[^>]*id="'+key+'"').test(html),key);
    }
  }
});
test('A text reply to a low budget states the shortfall, timing, rights and files',()=>{
  const job=parse({budget:150,concepts:2,transfer:true,private:true,days:5,source:true,rounds:0});
  const text=message(job,null,true);
  assert.match(text,/budget of \$150/);
  assert.match(text,/\$360 USD/);
  assert.match(text,/5 business days/);
  assert.match(text,/no revisions/);
  assert.match(text,/written ownership transfer/);
  assert.match(text,/No portfolio use/);
  assert.match(text,/working file/);
});
test('Actual hours change effective pay on a fixed quote while agreed scope changes remain billable',()=>{
  const original=parse();
  for(const actual of [8,3]){
    const finished=parse({done:true,actual});
    const q=price(finished,original);
    assert.equal(q.total,18000);
    assert.equal(q.hours,actual);
    assert.equal(income(finished,q.total,q.hours).hourly,Math.round(18000/actual));
    assert.equal(delta(finished,original).difference,0);
    assert.equal(price(finished).total,4000*actual);
    for(const short of [true,false]){
      assert.match(message(finished,original,short),/fee stays at \$180/);
      assert.doesNotMatch(message(finished,original,short),/Actual time adjustment/);
    }
  }
  for(const extras of [{concepts:2},{transfer:true},{rounds:3}]){
    const job=parse({...extras,done:true,actual:4.5});
    assert.equal(price(job,original).total,26000);
    assert.equal(delta(job,original).difference,8000);
    assert.match(message(job,original),/\$260 USD/);
    assert.equal(price(job).total,extras.transfer?26000:18000);
  }
  const billed=parse({done:true,actual:8});
  assert.equal(price({...billed,actual:9},billed).total,32000);
});
test('A later delivery date is an explicit change in both replies even if the fee stays fixed',()=>{
  const original=parse(),later=parse({days:18});
  assert.equal(delta(later,original).difference,0);
  for(const short of [true,false]){
    const text=message(later,original,short);
    assert.match(text,/from 7 business days to 18 business days/);
    assert.match(text,/fee stays at \$180/);
    assert.doesNotMatch(text,/\$0\b/);
    const added=message({...later,print:true},original,short);
    assert.match(added,/from 7 business days to 18 business days/);
    assert.match(added,/Print PDF  \+\$20/);
  }
});
test('Short ownership language distinguishes the chosen mark from the unused directions',()=>{
  const text=message(parse({concepts:3,transfer:true}),null,true);
  assert.match(text,/3 original concepts/);
  assert.match(text,/ownership transfer for the final logo only/);
  assert.match(text,/Unused concepts stay with me/);
});

test('Rate trials price the same brief and extras while retaining negotiated fees',()=>{
  const {rateTrial}=require('../live/a-logo-as-a-beginner/quote.js');
  const example=parse();
  assert.equal(example.sampleRate,true);
  for(const rate of [15,30]){
    const trial=rateTrial(example,rate);
    assert.equal(price(trial).total,4.5*rate*100);
    assert.equal(trial.sampleRate,false);
    assert.deepEqual(parse(trial),trial);
    const expanded=rateTrial({...example,private:true,transfer:true,privateFee:12,customPrivacy:true},rate);
    assert.equal(expanded.transferFee,2*rate);
    assert.equal(expanded.privateFee,12);
    assert.equal(price(expanded).total,6.5*rate*100+1200);
  }
  assert.equal(example.rate,40);
  assert.equal(price(example).total,18000);
});
test('Both client replies say what the client can use without a transfer',()=>{
  for(const short of [true,false]){
    const text=message(parse({source:true,concepts:2}),null,short);
    assert.match(text,/online, in print, on packaging and in ads/);
    assert.match(text,/I keep ownership/);
    assert.match(text,/working file/);
  }
});

test('A typed transfer or privacy price stays fixed even when it equals an example',()=>{
  const {rateTrial}=require('../live/a-logo-as-a-beginner/quote.js');
  const negotiated=parse({rate:15,transferFee:30,privateFee:15,transfer:true,private:true});
  const trial=rateTrial(negotiated,30);
  assert.equal(trial.transferFee,30);
  assert.equal(trial.privateFee,15);
  assert.deepEqual(parse(trial),trial);
  assert.equal(price(trial).total,18000);
});

test('A seller can offer a smaller scope beside the full quote without changing the work',()=>{
  const job=parse({client:'friend',rounds:2,budget:200,offerBoth:true});
  assert.deepEqual(parse(JSON.parse(JSON.stringify(job))),job);
  for(const short of [false,true]){
    const text=message(job,null,short);
    assert.match(text,/\$220 USD for 1 original concept, 2 revision rounds/);
    assert.match(text,/\$180 USD for 1 original concept, 1 revision round/);
    assert.match(text,/\$200 budget/);
    assert.match(text,/I keep ownership/);
    assert.match(text,/7 business days/);
    assert.doesNotMatch(message({...job,offerBoth:false},null,short),/\$180/);
    assert.doesNotMatch(message({...job,budget:220},null,short),/Which option/);
    assert.doesNotMatch(message({...job,budget:130},null,short),/Which option/);
    assert.doesNotMatch(message(job,job,short),/Which option/);
    assert.doesNotMatch(message({...job,done:true},null,short),/Which option/);
  }
  assert.equal(price(job).total,22000);
});
test('A lower logo option omits the dropped files but keeps transfer and privacy',()=>{
  const job=parse({budget:300,offerBoth:true,transfer:true,private:true,source:true,print:true});
  const text=message(job);
  assert.match(text,/\$340 USD .*a print PDF, and the working file/);
  assert.match(text,/\$300 USD .*a transparent PNG and a scalable SVG\./);
  assert.equal(text.match(/working file/g).length,1);
  assert.match(text,/Both include a separate written ownership transfer/);
  assert.match(text,/No portfolio use/);
});
