'use strict';

/**
 * Zero-eval recursive-descent arithmetic expression evaluator for Gear-1
 * adaptive workbench formulas. Supports numbers, identifiers, dotted paths
 * (e.g. host.total), + - * / %, unary +/-/!, comparisons, && ||, ternary ? :,
 * parentheses, and whitelisted math helpers (min, max, round, ceil, floor, abs).
 */
const AdaptExpr = (() => {
  const FUNCS = {
    min: (...a) => (a.length ? Math.min(...a) : 0),
    max: (...a) => (a.length ? Math.max(...a) : 0),
    round: (x, d) => {
      const n = Number(x) || 0;
      if (d === undefined) return Math.round(n);
      const p = Math.pow(10, Math.max(0, Math.min(6, Math.round(Number(d) || 0))));
      return Math.round(n * p) / p;
    },
    ceil: (x) => Math.ceil(Number(x) || 0),
    floor: (x) => Math.floor(Number(x) || 0),
    abs: (x) => Math.abs(Number(x) || 0)
  };

  const BLOCKED_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

  function tokenize(src) {
    const tokens = [];
    let i = 0;
    const s = String(src || '');
    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(s[i + 1] || ''))) {
        let start = i;
        while (i < s.length && /[0-9.]/.test(s[i])) i++;
        const num = Number(s.slice(start, i));
        if (!Number.isFinite(num)) throw new Error('Invalid number');
        tokens.push({ t: 'num', v: num });
        continue;
      }
      if (/[a-zA-Z_]/.test(ch)) {
        let start = i;
        while (i < s.length && /[a-zA-Z0-9_.]/.test(s[i])) i++;
        tokens.push({ t: 'id', v: s.slice(start, i) });
        continue;
      }
      const two = s.slice(i, i + 2);
      if (['<=', '>=', '==', '!=', '&&', '||'].includes(two)) {
        tokens.push({ t: 'op', v: two });
        i += 2;
        continue;
      }
      if ('+-*/%()?:<>,!'.includes(ch)) {
        tokens.push({ t: 'op', v: ch });
        i++;
        continue;
      }
      throw new Error(`Unsupported token: ${ch}`);
    }
    return tokens;
  }

  function lookup(path, scope) {
    const parts = path.split('.');
    let cur = scope;
    for (const part of parts) {
      if (!part || BLOCKED_KEYS.has(part)) return 0;
      if (cur == null || typeof cur !== 'object') return 0;
      if (!Object.prototype.hasOwnProperty.call(cur, part)) return 0;
      cur = cur[part];
    }
    if (typeof cur === 'boolean') return cur ? 1 : 0;
    const n = Number(cur);
    return Number.isFinite(n) ? n : 0;
  }

  function evaluate(expr, scope = {}) {
    if (typeof expr === 'number') return Number.isFinite(expr) ? expr : 0;
    const tokens = tokenize(expr);
    if (!tokens.length) return 0;
    let pos = 0;

    const peek = () => tokens[pos] || null;
    const eat = (v) => {
      const tok = tokens[pos];
      if (!tok || (v !== undefined && tok.v !== v)) throw new Error(`Expected ${v}`);
      pos++;
      return tok;
    };

    function parseTernary() {
      let cond = parseOr();
      if (peek()?.v === '?') {
        eat('?');
        const tVal = parseTernary();
        eat(':');
        const fVal = parseTernary();
        return cond ? tVal : fVal;
      }
      return cond;
    }

    function parseOr() {
      let left = parseAnd();
      while (peek()?.v === '||') {
        eat('||');
        const right = parseAnd();
        left = (left || right) ? 1 : 0;
      }
      return left;
    }

    function parseAnd() {
      let left = parseCmp();
      while (peek()?.v === '&&') {
        eat('&&');
        const right = parseCmp();
        left = (left && right) ? 1 : 0;
      }
      return left;
    }

    function parseCmp() {
      let left = parseAdd();
      while (peek() && ['<', '<=', '>', '>=', '==', '!='].includes(peek().v)) {
        const op = eat().v;
        const right = parseAdd();
        if (op === '<') left = left < right ? 1 : 0;
        else if (op === '<=') left = left <= right ? 1 : 0;
        else if (op === '>') left = left > right ? 1 : 0;
        else if (op === '>=') left = left >= right ? 1 : 0;
        else if (op === '==') left = Math.abs(left - right) < 1e-9 ? 1 : 0;
        else if (op === '!=') left = Math.abs(left - right) >= 1e-9 ? 1 : 0;
      }
      return left;
    }

    function parseAdd() {
      let left = parseMul();
      while (peek() && (peek().v === '+' || peek().v === '-')) {
        const op = eat().v;
        const right = parseMul();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }

    function parseMul() {
      let left = parseUnary();
      while (peek() && (peek().v === '*' || peek().v === '/' || peek().v === '%')) {
        const op = eat().v;
        const right = parseUnary();
        if (op === '*') left = left * right;
        else if (op === '/') left = Math.abs(right) < 1e-12 ? 0 : left / right;
        else left = Math.abs(right) < 1e-12 ? 0 : left % right;
      }
      return left;
    }

    function parseUnary() {
      if (peek()?.v === '-') { eat('-'); return -parseUnary(); }
      if (peek()?.v === '+') { eat('+'); return +parseUnary(); }
      if (peek()?.v === '!') { eat('!'); return parseUnary() ? 0 : 1; }
      return parsePrimary();
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) throw new Error('Unexpected end');
      if (tok.t === 'num') { eat(); return tok.v; }
      if (tok.v === '(') {
        eat('(');
        const val = parseTernary();
        eat(')');
        return val;
      }
      if (tok.t === 'id') {
        eat();
        if (peek()?.v === '(') {
          const fn = Object.prototype.hasOwnProperty.call(FUNCS, tok.v) ? FUNCS[tok.v] : null;
          if (!fn) throw new Error(`Unknown function: ${tok.v}`);
          eat('(');
          const args = [];
          if (peek()?.v !== ')') {
            args.push(parseTernary());
            while (peek()?.v === ',') {
              eat(',');
              args.push(parseTernary());
            }
          }
          eat(')');
          const res = fn(...args);
          return Number.isFinite(res) ? res : 0;
        }
        return lookup(tok.v, scope);
      }
      throw new Error(`Unexpected token: ${tok.v}`);
    }

    const result = parseTernary();
    if (pos !== tokens.length) throw new Error('Trailing tokens');
    return Number.isFinite(result) ? result : 0;
  }

  function safeEvaluate(expr, scope = {}) {
    try {
      return { ok: true, value: evaluate(expr, scope) };
    } catch {
      return { ok: false, value: 0 };
    }
  }

  return { evaluate, safeEvaluate };
})();

if (typeof module === 'object') {
  module.exports = AdaptExpr;
}
if (typeof window !== 'undefined') {
  window.AdaptExpr = AdaptExpr;
}
