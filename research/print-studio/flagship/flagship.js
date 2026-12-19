'use strict';

(() => {
  const SWATCHES = [
    { id: 'PLA', label: 'PLA', perKg: 20, color: '#D9481E' },
    { id: 'PETG', label: 'PETG', perKg: 24, color: '#0E5A52' },
    { id: 'ABS', label: 'ABS', perKg: 26, color: '#234E82' },
    { id: 'PET-GF', label: 'PET-GF', perKg: 45, color: '#2B3036' }
  ];

  const MATERIAL_DEFAULT_PRICE = {
    PLA: 20,
    'PLA+': 22,
    'PLA-CF': 38,
    PETG: 24,
    'PETG-CF': 40,
    ABS: 26,
    ASA: 30,
    TPU: 32,
    'PET-GF': 45,
    'PET-CF': 95,
    'PA-CF': 85,
    PA6: 75,
    PC: 50
  };

  const STARTER = Object.freeze({
    name: 'Planter',
    qty: 8,
    pieces: 3,
    grams: 127,
    hours: 5,
    mins: 20,
    material: 'PLA',
    swatchId: 'PLA',
    perKg: 20,
    color: '#D9481E',
    isEstimatedPrice: false,
    fullLastPlate: false,
    printer: 400,
    lastPrinter: 400,
    months: 24,
    weekly: 20,
    machines: 1,
    wage: 18,
    setup: 2,
    finish: 2,
    design: 0,
    labor: true,
    failure: 0,
    watts: 100,
    electric: 0.15,
    other: 0,
    scope: 'piece',
    quotePrice: null,
    quoteAuto: true
  });

  const STORAGE_KEY = 'flagship.printbench.setups.v2';

  const state = {
    ...STARTER,
    isExample: true,
    loadedFile: null, // { filename, parts[], uniqueParts[], plateCount, weight, hours, mins, material, color, imgUrl }
    hasDistinctParts: false,
    plateEvent: null,
    perPlateResliceHint: false,
    matrixSel: { rowIdx: 1, colIdx: 2 },
    savedQuote: null,
    needsNewPrice: false
  };

  const $ = id => document.getElementById(id);

  // Formatting helpers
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

  function pluralize(name, n) {
    const clean = (name || 'part').trim();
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

  function snapPrice(raw, minFloor) {
    let step = raw < 10 ? 0.5 : raw < 40 ? 1 : 5;
    let val = Math.ceil(raw / step) * step;
    if (val <= minFloor + 0.01) val = Math.ceil((minFloor + step * 0.5) / step) * step;
    return Number(val.toFixed(2));
  }

  function realDaysNote(elapsedMins, swaps) {
    const swapWord = swaps === 1 ? '1 bed swap' : swaps + ' bed swaps';
    if (elapsedMins <= 480) {
      return swaps > 0 ? `Same day · incl. ${swapWord}` : 'Same day · single run';
    }
    if (elapsedMins <= 960) {
      return `~2 days with normal swaps`;
    }
    const days = Math.max(2, Math.ceil(elapsedMins / 480));
    return `~${days} days with normal swaps`;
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

    const plateMins = Math.max(1, Math.round(s.hours) * 60 + Math.round(s.mins));
    const plateDurs = Array.from({ length: plates }, (_, i) =>
      i === plates - 1 ? plateMins * lastPlateRatio : plateMins
    );

    const totalGrams = effectivePlates * s.grams;
    const totalPrintMins = effectivePlates * plateMins;

    const plastic = (totalGrams * s.perKg) / 1000;
    const power = (totalPrintMins / 60) * (s.watts / 1000) * s.electric;
    const hourlyMachine = s.printer > 0 ? (s.printer * 12) / (s.weekly * 52 * s.months) : 0;
    const printerCost = (totalPrintMins / 60) * hourlyMachine;

    const handsMins = s.design + s.setup * plates + s.finish * qty;
    const laborCost = s.labor ? (handsMins / 60) * s.wage : 0;

    const failRate = Math.min(90, Math.max(0, s.failure));
    const failFactor = failRate > 0 ? (failRate / (100 - failRate)) : 0;
    const failedEffective = failFactor * effectivePlates;
    const failedPhysical = failFactor * plates;

    const repeatPlastic = (s.grams * s.perKg) / 1000;
    const repeatPower = (plateMins / 60) * (s.watts / 1000) * s.electric;
    const repeatMachine = (plateMins / 60) * hourlyMachine;
    const repeatSetup = s.labor ? (s.setup / 60) * s.wage : 0;

    const failureCost = failedEffective * (repeatPlastic + repeatPower + repeatMachine) + failedPhysical * repeatSetup;
    const wasteExtras = failureCost + s.other;

    const orderTotal = plastic + printerCost + power + laborCost + wasteExtras;
    const unitCost = orderTotal / qty;
    const materialsOrder = plastic + power + s.other + failedEffective * (repeatPlastic + repeatPower);
    const materialsUnit = materialsOrder / qty;

    // Operating cost excludes printer recovery so payoff matrix never double-counts the machine
    const operatingOrder = plastic + power + laborCost + s.other + failedEffective * (repeatPlastic + repeatPower) + failedPhysical * repeatSetup;
    const operatingUnit = operatingOrder / qty;

    // 1 full plate (filled to `pieces`)
    const platePlastic = (s.grams * s.perKg) / 1000;
    const platePower = (plateMins / 60) * (s.watts / 1000) * s.electric;
    const platePrinter = (plateMins / 60) * hourlyMachine;
    const plateHands = s.setup + s.finish * pieces;
    const plateLabor = s.labor ? (plateHands / 60) * s.wage : 0;
    const plateWaste = failFactor * (repeatPlastic + repeatPower + repeatMachine + repeatSetup) + (s.other / plates);
    const plateTotal = platePlastic + platePower + platePrinter + plateLabor + plateWaste;

    // Exact non-stop elapsed clock times for 1 vs 2 printers using consolidated bed swap `s.setup`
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

    // Extra cost of full last plate vs prorated
    const extraGramsIfFull = surplus > 0 ? (surplus / pieces) * s.grams : 0;
    const extraMinsIfFull = surplus > 0 ? (surplus / pieces) * plateMins : 0;

    return {
      qty, pieces, plates, surplus, lastPlateFilled, lastPlateRatio, effectivePlates,
      plateMins, plateDurs, totalGrams, totalPrintMins,
      plastic, power, printerCost, handsMins, laborCost, failureCost, wasteExtras,
      orderTotal, unitCost, materialsOrder, materialsUnit, operatingOrder, operatingUnit,
      platePlastic, platePower, platePrinter, plateLabor, plateWaste, plateTotal,
      elapsed1, elapsed2, activeElapsed, swaps1, swaps2, activeSwaps, laneA, laneB,
      extraGramsIfFull, extraMinsIfFull, hourlyMachine
    };
  }

  // Dynamic Payoff Matrix axes — all 4 rows cleanly reachable whenever maxOrders >= 4!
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
    } else if (maxOrders <= 12) {
      rows = [1, Math.round(maxOrders * 0.3), Math.round(maxOrders * 0.65), maxOrders];
    } else {
      const r1 = Math.max(2, Math.round(maxOrders * 0.15));
      const r2 = Math.max(r1 + 1, Math.round(maxOrders * 0.35));
      const r3 = Math.max(r2 + 1, Math.round(maxOrders * 0.65));
      rows = [r1, r2, r3, maxOrders];
    }
    // Strictly ascending unique ints
    for (let i = 1; i < 4; i++) {
      if (rows[i] <= rows[i - 1]) rows[i] = rows[i - 1] + 1;
    }

    const refOrders = rows[1];
    const machineInvestment = (s.printer > 0 ? s.printer : (s.lastPrinter || 400)) * s.machines;
    const needPerPiece = r.operatingUnit + machineInvestment / (s.months * refOrders * r.qty);

    let step;
    if (needPerPiece < 4) step = 0.5;
    else if (needPerPiece < 12) step = 1;
    else if (needPerPiece < 30) step = 2;
    else step = 5;

    const snap = v => Math.max(step, Math.round(v / step) * step);
    let c1 = snap(needPerPiece);
    let c0 = Math.max(step, Number((c1 - step).toFixed(2)));
    if (c0 <= r.operatingUnit && c1 - r.operatingUnit > step * 0.6) {
      c0 = snap(r.operatingUnit + step * 0.35);
    }
    if (c0 >= c1) c1 = Number((c0 + step).toFixed(2));
    const c2 = Number((c1 + (step < 1 ? 1 : step)).toFixed(2));
    const c3 = Number((c2 + (step < 1 ? 1 : step * 2)).toFixed(2));
    const cols = [c0, c1, c2, c3];

    return { rows, cols, monthlyHoursCap, hoursPerOrder, maxOrders };
  }

  function evalPayoffCell(s, r, priceEach, ordersPerMonth, monthlyHoursCap, hoursPerOrder) {
    const neededHours = ordersPerMonth * hoursPerOrder;
    const overCap = neededHours > monthlyHoursCap + 1e-6;
    const revenueOrder = Math.round(priceEach * 100) * r.qty / 100;
    const marginCents = Math.round(revenueOrder * 100) - Math.round(r.operatingOrder * 100);
    const marginOrder = marginCents / 100;
    const totalProceeds = marginOrder * ordersPerMonth * s.months;
    const machineTarget = s.printer * s.machines;
    const balance = totalProceeds - machineTarget;
    const payoffMonths = (machineTarget > 0 && marginCents > 0)
      ? Math.ceil(Math.round(machineTarget * 100) / (marginCents * ordersPerMonth))
      : null;

    return {
      priceEach, ordersPerMonth, neededHours, overCap,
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
    state.hasDistinctParts = info.uniqueParts.length > 1;
    state.name = state.hasDistinctParts ? 'part' : info.uniqueParts[0];
    state.scope = state.hasDistinctParts ? 'plate' : 'piece';
    state.material = info.material;
    state.color = info.color;

    const exactSwatch = SWATCHES.find(sw => sw.id.toUpperCase() === info.material.toUpperCase());
    if (exactSwatch) {
      state.swatchId = exactSwatch.id;
      state.perKg = exactSwatch.perKg;
      state.isEstimatedPrice = false;
    } else {
      state.swatchId = null;
      state.perKg = MATERIAL_DEFAULT_PRICE[info.material.toUpperCase()] || 45;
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

  function resetExample() {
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

  // Order quantity step with Plate Jump detection + Quote Scope Protection
  function setQty(nextQty) {
    const clamped = Math.max(1, Math.min(500, Math.round(nextQty)));
    if (clamped === state.qty) return;
    markEdited();

    const oldQty = state.qty;
    const oldPlates = Math.ceil(oldQty / state.pieces);
    const newPlates = Math.ceil(clamped / state.pieces);
    const plateMins = Math.max(1, state.hours * 60 + state.mins);

    if (newPlates > oldPlates) {
      const ratio = state.fullLastPlate ? 1 : (1 / state.pieces);
      state.plateEvent = {
        type: 'jump',
        plateNum: newPlates,
        deltaGrams: state.grams * ratio,
        deltaMins: plateMins * ratio
      };
    } else if (newPlates === oldPlates && clamped > oldQty) {
      const addedPieces = clamped - oldQty;
      state.plateEvent = {
        type: 'filled',
        plateNum: newPlates,
        deltaGrams: state.fullLastPlate ? 0 : (addedPieces / state.pieces) * state.grams,
        deltaMins: state.fullLastPlate ? 0 : (addedPieces / state.pieces) * plateMins,
        deltaFinish: addedPieces * state.finish
      };
    } else {
      state.plateEvent = null;
    }

    state.qty = clamped;

    // Locked quote scope protection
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
    state.perPlateResliceHint = true;
    $('pieces-input').value = String(clamped);
    render();
  }

  // SVG Builders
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
          // Locked full plate: extra piece is physically printed (muted hatched)
          if (isPlanter) {
            shapes += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="url(#${uid})" stroke="#6B6252" stroke-width="1.6" stroke-dasharray="3.5 2.5"/>`;
          } else {
            const bw = r * 1.85, bh = r * 1.55;
            shapes += `<rect x="${(cx - bw / 2).toFixed(1)}" y="${(cy - bh / 2).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="3.5" fill="url(#${uid})" stroke="#6B6252" stroke-width="1.6" stroke-dasharray="3.5 2.5"/>`;
          }
        } else {
          // Default prorated partial plate: clean OPEN EMPTY BED SLOT (zero plastic!)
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

  function buildSpoolSvg(totalGrams, color) {
    const pct = (totalGrams / 1000) * 100;
    const clamped = Math.min(100, Math.max(0, pct));
    const r = 36;
    const circ = 2 * Math.PI * r;
    const dash = (clamped / 100) * circ;
    const centerText = pct > 999 ? (totalGrams / 1000).toFixed(0) + 'kg'
      : pct >= 100 ? (totalGrams / 1000).toFixed(1) + '×'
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

  // Renderers
  function renderTopBar() {
    const pill = $('source-pill');
    const resetBtn = $('reset-example');
    if (state.loadedFile) {
      pill.textContent = '✓ ' + state.loadedFile.filename;
      pill.title = state.loadedFile.filename;
      pill.classList.add('loaded');
      resetBtn.textContent = 'Clear file';
      resetBtn.hidden = false;
    } else if (state.isExample) {
      pill.textContent = 'Example: 8 planters (3/plate)';
      pill.title = '';
      pill.classList.remove('loaded');
      resetBtn.hidden = true;
    } else {
      pill.textContent = 'Custom bench';
      pill.title = '';
      pill.classList.remove('loaded');
      resetBtn.textContent = 'Reset example';
      resetBtn.hidden = false;
    }
  }

  function renderHero(r) {
    const plateSummary = r.surplus > 0
      ? (state.fullLastPlate
        ? `${r.plates} full plates (${r.surplus} extra)`
        : `${r.plates - 1 > 0 ? (r.plates - 1) + ' full + ' : ''}1 partial plate (${r.lastPlateFilled}/${r.pieces})`)
      : `${r.plates} full ${r.plates === 1 ? 'plate' : 'plates'}`;

    const handsTxt = state.labor ? ` · ${fmtDur(r.handsMins)} hands-on` : ' · hands-on off';
    $('hero-context').textContent =
      `${plateSummary} · ${fmtGrams(r.totalGrams)} g ${state.material} · ${fmtDur(r.totalPrintMins)} print${handsTxt}`;

    // Scope switch labels
    $('scope-piece-btn').textContent = state.hasDistinctParts ? 'Per part avg' : 'Per piece';
    $('scope-plate-btn').textContent = state.hasDistinctParts ? `Per plate (${r.pieces} parts)` : `Per plate (${r.pieces})`;
    $('scope-order-btn').textContent = state.hasDistinctParts && r.plates === 1
      ? 'Full job'
      : `${r.qty}-${state.hasDistinctParts ? 'part' : 'piece'} order`;

    document.querySelectorAll('.scope-switch button').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.scope === state.scope));
    });

    const itemPlural = pluralize(state.name, r.qty);
    let total, unitLabel, pairHtml, parts;

    if (state.scope === 'piece') {
      total = r.unitCost;
      unitLabel = state.hasDistinctParts ? '/ part avg' : '/ piece';
      pairHtml = `<strong>${money(r.orderTotal)}</strong> total for ${r.qty} ${itemPlural} (${r.plates} ${r.plates === 1 ? 'plate' : 'plates'})`;
      parts = [
        { key: 'plastic', label: 'Plastic', val: r.plastic / r.qty, off: false },
        { key: 'printer', label: 'Printer', val: r.printerCost / r.qty, off: state.printer === 0, offText: 'paid off' },
        { key: 'power', label: 'Power', val: r.power / r.qty, off: false },
        { key: 'labor', label: 'Your work', val: r.laborCost / r.qty, off: !state.labor, offText: 'off' }
      ];
      if (r.wasteExtras > 0.001) {
        parts.push({ key: 'waste', label: 'Failures & extras', val: r.wasteExtras / r.qty, off: false });
      }
    } else if (state.scope === 'plate') {
      total = r.plateTotal;
      unitLabel = state.hasDistinctParts ? `/ plate (${r.pieces} parts)` : `/ full plate (${r.pieces})`;
      pairHtml = state.hasDistinctParts && r.plates === 1
        ? `<strong>${money(r.orderTotal)}</strong> total for this ${r.pieces}-part plate · ${fmtGrams(r.totalGrams)} g ${state.material}`
        : `<strong>${money(r.orderTotal)}</strong> total for ${r.qty} ${itemPlural} (${r.plates} ${r.plates === 1 ? 'plate' : 'plates'})`;
      parts = [
        { key: 'plastic', label: 'Plastic', val: r.platePlastic, off: false },
        { key: 'printer', label: 'Printer', val: r.platePrinter, off: state.printer === 0, offText: 'paid off' },
        { key: 'power', label: 'Power', val: r.platePower, off: false },
        { key: 'labor', label: 'Your work', val: r.plateLabor, off: !state.labor, offText: 'off' }
      ];
      if (r.plateWaste > 0.001) {
        parts.push({ key: 'waste', label: 'Failures & extras', val: r.plateWaste, off: false });
      }
    } else {
      total = r.orderTotal;
      unitLabel = `for ${r.qty} ${itemPlural}`;
      pairHtml = state.hasDistinctParts
        ? `<strong>${money(r.plateTotal)}</strong> per plate · ${r.plates} ${r.plates === 1 ? 'plate' : 'plates'}`
        : `<strong>${money(r.unitCost)}</strong> / piece across ${r.plates} ${r.plates === 1 ? 'plate' : 'plates'}`;
      parts = [
        { key: 'plastic', label: 'Plastic', val: r.plastic, off: false },
        { key: 'printer', label: 'Printer', val: r.printerCost, off: state.printer === 0, offText: 'paid off' },
        { key: 'power', label: 'Power', val: r.power, off: false },
        { key: 'labor', label: 'Your work', val: r.laborCost, off: !state.labor, offText: 'off' }
      ];
      if (r.wasteExtras > 0.001) {
        parts.push({ key: 'waste', label: 'Failures & extras', val: r.wasteExtras, off: false });
      }
    }

    $('hero-amount').textContent = money(total);
    $('hero-unit').textContent = unitLabel;
    $('hero-pair').innerHTML = pairHtml;

    // Proportional Cost Ruler
    $('cost-bar').innerHTML = parts
      .filter(p => p.val > 0.0001)
      .map(p => {
        const pct = total > 0 ? (p.val / total) * 100 : 0;
        const visualPct = Math.max(pct, 1.5);
        return `<div class="cost-seg seg-${p.key}" style="width:${visualPct.toFixed(2)}%" title="${p.label}: ${money(p.val)} (${Math.round(pct)}%)"></div>`;
      })
      .join('');

    $('cost-legend').innerHTML = parts.map(p => {
      const pct = total > 0 ? Math.round((p.val / total) * 100) : 0;
      const pctStr = p.off ? p.offText : (pct === 0 && p.val > 0 ? '<1%' : pct + '%');
      return `<div class="legend-item${p.off ? ' is-off' : ''}">
        <span class="legend-swatch seg-${p.key}"></span>
        <div class="legend-text">
          <span class="legend-name">${p.label}</span>
          <span class="legend-val">${money(p.val)}</span>
          <span class="legend-pct">${pctStr}</span>
        </div>
      </div>`;
    }).join('');

    // Switches + visible hands-on chip + printer utilization basis
    $('labor-on').textContent = `ON · $${state.wage}/h`;
    $('labor-on').setAttribute('aria-pressed', String(state.labor));
    $('labor-off').setAttribute('aria-pressed', String(!state.labor));

    $('hands-chip').textContent = state.labor
      ? `${fmtDur(r.handsMins)} hands-on · edit`
      : `${fmtDur(r.handsMins)} hands-on (off)`;

    const targetPrinter = state.printer > 0 ? state.printer : state.lastPrinter;
    $('printer-payoff').textContent = `Pay off $${targetPrinter.toLocaleString('en-US')} (${state.weekly} h/wk)`;
    $('printer-payoff').setAttribute('aria-pressed', String(state.printer > 0));
    $('printer-paid').setAttribute('aria-pressed', String(state.printer === 0));
  }

  function renderBuildPlates(r) {
    // Slicer .gcode.3mf real plate preview card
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
      // Clean material pill: swatch dot + material name only (no raw hex!)
      $('slicer-mat-pill').innerHTML = `<span class="slicer-dot" style="background:${state.loadedFile.color}"></span>${escapeHtml(state.loadedFile.material)}`;
      $('slicer-parts').textContent = `${state.loadedFile.parts.length} ${state.loadedFile.parts.length === 1 ? 'object' : 'objects'}: ${state.loadedFile.parts.join(', ')}`;
      $('slicer-stats').textContent = `${fmtGrams(state.loadedFile.weight)} g · ${fmtDur(state.loadedFile.hours * 60 + state.loadedFile.mins)} · read offline`;
    } else {
      card.hidden = true;
    }

    // Hide redundant abstract PLATE 1 square when a single-plate .gcode.3mf preview is already shown
    const strip = $('plate-strip');
    const hideRedundantSinglePlate = Boolean(state.loadedFile && state.loadedFile.imgUrl && r.plates === 1 && r.surplus === 0);

    if (hideRedundantSinglePlate) {
      strip.hidden = true;
    } else {
      strip.hidden = false;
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
        if (isJumpNew) {
          tagHtml = `<span class="plate-tag warn">+NEW</span>`;
        } else if (openOnThis > 0) {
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
    }

    // 1-tap Partial vs Full Last Plate toggle (only when a partial plate exists)
    const partialRow = $('partial-toggle-row');
    if (r.surplus > 0) {
      partialRow.hidden = false;
      $('last-plate-partial').setAttribute('aria-pressed', String(!state.fullLastPlate));
      $('last-plate-full').setAttribute('aria-pressed', String(state.fullLastPlate));
      $('last-plate-full').textContent = `Full plate (prints ${r.surplus} extra)`;
    } else {
      partialRow.hidden = true;
    }

    // Clear bench explanation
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
        ? `Filled extra slot on Plate ${ev.plateNum}: +0 g plastic · +0 m print time` + (state.labor ? ` · +${ev.deltaFinish} m finishing.` : '.')
        : `Added to Plate ${ev.plateNum} (${r.lastPlateFilled}/${r.pieces}): +${fmtGrams(ev.deltaGrams)} g plastic · +${fmtDur(ev.deltaMins)} print time.`;
    } else if (r.surplus > 0) {
      if (state.fullLastPlate) {
        note.textContent = `Locked full plates make ${r.plates * r.pieces} ${pluralize(state.name, r.plates * r.pieces)} — ${r.surplus} extra burns ${fmtGrams(r.extraGramsIfFull)} g & ${fmtDur(r.extraMinsIfFull)} unfinished.`;
      } else {
        note.textContent = `Plate ${r.plates} prints ${r.lastPlateFilled} of ${r.pieces} (${r.surplus} open ${r.surplus === 1 ? 'slot' : 'slots'}) — billed for ${fmtGrams(r.totalGrams)} g & ${fmtDur(r.totalPrintMins)} total.`;
      }
    } else {
      note.textContent = state.loadedFile && r.plates === 1
        ? `1 full plate from slicer — increase Order above to quote multiple plates.`
        : `${r.plates} full ${r.plates === 1 ? 'plate' : 'plates'} — every slot on the bed is ordered.`;
    }

    // Gentle reslice reminder when user manually changes Per plate
    const reslice = $('reslice-note');
    if (state.perPlateResliceHint) {
      reslice.hidden = false;
      reslice.textContent = `Plate grams & time stay at ${fmtGrams(state.grams)} g / ${fmtDur(r.plateMins)} — update if you resliced.`;
    } else {
      reslice.hidden = true;
    }
  }

  function renderSpool(r) {
    $('spool-svg-wrap').innerHTML = buildSpoolSvg(r.totalGrams, state.color);
    $('spool-cost-tag').textContent = `${money(r.plastic)} total plastic`;

    const spoolsUsed = r.totalGrams / 1000;
    const leftGrams = Math.max(0, Math.round(1000 - r.totalGrams));
    const plateWord = r.plates === 1 ? 'plate' : 'plates';
    if (r.totalGrams <= 1000) {
      $('spool-readout').innerHTML = `<strong>${fmtGrams(r.totalGrams)} g</strong> across ${r.plates} ${plateWord} · ${leftGrams.toLocaleString('en-US')} g left on 1 kg spool`;
    } else {
      $('spool-readout').innerHTML = `<strong>${fmtGrams(r.totalGrams)} g</strong> (${spoolsUsed.toFixed(2)} × 1 kg spools) across ${r.plates} ${plateWord}`;
    }

    // 4 clean preset swatches (NO orphan Custom pill!)
    const row = $('swatch-row');
    row.innerHTML = SWATCHES.map(sw => {
      const pressed = state.swatchId === sw.id;
      return `<button type="button" class="swatch-btn" data-swatch="${sw.id}" aria-pressed="${pressed}">
        <span class="swatch-dot" style="background:${sw.color}"></span>
        <span>${sw.label} $${sw.perKg}</span>
      </button>`;
    }).join('');

    row.querySelectorAll('.swatch-btn').forEach(btn => {
      btn.onclick = () => {
        const sw = SWATCHES.find(x => x.id === btn.dataset.swatch);
        if (!sw) return;
        markEdited();
        state.swatchId = sw.id;
        state.material = sw.label;
        state.perKg = sw.perKg;
        state.color = sw.color;
        state.isEstimatedPrice = false;
        $('perkg-input').value = String(sw.perKg);
        render();
      };
    });

    // Show active exotic material badge only when non-preset material is loaded (e.g. PET-CF)
    const matBadge = $('custom-mat-badge');
    const isPreset = SWATCHES.some(sw => sw.id.toUpperCase() === state.material.toUpperCase());
    if (!isPreset) {
      matBadge.hidden = false;
      matBadge.innerHTML = `<span class="slicer-dot" style="background:${state.color};border-color:rgba(255,255,255,0.65)"></span>${escapeHtml(state.material)}`;
      $('custom-mat-label').textContent = 'spool price';
    } else {
      matBadge.hidden = true;
      $('custom-mat-label').textContent = `${state.material} spool price`;
    }

    // Honest estimate note for guessed .3mf filament price
    const estNote = $('spool-est-note');
    if (state.isEstimatedPrice) {
      estNote.hidden = false;
      estNote.textContent = `Est. $${state.perKg}/kg for ${state.material} — check your spool`;
    } else {
      estNote.hidden = true;
    }

    // Failure buffer quick pills
    document.querySelectorAll('[data-fail]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.fail) === state.failure));
    });
  }

  function renderPayoff(r) {
    const axes = computeMatrixAxes(state, r);
    const { rows, cols, monthlyHoursCap, hoursPerOrder } = axes;

    const headAction = $('payoff-head-action');
    const totalMachineCost = state.printer * state.machines;
    if (state.printer > 0) {
      $('payoff-heading').textContent = state.machines === 2
        ? `Could this pay for two $${state.printer.toLocaleString('en-US')} printers ($${totalMachineCost.toLocaleString('en-US')})?`
        : `Could this pay for a $${state.printer.toLocaleString('en-US')} printer?`;
      headAction.innerHTML = '';
    } else {
      $('payoff-heading').textContent = `${state.months}-month net profit (printer already paid off)`;
      headAction.innerHTML = `<button type="button" id="try-new-printer-btn" class="btn-inline">Test a $${state.lastPrinter} printer</button>`;
      $('try-new-printer-btn').onclick = () => {
        state.printer = state.lastPrinter || 400;
        $('printer-input').value = String(state.printer);
        render();
      };
    }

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
      cols.forEach((priceEach, cIdx) => {
        const ev = evalPayoffCell(state, r, priceEach, ordersMo, monthlyHoursCap, hoursPerOrder);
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
          subTxt = totalMachineCost > 0
            ? (ev.payoffMonths ? `${ev.payoffMonths} mo` : 'paid')
            : 'net';
        } else {
          cls += 'is-short';
          valTxt = signedDollars(ev.balance);
          subTxt = 'short';
        }

        const aria = `${ordersMo} orders a month at ${money(priceEach)} each: ${ev.overCap ? 'over printer hour limit' : valTxt + ' ' + subTxt}`;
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

    // Plain-English verdict
    const vCard = $('payoff-verdict');
    const vMain = $('verdict-main');
    const vSub = $('verdict-sub');
    const useBtn = $('use-payoff-price');
    const afterWords = state.labor ? 'after plastic, power, and your time' : 'after plastic and power (your time not counted)';
    const printerLabel = state.machines === 2
      ? `$${totalMachineCost.toLocaleString('en-US')} for 2 printers`
      : `$${totalMachineCost.toLocaleString('en-US')} printer`;

    vCard.className = 'verdict-card';
    const priceLabel = Number.isInteger(activeEval.priceEach) ? `$${activeEval.priceEach}` : money(activeEval.priceEach);

    if (activeEval.overCap) {
      vCard.classList.add('is-over');
      vMain.textContent = `${activeEval.ordersPerMonth} orders/mo needs ${Math.round(activeEval.neededHours)} printer hours/mo — past your ${Math.round(monthlyHoursCap)} h/mo limit.`;
      vSub.textContent = `At ${state.weekly} h/wk on ${state.machines} ${state.machines === 1 ? 'printer' : 'printers'}, up to ${axes.maxOrders} orders/mo fit (${fmtDur(r.totalPrintMins)} per order).`;
    } else if (totalMachineCost === 0) {
      if (activeEval.balance < 0) vCard.classList.add('is-short');
      vMain.textContent = `At ${priceLabel} each and ${activeEval.ordersPerMonth} orders/mo, you net ${signedDollars(activeEval.balance)} over ${state.months} months ${afterWords}.`;
      vSub.textContent = `${activeEval.ordersPerMonth * state.months} orders (${money(activeEval.marginOrder)} net per ${r.qty}-piece order) · ${Math.round(activeEval.neededHours)} of ${Math.round(monthlyHoursCap)} h/mo used.`;
    } else if (activeEval.balance >= 0) {
      vMain.textContent = `At ${priceLabel} each and ${activeEval.ordersPerMonth} orders/mo, the ${printerLabel} pays off in ${activeEval.payoffMonths} ${activeEval.payoffMonths === 1 ? 'month' : 'months'} — leaving ${signedDollars(activeEval.balance)} ${afterWords}.`;
      vSub.textContent = `${activeEval.ordersPerMonth * state.months} orders in ${state.months} mo · ${money(activeEval.marginOrder)} toward printer per ${r.qty}-piece order · ${Math.round(activeEval.neededHours)} of ${Math.round(monthlyHoursCap)} h/mo used.`;
    } else {
      vCard.classList.add('is-short');
      const neededEach = r.operatingUnit + totalMachineCost / (state.months * activeEval.ordersPerMonth * r.qty);
      vMain.textContent = `At ${priceLabel} each and ${activeEval.ordersPerMonth} orders/mo, you finish ${signedDollars(activeEval.balance)} short of the ${printerLabel} after ${state.months} months.`;
      vSub.textContent = `Charge at least ${money(neededEach)} each at ${activeEval.ordersPerMonth} orders/mo to pay off in ${state.months} months · ${Math.round(activeEval.neededHours)} of ${Math.round(monthlyHoursCap)} h/mo used.`;
    }

    useBtn.textContent = `Use ${priceLabel} in buyer reply →`;
    useBtn.onclick = () => {
      state.quotePrice = activeEval.priceEach;
      state.quoteAuto = false;
      state.needsNewPrice = false;
      $('quote-price-input').value = activeEval.priceEach.toFixed(2);
      render();
      $('reply').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };

    $('payoff-key').textContent = totalMachineCost > 0
      ? `Green = pays off $${totalMachineCost.toLocaleString('en-US')} within ${state.months} mo (+ surplus) · Red = falls short · Based on ${state.weekly} h/wk × ${state.machines} ${state.machines === 1 ? 'printer' : 'printers'} (${Math.round(monthlyHoursCap)} h/mo cap).`
      : `Green = positive ${state.months}-month net · Red = under cost · Based on ${state.weekly} h/wk (${Math.round(monthlyHoursCap)} h/mo cap).`;

    return activeEval;
  }

  function renderTunePreview() {
    const pTxt = state.printer > 0 ? `$${state.printer} printer` : 'Paid-off printer';
    const failTxt = state.failure > 0 ? `${state.failure}% fail buffer` : '0% failure';
    $('tune-preview').textContent = `${pTxt} · ${state.weekly} h/wk · ${state.months} mo · ${failTxt} · ${state.setup}m swap / ${state.finish}m finish · $${state.wage}/h`;
    $('failure-val').textContent = `${state.failure}%`;
  }

  function renderFinishClock(r) {
    $('machines-1').setAttribute('aria-pressed', String(state.machines === 1));
    $('machines-2').setAttribute('aria-pressed', String(state.machines === 2));

    const savedMins = r.elapsed1 - r.elapsed2;
    const daysLine = realDaysNote(r.activeElapsed, r.activeSwaps);

    $('clock-stats').innerHTML = `
      <div class="clock-stat is-active">
        <div class="clock-stat-k">Non-stop print time (${state.machines} ${state.machines === 1 ? 'printer' : 'printers'})</div>
        <div class="clock-stat-v">${fmtDur(r.activeElapsed)}</div>
        <div class="clock-stat-s">${daysLine}</div>
      </div>
      <div class="clock-stat">
        <div class="clock-stat-k">Total machine hours</div>
        <div class="clock-stat-v">${fmtDur(r.totalPrintMins)}</div>
        <div class="clock-stat-s">${r.plates} ${r.plates === 1 ? 'plate' : 'plates'}${r.surplus > 0 && !state.fullLastPlate ? ' (last prorated)' : ''} · ${fmtDur(r.plateMins)}/full plate</div>
      </div>
    `;

    const maxScale = Math.max(r.elapsed1, 1);
    const drawLane = (items, hasFreeSlot) => {
      let inner = '';
      items.forEach((item, i) => {
        if (i > 0 && state.setup > 0) {
          const gw = (state.setup / maxScale) * 100;
          inner += `<div class="tl-gap" style="width:${Math.max(gw, 0.7).toFixed(2)}%" title="${state.setup}m bed swap"></div>`;
        }
        const pw = (item.dur / maxScale) * 100;
        const isNew = state.plateEvent && state.plateEvent.type === 'jump' && item.plateNum === r.plates;
        const lbl = item.partial ? `P${item.plateNum}*` : `P${item.plateNum}`;
        inner += `<div class="tl-block${isNew ? ' is-new-plate' : ''}" style="width:${pw.toFixed(2)}%" title="Plate ${item.plateNum}: ${fmtDur(item.dur)}">${lbl}</div>`;
      });
      if (hasFreeSlot) {
        const fw = (r.plateMins / maxScale) * 100;
        if (items.length > 0 && state.setup > 0) {
          inner += `<div class="tl-gap" style="width:0.7%;opacity:0.25"></div>`;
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
          <span class="tl-lane-lbl">P1</span>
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
    if (r.plates >= 2) {
      $('clock-caption').textContent = `2 printers cut non-stop run time by ${fmtDur(savedMins)}${partialNote}, while total machine hours stay ${fmtDur(r.totalPrintMins)}.`;
    } else {
      $('clock-caption').textContent = `1 plate runs in ${fmtDur(r.elapsed1)} non-stop (${realDaysNote(r.elapsed1, 0).toLowerCase()}).`;
    }
  }

  function isPlateQuoteMode(r) {
    return Boolean(state.hasDistinctParts && r.plates === 1 && state.loadedFile);
  }

  function buildCustomerMessage(r, chosenPrice) {
    if (isPlateQuoteMode(r)) {
      const partList = state.loadedFile.uniqueParts.join(' + ');
      return `Hi — I can print the ${r.pieces}-part plate (${partList}) for ${money(chosenPrice)}. Let me know if you'd like me to get it started!`;
    }
    const total = Math.round(chosenPrice * 100) * r.qty / 100;
    const item = pluralize(state.name, r.qty);
    if (r.qty === 1) {
      return `Hi — I can print 1 ${item} for ${money(total)}. Let me know if you'd like me to get it started!`;
    }
    return `Hi — I can print ${r.qty} ${item} for ${money(total)} total (${money(chosenPrice)} each). Let me know if you'd like me to get them started!`;
  }

  function renderReplySlip(r) {
    const plateMode = isPlateQuoteMode(r);
    $('quote-price-label').textContent = plateMode ? 'Your price / plate' : 'Your price / piece';

    const baseCostUnit = plateMode ? r.orderTotal : r.unitCost;
    const matUnit = plateMode ? r.materialsOrder : r.materialsUnit;

    const materialsVal = Math.ceil(matUnit * 100) / 100;
    const coverVal = Math.ceil(baseCostUnit * 100) / 100;
    const friendVal = snapPrice(coverVal * 1.35, coverVal);
    const shopVal = snapPrice(Math.max(coverVal * 2.2, friendVal + 1), friendVal);

    // Default initial price cleanly matches Cover cost (never a mysterious silent jump!)
    if (state.quoteAuto && !state.needsNewPrice) {
      state.quotePrice = coverVal;
    }

    const priceInput = $('quote-price-input');
    if (document.activeElement !== priceInput) {
      priceInput.value = state.quotePrice !== null && Number.isFinite(state.quotePrice)
        ? state.quotePrice.toFixed(2)
        : '';
    }

    // Deduplicated calm human pricing presets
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
    addChip(`Friend / Coworker (${money(friendVal)})`, friendVal);
    addChip(`Shop rate (${money(shopVal)})`, shopVal);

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

    // Private margin readout strictly OUTSIDE the bordered READY TO SEND card!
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
      saveBtn.textContent = plateMode ? 'Lock plate quote' : `Lock ${r.qty}-piece quote`;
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

    // Scope protection banner
    const guard = $('quote-guard');
    if (state.needsNewPrice && state.savedQuote) {
      guard.hidden = false;
      guard.textContent = `Order changed from ${state.savedQuote.qty} to ${r.qty} pieces (new cost floor ${money(coverVal)}/ea). Pick a new price for ${r.qty} pieces — your locked ${state.savedQuote.qty}-piece quote (${money(state.savedQuote.total)}) stays untouched below.`;
    } else {
      guard.hidden = true;
    }

    // Protected Locked Quote Card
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

  // Bookmark & Compare Setups (localStorage)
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

  function renderSetups(r) {
    const grid = $('saved-setups-grid');
    const list = readSetups();
    if (!list.length) {
      grid.innerHTML = `<p class="setups-empty">Bookmark this setup, then flip filament or printer payoff to compare them side by side.</p>`;
      return;
    }

    grid.innerHTML = list.map((item, idx) => {
      const sr = calc(item.snapshot);
      const diffUnit = sr.unitCost - r.unitCost;
      let deltaCls = 'same';
      let deltaTxt = 'Same';
      if (diffUnit < -0.005) {
        deltaCls = 'cheaper';
        deltaTxt = `−${money(Math.abs(diffUnit))}/ea`;
      } else if (diffUnit > 0.005) {
        deltaCls = 'pricier';
        deltaTxt = `+${money(diffUnit)}/ea`;
      }
      const pTxt = item.snapshot.printer > 0 ? `$${item.snapshot.printer} printer` : 'Paid off';
      const lTxt = item.snapshot.labor ? `$${item.snapshot.wage}/h time` : 'Time off';
      return `<div class="setup-card">
        <div class="setup-card-top">
          <div class="setup-name">${escapeHtml(item.label)}</div>
          <span class="setup-delta ${deltaCls}">${deltaTxt}</span>
        </div>
        <div class="setup-nums">${money(sr.unitCost)} <span>/ ea · ${money(sr.orderTotal)} order</span></div>
        <div class="setup-meta">${sr.qty} × ${escapeHtml(item.snapshot.name)} · ${escapeHtml(item.snapshot.material)} $${item.snapshot.perKg}/kg · ${pTxt} · ${lTxt} · ${fmtDur(sr.activeElapsed)}</div>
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

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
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
    $('qty-input').value = String(state.qty);
    $('pieces-input').value = String(state.pieces);
    $('grams-input').value = String(state.grams);
    $('hours-input').value = String(state.hours);
    $('mins-input').value = String(state.mins);
    $('perkg-input').value = String(state.perKg);
    $('printer-input').value = String(state.printer);
    $('months-input').value = String(state.months);
    $('weekly-input').value = String(state.weekly);
    $('wage-input').value = String(state.wage);
    $('setup-input').value = String(state.setup);
    $('finish-input').value = String(state.finish);
    $('design-input').value = String(state.design);
    $('inline-setup-input').value = String(state.setup);
    $('inline-finish-input').value = String(state.finish);
    $('inline-wage-input').value = String(state.wage);
    $('failure-input').value = String(state.failure);
    $('watts-input').value = String(state.watts);
    $('electric-input').value = String(state.electric);
    $('other-input').value = String(state.other);
    $('item-name-input').value = state.name;
  }

  function render() {
    const r = calc(state);
    renderTopBar();
    renderHero(r);
    renderBuildPlates(r);
    renderSpool(r);
    renderPayoff(r);
    renderTunePreview();
    renderFinishClock(r);
    renderReplySlip(r);
    renderSetups(r);
  }

  function bindEvents() {
    // Scope switch
    document.querySelectorAll('.scope-switch button').forEach(btn => {
      btn.onclick = () => {
        state.scope = btn.dataset.scope;
        render();
      };
    });

    // Quick switches
    $('labor-on').onclick = () => { state.labor = true; render(); };
    $('labor-off').onclick = () => { state.labor = false; render(); };

    $('hands-chip').onclick = () => {
      const editor = $('hands-editor');
      const open = editor.hidden;
      editor.hidden = !open;
      $('hands-chip').setAttribute('aria-expanded', String(open));
      if (open) {
        if (!state.labor) {
          state.labor = true;
          render();
        }
        $('inline-setup-input').focus();
      }
    };
    $('hands-done').onclick = () => {
      $('hands-editor').hidden = true;
      $('hands-chip').setAttribute('aria-expanded', 'false');
    };

    // Two-way inline hands-on inputs
    const bindInlinePair = (inlineId, tuneId, key, min, max) => {
      const update = v => {
        if (Number.isFinite(v) && v >= min && v <= max) {
          state[key] = v;
          $(inlineId).value = String(v);
          $(tuneId).value = String(v);
          render();
        }
      };
      $(inlineId).addEventListener('input', e => update(parseFloat(e.target.value)));
      $(tuneId).addEventListener('input', e => update(parseFloat(e.target.value)));
    };
    bindInlinePair('inline-setup-input', 'setup-input', 'setup', 0, 240);
    bindInlinePair('inline-finish-input', 'finish-input', 'finish', 0, 240);
    bindInlinePair('inline-wage-input', 'wage-input', 'wage', 0, 500);

    $('printer-payoff').onclick = () => {
      if (state.printer === 0) state.printer = state.lastPrinter || 400;
      $('printer-input').value = String(state.printer);
      render();
    };
    $('printer-paid').onclick = () => {
      if (state.printer > 0) state.lastPrinter = state.printer;
      state.printer = 0;
      $('printer-input').value = '0';
      render();
    };

    // Steppers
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

    // Partial vs full last plate toggle
    $('last-plate-partial').onclick = () => {
      state.fullLastPlate = false;
      state.plateEvent = null;
      render();
    };
    $('last-plate-full').onclick = () => {
      state.fullLastPlate = true;
      state.plateEvent = null;
      render();
    };

    // Slicer inputs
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

    // Editable spool price
    $('perkg-input').addEventListener('input', e => {
      const v = parseFloat(e.target.value);
      if (Number.isFinite(v) && v >= 0) {
        markEdited();
        state.perKg = v;
        state.isEstimatedPrice = false;
        const matched = SWATCHES.find(sw => sw.id === state.swatchId && sw.perKg === v);
        if (!matched) state.swatchId = null;
        render();
      }
    });

    // Failure quick pills
    document.querySelectorAll('[data-fail]').forEach(btn => {
      btn.onclick = () => {
        state.failure = Number(btn.dataset.fail);
        $('failure-input').value = String(state.failure);
        render();
      };
    });

    // Tune drawer fields
    const bindNum = (id, key, min, max, onExtra) => {
      $(id).addEventListener('input', e => {
        const v = parseFloat(e.target.value);
        if (Number.isFinite(v) && v >= min && v <= max) {
          state[key] = v;
          if (onExtra) onExtra(v);
          render();
        }
      });
    };
    bindNum('printer-input', 'printer', 0, 50000, v => { if (v > 0) state.lastPrinter = v; });
    bindNum('months-input', 'months', 1, 120);
    bindNum('weekly-input', 'weekly', 1, 168);
    bindNum('design-input', 'design', 0, 600);
    bindNum('failure-input', 'failure', 0, 90);
    bindNum('watts-input', 'watts', 0, 5000);
    bindNum('electric-input', 'electric', 0, 5);
    bindNum('other-input', 'other', 0, 5000);

    // Machines toggle
    $('machines-1').onclick = () => { state.machines = 1; render(); };
    $('machines-2').onclick = () => { state.machines = 2; render(); };

    // Reply slip controls
    $('item-name-input').addEventListener('input', e => {
      markEdited();
      state.name = e.target.value || 'Part';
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
      const plateMode = isPlateQuoteMode(r);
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

    // Bookmark setup to localStorage
    $('save-setup-btn').onclick = () => {
      const customLabel = $('setup-name-input').value.trim();
      const autoLabel = `${state.material} · ${state.printer > 0 ? '$' + state.printer + ' printer' : 'Paid off'} · ${state.qty} pcs`;
      const snapshot = {
        name: state.name, qty: state.qty, pieces: state.pieces, grams: state.grams,
        hours: state.hours, mins: state.mins, material: state.material, swatchId: state.swatchId,
        perKg: state.perKg, color: state.color, isEstimatedPrice: state.isEstimatedPrice,
        fullLastPlate: state.fullLastPlate, printer: state.printer, lastPrinter: state.lastPrinter,
        months: state.months, weekly: state.weekly, machines: state.machines,
        wage: state.wage, setup: state.setup, finish: state.finish, design: state.design,
        labor: state.labor, failure: state.failure, watts: state.watts, electric: state.electric, other: state.other
      };
      const list = readSetups();
      list.unshift({ label: customLabel || autoLabel, snapshot });
      writeSetups(list.slice(0, 8));
      $('setup-name-input').value = '';
      render();
    };

    $('reset-example').onclick = resetExample;

    // File upload & page-wide drag and drop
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
      if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) {
        e.preventDefault();
      }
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
  }

  bindEvents();
  syncInputsFromState();
  render();
})();
