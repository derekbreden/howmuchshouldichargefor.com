'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const {
  calculatePrintCost,
  SWATCHES,
  IDEA_PRESETS,
  sliderRawToScale,
  scaleToSliderRaw,
  resolveDoorMaterial,
} = require('../live/3d-printing-cost-calculator/cost.js');
const {
  parseStl,
  parseGcodeText,
  parseDurationSecs,
  MATERIAL_DEFAULTS,
} = require('../live/3d-printing-cost-calculator/parser.js');

test('Single print defaults keep labor, printer payback, and extras at $0 until opted in', () => {
  const r = calculatePrintCost({
    grams: 127,
    mins: 320,
    spoolPrice: 20,
    spoolG: 1000,
    watts: 100,
    electric: 0.15,
  });
  assert.equal(r.plates, 1);
  assert.equal(r.runs, 1);
  assert.equal(r.plastic, 2.54);
  assert.equal(r.power, 0.08);
  assert.equal(r.labor, 0);
  assert.equal(r.printer, 0);
  assert.equal(r.extras, 0);
  assert.equal(r.total, 2.62);
  assert.equal(r.perPiece, 2.62);
});

test('Progressive disclosure batch, labor, printer payback, and extras reconcile cleanly', () => {
  const r = calculatePrintCost({
    grams: 127,
    mins: 320,
    spoolPrice: 20,
    spoolG: 1000,
    watts: 100,
    electric: 0.15,
    qty: 8,
    pieces: 3,
    extra: 1,
    includeLabor: true,
    designMins: 0,
    setupMins: 10,
    finishMins: 5,
    wage: 18,
    printerPrice: 400,
    weeklyHours: 20,
    months: 24,
    extras: 4,
  });
  // 8 qty / 3 per plate = 3 plates + 1 extra = 4 runs, 1 spare on plate 3
  assert.equal(r.plates, 3);
  assert.equal(r.runs, 4);
  assert.equal(r.surplus, 1);
  assert.equal(r.totalGrams, 508);
  assert.equal(r.totalMins, 1280);
  assert.equal(r.plastic, 10.16);
  assert.equal(r.power, 0.32);
  // Hands-on: 0 + 10*4 + 5*8 = 80 mins at $18/h = $24.00
  assert.equal(r.handsMins, 80);
  assert.equal(r.labor, 24);
  assert.ok(r.printer > 4.0 && r.printer < 4.2, `Expected printer ~$4.10, got ${r.printer}`);
  assert.equal(r.extras, 4);
  assert.equal(r.total, Number((r.plastic + r.power + r.labor + r.printer + r.extras).toFixed(2)));
  assert.equal(r.perPiece, Number((r.total / 8).toFixed(2)));
});

test('Half-kilogram specialty spool calculates cost per gram accurately', () => {
  // PET-CF sample: 39.32 g on a $48 / 500 g spool, 1h 22m (82 mins)
  const r = calculatePrintCost({
    grams: 39.32,
    mins: 82,
    spoolPrice: 48,
    spoolG: 500,
    watts: 100,
    electric: 0.15,
  });
  assert.equal(r.plastic, 3.77);
  assert.equal(r.power, 0.02);
  assert.equal(r.total, 3.79);
});

test('Idea presets and fine-tune scale slider round-trip cleanly from 0.5x to 2.0x', () => {
  assert.equal(SWATCHES.length, 4);
  assert.ok(IDEA_PRESETS['phone-stand'].grams === 45);
  assert.equal(sliderRawToScale(-100), 0.5);
  assert.equal(sliderRawToScale(0), 1.0);
  assert.equal(sliderRawToScale(100), 2.0);
  assert.equal(scaleToSliderRaw(0.5), -100);
  assert.equal(scaleToSliderRaw(1.0), 0);
  assert.equal(scaleToSliderRaw(2.0), 100);
});

