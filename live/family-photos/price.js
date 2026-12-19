'use strict'
const Portrait = (() => {
  const round = n => Math.ceil((n - 1e-8)/5)*5
  const usd = n => (n<0?'−':'')+'$'+Math.abs(n).toLocaleString('en-US',{maximumFractionDigits:2})
  const duration = m => [Math.floor(m/60) ? Math.floor(m/60)+'h' : '', m%60 ? m%60+'m':''].filter(Boolean).join(' ')||'0m'
  function median(a){
    const s=[...a].sort((a,b)=>a-b)
    return s.length?(s[(s.length-1)>>1]+s[s.length>>1])/2:null
  }
  function pricing(job, evidence, held=null){
    const pages=evidence.pages.filter(r=>!job.region||job.region===r[0])
    const whole=pages.filter(r=>r[6])
    const market=median(whole.map(r=>r[1]))
    const region=job.businessRegion??job.region
    const business=evidence.pages.filter(a=>a[6]&&(!region||a[0]===region))
    const anchor = [100,150,median(business.map(a=>a[1]))][job.stage]
    const work=[['Plan',job.prep],['Travel',2*job.drive],['Set up',job.setup],['Shoot',job.shoot],['Sort',job.cull],['Edit',job.count*job.edit],['Send',job.send]]
    const minutes=work.reduce((sum,[,m])=>sum+m,0)
    const hours=minutes/60
    const rate=job.hour??(anchor-10)/5
    const expenses=job.cash+(job.venue||0)
    const costs=expenses+job.rush
    const full=round(hours*rate+costs)
    const auto=Math.max(0,full-job.gift)
    // A negotiated baseline survives changes to the job and to internal targets.
    const onOriginal=held ? Math.max(0,held.price + round(hours*held.rate+costs)-held.full-(job.gift-held.job.gift)) : auto
    const price=job.offer??onOriginal
    const net=price-expenses
    const hourly=net/hours
    const keep=net-Math.max(net,0)*(job.reserve||0)/100
    const weekly=keep*(job.jobs||1)
    const yearly=weekly*(job.weeks||1)
    const maxImages=rate<=0?null:Math.floor(((price-costs)/rate*60-minutes+job.count*job.edit+1e-7)/job.edit)
    return {work,minutes,hours,rate,market,pages,whole,business,anchor,expenses,costs,full,auto,onOriginal,price,hourly,maxImages,keep,weekly,yearly}
  }
  function comparePackages(job,whole){
    const gap=(a,key,target)=>a[key]?Math.abs(a[key]-target)/target:Infinity
    const score=a=>gap(a,4,job.shoot)+gap(a,5,job.count)
    return [...whole].sort((a,b)=>score(a)-score(b)||gap(a,4,job.shoot)-gap(b,4,job.shoot)||a[1]-b[1])
  }
  function rateCard(first,second){
    const option=({job:j,price})=>usd(price)+' · '+j.shoot+' min · '+j.people+(j.people===1?' person':' people')+' · '+j.count+' edited digital '+(j.count===1?'photo':'photos')+' within '+j.days+(j.days===1?' day':' days')+(j.rush?' (rush included)':'')
    return 'Two family photo options for personal printing and sharing\n\n'+option(first)+'\n'+option(second)+'\n\nWhich would you prefer? Send me a couple of dates that work for you.'
  }
  function draft(j,r,original,invoice=false){
    const greeting=j.who==='family'?'I’d love to photograph you all!':j.who==='friend'?'So glad you asked!':j.who==='neighbor'?'I’d love to take your family photos!':'Thanks for reaching out!'
    const scope=j.shoot+' minutes with '+j.people+(j.people===1?' person':' people')+(j.place.trim()?' at '+j.place.trim():'')+(j.date.trim()?' on '+j.date.trim():'')
    const delivery=j.count+' edited digital '+(j.count===1?'photo':'photos')+' for personal printing and sharing'
    const timing='within '+j.days+(j.days===1?' day':' days')+' of the session'
    const changed=original&&original.price!==r.price
    const revised=changed||original&&['count','people','shoot','days','date','place','rush','venue'].some(k=>(original.job[k]||0)!==(j[k]||0))
    const fees=[j.venue&&usd(j.venue)+' for the venue',j.rush&&usd(j.rush)+' for rush delivery'].filter(Boolean)
    const extra=fees.length&&r.price>=(j.venue||0)+j.rush?' That includes '+fees.join(' and ')+'.':''
    const gift=r.price>0&&j.gift>0&&r.full-r.price===j.gift?' That includes a '+usd(j.gift)+' discount.':''
    if(invoice) return 'Family photo session'+(j.client.trim()?' for '+j.client.trim():'')+'\n'+scope+'\n'+delivery+' · '+timing+'\nSession total '+usd(r.price)+'\nPaid '+usd(j.paid)+'\n'+(j.paid>r.price?'Credit '+usd(j.paid-r.price):'Balance due '+usd(r.price-j.paid))+(j.payment.trim()?'\n'+j.payment.trim():'')
    const first=revised?'For the updated session, I can do '+scope:greeting+' I can do '+scope
    const last=revised?'Does that change work for you?':j.date.trim()?'Does that work for you?':'Send me a couple of dates that work for you.'
    const atCost=j.who!=='client'&&r.price===r.expenses&&!j.rush
    return first+(r.price?' for '+usd(r.price)+(atCost?' to cover my costs':''):' as a gift')+'.'+(changed?' That’s '+usd(Math.abs(r.price-original.price))+(r.price>original.price?' above':' below')+' the previous '+usd(original.price)+'.':'')+extra+gift+' I’ll send '+delivery+' '+timing+'. '+last
  }
  return {usd, duration, median, pricing, draft, comparePackages,rateCard}
})()
if(typeof module!=='undefined') module.exports=Portrait
