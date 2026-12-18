'use strict';

const Identity = (() => {
  const defaults = {
    concepts:1, rounds:1, print:false, source:false, transfer:false, private:false,
    rate:40, briefTime:.5, conceptTime:2, roundTime:1, finishTime:1, printTime:.5, sourceTime:.5,
    transferFee:80, privateFee:40, expenses:0, discount:0,
    currency:'USD', client:'business', done:false, actual:null, days:7,
    budget:null, local:null, reserve:0, weekly:1, weeks:46
  };
  const limits = {
    concepts:[1,6,1], rounds:[0,12,1], rate:[.01,1e5,.01], briefTime:[0,300,.01],
    conceptTime:[.01,300,.01], roundTime:[.01,300,.01], finishTime:[0,300,.01],
    printTime:[0,300,.01], sourceTime:[0,300,.01], transferFee:[0,1e7,.01], privateFee:[0,1e7,.01],
    expenses:[0,1e7,.01], discount:[0,100,.01], actual:[.01,1e4,.01], days:[1,365,1],
    budget:[0,1e8,.01], local:[0,1e8,.01], reserve:[0,100,.01], weekly:[0,50,.01], weeks:[1,52,1]
  };
  const currencies = ['USD','CAD','GBP','AUD','EUR','PHP','INR','NZD','ZAR','BRL','MXN','NGN','PKR','BDT','KES','IDR'];
  const clients = ['business','friend','team'];
  function parse(raw={}) {
    const s={...defaults};
    for (let [k,v] of Object.entries(defaults)) {
      const x=raw?.[k];
      if (k==='currency' && currencies.includes(x)) s[k]=x;
      if (k==='client' && clients.includes(x)) s[k]=x;
      if (typeof v==='boolean') s[k]=x===true;
      if (limits[k] && Number.isFinite(x)) {
        const [min,max,step]=limits[k];
        s[k]=Math.min(max,Math.max(min,Math.round(x*(1/step))/(1/step)));
      }
    }
    return s;
  }
  const round=n=>Math.round((n+Number.EPSILON)*100)/100;
  const cents=n=>Math.round((n+Number.EPSILON)*100);
  const plural=(n,s)=>n+' '+s+(n===1?'':'s');
  const time=n=>String(round(n))+' h';
  const money=(s,n)=>new Intl.NumberFormat('en-US',{style:'currency',currency:s.currency,
    currencyDisplay:s.currency==='USD'?'symbol':'narrowSymbol',minimumFractionDigits:n%100===0?0:2,
    maximumFractionDigits:2}).format(n===0?0:n/100);
  const files=s=>['a transparent PNG','a scalable SVG',...(s.print?['a print PDF']:[]),...(s.source?['the working file']:[])];
  const listing=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+(a.length===2?' and ':', and ')+a.at(-1);
  function price(s,old=null) {
    const lines=[];
    const add=(key,name,hours,amount=cents(s.rate*hours))=>lines.push({key,name,hours:round(hours),amount});
    add('brief','Brief & research',s.briefTime);
    add('ideas',plural(s.concepts,'concept'),s.conceptTime*s.concepts,s.concepts*cents(s.conceptTime*s.rate));
    add('rounds',plural(s.rounds,'revision round'),s.roundTime*s.rounds,s.rounds*cents(s.roundTime*s.rate));
    add('finish','Final drawing & exports',s.finishTime);
    if(s.print) add('print','Print PDF',s.printTime);
    if(s.source) add('source','Working file',s.sourceTime);
    if(s.transfer) add('transfer','Ownership proposal',0,cents(s.transferFee));
    if(s.private) add('private','No portfolio use',0,cents(s.privateFee));
    if(s.expenses) add('expenses','Project expenses',0,cents(s.expenses));
    const estimate=round(lines.reduce((sum,x)=>sum+x.hours,0));
    if(old){
      // A pinned fee retains any time adjustment already quoted. Later hours affect pay only.
      const fixed=price(old).lines.find(x=>x.key==='actual');
      if(fixed){
        const planned=lines.filter(x=>x.hours).reduce((sum,x)=>sum+x.amount,0);
        add('actual',fixed.name,0,Math.max(-planned,fixed.amount));
      }
    } else if(s.done && s.actual!==null && s.actual!==estimate){
      const difference=round(s.actual-estimate);
      const planned=lines.filter(x=>x.hours).reduce((sum,x)=>sum+x.amount,0);
      add('actual','Actual time adjustment',difference,cents(s.actual*s.rate)-planned);
    }
    const hours=s.done && s.actual!==null?s.actual:estimate;
    const list=lines.reduce((sum,x)=>sum+x.amount,0);
    const cut=Math.round((list-cents(s.expenses))*s.discount/100);
    if(cut) add('discount',s.client==='friend'?'Friend discount':'Discount',0,-cut);
    const total=list-cut;
    return {lines,hours,estimate,total,list,cut};
  }
  function income(s,total,hours) {
    const net=total-cents(s.expenses);
    const saved=Math.round(Math.max(net,0)*s.reserve/100);
    const keep=net-saved;
    return {net,saved,keep,hourly:Math.round(keep/hours),week:Math.round(keep*s.weekly),
     year:Math.round(keep*s.weekly*s.weeks),busy:s.weekly*hours>168};
  }
  function delta(s,old) {
    const earlier=price(old),now=price(s,old),changes=[];
    for(const k of new Set([...earlier.lines,...now.lines].map(x=>x.key))) {
      const a=earlier.lines.find(x=>x.key===k),b=now.lines.find(x=>x.key===k);
      const diff=(b?.amount||0)-(a?.amount||0);
      if(diff || a?.name!==b?.name) changes.push({label:b?.name||'Remove '+a.name,amount:diff});
    }
    const schedule=old.days!==s.days?'Timing changes from '+plural(old.days,'business day')+' to '+plural(s.days,'business day')+', plus feedback time.':'';
    return {changes,schedule,difference:now.total-earlier.total,earlier:earlier.total};
  }
  function trim(s,old=null) {
    if (s.done) return null;
    const full=price(s,old);
    let best=null,score=-1;
    // Preserve the usage terms. First protect a revision, then retain as much of the work as the budget buys.
    for (let concepts=1;concepts<=s.concepts;concepts++)
      for (let rounds=0;rounds<=s.rounds;rounds++)
        for (const print of s.print?[true,false]:[false])
          for (const source of s.source?[true,false]:[false]) {
            const candidate={...s,concepts,rounds,print,source};
            const {total}=price(candidate,old);
            if (total>=full.total || (s.budget!==null && total>cents(s.budget))) continue;
            const next=(rounds>0?1e12:0)+total;
            if(next>score){score=next;best=candidate}
          }
    return best;
  }
  function message(s,old=null,short=false) {
    const amount=n=>money(s,n);
    const q=price(s,old);
    const {total}=q;
    const change=old?delta(s,old):null;
    const editing=change && (change.changes.length>0 || change.schedule);
    const schedule=change?.schedule||'';
    const friend=s.client==='friend';
    const mark=plural(s.concepts,'original concept');
    const rounds=s.rounds?plural(s.rounds,'round')+' of changes to the chosen design':'no revisions';
    const roundCharge=cents(s.rate*s.roundTime);
    const extraIdea=cents(s.rate*s.conceptTime);
    const expense=s.expenses?' That includes '+amount(cents(s.expenses))+' in project expenses.':'';
    const fee=amount(total)+' '+s.currency;
    const reduced=q.cut?' I’ve taken '+amount(q.cut)+' off my '+amount(q.list)+' price'+(friend?' for you':'')+'.':'';
    let lead;
    if(old && !change.changes.length) lead=(s.done?'Thanks for working with me. ':'')+'The fixed logo fee stays at '+fee+'.';
    else if(s.done) lead='Thanks for working with me. For the completed logo I’m proposing '+fee+'.';
    else if(editing) {
      lead='The original logo quote was '+amount(change.earlier)+'. With the updated scope, I’d quote '+fee+'.';
    } else if(friend) lead='I’d love to make your logo. I can do it for '+fee+'.';
    else if(s.client==='team') lead='For your team’s logo I’d quote '+fee+'. Please choose one person to collect feedback.';
    else lead='Thanks for asking about a logo. My quote is '+fee+'.';
    if(s.budget!==null && cents(s.budget)<total && !old && !s.done)
      lead='Thanks for sharing your budget of '+amount(cents(s.budget))+'. For this scope I’d need '+fee+'.';
    const lines=[lead+reduced+expense];
    if(schedule) lines.push(schedule);
    if(change?.changes.length) lines.push('Changes from the first quote\n'+change.changes.map(x=>'• '+x.label+'  '+(x.amount>0?'+':'')+amount(x.amount)).join('\n'));
    if(short){
      const handoff=['PNG','SVG',...(s.print?['PDF']:[]),...(s.source?['working file']:[])].join(' + ');
      lines.push(mark+', '+(s.rounds?plural(s.rounds,'revision round'):'no revisions')+', one final logo ('+handoff+'). '+
        (s.transfer?'Includes a separate written ownership transfer for the final logo only. Unused concepts stay with me.':'Includes business use. Ownership is separate.')+
        (s.private?' No portfolio use.':''));
      lines.push(s.done?'May I send the bill?':(schedule?'':'Allow '+plural(s.days,'business day')+' plus feedback time. ')+'Extra rounds are '+amount(roundCharge)+' each. Does that work for you?');
      return lines.join('\n\n');
    }
    lines.push('The fee covers '+mark+', '+rounds+' and one finished logo. '+(s.rounds?(s.done?'I counted':'Please send')+' one combined list of edits per round. ':'')+(s.done?'The final files include ':'I’ll deliver ')+listing(files(s))+'.');
    lines.push((s.transfer?'I’ve included '+amount(cents(s.transferFee))+' for a separate written transfer of the final logo.':'The quote includes use of the final logo for your business online, in print, on packaging and in ads. We can discuss ownership separately.')+' Unused ideas stay with me. '+(s.private?'I’ll keep the project out of my portfolio.':'May I show the finished logo in my portfolio after launch?'));
    if(!s.done) lines.push('Another round would be '+amount(roundCharge)+' and a new concept '+amount(extraIdea)+'. I’ll ask before doing extra work. '+(schedule?'':'Allow '+plural(s.days,'business day')+' from the brief, plus time for feedback. ')+(editing?'Shall I go ahead with the changes?':'If that works, send the exact name and where the logo will appear.'));
    else lines.push('Does that match your understanding? If so, I’ll send the bill.');
    return lines.join('\n\n');
  }
  return {defaults,limits,currencies,parse,cents,money,plural,time,listing,price,income,delta,trim,message};
})();
if(typeof module!=='undefined') module.exports=Identity;
