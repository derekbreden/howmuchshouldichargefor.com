'use strict';

(() => {
  const { recipes, starter, money, portion, price, fits, reply, secondOrder, prepList } = CookieBatch;
  const $ = (id) => document.getElementById(id);
  const show = (id, value) => ($(id).textContent = value);
  const visible = (id, yes) => ($(id).hidden = !yes);
  const plural = (n, unit) => n + ' ' + unit + (n === 1 ? '' : 's');
  const perDozen = (r) => money(Math.round((r.total * 12) / r.count));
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
      (s.choice === 'gift' ? 'Expenses' : s.choice === 'offer' ? 'Your price' : 'Quote') +
        ' for ' +
        plural(s.count, 'cookie'),
    );
    show('answer', money(r.total));
    $('stamp').querySelector('strong').textContent = money(r.total);
    $('stamp').querySelector('span').textContent =
      'for ' + r.count + (r.count > 99 ? ' pcs' : r.count === 1 ? ' cookie' : ' cookies');
    $('stamp').classList.toggle('wide', money(r.total).length > 4);
    $('answer').style.fontSize = r.total > 999999 ? 'clamp(30px,4vw,46px)' : r.total > 99999 ? '56px' : '';
    show(
      'each',
      (r.total % r.count ? '≈ ' : '') +
        money(Math.round(r.total / r.count)) +
        ' each · ' +
        perDozen(r) +
        ' per dozen',
    );
    show('bakeLabel', s.split ? 'Your share of the bake' : 'Ingredients & oven');
    show('food', money(r.baking));
    show('boxes', r.boxes === 1 ? 'One box & label' : r.boxes + ' boxes & labels');
    show('boxCost', money(r.packaging));
    visible('drive', s.trip);
    show('travelCost', money(r.delivery));
    show('duration', time(r.minutes) + ' at ' + money(Math.round(s.wage * 100)) + '/hr');
    show('labor', money(r.labor));
    show('profit', money(r.extraPay + r.rounding));
    visible('difference', r.ask !== r.total);
    show('discount', s.choice === 'gift' ? 'Gift to buyer' : 'Price adjustment');
    show('change', money(r.total - r.ask));
    show(
      'earning',
      r.left < 0
        ? 'You’re short ' + money(-r.left) + ' on expenses.'
        : r.left === 0
          ? 'Expenses only. No pay for your time.'
          : money(r.left) + ' for you · ' + rate(r.pay) + ' before tax',
    );
    show('quick', r.count + ' cookies · ' + money(r.total));
  }

  function displayBatch(r) {
    const signature = [s.kind, s.count, s.yield].join('-');
    if (signature !== previous) {
      BakeryArt.draw($('boxed'), r, s.kind);
      BakeryArt.draw($('extras'), r, s.kind);
      previous = signature;
    }
    const labels =
      r.boxes > 4 ? 'Last of ' + r.boxes + ' boxes' : r.boxes === 1 ? '1 box' : r.boxes + ' boxes';
    show('boxLabel', labels + ' · ' + r.count + ' packed');
    show('extraLabel', r.extra ? r.extra + (s.split ? ' sold' : ' spare') : 'Perfect fit');
    $('sheet').disabled = !r.extra;
    visible('empty', !r.extra);
    visible('extras', !!r.extra);
    $('minus').disabled = $('box').disabled = s.count <= 1;
    $('plus').disabled = s.count >= 1200;
    $('dozen').disabled = s.count > 1188;
    visible('more', s.count <= 1188 && !s.split && s.choice === 'ask');
    const larger = price(s, s.count + 12);
    const b = larger.batches - r.batches;
    show(
      'more',
      'Another dozen · ' +
        (b ? b + ' more ' + (b === 1 ? 'batch' : 'batches') : 'same bake') +
        ' · +' +
        money(larger.ask - r.ask) +
        ' →',
    );
    show('made', r.batches + (r.batches === 1 ? ' batch' : ' batches') + ' → ' + r.made + ' cookies');
    visible('decision', !!r.extra);
    visible('filled', !r.extra);
    const full = price({ ...s, choice: 'ask', split: false }, r.made);
    const solo = price({ ...s, choice: 'ask', split: false });
    const shared = price({ ...s, choice: 'ask', split: true });
    if (r.extra) {
      show('include', 'Pack all ' + r.made);
      $('sheet').disabled = s.split || s.count >= 1200;
      $('include').disabled = s.split || r.made > 1200;
      show('spareTitle', 'Who’s taking the other ' + r.extra + '?');
      show('perLabel', s.choice === 'ask' ? 'Per dozen' : 'Target / doz.');
      $('alone').setAttribute('aria-pressed', !s.split);
      $('share').setAttribute('aria-pressed', s.split);
      $('alone').querySelector('strong').textContent = perDozen(solo);
      $('share').querySelector('strong').textContent = perDozen(shared);
      const second = secondOrder(s, shared).ask;
      show(
        'explain',
        s.split
          ? 'The suggested split is ' +
              money(shared.ask) +
              ' for these ' +
              s.count +
              ' and ' +
              money(second) +
              ' for the other ' +
              r.extra +
              ' at pickup. Baking and cleanup are shared by count. Boxes and finishing go to each order.'
          : 'The ' +
              money(solo.ask) +
              ' target covers the whole bake. ' +
              (r.made <= 1200
                ? 'Offer all ' + r.made + ' for ' + money(full.ask) + ' without baking another batch.'
                : 'The rest are yours.'),
      );
    } else {
      $('include').disabled = s.count > 1188;
      show('include', '+ dozen');
      const next = price(s, s.count + 1);
      show(
        'filled',
        s.count < 1200
          ? 'Every cookie has a buyer. Even one more starts a new batch and brings the quote to ' +
              money(next.ask) +
              '.'
          : 'Every cookie has a buyer.',
      );
    }
  }

  function budget(r) {
    visible('useOffer', r.offer !== null);
    visible('benchmarks', s.kind === 'chip');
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
    const fit = fits(s);
    const difference =
      net < 0
        ? 'You’d be ' + money(-net) + ' short on expenses.'
        : 'You’d keep ' + money(net) + ' before tax (' + rate(r.offerPay) + ').';
    show(
      'comparison',
      money(r.offer) +
        ' for the order. ' +
        difference +
        ' ' +
        (r.offer >= r.ask
          ? 'That meets your target.'
          : fit === 0
            ? 'Even one cookie needs a higher budget for a separate bake.'
            : fit
              ? money(r.offer) + ' covers up to ' + plural(fit, 'cookie') + ' at your target.'
              : money(r.ask - r.offer) + ' below your target.'),
    );
    show('take', s.choice === 'offer' ? 'Use ' + money(r.ask) + ' instead' : 'Quote ' + money(r.offer));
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
    show('hours', time(r.minutes));
    visible('journey', s.trip);
    const week = (r.left - r.saved) * s.orders;
    show('weekly', money(week));
    show(
      'projection',
      time(Number((r.minutes * s.orders).toFixed(2))) +
        ' each week. After expenses and ' +
        money(r.saved * s.orders) +
        ' set aside weekly, that leaves ' +
        money(week * s.weeks) +
        ' over ' +
        s.weeks +
        ' weeks before tax. This assumes separate bakes.' +
        (s.split ? ' Each also needs the second buyer.' : ''),
    );
  }

  function message(r) {
    show('handoff', s.trip ? 'Delivery details' : 'Pickup details');
    $('choice').querySelector('[value="offer"]').disabled = s.offer === null;
    show(
      'choiceHelp',
      s.choice === 'gift'
        ? 'You’re giving up ' + money(r.ask - r.outlay) + ' to cover a friend’s order at cost.'
        : s.choice === 'offer'
          ? 'Your own price replaces the suggestion of ' + money(r.ask) + '.'
          : 'For a friend, you can charge just the expenses.',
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
    show('print', $('stage').value === 'quote' ? 'Print quote' : 'Print total');
    show('copyStatus', '');
  }

  function update(persist = true) {
    if (s.offer === null && s.choice === 'offer') s.choice = 'ask';
    if (s.count % s.yield === 0) s.split = false;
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
    if (n !== s.count) s.split = false;
    s.count = Math.max(1, Math.min(1200, n));
    if (s.choice === 'offer' && s.basis === 'order') s.choice = 'ask';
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
        const old = s.rows.findIndex((row) => row[0] === recipes[s.kind].mix[0]);
        const next = recipes[el.value];
        if (old !== -1) s.rows[old] = [...next.mix];
        else if (s.rows.length < 30) s.rows.push([...next.mix]);
        s.work = next.minutes;
        s.decorate = next.finish;
        ingredients();
      }
      if (id === 'trip') $('note').value = '';
      if (id === 'yield') s.split = false;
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
  $('more').onclick = $('dozen').onclick = () => pack(s.count + 12);
  $('include').onclick = () => pack(s.count + (price(s).extra || 12));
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
  $('alone').onclick = () => {
    s.split = false;
    update();
  };
  $('share').onclick = () => {
    s.split = true;
    update();
  };
  document.querySelectorAll('[data-price]').forEach(
    (button) =>
      (button.onclick = () => {
        s.basis = 'dozen';
        s.offer = Number(button.dataset.price);
        s.choice = 'ask';
        update();
        $('offer').focus();
      }),
  );
  $('take').onclick = () => {
    s.choice = s.choice === 'offer' ? 'ask' : 'offer';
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
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText($('reply').textContent);
      show('copyStatus', 'Copied. Ready to paste.');
    } catch {
      const range = document.createRange();
      range.selectNodeContents($('reply'));
      const sel = getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      show('copyStatus', 'Reply selected. Use Copy on your device.');
    }
  };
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
      ids.every((id) => Object.hasOwn(data, id))
    ) {
      s = data;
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
