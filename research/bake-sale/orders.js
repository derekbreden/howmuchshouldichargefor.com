/* Exercising the production calculator with one possible group order. */
(function(root) {
  const pan = typeof module === 'object' ? require('../../live/brownies/pan.js') : {tray, cut, addOffer}
  const initial = {price:250, sell:16, cost:800, goal:3000, qty:4, offer:600, agreed:0, prior:0}
  function read(raw) {
    const params = new URLSearchParams(raw)
    const state = {...initial}
    const bounds = {price:[1,9999],sell:[1,20],cost:[0,99999],goal:[0,99999],qty:[1,20],offer:[0,99999],agreed:[0,1],prior:[0,1]}
    for (const [key,[lo,hi]] of Object.entries(bounds)) {
      const v=params.get(key)
      if(v!==null && /^\d+$/.test(v) && +v>=lo && +v<=hi) state[key]=+v
    }
    state.qty=Math.min(state.qty,20-2*state.prior)
    state.sell=Math.max(state.sell,2*state.prior+(state.agreed?state.qty:0))
    const forecast=params.get('forecast')
    if (/^([1-9]|1[0-9])$/.test(forecast) && +forecast<state.sell && state.sell===2*state.prior+(state.agreed?state.qty:0)) {
      state.forecast=+forecast
    }
    return state
  }
  function change(s,patch) {
    const sell=s.forecast ?? s.sell
    const result=read(new URLSearchParams({...s,sell,...patch}))
    if(result.sell>sell) result.forecast=sell
    else delete result.forecast
    return result
  }
  function compare(s,price=s.price) {
    const common={...pan.tray, across:5,down:4, own:true,each:price/100,sell:s.sell,
      pieceCosts:s.cost/100,hasGoal:true,target:s.goal/100,payFirst:false}
    if(s.prior) Object.assign(common,pan.addOffer(common,2,4))
    const deal=pan.addOffer(common,s.qty,s.offer/100)
    const retail=pan.cut(common), bulk=pan.cut({...common,...deal})
    const current=s.agreed?bulk:retail
    const required = current.paid<=current.units ? current.paid : null
    const counter=Math.max(0,s.offer-bulk.gap)
    const coversBoth = [retail,bulk].every(p => p.open || p.gap >= 0)
    const either = coversBoth ? Math.max(retail.suggested, bulk.suggested) : null
    return {retail,bulk,current,required,counter,either}
  }
  const api={initial,read,compare,change}
  if(typeof module==='object') module.exports=api
  else root.orders=api
})(globalThis)
