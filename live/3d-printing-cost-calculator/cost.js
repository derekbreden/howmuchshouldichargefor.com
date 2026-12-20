'use strict';

const PrintCostCore = (() => {
  const SWATCHES = [
    { id: 'PLA',  label: 'PLA',  price: 20, spoolG: 1000, density: 1.24, color: '#D9481E' },
    { id: 'PETG', label: 'PETG', price: 24, spoolG: 1000, density: 1.27, color: '#0E5A52' },
    { id: 'ABS',  label: 'ABS',  price: 26, spoolG: 1000, density: 1.04, color: '#234E82' },
    { id: 'TPU',  label: 'TPU',  price: 32, spoolG: 1000, density: 1.21, color: '#6E4B9E' }
  ];

  const IDEA_PRESETS = {
    'keychain':    { name: 'Keychain',      grams: 15,  mins: 40 },
    'phone-stand': { name: 'Phone stand',   grams: 45,  mins: 120 },
    'planter':     { name: 'Planter / mug', grams: 125, mins: 300 },
    'desk-bin':    { name: 'Desk bin',      grams: 280, mins: 660 },
    'helmet':      { name: 'Full helmet',   grams: 750, mins: 1680 }
  };

  const PRINTER_PRESETS = [
    { label: 'Paid off', price: 0 },
    { label: 'Mini', price: 225 },
    { label: 'Desktop', price: 400 },
    { label: 'Enclosed', price: 900 }
  ];

  function rc(v) {
    return Math.round(v * 100) / 100;
  }

  function sliderRawToScale(raw) {
    const r = Math.max(-100, Math.min(100, Number(raw) || 0));
    return r <= 0 ? (1 + (r / 100) * 0.5) : (1 + (r / 100) * 1.0);
  }

  function scaleToSliderRaw(scale) {
    const s = Math.max(0.5, Math.min(2.0, Number(scale) || 1.0));
    return s <= 1 ? Math.round(((s - 1) / 0.5) * 100) : Math.round((s - 1) * 100);
  }

  /**
   * Pure cost breakdown for one print or a multi-plate batch.
   * Secondary layers (labor, printer payback, extras) stay $0 until opted in.
   */
  function calculatePrintCost(input) {
    const grams = Math.max(0, Number(input.grams) || 0);
    const mins = Math.max(0, Number(input.mins) || 0);
    const spoolPrice = Math.max(0, Number(input.spoolPrice) || 0);
    const spoolG = Math.max(1, Number(input.spoolG) || 1000);
    const watts = Math.max(0, Number(input.watts) || 0);
    const electric = Math.max(0, Number(input.electric) || 0);

    const qty = Math.max(1, Math.round(Number(input.qty) || 1));
    const pieces = Math.max(1, Math.round(Number(input.pieces) || 1));
    const extra = Math.max(0, Math.round(Number(input.extra) || 0));

    const plates = Math.ceil(qty / pieces);
    const runs = plates + extra;
    const surplus = plates * pieces - qty;
    const totalGrams = runs * grams;
    const totalMins = runs * mins;

    const pricePerGram = spoolPrice / spoolG;
    const plastic = rc(totalGrams * pricePerGram);
    const power = rc((totalMins / 60) * (watts / 1000) * electric);

    const includeLabor = Boolean(input.includeLabor);
    const designMins = Math.max(0, Number(input.designMins) || 0);
    const setupMins = Math.max(0, Number(input.setupMins) || 0);
    const finishMins = Math.max(0, Number(input.finishMins) || 0);
    const wage = Math.max(0, Number(input.wage) || 0);
    const handsMins = designMins + setupMins * runs + finishMins * qty;
    const labor = includeLabor ? rc((handsMins / 60) * wage) : 0;

    const printerPrice = Math.max(0, Number(input.printerPrice) || 0);
    const weeklyHours = Math.max(1, Number(input.weeklyHours) || 20);
    const months = Math.max(1, Number(input.months) || 24);
    const printerRatePerHr = printerPrice > 0 ? (printerPrice * 12) / (weeklyHours * 52 * months) : 0;
    const printer = printerPrice > 0 ? rc((totalMins / 60) * printerRatePerHr) : 0;

    const extras = rc(Math.max(0, Number(input.extras) || 0));
    const total = rc(plastic + power + labor + printer + extras);
    const perPiece = rc(total / qty);

    return {
      qty,
      pieces,
      extra,
      plates,
      runs,
      surplus,
      totalGrams,
      totalMins,
      handsMins,
      printerRatePerHr,
      plastic,
      power,
      labor,
      printer,
      extras,
      total,
      perPiece
    };
  }

  /**
   * Resolves active material cleanly when switching doors so a specialty
   * sliced file (e.g., PET-CF $48 / 0.5 kg) never silently leaks onto
   * Slicer numbers or Rough size doors, and re-applies cleanly on return.
   */
  function resolveDoorMaterial(current, nextMode, fallbackMaterial) {
    const fb = fallbackMaterial || {
      material: 'PLA',
      swatchId: 'PLA',
      spoolPrice: 20,
      spoolG: 1000,
      color: '#D9481E',
      density: 1.24,
      isSpecialtyPrice: false
    };
    if (nextMode !== 'file' && current.isSpecialtyPrice) {
      return {
        material: fb.material,
        swatchId: fb.swatchId,
        spoolPrice: fb.spoolPrice,
        spoolG: fb.spoolG,
        color: fb.color,
        density: fb.density,
        isSpecialtyPrice: false
      };
    }
    if (nextMode === 'file' && current.fileMaterialSnapshot && current.fileInfo && current.fileInfo.kind === 'sliced') {
      return { ...current.fileMaterialSnapshot };
    }
    return null;
  }

  return {
    SWATCHES,
    IDEA_PRESETS,
    PRINTER_PRESETS,
    rc,
    sliderRawToScale,
    scaleToSliderRaw,
    calculatePrintCost,
    resolveDoorMaterial
  };
})();

if (typeof module === 'object') {
  module.exports = PrintCostCore;
}

