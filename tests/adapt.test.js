'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const AdaptExpr = require('../live/adapt/expr.js');

test('AdaptExpr evaluates arithmetic, dotted host paths, ternary, and helpers safely', () => {
  const scope = {
    host: { total: 2.62, qty: 5, plastic: 2.54 },
    magnet_each: 1.5,
    etsy_pct: 12,
    offer: 35
  };
  assert.equal(AdaptExpr.evaluate('host.total * host.qty + magnet_each * host.qty', scope), 20.6);
  assert.equal(
    AdaptExpr.evaluate('round(offer - (host.total * host.qty + magnet_each * host.qty + offer * etsy_pct / 100), 2)', scope),
    10.2
  );
  assert.equal(AdaptExpr.evaluate('offer > 30 ? 1 : 0', scope), 1);
  assert.equal(AdaptExpr.evaluate('min(10, max(3, 7)) + ceil(1.2) + floor(2.9) + abs(-4)', {}), 15);
});

test('AdaptExpr safely handles divide-by-zero and blocks prototype pollution or code execution', () => {
  assert.equal(AdaptExpr.evaluate('10 / 0', {}), 0);
  assert.equal(AdaptExpr.evaluate('10 % 0', {}), 0);
  assert.equal(AdaptExpr.evaluate('host.__proto__', { host: {} }), 0);
  assert.equal(AdaptExpr.evaluate('host.constructor', { host: {} }), 0);
  assert.equal(AdaptExpr.safeEvaluate('eval("1+1")', {}).ok, false);
  assert.equal(AdaptExpr.safeEvaluate('window.alert(1)', {}).ok, false);
});

test('Worker privacy helpers scrub PII and truncate IPs to /24 or /40 prefixes', async () => {
  const { scrubPii, netPrefixOf, hashNetPrefix } = await import('../worker/src/privacy.mjs');
  const dirty = 'Mrs. Smith at 412 Oak Street (bob@example.com, 555-867-5309) offered $40 ref 123456789012';
  const clean = scrubPii(dirty);
  assert.ok(!clean.includes('bob@example.com'));
  assert.ok(!clean.includes('555-867-5309'));
  assert.ok(!clean.includes('412 Oak Street'));
  assert.ok(!clean.includes('123456789012'));
  assert.ok(clean.includes('$40'));

  assert.equal(netPrefixOf('203.0.113.42'), '203.0.113.0/24');
  assert.equal(netPrefixOf('2001:db8:85a3::8a2e:370:7334'), '2001:0db8:8500::/40');
  const h1 = await hashNetPrefix('203.0.113.42', 'salt');
  const h2 = await hashNetPrefix('203.0.113.99', 'salt');
  assert.equal(h1, h2);
  assert.equal(h1.length, 24);
});

test('Worker tool validation enforces private-margin isolation, patch allowlist, and Gear-2 CSP hardening', async () => {
  const { validateToolCall, hardenCustomHtml, isCompleteCustomHtml } = await import('../worker/src/tools.mjs');

  // Patch allowlist strips unknown fields
  const p = validateToolCall('patch_calculator', {
    summary: 'Updated qty to 5',
    patches_json: JSON.stringify({ qty: 5, hackedField: 'evil' }),
    open_drawers: ['batch']
  }, [{ key: 'qty' }]);
  assert.deepEqual(p.payload.patches, { qty: 5 });

  // Buyer reply referencing a private line or host cost is stripped
  const leaky = validateToolCall('extend_workbench', {
    title: 'Etsy order',
    summary: 'Added magnets',
    controls: [{ id: 'offer', label: 'Offer', type: 'number', value: 35 }],
    lines: [
      { id: 'my_margin', label: 'My profit', expr: 'offer - host.total', format: 'currency', private: true },
      { id: 'quote_total', label: 'Quote', expr: 'offer', format: 'currency', private: false }
    ],
    headline: { label: 'Keep', expr: 'my_margin', format: 'currency' },
    buyer_reply: { title: 'Reply', template: 'Price is {quote_total} and my profit is {my_margin}' }
  });
  assert.equal(leaky.payload.buyer_reply, null);

  // Clean buyer reply referencing only buyer-safe variables survives
  const clean = validateToolCall('extend_workbench', {
    title: 'Etsy order',
    summary: 'Added magnets',
    controls: [{ id: 'offer', label: 'Offer', type: 'number', value: 35 }],
    lines: [
      { id: 'my_margin', label: 'My profit', expr: 'offer - host.total', format: 'currency', private: true },
      { id: 'quote_total', label: 'Quote', expr: 'offer', format: 'currency', private: false }
    ],
    headline: { label: 'Keep', expr: 'my_margin', format: 'currency' },
    buyer_reply: { title: 'Reply', template: 'I can do all 5 with magnets for {quote_total}.' }
  });
  assert.ok(clean.payload.buyer_reply && clean.payload.buyer_reply.template.includes('{quote_total}'));

  // Gear-2 HTML gets hard CSP injected and markdown fences stripped
  const raw = '```html\n<!doctype html><html><head><title>Test</title></head><body>Hi</body></html>\n```';
  const hardened = hardenCustomHtml(raw);
  assert.ok(!hardened.includes('```'));
  assert.ok(hardened.includes("connect-src 'none'"));
  assert.ok(hardened.includes("default-src 'none'"));

  // Completeness guard catches mid-CSS truncation and accepts full interactive docs
  const truncated = '<!doctype html><html><head><style>body{color:#111}.two{display:grid;grid-template-columns:min';
  assert.equal(isCompleteCustomHtml(truncated), false);
  const fullDoc = `<!doctype html><html><head><style>${'body{margin:0}'.repeat(25)}</style></head><body><main>Calc</main><script>console.log(1)</script></body></html>`;
  assert.equal(isCompleteCustomHtml(hardenCustomHtml(fullDoc)), true);

  // Sibling routing carries canonical target_url across origins
  const toBomcad = validateToolCall('route_to_sibling', {
    target_slug: '3d-printing-cost-calculator',
    reason: 'Calculate single print cost or drop Bambu logs.'
  });
  assert.equal(toBomcad.payload.target_url, 'https://bomcad.com/3d-printing-cost-calculator/');
  const toPrints = validateToolCall('route_to_sibling', {
    target_slug: '3d-prints',
    reason: 'Quote a buyer offer.'
  });
  assert.equal(toPrints.payload.target_url, 'https://howmuchshouldichargefor.com/3d-prints');
});
