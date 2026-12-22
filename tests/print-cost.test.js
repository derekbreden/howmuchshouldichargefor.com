'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('3D printing cost calculator redirects cleanly to canonical Bomcad page without duplicate standalone assets', () => {
  const htmlPath = path.resolve(__dirname, '../live/3d-printing-cost-calculator.html');
  const dupDir = path.resolve(__dirname, '../live/3d-printing-cost-calculator');
  const html = fs.readFileSync(htmlPath, 'utf8');

  assert.equal(fs.existsSync(dupDir), false, 'Duplicate standalone 3d-printing-cost-calculator directory should be removed');
  assert.ok(html.includes('rel="canonical" href="https://bomcad.com/3d-printing-cost-calculator/"'));
  assert.ok(html.includes('content="0; url=https://bomcad.com/3d-printing-cost-calculator/"'));
  assert.ok(html.includes('location.replace(dest.toString())'));
  assert.ok(html.includes('https://bomcad.com/3d-printing-cost-calculator/'));
});

test('PrintLab hands off cost navigation directly to Bomcad with query parameters', () => {
  const labSrc = fs.readFileSync(path.resolve(__dirname, '../live/print/lab.js'), 'utf8');
  assert.ok(labSrc.includes("if (target === 'cost')"));
  assert.ok(labSrc.includes("new URL('https://bomcad.com/3d-printing-cost-calculator/')"));
});
