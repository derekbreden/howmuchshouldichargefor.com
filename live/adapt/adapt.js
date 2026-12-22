'use strict';

/**
 * Subtle state-connected bottom workbench bar for howmuchshouldichargefor.com.
 *
 * - Zero network activity until the visitor submits the bottom bar.
 * - Live-reflects the calculator's current state above via PricingAdaptHost.
 * - Supports all 5 backend tools:
 *     1. patch_calculator       (direct edit of host fields/drawers)
 *     2. extend_workbench       (Gear 1: live-reactive native controls + zero-eval AST)
 *     3. route_to_sibling       (1-tap handoff to another live calculator)
 *     4. build_custom_interface (Gear 2: opaque sandboxed iframe with strict CSP)
 *     5. honest_note            (Way-3 honest answer + optional pin-a-local-price check)
 * - Captures anonymized pre-submit interaction trail and post-adapt follow-through
 *   only for sessions that explicitly submit, feeding real-user replay fuel back
 *   into Studio.
 */
(function () {
  if (typeof document === 'undefined') return;

  const DEFAULT_ENDPOINT = 'https://howmuch-adapt.derekbreden.com';
  const PAGE_LOAD_TS = Date.now();
  const MAX_PRE_TRAIL = 30;
  const PRIVATE_HOST_KEYS = new Set([
    'plastic', 'power', 'labor', 'printer', 'extras', 'total', 'perPiece',
    'spoolPrice', 'cost', 'margin', 'profit', 'hourly', 'wage'
  ]);

  const usdFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

  function fmtVal(val, format) {
    const n = Number.isFinite(Number(val)) ? Number(val) : 0;
    if (format === 'currency') return usdFmt.format(Math.abs(n) < 0.0001 ? 0 : n);
    if (format === 'percent') return `${Number(n.toFixed(1))}%`;
    if (format === 'integer') return Math.round(n).toLocaleString('en-US');
    return Number(n.toFixed(2)).toLocaleString('en-US');
  }

  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function uuid() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
    return 's_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  function viewportInfo() {
    const w = window.innerWidth || 0;
    const h = window.innerHeight || 0;
    const kind = w < 640 ? 'phone' : w < 1024 ? 'tablet' : 'desktop';
    return { w, h, kind };
  }

  function referrerHost() {
    try {
      return document.referrer ? new URL(document.referrer).hostname.toLowerCase() : '';
    } catch {
      return '';
    }
  }

  function init() {
    const mount = document.getElementById('adapt-workbench-mount');
    if (!mount) return;

    const cfg = {
      slug: mount.dataset.slug || location.pathname.replace(/^\/+|\/+$|\.html$/g, '') || 'index',
      title: mount.dataset.title || document.title,
      placeholder: mount.dataset.placeholder || 'Different twist or extra cost? Describe it here…',
      privacyCopy: mount.dataset.privacy || 'Only sent when you click Adapt — uploaded files stay on your device.',
      hideStem: mount.dataset.stem === 'false'
    };

    const sessionId = uuid();
    let turnIndex = 0;
    let activeTurnId = '';
    let hasSubmitted = false;
    let lastPrompt = '';
    let activeGear1 = null; // { payload, controlValues }
    let activeGear2Html = '';
    let activeIframe = null;
    const history = [];
    const preTrail = [];
    const pendingFuel = [];
    let fuelFlushTimer = null;

    function endpointBase() {
      return (window.HOWMUCH_ADAPT_ENDPOINT || DEFAULT_ENDPOINT).replace(/\/+$/, '');
    }

    function recordPreTrail(action, val) {
      if (hasSubmitted) return;
      const t = Math.max(0, Date.now() - PAGE_LOAD_TS);
      const last = preTrail[preTrail.length - 1];
      if (last && last.a === action && last.v === val && (t - last.t) < 1500) return;
      preTrail.push({ t, a: String(action).slice(0, 32), v: String(val).slice(0, 48) });
      if (preTrail.length > MAX_PRE_TRAIL) preTrail.shift();
    }

    function flushFuel(useBeacon) {
      if (!hasSubmitted || !pendingFuel.length) return;
      const batch = pendingFuel.splice(0, pendingFuel.length);
      const body = JSON.stringify({
        session_id: sessionId,
        turn_id: activeTurnId,
        page_slug: cfg.slug,
        events: batch
      });
      const url = `${endpointBase()}/v1/fuel`;
      try {
        if (useBeacon && navigator.sendBeacon) {
          navigator.sendBeacon(url, new Blob([body], { type: 'application/json' }));
        } else {
          fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
        }
      } catch {}
    }

    function queueFuel(action, val) {
      if (!hasSubmitted) return;
      pendingFuel.push({
        t: Math.max(0, Date.now() - PAGE_LOAD_TS),
        a: String(action).slice(0, 48),
        v: String(val ?? '').slice(0, 120)
      });
      if (pendingFuel.length >= 6) {
        flushFuel(false);
      } else if (!fuelFlushTimer) {
        fuelFlushTimer = setTimeout(() => {
          fuelFlushTimer = null;
          flushFuel(false);
        }, 2500);
      }
    }

    // Light in-memory pre-submit interaction capture (never touches typed free-text or files)
    document.addEventListener('click', (e) => {
      if (hasSubmitted) return;
      const el = e.target && e.target.closest ? e.target.closest('button, summary, a[data-handoff]') : null;
      if (!el || mount.contains(el)) return;
      const id = el.dataset.door || el.dataset.size || el.dataset.swatch || el.dataset.handoff || el.id || (el.tagName === 'SUMMARY' ? (el.closest('details')?.id || 'drawer') : '');
      if (id) recordPreTrail(el.tagName === 'SUMMARY' ? 'drawer' : 'click', id);
    }, true);

    document.addEventListener('change', (e) => {
      if (hasSubmitted) return;
      const el = e.target;
      if (!el || mount.contains(el)) return;
      const id = el.id || el.dataset?.val || el.name || '';
      if (id && el.type !== 'file') recordPreTrail('input', id);
    }, true);

    window.addEventListener('pagehide', () => {
      if (!hasSubmitted) return;
      queueFuel('pagehide_dwell', String(Math.max(0, Date.now() - PAGE_LOAD_TS)));
      flushFuel(true);
    });

    // Build DOM cleanly inside mount
    const privacyHref = mount.dataset.privacyHref || '/-/privacy';
    const hasFooterPrivacy = Boolean(document.querySelector('footer a[href="/-/privacy"], footer a[href*="privacy"]'));
    mount.classList.add('hm-adapt-wrap');
    mount.innerHTML = `
      <div class="hm-adapt-stage" id="hm-adapt-stage" hidden></div>
      <div class="hm-adapt-bar">
        <div class="hm-adapt-bar-meta">
          <span class="hm-adapt-live-dot" aria-hidden="true"></span>
          <span class="hm-adapt-live-ctx" id="hm-adapt-live-ctx">Connected to this page</span>
        </div>
        <form class="hm-adapt-form" id="hm-adapt-form" autocomplete="off">
          <input class="hm-adapt-input" id="hm-adapt-input" type="text" maxlength="500"
            aria-label="Describe a different detail or job to adapt this calculator"
            placeholder="${esc(cfg.placeholder)}">
          <button class="hm-adapt-submit" id="hm-adapt-submit" type="submit">Adapt view →</button>
        </form>
        <p class="hm-adapt-status" id="hm-adapt-status" role="status" aria-live="polite" hidden></p>
      </div>
      <div class="hm-adapt-privacy-note">
        <span>${esc(cfg.privacyCopy)}</span>
        ${hasFooterPrivacy ? '' : `<a href="${esc(privacyHref)}">Privacy</a>`}
      </div>
    `;

    const stageEl = mount.querySelector('#hm-adapt-stage');
    const ctxEl = mount.querySelector('#hm-adapt-live-ctx');
    const formEl = mount.querySelector('#hm-adapt-form');
    const inputEl = mount.querySelector('#hm-adapt-input');
    const submitEl = mount.querySelector('#hm-adapt-submit');
    const statusEl = mount.querySelector('#hm-adapt-status');

    function getHostSnapshot() {
      const host = window.PricingAdaptHost;
      if (host && typeof host.getSnapshot === 'function') {
        try { return host.getSnapshot(); } catch {}
      }
      return {
        visible: true,
        summary: cfg.title,
        vars: {},
        raw: {},
        patchable_fields: []
      };
    }

    function syncFromHost() {
      const snap = getHostSnapshot();
      if (snap.visible === false && !hasSubmitted) {
        mount.hidden = true;
        return;
      }
      mount.hidden = false;
      ctxEl.textContent = snap.summary ? `Connected to ${snap.summary}` : 'Connected to this calculator';
      if (activeGear1) evaluateAndPaintGear1(snap);
      if (activeIframe && activeIframe.contentWindow) {
        try {
          activeIframe.contentWindow.postMessage({ type: 'adapt:host-state', summary: snap.summary, vars: snap.vars }, '*');
        } catch {}
      }
    }

    function computeGear1(payload, controlValues, hostVars) {
      const scope = { host: hostVars || {} };
      for (const c of (payload.controls || [])) {
        scope[c.id] = Number.isFinite(Number(controlValues[c.id])) ? Number(controlValues[c.id]) : Number(c.value) || 0;
      }
      const lineResults = [];
      for (const line of (payload.lines || [])) {
        const res = window.AdaptExpr ? window.AdaptExpr.safeEvaluate(line.expr, scope) : { ok: false, value: 0 };
        scope[line.id] = res.value;
        lineResults.push({ ...line, value: res.value });
      }
      let headlineValue = 0;
      if (payload.headline && payload.headline.expr) {
        const res = window.AdaptExpr ? window.AdaptExpr.safeEvaluate(payload.headline.expr, scope) : { ok: false, value: 0 };
        headlineValue = res.value;
      }
      let buyerText = '';
      if (payload.buyer_reply && payload.buyer_reply.template) {
        const privateIds = new Set((payload.lines || []).filter((l) => l.private).map((l) => l.id));
        const formatById = Object.fromEntries((payload.lines || []).map((l) => [l.id, l.format]));
        buyerText = payload.buyer_reply.template.replace(/(\$?)\{([a-zA-Z0-9_.]+)\}/g, (match, dollar, ref) => {
          if (privateIds.has(ref)) return '';
          if (ref.startsWith('host.')) {
            const k = ref.slice(5);
            if (PRIVATE_HOST_KEYS.has(k)) return '';
            const v = hostVars && hostVars[k];
            return v === undefined ? '' : `${dollar}${v}`;
          }
          if (Object.prototype.hasOwnProperty.call(scope, ref)) {
            const formatted = fmtVal(scope[ref], formatById[ref] || 'currency');
            return dollar && formatted.startsWith('$') ? formatted : `${dollar}${formatted}`;
          }
          return '';
        });
      }
      return { lineResults, headlineValue, buyerText };
    }

    function evaluateAndPaintGear1(snap) {
      if (!activeGear1) return;
      const { payload, controlValues } = activeGear1;
      const { lineResults, headlineValue, buyerText } = computeGear1(payload, controlValues, snap.vars);

      const heroNum = stageEl.querySelector('#hm-g1-hero-num');
      if (heroNum && payload.headline) {
        heroNum.textContent = fmtVal(headlineValue, payload.headline.format);
      }
      for (const lr of lineResults) {
        const valEl = stageEl.querySelector(`[data-line-val="${CSS.escape(lr.id)}"]`);
        if (valEl) valEl.textContent = fmtVal(lr.value, lr.format);
      }
      const replyEl = stageEl.querySelector('#hm-g1-reply-text');
      if (replyEl && buyerText) replyEl.textContent = buyerText;
    }

    function clearStage(recordRevert) {
      if (recordRevert) queueFuel('reverted_to_plain', activeGear1 ? 'extend_workbench' : activeGear2Html ? 'build_custom_interface' : 'other');
      activeGear1 = null;
      activeGear2Html = '';
      activeIframe = null;
      stageEl.innerHTML = '';
      stageEl.hidden = true;
    }

    function renderGear1(res, snap) {
      const p = res.payload;
      if (p.host_patches && Object.keys(p.host_patches).length && window.PricingAdaptHost?.applyPatch) {
        window.PricingAdaptHost.applyPatch(p.host_patches, []);
      }
      const freshSnap = getHostSnapshot();
      const controlValues = {};
      for (const c of (p.controls || [])) controlValues[c.id] = Number(c.value) || 0;
      activeGear1 = { payload: p, controlValues };
      activeGear2Html = '';
      activeIframe = null;

      const controlsHtml = (p.controls || []).map((c) => {
        const basis = c.basis ? `<span class="hm-adapt-basis">${esc(c.basis)}</span>` : '';
        if (c.type === 'toggle') {
          return `<div class="hm-adapt-ctrl">
            <label class="hm-adapt-ctrl-toggle">
              <input type="checkbox" data-g1-ctrl="${esc(c.id)}" ${c.value ? 'checked' : ''}>
              <span>${esc(c.label)}</span>
            </label>${basis}
          </div>`;
        }
        if (c.type === 'select' && Array.isArray(c.options) && c.options.length) {
          const opts = c.options.map((o) => `<option value="${esc(o.value)}" ${Number(o.value) === Number(c.value) ? 'selected' : ''}>${esc(o.label)}</option>`).join('');
          return `<label class="hm-adapt-ctrl">
            <span class="hm-adapt-ctrl-label">${esc(c.label)}</span>
            <span class="hm-adapt-ctrl-row"><select data-g1-ctrl="${esc(c.id)}">${opts}</select></span>${basis}
          </label>`;
        }
        if (c.type === 'range') {
          const min = c.min ?? 0;
          const max = c.max ?? Math.max(100, (c.value || 10) * 2);
          const step = c.step ?? 1;
          return `<label class="hm-adapt-ctrl">
            <span class="hm-adapt-ctrl-label"><span>${esc(c.label)}</span><span data-range-readout="${esc(c.id)}">${esc(c.prefix)}${esc(c.value)}${esc(c.unit)}</span></span>
            <span class="hm-adapt-ctrl-row"><input type="range" data-g1-ctrl="${esc(c.id)}" min="${esc(min)}" max="${esc(max)}" step="${esc(step)}" value="${esc(c.value)}"></span>${basis}
          </label>`;
        }
        return `<label class="hm-adapt-ctrl">
          <span class="hm-adapt-ctrl-label">${esc(c.label)}</span>
          <span class="hm-adapt-ctrl-row">
            ${c.prefix ? `<span class="hm-adapt-ctrl-affix">${esc(c.prefix)}</span>` : ''}
            <input type="number" inputmode="decimal" data-g1-ctrl="${esc(c.id)}" value="${esc(c.value)}"
              ${c.min !== undefined ? `min="${esc(c.min)}"` : ''}
              ${c.max !== undefined ? `max="${esc(c.max)}"` : ''}
              step="${esc(c.step ?? 'any')}">
            ${c.unit ? `<span class="hm-adapt-ctrl-affix">${esc(c.unit)}</span>` : ''}
          </span>${basis}
        </label>`;
      }).join('');

      const linesHtml = (p.lines || []).map((l) => `
        <div class="hm-adapt-line is-${esc(l.emphasis || 'default')}">
          <span class="hm-adapt-line-label">${esc(l.label)}${l.detail ? `<span class="hm-adapt-line-detail">${esc(l.detail)}</span>` : ''}</span>
          <span class="hm-adapt-line-val" data-line-val="${esc(l.id)}">—</span>
        </div>
      `).join('');

      const replyHtml = p.buyer_reply && p.buyer_reply.template ? `
        <div class="hm-adapt-reply">
          <div class="hm-adapt-reply-head">
            <span class="hm-adapt-reply-title">${esc(p.buyer_reply.title || 'Message for your buyer')}</span>
            <button type="button" class="hm-adapt-btn" id="hm-g1-copy">Copy reply</button>
          </div>
          <p class="hm-adapt-reply-text" id="hm-g1-reply-text"></p>
        </div>
      ` : '';

      stageEl.innerHTML = `
        <div class="hm-adapt-card">
          <div class="hm-adapt-card-head">
            <h2 class="hm-adapt-card-title">${esc(p.title)}</h2>
            <button type="button" class="hm-adapt-reset" id="hm-adapt-clear">Return to plain view</button>
          </div>
          ${res.summary ? `<p class="hm-adapt-summary">${esc(res.summary)}</p>` : ''}
          ${p.headline ? `
            <div class="hm-adapt-hero">
              <div>
                <span class="hm-adapt-hero-label">${esc(p.headline.label)}</span>
                ${p.headline.sublabel ? `<span class="hm-adapt-hero-sub">${esc(p.headline.sublabel)}</span>` : ''}
              </div>
              <span class="hm-adapt-hero-num" id="hm-g1-hero-num">—</span>
            </div>
          ` : ''}
          ${controlsHtml ? `<div class="hm-adapt-controls">${controlsHtml}</div>` : ''}
          ${linesHtml ? `<div class="hm-adapt-lines">${linesHtml}</div>` : ''}
          ${replyHtml}
          <div class="hm-adapt-card-foot">
            <span>Updates live when you change numbers above.</span>
            ${p.can_escalate ? '<button type="button" class="hm-adapt-escalate" id="hm-adapt-escalate">Try a different layout →</button>' : ''}
          </div>
        </div>
      `;
      stageEl.hidden = false;
      evaluateAndPaintGear1(freshSnap);

      stageEl.querySelector('#hm-adapt-clear')?.addEventListener('click', () => clearStage(true));
      stageEl.querySelector('#hm-adapt-escalate')?.addEventListener('click', () => {
        queueFuel('escalate_custom_clicked', lastPrompt.slice(0, 80));
        submitPrompt(lastPrompt, 'custom_interface');
      });
      stageEl.querySelector('#hm-g1-copy')?.addEventListener('click', (e) => {
        const txt = stageEl.querySelector('#hm-g1-reply-text')?.textContent || '';
        if (navigator.clipboard && txt) navigator.clipboard.writeText(txt).catch(() => {});
        e.target.textContent = 'Copied';
        setTimeout(() => { e.target.textContent = 'Copy reply'; }, 1600);
        queueFuel('adapt_copy_reply', 'gear1');
      });

      stageEl.querySelectorAll('[data-g1-ctrl]').forEach((input) => {
        const id = input.dataset.g1Ctrl;
        const cDef = (p.controls || []).find((c) => c.id === id);
        const onChange = () => {
          const val = input.type === 'checkbox' ? (input.checked ? 1 : 0) : Number(input.value);
          controlValues[id] = Number.isFinite(val) ? val : 0;
          if (input.type === 'range' && cDef) {
            const ro = stageEl.querySelector(`[data-range-readout="${CSS.escape(id)}"]`);
            if (ro) ro.textContent = `${cDef.prefix || ''}${controlValues[id]}${cDef.unit || ''}`;
          }
          evaluateAndPaintGear1(getHostSnapshot());
          queueFuel('adapt_control', id);
        };
        input.addEventListener('input', onChange);
        input.addEventListener('change', onChange);
      });
    }

    function renderPatch(res) {
      const p = res.payload || {};
      let applied = false;
      if (window.PricingAdaptHost?.applyPatch) {
        applied = Boolean(window.PricingAdaptHost.applyPatch(p.patches || {}, p.open_drawers || []));
      }
      activeGear1 = null;
      activeGear2Html = '';
      activeIframe = null;
      stageEl.innerHTML = `
        <div class="hm-adapt-card">
          <div class="hm-adapt-card-head">
            <h2 class="hm-adapt-card-title">${applied ? 'Updated above' : 'Suggested adjustment'}</h2>
            <button type="button" class="hm-adapt-reset" id="hm-adapt-clear">Dismiss</button>
          </div>
          <p class="hm-adapt-summary">${esc(res.summary)}</p>
          <div class="hm-adapt-card-foot">
            <span>You can keep editing the calculator above or type another twist below.</span>
            ${p.can_escalate ? '<button type="button" class="hm-adapt-escalate" id="hm-adapt-escalate">Try a different layout →</button>' : ''}
          </div>
        </div>
      `;
      stageEl.hidden = false;
      stageEl.querySelector('#hm-adapt-clear')?.addEventListener('click', () => clearStage(true));
      stageEl.querySelector('#hm-adapt-escalate')?.addEventListener('click', () => {
        queueFuel('escalate_custom_clicked', lastPrompt.slice(0, 80));
        submitPrompt(lastPrompt, 'custom_interface');
      });
    }

    function renderSibling(res) {
      const p = res.payload || {};
      const slug = p.target_slug || '';
      const isHtml = location.pathname.endsWith('.html');
      const sameOrigin = p.target_url ? (new URL(p.target_url, location.href).origin === location.origin) : true;
      const href = p.target_url && (!sameOrigin || !isHtml)
        ? p.target_url
        : (isHtml ? `${slug}.html` : `/${slug}`);
      activeGear1 = null;
      activeGear2Html = '';
      activeIframe = null;

      stageEl.innerHTML = `
        <div class="hm-adapt-card">
          <div class="hm-adapt-card-head">
            <h2 class="hm-adapt-card-title">${esc(p.target_title || slug)}</h2>
            <button type="button" class="hm-adapt-reset" id="hm-adapt-clear">Dismiss</button>
          </div>
          <p class="hm-adapt-summary">${esc(p.reason || res.summary)}</p>
          <div class="hm-adapt-card-foot">
            <a class="hm-adapt-btn primary" id="hm-adapt-sibling-go" href="${esc(href)}">Open ${esc(p.target_title || slug)} →</a>
            ${p.can_escalate ? '<button type="button" class="hm-adapt-escalate" id="hm-adapt-escalate">Build a custom view here instead →</button>' : ''}
          </div>
        </div>
      `;
      stageEl.hidden = false;
      stageEl.querySelector('#hm-adapt-clear')?.addEventListener('click', () => clearStage(true));
      stageEl.querySelector('#hm-adapt-sibling-go')?.addEventListener('click', (e) => {
        queueFuel('sibling_handoff_clicked', slug);
        flushFuel(true);
        if (p.carry_lab_handoff && window.PricingAdaptHost?.handoffSibling) {
          const handled = window.PricingAdaptHost.handoffSibling(slug);
          if (handled) e.preventDefault();
        }
      });
      stageEl.querySelector('#hm-adapt-escalate')?.addEventListener('click', () => {
        queueFuel('escalate_custom_clicked', lastPrompt.slice(0, 80));
        submitPrompt(lastPrompt, 'custom_interface');
      });
    }

    function renderCustomInterface(res) {
      const p = res.payload || {};
      activeGear1 = null;
      activeGear2Html = String(p.html || '');
      lastIframeHeight = 0;
      stageEl.innerHTML = `
        <div class="hm-adapt-card">
          <div class="hm-adapt-iframe-head">
            <div>
              <h2 class="hm-adapt-card-title">${esc(p.title || 'Custom view')}</h2>
              ${p.quick_answer ? `<p class="hm-adapt-summary" style="margin-top:4px">${esc(p.quick_answer)}</p>` : ''}
            </div>
            <div style="display:flex;gap:8px;align-items:center">
              <button type="button" class="hm-adapt-btn" id="hm-g2-save">Save HTML</button>
              <button type="button" class="hm-adapt-reset" id="hm-adapt-clear">Return to standard view</button>
            </div>
          </div>
          <iframe class="hm-adapt-iframe" id="hm-g2-iframe"
            sandbox="allow-scripts"
            referrerpolicy="no-referrer"
            title="${esc(p.title || 'Custom calculator view')}"></iframe>
        </div>
      `;
      stageEl.hidden = false;
      const frame = stageEl.querySelector('#hm-g2-iframe');
      frame.srcdoc = activeGear2Html;
      activeIframe = frame;

      stageEl.querySelector('#hm-adapt-clear')?.addEventListener('click', () => clearStage(true));
      stageEl.querySelector('#hm-g2-save')?.addEventListener('click', () => {
        const blob = new Blob([activeGear2Html], { type: 'text/html;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${cfg.slug}-custom.html`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        queueFuel('adapt_save_html', cfg.slug);
      });
    }

    function renderHonestNote(res) {
      const p = res.payload || {};
      activeGear1 = null;
      activeGear2Html = '';
      activeIframe = null;
      const pin = p.pin_local;

      stageEl.innerHTML = `
        <div class="hm-adapt-card">
          <div class="hm-adapt-card-head">
            <h2 class="hm-adapt-card-title">${esc(p.title || 'Quick note')}</h2>
            <button type="button" class="hm-adapt-reset" id="hm-adapt-clear">Dismiss</button>
          </div>
          <p class="hm-adapt-summary">${esc(p.note || res.summary)}</p>
          ${pin ? `
            <div class="hm-adapt-controls" style="margin-top:12px">
              <label class="hm-adapt-ctrl">
                <span class="hm-adapt-ctrl-label">${esc(pin.label)}</span>
                <span class="hm-adapt-ctrl-row">
                  <span class="hm-adapt-ctrl-affix">$</span>
                  <input type="number" id="hm-pin-input" inputmode="decimal" step="any" value="${esc(pin.default_value)}">
                  ${pin.unit ? `<span class="hm-adapt-ctrl-affix">${esc(pin.unit)}</span>` : ''}
                </span>
              </label>
              <div class="hm-adapt-ctrl" style="justify-content:center">
                <span class="hm-adapt-ctrl-label">${esc(pin.pay_label)}</span>
                <span id="hm-pin-out" style="font-size:22px;font-weight:850">—</span>
              </div>
            </div>
          ` : ''}
          ${p.can_escalate ? `<div class="hm-adapt-card-foot"><span>Want a dedicated layout for this?</span><button type="button" class="hm-adapt-escalate" id="hm-adapt-escalate">Try a different layout →</button></div>` : ''}
        </div>
      `;
      stageEl.hidden = false;
      stageEl.querySelector('#hm-adapt-clear')?.addEventListener('click', () => clearStage(true));
      stageEl.querySelector('#hm-adapt-escalate')?.addEventListener('click', () => {
        queueFuel('escalate_custom_clicked', lastPrompt.slice(0, 80));
        submitPrompt(lastPrompt, 'custom_interface');
      });

      if (pin) {
        const pinIn = stageEl.querySelector('#hm-pin-input');
        const pinOut = stageEl.querySelector('#hm-pin-out');
        const updatePin = () => {
          const snap = getHostSnapshot();
          const scope = { host: snap.vars || {}, local_price: Number(pinIn.value) || 0 };
          const ev = window.AdaptExpr ? window.AdaptExpr.safeEvaluate(pin.pay_expr, scope) : { value: 0 };
          pinOut.textContent = fmtVal(ev.value, 'currency');
        };
        updatePin();
        pinIn.addEventListener('input', () => {
          updatePin();
          queueFuel('adapt_pin_local', pinIn.value);
        });
      }
    }

    // Listen to sandboxed Gear-2 iframe messages safely (opaque origin 'null')
    let lastIframeHeight = 0;
    window.addEventListener('message', (e) => {
      if (!activeIframe || e.source !== activeIframe.contentWindow) return;
      const msg = e.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'adapt:height' && Number.isFinite(Number(msg.height))) {
        const clamped = Math.max(280, Math.min(1800, Math.ceil(Number(msg.height)) + 4));
        if (Math.abs(clamped - lastIframeHeight) >= 6) {
          lastIframeHeight = clamped;
          activeIframe.style.height = `${clamped}px`;
        }
      } else if (msg.type === 'adapt:event') {
        queueFuel(`iframe_${String(msg.action || 'ev')}`, String(msg.name || ''));
      } else if (msg.type === 'adapt:error') {
        queueFuel('iframe_runtime_error', String(msg.message || 'error'));
      }
    });

    async function submitPrompt(rawText, mode = 'auto') {
      const prompt = String(rawText || '').trim();
      if (prompt.length < 2) return;
      lastPrompt = prompt;
      const snap = getHostSnapshot();

      submitEl.disabled = true;
      inputEl.disabled = true;
      statusEl.hidden = false;
      statusEl.className = 'hm-adapt-status';
      statusEl.textContent = mode === 'custom_interface'
        ? 'Building a custom layout for your numbers…'
        : 'Adapting from your current numbers…';

      try {
        const res = await fetch(`${endpointBase()}/v1/adapt`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            session_id: sessionId,
            turn_index: turnIndex,
            page: {
              slug: cfg.slug,
              path: location.pathname,
              title: cfg.title,
              referrer_host: referrerHost(),
              viewport: viewportInfo()
            },
            prompt,
            mode,
            dwell_ms: Math.max(0, Date.now() - PAGE_LOAD_TS),
            pre_trail: preTrail,
            state: {
              summary: snap.summary || '',
              vars: snap.vars || {},
              raw: snap.raw || {}
            },
            patchable_fields: snap.patchable_fields || [],
            history: history.slice(-4)
          })
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.message || 'Could not reach the adjustment service.');
        }

        hasSubmitted = true;
        activeTurnId = data.turn_id || '';
        turnIndex += 1;
        history.push({ prompt, tool: data.tool, summary: data.summary || '' });
        statusEl.hidden = true;

        if (data.tool === 'patch_calculator') renderPatch(data);
        else if (data.tool === 'extend_workbench') renderGear1(data, snap);
        else if (data.tool === 'route_to_sibling') renderSibling(data);
        else if (data.tool === 'build_custom_interface') renderCustomInterface(data);
        else renderHonestNote(data);

        inputEl.value = '';
        inputEl.placeholder = 'Adjust something else or refine what changed above…';
        submitEl.textContent = 'Update →';
      } catch (err) {
        statusEl.hidden = false;
        statusEl.className = 'hm-adapt-status is-err';
        statusEl.textContent = (err && err.message) || 'Offline right now — the calculator above still works locally.';
      } finally {
        submitEl.disabled = false;
        inputEl.disabled = false;
      }
    }

    formEl.addEventListener('submit', (e) => {
      e.preventDefault();
      submitPrompt(inputEl.value, 'auto');
    });

    // External trigger (e.g. from index.html search when no static calculator matches)
    window.HowMuchAdapt = {
      submit: (text, mode) => {
        inputEl.value = text || '';
        return submitPrompt(text, mode || 'auto');
      },
      sync: syncFromHost
    };

    if (window.PricingAdaptHost && typeof window.PricingAdaptHost.subscribe === 'function') {
      window.PricingAdaptHost.subscribe(syncFromHost);
    }
    syncFromHost();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
