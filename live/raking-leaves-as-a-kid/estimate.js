'use strict'
const Raking = (() => {
  // The front path divides the lawn 60:40. Each section can be picked independently.
  const sections = [[0],[0,1],[0,1,2],[1],[2],[0,2],[1,2]]
  const yards = ['Front left', 'Whole front', 'Front + back', 'Front right', 'Back only', 'Front left + back', 'Front right + back']
  function toggle(yard, section) {
    const selected = new Set(sections[yard])
    if (selected.has(section)) {
      if (selected.size === 1) return yard
      selected.delete(section)
    } else selected.add(section)
    return sections.findIndex(parts => parts.length === selected.size && parts.every(n => selected.has(n)))
  }
  const where = ['the left side of your front walk (facing the house)', 'your whole front lawn', 'your front and back lawns',
    'the right side of your front walk (facing the house)', 'your back lawn only',
    'your back lawn and the left side of the front walk (facing the house)',
    'your back lawn and the right side of the front walk (facing the house)']
  const cover = ['scattered leaves', 'one layer of leaves', 'a thick layer of leaves']
  const defaults = {
    yard: 1, depth: 1, finish: 0, own: false, person: 0,
    offerMore: false, yardScale: 1, rate: 20, walk: 10, rake: 50, bags: 4, fill: 5, carry: 3, cost: 0.6,
    round: 5, count: null, offer: null, jobs: 3, weeks: 4, aside: 0
  }

  // One reference lawn lets a timed job update all three prices on the card.
  const size = [0.6, 1, 2, 0.4, 1, 1.6, 1.4]
  const pace = [0.6, 1, 1.8]
  const volume = [0.5, 1, 2]
  const cents = n => Math.round(n * 100)
  const money = n => n.toLocaleString('en-US', {style:'currency', currency:'USD', minimumFractionDigits:Number.isInteger(n) ? 0 : 2})
  const duration = n => [n >= 60 && Math.floor(n / 60) + ' hr', (n % 60 || n === 0) && n % 60 + ' min'].filter(Boolean).join(' ')
  const plural = n => n + (n === 1 ? ' bag' : ' bags')

  function timedYard(s, minutes, strips) {
    const base = size[s.yard] * pace[s.depth] * s.rake
    return minutes * strips / base
  }

  function estimate(s, yard = s.yard, finish = s.finish) {
    const area = size[yard] * (s.yardScale ?? 1)
    const rake = Math.max(1, Math.round(area * pace[s.depth] * s.rake))
    const count = s.count
    const bags = finish ? (count ?? Math.min(999,Math.ceil(size[yard] * volume[s.depth] * s.bags))) : 0
    const fill = bags * s.fill
    const carry = finish === 2 ? bags * s.carry : 0
    const supplies = s.own ? bags * cents(s.cost) : 0
    const time = rake + fill + carry + s.walk
    const wage = cents(s.rate)
    const work = Math.ceil(wage * time / 60)
    const price = Math.ceil((work + supplies) / (100 * s.round)) * s.round
    return {
      yard, rake, bags, fill, carry, time, price,
      labor: work / 100, supplies: supplies / 100, extra: (price * 100 - work - supplies) / 100
    }
  }

  function pay(s, job, price = job.price) {
    const net = cents(price) - cents(job.supplies)
    const keep = net - Math.round(Math.max(0, net) * s.aside / 100)
    return {
      net: net / 100, hourly: Math.round(net * 60 / job.time) / 100,
      keep: keep / 100, week: keep * s.jobs / 100, season: keep * s.jobs * s.weeks / 100
    }
  }

  // A shorter visit still has to pay for the round trip.
  function cap(s) {
    return Math.max(0, Math.floor(cents(s.offer) * 60 / cents(s.rate)) - s.walk)
  }

  function reprice(s, job, price) {
    const labor = Math.ceil(cents(s.rate) * job.time / 60)
    return {...job, price, labor:labor / 100, extra:(cents(price) - labor - cents(job.supplies)) / 100}
  }

  function counter(s) {
    if (s.offer === null) return null
    for (let finish = s.finish; finish >= 0; finish--) {
      const job = estimate(s, s.yard, finish)
      if (cents(s.offer) < cents(job.labor) + cents(job.supplies)) continue
      if (finish === s.finish) return null
      return reprice(s,{...job, finish, timed:false},Math.min(job.price, s.offer))
    }
    const minutes = cap(s)
    if (!minutes) return null
    return reprice(s,{...estimate(s,s.yard,0), finish:0, timed:true, time:s.walk + minutes, rake:minutes},s.offer)
  }

  function plan(s, mode) {
    if (mode === 'cap' || mode === 'both') {
      const shorter = counter(s)
      if (shorter) return shorter
    }
    const job = {...estimate(s), finish:s.finish, timed:false}
    return mode === 'take' && s.offer !== null ? reprice(s,job,s.offer) : job
  }

  // A familiar whole-dollar yard price can stand in for an unknown hourly goal.
  function fromOffer(s) {
    const job = estimate(s)
    if (!Number.isInteger(s.offer) || s.offer === job.price) return null
    const rate = Math.floor((cents(s.offer) - cents(job.supplies)) * 60 / job.time) / 100
    if (rate < 1 || rate > 500) return null
    const round = s.offer % s.round ? 1 : s.round
    return estimate({...s,rate,round}).price === s.offer ? {rate,round} : null
  }

  function greeting(s) {
    return ['Hi! I’m raking leaves in the neighborhood.', 'Hey! I’d be happy to help with the leaves.', 'Thanks for asking about leaf raking.'][s.person]
  }

  function extraBag(s) {
    const minutes = s.fill + (s.finish === 2 ? s.carry : 0)
    return Math.ceil((minutes * cents(s.rate) + (s.own ? cents(s.cost) * 60 : 0)) / 6000)
  }
  function terms(s, job, sameArea = false) {
    if (job.timed) return 'I can take ' + money(job.price) + ' to rake for up to ' + duration(job.rake) + ' and leave piles. I’ll stop when time’s up, even if there are leaves left. No bagging.'
    const price = job.price ? money(job.price) : 'free'
    if (!job.finish) return 'I can do it for ' + price + ' and leave piles. No bagging.'
    return (sameArea ? 'I can rake the same area for ' : 'I can rake that area for ') + price + ' and leave the bags ' + (job.finish === 1 ? 'on the lawn' : 'at the curb') +
      '. ' + (s.own ? 'I’ll bring ' + plural(job.bags) + ' at that price.' : 'Please have ' + plural(job.bags) + ' ready.') +
      (s.offerMore ? ' I’ll ask before filling any extra bags at ' + money(extraBag(s)) + ' each. Otherwise I’ll leave the rest in piles.' : ' Extra leaves stay in piles unless we agree on more bags.')
  }

  function reply(s, mode = 'quote') {
    const job = plan(s,mode)
    const both = mode === 'both' && counter(s)
    return greeting(s) + ' For one visit with ' + cover[s.depth] + ' on ' + where[s.yard] + ', ' + terms(s,job) +
      (both ? ' Or ' + terms(s,plan(s,'quote'),true) : '') +
      ' No haul-away. ' + (both ? 'Which works better?' : job.timed ? 'Where should I start?' : 'Does that work for you?')
  }

  return {yards, extraBag, timedYard, sections, toggle, cover, defaults, estimate, plan, pay, counter, fromOffer, reply, money, duration, plural}
})()
if (typeof module !== 'undefined') module.exports = Raking
