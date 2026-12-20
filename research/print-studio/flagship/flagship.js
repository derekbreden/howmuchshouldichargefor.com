'use strict';

(() => {
  const SWATCHES = [
    { id: 'PLA', label: 'PLA', price: 20, spoolGrams: 1000, color: '#D9481E' },
    { id: 'PETG', label: 'PETG', price: 24, spoolGrams: 1000, color: '#0E5A52' },
    { id: 'ABS', label: 'ABS', price: 26, spoolGrams: 1000, color: '#234E82' },
    { id: 'TPU', label: 'TPU', price: 32, spoolGrams: 1000, color: '#6E4B9E' }
  ];

  const MATERIAL_DEFAULT_SPOOL = {
    PLA: { price: 20, grams: 1000 },
    'PLA+': { price: 22, grams: 1000 },
    'PLA-CF': { price: 38, grams: 1000 },
    PETG: { price: 24, grams: 1000 },
    'PETG-CF': { price: 40, grams: 1000 },
    ABS: { price: 26, grams: 1000 },
    ASA: { price: 30, grams: 1000 },
    TPU: { price: 32, grams: 1000 },
    'PET-GF': { price: 45, grams: 1000 },
    'PET-CF': { price: 48, grams: 500 },
    'PA-CF': { price: 45, grams: 500 },
    PA6: { price: 40, grams: 500 },
    PC: { price: 50, grams: 1000 }
  };

  const STARTER = Object.freeze({
    name: '',
    qty: 1,
    pieces: 1,
    inputBasis: 'piece', // 'piece' | 'plate'
    grams: 127,
    hours: 5,
    mins: 20,
    material: 'PLA',
    swatchId: 'PLA',
    spoolPrice: 20,
    spoolGrams: 1000,
    color: '#D9481E',
    isEstimatedPrice: false,
    fullLastPlate: false,
    watts: 100,
    electric: 0.15,
    // Progressive layers — ALL OFF on Screen 1 arrival!
    includeWear: false,
    wearRate: 0.30,
    includeLabor: false,
    wage: 18,
    setup: 2,
    finish: 2,
    failure: 0,
    other: 0,
    extrasBasis: 'order', // 'order' | 'piece'
    includePrinter: false,
    printer: 400,
    months: 24,
    weekly: 20,
    machines: 1,
    scope: 'piece',
    quotePrice: null,
    quoteAuto: true
  });

  const STORAGE_KEY = 'flagship.printbench.setups.v4';

  const state = {
    ...STARTER,
    isExample: true,
    loadedFile: null,
    hasDistinctParts: false,
    plateEvent: null,
    perPlateResliceHint: false,
    matrixSel: { rowIdx: 1, colIdx: 2 },
    savedQuote: null,
    needsNewPrice: false
  };

  const $ = id => document.getElementById(id);

  const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const usdWhole = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

  function money(n) {
    const v = Math.abs(n) < 0.00001 ? 0 : n;
    return usd.format(v);
  }

  function signedDollars(n) {
    const rounded = Math.round(n);
    if (rounded === 0) return '$0';
    return (rounded < 0 ? '−' : '+') + usdWhole.format(Math.abs(rounded));
  }

  function fmtDur(totalMins) {
    const m = Math.max(0, Math.round(totalMins));
    const h = Math.floor(m / 60);
    const rem = m % 60;
    if (h === 0) return rem + ' m';
    if (rem === 0) return h.toLocaleString('en-US') + ' h';
    return h.toLocaleString('en-US') + ' h ' + rem + ' m';
  }

  function fmtGrams(g) {
    if (g >= 100 || Math.abs(g - Math.round(g)) < 0.05) return Math.round(g).toLocaleString('en-US');
    return Number(g.toFixed(2)).toLocaleString('en-US');
  }

  function spoolSizeLabel(g) {
    if (g === 1000) return '1 kg';
    if (g === 500) return '0.5 kg';
    if (g === 250) return '250 g';
    return g >= 1000 ? (g / 1000) + ' kg' : g + ' g';
  }

  function pluralize(name, n) {
    const clean = (name || '').trim();
    if (!clean) return n === 1 ? 'piece' : 'pieces';
    if (n === 1) return clean;
    if (/[sxz]$|ch$|sh$/i.test(clean)) return clean + 'es';
    return clean + 's';
  }

  function isDarkHex(hex) {
    if (!hex || !/^#?[0-9a-f]{6}$/i.test(hex)) return false;
    const h = hex.replace('#', '');
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) < 75;
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function clockTurnaroundNote(elapsedMins, swaps, setupMins, plates) {
    const swapTotal = swaps * setupMins;
    const swapTxt = swapTotal > 0 ? `Includes ${fmtDur(swapTotal)} bed swaps` : 'Single run';
    let dayTxt;
    if (elapsedMins <= 480) dayTxt = 'same day';
    else if (elapsedMins <= 960) dayTxt = `~1 day (${plates} ${plates === 1 ? 'plate' : 'plates'})`;
    else {
      const days = Math.max(2, Math.ceil(elapsedMins / 960));
      dayTxt = `~${days} days (${plates} plates)`;
    }
    return `${swapTxt} · ${dayTxt}`;
  }

  function isBatchMode(s, r) {
    if (s.hasDistinctParts && r.plates === 1 && r.qty === r.pieces) return false;
    return r.qty > 1 || r.pieces > 1;
  }

  function isSingleMultiPartPlate(s, r) {
    return Boolean(s.hasDistinctParts && r.plates === 1 && r.qty === r.pieces);
  }

  // Core print cost & schedule engine
  function calc(s) {
    const qty = Math.max(1, Math.round(s.qty));
    const pieces = Math.max(1, Math.round(s.pieces));
    const plates = Math.ceil(qty / pieces);
    const surplus = plates * pieces - qty;
    const lastPlateFilled = qty - (plates - 1) * pieces;
    const lastPlateRatio = (surplus > 0 && !s.fullLastPlate) ? (lastPlateFilled / pieces) : 1;
    const effectivePlates = (plates - 1) + lastPlateRatio;

    const inputMins = Math.max(1, Math.round(s.hours) * 60 + Math.round(s.mins));
    const fullPlateGrams = s.inputBasis === 'plate' ? s.grams : s.grams * pieces;
    const fullPlateMins = s.inputBasis === 'plate' ? inputMins : inputMins * pieces;

    const plateDurs = Array.from({ length: plates }, (_, i) =>
      i === plates - 1 ? fullPlateMins * lastPlateRatio : fullPlateMins
    );

    const totalGrams = effectivePlates * fullPlateGrams;
    const totalPrintMins = effectivePlates * fullPlateMins;

    const rc = v => Math.round(v * 100) / 100;
    const pricePerGram = s.spoolGrams > 0 ? (s.spoolPrice / s.spoolGrams) : 0;
    const plastic = rc(totalGrams * pricePerGram);
    const power = rc((totalPrintMins / 60) * (s.watts / 1000) * s.electric);

    const wearCostIfOn = rc((totalPrintMins / 60) * s.wearRate);
    const wearCost = s.includeWear ? wearCostIfOn : 0;

    const hourlyMachineRate = s.printer > 0 ? (s.printer * 12) / (s.weekly * 52 * s.months) : 0;
    const printerCostIfOn = rc((totalPrintMins / 60) * hourlyMachineRate);
    const printerCost = s.includePrinter ? printerCostIfOn : 0;

    const handsMins = s.setup * plates + s.finish * qty;
    const laborCostIfOn = rc((handsMins / 60) * s.wage);
    const laborCost = s.includeLabor ? laborCostIfOn : 0;

    const failRate = Math.min(90, Math.max(0, s.failure));
    const failFactor = failRate > 0 ? (failRate / (100 - failRate)) : 0;
    const failedEffective = failFactor * effectivePlates;
    const failedPhysical = failFactor * plates;

    const repeatPlastic = fullPlateGrams * pricePerGram;
    const repeatPower = (fullPlateMins / 60) * (s.watts / 1000) * s.electric;
    const repeatWear = s.includeWear ? (fullPlateMins / 60) * s.wearRate : 0;
    const repeatMachine = s.includePrinter ? (fullPlateMins / 60) * hourlyMachineRate : 0;
    const repeatSetup = s.includeLabor ? (s.setup / 60) * s.wage : 0;

    const failureCost = rc(failedEffective * (repeatPlastic + repeatPower + repeatWear + repeatMachine) + failedPhysical * repeatSetup);
    const extrasOrder = rc(s.extrasBasis === 'piece' ? s.other * qty : s.other);
    const wasteExtras = rc(failureCost + extrasOrder);

    const orderTotal = rc(plastic + power + wearCost + laborCost + printerCost + wasteExtras);
    const unitCost = orderTotal / qty;
    const materialsOrder = plastic + power + extrasOrder + failedEffective * (repeatPlastic + repeatPower);
    const materialsUnit = materialsOrder / qty;

    // Operating cost includes wear/labor/extras/failures, excludes printer purchase payoff
    const operatingOrder = plastic + power + wearCost + laborCost + extrasOrder
      + failedEffective * (repeatPlastic + repeatPower + repeatWear) + failedPhysical * repeatSetup;
    const operatingUnit = operatingOrder / qty;

    // 1 full plate (filled to `pieces`)
    const platePlastic = fullPlateGrams * pricePerGram;
    const platePower = (fullPlateMins / 60) * (s.watts / 1000) * s.electric;
    const plateWear = s.includeWear ? (fullPlateMins / 60) * s.wearRate : 0;
    const platePrinter = s.includePrinter ? (fullPlateMins / 60) * hourlyMachineRate : 0;
    const plateHands = s.setup + s.finish * pieces;
    const plateLabor = s.includeLabor ? (plateHands / 60) * s.wage : 0;
    const plateExtras = s.extrasBasis === 'piece' ? s.other * pieces : (s.other / plates);
    const plateWaste = failFactor * (repeatPlastic + repeatPower + repeatWear + repeatMachine + repeatSetup) + plateExtras;
    const plateTotal = platePlastic + platePower + plateWear + platePrinter + plateLabor + plateWaste;

    // Non-stop elapsed clock times for 1 vs 2 printers
    const swaps1 = Math.max(0, plates - 1);
    const elapsed1 = plateDurs.reduce((a, b) => a + b, 0) + swaps1 * s.setup;

    const laneA = [];
    const laneB = [];
    plateDurs.forEach((dur, idx) => {
      const item = { plateNum: idx + 1, dur, partial: idx === plates - 1 && lastPlateRatio < 0.999 };
      if (idx % 2 === 0) laneA.push(item);
      else laneB.push(item);
    });
    const laneTime = lane => lane.reduce((a, x) => a + x.dur, 0) + Math.max(0, lane.length - 1) * s.setup;
    const elapsed2 = Math.max(laneTime(laneA), laneTime(laneB));
    const swaps2 = Math.max(0, laneA.length - 1);
    const activeElapsed = s.machines >= 2 ? elapsed2 : elapsed1;
    const activeSwaps = s.machines >= 2 ? swaps2 : swaps1;

    const extraGramsIfFull = surplus > 0 ? (surplus / pieces) * fullPlateGrams : 0;
    const extraMinsIfFull = surplus > 0 ? (surplus / pieces) * fullPlateMins : 0;

    return {
      qty, pieces, plates, surplus, lastPlateFilled, lastPlateRatio, effectivePlates,
      fullPlateGrams, fullPlateMins, plateDurs, totalGrams, totalPrintMins,
      plastic, power, wearCost, wearCostIfOn, hourlyMachineRate, printerCost, printerCostIfOn,
      handsMins, laborCost, laborCostIfOn, failureCost, extrasOrder, wasteExtras,
      orderTotal, unitCost, materialsOrder, materialsUnit, operatingOrder, operatingUnit,
      platePlastic, platePower, plateWear, platePrinter, plateLabor, plateWaste, plateTotal,
      elapsed1, elapsed2, activeElapsed, swaps1, swaps2, activeSwaps, laneA, laneB,
      extraGramsIfFull, extraMinsIfFull
    };
  }

  // Payoff Matrix Axes
  function computeMatrixAxes(s, r) {
    const monthlyHoursCap = s.machines * s.weekly * 52 / 12;
    const hoursPerOrder = r.totalPrintMins / 60;
    const maxOrders = Math.floor(monthlyHoursCap / hoursPerOrder);

    let rows;
    if (maxOrders <= 4) {
      rows = [1, 2, 3, 4];
    } else if (maxOrders === 5) {
      rows = [1, 2, 3, 5];
    } else if (maxOrders === 6) {
      rows = [1, 2, 4, 6];
    } else if (maxOrders <= 16) {
      rows = [
        Math.max(1, Math.round(maxOrders * 0.2)),
        Math.max(2, Math.round(maxOrders * 0.45)),
        Math.max(3, Math.round(maxOrders * 0.72)),
        maxOrders
      ];
    } else {
      const r1 = Math.max(2, Math.round(maxOrders * 0.15));
      const r2 = Math.max(r1 + 2, Math.round(maxOrders * 0.35));
      const r3 = Math.max(r2 + 2, Math.round(maxOrders * 0.65));
      rows = [r1, r2, r3, maxOrders];
    }
    for (let i = 1; i < 4; i++) {
      if (rows[i] <= rows[i - 1]) rows[i] = rows[i - 1] + 1;
    }

    const platePriceMode = isSingleMultiPartPlate(s, r);
    const unitsPerOrder = platePriceMode ? 1 : r.qty;
    const opPerUnit = r.operatingOrder / unitsPerOrder;
    const refOrders = rows[1];
    const machineTarget = Math.max(50, s.printer) * s.machines;
    const needPerUnit = opPerUnit + machineTarget / (s.months * refOrders * unitsPerOrder);

    let step;
    if (needPerUnit < 15) step = 1;
    else if (needPerUnit < 35) step = 2;
    else step = 5;

    const snap = v => Math.max(step, Math.round(v / step) * step);
    let c1 = snap(needPerUnit);
    let c0 = Math.max(step, Number((c1 - step).toFixed(2)));
    if (c0 <= opPerUnit && c1 - opPerUnit > step * 0.6) {
      c0 = snap(opPerUnit + step * 0.4);
    }
    if (c0 >= c1) c1 = Number((c0 + step).toFixed(2));
    const c2 = Number((c1 + step).toFixed(2));
    const c3 = Number((c2 + step * 2).toFixed(2));

    return { rows, cols: [c0, c1, c2, c3], monthlyHoursCap, hoursPerOrder, maxOrders, platePriceMode, unitsPerOrder };
  }

  function evalPayoffCell(s, r, priceUnit, ordersPerMonth, axes) {
    const neededHours = ordersPerMonth * axes.hoursPerOrder;
    const overCap = neededHours > axes.monthlyHoursCap + 1e-6;
    const revenueOrder = Math.round(priceUnit * 100) * axes.unitsPerOrder / 100;
    const marginCents = Math.round(revenueOrder * 100) - Math.round(r.operatingOrder * 100);
    const marginOrder = marginCents / 100;
    const totalProceeds = marginOrder * ordersPerMonth * s.months;
    const machineTarget = Math.max(0, s.printer) * s.machines;
    const balance = totalProceeds - machineTarget;
    const payoffMonths = (machineTarget > 0 && marginCents > 0)
      ? Math.ceil(Math.round(machineTarget * 100) / (marginCents * ordersPerMonth))
      : null;

    return {
      priceUnit, ordersPerMonth, neededHours, overCap,
      revenueOrder, marginOrder, totalProceeds, machineTarget, balance, payoffMonths
    };
  }

  // Pure JS ZIP + .gcode.3mf + .gcode parser
  function readZipDirectory(buffer) {
    const view = new DataView(buffer);
    const bytes = new Uint8Array(buffer);
    const len = bytes.length;
    const maxScan = Math.min(len - 22, 65557);
    let eocd = -1;
    for (let i = len - 22; i >= len - 22 - maxScan && i >= 0; i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        eocd = i;
        break;
      }
    }
    if (eocd === -1) throw new Error('Not a valid .3mf archive.');

    const cdCount = view.getUint16(eocd + 10, true);
    const cdOffset = view.getUint32(eocd + 16, true);
    const decoder = new TextDecoder('utf-8');
    const entries = new Map();

    let p = cdOffset;
    for (let i = 0; i < cdCount; i++) {
      if (view.getUint32(p, true) !== 0x02014b50) break;
      const method = view.getUint16(p + 10, true);
      const compSize = view.getUint32(p + 20, true);
      const uncompSize = view.getUint32(p + 24, true);
      const nameLen = view.getUint16(p + 28, true);
      const extraLen = view.getUint16(p + 30, true);
      const commentLen = view.getUint16(p + 32, true);
      const localOffset = view.getUint32(p + 42, true);
      const name = decoder.decode(bytes.subarray(p + 46, p + 46 + nameLen));
      entries.set(name, { name, method, compSize, uncompSize, localOffset });
      p += 46 + nameLen + extraLen + commentLen;
    }
    return { view, bytes, entries };
  }

  async function extractZipEntry(zip, entryName) {
    const entry = zip.entries.get(entryName);
    if (!entry) return null;
    const { view, bytes } = zip;
    const o = entry.localOffset;
    if (view.getUint32(o, true) !== 0x04034b50) {
      throw new Error('Corrupt local header for ' + entryName);
    }
    const localNameLen = view.getUint16(o + 26, true);
    const localExtraLen = view.getUint16(o + 28, true);
    const start = o + 30 + localNameLen + localExtraLen;
    const raw = bytes.subarray(start, start + entry.compSize);

    if (entry.method === 0) return new Uint8Array(raw);
    if (entry.method === 8) {
      if (typeof DecompressionStream === 'undefined') {
        throw new Error('This browser does not support DecompressionStream.');
      }
      const ds = new DecompressionStream('deflate-raw');
      const stream = new Blob([raw]).stream().pipeThrough(ds);
      const ab = await new Response(stream).arrayBuffer();
      return new Uint8Array(ab);
    }
    throw new Error('Unsupported ZIP compression method ' + entry.method);
  }

  function parseGcodeComments(text) {
    let weight = null;
    let totalSecs = null;
    let material = null;
    let color = null;

    const wMatch = text.match(/;\s*(?:total filament weight|filament used)\s*\[g\]\s*=\s*([0-9]+(?:\.[0-9]+)?)/i)
      || text.match(/;\s*total_filament_weight\s*=\s*([0-9]+(?:\.[0-9]+)?)/i);
    if (wMatch) weight = parseFloat(wMatch[1]);

    const tText = text.match(/;\s*(?:estimated printing time(?: \([^)]*\))?|model printing time)\s*[:=]\s*([^\r\n]+)/i);
    if (tText) {
      const s = tText[1];
      const d = (s.match(/(\d+)\s*d/i) || [0, 0])[1];
      const h = (s.match(/(\d+)\s*h/i) || [0, 0])[1];
      const m = (s.match(/(\d+)\s*m/i) || [0, 0])[1];
      const sec = (s.match(/(\d+)\s*s/i) || [0, 0])[1];
      totalSecs = Number(d) * 86400 + Number(h) * 3600 + Number(m) * 60 + Number(sec);
    } else {
      const curaTime = text.match(/;TIME:(\d+)/i);
      if (curaTime) totalSecs = Number(curaTime[1]);
    }

    const matMatch = text.match(/;\s*filament_type\s*=\s*([^\r\n;]+)/i);
    if (matMatch) material = matMatch[1].trim().split(/[,;]/)[0].trim();

    const colMatch = text.match(/;\s*filament_colour\s*=\s*(#[0-9a-f]{6})/i);
    if (colMatch) color = colMatch[1];

    return { weight, totalSecs, material, color };
  }

  async function parseDroppedFile(file) {
    const filename = file.name || 'sliced-plate';
    const lower = filename.toLowerCase();

    if (lower.endsWith('.3mf')) {
      const buf = await file.arrayBuffer();
      const zip = readZipDirectory(buf);

      const sliceBytes = await extractZipEntry(zip, 'Metadata/slice_info.config');
      let weightSum = 0;
      let secsSum = 0;
      let plateCount = 0;
      let parts = [];
      let material = null;
      let color = null;
      let bestUsed = -1;

      if (sliceBytes) {
        const xmlText = new TextDecoder('utf-8').decode(sliceBytes);
        const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
        const plateNodes = [...doc.querySelectorAll('plate')];
        const nodesToScan = plateNodes.length ? plateNodes : [doc];

        nodesToScan.forEach(plate => {
          const metaMap = {};
          plate.querySelectorAll('metadata').forEach(node => {
            const k = node.getAttribute('key');
            const v = node.getAttribute('value');
            if (k) metaMap[k] = v;
          });

          const pw = metaMap.weight ? parseFloat(metaMap.weight) : 0;
          const ps = metaMap.prediction ? parseFloat(metaMap.prediction) : 0;
          let filSum = 0;
          plate.querySelectorAll('filament').forEach(fil => {
            const used = parseFloat(fil.getAttribute('used_g') || '0');
            filSum += used;
            if (used > bestUsed) {
              bestUsed = used;
              material = fil.getAttribute('type') || material;
              color = fil.getAttribute('color') || color;
            }
          });
          const plateW = pw > 0 ? pw : filSum;
          if (plateW > 0 || ps > 0) {
            plateCount++;
            weightSum += plateW;
            secsSum += ps;
          }

          plate.querySelectorAll('object').forEach(obj => {
            const skipped = (obj.getAttribute('skipped') || 'false').toLowerCase() === 'true';
            if (!skipped) {
              parts.push(obj.getAttribute('name') || 'Part');
            }
          });
        });
      } else {
        const gcodeEntry = [...zip.entries.keys()].find(k => k.toLowerCase().endsWith('.gcode'));
        if (gcodeEntry) {
          const gb = await extractZipEntry(zip, gcodeEntry);
          const gText = new TextDecoder('utf-8').decode(gb.subarray(0, Math.min(gb.length, 65536)))
            + '\n' + new TextDecoder('utf-8').decode(gb.subarray(Math.max(0, gb.length - 65536)));
          const parsed = parseGcodeComments(gText);
          weightSum = parsed.weight || 0;
          secsSum = parsed.totalSecs || 0;
          material = parsed.material;
          color = parsed.color;
          plateCount = weightSum > 0 || secsSum > 0 ? 1 : 0;
        }
      }

      if (weightSum <= 0 && secsSum <= 0) {
        throw new Error('This .3mf file has no slicer data yet. Slice it in Bambu Studio or OrcaSlicer and export .gcode.3mf.');
      }

      let imgUrl = null;
      const imgEntryName = ['Metadata/plate_1.png', 'Metadata/plate_1_small.png', 'Metadata/top_1.png']
        .find(k => zip.entries.has(k));
      if (imgEntryName) {
        const pngBytes = await extractZipEntry(zip, imgEntryName);
        if (pngBytes) {
          imgUrl = URL.createObjectURL(new Blob([pngBytes], { type: 'image/png' }));
        }
      }

      const totalMins = secsSum > 0 ? Math.max(1, Math.round(secsSum / 60)) : 60;
      const cleanParts = parts.length ? parts : [filename.replace(/\.gcode\.3mf$|\.3mf$/i, '')];
      const uniqueParts = [...new Set(cleanParts.map(p => p.trim()).filter(Boolean))];
      return {
        filename,
        plateCount: Math.max(1, plateCount),
        weight: weightSum > 0 ? Number(weightSum.toFixed(2)) : state.grams,
        hours: Math.floor(totalMins / 60),
        mins: totalMins % 60,
        parts: cleanParts,
        uniqueParts,
        material: material || 'PLA',
        color: color && /^#[0-9a-f]{6}$/i.test(color) ? color : '#2B3036',
        imgUrl
      };
    }

    if (lower.endsWith('.gcode')) {
      const size = file.size;
      const headText = await file.slice(0, Math.min(size, 65536)).text();
      const tailText = size > 65536 ? await file.slice(Math.max(0, size - 65536)).text() : '';
      const parsed = parseGcodeComments(headText + '\n' + tailText);
      if (!parsed.weight && !parsed.totalSecs) {
        throw new Error('Could not find filament weight or print time comments in this .gcode file.');
      }
      const totalMins = parsed.totalSecs ? Math.max(1, Math.round(parsed.totalSecs / 60)) : 60;
      const cleanName = filename.replace(/\.gcode$/i, '');
      return {
        filename,
        plateCount: 1,
        weight: parsed.weight ? Number(parsed.weight.toFixed(2)) : state.grams,
        hours: Math.floor(totalMins / 60),
        mins: totalMins % 60,
        parts: [cleanName],
        uniqueParts: [cleanName],
        material: parsed.material || state.material,
        color: parsed.color || state.color,
        imgUrl: null
      };
    }

    throw new Error('Drop a sliced .gcode.3mf or .gcode file from Bambu Studio, OrcaSlicer, or PrusaSlicer.');
  }

  function applyLoadedFile(info) {
    if (state.loadedFile && state.loadedFile.imgUrl) {
      URL.revokeObjectURL(state.loadedFile.imgUrl);
    }
    state.loadedFile = info;
    state.isExample = false;
    state.grams = info.weight;
    state.hours = info.hours;
    state.mins = info.mins;
    state.pieces = Math.max(1, info.parts.length);
    state.qty = state.pieces;
    // Slicer weight & time always represent the full sliced plate!
    state.inputBasis = state.pieces > 1 ? 'plate' : 'piece';
    state.hasDistinctParts = info.uniqueParts.length > 1;
    state.name = state.hasDistinctParts ? '' : info.uniqueParts[0];
    state.scope = state.hasDistinctParts ? 'plate' : 'piece';
    state.material = info.material;
    state.color = info.color;

    const exactSwatch = SWATCHES.find(sw => sw.id.toUpperCase() === info.material.toUpperCase());
    if (exactSwatch) {
      state.swatchId = exactSwatch.id;
      state.spoolPrice = exactSwatch.price;
      state.spoolGrams = exactSwatch.spoolGrams;
      state.isEstimatedPrice = false;
    } else {
      state.swatchId = null;
      const guess = MATERIAL_DEFAULT_SPOOL[info.material.toUpperCase()] || { price: 45, grams: 1000 };
      state.spoolPrice = guess.price;
      state.spoolGrams = guess.grams;
      state.isEstimatedPrice = true;
    }

    state.plateEvent = null;
    state.perPlateResliceHint = false;
    state.quoteAuto = true;
    state.quotePrice = null;
    state.needsNewPrice = false;
    state.savedQuote = null;
    $('file-error').hidden = true;
    syncInputsFromState();
    render();
  }

  function clearFileToStarter() {
    if (state.loadedFile && state.loadedFile.imgUrl) {
      URL.revokeObjectURL(state.loadedFile.imgUrl);
    }
    Object.assign(state, {
      ...STARTER,
      isExample: true,
      loadedFile: null,
      hasDistinctParts: false,
      plateEvent: null,
      perPlateResliceHint: false,
      matrixSel: { rowIdx: 1, colIdx: 2 },
      savedQuote: null,
      needsNewPrice: false
    });
    $('file-error').hidden = true;
    syncInputsFromState();
    render();
  }

  function markEdited() {
    if (state.isExample) state.isExample = false;
  }

  // Batch Stepper Helpers
  function setQty(nextQty) {
    const clamped = Math.max(1, Math.min(500, Math.round(nextQty)));
    if (clamped === state.qty) return;
    markEdited();

    const oldQty = state.qty;
    const oldPlates = Math.ceil(oldQty / state.pieces);
    const newPlates = Math.ceil(clamped / state.pieces);
    const inputMins = Math.max(1, state.hours * 60 + state.mins);
    const fullPlateGrams = state.inputBasis === 'plate' ? state.grams : state.grams * state.pieces;
    const fullPlateMins = state.inputBasis === 'plate' ? inputMins : inputMins * state.pieces;

    if (newPlates > oldPlates) {
      const ratio = state.fullLastPlate ? 1 : (1 / state.pieces);
      state.plateEvent = {
        type: 'jump',
        plateNum: newPlates,
        deltaGrams: fullPlateGrams * ratio,
        deltaMins: fullPlateMins * ratio
      };
    } else if (newPlates === oldPlates && clamped > oldQty) {
      const addedPieces = clamped - oldQty;
      state.plateEvent = {
        type: 'filled',
        plateNum: newPlates,
        deltaGrams: state.fullLastPlate ? 0 : (addedPieces / state.pieces) * fullPlateGrams,
        deltaMins: state.fullLastPlate ? 0 : (addedPieces / state.pieces) * fullPlateMins
      };
    } else {
      state.plateEvent = null;
    }

    state.qty = clamped;

    if (state.savedQuote && state.savedQuote.qty !== clamped) {
      state.quotePrice = null;
      state.quoteAuto = false;
      state.needsNewPrice = true;
    }

    $('qty-input').value = String(clamped);
    render();
  }

  function setPieces(nextPieces) {
    const clamped = Math.max(1, Math.min(64, Math.round(nextPieces)));
    if (clamped === state.pieces) return;
    markEdited();
    state.pieces = clamped;
    state.plateEvent = null;
    // Only show reslice hint when top inputs represent a full sliced plate
    state.perPlateResliceHint = state.inputBasis === 'plate';
    $('pieces-input').value = String(clamped);
    render();
  }

  function resetToSinglePrint() {
    state.qty = 1;
    state.pieces = 1;
    state.inputBasis = 'piece';
    state.fullLastPlate = false;
    state.machines = 1;
    state.plateEvent = null;
    state.perPlateResliceHint = false;
    state.scope = 'piece';
    if (state.savedQuote && state.savedQuote.qty !== 1) {
      state.quotePrice = null;
      state.quoteAuto = false;
      state.needsNewPrice = true;
    }
    $('qty-input').value = '1';
    $('pieces-input').value = '1';
    render();
  }

  // SVG Builders
  function buildSpoolSvg(totalGrams, spoolGrams, color) {
    const pct = (totalGrams / Math.max(1, spoolGrams)) * 100;
    const clamped = Math.min(100, Math.max(0, pct));
    const r = 36;
    const circ = 2 * Math.PI * r;
    const dash = (clamped / 100) * circ;
    const centerText = pct >= 100
      ? (totalGrams / spoolGrams).toFixed(1) + '×'
      : Math.max(1, Math.round(pct)) + '%';

    return `<svg viewBox="0 0 112 112">
      <circle cx="56" cy="56" r="52" fill="#EFE8D8" stroke="#111315" stroke-width="2.2"/>
      <circle cx="56" cy="56" r="36" fill="none" stroke="#DCD4C2" stroke-width="18"/>
      <circle cx="56" cy="56" r="36" fill="none" stroke="${color}" stroke-width="18"
        stroke-dasharray="${dash.toFixed(1)} ${circ.toFixed(1)}"
        transform="rotate(-90 56 56)"/>
      <circle cx="56" cy="56" r="45" fill="none" stroke="#111315" stroke-width="1.4" opacity="0.25"/>
      <circle cx="56" cy="56" r="27" fill="none" stroke="#111315" stroke-width="1.4" opacity="0.25"/>
      <circle cx="56" cy="56" r="23" fill="#FBF9F4" stroke="#111315" stroke-width="2"/>
      <text x="56" y="61" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="16" font-weight="800" fill="#111315">${centerText}</text>
    </svg>`;
  }

  function buildPlateSvg(filledCount, totalSlots, color, isPlanter, fullLastPlate) {
    const darkFill = isDarkHex(color);
    const innerStroke = darkFill ? '#E9E4D8' : 'rgba(255,255,255,0.45)';
    const w = 132;
    const h = 92;

    let cols, rows;
    if (totalSlots === 1) { cols = 1; rows = 1; }
    else if (totalSlots === 2) { cols = 2; rows = 1; }
    else if (totalSlots === 3) { cols = 3; rows = 1; }
    else if (totalSlots === 4) { cols = 2; rows = 2; }
    else if (totalSlots <= 6) { cols = 3; rows = 2; }
    else if (totalSlots <= 9) { cols = 3; rows = 3; }
    else { cols = 4; rows = Math.ceil(totalSlots / 4); }

    const padX = 12;
    const padY = 12;
    const cellW = (w - padX * 2) / cols;
    const cellH = (h - padY * 2) / rows;
    const r = Math.min(cellW, cellH) * 0.36;

    const uid = 'h' + Math.random().toString(36).slice(2, 7);
    let shapes = '';

    for (let idx = 0; idx < totalSlots; idx++) {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = padX + col * cellW + cellW / 2;
      const cy = padY + row * cellH + cellH / 2;
      const isUnordered = idx >= filledCount;

      if (isUnordered) {
        if (fullLastPlate) {
          if (isPlanter) {
            shapes += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="url(#${uid})" stroke="#6B6252" stroke-width="1.6" stroke-dasharray="3.5 2.5"/>`;
          } else {
            const bw = r * 1.85, bh = r * 1.55;
            shapes += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${(cy - bh / 2).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="3.5" fill="url(#${uid})" stroke="#6B6252" stroke-width="1.6" stroke-dasharray="3.5 2.5"/>`;
          }
        } else {
          if (isPlanter) {
            shapes += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="none" stroke="#9B8F78" stroke-width="1.5" stroke-dasharray="3.5 3"/>`;
          } else {
            const bw = r * 1.85, bh = r * 1.55;
            shapes += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${(cy - bh / 2).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="3.5" fill="none" stroke="#9B8F78" stroke-width="1.5" stroke-dasharray="3.5 3"/>`;
          }
        }
      } else {
        if (isPlanter) {
          shapes += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${color}" stroke="#111315" stroke-width="1.8"/>`;
          if (r >= 9) {
            shapes += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r * 0.56).toFixed(1)}" fill="none" stroke="${innerStroke}" stroke-width="1.5"/>`;
            shapes += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r * 0.28).toFixed(1)}" fill="#EFE8D8" stroke="#111315" stroke-width="1"/>`;
          }
        } else {
          const bw = r * 1.85, bh = r * 1.55;
          shapes += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${(cy - bh / 2).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="4" fill="${color}" stroke="#111315" stroke-width="1.8"/>`;
          if (r >= 10) {
            shapes += `<rect x="${(cx - bw / 2 + 3).toFixed(1)}" y="${(cy - bh / 2 + 3).toFixed(1)}" width="${(bw - 6).toFixed(1)}" height="${(bh - 6).toFixed(1)}" rx="2" fill="none" stroke="${innerStroke}" stroke-width="1.2"/>`;
            shapes += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r * 0.24).toFixed(1)}" fill="#EFE8D8" stroke="#111315" stroke-width="1"/>`;
          }
        }
      }
    }

    return `<svg class="plate-svg" viewBox="0 0 ${w} ${h}" aria-hidden="true">
      <defs>
        <pattern id="${uid}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="#7A705E" stroke-width="2.2"/>
        </pattern>
      </defs>
      <rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="6" fill="#E6DEC9" stroke="#BDB29A" stroke-width="1.2"/>
      <path d="M33 2v88M66 2v88M99 2v88M2 31h128M2 61h128" stroke="#D2C7AF" stroke-width="0.9"/>
      <path d="M7 13V7h6M125 13V7h-6M7 79v6h6M125 79v6h-6" fill="none" stroke="#8E8168" stroke-width="1.4" stroke-linecap="round"/>
      ${shapes}
    </svg>`;
  }

  // Renderers
  function renderTopBar() {
    const exNote = $('example-note');
    const filePill = $('file-pill');
    const clearBtn = $('clear-file-btn');

    if (state.loadedFile) {
      exNote.hidden = true;
      filePill.hidden = false;
      filePill.textContent = '✓ ' + state.loadedFile.filename;
      filePill.title = state.loadedFile.filename;
      clearBtn.hidden = false;
    } else if (state.isExample) {
      exNote.hidden = false;
      filePill.hidden = true;
      clearBtn.hidden = true;
    } else {
      exNote.hidden = true;
      filePill.hidden = true;
      clearBtn.hidden = true;
    }
  }

  function renderHero(r) {
    const batch = isBatchMode(state, r);
    const multiPartSingle = isSingleMultiPartPlate(state, r);

    const layerPills = [];
    if (batch) {
      layerPills.push(`<span class="active-pill is-teal">Batch: ${r.qty} ${pluralize(state.name, r.qty)} (${r.plates} ${r.plates === 1 ? 'plate' : 'plates'}) <button type="button" class="active-pill-action" id="hero-reset-single">Reset to 1</button></span>`);
    }
    if (state.includeWear) {
      layerPills.push(`<span class="active-pill">Includes wear ($${state.wearRate.toFixed(2)}/h)</span>`);
    }
    if (state.includeLabor) {
      layerPills.push(`<span class="active-pill">Includes your time (${fmtDur(r.handsMins)})</span>`);
    }
    if (state.includePrinter) {
      layerPills.push(`<span class="active-pill">Includes $${state.printer} printer</span>`);
    }
    if (state.failure > 0) {
      layerPills.push(`<span class="active-pill">+${state.failure}% failure buffer</span>`);
    }

    const activeBar = $('active-layers-bar');
    if (layerPills.length) {
      activeBar.hidden = false;
      activeBar.innerHTML = layerPills.join('');
      const resetSingle = $('hero-reset-single');
      if (resetSingle) resetSingle.onclick = resetToSinglePrint;
    } else {
      activeBar.hidden = true;
      activeBar.innerHTML = '';
    }

    const scopeEl = $('scope-switch');
    scopeEl.hidden = !batch;
    if (batch) {
      $('scope-piece-btn').textContent = 'Per piece';
      $('scope-plate-btn').textContent = `Per plate (${r.pieces})`;
      $('scope-order-btn').textContent = `${r.qty}-piece order`;
      scopeEl.querySelectorAll('button').forEach(btn => {
        btn.setAttribute('aria-pressed', String(btn.dataset.scope === state.scope));
      });
    }

    let total, unitLabel, pairHtml, slices;
    const makeSlices = (pl, pw, wr, lb, pr, ws) => {
      const list = [
        { key: 'plastic', label: 'Plastic', val: pl },
        { key: 'power', label: 'Electricity', val: pw }
      ];
      if (state.includeWear) list.push({ key: 'wear', label: 'Wear', val: wr });
      if (state.includeLabor) list.push({ key: 'labor', label: 'Your work', val: lb });
      if (state.includePrinter) list.push({ key: 'printer', label: 'Printer', val: pr });
      if (ws > 0.001) list.push({ key: 'waste', label: 'Failures & extras', val: ws });
      return list;
    };

    const itemPlural = pluralize(state.name, r.qty);
    if (!batch) {
      total = r.orderTotal;
      unitLabel = multiPartSingle ? `for this plate (${r.pieces} parts)` : 'for this print';
      pairHtml = '';
      slices = makeSlices(r.plastic, r.power, r.wearCost, r.laborCost, r.printerCost, r.wasteExtras);
    } else if (state.scope === 'piece') {
      total = r.unitCost;
      unitLabel = '/ piece';
      pairHtml = `<strong>${money(r.orderTotal)}</strong> total for ${r.qty} ${itemPlural} (${r.plates} ${r.plates === 1 ? 'plate' : 'plates'})`;
      slices = makeSlices(r.plastic / r.qty, r.power / r.qty, r.wearCost / r.qty, r.laborCost / r.qty, r.printerCost / r.qty, r.wasteExtras / r.qty);
    } else if (state.scope === 'plate') {
      total = r.plateTotal;
      unitLabel = `/ full plate (${r.pieces})`;
      pairHtml = `<strong>${money(r.orderTotal)}</strong> total for ${r.qty} ${itemPlural} (${r.plates} ${r.plates === 1 ? 'plate' : 'plates'})`;
      slices = makeSlices(r.platePlastic, r.platePower, r.plateWear, r.plateLabor, r.platePrinter, r.plateWaste);
    } else {
      total = r.orderTotal;
      unitLabel = `for ${r.qty} ${itemPlural}`;
      pairHtml = `<strong>${money(r.unitCost)}</strong> / piece across ${r.plates} ${r.plates === 1 ? 'plate' : 'plates'}`;
      slices = makeSlices(r.plastic, r.power, r.wearCost, r.laborCost, r.printerCost, r.wasteExtras);
    }

    $('hero-amount').textContent = money(total);
    $('hero-unit').textContent = unitLabel;
    const pairEl = $('hero-pair');
    if (pairHtml) {
      pairEl.hidden = false;
      pairEl.innerHTML = pairHtml;
    } else {
      pairEl.hidden = true;
    }

    $('cost-bar').innerHTML = slices
      .filter(s => s.val > 0.0001)
      .map(s => {
        const pct = total > 0 ? (s.val / total) * 100 : 0;
        const visualPct = Math.max(pct, 1.8);
        return `<div class="cost-seg seg-${s.key}" style="width:${visualPct.toFixed(2)}%" title="${s.label}: ${money(s.val)} (${Math.round(pct)}%)"></div>`;
      })
      .join('');

    $('cost-legend').innerHTML = slices.map(s => {
      const pct = total > 0 ? Math.round((s.val / total) * 100) : 0;
      const pctStr = pct === 0 && s.val > 0 ? '<1%' : pct + '%';
      return `<div class="legend-item">
        <span class="legend-swatch seg-${s.key}"></span>
        <div class="legend-text">
          <span class="legend-name">${s.label}</span>
          <span class="legend-val">${money(s.val)}</span>
          <span class="legend-pct">${pctStr}</span>
        </div>
      </div>`;
    }).join('');
  }

  function renderSpoolBench(r) {
    const batch = isBatchMode(state, r);

    // Real .gcode.3mf thumbnail card
    const card = $('slicer-card');
    if (state.loadedFile) {
      card.hidden = false;
      const wrap = $('slicer-thumb-wrap');
      if (state.loadedFile.imgUrl) {
        wrap.hidden = false;
        $('slicer-img').src = state.loadedFile.imgUrl;
      } else {
        wrap.hidden = true;
      }
      $('slicer-badge').textContent = state.loadedFile.plateCount > 1
        ? `PLATE 1 OF ${state.loadedFile.plateCount} (ALL ${state.loadedFile.plateCount} TOTALED)`
        : 'SLICED PLATE 1';
      $('slicer-mat-pill').innerHTML = `<span class="slicer-dot" style="background:${state.loadedFile.color}"></span>${escapeHtml(state.loadedFile.material)}`;
      $('slicer-parts').textContent = `${state.loadedFile.parts.length} ${state.loadedFile.parts.length === 1 ? 'object' : 'objects'}: ${state.loadedFile.parts.join(', ')}`;
      $('slicer-stats').textContent = `${fmtGrams(state.loadedFile.weight)} g · ${fmtDur(state.loadedFile.hours * 60 + state.loadedFile.mins)} · read offline`;
    } else {
      card.hidden = true;
    }

    // Visual Spool Ring scaled to active spool size (1 kg / 0.5 kg / 250 g)
    const sizeLbl = spoolSizeLabel(state.spoolGrams);
    $('spool-svg-wrap').innerHTML = buildSpoolSvg(r.totalGrams, state.spoolGrams, state.color);
    $('spool-headline').textContent = batch
      ? `${fmtGrams(r.totalGrams)} g ${state.material} · ${r.qty}-piece total`
      : `${fmtGrams(r.totalGrams)} g ${state.material}`;

    const leftGrams = Math.max(0, Math.round(state.spoolGrams - r.totalGrams));
    if (r.totalGrams <= state.spoolGrams) {
      $('spool-readout').textContent = `${leftGrams.toLocaleString('en-US')} g left on a ${sizeLbl} spool`;
    } else {
      $('spool-readout').textContent = `${(r.totalGrams / state.spoolGrams).toFixed(2)} × ${sizeLbl} spools needed`;
    }

    // Explicit input labels (zero silent 3x ambiguity!)
    if (!batch) {
      $('grams-label').textContent = 'Filament weight';
      $('time-label').textContent = 'Print time';
    } else if (state.inputBasis === 'plate') {
      $('grams-label').textContent = 'Grams / plate';
      $('time-label').textContent = 'Time / plate';
    } else {
      $('grams-label').textContent = 'Grams / piece';
      $('time-label').textContent = 'Time / piece';
    }

    // Explicit electricity scope
    $('power-summary').textContent = batch
      ? `Electricity: ${money(r.power)} total (${state.watts} W · $${state.electric}/kWh)`
      : `Electricity: ${money(r.power)} (${state.watts} W · $${state.electric}/kWh)`;

    // 4 mainstream preset swatches (PLA, PETG, ABS, TPU)
    const row = $('swatch-row');
    row.innerHTML = SWATCHES.map(sw => {
      const pressed = state.swatchId === sw.id;
      return `<button type="button" class="swatch-btn" data-swatch="${sw.id}" aria-pressed="${pressed}">
        <span class="swatch-dot" style="background:${sw.color}"></span>
        <span>${sw.label} $${sw.price}</span>
      </button>`;
    }).join('');

    row.querySelectorAll('.swatch-btn').forEach(btn => {
      btn.onclick = () => {
        const sw = SWATCHES.find(x => x.id === btn.dataset.swatch);
        if (!sw) return;
        markEdited();
        state.swatchId = sw.id;
        state.material = sw.label;
        state.spoolPrice = sw.price;
        state.spoolGrams = sw.spoolGrams;
        state.color = sw.color;
        state.isEstimatedPrice = false;
        $('spool-price-input').value = String(sw.price);
        $('spool-size-select').value = String(sw.spoolGrams);
        render();
      };
    });

    // Static non-button tag when an exotic material (e.g. PET-CF) is loaded
    const matTag = $('imported-mat-tag');
    const isPreset = SWATCHES.some(sw => sw.id.toUpperCase() === state.material.toUpperCase());
    if (!isPreset) {
      matTag.hidden = false;
      matTag.innerHTML = `<span class="slicer-dot" style="background:${state.color}"></span>${escapeHtml(state.material)}`;
      $('custom-mat-label').textContent = 'spool price';
    } else {
      matTag.hidden = true;
      $('custom-mat-label').textContent = `${state.material} spool price`;
    }

    const estNote = $('spool-est-note');
    if (state.isEstimatedPrice) {
      estNote.hidden = false;
      estNote.textContent = `Est. $${state.spoolPrice} / ${sizeLbl} for ${state.material} — check your spool`;
    } else {
      estNote.hidden = true;
    }
  }

  function renderBatchDoor(r) {
    const batch = isBatchMode(state, r);

    const badge = $('door-batch-badge');
    if (batch || state.machines > 1) {
      badge.hidden = false;
      const parts = [];
      if (batch) parts.push(`${r.qty} pcs · ${r.plates} ${r.plates === 1 ? 'plate' : 'plates'}`);
      if (state.machines > 1) parts.push(`${state.machines} printers`);
      badge.textContent = parts.join(' · ');
    } else {
      badge.hidden = true;
    }

    $('try-batch-btn').hidden = batch || Boolean(state.loadedFile);
    $('reset-single-btn').hidden = !batch;

    // Show explicit 1-piece vs 1-full-plate basis toggle whenever Per plate > 1
    const basisRow = $('basis-row');
    if (r.pieces > 1 && !isSingleMultiPartPlate(state, r)) {
      basisRow.hidden = false;
      $('basis-piece').setAttribute('aria-pressed', String(state.inputBasis === 'piece'));
      $('basis-plate').setAttribute('aria-pressed', String(state.inputBasis === 'plate'));
    } else {
      basisRow.hidden = true;
    }

    // Build Plate Strip SVG
    const strip = $('plate-strip');
    strip.classList.toggle('is-few', r.plates <= 2);
    const isPlanter = /planter|pot|cup|vase/i.test(state.name) && !state.loadedFile;
    const maxDraw = 6;
    const showPlates = Math.min(r.plates, maxDraw);
    let html = '';

    for (let i = 1; i <= showPlates; i++) {
      const startPiece = (i - 1) * r.pieces;
      const filled = Math.max(0, Math.min(r.pieces, r.qty - startPiece));
      const openOnThis = r.pieces - filled;
      const isJumpNew = state.plateEvent && state.plateEvent.type === 'jump' && i === r.plates;
      const isFilledNow = state.plateEvent && state.plateEvent.type === 'filled' && i === r.plates;

      let tagHtml = '';
      if (isJumpNew) tagHtml = `<span class="plate-tag warn">+NEW</span>`;
      else if (openOnThis > 0) {
        tagHtml = state.fullLastPlate
          ? `<span class="plate-tag warn">${openOnThis} extra</span>`
          : `<span class="plate-tag">${openOnThis} open ${openOnThis === 1 ? 'slot' : 'slots'}</span>`;
      } else {
        tagHtml = `<span class="plate-tag ok">Full</span>`;
      }

      html += `<div class="plate-card${isJumpNew ? ' is-new' : ''}${isFilledNow ? ' is-filled' : ''}">
        <div class="plate-card-top">
          <span class="plate-num">PLATE ${i}</span>
          ${tagHtml}
        </div>
        ${buildPlateSvg(filled, r.pieces, state.color, isPlanter, state.fullLastPlate)}
      </div>`;
    }

    if (r.plates > maxDraw) {
      const hiddenPlates = r.plates - maxDraw;
      html += `<div class="plate-overflow-card">
        <div class="plate-overflow-num">+${hiddenPlates} more</div>
        <div class="plate-overflow-sub">${r.plates} total plates · ${r.qty} ${pluralize(state.name, r.qty)}</div>
      </div>`;
    }
    strip.innerHTML = html;

    const partialRow = $('partial-toggle-row');
    if (r.surplus > 0) {
      partialRow.hidden = false;
      $('last-plate-partial').setAttribute('aria-pressed', String(!state.fullLastPlate));
      $('last-plate-full').setAttribute('aria-pressed', String(state.fullLastPlate));
      $('last-plate-full').textContent = `Full plate (prints ${r.surplus} extra)`;
    } else {
      partialRow.hidden = true;
    }

    const note = $('plate-note');
    note.className = 'plate-note';
    if (state.plateEvent && state.plateEvent.type === 'jump') {
      note.classList.add('is-jump');
      const ev = state.plateEvent;
      note.textContent = state.fullLastPlate
        ? `Plate ${ev.plateNum} added (full plate): +${fmtGrams(ev.deltaGrams)} g plastic · +${fmtDur(ev.deltaMins)} print time · ${r.surplus} extra printed unfinished.`
        : `Plate ${ev.plateNum} added (prorated ${r.lastPlateFilled}/${r.pieces}): +${fmtGrams(ev.deltaGrams)} g plastic · +${fmtDur(ev.deltaMins)} print time · ${r.surplus} open ${r.surplus === 1 ? 'slot' : 'slots'}.`;
    } else if (state.plateEvent && state.plateEvent.type === 'filled') {
      note.classList.add('is-free');
      const ev = state.plateEvent;
      note.textContent = state.fullLastPlate
        ? `Filled extra slot on Plate ${ev.plateNum}: +0 g plastic · +0 m print time.`
        : `Added to Plate ${ev.plateNum} (${r.lastPlateFilled}/${r.pieces}): +${fmtGrams(ev.deltaGrams)} g plastic · +${fmtDur(ev.deltaMins)} print time.`;
    } else if (r.surplus > 0) {
      note.textContent = state.fullLastPlate
        ? `Locked full plates make ${r.plates * r.pieces} ${pluralize(state.name, r.plates * r.pieces)} — ${r.surplus} extra burns ${fmtGrams(r.extraGramsIfFull)} g & ${fmtDur(r.extraMinsIfFull)} unfinished.`
        : `Plate ${r.plates} prints ${r.lastPlateFilled} of ${r.pieces} (${r.surplus} open ${r.surplus === 1 ? 'slot' : 'slots'}) — billed for ${fmtGrams(r.totalGrams)} g & ${fmtDur(r.totalPrintMins)} total.`;
    } else {
      note.textContent = `${r.plates} full ${r.plates === 1 ? 'plate' : 'plates'} — every slot on the bed is ordered (${fmtGrams(r.fullPlateGrams)} g · ${fmtDur(r.fullPlateMins)} per full plate).`;
    }

    const reslice = $('reslice-note');
    if (state.perPlateResliceHint && state.inputBasis === 'plate') {
      reslice.hidden = false;
      reslice.textContent = `Full-plate weight & time stay at ${fmtGrams(r.fullPlateGrams)} g / ${fmtDur(r.fullPlateMins)} — update if you resliced.`;
    } else {
      reslice.hidden = true;
    }

    // Finish Clock (1 vs 2 printers) — lane A on 1 printer, A/B on 2 printers!
    $('machines-1').setAttribute('aria-pressed', String(state.machines === 1));
    $('machines-2').setAttribute('aria-pressed', String(state.machines === 2));

    const savedMins = r.elapsed1 - r.elapsed2;
    $('clock-stats').innerHTML = `
      <div class="clock-stat is-active">
        <div class="clock-stat-k">Non-stop print time (${state.machines} ${state.machines === 1 ? 'printer' : 'printers'})</div>
        <div class="clock-stat-v">${fmtDur(r.activeElapsed)}</div>
        <div class="clock-stat-s">${clockTurnaroundNote(r.activeElapsed, r.activeSwaps, state.setup, r.plates)}</div>
      </div>
      <div class="clock-stat">
        <div class="clock-stat-k">Total machine hours</div>
        <div class="clock-stat-v">${fmtDur(r.totalPrintMins)}</div>
        <div class="clock-stat-s">${r.plates} ${r.plates === 1 ? 'plate' : 'plates'}${r.surplus > 0 && !state.fullLastPlate ? ' (last prorated)' : ''} · ${fmtDur(r.fullPlateMins)}/full plate</div>
      </div>
    `;

    const maxScale = Math.max(r.elapsed1, 1);
    const drawLane = (items, hasFreeSlot) => {
      let inner = '';
      items.forEach((item, i) => {
        if (i > 0 && state.setup > 0) {
          const gw = (state.setup / maxScale) * 100;
          inner += `<div class="tl-gap" style="width:${Math.max(gw, 0.8).toFixed(2)}%" title="${state.setup}m bed swap"></div>`;
        }
        const pw = (item.dur / maxScale) * 100;
        const isNew = state.plateEvent && state.plateEvent.type === 'jump' && item.plateNum === r.plates;
        const lbl = item.partial ? `P${item.plateNum}*` : `P${item.plateNum}`;
        inner += `<div class="tl-block${isNew ? ' is-new-plate' : ''}" style="width:${pw.toFixed(2)}%" title="Plate ${item.plateNum}: ${fmtDur(item.dur)}">${lbl}</div>`;
      });
      if (hasFreeSlot) {
        const fw = (r.fullPlateMins / maxScale) * 100;
        if (items.length > 0 && state.setup > 0) {
          inner += `<div class="tl-gap" style="width:0.8%;opacity:0.25"></div>`;
        }
        inner += `<div class="tl-free" style="max-width:${fw.toFixed(2)}%">Free slot</div>`;
      }
      return inner;
    };

    const allPlates = r.plateDurs.map((dur, idx) => ({
      plateNum: idx + 1,
      dur,
      partial: idx === r.plates - 1 && r.lastPlateRatio < 0.999
    }));
    const bHasFree = r.laneA.length > r.laneB.length;

    $('clock-diagram').innerHTML = `
      <div class="tl-group${state.machines === 1 ? ' is-selected' : ''}">
        <div class="tl-head">
          <span class="tl-name">1 printer (non-stop)</span>
          <span class="tl-total">${fmtDur(r.elapsed1)}</span>
        </div>
        <div class="tl-lane">
          <span class="tl-lane-lbl">A</span>
          <div class="tl-track">${drawLane(allPlates, false)}</div>
        </div>
      </div>

      <div class="tl-group${state.machines === 2 ? ' is-selected' : ''}">
        <div class="tl-head">
          <span class="tl-name">2 printers (side by side)</span>
          <span class="tl-total">${fmtDur(r.elapsed2)}</span>
        </div>
        <div class="tl-lane">
          <span class="tl-lane-lbl">A</span>
          <div class="tl-track">${drawLane(r.laneA, false)}</div>
        </div>
        <div class="tl-lane">
          <span class="tl-lane-lbl">B</span>
          <div class="tl-track">${drawLane(r.laneB, bHasFree)}</div>
        </div>
      </div>
    `;

    const partialNote = r.lastPlateRatio < 0.999 ? ' (*partial plate)' : '';
    $('clock-caption').textContent = r.plates >= 2
      ? `2 printers cut non-stop run time by ${fmtDur(savedMins)}${partialNote}, while total machine hours stay ${fmtDur(r.totalPrintMins)}.`
      : `1 plate runs in ${fmtDur(r.elapsed1)} non-stop.`;
  }

  function buildCustomerMessage(r, chosenPrice) {
    if (isSingleMultiPartPlate(state, r) && state.loadedFile) {
      const partList = state.loadedFile.uniqueParts.join(' + ');
      return `Hi — I can print the ${r.pieces}-part plate (${partList}) for ${money(chosenPrice)}. Let me know if you'd like me to get it started!`;
    }
    const cleanName = state.name.trim();
    const total = Math.round(chosenPrice * 100) * r.qty / 100;
    if (r.qty === 1) {
      const subject = cleanName ? `1 ${cleanName}` : 'this';
      return `Hi — I can print ${subject} for ${money(total)}. Let me know if you'd like me to get it started!`;
    }
    const item = pluralize(cleanName, r.qty);
    return `Hi — I can print ${r.qty} ${item} for ${money(total)} total (${money(chosenPrice)} each). Let me know if you'd like me to get them started!`;
  }

  function renderQuoteDoor(r) {
    const badge = $('door-quote-badge');
    const tags = [];
    if (state.includeWear) tags.push(`+${money(r.wearCost)} wear`);
    if (state.includeLabor) tags.push(`+${money(r.laborCost)} time`);
    if (state.failure > 0) tags.push(`+${state.failure}% fail`);
    if (state.savedQuote) tags.push('Quote locked');
    if (tags.length) {
      badge.hidden = false;
      badge.textContent = tags.join(' · ');
    } else {
      badge.hidden = true;
    }

    // Opt-in 1: Machine wear & upkeep
    $('wear-off').setAttribute('aria-pressed', String(!state.includeWear));
    $('wear-on').setAttribute('aria-pressed', String(state.includeWear));
    $('wear-fields').hidden = !state.includeWear;
    $('wear-preview-sub').textContent = state.includeWear
      ? `${fmtDur(r.totalPrintMins)} print × $${state.wearRate.toFixed(2)}/h = ${money(r.wearCost)} (nozzles, belts & plates)`
      : `Off · Would add ${money(r.wearCostIfOn)} at $${state.wearRate.toFixed(2)}/h for nozzles & plates.`;

    // Opt-in 2: Hands-on time
    $('labor-off').setAttribute('aria-pressed', String(!state.includeLabor));
    $('labor-on').setAttribute('aria-pressed', String(state.includeLabor));
    $('labor-fields').hidden = !state.includeLabor;
    $('labor-preview-sub').textContent = state.includeLabor
      ? `${fmtDur(r.handsMins)} hands-on (${state.setup}m/plate + ${state.finish}m/pc) @ $${state.wage}/h = ${money(r.laborCost)}`
      : `Off · Would add ${fmtDur(r.handsMins)} (${money(r.laborCostIfOn)} at $${state.wage}/h) to the top total.`;

    // Failure presets + custom input
    document.querySelectorAll('[data-fail]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.fail) === state.failure));
    });
    if (document.activeElement !== $('failure-input')) {
      $('failure-input').value = String(state.failure);
    }

    // Extras scope (per order vs per piece)
    $('extras-order').setAttribute('aria-pressed', String(state.extrasBasis === 'order'));
    $('extras-piece').setAttribute('aria-pressed', String(state.extrasBasis === 'piece'));
    $('extras-unit-suffix').textContent = state.extrasBasis === 'piece' ? '/ piece' : '/ order';

    // Customer Quote controls & transparent math presets
    const plateMode = isSingleMultiPartPlate(state, r);
    $('quote-price-label').textContent = plateMode ? 'Your price / plate' : (r.qty === 1 ? 'Your price' : 'Your price / piece');

    const baseCostUnit = plateMode ? r.orderTotal : r.unitCost;
    const matUnit = plateMode ? r.materialsOrder : r.materialsUnit;

    const materialsVal = Math.ceil(matUnit * 100) / 100;
    const coverVal = Math.ceil(baseCostUnit * 100) / 100;
    const margin25Val = Math.ceil(baseCostUnit * 1.25 * 100) / 100;
    const doubleVal = Math.ceil(baseCostUnit * 2 * 100) / 100;

    if (state.quoteAuto && !state.needsNewPrice) {
      state.quotePrice = coverVal;
    }

    const priceInput = $('quote-price-input');
    if (document.activeElement !== priceInput) {
      priceInput.value = state.quotePrice !== null && Number.isFinite(state.quotePrice)
        ? state.quotePrice.toFixed(2)
        : '';
    }

    const rawChips = [];
    const addChip = (label, val) => {
      if (!rawChips.some(c => Math.abs(c.val - val) < 0.005)) {
        rawChips.push({ label, val });
      }
    };
    if (state.needsNewPrice && state.savedQuote) {
      const keepTotal = plateMode ? state.savedQuote.price : state.savedQuote.price * r.qty;
      addChip(`Keep ${money(state.savedQuote.price)} (${money(keepTotal)})`, state.savedQuote.price);
    }
    if (materialsVal < coverVal - 0.02) {
      addChip(`Materials only (${money(materialsVal)})`, materialsVal);
    }
    addChip(`Cover cost (${money(coverVal)})`, coverVal);
    addChip(`+25% margin (${money(margin25Val)})`, margin25Val);
    addChip(`2× cost (${money(doubleVal)})`, doubleVal);

    const chipBox = $('price-chips');
    chipBox.innerHTML = rawChips.map((c, idx) => {
      const active = state.quotePrice !== null && Math.abs(state.quotePrice - c.val) < 0.005;
      return `<button type="button" class="chip-btn" data-chip="${idx}" aria-pressed="${active}">${c.label}</button>`;
    }).join('');
    chipBox.querySelectorAll('.chip-btn').forEach(btn => {
      btn.onclick = () => {
        const chosen = rawChips[Number(btn.dataset.chip)];
        state.quotePrice = chosen.val;
        state.quoteAuto = false;
        state.needsNewPrice = false;
        priceInput.value = chosen.val.toFixed(2);
        render();
      };
    });

    const hasPrice = state.quotePrice !== null && Number.isFinite(state.quotePrice) && state.quotePrice >= 0;
    const marginEl = $('private-margin-line');
    const slipText = $('slip-text');
    const saveBtn = $('save-quote-btn');
    const copyBtn = $('copy-reply-btn');

    if (hasPrice) {
      const orderPrice = plateMode ? state.quotePrice : (Math.round(state.quotePrice * 100) * r.qty / 100);
      const diff = orderPrice - r.orderTotal;
      marginEl.className = 'private-margin-line ' + (diff >= -0.005 ? 'ok' : 'warn');
      marginEl.textContent = diff >= -0.005
        ? `Private check: ${money(orderPrice)} total covers your ${money(r.orderTotal)} cost (+${money(Math.max(0, diff))} over cost)`
        : `Private check: ${money(orderPrice)} total is ${money(Math.abs(diff))} under your ${money(r.orderTotal)} cost`;

      slipText.classList.remove('is-empty');
      slipText.textContent = buildCustomerMessage(r, state.quotePrice);
      saveBtn.disabled = false;
      saveBtn.textContent = plateMode ? 'Lock plate quote' : (r.qty === 1 ? 'Lock quote' : `Lock ${r.qty}-piece quote`);
      copyBtn.disabled = false;
    } else {
      marginEl.className = 'private-margin-line';
      marginEl.textContent = `Private check: cost floor is ${money(coverVal)} ${plateMode ? 'per plate' : 'each'} (${money(r.orderTotal)} total)`;
      slipText.classList.add('is-empty');
      slipText.textContent = `Pick a price above for ${r.qty} ${pluralize(state.name, r.qty)} to draft the buyer reply.`;
      saveBtn.disabled = true;
      saveBtn.textContent = plateMode ? 'Lock plate quote' : `Lock ${r.qty}-piece quote`;
      copyBtn.disabled = true;
    }

    const guard = $('quote-guard');
    if (state.needsNewPrice && state.savedQuote) {
      guard.hidden = false;
      guard.textContent = `Order changed from ${state.savedQuote.qty} to ${r.qty} ${pluralize('piece', r.qty)} (new cost floor ${money(coverVal)}/ea). Pick a new price — your locked ${state.savedQuote.qty}-piece quote (${money(state.savedQuote.total)}) stays untouched below.`;
    } else {
      guard.hidden = true;
    }

    const savedBox = $('saved-quote-box');
    if (state.savedQuote) {
      savedBox.hidden = false;
      const stale = state.savedQuote.qty !== r.qty;
      $('saved-quote-label').textContent = stale
        ? `LOCKED ${state.savedQuote.qty}-PIECE QUOTE · ${money(state.savedQuote.total)} (PROTECTED)`
        : `LOCKED ${state.savedQuote.qty}-PIECE QUOTE · ${money(state.savedQuote.total)}`;
      $('saved-quote-text').textContent = state.savedQuote.text;
    } else {
      savedBox.hidden = true;
    }
  }

  function renderPayoffDoor(r) {
    const badge = $('door-payoff-badge');
    if (state.includePrinter) {
      badge.hidden = false;
      badge.textContent = `+${money(r.printerCost)} in total`;
    } else {
      badge.hidden = true;
    }

    $('printer-off').setAttribute('aria-pressed', String(!state.includePrinter));
    $('printer-on').setAttribute('aria-pressed', String(state.includePrinter));

    $('printer-rate-explain').textContent =
      `At ${state.weekly} h/wk over ${state.months} mo, a $${state.printer.toLocaleString('en-US')} printer is ${money(r.hourlyMachineRate)}/print-hr (${money(r.printerCostIfOn)} for this run).`;

    const axes = computeMatrixAxes(state, r);
    const { rows, cols, monthlyHoursCap } = axes;

    $('matrix-col-axis').textContent = axes.platePriceMode
      ? 'Sell price / plate →'
      : (r.qty === 1 ? 'Sell price / print →' : 'Sell price / piece →');

    const rowIdx = Math.min(3, Math.max(0, state.matrixSel.rowIdx));
    const colIdx = Math.min(3, Math.max(0, state.matrixSel.colIdx));
    state.matrixSel = { rowIdx, colIdx };

    const grid = $('payoff-grid');
    let html = `<div class="m-corner"></div>`;
    cols.forEach(p => {
      const pTxt = Number.isInteger(p) ? `$${p}` : money(p);
      html += `<div class="m-colhead">${pTxt}</div>`;
    });

    let activeEval = null;
    rows.forEach((ordersMo, rIdx) => {
      html += `<div class="m-rowhead">${ordersMo}/mo</div>`;
      cols.forEach((priceUnit, cIdx) => {
        const ev = evalPayoffCell(state, r, priceUnit, ordersMo, axes);
        const isSelected = rIdx === rowIdx && cIdx === colIdx;
        if (isSelected) activeEval = ev;

        let cls = 'm-cell ';
        let valTxt = '';
        let subTxt = '';

        if (ev.overCap) {
          cls += 'is-over';
          valTxt = '—';
          subTxt = 'over cap';
        } else if (ev.balance >= 0) {
          cls += 'is-good';
          valTxt = signedDollars(ev.balance);
          subTxt = ev.payoffMonths ? `${ev.payoffMonths} mo` : 'paid';
        } else {
          cls += 'is-short';
          valTxt = signedDollars(ev.balance);
          subTxt = 'short';
        }

        const aria = `${ordersMo} orders a month at ${money(priceUnit)}: ${ev.overCap ? 'over printer hour limit' : valTxt + ' ' + subTxt}`;
        html += `<button type="button" class="${cls}" data-r="${rIdx}" data-c="${cIdx}" aria-pressed="${isSelected}" aria-label="${aria}">
          <span class="m-val">${valTxt}</span>
          <span class="m-sub">${subTxt}</span>
        </button>`;
      });
    });

    grid.innerHTML = html;
    grid.querySelectorAll('.m-cell').forEach(btn => {
      btn.onclick = () => {
        state.matrixSel = { rowIdx: Number(btn.dataset.r), colIdx: Number(btn.dataset.c) };
        render();
      };
    });

    const vCard = $('payoff-verdict');
    const vMain = $('verdict-main');
    const vSub = $('verdict-sub');
    const useBtn = $('use-payoff-price');
    const totalMachineCost = state.printer * state.machines;
    const printerLabel = state.machines === 2
      ? `$${totalMachineCost.toLocaleString('en-US')} for 2 printers`
      : `$${totalMachineCost.toLocaleString('en-US')} printer`;

    const counted = ['plastic', 'electricity'];
    if (state.includeWear) counted.push('wear');
    if (state.includeLabor) counted.push('your time');
    const afterWords = counted.length > 2
      ? `after ${counted.slice(0, -1).join(', ')}, and ${counted[counted.length - 1]}`
      : `after ${counted.join(' and ')}`;

    const priceLabel = Number.isInteger(activeEval.priceUnit) ? `$${activeEval.priceUnit}` : money(activeEval.priceUnit);
    const unitWord = axes.platePriceMode ? 'per plate' : (r.qty === 1 ? 'per print' : 'each');

    vCard.className = 'verdict-card';
    if (activeEval.overCap) {
      vCard.classList.add('is-over');
      vMain.textContent = `${activeEval.ordersPerMonth} orders/mo needs ${Math.round(activeEval.neededHours)} printer hours/mo — past your ${Math.round(monthlyHoursCap)} h/mo limit.`;
      vSub.textContent = `At ${state.weekly} h/wk on ${state.machines} ${state.machines === 1 ? 'printer' : 'printers'}, up to ${axes.maxOrders} orders/mo fit (${fmtDur(r.totalPrintMins)} per order).`;
    } else if (activeEval.balance >= 0) {
      vMain.textContent = `At ${priceLabel} ${unitWord} and ${activeEval.ordersPerMonth} orders/mo, the ${printerLabel} pays off in ${activeEval.payoffMonths} ${activeEval.payoffMonths === 1 ? 'month' : 'months'} — leaving ${signedDollars(activeEval.balance)} ${afterWords}.`;
      vSub.textContent = `${activeEval.ordersPerMonth * state.months} orders in ${state.months} mo · ${money(activeEval.marginOrder)} toward printer per order · ${Math.round(activeEval.neededHours)} of ${Math.round(monthlyHoursCap)} h/mo used.`;
    } else {
      vCard.classList.add('is-short');
      const neededUnit = (r.operatingOrder / axes.unitsPerOrder) + totalMachineCost / (state.months * activeEval.ordersPerMonth * axes.unitsPerOrder);
      vMain.textContent = `At ${priceLabel} ${unitWord} and ${activeEval.ordersPerMonth} orders/mo, you finish ${signedDollars(activeEval.balance)} short of the ${printerLabel} after ${state.months} months.`;
      vSub.textContent = `Charge at least ${money(neededUnit)} ${unitWord} at ${activeEval.ordersPerMonth} orders/mo to pay off in ${state.months} months · ${Math.round(activeEval.neededHours)} of ${Math.round(monthlyHoursCap)} h/mo used.`;
    }

    useBtn.textContent = `Use ${priceLabel} in quote →`;
    useBtn.onclick = () => {
      state.quotePrice = activeEval.priceUnit;
      state.quoteAuto = false;
      state.needsNewPrice = false;
      $('quote-price-input').value = activeEval.priceUnit.toFixed(2);
      const qDoor = $('quote');
      qDoor.open = true;
      render();
      qDoor.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    $('payoff-key').textContent =
      `Green = pays off $${totalMachineCost.toLocaleString('en-US')} within ${state.months} mo (+ surplus) · Red = falls short · Based on ${state.weekly} h/wk × ${state.machines} ${state.machines === 1 ? 'printer' : 'printers'} (${Math.round(monthlyHoursCap)} h/mo cap).`;
  }

  // Pin & Compare Setups (localStorage)
  function readSetups() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  function writeSetups(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {}
  }

  function renderCompareDoor(r) {
    const grid = $('saved-setups-grid');
    const list = readSetups();
    const badge = $('door-compare-badge');
    if (list.length) {
      badge.hidden = false;
      badge.textContent = `${list.length} pinned`;
    } else {
      badge.hidden = true;
    }

    if (!list.length) {
      grid.innerHTML = `<p class="setups-empty">Pin this setup, then change filament, spool size, or batch size to compare them side by side.</p>`;
      return;
    }

    grid.innerHTML = list.map((item, idx) => {
      const sr = calc(item.snapshot);
      const diff = sr.orderTotal - r.orderTotal;
      let deltaCls = 'same';
      let deltaTxt = 'Same';
      if (diff < -0.005) {
        deltaCls = 'cheaper';
        deltaTxt = `−${money(Math.abs(diff))}`;
      } else if (diff > 0.005) {
        deltaCls = 'pricier';
        deltaTxt = `+${money(diff)}`;
      }
      const extras = [
        `${sr.qty} ${pluralize(item.snapshot.name, sr.qty)}`,
        `${escapeHtml(item.snapshot.material)} $${item.snapshot.spoolPrice}/${spoolSizeLabel(item.snapshot.spoolGrams)}`,
        `${fmtGrams(sr.totalGrams)} g`
      ];
      if (item.snapshot.includeWear) extras.push(`$${item.snapshot.wearRate.toFixed(2)}/h wear`);
      if (item.snapshot.includeLabor) extras.push(`$${item.snapshot.wage}/h time`);
      if (item.snapshot.includePrinter) extras.push(`$${item.snapshot.printer} printer`);
      return `<div class="setup-card">
        <div class="setup-card-top">
          <div class="setup-name">${escapeHtml(item.label)}</div>
          <span class="setup-delta ${deltaCls}">${deltaTxt}</span>
        </div>
        <div class="setup-nums">${money(sr.orderTotal)} <span>${sr.qty > 1 ? `(${money(sr.unitCost)}/ea)` : 'total'}</span></div>
        <div class="setup-meta">${extras.join(' · ')}</div>
        <div class="setup-actions">
          <button type="button" class="btn-tiny" data-load-setup="${idx}">Load</button>
          <button type="button" class="btn-tiny muted" data-del-setup="${idx}">Remove</button>
        </div>
      </div>`;
    }).join('');

    grid.querySelectorAll('[data-load-setup]').forEach(btn => {
      btn.onclick = () => {
        const target = readSetups()[Number(btn.dataset.loadSetup)];
        if (!target) return;
        Object.assign(state, target.snapshot);
        state.isExample = false;
        state.plateEvent = null;
        state.perPlateResliceHint = false;
        syncInputsFromState();
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };
    });

    grid.querySelectorAll('[data-del-setup]').forEach(btn => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.delSetup);
        writeSetups(readSetups().filter((_, i) => i !== idx));
        render();
      };
    });
  }

  async function copyText(text, btn) {
    const orig = btn.textContent;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch {}
      ta.remove();
    }
    btn.textContent = 'Copied ✓';
    setTimeout(() => { btn.textContent = orig; }, 1600);
  }

  function syncInputsFromState() {
    $('grams-input').value = String(state.grams);
    $('hours-input').value = String(state.hours);
    $('mins-input').value = String(state.mins);
    $('spool-price-input').value = String(state.spoolPrice);
    $('spool-size-select').value = String(state.spoolGrams);
    $('watts-input').value = String(state.watts);
    $('electric-input').value = String(state.electric);
    $('qty-input').value = String(state.qty);
    $('pieces-input').value = String(state.pieces);
    $('wear-rate-input').value = state.wearRate.toFixed(2);
    $('setup-input').value = String(state.setup);
    $('finish-input').value = String(state.finish);
    $('wage-input').value = String(state.wage);
    $('failure-input').value = String(state.failure);
    $('other-input').value = String(state.other);
    $('printer-input').value = String(state.printer);
    $('months-input').value = String(state.months);
    $('weekly-input').value = String(state.weekly);
    $('item-name-input').value = state.name;
  }

  function render() {
    const r = calc(state);
    renderTopBar();
    renderHero(r);
    renderSpoolBench(r);
    renderBatchDoor(r);
    renderQuoteDoor(r);
    renderPayoffDoor(r);
    renderCompareDoor(r);
  }

  function handleHashDoor() {
    const id = (location.hash || '').replace(/^#/, '');
    if (['batch', 'quote', 'payoff', 'compare'].includes(id)) {
      const door = $(id);
      if (door && door.tagName === 'DETAILS') {
        door.open = true;
        setTimeout(() => door.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
      }
    }
  }

  function bindEvents() {
    document.querySelectorAll('#scope-switch button').forEach(btn => {
      btn.onclick = () => { state.scope = btn.dataset.scope; render(); };
    });

    // Core 3 inputs
    $('grams-input').addEventListener('input', e => {
      const v = parseFloat(e.target.value);
      if (Number.isFinite(v) && v > 0) {
        markEdited();
        state.grams = v;
        state.plateEvent = null;
        state.perPlateResliceHint = false;
        render();
      }
    });
    $('hours-input').addEventListener('input', e => {
      const v = parseInt(e.target.value, 10);
      if (Number.isFinite(v) && v >= 0) {
        markEdited();
        state.hours = v;
        if (state.hours === 0 && state.mins === 0) {
          state.mins = 1;
          $('mins-input').value = '1';
        }
        state.plateEvent = null;
        state.perPlateResliceHint = false;
        render();
      }
    });
    $('mins-input').addEventListener('input', e => {
      const v = parseInt(e.target.value, 10);
      if (Number.isFinite(v) && v >= 0 && v <= 59) {
        markEdited();
        state.mins = v;
        if (state.hours === 0 && state.mins === 0) state.mins = 1;
        state.plateEvent = null;
        state.perPlateResliceHint = false;
        render();
      }
    });
    $('spool-price-input').addEventListener('input', e => {
      const v = parseFloat(e.target.value);
      if (Number.isFinite(v) && v >= 0) {
        markEdited();
        state.spoolPrice = v;
        state.isEstimatedPrice = false;
        const matched = SWATCHES.find(sw => sw.id === state.swatchId && sw.price === v && sw.spoolGrams === state.spoolGrams);
        if (!matched) state.swatchId = null;
        render();
      }
    });
    $('spool-size-select').addEventListener('change', e => {
      const g = parseInt(e.target.value, 10);
      if (Number.isFinite(g) && g > 0) {
        markEdited();
        state.spoolGrams = g;
        state.isEstimatedPrice = false;
        const matched = SWATCHES.find(sw => sw.id === state.swatchId && sw.price === state.spoolPrice && sw.spoolGrams === g);
        if (!matched) state.swatchId = null;
        render();
      }
    });

    // Inline electricity disclosure
    $('power-edit-btn').onclick = () => {
      const ed = $('power-editor');
      const open = ed.hidden;
      ed.hidden = !open;
      $('power-edit-btn').setAttribute('aria-expanded', String(open));
      if (open) $('watts-input').focus();
    };
    $('power-done-btn').onclick = () => {
      $('power-editor').hidden = true;
      $('power-edit-btn').setAttribute('aria-expanded', 'false');
    };

    const bindNum = (id, key, min, max) => {
      $(id).addEventListener('input', e => {
        const v = parseFloat(e.target.value);
        if (Number.isFinite(v) && v >= min && v <= max) {
          state[key] = v;
          render();
        }
      });
    };
    bindNum('watts-input', 'watts', 0, 5000);
    bindNum('electric-input', 'electric', 0, 5);
    bindNum('wear-rate-input', 'wearRate', 0, 50);
    bindNum('setup-input', 'setup', 0, 240);
    bindNum('finish-input', 'finish', 0, 240);
    bindNum('wage-input', 'wage', 0, 500);
    bindNum('failure-input', 'failure', 0, 60);
    bindNum('other-input', 'other', 0, 5000);
    bindNum('printer-input', 'printer', 50, 50000);
    bindNum('months-input', 'months', 1, 120);
    bindNum('weekly-input', 'weekly', 1, 168);

    // Door 1: Batch steppers, input basis & partial plate
    $('qty-minus').onclick = () => setQty(state.qty - 1);
    $('qty-plus').onclick = () => setQty(state.qty + 1);
    $('qty-input').addEventListener('change', e => {
      const v = parseInt(e.target.value, 10);
      if (Number.isFinite(v) && v >= 1) setQty(v);
      else e.target.value = String(state.qty);
    });
    $('pieces-minus').onclick = () => setPieces(state.pieces - 1);
    $('pieces-plus').onclick = () => setPieces(state.pieces + 1);
    $('pieces-input').addEventListener('change', e => {
      const v = parseInt(e.target.value, 10);
      if (Number.isFinite(v) && v >= 1) setPieces(v);
      else e.target.value = String(state.pieces);
    });

    $('basis-piece').onclick = () => { state.inputBasis = 'piece'; state.perPlateResliceHint = false; state.plateEvent = null; render(); };
    $('basis-plate').onclick = () => { state.inputBasis = 'plate'; state.plateEvent = null; render(); };

    $('try-batch-btn').onclick = () => {
      markEdited();
      state.qty = 8;
      state.pieces = 3;
      state.inputBasis = 'plate'; // 127 g / 5h 20m is for the 3-piece plate in this preset
      state.plateEvent = null;
      state.perPlateResliceHint = false;
      $('qty-input').value = '8';
      $('pieces-input').value = '3';
      render();
    };
    $('reset-single-btn').onclick = resetToSinglePrint;

    $('last-plate-partial').onclick = () => { state.fullLastPlate = false; state.plateEvent = null; render(); };
    $('last-plate-full').onclick = () => { state.fullLastPlate = true; state.plateEvent = null; render(); };

    $('machines-1').onclick = () => { state.machines = 1; render(); };
    $('machines-2').onclick = () => { state.machines = 2; render(); };

    // Door 2: Charging someone
    $('wear-off').onclick = () => { state.includeWear = false; render(); };
    $('wear-on').onclick = () => { state.includeWear = true; render(); };
    $('labor-off').onclick = () => { state.includeLabor = false; render(); };
    $('labor-on').onclick = () => { state.includeLabor = true; render(); };

    document.querySelectorAll('[data-fail]').forEach(btn => {
      btn.onclick = () => {
        state.failure = Number(btn.dataset.fail);
        $('failure-input').value = String(state.failure);
        render();
      };
    });

    $('extras-order').onclick = () => { state.extrasBasis = 'order'; render(); };
    $('extras-piece').onclick = () => { state.extrasBasis = 'piece'; render(); };

    $('item-name-input').addEventListener('input', e => {
      markEdited();
      state.name = e.target.value;
      render();
    });
    $('quote-price-input').addEventListener('input', e => {
      const raw = e.target.value.trim();
      state.quoteAuto = false;
      if (raw === '') {
        state.quotePrice = null;
      } else {
        const v = parseFloat(raw);
        if (Number.isFinite(v) && v >= 0) {
          state.quotePrice = v;
          state.needsNewPrice = false;
        }
      }
      render();
    });

    $('save-quote-btn').onclick = () => {
      if (state.quotePrice === null || !Number.isFinite(state.quotePrice)) return;
      const r = calc(state);
      const plateMode = isSingleMultiPartPlate(state, r);
      const total = plateMode ? state.quotePrice : (Math.round(state.quotePrice * 100) * r.qty / 100);
      state.savedQuote = {
        qty: r.qty,
        name: state.name,
        price: state.quotePrice,
        total,
        text: buildCustomerMessage(r, state.quotePrice)
      };
      state.needsNewPrice = false;
      render();
    };
    $('copy-reply-btn').onclick = () => {
      if (state.quotePrice === null) return;
      copyText(buildCustomerMessage(calc(state), state.quotePrice), $('copy-reply-btn'));
    };
    $('copy-saved-btn').onclick = () => {
      if (state.savedQuote) copyText(state.savedQuote.text, $('copy-saved-btn'));
    };
    $('clear-saved-btn').onclick = () => {
      state.savedQuote = null;
      state.needsNewPrice = false;
      render();
    };

    // Door 3: Printer payoff
    $('printer-off').onclick = () => { state.includePrinter = false; render(); };
    $('printer-on').onclick = () => { state.includePrinter = true; render(); };

    // Door 4: Pin current setup
    $('save-setup-btn').onclick = () => {
      const customLabel = $('setup-name-input').value.trim();
      const autoLabel = `${state.material} · ${fmtGrams(state.grams)} g${state.qty > 1 ? ` · ${state.qty} pcs` : ''}`;
      const snapshot = {
        name: state.name, qty: state.qty, pieces: state.pieces, inputBasis: state.inputBasis,
        grams: state.grams, hours: state.hours, mins: state.mins, material: state.material,
        swatchId: state.swatchId, spoolPrice: state.spoolPrice, spoolGrams: state.spoolGrams,
        color: state.color, isEstimatedPrice: state.isEstimatedPrice, fullLastPlate: state.fullLastPlate,
        watts: state.watts, electric: state.electric, includeWear: state.includeWear, wearRate: state.wearRate,
        includeLabor: state.includeLabor, wage: state.wage, setup: state.setup, finish: state.finish,
        failure: state.failure, other: state.other, extrasBasis: state.extrasBasis,
        includePrinter: state.includePrinter, printer: state.printer, months: state.months,
        weekly: state.weekly, machines: state.machines
      };
      const list = readSetups();
      list.unshift({ label: customLabel || autoLabel, snapshot });
      writeSetups(list.slice(0, 8));
      $('setup-name-input').value = '';
      render();
    };

    $('clear-file-btn').onclick = clearFileToStarter;
    const fileInput = $('file-input');
    $('drop-btn').onclick = () => fileInput.click();

    async function handleFiles(files) {
      if (!files || !files.length) return;
      try {
        const info = await parseDroppedFile(files[0]);
        applyLoadedFile(info);
      } catch (err) {
        const errEl = $('file-error');
        errEl.textContent = err && err.message ? err.message : 'Could not read that file.';
        errEl.hidden = false;
      }
      fileInput.value = '';
    }

    fileInput.addEventListener('change', e => handleFiles(e.target.files));

    let dragDepth = 0;
    const overlay = $('drop-overlay');
    window.addEventListener('dragenter', e => {
      if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) {
        e.preventDefault();
        dragDepth++;
        overlay.hidden = false;
      }
    });
    window.addEventListener('dragover', e => {
      if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault();
    });
    window.addEventListener('dragleave', () => {
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) overlay.hidden = true;
    });
    window.addEventListener('drop', e => {
      e.preventDefault();
      dragDepth = 0;
      overlay.hidden = true;
      handleFiles(e.dataTransfer && e.dataTransfer.files);
    });

    window.addEventListener('hashchange', handleHashDoor);
  }

  function applyQueryParams() {
    const q = new URLSearchParams(location.search);
    const g = parseFloat(q.get('g'));
    if (!Number.isFinite(g) || g <= 0) return;
    state.isExample = false;
    state.grams = g;
    const h = parseInt(q.get('h'), 10);
    const m = parseInt(q.get('m'), 10);
    if (Number.isFinite(h) && h >= 0) state.hours = Math.min(500, h);
    if (Number.isFinite(m) && m >= 0) state.mins = Math.min(59, m);
    const mat = (q.get('mat') || '').trim().toUpperCase();
    if (mat) {
      const sw = SWATCHES.find(s => s.id === mat);
      if (sw) {
        state.material = sw.id;
        state.swatchId = sw.id;
        state.spoolPrice = sw.price;
        state.spoolGrams = sw.spoolGrams;
        state.color = sw.color;
        state.isEstimatedPrice = false;
      } else {
        state.material = mat;
        state.swatchId = null;
        state.color = '#2B3036';
      }
    }
    const price = parseFloat(q.get('price'));
    if (Number.isFinite(price) && price >= 0) state.spoolPrice = price;
    const spool = parseInt(q.get('spool'), 10);
    if (spool === 1000 || spool === 500 || spool === 250) state.spoolGrams = spool;
    const watts = parseFloat(q.get('watts'));
    if (Number.isFinite(watts) && watts >= 0) state.watts = watts;
    const rate = parseFloat(q.get('rate'));
    if (Number.isFinite(rate) && rate >= 0) state.electric = rate;
  }

  bindEvents();
  applyQueryParams();
  syncInputsFromState();
  render();
  handleHashDoor();
})();
