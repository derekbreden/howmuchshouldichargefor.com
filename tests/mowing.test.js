'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {defaults,fromLot,profiles,machines,estimate,reply,withinBudget,clamp,acre}=require('../live/lawn-mowing/price.js');
const scenario=updates=>({...defaults,...updates});
const quote=updates=>estimate(scenario(updates));
const message=updates=>reply(scenario(updates),quote(updates));

test('yards, deck width and overlap determine pass time, with one trip and one minimum',()=>{
  const p=quote();
  assert.equal(p.area,5000);
  assert.equal(p.perMinute,385);
  assert.equal(p.first.mow,13);
  assert.equal(p.first.time,13+9+4+21);
  assert.equal(p.first.running,3.03);
  assert.equal(p.first.price,41);
  assert.equal(quote({front:false}).area,3000);
  assert.equal(quote({back:false}).area,2000);
  assert.equal(quote({minimum:70}).first.price,70);
  assert.equal(quote({back:false,minimum:70}).first.price,70);
  assert.equal(quote({front:false,minimum:70}).first.price,70);
  assert.match(message({front:false}),/back lawn only/);
});

test('first visit growth is independent of a biweekly schedule and skipped cuts',()=>{
  const s={interval:2,firstExtra:100,regularExtra:25,weeks:11,skips:1};
  const {first,regular,season}=quote(s);
  assert.equal(first.mow,26);
  assert.equal(regular.mow,17);
  assert.equal(season.visits,6);
  assert.equal(season.cuts,5);
  assert.equal(season.billed,first.price+4*regular.price);
  assert.equal(season.time,first.time+4*regular.time);
  assert.match(message(s),/first cut, then .* every two weeks/);
  assert.match(message(s),/skip a cut/);
  assert.doesNotMatch(message({...s,weeks:2}),/every two weeks/);
  assert.equal(quote({...s,interval:0}).season.cuts,1);
  assert.equal(quote({...s,skips:51}).season.cuts,1);
});

test('first-cut offer changes the first payment alone and shows what a budget buys',()=>{
  const s={offer:35,offerFor:'first'};
  const p=quote(s);
  assert.equal(p.first.price,41);
  assert.equal(p.offer.difference,-6);
  const fit=withinBudget(scenario(s),p);
  assert.equal(fit.price,35);
  assert.equal(fit.patch.trim,false);
  assert.equal(quote({...s,...fit.patch}).first.price,fit.price);
  assert.match(message({...s,...fit.patch}),/You’d handle edge trimming/);
  assert.equal(withinBudget(scenario({offer:30}),quote({offer:30})),null);
  const paid=quote({...s,accept:true});
  assert.equal(paid.first.price,35);
  assert.equal(paid.regular.price,41);
  assert.equal(paid.season.billed,35+25*41);
  assert.equal(paid.first.hourly,p.offer.hourly);
  assert.equal(quote({offer:0,accept:true,reserve:25}).first.kept,-8.03);
});

test('completed overgrown yard, 75 minutes for $80, uses only actual payment and costs',()=>{
  const s={stage:'done',actual:75,paid:80,spent:10,firstExtra:100,reserve:20};
  const p=quote(s);
  assert.equal(p.season.cuts,1);
  assert.equal(p.first.price,80);
  assert.equal(p.first.time,75);
  assert.equal(p.first.recommended,63);
  assert.equal(p.first.hourly,56);
  assert.equal(p.season.kept,56);
  assert.match(message(s),/received \$80/);
  assert.doesNotMatch(message(s),/weekly|Shall we|costs|hourly|goal|\$63/);
});

test('neighbor supplies the mower for two acres and the operator brings bags',()=>{
  const s={...profiles.neighbor,...machines.rider,frontArea:acre,backArea:acre,theirs:true,bag:true,bags:7,bagCost:0.50};
  const p=quote(s);
  assert.equal(p.first.running,0);
  assert.equal(p.first.expenses,3.5);
  assert.match(message(s),/supply the equipment/);
  assert.match(message(s),/curbside/);
});

test('commercial half-acre with 3,800 feet of trimming uses the measured edge',()=>{
  const p=quote({frontArea:acre/2,back:false,trimFeet:3800,trimSpeed:50,interval:2});
  assert.equal(p.trim,76);
  assert.equal(p.regular.time,p.regular.mow+76+4+21);
});