test('Offline parser reads ASCII STL cube volume and G-code headers accurately', () => {
  // 20x20x20 mm cube = 8,000 mm^3 = 8.0 cm^3 solid
  const cubeFaces = [
    [[0,0,0],[20,0,0],[20,20,0]], [[0,0,0],[20,20,0],[0,20,0]],
    [[0,0,20],[20,20,20],[20,0,20]], [[0,0,20],[0,20,20],[20,20,20]],
    [[0,0,0],[0,20,0],[0,20,20]], [[0,0,0],[0,20,20],[0,0,20]],
    [[20,0,0],[20,20,20],[20,20,0]], [[20,0,0],[20,0,20],[20,20,20]],
    [[0,0,0],[0,0,20],[20,0,20]], [[0,0,0],[20,0,20],[20,0,0]],
    [[0,20,0],[20,20,20],[0,20,20]], [[0,20,0],[20,20,0],[20,20,20]],
  ];
  const ascii = ['solid cube', ...cubeFaces.map(f =>
    `facet normal 0 0 0\nouter loop\n${f.map(v => `vertex ${v.join(' ')}`).join('\n')}\nendloop\nendfacet`
  ), 'endsolid cube'].join('\n');
  const stl = parseStl(new TextEncoder().encode(ascii), 'cube.stl');
  assert.equal(stl.kind, 'stl-estimate');
  assert.equal(stl.solidCm3, 8.0);
  assert.equal(stl.dims, '20 × 20 × 20 mm');
  assert.ok(stl.weight >= 3 && stl.weight <= 4);

  const gc = parseGcodeText(
    '; total filament weight [g] = 48.5\n; estimated printing time (normal mode) = 2h 15m 30s\n; filament_type = PETG\n'
  );
  assert.equal(gc.weight, 48.5);
  assert.equal(gc.secs, 8130);
  assert.equal(gc.material, 'PETG');
  assert.equal(parseDurationSecs('1d 2h 30m'), 95400);
  assert.equal(MATERIAL_DEFAULTS.PETG.price, 24);
});

test('Live 3D printing cost HTML promotes Direction A cleanly with relative assets and zero broken links', () => {
  const htmlPath = path.resolve(__dirname, '../live/3d-printing-cost-calculator.html');
  const html = fs.readFileSync(htmlPath, 'utf8');
  assert.ok(!html.includes('noindex'), 'Live page must not include noindex');
  assert.ok(!html.includes('../landing.html'), 'Live page must not link to research ../landing.html');
  assert.ok(html.includes('What do you have for your print?'), 'Direction A Screen 1 heading present');
  assert.ok(html.includes('id="door-file"') && html.includes('id="door-slicer"') && html.includes('id="door-idea"'));
  assert.ok(html.includes('href="3d-printing-cost-calculator/cost.css"'));
  assert.ok(html.includes('src="3d-printing-cost-calculator/parser.js"'));
  assert.ok(html.includes('src="3d-printing-cost-calculator/cost.js"'));
  assert.ok(html.includes('src="print/lab.js"'));
  assert.ok(html.includes('id="drawer-batch"') && html.includes('id="drawer-ownership"'));
  assert.ok(html.includes('id="adapt-workbench-mount"') && html.includes('src="adapt/adapt.js"'));
});

test('Door material transition never leaks specialty file PET-CF onto Slicer or Rough size doors', () => {
  const petcfSnap = {
    material: 'PET-CF', swatchId: null, spoolPrice: 48, spoolG: 500,
    color: '#2B3036', density: 1.24, isSpecialtyPrice: true
  };
  const state = {
    mode: 'file',
    ...petcfSnap,
    fileInfo: { kind: 'sliced', material: 'PET-CF' },
    fileMaterialSnapshot: petcfSnap
  };
  const basePla = {
    material: 'PLA', swatchId: 'PLA', spoolPrice: 20, spoolG: 1000,
    color: '#D9481E', density: 1.24, isSpecialtyPrice: false
  };

  for (const target of ['slicer', 'idea', null]) {
    const next = resolveDoorMaterial(state, target, basePla);
    assert.ok(next, `Leaving file door for ${target} must reset specialty material`);
    assert.equal(next.material, 'PLA');
    assert.equal(next.spoolPrice, 20);
    assert.equal(next.spoolG, 1000);
    assert.equal(next.isSpecialtyPrice, false);
  }

  // Returning to File door with the specialty file still loaded restores PET-CF cleanly
  const backToFile = resolveDoorMaterial(
    { ...state, ...basePla, mode: 'idea' },
    'file',
    basePla
  );
  assert.ok(backToFile);
  assert.equal(backToFile.material, 'PET-CF');
  assert.equal(backToFile.spoolPrice, 48);
  assert.equal(backToFile.spoolG, 500);
});
