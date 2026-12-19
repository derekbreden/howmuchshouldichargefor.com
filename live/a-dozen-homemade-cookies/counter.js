'use strict';

(() => {
  const {
    recipes,
    starter,
    money,
    portion,
    price,
    oneDozen,
    plan,
    fits,
    reply,
    secondOrder,
    pickupReply,
    prepList,
    terms,
    resolveAgreement,
    repack,
  } = CookieBatch;
  const $ = (id) => document.getElementById(id);
  const show = (id, value) => ($(id).textContent = value);
  const visible = (id, yes) => ($(id).hidden = !yes);
  const plural = (n, unit) => n + ' ' + unit + (n === 1 ? '' : 's');
  const quote = (r) => r.count + ' for ' + money(r.total);
  const rate = (value) => (value === null ? 'no timed work' : money(value) + '/hr');
  const time = (t) => (t < 60 ? t + ' min' : Math.floor(t / 60) + 'h ' + Number((t % 60).toFixed(2)) + 'm');
  const key = 'cookie-counter.v1';
  let s = structuredClone(starter),
    saved = false,
    previous = '';
  const ids = Object.keys(starter).filter((id) => id !== 'rows' && id !== 'split');
  const control = (id) => $(id === 'box' ? 'boxPrice' : id);

  function number(field) {
    const v = field.valueAsNumber;
    if (!Number.isFinite(v) && field.placeholder) return null;
    const bounded = Math.max(+field.min, Math.min(+field.max, Number.isFinite(v) ? v : +field.min));
    return field.step ? Math.round(bounded * 100) / 100 : Math.round(bounded);
  }

  function input(value, label, min, max, decimal, changed) {
    const el = document.createElement('input');
    el.setAttribute('aria-label', label);
    if (typeof value === 'string') {
      el.type = 'text';
      el.maxLength = 35;
    } else {
      el.type = 'number';
      el.min = min;
      el.max = max;
      el.inputMode = decimal ? 'decimal' : 'numeric';
      if (decimal) el.step = '.01';
    }
    el.value = value;
    el.oninput = () => {
      changed(el.type === 'number' ? number(el) : el.value);
      update();
    };
    el.onblur = () => {
      if (el.type === 'number') el.value = number(el);
    };
    return el;
  }
  function ingredients() {
    $('rows').replaceChildren();
    s.rows.forEach((row, i) => {
      const line = document.createElement('div');
      line.className = 'recipe';
      const ingredient = document.createElement('div');
      const name = input(row[0], 'Ingredient ' + (i + 1), 0, 0, false, (n) => (row[0] = n));
      const unit = input(row[1], 'Unit ' + (i + 1), 0, 0, false, (n) => (row[1] = n));
      ingredient.append(name, unit);
      const total = document.createElement('span');
      total.id = 'part' + i;
      const remove = document.createElement('button');
      remove.textContent = '×';
      remove.className = 'plain';
      remove.setAttribute('aria-label', 'Remove ingredient ' + (i + 1));
      remove.onclick = () => {
        s.rows.splice(i, 1);
        ingredients();
        update();
      };
      line.append(ingredient);
      for (const [j, title] of ['Used', 'Pack', 'Pack $'].entries()) {
        const label = document.createElement('label');
        const hint = document.createElement('span');
        hint.textContent = title;
        const field = input(
          row[j + 2],
          ['Amount used ', 'Package size ', 'Package cost '][j] + (i + 1),
          j === 1 ? 0.01 : 0,
          j === 2 ? 10000 : 100000,
          true,
          (n) => (row[j + 2] = n),
        );
        label.append(hint, field);
        line.append(label);
      }
      line.append(total, remove);
      $('rows').append(line);
    });
  }

  function ticket(r) {
    show(
      'label',
      (s.choice === 'ingredients'
        ? 'Ingredients'
        : s.choice === 'gift'
          ? 'Expenses'
          : s.choice === 'offer'
            ? 'Your price'
            : 'Quote') +
        ' for ' +
        plural(s.count, 'cookie'),
    );
    show('answer', money(r.total));
    $('stamp').querySelector('strong').textContent = money(r.total);
    $('stamp').querySelector('span').textContent =
      'for ' + r.count + (r.count > 99 ? ' pcs' : r.count === 1 ? ' cookie' : ' cookies');
    $('stamp').classList.toggle('wide', money(r.total).length > 4);
    $('answer').style.fontSize = r.total > 999999 ? 'clamp(30px,4vw,46px)' : r.total > 99999 ? '56px' : '';
    show('each', 'Average ' + money(Math.round(r.total / r.count)) + ' each in this order');
    visible('single', r.count !== 12 || s.split);
    $('single').disabled = s.split;
    show(
      'single',
      (s.split ? 'One dozen alone would be ' : 'Switch to just 12 for ') + money(oneDozen(s).ask),
    );
    show('bakeLabel', s.split ? 'First order · food & oven' : 'Ingredients & oven');
    show('food', money(r.baking));
    visible('halfPack',s.count>6 || s.sixes);
    show('boxes', r.boxes === 1 ? 'One box & label' : r.boxes + ' boxes & labels');
    show('boxCost', money(r.packaging));
    visible('drive', s.trip);
    show('travelCost', money(r.delivery));
    const pay = Math.max(0,Math.min(r.left,r.labor));
    const extra = r.left - pay;
    show('duration', time(r.minutes) + (pay===r.labor?' at '+money(Math.round(s.wage*100))+'/hr':' of work'));
    show('labor', money(pay));
    visible('markup', extra > 0);
    show('profit', money(extra));
    visible('difference', extra < 0);
    show('discount','You cover');
    show('change', money(extra));
    visible('targetGap', r.ask!==r.total);
    show('targetGap',money(Math.abs(r.ask-r.total))+(r.total<r.ask?' below':' above')+' your '+money(r.ask)+' target.');
    show(
      'earning',
      (s.split ? 'First order · ' : '') +
        (r.left < 0
          ? 'You’re short ' + money(-r.left) + ' on expenses.'
          : r.left === 0
            ? 'Expenses only. No pay for your time.'
            : money(r.left) + ' for you · ' + rate(r.pay) + ' before tax'),
    );
    visible('combined', s.split);
    if (s.split) {
      const { left, minutes } = plan(s, r);
      show(
        'combined',
        'Both orders · ' + money(left) + ' after expenses for ' + time(minutes) + ' before tax',
      );
    }
    show('quick', plural(r.count, 'cookie') + ' · ' + money(r.total));
  }

  function displayBatch(r) {
    const signature = [s.kind, s.count, s.yield, r.perBox].join('-');
    if (signature !== previous) {
      BakeryArt.draw($('boxed'), r, s.kind);
      BakeryArt.draw($('extras'), r, s.kind);
      previous = signature;
    }
    const labels =
      r.boxes > 9 ? 'Last of ' + r.boxes + ' boxes' : r.boxes === 1 ? '1 box' : r.boxes + ' boxes';
    show('unit', s.count === 1 ? 'cookie' : 'cookies');
    show('boxLabel', labels + ' · ' + quote(r));
    show('extraLabel', r.extra ? r.extra + (s.split ? ' sold' : ' spare') : 'All packed');
    visible('sold', s.split);
    visible('unsplit', s.split);
    if (s.split) show('sold', quote(secondOrder(s, r)));
    visible('empty', !r.extra);
    visible('extras', !!r.extra);
    show('made', r.batches + (r.batches === 1 ? ' batch' : ' batches') + ' → ' + plural(r.made, 'cookie'));
    const action = (id, count, icon) => {
      const button = $(id);
      const enabled = count > 0 && count <= 1200 && count !== s.count;
      button.disabled = !enabled;
      const next = enabled ? price(repack(s, count)) : null;
      button.querySelector('strong').textContent = enabled ? quote(next) : '—';
      if (icon) {
        $(icon).disabled = !enabled || (icon === 'sheet' && (!r.extra || s.split));
        $(icon).setAttribute(
          'aria-label',
          (icon === 'sheet' ? 'Add one' : 'Remove one') + ($(icon).disabled ? '' : ' · ' + quote(next)),
        );
      }
      return next;
    };
    action('minus', s.count - 1, 'box');
    const next = action('plus', s.count + 1, 'sheet');
    action('dozen', s.count + 12);
    action('include', r.made);
    visible('include', !!r.extra && !s.split && r.made <= 1200);
    visible('filled', !r.extra && next);
    if (!r.extra && next) {
      show('filled', 'One more starts a new batch. ' + quote(next) + ' total.');
    }
    show(
      'actual',
      (s.choice === 'ingredients'
        ? 'Ingredients'
        : s.choice === 'gift'
          ? 'At cost'
          : s.choice === 'offer'
            ? 'Your price'
            : 'Quote') +
        ' · ' +
        quote(r),
    );
    const solo = price({ ...s, split: false });
    show(
      'coverage',
      s.split
        ? 'Without the second buyer, ' + quote(solo) + '.'
        : (s.choice === 'ask' ? 'Covers baking all '+r.made+' cookies' : 'Whole bake target ' + money(r.ask)) +
            (r.extra ? ' · ' + r.extra + ' left over' : ' · all packed'),
    );
    visible('decision', !!r.extra);
    if (!r.extra) return;
    const shared = price({ ...s, split: true });
    const second = secondOrder(s, shared);
    show('spareTitle', s.split ? 'Second pickup confirmed' : 'If someone buys the other ' + r.extra + '…');
    show('buyer', s.trip ? 'First buyer · delivery' : 'First buyer');
    show('first', quote(shared));
    show('second', quote(second));
    show('secondTitle', s.split ? 'Message for the second buyer' : 'Ask the second buyer');
    show('otherReply', pickupReply(s, second));
    show('otherStatus', '');
    show(
      'explain',
      (s.choice === 'offer' ? 'Your chosen price stays in place. ' : '') +
        (s.choice==='ask' && !s.split && solo.total>shared.total?'That lowers the first price by '+money(solo.total-shared.total)+'. ':'')+
        'The second price includes ' +
        money(second.packaging) +
        ' for ' +
        (second.boxes === 1 ? 'its own box' : second.boxes + ' boxes') +
        (s.pack ? ' and ' + time(s.pack * second.boxes) + ' to pack.' : '.'),
    );
    $('share').checked = s.split;
    show('agreement', 'A second buyer agreed to pick up ' + quote(second) + '.');
  }

  function budget(r) {
    visible('useOffer', r.offer !== null);
    visible('benchmarks', s.kind === 'chip');
    visible('sizedMenus', s.kind === 'chip');
    if (s.kind === 'chip') {
      const largest = Math.max(s.inches || 0, 3.25);
      visible('ours', !!s.inches);
      if (s.inches) {
        BakeryArt.compare($('mySize'), s.inches, largest, 2);
        show('myDiameter', s.inches + ' in');
        show('priceTwelve', money(oneDozen({ ...s, trip: false }).ask));
      }
      BakeryArt.compare($('standardSize'), 3, largest, 1);
      BakeryArt.compare($('largeSize'), 3.25, largest, 3);
    }
    if (r.offer === null) {
      show(
        'comparison',
        'Test an offer against your ' +
          money(r.ask) +
          ' target. Expenses alone come to ' +
          money(r.outlay) +
          '.',
      );
      return;
    }
    const net = r.offer - r.outlay;
    const fit = s.split ? null : fits(s);
    const regularBox = s.split && s.sixes ? price({...s,sixes:false}) : null;
    const difference =
      net < 0
        ? 'You’d be ' + money(-net) + ' short on expenses.'
        : 'You’d keep ' + money(net) + ' before tax (' + rate(r.offerPay) + ').';
    show(
      'comparison',
      (s.choice==='offer' && r.total!==r.offer?'Your reply still quotes '+money(r.total)+'. Testing ':'')+money(r.offer) +
        ' for the order. ' +
        difference +
        ' ' +
        (r.offer >= r.ask
          ? 'That meets your target.'
          : regularBox && regularBox.ask <= r.offer
            ? 'Packing in '+(regularBox.boxes===1?'one box':regularBox.boxes+' boxes')+' instead would meet your target at '+money(regularBox.ask)+'.'
          : fit === 0
            ? 'Even one cookie needs a higher budget for a separate bake.'
            : fit
              ? money(r.offer) + ' covers up to ' + plural(fit, 'cookie') + ' at your target.'
              : money(r.ask - r.offer) + ' below your target.'),
    );
    show('take', s.choice === 'offer' && r.offer===r.total ? 'Use ' + money(r.ask) + ' instead' : 'Quote ' + money(r.offer));
    visible('reduce', fit && fit < s.count);
    if (fit) show('reduce', 'Pack ' + fit + ' for ' + money(price({ ...s, split: false }, fit).ask));
  }

  function settings(r) {
    s.rows.forEach((row, i) => show('part' + i, money(portion(row))));
    visible('add', s.rows.length < 30);
    const sum = s.rows.reduce((total, row) => total + portion(row), 0);
    show('recipeCost', money(sum) + ' per batch');
    show('pantryCost', money(r.recipe + Math.round(s.overhead * 100)) + ' / batch');
    document.querySelector('.ingredients').hidden = s.cost !== null;
    show(
      'costHelp',
      s.cost === null
        ? 'Using the receipt below. Enter a batch total above to replace it.'
        : 'Using your own total. Clear it to use individual ingredients.',
    );
    show('shopping', prepList(s, r));
    show('bakeCount', r.made + ' cookies');
    const { minutes, saved, net, repeats } = plan(s, r);
    show('hours', time(Number(minutes.toFixed(2))));
    visible('journey', s.trip);
    const week = net * s.orders;
    visible('needed', !!s.goal);
    if (s.goal)
      show(
        'needed',
        repeats
          ? money(net) +
              ' per bake after setting aside ' +
              money(saved) +
              '. To reach ' +
              money(Math.round(100 * s.goal)) +
              ', book ' +
              plural(repeats, 'separate bake') +
              ' with ' +
              (s.split ? 'both orders' : quote(r)) +
              ' each. That’s ' +
              plural((r.count + (s.split ? r.extra : 0)) * repeats, 'cookie') +
              ' sold and ' +
              time(Number((minutes * repeats).toFixed(2))) +
              ' of work. You’d keep ' +
              money(net * repeats) +
              ' before tax.'
          : 'Nothing goes toward this goal at the current price and set-aside. Check your price or reduce the amount you set aside.',
      );
    show('weekly', money(week));
    show(
      'projection',
      time(Number((minutes * s.orders).toFixed(2))) +
        ' of work each week.' +
        (saved ? ' Set aside '+money(saved*s.orders)+' a week.' : '')+
        ' Over '+s.weeks+' weeks you keep '+money(week*s.weeks)+' from '+(s.orders*s.weeks)+' separate bakes.'+
        (s.split ? ' Each includes both buyers and both payments.' : ''),
    );
  }

  function message(r) {
    show('handoff', s.trip ? 'Delivery details' : 'Pickup details');
    const custom=$('choice').querySelector('[value="offer"]');
    custom.disabled = s.offer === null && !s.quoted;
    custom.textContent=s.choice==='offer'?'My price · '+money(r.total):'My own price';
    show(
      'choiceHelp',
      s.choice === 'ingredients'
        ? 'You pay ' +
            money(r.outlay - r.total) +
            ' for packaging, supplies, power and any travel. Your time is a gift.'
        : s.choice === 'gift'
          ? 'You’re giving up ' + money(r.ask - r.outlay) + ' to cover a friend’s order at cost.'
          : s.choice === 'offer'
            ? 'Your own price replaces the suggestion of ' + money(r.ask) + '.'
            : 'For a friend · ' +
              money(r.outlay) +
              ' for expenses or ' +
              money(r.groceries) +
              ' for ingredients alone.',
    );
    visible(
      'option',
      $('stage').value === 'quote' && r.extra && !s.split && s.choice === 'ask' && r.made <= 1200,
    );
    show(
      'reply',
      reply(s, r, {
        stage: $('stage').value,
        note: $('note').value,
        alternative: $('alt').checked && !$('option').hidden,
      }),
    );
    visible('confirmed', s.split);
    if (s.split)
      show('confirmed', 'This reply assumes a separate pickup of ' + quote(secondOrder(s, r)) + '.');
    show('print', $('stage').value === 'quote' ? 'Print quote' : 'Print total');
    show('copyStatus', '');
  }

  function update(persist = true) {
    if (s.choice !== 'offer') delete s.quoted;
    else if (!s.quoted && s.offer!==null) s.quoted={offer:s.offer,basis:s.basis};
    else if (!s.quoted) s.choice='ask';
    resolveAgreement(s);
    for (const id of ids) {
      const field = control(id);
      if (field === document.activeElement && field.type === 'number') continue;
      if (field.type === 'checkbox') field.checked = s[id];
      else field.value = s[id] ?? '';
    }
    const r = price(s);
    ticket(r);
    displayBatch(r);
    budget(r);
    settings(r);
    message(r);
    if (persist) {
      undo = null;
      show('reset', 'Reset');
      try {
        localStorage.setItem(key, JSON.stringify(s));
        saved = true;
      } catch {
        saved = false;
        show('storage', 'Browser storage is unavailable. Changes last for this visit.');
      }
    }
    show('status', saved ? 'Saved here · USD' : 'Example recipe · USD');
  }

  function pack(n) {
    s = repack(s, n);
    update();
  }
  for (const id of ids) {
    const el = control(id);
    el.oninput = () => {
      if (id === 'count') {
        pack(number(el));
        return;
      }
      if (id === 'kind') {
        if(s.choice==='offer')s.choice='ask';
        s.inches=null;
        s.offer=null;
        const old = s.rows.findIndex((row) => row[0] === recipes[s.kind].mix[0]);
        const next = recipes[el.value];
        if (old !== -1) s.rows[old] = [...next.mix];
        else if (s.rows.length < 30) s.rows.push([...next.mix]);
        s.work = next.minutes;
        s.decorate = next.finish;
        ingredients();
      }
      if (id === 'trip') $('note').value = '';
      s[id] = el.type === 'checkbox' ? el.checked : el.type === 'number' ? number(el) : el.value;
      update();
    };
    if (el.type === 'number') el.onblur = () => (el.value = s[id] ?? '');
  }
  $('add').onclick = () => {
    s.rows.push(['', 'g', 0, 1, 0]);
    ingredients();
    update();
    $('rows').lastElementChild.querySelector('input').focus();
  };
  $('minus').onclick = $('box').onclick = () => pack(s.count - 1);
  $('plus').onclick = $('sheet').onclick = () => pack(s.count + 1);
  $('dozen').onclick = () => pack(s.count + 12);
  $('include').onclick = () => pack(price(s).made);
  $('single').onclick = () => {
    s.choice = 'ask';
    s.split = false;
    pack(12);
    $('order').scrollIntoView();
  };
  for (const [id, amount] of [
    ['sheet', 1],
    ['dozen', 12],
  ]) {
    const origin = $(id);
    origin.ondragstart = (event) => {
      if (origin.disabled) {
        event.preventDefault();
        return;
      }
      event.dataTransfer.setData('text/plain', String(amount));
      $('box').classList.add('ready');
      $('box').dataset.amount = String(amount);
    };
    origin.ondragend = () => {
      $('box').classList.remove('ready');
      delete $('box').dataset.amount;
    };
  }
  $('box').ondragover = (event) => {
    if ($('box').dataset.amount) event.preventDefault();
  };
  $('box').ondrop = (event) => {
    const amount = Number($('box').dataset.amount);
    if (amount) {
      event.preventDefault();
      pack(s.count + amount);
    }
  };
  $('share').onchange = () => {
    s.split = $('share').checked;
    if (s.split) {
      s.agreement = terms(s);
      s.alt = false;
    }
    update();
  };
  document.querySelectorAll('[data-price]').forEach(
    (button) =>
      (button.onclick = () => {
        s.basis = 'dozen';
        s.offer = Number(button.dataset.price);
        update();
        $('offer').focus();
      }),
  );
  $('take').onclick = () => {
    const current=price(s);
    s.choice = s.choice === 'offer' && current.total===current.offer ? 'ask' : 'offer';
    delete s.quoted;
    update();
  };
  $('reduce').onclick = () => {
    s.choice = 'ask';
    pack(fits(s));
  };
  $('note').oninput = () => message(price(s));
  document
    .querySelectorAll('[data-open]')
    .forEach((link) => (link.onclick = () => ($(link.dataset.open).open = true)));
  const clipboard = (id, status) => async () => {
    try {
      await navigator.clipboard.writeText($(id).textContent);
      show(status, 'Copied. Ready to paste.');
    } catch {
      const range = document.createRange();
      range.selectNodeContents($(id));
      const sel = getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      show(status, 'Reply selected. Use Copy on your device.');
    }
  };
  $('copy').onclick = clipboard('reply', 'copyStatus');
  $('otherCopy').onclick = clipboard('otherReply', 'otherStatus');
  $('print').onclick = () => window.print();
  $('printList').onclick = () => {
    document.body.classList.add('prep');
    window.print();
  };
  window.addEventListener('afterprint', () => document.body.classList.remove('prep'));
  let undo;
  $('reset').onclick = () => {
    if (undo) {
      s = undo.state;
      $('note').value = undo.note;
      undo = null;
      ingredients();
      update();
      return;
    }
    undo = { state: s, note: $('note').value };
    s = structuredClone(starter);
    saved = false;
    $('note').value = '';
    $('alt').checked = false;
    $('stage').value = 'quote';
    try {
      localStorage.removeItem(key);
    } catch {}
    show('reset', 'Undo reset');
    ingredients();
    update(false);
  };
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (
      data &&
      recipes[data.kind] &&
      Array.isArray(data.rows) &&
      ids.every((id) => ['goal', 'inches', 'sixes'].includes(id) || Object.hasOwn(data, id))
    ) {
      s = { ...s, ...data };
      saved = true;
    }
  } catch {}
  ingredients();
  update(false);
  const dock = () => {
    visible(
      'dock',
      window.innerWidth <= 840 &&
        $('answer').getBoundingClientRect().bottom < 0 &&
        $('send').getBoundingClientRect().top > 60,
    );
  };
  window.addEventListener('scroll', dock, { passive: true });
  window.addEventListener('resize', dock);
})();
