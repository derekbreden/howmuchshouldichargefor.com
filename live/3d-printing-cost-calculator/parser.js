'use strict';

// Shared offline parser for Bambu/Orca .gcode.3mf, plain .gcode, and unsliced binary/ASCII .stl files.
const PrintFileParser = (() => {
  const MATERIAL_DEFAULTS = {
    PLA: { price: 20, spoolG: 1000, density: 1.24, color: '#D9481E' },
    'PLA+': { price: 22, spoolG: 1000, density: 1.24, color: '#D9481E' },
    PETG: { price: 24, spoolG: 1000, density: 1.27, color: '#0E5A52' },
    ABS: { price: 26, spoolG: 1000, density: 1.04, color: '#234E82' },
    ASA: { price: 30, spoolG: 1000, density: 1.07, color: '#234E82' },
    TPU: { price: 32, spoolG: 1000, density: 1.21, color: '#6E4191' },
    'PET-CF': { price: 48, spoolG: 500, density: 1.29, color: '#1F2428' },
    'PET-GF': { price: 45, spoolG: 1000, density: 1.35, color: '#2B3036' },
    'PA-CF': { price: 55, spoolG: 500, density: 1.18, color: '#1F2428' }
  };

  function parseZip(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let eocd = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('Not a valid ZIP/.3mf archive.');
    const cdSize = view.getUint32(eocd + 12, true);
    const cdOffset = view.getUint32(eocd + 16, true);
    const entries = new Map();
    const dec = new TextDecoder();
    let ptr = cdOffset;
    const end = cdOffset + cdSize;
    while (ptr + 46 <= end) {
      if (view.getUint32(ptr, true) !== 0x02014b50) break;
      const method = view.getUint16(ptr + 10, true);
      const compSize = view.getUint32(ptr + 20, true);
      const nameLen = view.getUint16(ptr + 28, true);
      const extraLen = view.getUint16(ptr + 30, true);
      const commLen = view.getUint16(ptr + 32, true);
      const localOff = view.getUint32(ptr + 42, true);
      const name = dec.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
      entries.set(name, { method, compSize, localOff });
      ptr += 46 + nameLen + extraLen + commLen;
    }
    return { bytes, view, entries };
  }

  async function extractEntry(zip, name) {
    const e = zip.entries.get(name);
    if (!e) return null;
    const off = e.localOff;
    const nLen = zip.view.getUint16(off + 26, true);
    const xLen = zip.view.getUint16(off + 28, true);
    const start = off + 30 + nLen + xLen;
    const slice = zip.bytes.subarray(start, start + e.compSize);
    if (e.method === 0) return slice;
    if (e.method === 8) {
      const ds = new DecompressionStream('deflate-raw');
      const w = ds.writable.getWriter();
      w.write(slice);
      w.close();
      const buf = await new Response(ds.readable).arrayBuffer();
      return new Uint8Array(buf);
    }
    return null;
  }

  function parseDurationSecs(str) {
    if (!str) return 0;
    let secs = 0;
    const d = str.match(/(\d+)\s*d/i);
    const h = str.match(/(\d+)\s*h/i);
    const m = str.match(/(\d+)\s*m(?!s)/i);
    const s = str.match(/(\d+)\s*s/i);
    if (d) secs += Number(d[1]) * 86400;
    if (h) secs += Number(h[1]) * 3600;
    if (m) secs += Number(m[1]) * 60;
    if (s) secs += Number(s[1]);
    return secs;
  }

  function parseGcodeText(text) {
    let weight = 0;
    let secs = 0;
    let material = null;
    const wMatches = [
      text.match(/;\s*total filament weight\s*\[g\]\s*[:=]\s*([\d.]+)/i),
      text.match(/;\s*filament used\s*\[g\]\s*[:=]\s*([\d.,\s]+)/i),
      text.match(/;\s*weight\s*[:=]\s*([\d.]+)\s*g/i)
    ];
    for (const m of wMatches) {
      if (m && m[1]) {
        const nums = m[1].split(/[,\s]+/).map(Number).filter(n => n > 0 && Number.isFinite(n));
        if (nums.length) { weight = nums.reduce((a, b) => a + b, 0); break; }
      }
    }
    const tMatches = [
      text.match(/;\s*estimated printing time[^:=]*[:=]\s*([^\r\n]+)/i),
      text.match(/;\s*TIME\s*:\s*(\d+)/i),
      text.match(/;\s*model printing time[^:=]*[:=]\s*([^\r\n]+)/i)
    ];
    for (const m of tMatches) {
      if (m && m[1]) {
        secs = /^\d+$/.test(m[1].trim()) ? Number(m[1].trim()) : parseDurationSecs(m[1]);
        if (secs > 0) break;
      }
    }
    const matM = text.match(/;\s*filament_type\s*=\s*([^\r\n;]+)/i);
    if (matM) material = matM[1].split(/[;,]/)[0].trim().toUpperCase();
    return { weight, secs, material };
  }

  // Exact signed tetrahedron volume for binary or ASCII STL (mm^3 -> cm^3 -> estimated print grams & time)
  function parseStl(bytes, filename) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let volMm3 = 0;
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    let tris = 0;

    const isBinary = bytes.length >= 84 && (84 + view.getUint32(80, true) * 50 === bytes.length);
    const accumTri = (x0, y0, z0, x1, y1, z1, x2, y2, z2) => {
      volMm3 += (x0 * (y1 * z2 - y2 * z1) - y0 * (x1 * z2 - x2 * z1) + z0 * (x1 * y2 - x2 * y1)) / 6;
      minX = Math.min(minX, x0, x1, x2); maxX = Math.max(maxX, x0, x1, x2);
      minY = Math.min(minY, y0, y1, y2); maxY = Math.max(maxY, y0, y1, y2);
      minZ = Math.min(minZ, z0, z1, z2); maxZ = Math.max(maxZ, z0, z1, z2);
      tris++;
    };

    if (isBinary) {
      const count = view.getUint32(80, true);
      let off = 84;
      for (let i = 0; i < count; i++) {
        accumTri(
          view.getFloat32(off + 12, true), view.getFloat32(off + 16, true), view.getFloat32(off + 20, true),
          view.getFloat32(off + 24, true), view.getFloat32(off + 28, true), view.getFloat32(off + 32, true),
          view.getFloat32(off + 36, true), view.getFloat32(off + 40, true), view.getFloat32(off + 44, true)
        );
        off += 50;
      }
    } else {
      const text = new TextDecoder().decode(bytes);
      const re = /vertex\s+([-+\deE.]+)\s+([-+\deE.]+)\s+([-+\deE.]+)/g;
      const verts = [];
      let m;
      while ((m = re.exec(text)) !== null) {
        verts.push(Number(m[1]), Number(m[2]), Number(m[3]));
        if (verts.length === 9) {
          accumTri(verts[0], verts[1], verts[2], verts[3], verts[4], verts[5], verts[6], verts[7], verts[8]);
          verts.length = 0;
        }
      }
    }

    if (tris === 0) throw new Error('Could not read triangles from this STL file.');
    const solidCm3 = Math.abs(volMm3) / 1000;
    // Typical FDM part: ~35% effective fill (walls + top/bottom + 15% sparse infill)
    const effectiveCm3 = solidCm3 * 0.35;
    const estGrams = Math.max(1, Number((effectiveCm3 * 1.24).toFixed(1)));
    // Typical modern desktop printer ~22 g/hr average incl. travel & walls
    const estMins = Math.max(10, Math.round((estGrams / 22) * 60));
    const dims = Number.isFinite(minX)
      ? `${Math.round(maxX - minX)} × ${Math.round(maxY - minY)} × ${Math.round(maxZ - minZ)} mm`
      : '';

    return {
      kind: 'stl-estimate',
      filename,
      weight: estGrams,
      hours: Math.floor(estMins / 60),
      mins: estMins % 60,
      parts: [filename.replace(/\.stl$/i, '')],
      material: 'PLA',
      color: '#D9481E',
      imgUrl: null,
      dims,
      solidCm3: Number(solidCm3.toFixed(1)),
      note: `Estimated from 3D model (${dims}, 15% infill) — drop a sliced .gcode.3mf for exact slicer weight.`
    };
  }

  async function parseFile(file) {
    const filename = file.name || 'print';
    const lower = filename.toLowerCase();

    if (lower.endsWith('.stl')) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      return parseStl(bytes, filename);
    }

    if (lower.endsWith('.gcode')) {
      const head = await file.slice(0, Math.min(file.size, 65536)).text();
      const tail = file.size > 65536 ? await file.slice(Math.max(0, file.size - 65536)).text() : '';
      const p = parseGcodeText(head + '\n' + tail);
      if (!p.weight && !p.secs) throw new Error('No filament weight or print time found in this .gcode file.');
      const totalMins = Math.max(1, Math.round(p.secs / 60));
      const mat = p.material || 'PLA';
      const meta = MATERIAL_DEFAULTS[mat] || MATERIAL_DEFAULTS.PLA;
      return {
        kind: 'sliced',
        filename,
        weight: Number((p.weight || 50).toFixed(2)),
        hours: Math.floor(totalMins / 60),
        mins: totalMins % 60,
        parts: [filename.replace(/\.gcode$/i, '')],
        material: mat,
        color: meta.color,
        imgUrl: null,
        note: 'Exact slicer numbers read offline from .gcode.'
      };
    }

    if (lower.endsWith('.3mf')) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const zip = parseZip(bytes);
      const sliceBytes = await extractEntry(zip, 'Metadata/slice_info.config');
      if (!sliceBytes) {
        throw new Error('This .3mf has not been sliced yet. Slice it in Bambu Studio or OrcaSlicer (export .gcode.3mf), or export as .stl for a quick volume estimate.');
      }
      const xml = new TextDecoder().decode(sliceBytes);
      const doc = new DOMParser().parseFromString(xml, 'application/xml');
      const plates = Array.from(doc.querySelectorAll('plate'));
      let weight = 0;
      let totalSecs = 0;
      const parts = [];
      let topMat = null;
      let topMatG = -1;
      let topColor = null;

      plates.forEach(plate => {
        plate.querySelectorAll('metadata').forEach(m => {
          const k = m.getAttribute('key');
          const v = m.getAttribute('value');
          if (k === 'weight') weight += Number(v) || 0;
          if (k === 'prediction') totalSecs += Number(v) || 0;
        });
        plate.querySelectorAll('object').forEach(o => {
          if (o.getAttribute('skipped') !== 'true') {
            parts.push(o.getAttribute('name') || 'part');
          }
        });
        plate.querySelectorAll('filament').forEach(f => {
          const g = Number(f.getAttribute('used_g')) || 0;
          if (g > topMatG) {
            topMatG = g;
            topMat = (f.getAttribute('type') || 'PLA').toUpperCase();
            topColor = f.getAttribute('color') || null;
          }
        });
      });

      let imgUrl = null;
      for (const candidate of ['Metadata/plate_1.png', 'Metadata/plate_1_small.png', 'Metadata/top_1.png']) {
        const png = await extractEntry(zip, candidate);
        if (png) {
          imgUrl = URL.createObjectURL(new Blob([png], { type: 'image/png' }));
          break;
        }
      }

      const totalMins = Math.max(1, Math.round(totalSecs / 60));
      const mat = topMat || 'PLA';
      const meta = MATERIAL_DEFAULTS[mat] || { price: 35, spoolG: 1000, color: '#2B3036' };
      return {
        kind: 'sliced',
        filename,
        plateCount: plates.length || 1,
        weight: Number(weight.toFixed(2)),
        hours: Math.floor(totalMins / 60),
        mins: totalMins % 60,
        parts: parts.length ? parts : [filename.replace(/\.gcode\.3mf$|\.3mf$/i, '')],
        material: mat,
        color: topColor && /^#[0-9a-f]{6}$/i.test(topColor) ? topColor : meta.color,
        suggestedPrice: meta.price,
        suggestedSpoolG: meta.spoolG,
        imgUrl,
        note: 'Exact slicer numbers read offline from .gcode.3mf.'
      };
    }

    throw new Error('Drop a .gcode.3mf, .gcode, or .stl file.');
  }

  return { parseFile, parseStl, parseGcodeText, parseDurationSecs, MATERIAL_DEFAULTS };
})();
if (typeof window !== "undefined") window.PrintFileParser = PrintFileParser;
if (typeof module === "object") module.exports = PrintFileParser;
