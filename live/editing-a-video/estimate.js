'use strict';

const Cut = (() => {
  const initial = {
    raw: 60, duration: 60, format: '16:9', versions: [], captions: false, shortCaptions:null,
    count: 0, short: 30, rounds: 1, project: false,
    speed: 1, setup: 35, assembly: 25, finishing: 30, revision: 30,
    reframe: 90, subtitling: 15, trimming: 45, packaging: 30,
    rate: 40, currency: 'USD', client: 'Creator',
    deadline: 5, roundDays: 2, exampleRate: true, cost: 0, rush: 0, discount: 0, fee: 0, reserve: 0, weekly: 1,
    already: null, price: null, budget: null, agreed: null, invoice: false, itemize: false
  };

  const formats = ['16:9', '9:16', '1:1'];
  const label = {'16:9':'landscape', '9:16':'vertical', '1:1':'square'};
  const units = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
  const length = n => ((n >= 60 ? Math.floor(n / 60) + ' min ' : '') + (n % 60 ? (n % 60) + ' sec' : '')).trim();
  const time = n => (n >= 60 ? Math.floor(n / 60) + 'h ' : '') + (n % 60 || !n ? (n % 60) + 'm' : '');
  const cents = n => Math.round((n + Number.EPSILON) * 100);

  function schedule(s) {
    const revisions=s.rounds*s.roundDays;
    return {first:s.deadline,revisions,days:s.deadline+revisions};
  }

  function workDays(s,r) {
    const first = r.mins - (s.already===null || s.agreed ? s.rounds*s.revision : 0);
    const daily = Math.ceil(first / s.deadline);
    return {first, daily, impossible:!s.invoice && s.already===null && daily>1440};
  }

  function agreement(s) {
    const { raw, duration, format, versions, captions, count, short, rounds, project } = s;
    return {
      scope: { raw, duration, format, versions: [...versions], captions, shortCaptions:s.shortCaptions ?? captions, count, short, rounds, project },
      schedule:schedule(s),
      total: calculate(s).total
    };
  }

  function calculate(s) {
    const lines = [];
    function task(id, name, minutes) {
      const mins = Math.round(minutes);
      lines.push({id, name, mins, amount: cents(mins * s.rate / 60)});
    }
    const minutes = s.duration / 60;
    const shorts = Math.min(s.short, s.duration);
    const variants = formats.filter(f => f !== s.format && s.versions.includes(f));
    const files = 1 + variants.length + s.count;
    const shortCaptions=s.count>0 && (s.shortCaptions ?? s.captions);
    const masterName=variants.length?'the master and matching versions':'the master';
    const editName='the separate vertical '+(s.count===1?'edit':'edits');
    const captionText=s.captions && (!s.count || shortCaptions)?'Burned-in captions on every video.':
      s.captions?'Burned-in captions on '+masterName+' only.':
      shortCaptions?'Burned-in captions on '+editName+' only.':'No captions.';
    if (s.already !== null && !s.agreed) {
      task('actual', 'Hours worked', s.already * 60);
    } else {
      task('review', 'Review footage', s.raw / s.speed);
      task('edit', 'Build the cut', s.setup + minutes * s.assembly);
      task('finish', 'Sound, color & export', s.finishing);
      for (const variant of variants) task(variant, 'Reframe ' + variant, s.reframe);
      if (s.count) task('shorts', units(s.count, shorts === s.duration ? 'alternate vertical edit' : 'vertical cutdown'), s.trimming * s.count);
      if (s.captions) task('captions', variants.length?'Captions for master + matching versions':'Master captions', s.subtitling * minutes);
      if (shortCaptions) task('shortCaptions','Separate vertical edit captions',s.subtitling * s.count * shorts / 60);
      if (s.rounds) task('revisions', units(s.rounds, 'revision round'), s.revision * s.rounds);
      if (s.project) task('project', 'Package source project', s.packaging);
    }
    const mins = lines.reduce((sum,l)=>sum+l.mins,0);
    const labour = lines.reduce((sum,l)=>sum+l.amount,0);
    const adjustment = (id, name, amount) => {
      if (amount) lines.push({id, name, amount, mins:0});
    };
    const rush = Math.round(labour * s.rush / 100);
    const discount = Math.round(labour * s.discount / 100);
    const costs = cents(s.cost);
    adjustment('rush','Rush time', rush);
    adjustment('discount','Discount', -discount);
    adjustment('costs','Expenses', costs);
    const subtotal = labour + rush - discount + costs;
    const original = Math.round(subtotal / (1 - s.fee / 100));
    adjustment('fee','Platform fee allowance', original - subtotal);
    // Compare the two scopes on the same terms. A slower edit or a new rate
    // cannot retroactively change the agreed price.
    const basis = s.agreed ? calculate({...s,...s.agreed.scope,shortCaptions:s.agreed.scope.shortCaptions ?? s.agreed.scope.captions,agreed:null,already:null,price:null}) : null;
    const scopeChanged = !!basis && (s.raw!==s.agreed.scope.raw ||
      describe(s,{variants,shorts}).join('\n')!==describe(s.agreed.scope,basis).join('\n') ||
      basis.captionText!==captionText || s.rounds!==s.agreed.scope.rounds);
    const datesChanged = !!s.agreed?.schedule && (s.deadline!==s.agreed.schedule.first || schedule(s).days!==s.agreed.schedule.days);
    const carried = basis ? s.agreed.total - basis.original : 0;
    const estimate = Math.max(0,original + carried);
    adjustment('agreed','Agreed adjustment',estimate - original);
    const standard = Math.round((subtotal + discount) / (1 - s.fee / 100));
    const total = s.price === null ? estimate : cents(s.price);
    adjustment('override','Your price adjustment', total - estimate);
    const payMinutes = s.already === null ? mins : Math.round(s.already * 60);
    const take = price => {
      const fee = Math.round(price * s.fee / 100);
      const profit = price - costs - fee;
      const reserve = Math.max(0, Math.round(profit * s.reserve / 100));
      const net = profit - reserve;
      return {net, fee, reserve, hourly: payMinutes ? Math.round(net * 60 / payMinutes) : null};
    };
    const gross = Math.round(costs / (1 - s.fee / 100));
    const offer = s.budget === null ? null : cents(s.budget);
    const earnings = take(total);
    const deductions = [
      {name:'expenses', amount:costs},
      {name:'platform fee', amount:earnings.fee},
      {name:'set aside for tax', amount:earnings.reserve}
    ].filter(line=>line.amount);
    return {
      scopeChanged, datesChanged, revised:scopeChanged || datesChanged || !!basis && total!==s.agreed.total,
      deductions, longerHourly:Math.round(earnings.net * 60 / (payMinutes + 60)),
      mins, payMinutes, basis, lines, labour, total, original, standard, estimate, files, variants, shorts, shortCaptions, captionText, gross,
      ...earnings, offer, offerPay: offer === null ? null : take(offer),
      offerMinutes: offer === null ? null : Math.max(0, Math.floor(((offer - Math.round(offer*s.fee/100) - costs) * 60) / (s.rate * (100+s.rush-s.discount)))),
      extra: s.agreed ? total - s.agreed.total : null
    };
  }

  function describe(s,r) {
    const outputs = [length(s.duration).trim() + ' ' + label[s.format] + ' master (' + s.format + ')'];
    if (r.variants.length) outputs.push(...r.variants.map(f => 'a matching ' + label[f] + ' version (' + f + ')'));
    if (s.count) outputs.push(units(s.count,r.shorts === s.duration ? 'alternate vertical edit' : 'vertical cutdown') + ' of ' + length(r.shorts) + (s.count > 1 ? ' each' : ''));
    if (s.project) outputs.push('the editable project with linked footage');
    return outputs;
  }

  function comparison(s, r) {
    const changes = [];
    if (!s.agreed) return changes;
    const now = Object.fromEntries(r.lines.map(row=>[row.id, row]));
    const old = Object.fromEntries(r.basis.lines.map(row=>[row.id,row]));
    old.agreed = {name:'Agreed adjustment',amount:s.agreed.total-r.basis.total};
    for (const id of new Set([...Object.keys(now), ...Object.keys(old)])) {
      const diff = (now[id]?.amount || 0) - (old[id]?.amount || 0);
      if (!diff) continue;
      let name = (now[id] || old[id]).name;
      if (id === 'shorts' || id === 'revisions') {
        const prop = id === 'shorts' ? 'count' : 'rounds';
        const n = s[prop] - s.agreed.scope[prop];
        const alternate=n>0?r.shorts===s.duration:r.basis.shorts===s.agreed.scope.duration;
        name = (n > 0 ? 'Added ' : 'Removed ') + units(Math.abs(n), id === 'shorts' ? (alternate ? 'alternate vertical edit' : 'vertical cutdown') : 'revision round');
      } else if (id === 'agreed') {
        name = 'Limit credit to the agreed price';
      }
      changes.push({name,amount:diff});
    }
    return changes;
  }

  function message(s, r, money) {
    const friend = s.client === 'Friend';
    const brand = s.client === 'Business';
    const verb = s.invoice ? 'The total for the completed edit is ' :
      s.agreed ? (r.revised ? 'The revised total would be ' : 'The agreed total is ') :
      friend ? 'I can do the edit for ' : 'My quote for the edit is ';
    let text = (friend ? 'Hey! ' : brand ? 'Thanks for the brief. ' : 'Hi! ') + verb + money(r.total) + ' ' + s.currency + '.';
    if (s.discount && !s.agreed && r.total < r.standard && s.price === null) text += ' My regular quote would be ' + money(r.standard) + '.';
    if (r.scopeChanged && !r.extra) text+=' The work has changed at the same price. Please confirm the new scope below.';
    if (s.agreed && comparison(s,r).length) {
      text += ' Our previous price was ' + money(s.agreed.total) + '.';
      if (r.extra) text += ' That’s ' + money(Math.abs(r.extra)) + (r.extra > 0 ? ' more.' : ' less.');
      for (const diff of comparison(s,r)) text += '\n' + diff.name + ' ' + (diff.amount>0?'+':'−') + money(Math.abs(diff.amount));
    }
    text += '\n\n' + (s.invoice ? 'Edited from ' : 'For up to ') + s.raw + ' min of supplied footage' + (s.invoice ? '.' : ', I’ll deliver the following.') +
      '\n• ' + describe(s,r).join('\n• ') + '\n';
    text += r.captionText +
      (s.rounds ? ' Includes ' + units(s.rounds,'round') + ' of consolidated feedback across the edit.' : ' No revisions included.');
    if (!s.project) text += ' Exported videos only.';
    if (brand) text += ' Filming and posting are separate.';
    if (s.cost) text += ' The total includes '+money(cents(s.cost))+' for project expenses.';
    else if (brand) text += ' Please supply any licensed music or stock footage.';
    if (s.itemize && !s.agreed) {
      text += '\n';
      for (const row of r.lines) text += '\n' + row.name + '  ' + money(row.amount);
    }
    if (s.invoice) return text + '\n\nPlease confirm receipt and let me know if you need a purchase order reference.';
    if (workDays(s,r).impossible) return text+'\n\nLet’s agree on a delivery date before I start.';
    const plan=schedule(s);
    const prior=s.agreed?.schedule;
    if(prior && plan.days!==prior.days) text += '\n\nThe schedule changes from '+units(prior.days,'business day')+' to '+units(plan.days,'business day')+' of editing time.';
    text += '\n\nThe ' + (s.agreed ? 'updated' : 'first') + ' cut will be ready within ' + units(s.deadline,'business day') + ' of approval and receipt of the files. ';
    if(s.rounds)text+='Allow '+units(s.roundDays,'business day')+' after each set of notes, so '+units(plan.days,'business day')+' in all plus your feedback time. ';
    text += friend ? 'Does that work for you?' : 'Please confirm the scope and date. I’ll price any extras before starting them.';
    return text;
  }
  return {initial, workDays, schedule, formats, label, units, length, time, calculate, agreement, describe, message, comparison};
})();
if (typeof module === 'object') module.exports = Cut;
