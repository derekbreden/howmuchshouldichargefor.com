'use strict';

// The surface is a small height map. Warped cell boundaries give the dough its cracks.
const BakeryArt = (() => {
  function rand(seed) {
    return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  }
  const random = rand(431);
  const grid = Float32Array.from({ length: 65536 }, random);
  const sample = (x, y) => grid[((x & 255) << 8) + (y & 255)];
  function noise(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y);
    let u = x - i,
      v = y - j;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    return (
      (sample(i, j) * (1 - u) + sample(i + 1, j) * u) * (1 - v) +
      (sample(i, j + 1) * (1 - u) + sample(i + 1, j + 1) * u) * v
    );
  }
  function crack(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y);
    let a = 9,
      b = 9;
    for (let v = j - 1; v <= j + 1; v++)
      for (let u = i - 1; u <= i + 1; u++) {
        const dx = u + sample(u, v) - x,
          dy = v + sample(u + 54, v + 65) - y;
        const d = dx * dx + dy * dy;
        if (d < a) {
          b = a;
          a = d;
        } else if (d < b) b = d;
      }
    return Math.max(0, 1 - 7 * (Math.sqrt(b) - Math.sqrt(a)));
  }
  const size = 180;
  const cache = new Map();
  function bake(kind, idx) {
    const key = kind + idx;
    if (cache.has(key)) return cache.get(key);
    const rolled = kind !== 'chip',
      sugar = kind === 'sugar',
      iced = kind === 'iced';
    const pan = document.createElement('canvas');
    pan.width = pan.height = size;
    const c = pan.getContext('2d');
    const image = c.createImageData(size, size),
      rgba = image.data;
    const rnd = rand(4981 + idx * 923);
    const height = new Float32Array(size * size);
    for (let j = 0, k = 0; j < size; j++)
      for (let i = 0; i < size; i++, k++) {
        const x = i + 74 * idx,
          y = j;
        const a = noise(x * 0.042, y * 0.042) - 0.5,
          b = noise(x * 0.13, y * 0.13) - 0.5,
          d = noise(x * 0.29, y * 0.29) - 0.5;
        const grain = rnd() - 0.5;
        const r = Math.hypot(i - 90, j - 90) / 84 + (a * 0.08 + b * 0.029 + d * 0.016) * (iced ? 0.42 : 1);
        if (r > 1.015) continue;
        const split = rolled ? 0 : crack(x * 0.03 + a * 0.42 + d * 0.09, y * 0.03 + b * 0.25 + grain * 0.045);
        const edge = Math.pow(r, 5);
        height[k] = a * 4 + b * 1.35 + d * 0.92 + grain * 0.36 - split * 1.5 - edge * 7;
        const light = (height[k] - (height[k - 1] + height[k - size]) * 0.5) * 60;
        const tone = a * 26 + b * 28 + d * 13 + grain * 20 - split * 42;
        const dough = (light + tone) * (rolled ? 0.5 : 1) - edge * 66;
        rgba[4 * k] = 236 + dough * 0.7;
        rgba[4 * k + 1] = (rolled ? 178 : 154) + dough;
        rgba[4 * k + 2] = (rolled ? 96 : 65) + dough * 0.72;
        rgba[4 * k + 3] = Math.min(255, 255 * (1.015 - r) * 58);
      }
    c.putImageData(image, 0, 0);
    function blob(cx, cy, r, n, amplitude) {
      c.beginPath();
      for (let i = 0; i < n; i++) {
        const phi = (i * Math.PI * 2) / n;
        const len = r * (1 + amplitude * (rnd() - 0.5));
        c.lineTo(cx + Math.cos(phi) * len, cy + Math.sin(phi) * len);
      }
      c.closePath();
    }
    if (iced) {
      c.fillStyle = ['#ffb4bf', '#ffdec2', '#ffd9da'][idx % 3];
      c.shadowColor = '#89421b9e';
      c.shadowBlur = 4;
      c.shadowOffsetY = 3;
      blob(90, 90, 73, 60, 0.035);
      c.fill();
      c.shadowColor = 'transparent';
      c.strokeStyle = '#fff5d2';
      c.lineWidth = 3;
      c.setLineDash([2, 6]);
      c.lineCap = 'round';
      c.beginPath();
      c.arc(90, 90, 64, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = '#fff8e4';
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        c.beginPath();
        c.arc(90 + 20 * Math.cos(angle), 90 + 20 * Math.sin(angle), 10, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = '#df6736';
      c.beginPath();
      c.arc(90, 90, 12, 0, Math.PI * 2);
      c.fill();
    } else {
      if (!sugar) {
        const pieces = [];
        for (let i = 0; i < 58; i++) {
          let x = rnd() * 148 - 74,
            y = rnd() * 148 - 74;
          const r = 3 + rnd() ** 1.8 * 11;
          if (
            Math.hypot(x, y) > 80 - r * 0.77 ||
            pieces.some(([a, b, m]) => Math.hypot(a - x, b - y) < m + r + 2)
          )
            continue;
          pieces.push([x, y, r]);
          c.save();
          c.translate(90 + x, 90 + y);
          c.rotate(rnd() * 6);
          c.scale(1, 0.52 + rnd() * 0.5);
          c.shadowColor = '#6b290ae0';
          c.shadowBlur = 4;
          c.shadowOffsetY = 2;
          const chocolate = c.createRadialGradient(-r * 0.45, -r * 0.42, 0, 0, 0, r * 1.1);
          chocolate.addColorStop(0, '#864225');
          chocolate.addColorStop(0.65, '#411609');
          chocolate.addColorStop(1, '#260e07');
          c.fillStyle = chocolate;
          blob(0, 0, r, 7, 0.55);
          c.fill();
          c.shadowColor = 'transparent';
          c.fillStyle = '#230c09a6';
          blob(-0.12 * r, 0, r * 0.69, 5, 0.52);
          c.fill();
          c.fillStyle = '#fbb46b6b';
          blob(-r * 0.38, -r * 0.53, r * 0.16, 4, 0.55);
          c.fill();
          c.restore();
        }
      }
      c.fillStyle = '#fff5cfad';
      for (let i = 0; i < (sugar ? 175 : 22); i++) {
        const x = rnd() * 150 - 75,
          y = rnd() * 150 - 75;
        if (Math.hypot(x, y) < 76) {
          blob(x + 90, y + 90, rnd() * 2 + 0.8, 4, 0.55);
          c.fill();
        }
      }
    }
    cache.set(key, pan);
    return pan;
  }

  function draw(canvas, r, kind) {
    const c = canvas.getContext('2d');
    const onTray = canvas.id === 'boxed';
    const width = onTray ? 640 : 300,
      height = onTray ? 482 : 322;
    canvas.width = width * 2;
    canvas.height = height * 2;
    c.scale(2, 2);
    const rnd = rand(101);
    const shown = onTray && r.boxes <= 9 ? r.boxes : 1;
    const across = Math.ceil(Math.sqrt(shown));
    const down = Math.ceil(shown / across);
    const small = shown > 1;
    const n = onTray ? r.perBox : r.extra;
    const cols = onTray ? (n===6 ? 3 : 4) : Math.ceil(Math.sqrt(n));
    const rows = onTray ? (n===6 ? 2 : 3) : Math.ceil(n / cols);
    if (!n) return;
    const step = onTray ? (small ? 140 / across : 149) : Math.min((width - 18) / cols, (height - 16) / rows);
    for (let box = 0; box < shown; box++) {
      const first = onTray ? (r.boxes - shown + box) * n : 0;
      const count = onTray ? Math.min(n, r.count - first) : n;
      const row = Math.floor(box / across);
      const inRow = Math.min(across, shown - row * across);
      const centerX = width / 2 + ((box % across) - (inRow - 1) / 2) * step * 4.46;
      const centerY = height / 2 + (row - (down - 1) / 2) * step * 3.35;
      if (small) {
        c.fillStyle = '#fffbef';
        c.strokeStyle = '#bd8a66';
        c.lineWidth = 3;
        c.beginPath();
        c.roundRect(centerX - step * 2.12, centerY - step * 1.57, step * 4.24, step * 3.14, 8);
        c.fill();
        c.stroke();
      }
      for (let i = 0; i < n; i++) {
        const x = centerX + ((i % cols) - (cols - 1) * 0.5) * step;
        const y = centerY + (Math.floor(i / cols) - (rows - 1) * 0.5) * step;
        c.save();
        c.translate(x, y);
        if (i < count) {
          c.rotate((rnd() - 0.5) * 2.4);
          const size = step * (0.95 + rnd() * 0.068);
          c.shadowColor = '#55200888';
          c.shadowOffsetX = 2;
          c.shadowOffsetY = step * 0.1;
          c.shadowBlur = step * 0.09;
          c.drawImage(bake(kind, (first + i) % 9), -size / 2, -size / 2, size, size);
        } else {
          c.strokeStyle = '#a86c4866';
          c.lineWidth = step * 0.018;
          c.setLineDash([step * 0.06, step * 0.05]);
          c.beginPath();
          c.arc(0, 0, step * 0.39, 0, 2 * Math.PI);
          c.stroke();
        }
        c.restore();
      }
    }
  }
  function compare(canvas, inches, largest, index) {
    canvas.width = canvas.height = 240;
    const diameter = (240 * inches) / largest;
    const pad = (240 - diameter) / 2;
    canvas.getContext('2d').drawImage(bake('chip', index), pad, pad, diameter, diameter);
  }
  return { draw, compare };
})();
