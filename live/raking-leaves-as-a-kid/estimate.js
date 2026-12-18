'use strict'
const Raking = (() => {
  const yards = ['Small front', 'Full front', 'Front + back']
  const where = ['your small front lawn', 'your whole front lawn', 'your front and back lawns']
  const cover = ['scattered leaves', 'one layer of leaves', 'a thick layer of leaves']
  const defaults = {
    yard: 1, depth: 1, finish: 0, own: false, person: 0,
    rate: 20, walk: 10, rake: 50, bags: 4, fill: 5, carry: 3, cost: 0.6,
    round: 5, offer: null, jobs: 3, weeks: 4, aside: 0
  }

  // One reference lawn lets a timed job update all three prices on the card.
  const size = [0.6, 1, 2]
  const pace = [0.6, 1, 1.8]
  const volume = [0.5, 1, 2]
  const cents = n => Math.round(n * 100)
  const money = n => n.toLocaleString('en-US', {style:'currency', currency:'USD', minimumFractionDigits:Number.isInteger(n) ? 0 : 2})
  const duration = n => [n >= 60 && Math.floor(n / 60) + ' hr', (n % 60 || n === 0) && n % 60 + ' min'].filter(Boolean).join(' ')
  const plural = n => n + (n === 1 ? ' bag' : ' bags')

  function estimate(s, yard = s.yard, finish = s.finish) {
    const rake = Math.max(1, Math.round(size[yard] * pace[s.depth] * s.rake))
    const bags = finish ? Math.ceil(size[yard] * volume[s.depth] * s.bags) : 0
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

  function counter(s) {
    const minutes = cap(s)
    if (!minutes || s.offer >= estimate(s).price) return null
    const piles = estimate(s, s.yard, 0)
    if (minutes >= piles.rake) {
      if (!s.finish) return null
      return {timed:false, time:piles.time, price:Math.min(piles.price, s.offer), supplies:0}
    }
    return {timed:true, time:s.walk + minutes, price:s.offer, supplies:0}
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

  function reply(s, mode = 'quote') {
    const job = estimate(s)
    if (s.offer === null) mode = 'quote'
    if (mode === 'cap') {
      const option = counter(s)
      if (!option) return reply(s)
      if (!option.timed) return reply({...s,finish:0,offer:option.price},'take')
      return greeting(s) + ' For ' + money(s.offer) + ' I can rake for up to ' + duration(option.time - s.walk) +
        ' on ' + where[s.yard] + '. I’ll leave everything in piles and stop when time’s up. Where should I start?'
    }
    const price = mode === 'take' ? s.offer : job.price
    const plan = ['I’ll leave piles where you want them. Bagging isn’t included.', 'I’ll bag them and leave the bags by the lawn.', 'I’ll bag them and put the bags at your curb.'][s.finish]
    const terms = s.finish ? (s.own ? ' I’ll bring ' + plural(job.bags) + ' at that price.' : ' Please have ' + plural(job.bags) + ' ready.') +
      ' I’ll check with you if we need more.' : ''
    const amount = price ? 'I’d charge ' + money(price) + ' for one visit.' : 'I can do one visit for free.'
    return greeting(s) + ' For ' + cover[s.depth] + ' on ' + where[s.yard] + ', ' + amount +
      ' ' + plan + terms + ' No haul-away. Does that work for you?'
  }

  return {yards, cover, defaults, estimate, pay, counter, fromOffer, reply, money, duration, plural}
})()
if (typeof module !== 'undefined') module.exports = Raking