test('input limits preserve empty overrides and a deliberate zero',()=>{
  assert.equal(clamp('offer',''),'');
  assert.equal(clamp('spent',0),0);
  assert.equal(clamp('weeks',999),52);
  assert.equal(clamp('speed',0),0.1);
  assert.equal(clamp('frontArea',Infinity),defaults.frontArea);
});

test('every-cut budgets fit both visits, even when later visits cost more',()=>{
  const s=scenario({offer:38,interval:2});
  const p=estimate(s);
  const fit=withinBudget(s,p);
  assert.equal(p.offer.difference,-3);
  assert.equal(p.offer.later.difference,-7);
  assert.deepEqual(fit.patch,{trim:false});
  assert.equal(fit.price,35);
  assert.equal(fit.regular,37);
  assert.equal(quote({...s,accept:true}).season.billed,38*13);
  assert.match(message({...s,accept:true}),/38 per cut, every two weeks/);
  const single={...s,offerFor:'first'};
  const first=withinBudget(single,estimate(single));
  assert.deepEqual(first.patch,{blow:false});
  assert.equal(first.regular,41);
  assert.equal(quote({...single,accept:true}).season.billed,38+45*12);
  const onlyLaterExceeds={...s,offer:43};
  assert.ok(withinBudget(onlyLaterExceeds,estimate(onlyLaterExceeds)).regular<=43);
});

test('recorded money is immediately a receipt and never a quote or offer',()=>{
  const s={stage:'done',actual:85,spent:12,paid:40};
  const p=quote(s);
  assert.equal(p.first.price,40);
  assert.equal(p.first.recommended,72);
  assert.equal(p.first.net,28);
  assert.equal(p.first.hourly,19.76);
  assert.match(message(s),/received \$40/);
  assert.doesNotMatch(message(s),/72|work for you|weekly/);
  assert.equal(quote({...s,paid:0}).first.net,-12);
  assert.equal(quote({...s,stage:'bid'}).first.price,41);
  assert.equal(quote({...s,stage:'bid'}).offer,null);
  assert.equal(quote({...s,paid:'',offer:25,accept:true}).first.price,72);
});

test('ten-day visits include the first cut in week one',()=>{
  const s={interval:10/7,weeks:10,skips:1};
  assert.equal(quote(s).season.cuts,6);
  assert.equal(quote(s).regular.mow,15);
  assert.match(message(s),/every ten days/);
});

test('Price the grass after removing the house, drive and planting beds',()=>{
  const lot=fromLot(scenario({property:.25,house:1800,paving:800,beds:290}));
  assert.deepEqual(lot,{lot:10890,excluded:2890,grass:8000,frontArea:3200,backArea:4800});
  assert.equal(quote(lot).area,8000);
  assert.equal(quote({...lot,front:false}).area,4800);
  assert.equal(fromLot(scenario({property:.5})).grass,21780);
  assert.equal(clamp('property',.125),.125);
});

test('With the homeowner’s mower the operator can price just the other tools',()=>{
  const s={theirs:true,myTools:true,myBlower:true};
  assert.equal(quote(s).first.running,1.52);
  const trimOnly={...s,myBlower:false}
  assert.equal(quote(trimOnly).first.running,1.05);
  assert.doesNotMatch(message(trimOnly),/a blower/);
  assert.equal(quote({...s,trim:false,blow:false}).first.running,0);
  assert.match(message(s),/provide the mower and fuel.*trimmer and a blower/);
});

test('Trimming all four measured sides follows the selected lawns and the unit',()=>{
  const job={unit:'feet',frontW:40,frontD:20,backW:120,backD:120,frontArea:800,backArea:14400};
  assert.equal(quote(job).first.price,68);
  assert.equal(quote({...job,allSides:true}).trimFeet,600);
  assert.equal(quote({...job,allSides:true}).first.price,71);
  assert.equal(quote({...job,allSides:true,back:false}).trimFeet,120);
  assert.equal(quote({allSides:true}).trimFeet,400);
  assert.equal(quote({...job,trimFeet:220}).trimFeet,220);
});