if (typeof document !== 'undefined') {
  (() => {
    // Real mini .gcode.3mf (elbow-cradle-three-dot + funnel-frame-receiver, 39.32 g PET-CF, 1 h 22 m, real plate_1.png)
    const SAMPLE_3MF_B64 = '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';

    const {
      SWATCHES,
      IDEA_PRESETS,
      PRINTER_PRESETS,
      sliderRawToScale,
      scaleToSliderRaw,
      calculatePrintCost
    } = PrintCostCore;

    const SLUGS = {
      cost: '3d-printing-cost-calculator',
      time: '3d-print-time-calculator',
      price: '3d-prints'
    };
    const TITLES = { cost: 'Print cost', time: 'Schedule', price: 'Selling price' };
    const STORAGE_KEY = 'printcost.prefs.v1';

    const state = {
      mode: null, // null (State 1 start) | 'file' | 'slicer' | 'idea'
      // Shared filament & power settings
      material: 'PLA',
      swatchId: 'PLA',
      spoolPrice: 20,
      spoolG: 1000,
      color: '#D9481E',
      density: 1.24,
      isSpecialtyPrice: false,
      fileMaterialSnapshot: null,
      baseMaterial: {
        material: 'PLA',
        swatchId: 'PLA',
        spoolPrice: 20,
        spoolG: 1000,
        color: '#D9481E',
        density: 1.24,
        isSpecialtyPrice: false
      },
      watts: 100,
      electric: 0.15,
      // Independent per-door inputs so switching modes preserves user work
      fileInfo: null,
      stlFill: 0.35,
      slicerGrams: null,
      slicerHours: 0,
      slicerMins: 0,
      slicerTimeTouched: false,
      ideaId: null,
      ideaScale: 1.0,
      // Progressive disclosure drawers (all off/single-print by default)
      qty: 1,
      pieces: 1,
      extra: 0,
      includeLabor: false,
      designMins: 0,
      setupMins: 10,
      finishMins: 5,
      wage: 18,
      printerPrice: 0,
      weeklyHours: 20,
      months: 24,
      extras: 0,
      // Optional incoming PrintLab handoff context
      journeyStack: [],
      journeyBase: null
    };

    const $ = id => document.getElementById(id);
    const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

    function money(n) {
      const v = Math.abs(n) < 0.00001 ? 0 : n;
      return usd.format(v);
    }

    function fmtGrams(g) {
      if (g >= 100 || Math.abs(g - Math.round(g)) < 0.05) return Math.round(g).toLocaleString('en-US');
      return Number(g.toFixed(2)).toLocaleString('en-US');
    }

    function fmtDur(totalMins) {
      const m = Math.max(0, Math.round(totalMins));
      const h = Math.floor(m / 60);
      const rem = m % 60;
      if (h === 0) return rem + ' m';
      if (rem === 0) return h.toLocaleString('en-US') + ' h';
      return h.toLocaleString('en-US') + ' h ' + rem + ' m';
    }

    function spoolSizeLabel(g) {
      if (g === 1000) return '1 kg';
      if (g === 500) return '0.5 kg';
      if (g === 250) return '250 g';
      return g >= 1000 ? (g / 1000) + ' kg' : g + ' g';
    }

    function escapeHtml(str) {
      return String(str).replace(/[&<>"']/g, ch => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[ch]));
    }

    function siblingHref(slug) {
      const p = location.pathname;
      const prefix = p.endsWith('/') ? '../' : '';
      const suffix = p.endsWith('.html') ? '.html' : '';
      if (!slug) return prefix + (suffix ? 'index.html' : '/');
      return prefix + slug + suffix;
    }

    function buildSpoolSvg(grams, spoolG, color) {
      const pct = (grams / Math.max(1, spoolG)) * 100;
      const clamped = Math.min(100, Math.max(0, pct));
      const r = 36;
      const circ = 2 * Math.PI * r;
      const dash = (clamped / 100) * circ;
      const centerText = pct >= 100
        ? (grams / spoolG).toFixed(1) + '×'
        : Math.max(1, Math.round(pct)) + '%';

      return `<svg viewBox="0 0 112 112">
        <circle cx="56" cy="56" r="52" fill="#EFE8D8" stroke="#111315" stroke-width="2.4"/>
        <circle cx="56" cy="56" r="36" fill="none" stroke="#DCD4C2" stroke-width="18"/>
        <circle cx="56" cy="56" r="36" fill="none" stroke="${color}" stroke-width="18"
          stroke-dasharray="${dash.toFixed(1)} ${circ.toFixed(1)}"
          transform="rotate(-90 56 56)"/>
        <circle cx="56" cy="56" r="45" fill="none" stroke="#111315" stroke-width="1.4" opacity="0.25"/>
        <circle cx="56" cy="56" r="27" fill="none" stroke="#111315" stroke-width="1.4" opacity="0.25"/>
        <circle cx="56" cy="56" r="23" fill="#FBF9F4" stroke="#111315" stroke-width="2.2"/>
        <text x="56" y="61" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="16" font-weight="800" fill="#111315">${centerText}</text>
      </svg>`;
    }

    function savePrefs() {
      try {
        if (!state.isSpecialtyPrice) {
          state.baseMaterial = {
            material: state.material,
            swatchId: state.swatchId,
            spoolPrice: state.spoolPrice,
            spoolG: state.spoolG,
            color: state.color,
            density: state.density,
            isSpecialtyPrice: false
          };
        }
        const m = state.baseMaterial;
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          material: m.material,
          swatchId: m.swatchId,
          spoolPrice: m.spoolPrice,
          spoolG: m.spoolG,
          watts: state.watts,
          electric: state.electric
        }));
      } catch {}
    }

    function loadPrefs() {
      try {
        const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (!raw || typeof raw !== 'object') return;
        if (typeof raw.material === 'string' && raw.material.trim()) state.material = raw.material.trim();
        if (raw.swatchId === null) {
          state.swatchId = null;
        } else {
          const sw = SWATCHES.find(s => s.id === raw.swatchId);
          if (sw) {
            state.swatchId = sw.id;
            state.color = sw.color;
            state.density = sw.density;
          }
        }
        if (Number.isFinite(raw.spoolPrice) && raw.spoolPrice >= 0) state.spoolPrice = raw.spoolPrice;
        if ([250, 500, 1000].includes(raw.spoolG)) state.spoolG = raw.spoolG;
        if (Number.isFinite(raw.watts) && raw.watts >= 0) state.watts = raw.watts;
        if (Number.isFinite(raw.electric) && raw.electric >= 0) state.electric = raw.electric;
        state.baseMaterial = {
          material: state.material,
          swatchId: state.swatchId,
          spoolPrice: state.spoolPrice,
          spoolG: state.spoolG,
          color: state.color,
          density: state.density,
          isSpecialtyPrice: false
        };
        $('spool-price-input').value = String(state.spoolPrice);
        $('spool-size-select').value = String(state.spoolG);
      } catch {}
    }

    function buildLabState(activePrint) {
      const base = (typeof PrintLab !== 'undefined' && PrintLab.defaults) ? PrintLab.defaults : {};
      const perKg = state.spoolG > 0 ? Number(((state.spoolPrice * 1000) / state.spoolG).toFixed(2)) : 20;
      const totalMins = activePrint ? Math.max(1, Math.round(activePrint.mins || 60)) : 320;
      const name = (state.mode === 'file' && state.fileInfo && state.fileInfo.parts && state.fileInfo.parts[0])
        || (state.mode === 'idea' && state.ideaId && IDEA_PRESETS[state.ideaId] && IDEA_PRESETS[state.ideaId].name)
        || (state.journeyBase && state.journeyBase.name)
        || '3D print';
      return {
        ...base,
        ...(state.journeyBase || {}),
        name: String(name).slice(0, 70),
        grams: activePrint ? Math.max(0.01, Number(activePrint.grams.toFixed(2))) : (base.grams || 127),
        hours: Math.floor(totalMins / 60),
        mins: totalMins % 60,
        material: String(state.material || 'PLA').slice(0, 40),
        perKg,
        watts: Math.round(state.watts),
        electric: Number(state.electric.toFixed(3)),
        qty: state.qty,
        pieces: state.pieces,
        extra: state.extra,
        labor: state.includeLabor,
        design: state.designMins,
        setup: state.setupMins,
        finish: state.finishMins,
        wage: state.wage,
        printer: state.printerPrice,
        weekly: state.weeklyHours,
        months: state.months,
        other: state.extras
      };
    }

    function navigateHandoff(targetPage, nextLabState, trail) {
      const path = siblingHref(SLUGS[targetPage]);
      const direct = location.protocol === 'file:';
      const storePrefix = location.pathname.endsWith('.html')
        ? 'printbench.' + new URL('.', location.href).pathname
        : 'printbench.';
      const model = { s: nextLabState, stack: trail };
      if (direct) {
        location.assign(path + '#print=' + encodeURIComponent(JSON.stringify(model)));
        return;
      }
      try {
        const id = 'visit.' + Array.from(crypto.getRandomValues(new Uint32Array(3))).join('-');
        sessionStorage.setItem(storePrefix + id, JSON.stringify(model));
        location.assign(path + '#print=' + encodeURIComponent(id));
      } catch {
        location.assign(path);
      }
    }

    function tryRestoreIncomingHandoff() {
      const storePrefix = location.pathname.endsWith('.html')
        ? 'printbench.' + new URL('.', location.href).pathname
        : 'printbench.';
      const hashParams = new URLSearchParams(location.hash.slice(1));
      const ticket = hashParams.get('print');
      let journey = null;
      if (ticket) {
        if (location.protocol === 'file:') {
          try { journey = JSON.parse(ticket); } catch {}
        } else {
          try { journey = JSON.parse(sessionStorage.getItem(storePrefix + ticket)); } catch {}
        }
      }
      if (journey && journey.s && typeof PrintLab !== 'undefined' && PrintLab.checked(journey.s)) {
        const s = PrintLab.checked(journey.s);
        state.journeyBase = s;
        state.journeyStack = Array.isArray(journey.stack) ? journey.stack : [];
        state.mode = 'slicer';
        state.slicerGrams = s.grams;
        state.slicerHours = s.hours;
        state.slicerMins = s.mins;
        state.material = s.material || 'PLA';
        const sw = SWATCHES.find(x => x.id === state.material.toUpperCase());
        state.swatchId = sw ? sw.id : null;
        if (sw) { state.color = sw.color; state.density = sw.density; }
        state.spoolPrice = s.perKg;
        state.spoolG = 1000;
        state.watts = s.watts;
        state.electric = s.electric;
        state.qty = s.qty;
        state.pieces = s.pieces;
        state.extra = s.extra;
        state.includeLabor = s.labor;
        state.designMins = s.design;
        state.setupMins = s.setup;
        state.finishMins = s.finish;
        state.wage = s.wage;
        state.printerPrice = s.printer;
        state.weeklyHours = s.weekly;
        state.months = s.months;
        state.extras = s.other;

        const parent = state.journeyStack[state.journeyStack.length - 1];
        if (parent && TITLES[parent.page]) {
          $('return-banner').hidden = false;
          $('return-banner-text').textContent = 'Trying a copy from ' + TITLES[parent.page];
          $('return-apply-btn').textContent = 'Apply to ' + TITLES[parent.page];
          $('return-apply-btn').onclick = () => {
            navigateHandoff(parent.page, buildLabState(getActivePrint()), state.journeyStack.slice(0, -1));
          };
          $('return-cancel-btn').onclick = () => {
            navigateHandoff(parent.page, parent.s, state.journeyStack.slice(0, -1));
          };
        }
        return;
      }

      // Also support direct query links like ?g=127&h=5&m=20&mat=PLA&price=20
      const qp = new URLSearchParams(location.search);
      const qg = parseFloat(qp.get('g'));
      if (Number.isFinite(qg) && qg > 0) {
        state.mode = 'slicer';
        state.slicerGrams = qg;
        const qh = parseInt(qp.get('h'), 10);
        const qm = parseInt(qp.get('m'), 10);
        state.slicerHours = Number.isFinite(qh) && qh >= 0 ? qh : 0;
        state.slicerMins = Number.isFinite(qm) && qm >= 0 ? Math.min(59, qm) : 0;
        const qPrice = parseFloat(qp.get('price'));
        if (Number.isFinite(qPrice) && qPrice >= 0) state.spoolPrice = qPrice;
        const qSpool = parseInt(qp.get('spool'), 10);
        if ([250, 500, 1000].includes(qSpool)) state.spoolG = qSpool;
        const qMat = (qp.get('mat') || '').trim().toUpperCase();
        if (qMat) {
          state.material = qMat;
          const sw = SWATCHES.find(x => x.id === qMat);
          state.swatchId = sw ? sw.id : null;
          if (sw) { state.color = sw.color; state.density = sw.density; }
        }
      }
    }

    function getActivePrint() {
      if (state.mode === 'file') {
        const f = state.fileInfo;
        if (!f) return null;
        if (f.kind === 'stl-estimate') {
          const estGrams = Math.max(1, Number((f.solidCm3 * state.stlFill * state.density).toFixed(1)));
          const estMins = Math.max(10, Math.round((estGrams / 22) * 60));
          return {
            grams: estGrams,
            mins: estMins,
            exact: false,
            eyebrow: `3D MESH ESTIMATE · ~${fmtGrams(estGrams)} g · ${fmtDur(estMins)}`
          };
        }
        const mins = Math.max(1, f.hours * 60 + f.mins);
        return {
          grams: f.weight,
          mins,
          exact: true,
          eyebrow: `SLICED FILE · ${fmtGrams(f.weight)} g · ${fmtDur(mins)}`
        };
      }

      if (state.mode === 'slicer') {
        if (!state.slicerGrams || state.slicerGrams <= 0) return null;
        const mins = Math.max(0, state.slicerHours * 60 + state.slicerMins);
        return {
          grams: state.slicerGrams,
          mins,
          exact: true,
          eyebrow: mins > 0
            ? `SLICER NUMBERS · ${fmtGrams(state.slicerGrams)} g · ${fmtDur(mins)}`
            : `SLICER NUMBERS · ${fmtGrams(state.slicerGrams)} g`
        };
      }

      if (state.mode === 'idea') {
        const preset = state.ideaId ? IDEA_PRESETS[state.ideaId] : null;
        if (!preset) return null;
        const grams = Math.max(1, Math.round(preset.grams * state.ideaScale));
        const mins = Math.max(5, Math.round(preset.mins * state.ideaScale));
        return {
          grams,
          mins,
          exact: false,
          eyebrow: `ROUGH SIZE · ${preset.name.toUpperCase()} (~${fmtGrams(grams)} g · ${fmtDur(mins)})`
        };
      }

      return null;
    }

    function selectSwatch(id) {
      const sw = SWATCHES.find(s => s.id === id);
      if (!sw) return;
      state.material = sw.id;
      state.swatchId = sw.id;
      state.spoolPrice = sw.price;
      state.spoolG = sw.spoolG;
      state.color = sw.color;
      state.density = sw.density;
      state.isSpecialtyPrice = false;
      if (state.mode === 'file') state.fileMaterialSnapshot = null;
      $('spool-price-input').value = String(sw.price);
      $('spool-size-select').value = String(sw.spoolG);
      savePrefs();
      render();
    }

    function applyMaterialSlice(mat) {
      if (!mat) return;
      state.material = mat.material;
      state.swatchId = mat.swatchId;
      state.spoolPrice = mat.spoolPrice;
      state.spoolG = mat.spoolG;
      state.color = mat.color;
      state.density = mat.density;
      state.isSpecialtyPrice = Boolean(mat.isSpecialtyPrice);
      $('spool-price-input').value = String(state.spoolPrice);
      $('spool-size-select').value = String(state.spoolG);
    }

    function setMode(nextMode) {
      const matUpdate = PrintCostCore.resolveDoorMaterial(state, nextMode, state.baseMaterial);
      if (matUpdate) applyMaterialSlice(matUpdate);
      state.mode = nextMode;
      render();
      if (nextMode === 'slicer' && !state.slicerGrams) {
        setTimeout(() => { $('grams-input').focus(); }, 30);
      }
    }

    async function handleFileObject(file) {
      if (!file) return;
      if (state.mode !== 'file') state.mode = 'file';
      $('file-error').hidden = true;
      try {
        const info = await window.PrintFileParser.parseFile(file);
        if (state.fileInfo && state.fileInfo.imgUrl) {
          URL.revokeObjectURL(state.fileInfo.imgUrl);
        }
        state.fileInfo = info;
        state.stlFill = 0.35;

        if (info.kind === 'stl-estimate' && state.isSpecialtyPrice) {
          selectSwatch('PLA');
          return;
        }
        if (info.kind === 'sliced' && info.material) {
          const upper = info.material.toUpperCase();
          const sw = SWATCHES.find(s => s.id === upper);
          if (sw) {
            state.material = sw.id;
            state.swatchId = sw.id;
            state.spoolPrice = sw.price;
            state.spoolG = sw.spoolG;
            state.color = info.color || sw.color;
            state.density = sw.density;
            state.isSpecialtyPrice = false;
          } else {
            const def = (window.PrintFileParser.MATERIAL_DEFAULTS && window.PrintFileParser.MATERIAL_DEFAULTS[upper])
              || { price: 45, spoolG: 1000, density: 1.24, color: '#2B3036' };
            state.material = upper;
            state.swatchId = null;
            state.spoolPrice = info.suggestedPrice || def.price;
            state.spoolG = info.suggestedSpoolG || def.spoolG;
            state.color = info.color || def.color;
            state.density = def.density || 1.24;
            state.isSpecialtyPrice = true;
            state.fileMaterialSnapshot = {
              material: state.material,
              swatchId: null,
              spoolPrice: state.spoolPrice,
              spoolG: state.spoolG,
              color: state.color,
              density: state.density,
              isSpecialtyPrice: true
            };
          }
          if (!state.isSpecialtyPrice) state.fileMaterialSnapshot = null;
          $('spool-price-input').value = String(state.spoolPrice);
          $('spool-size-select').value = String(state.spoolG);
        }
        render();
      } catch (err) {
        $('file-error').textContent = err && err.message ? err.message : 'Could not read this file.';
        $('file-error').hidden = false;
        render();
      }
    }

    async function loadEmbeddedSample3mf() {
      const binStr = atob(SAMPLE_3MF_B64);
      const bytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
      const file = new File([bytes], 'elbow-cradle-three-dot-mark2.gcode.3mf', { type: 'application/octet-stream' });
      await handleFileObject(file);
    }

    function clearFile() {
      if (state.fileInfo && state.fileInfo.imgUrl) {
        URL.revokeObjectURL(state.fileInfo.imgUrl);
      }
      state.fileInfo = null;
      state.fileMaterialSnapshot = null;
      $('file-input').value = '';
      $('file-error').hidden = true;
      if (state.isSpecialtyPrice) {
        applyMaterialSlice(state.baseMaterial);
        render();
      } else {
        render();
      }
    }

    function renderSwatches() {
      $('swatch-grid').innerHTML = SWATCHES.map(sw => {
        const active = state.swatchId === sw.id;
        return `<button type="button" class="swatch-btn" data-swatch="${sw.id}" aria-pressed="${active ? 'true' : 'false'}">
          <span class="swatch-dot" style="background:${sw.color}"></span>
          <span>${sw.label} $${sw.price}</span>
        </button>`;
      }).join('');
    }

    function renderPrinterPills() {
      $('printer-pills').innerHTML = PRINTER_PRESETS.map(p => {
        const active = state.printerPrice === p.price;
        return `<button type="button" class="printer-pill" data-printer="${p.price}" aria-pressed="${active ? 'true' : 'false'}">
          <span>${p.label}</span>
          <span>$${p.price}</span>
        </button>`;
      }).join('');
    }

    function renderFilePanel(activePrint) {
      const f = state.fileInfo;
      $('file-empty-zone').hidden = Boolean(f);
      $('parsed-card').hidden = !f;
      $('replace-drop-bar').hidden = !f;
      if (!f) return;

      const badge = $('parsed-badge');
      if (f.kind === 'stl-estimate') {
        badge.className = 'status-badge estimate';
        badge.textContent = '3D MESH ESTIMATE';
      } else if (f.plateCount && f.plateCount > 1) {
        badge.className = 'status-badge exact';
        badge.textContent = `${f.plateCount} SLICED PLATES`;
      } else {
        badge.className = 'status-badge exact';
        badge.textContent = f.filename.toLowerCase().endsWith('.gcode') ? 'EXACT .GCODE' : 'SLICED PLATE 1';
      }

      const matDotColor = f.kind === 'stl-estimate' ? state.color : (f.color || state.color);
      const matLabel = f.kind === 'stl-estimate' ? state.material : (f.material || state.material);
      $('parsed-mat-pill').innerHTML = `<span class="mat-dot" style="background:${escapeHtml(matDotColor)}"></span>${escapeHtml(matLabel)}`;

      if (f.imgUrl) {
        $('plate-thumb-box').hidden = false;
        $('plate-thumb-img').src = f.imgUrl;
      } else {
        $('plate-thumb-box').hidden = true;
      }

      $('parsed-filename').textContent = f.filename;
      if (f.kind === 'stl-estimate') {
        $('parsed-parts').textContent = `${f.dims ? f.dims + ' · ' : ''}${f.solidCm3} cm³ solid mesh`;
      } else {
        const uniq = f.parts || [];
        $('parsed-parts').textContent = `${uniq.length} ${uniq.length === 1 ? 'object' : 'objects'}: ${uniq.join(', ')}`;
      }

      const displayGrams = activePrint ? activePrint.grams : f.weight;
      const displayMins = activePrint ? activePrint.mins : (f.hours * 60 + f.mins);
      const prefix = f.kind === 'stl-estimate' ? '~' : '';
      $('parsed-metrics').innerHTML = `
        <span class="metric-chip">${prefix}${fmtGrams(displayGrams)} g</span>
        <span class="metric-chip">${prefix}${fmtDur(displayMins)}</span>
      `;
      if (f.kind === 'stl-estimate') {
        const infillLabels = { 0.28: '10% infill', 0.35: '15% infill', 0.55: '40% infill', 1: '100% solid' };
        const fillTxt = infillLabels[state.stlFill] || '15% infill';
        $('parsed-note').textContent = `Estimated from 3D mesh (${fillTxt}) — drop a sliced .gcode.3mf for exact weight.`;
      } else {
        $('parsed-note').textContent = f.note || '';
      }

      const isStl = f.kind === 'stl-estimate';
      $('stl-infill-bar').hidden = !isStl;
      if (isStl) {
        $('infill-pills').querySelectorAll('.infill-pill').forEach(btn => {
          btn.setAttribute('aria-pressed', Number(btn.dataset.fill) === state.stlFill ? 'true' : 'false');
        });
      }
    }

    function renderIdeaPanel() {
      $('size-grid').querySelectorAll('.size-card').forEach(btn => {
        const selected = btn.dataset.size === state.ideaId;
        btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
        const svgWrap = btn.querySelector('.size-svg');
        if (svgWrap) {
          if (selected) {
            const visualScale = 0.88 + ((state.ideaScale - 0.5) / 1.5) * 0.24;
            svgWrap.style.transform = `scale(${visualScale.toFixed(3)})`;
          } else {
            svgWrap.style.transform = '';
          }
        }
      });

      const box = $('scale-box');
      const slider = $('scale-slider');
      if (state.ideaId) {
        const p = IDEA_PRESETS[state.ideaId];
        const grams = Math.max(1, Math.round(p.grams * state.ideaScale));
        const mins = Math.max(5, Math.round(p.mins * state.ideaScale));
        box.classList.remove('is-waiting');
        box.classList.add('is-live');
        slider.disabled = false;
        slider.value = String(scaleToSliderRaw(state.ideaScale));
        const scaleTag = Math.abs(state.ideaScale - 1) < 0.01
          ? 'Standard (1×)'
          : state.ideaScale < 1
            ? `${state.ideaScale.toFixed(2).replace(/\.?0+$/, '')}× smaller`
            : `${state.ideaScale.toFixed(2).replace(/\.?0+$/, '')}× larger`;
        $('scale-readout').textContent = `${scaleTag} · ~${fmtGrams(grams)} g · ${fmtDur(mins)}`;
      } else {
        box.classList.add('is-waiting');
        box.classList.remove('is-live');
        slider.disabled = true;
        slider.value = '0';
        $('scale-readout').textContent = 'Pick an object above';
      }
    }

    function renderSlicerPanel() {
      const hasVal = Boolean(state.slicerGrams && state.slicerGrams > 0);
      $('slicer-helper-copy').textContent = hasVal
        ? 'Numbers entered — edit above anytime.'
        : 'Just testing? Load a typical mid-size print:';
      $('fill-slicer-example').hidden = hasVal;
      $('clear-slicer-btn').hidden = !hasVal;
    }

    function syncControlValues() {
      if (document.activeElement !== $('grams-input') && state.slicerGrams !== null) {
        $('grams-input').value = String(state.slicerGrams);
      }
      if (document.activeElement !== $('hours-input') && (state.slicerHours > 0 || state.slicerGrams !== null)) {
        $('hours-input').value = state.slicerHours > 0 ? String(state.slicerHours) : '';
      }
      if (document.activeElement !== $('mins-input') && (state.slicerMins > 0 || state.slicerGrams !== null)) {
        $('mins-input').value = state.slicerMins > 0 ? String(state.slicerMins) : '';
      }
      if (document.activeElement !== $('spool-price-input')) $('spool-price-input').value = String(state.spoolPrice);
      if (document.activeElement !== $('spool-size-select')) $('spool-size-select').value = String(state.spoolG);
      if (document.activeElement !== $('watts-input')) $('watts-input').value = String(state.watts);
      if (document.activeElement !== $('electric-input')) $('electric-input').value = String(state.electric);
      if (document.activeElement !== $('batch-qty')) $('batch-qty').value = String(state.qty);
      if (document.activeElement !== $('batch-pieces')) $('batch-pieces').value = String(state.pieces);
      if (document.activeElement !== $('batch-extra')) $('batch-extra').value = String(state.extra);
      $('labor-toggle').checked = state.includeLabor;
      $('labor-fields').hidden = !state.includeLabor;
      if (document.activeElement !== $('labor-design')) $('labor-design').value = String(state.designMins);
      if (document.activeElement !== $('labor-setup')) $('labor-setup').value = String(state.setupMins);
      if (document.activeElement !== $('labor-finish')) $('labor-finish').value = String(state.finishMins);
      if (document.activeElement !== $('labor-wage')) $('labor-wage').value = String(state.wage);
      if (document.activeElement !== $('printer-price')) $('printer-price').value = String(state.printerPrice);
      if (document.activeElement !== $('printer-weekly')) $('printer-weekly').value = String(state.weeklyHours);
      if (document.activeElement !== $('printer-months')) $('printer-months').value = String(state.months);
      if (document.activeElement !== $('extras-input')) $('extras-input').value = String(state.extras);
    }

    function renderReceipt(activePrint) {
      if (!activePrint) {
        $('receipt-waiting').hidden = false;
        $('receipt-live').hidden = true;
        const prompts = {
          file: ['Drop a 3D file to read its cost', 'Reads .gcode.3mf and .gcode exactly, or estimates weight from an .stl.'],
          slicer: ['Type filament weight to see your cost', 'Your plastic, electricity, and spool usage update as you type.'],
          idea: ['Pick the closest size to see your cost', 'Tap any everyday object to light up its estimated print cost.']
        };
        const [t, s] = prompts[state.mode] || prompts.idea;
        $('waiting-title').textContent = t;
        $('waiting-sub').textContent = s;
        return;
      }

      $('receipt-waiting').hidden = true;
      $('receipt-live').hidden = false;

      const eyebrow = $('receipt-eyebrow');
      eyebrow.textContent = activePrint.eyebrow;
      eyebrow.className = 'receipt-eyebrow' + (activePrint.exact ? ' exact' : '');

      const calc = calculatePrintCost({
        grams: activePrint.grams,
        mins: activePrint.mins,
        spoolPrice: state.spoolPrice,
        spoolG: state.spoolG,
        watts: state.watts,
        electric: state.electric,
        qty: state.qty,
        pieces: state.pieces,
        extra: state.extra,
        includeLabor: state.includeLabor,
        designMins: state.designMins,
        setupMins: state.setupMins,
        finishMins: state.finishMins,
        wage: state.wage,
        printerPrice: state.printerPrice,
        weeklyHours: state.weeklyHours,
        months: state.months,
        extras: state.extras
      });

      const isBatch = calc.qty > 1 || calc.extra > 0;
      $('hero-amount').textContent = isBatch ? money(calc.perPiece) : money(calc.total);
      $('hero-unit').textContent = isBatch ? 'per piece' : 'for this print';
      if (isBatch) {
        $('hero-subline').hidden = false;
        $('hero-subline').textContent = `${money(calc.total)} total · ${calc.qty} ${calc.qty === 1 ? 'piece' : 'pieces'} across ${calc.runs} ${calc.runs === 1 ? 'plate' : 'plates'}${calc.surplus ? ` · ${calc.surplus} spare` : ''}`;
      } else {
        $('hero-subline').hidden = true;
      }

      const segments = [
        { key: 'plastic', label: 'Plastic', cls: 'seg-plastic', val: calc.plastic, show: true },
        { key: 'power', label: 'Electricity', cls: 'seg-power', val: calc.power, show: calc.totalMins > 0 },
        { key: 'labor', label: 'Labor', cls: 'seg-labor', val: calc.labor, show: state.includeLabor },
        { key: 'printer', label: 'Printer', cls: 'seg-printer', val: calc.printer, show: state.printerPrice > 0 },
        { key: 'extras', label: 'Extras', cls: 'seg-extras', val: calc.extras, show: calc.extras > 0 }
      ].filter(seg => seg.show);

      const nonZeroSegs = segments.filter(s => s.val > 0);
      let barHtml = '';
      if (calc.total > 0) {
        for (const seg of nonZeroSegs) {
          const pct = (seg.val / calc.total) * 100;
          const width = nonZeroSegs.length > 1 ? Math.max(4, pct) : 100;
          barHtml += `<div class="cost-seg ${seg.cls}" style="width:${width.toFixed(1)}%" title="${seg.label}: ${money(seg.val)}"></div>`;
        }
      }
      $('cost-bar').innerHTML = barHtml;

      $('cost-legend').innerHTML = segments.map(seg => {
        const pct = calc.total > 0 ? (seg.val / calc.total) * 100 : 0;
        const pctNum = Math.round(pct);
        const pctLbl = (pctNum === 0 && seg.val > 0) ? '<1%' : pctNum + '%';
        return `<div class="legend-item">
          <span class="legend-swatch ${seg.cls}"></span>
          <span class="legend-name">${seg.label}</span>
          <span class="legend-val">${money(seg.val)}</span>
          <span class="legend-pct">${pctLbl}</span>
        </div>`;
      }).join('');

      $('power-summary').textContent = activePrint.mins > 0
        ? `Power: ${state.watts} W · $${state.electric.toFixed(2)}/kWh`
        : 'Add print time to include power';

      // Compact Spool Ring
      const sizeLbl = spoolSizeLabel(state.spoolG);
      $('spool-svg-wrap').innerHTML = buildSpoolSvg(calc.totalGrams, state.spoolG, state.color);
      $('spool-headline').textContent = `${fmtGrams(calc.totalGrams)} g ${state.material}`;
      if (calc.totalGrams <= state.spoolG) {
        const left = Math.max(0, Math.round(state.spoolG - calc.totalGrams));
        $('spool-readout').textContent = `${left.toLocaleString('en-US')} g left on a ${sizeLbl} spool`;
      } else {
        $('spool-readout').textContent = `${(calc.totalGrams / state.spoolG).toFixed(2)} × ${sizeLbl} spools needed`;
      }

      renderSwatches();
      renderPrinterPills();

      if (state.isSpecialtyPrice) {
        $('mat-tag').hidden = false;
        $('mat-tag').textContent = state.material;
        $('spool-price-text').textContent = 'spool';
        $('spool-hint').hidden = false;
        $('spool-hint').textContent = `Typical ${state.material} price — edit if yours differs.`;
      } else {
        $('mat-tag').hidden = true;
        $('spool-price-text').textContent = `${state.material} spool`;
        $('spool-hint').hidden = true;
      }

      // Drawer summaries
      $('batch-summary').textContent = isBatch
        ? `${calc.qty} pcs · ${calc.runs} ${calc.runs === 1 ? 'plate' : 'plates'}`
        : '1 print';
      $('batch-note').textContent = isBatch
        ? `${calc.runs} full ${calc.runs === 1 ? 'plate' : 'plates'} (${fmtGrams(calc.totalGrams)} g · ${fmtDur(calc.totalMins)} printing)${calc.surplus ? ` · ${calc.surplus} extra piece${calc.surplus === 1 ? '' : 's'} on the last plate` : ''}.`
        : 'Repeats the full plate weight and time above. Extra plates budget for reprints.';

      const activeExtras = [];
      if (state.includeLabor) activeExtras.push(`Labor ${money(calc.labor)}`);
      if (state.printerPrice > 0) activeExtras.push(`Printer ${money(calc.printer)}`);
      if (calc.extras > 0) activeExtras.push(`Extras ${money(calc.extras)}`);
      $('ownership-summary').textContent = activeExtras.length ? activeExtras.join(' · ') : 'Off';
      $('printer-note').textContent = state.printerPrice > 0
        ? `${money(calc.printerRatePerHr)}/print hour (spreading $${state.printerPrice} over ${state.weeklyHours} h/wk for ${state.months} months).`
        : 'Paid off ($0/print hour).';

      // Copy cost breakdown
      $('copy-breakdown-btn').onclick = () => {
        const lines = [
          `3D Print Cost Breakdown · ${state.material} ($${state.spoolPrice} / ${sizeLbl})`,
          `${fmtGrams(calc.totalGrams)} g · ${fmtDur(calc.totalMins)}${isBatch ? ` · ${calc.qty} pieces (${calc.runs} plates)` : ''}`,
          ...segments.map(s => `${s.label}: ${money(s.val)}`),
          isBatch ? `Per piece: ${money(calc.perPiece)} · Whole order: ${money(calc.total)}` : `Total: ${money(calc.total)}`
        ];
        const text = lines.join('\n');
        if (typeof PrintLab !== 'undefined' && PrintLab.copy) {
          PrintLab.copy(text, $('copy-breakdown-btn'));
        } else if (navigator.clipboard) {
          navigator.clipboard.writeText(text).then(() => {
            $('copy-breakdown-btn').textContent = 'Copied ✓';
            setTimeout(() => { $('copy-breakdown-btn').textContent = 'Copy cost breakdown'; }, 1800);
          }).catch(() => {});
        }
      };

      // Update sibling handoff links dynamically
      $('handoff-price').href = siblingHref(SLUGS.price);
      $('handoff-time').href = siblingHref(SLUGS.time);
    }

    const adaptSubscribers = [];
    function notifyAdapt() {
      for (const fn of adaptSubscribers) {
        try { fn(); } catch {}
      }
    }

    function render() {
      syncControlValues();
      const isStart = state.mode === null;
      $('view-start').hidden = !isStart;
      $('view-active').hidden = isStart;
      $('mode-pills').hidden = isStart;
      $('back-start-btn').hidden = isStart;
      $('brand-btn').disabled = isStart;

      // Keep footer links clean under both /pretty-url and .html paths
      $('footer-price').href = siblingHref(SLUGS.price);
      $('footer-time').href = siblingHref(SLUGS.time);
      $('footer-home').href = siblingHref('');

      if (isStart) {
        notifyAdapt();
        return;
      }

      $('mode-pills').querySelectorAll('.mode-pill').forEach(btn => {
        btn.setAttribute('aria-pressed', btn.dataset.mode === state.mode ? 'true' : 'false');
      });

      $('panel-file').hidden = state.mode !== 'file';
      $('panel-slicer').hidden = state.mode !== 'slicer';
      $('panel-idea').hidden = state.mode !== 'idea';

      const activePrint = getActivePrint();
      if (state.mode === 'file') renderFilePanel(activePrint);
      if (state.mode === 'slicer') renderSlicerPanel();
      if (state.mode === 'idea') renderIdeaPanel();
      renderReceipt(activePrint);
      notifyAdapt();
    }

    // ===== Wire Events =====
    document.querySelectorAll('[data-open-mode]').forEach(btn => {
      btn.addEventListener('click', () => setMode(btn.dataset.openMode));
    });

    $('mode-pills').addEventListener('click', e => {
      const btn = e.target.closest('.mode-pill');
      if (btn) setMode(btn.dataset.mode);
    });

    $('brand-btn').addEventListener('click', () => {
      if (state.mode !== null) setMode(null);
    });

    $('back-start-btn').addEventListener('click', () => {
      setMode(null);
    });

    // File picker triggers
    $('choose-file-btn').addEventListener('click', () => $('file-input').click());
    $('replace-file-btn').addEventListener('click', () => $('file-input').click());
    $('clear-file-btn').addEventListener('click', clearFile);
    $('try-sample-btn').addEventListener('click', loadEmbeddedSample3mf);
    $('try-sample-btn-2').addEventListener('click', loadEmbeddedSample3mf);

    $('file-input').addEventListener('change', e => {
      if (e.target.files && e.target.files[0]) handleFileObject(e.target.files[0]);
    });

    // STL infill pills
    $('infill-pills').addEventListener('click', e => {
      const btn = e.target.closest('.infill-pill');
      if (!btn) return;
      state.stlFill = Number(btn.dataset.fill) || 0.35;
      render();
    });

    // Slicer numeric inputs
    $('grams-input').addEventListener('input', e => {
      const v = parseFloat(e.target.value);
      state.slicerGrams = Number.isFinite(v) && v > 0 ? v : null;
      render();
    });

    $('hours-input').addEventListener('input', e => {
      const v = parseInt(e.target.value, 10);
      state.slicerHours = Number.isFinite(v) && v >= 0 ? Math.min(500, v) : 0;
      state.slicerTimeTouched = true;
      render();
    });

    $('mins-input').addEventListener('input', e => {
      const v = parseInt(e.target.value, 10);
      state.slicerMins = Number.isFinite(v) && v >= 0 ? Math.min(59, v) : 0;
      state.slicerTimeTouched = true;
      render();
    });

    $('fill-slicer-example').addEventListener('click', () => {
      state.slicerGrams = 127;
      state.slicerHours = 5;
      state.slicerMins = 20;
      $('grams-input').value = '127';
      $('hours-input').value = '5';
      $('mins-input').value = '20';
      render();
    });

    $('clear-slicer-btn').addEventListener('click', () => {
      state.slicerGrams = null;
      state.slicerHours = 0;
      state.slicerMins = 0;
      $('grams-input').value = '';
      $('hours-input').value = '';
      $('mins-input').value = '';
      render();
      $('grams-input').focus();
    });

    // Just an idea silhouettes & fine-tune scale slider
    $('size-grid').addEventListener('click', e => {
      const card = e.target.closest('.size-card');
      if (!card) return;
      const nextId = card.dataset.size;
      if (state.ideaId !== nextId) {
        state.ideaId = nextId;
        state.ideaScale = 1.0;
      }
      render();
    });

    $('scale-slider').addEventListener('input', e => {
      state.ideaScale = sliderRawToScale(e.target.value);
      render();
    });

    document.querySelectorAll('.tick-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!state.ideaId) return;
        state.ideaScale = parseFloat(btn.dataset.scale) || 1.0;
        render();
      });
    });

    // Material swatches & editable spool price / size
    $('swatch-grid').addEventListener('click', e => {
      const btn = e.target.closest('.swatch-btn');
      if (btn) selectSwatch(btn.dataset.swatch);
    });

    $('spool-price-input').addEventListener('input', e => {
      const v = parseFloat(e.target.value);
      state.spoolPrice = Number.isFinite(v) && v >= 0 ? v : 0;
      state.isSpecialtyPrice = false;
      savePrefs();
      render();
    });

    $('spool-size-select').addEventListener('change', e => {
      state.spoolG = Number(e.target.value) || 1000;
      savePrefs();
      render();
    });

    // Inline power settings editor
    $('power-edit-btn').addEventListener('click', () => {
      const ed = $('power-editor');
      const willOpen = ed.hidden;
      ed.hidden = !willOpen;
      $('power-edit-btn').setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      if (willOpen) $('watts-input').focus();
    });

    $('power-done-btn').addEventListener('click', () => {
      $('power-editor').hidden = true;
      $('power-edit-btn').setAttribute('aria-expanded', 'false');
    });

    $('watts-input').addEventListener('input', e => {
      const v = parseFloat(e.target.value);
      state.watts = Number.isFinite(v) && v >= 0 ? v : 0;
      savePrefs();
      render();
    });

    $('electric-input').addEventListener('input', e => {
      const v = parseFloat(e.target.value);
      state.electric = Number.isFinite(v) && v >= 0 ? v : 0;
      savePrefs();
      render();
    });

    // Progressive disclosure: batch inputs
    $('batch-qty').addEventListener('input', e => {
      const v = parseInt(e.target.value, 10);
      state.qty = Number.isFinite(v) && v >= 1 ? Math.min(10000, v) : 1;
      render();
    });

    $('batch-pieces').addEventListener('input', e => {
      const v = parseInt(e.target.value, 10);
      state.pieces = Number.isFinite(v) && v >= 1 ? Math.min(500, v) : 1;
      render();
    });

    $('batch-extra').addEventListener('input', e => {
      const v = parseInt(e.target.value, 10);
      state.extra = Number.isFinite(v) && v >= 0 ? Math.min(50, v) : 0;
      render();
    });

    // Progressive disclosure: labor & printer payback
    $('labor-toggle').addEventListener('change', e => {
      state.includeLabor = Boolean(e.target.checked);
      render();
    });

    $('labor-design').addEventListener('input', e => {
      const v = parseInt(e.target.value, 10);
      state.designMins = Number.isFinite(v) && v >= 0 ? v : 0;
      render();
    });

    $('labor-setup').addEventListener('input', e => {
      const v = parseInt(e.target.value, 10);
      state.setupMins = Number.isFinite(v) && v >= 0 ? v : 0;
      render();
    });

    $('labor-finish').addEventListener('input', e => {
      const v = parseInt(e.target.value, 10);
      state.finishMins = Number.isFinite(v) && v >= 0 ? v : 0;
      render();
    });

    $('labor-wage').addEventListener('input', e => {
      const v = parseFloat(e.target.value);
      state.wage = Number.isFinite(v) && v >= 0 ? v : 0;
      render();
    });

    $('printer-pills').addEventListener('click', e => {
      const btn = e.target.closest('.printer-pill');
      if (!btn) return;
      state.printerPrice = Number(btn.dataset.printer) || 0;
      $('printer-price').value = String(state.printerPrice);
      render();
    });

    $('printer-price').addEventListener('input', e => {
      const v = parseFloat(e.target.value);
      state.printerPrice = Number.isFinite(v) && v >= 0 ? v : 0;
      render();
    });

    $('printer-weekly').addEventListener('input', e => {
      const v = parseInt(e.target.value, 10);
      state.weeklyHours = Number.isFinite(v) && v >= 1 ? Math.min(168, v) : 1;
      render();
    });

    $('printer-months').addEventListener('input', e => {
      const v = parseInt(e.target.value, 10);
      state.months = Number.isFinite(v) && v >= 1 ? Math.min(120, v) : 1;
      render();
    });

    $('extras-input').addEventListener('input', e => {
      const v = parseFloat(e.target.value);
      state.extras = Number.isFinite(v) && v >= 0 ? v : 0;
      render();
    });

    // Sibling calculator handoffs carrying live numbers via PrintLab transfer
    document.querySelectorAll('[data-handoff]').forEach(link => {
      link.addEventListener('click', e => {
        const target = link.dataset.handoff;
        const activePrint = getActivePrint();
        if (!activePrint) return;
        e.preventDefault();
        const nextState = buildLabState(activePrint);
        const ancestor = state.journeyStack.findIndex(entry => entry.page === target);
        const trail = ancestor !== -1
          ? state.journeyStack.slice(0, ancestor)
          : [...state.journeyStack, { page: 'cost', s: nextState }];
        navigateHandoff(target, nextState, trail);
      });
    });

    // Global drag-and-drop (works from State 1 AND any active mode!)
    let dragDepth = 0;
    window.addEventListener('dragenter', e => {
      if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
      e.preventDefault();
      dragDepth++;
      $('drop-overlay').hidden = false;
    });

    window.addEventListener('dragover', e => {
      if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
      e.preventDefault();
    });

    window.addEventListener('dragleave', e => {
      if (dragDepth <= 0) return;
      dragDepth--;
      if (dragDepth === 0) $('drop-overlay').hidden = true;
    });

    window.addEventListener('drop', e => {
      e.preventDefault();
      dragDepth = 0;
      $('drop-overlay').hidden = true;
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handleFileObject(file);
    });

    window.PricingAdaptHost = {
      getSnapshot() {
        const activePrint = getActivePrint();
        if (state.mode === null) {
          return { visible: false, summary: '3D printing cost calculator', vars: {}, raw: { mode: null }, patchable_fields: [] };
        }
        const calc = activePrint ? calculatePrintCost({
          grams: activePrint.grams, mins: activePrint.mins,
          spoolPrice: state.spoolPrice, spoolG: state.spoolG,
          watts: state.watts, electric: state.electric,
          qty: state.qty, pieces: state.pieces, extra: state.extra,
          includeLabor: state.includeLabor, designMins: state.designMins,
          setupMins: state.setupMins, finishMins: state.finishMins, wage: state.wage,
          printerPrice: state.printerPrice, weeklyHours: state.weeklyHours, months: state.months,
          extras: state.extras
        }) : null;
        const summary = activePrint && calc
          ? `${fmtGrams(activePrint.grams)} g ${state.material} · ${fmtDur(activePrint.mins)} · ${money(calc.total)}${calc.qty > 1 ? ` (${calc.qty} pcs)` : ''}`
          : `${state.material} ($${state.spoolPrice}/${spoolSizeLabel(state.spoolG)}) · awaiting print input`;
        const vars = activePrint && calc ? {
          grams: activePrint.grams,
          mins: activePrint.mins,
          spoolPrice: state.spoolPrice,
          spoolG: state.spoolG,
          watts: state.watts,
          electric: state.electric,
          plastic: calc.plastic,
          power: calc.power,
          labor: calc.labor,
          printer: calc.printer,
          extras: calc.extras,
          total: calc.total,
          perPiece: calc.perPiece,
          qty: calc.qty,
          pieces: calc.pieces,
          extra: calc.extra,
          plates: calc.plates,
          runs: calc.runs,
          handsMins: calc.handsMins,
          wage: state.wage,
          printerPrice: state.printerPrice
        } : { spoolPrice: state.spoolPrice, spoolG: state.spoolG, qty: state.qty, pieces: state.pieces, extra: state.extra };
        return {
          visible: true,
          summary,
          vars,
          raw: { mode: state.mode, material: state.material, spoolPrice: state.spoolPrice, spoolG: state.spoolG, includeLabor: state.includeLabor, ...vars },
          patchable_fields: [
            { key: 'qty', type: 'number', desc: 'Order quantity' },
            { key: 'pieces', type: 'number', desc: 'Pieces per full plate' },
            { key: 'extra', type: 'number', desc: 'Extra reprint plates' },
            { key: 'includeLabor', type: 'boolean', desc: 'Include hands-on labor' },
            { key: 'wage', type: 'number', desc: 'Hourly pay ($/h)' },
            { key: 'printerPrice', type: 'number', desc: 'Printer purchase price ($)' },
            { key: 'extras', type: 'number', desc: 'Flat extra order costs ($)' },
            { key: 'spoolPrice', type: 'number', desc: 'Spool price ($)' },
            { key: 'material', type: 'string', desc: 'Material preset (PLA, PETG, ABS, TPU)' }
          ]
        };
      },
      applyPatch(patches, openDrawers) {
        if (!patches || typeof patches !== 'object') return false;
        let touched = false;
        const num = (k, min, max, roundInt) => {
          if (patches[k] === undefined) return;
          const v = Number(patches[k]);
          if (!Number.isFinite(v)) return;
          const c = Math.max(min, Math.min(max, roundInt ? Math.round(v) : v));
          state[k] = c;
          touched = true;
        };
        num('qty', 1, 10000, true);
        num('pieces', 1, 500, true);
        num('extra', 0, 50, true);
        num('wage', 0, 1000, false);
        num('printerPrice', 0, 50000, false);
        num('extras', 0, 100000, false);
        num('spoolPrice', 0, 1000, false);
        if (typeof patches.includeLabor === 'boolean') {
          state.includeLabor = patches.includeLabor;
          touched = true;
        }
        if (typeof patches.material === 'string') {
          const sw = SWATCHES.find(s => s.id === patches.material.toUpperCase());
          if (sw) { selectSwatch(sw.id); touched = true; }
        }
        if (Array.isArray(openDrawers)) {
          if (openDrawers.includes('batch')) $('drawer-batch').open = true;
          if (openDrawers.includes('ownership')) $('drawer-ownership').open = true;
        }
        if (touched) {
          if (state.qty > 1 || state.pieces > 1 || state.extra > 0) $('drawer-batch').open = true;
          if (state.includeLabor || state.printerPrice > 0 || state.extras > 0) $('drawer-ownership').open = true;
          render();
        }
        return touched;
      },
      handoffSibling(slug) {
        const map = { '3d-prints': 'price', '3d-print-time-calculator': 'time' };
        const target = map[slug];
        const activePrint = getActivePrint();
        if (!target || !activePrint) return false;
        const nextState = buildLabState(activePrint);
        navigateHandoff(target, nextState, [...state.journeyStack, { page: 'cost', s: nextState }]);
        return true;
      },
      subscribe(fn) {
        if (typeof fn === 'function') adaptSubscribers.push(fn);
      }
    };

    const cheatDetails = $('slicer-cheat');
    if (cheatDetails && window.matchMedia && window.matchMedia('(max-width: 860px)').matches) {
      cheatDetails.open = false;
    }

    loadPrefs();
    tryRestoreIncomingHandoff();
    render();
  })();
}
