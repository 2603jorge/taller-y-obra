'use strict';
/* =========================================================================
   Taller y Obra — núcleo
   Medidas internas: milímetros (salvo que la calculadora diga otra cosa).
   ========================================================================= */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r1 = n => Math.round(n * 10) / 10;
const r2 = n => Math.round(n * 100) / 100;
const cm = mm => r1(mm / 10);
const fmt = (n, d = 1) => Number(n).toLocaleString('es-MX', { maximumFractionDigits: d });
const LS = {
  get(k, d) { try { const v = localStorage.getItem('tyo.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('tyo.' + k, JSON.stringify(v)); } catch (e) {} }
};
function toast(msg, ms = 2800) { const t = $('#toast'); if (!t) return; t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), ms); }
function dosToques(btn, accion, txt = '¿Seguro? Toca otra vez') {
  if (btn.dataset.armado) { delete btn.dataset.armado; btn.textContent = btn.dataset.orig; accion(); return; }
  btn.dataset.orig = btn.textContent; btn.dataset.armado = '1'; btn.textContent = txt;
  setTimeout(() => { if (btn.dataset.armado) { delete btn.dataset.armado; btn.textContent = btn.dataset.orig; } }, 2500);
}

/* ------------------------------ Ajustes ------------------------------ */
const AJ = Object.assign({
  hoja: '2440x1220', kerf: 4, margen: 10,          // tableros
  kerfMetal: 3, despunte: 10, tramo: 6100,         // perfiles
  moneda: '$', manoObraPct: 40, utilidadPct: 15,
  iaModo: 'gemini', iaKey: '', iaModelo: 'claude-sonnet-5-5', iaWorker: '', gemKey: '', gemModelo: 'gemini-flash-latest',
}, LS.get('ajustes', {}));
const PRECIOS = LS.get('precios', {});   // precio unitario recordado por concepto

/* ------------------------------ Registro de calculadoras ------------------------------ */
const REG = {};
const OFICIOS = {
  carpinteria:  { nombre: 'Carpintería', color: '#8a6440' },
  herreria:     { nombre: 'Herrería', color: '#41566b' },
  construccion: { nombre: 'Construcción', color: '#a0522d' },
  herramientas: { nombre: 'Calculadoras rápidas', color: '#5b6b3a' },
};
function registrar(c) { REG[c.id] = c; }

/* =========================================================================
   CATÁLOGO DE PERFILES (acero y madera)
   Peso calculado por geometría con acero 7.85 g/cm³.
   ========================================================================= */
const IN = 25.4;
const CAL = { '20': 0.91, '18': 1.21, '16': 1.52, '14': 1.90, '12': 2.66, '11': 3.04, '3/16': 4.76 };
const ESP = { '1/8': 3.18, '3/16': 4.76, '1/4': 6.35 };
const FRAC = { 0.375: '3/8', 0.5: '1/2', 0.625: '5/8', 0.75: '3/4', 1: '1', 1.25: '1 1/4', 1.5: '1 1/2', 2: '2', 2.5: '2 1/2', 3: '3', 4: '4', 6: '6' };
const fr = x => FRAC[x] || String(x);
const PERFILES = {};
(function construir() {
  const add = (k, o) => { o.kgm = r2(o.area * 0.00785); PERFILES[k] = o; };
  for (const s of [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4]) for (const c of ['20', '18', '16', '14', '12', '11', '3/16']) {
    const b = s * IN, t = CAL[c]; if (s <= 0.75 && ['12', '11', '3/16'].includes(c)) continue; if (s >= 3 && ['20', '18'].includes(c)) continue;
    add(`ptr-${s}-${c}`, { nombre: `${s <= 0.75 ? 'Tubular' : 'PTR'} ${fr(s)}" cal ${c}`, tipo: 'tubo', lado: b, ancho: b, t, area: 4 * b * t - 4 * t * t, perim: 4 * b / 1000, I: (b ** 4 - (b - 2 * t) ** 4) / 12, c: b / 2 });
  }
  for (const [a, h] of [[1, 2], [1, 3], [2, 3], [2, 4], [2, 6]]) for (const c of ['16', '14', '12', '11']) {
    const A = a * IN, H = h * IN, t = CAL[c];
    add(`rect-${a}x${h}-${c}`, { nombre: `PTR ${a}"×${h}" cal ${c}`, tipo: 'tubo', lado: H, ancho: A, t, area: 2 * (A + H) * t - 4 * t * t, perim: 2 * (A + H) / 1000, I: (A * H ** 3 - (A - 2 * t) * (H - 2 * t) ** 3) / 12, c: H / 2 });
  }
  for (const s of [0.75, 1, 1.25, 1.5, 2, 2.5, 3]) for (const e of ['1/8', '3/16', '1/4']) {
    if (s <= 1 && e === '1/4') continue; const b = s * IN, t = ESP[e];
    add(`ang-${s}-${e}`, { nombre: `Ángulo ${fr(s)}"×${e}"`, tipo: 'angulo', lado: b, ancho: b, t, area: t * (2 * b - t), perim: 4 * b / 1000, I: t * b ** 3 / 3 * 0.25, c: b * 0.7 });
  }
  for (const s of [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4]) for (const e of ['1/8', '3/16', '1/4']) {
    const b = s * IN, t = ESP[e];
    add(`sol-${s}-${e}`, { nombre: `Solera ${fr(s)}"×${e}"`, tipo: 'solera', lado: t, ancho: b, area: b * t, perim: 2 * (b + t) / 1000 });
  }
  for (const s of [0.375, 0.5, 0.625, 0.75]) { const b = s * IN; add(`cua-${s}`, { nombre: `Cuadrado macizo ${fr(s)}"`, tipo: 'macizo', lado: b, ancho: b, area: b * b, perim: 4 * b / 1000 }); }
  for (const s of [0.375, 0.5, 0.625]) { const d = s * IN; add(`red-${s}`, { nombre: `Redondo liso ${fr(s)}"`, tipo: 'macizo', lado: d, ancho: d, area: Math.PI * d * d / 4, perim: Math.PI * d / 1000 }); }
  for (const s of [0.75, 1, 1.25, 1.5, 2]) for (const c of ['18', '16', '14']) {
    const D = s * IN, t = CAL[c];
    add(`tub-${s}-${c}`, { nombre: `Tubo redondo ${fr(s)}" cal ${c}`, tipo: 'tubo', lado: D, ancho: D, area: Math.PI * (D - t) * t, perim: Math.PI * D / 1000 });
  }
  for (const h of [3, 4, 5, 6]) for (const c of ['14', '12']) {
    const H = h * IN, B = 2 * IN, L = 15.9, t = CAL[c];
    add(`mon-${h}-${c}`, { nombre: `Montén ${h}" cal ${c}`, tipo: 'monten', lado: H, ancho: B, t, area: t * (H + 2 * B + 2 * L), perim: 2 * (H + 2 * B + 2 * L) / 1000, I: (B * H ** 3 - (B - t) * (H - 2 * t) ** 3) / 12, c: H / 2 });
  }
})();
const MADERAS = {
  '1x2': { nombre: 'Tabla 1"×2"', g: 1, a: 2 }, '1x4': { nombre: 'Tabla 1"×4"', g: 1, a: 4 }, '1x6': { nombre: 'Tabla 1"×6"', g: 1, a: 6 },
  '1x8': { nombre: 'Tabla 1"×8"', g: 1, a: 8 }, '1x10': { nombre: 'Tabla 1"×10"', g: 1, a: 10 }, '1x12': { nombre: 'Tabla 1"×12"', g: 1, a: 12 },
  '2x2': { nombre: 'Barrote 2"×2"', g: 2, a: 2 }, '2x4': { nombre: 'Barrote 2"×4"', g: 2, a: 4 }, '2x6': { nombre: 'Viga 2"×6"', g: 2, a: 6 },
  '2x8': { nombre: 'Viga 2"×8"', g: 2, a: 8 }, '4x4': { nombre: 'Polín 4"×4"', g: 4, a: 4 }, '3.5x3.5': { nombre: 'Polín 3½"×3½"', g: 3.5, a: 3.5 },
};
const opsPerfiles = filtro => Object.entries(PERFILES).filter(([k, p]) => !filtro || filtro(k, p)).map(([k, p]) => [k, `${p.nombre} · ${fmt(p.kgm, 2)} kg/m`]);

/* =========================================================================
   OPTIMIZADORES DE CORTE
   ========================================================================= */
// Cortes lineales (perfiles, tablas, varillas): mejor ajuste decreciente
function optLineal(piezas, L, kerf, despunte) {
  const usable = L - despunte;
  const items = []; const over = [];
  piezas.forEach(p => { for (let i = 0; i < p.cant; i++) items.push({ ...p }); });
  items.sort((a, b) => b.largo - a.largo);
  const barras = [];
  for (const it of items) {
    if (it.largo > usable) { over.push(it); continue; }
    let mejor = null;
    for (const b of barras) if (b.resto >= it.largo && (!mejor || b.resto < mejor.resto)) mejor = b;
    if (!mejor) { mejor = { cortes: [], resto: usable }; barras.push(mejor); }
    mejor.cortes.push(it); mejor.resto -= it.largo + kerf;
  }
  barras.forEach(b => b.resto = Math.max(0, b.resto + kerf));
  const usado = items.filter(i => !over.includes(i)).reduce((a, i) => a + i.largo, 0);
  return { barras, over, aprov: barras.length ? usado / (barras.length * L) : 0, L, kerf, despunte };
}
const COLORES = ['#f4d9b0', '#cfe0ef', '#d6e6c3', '#f2cfc4', '#e3d4ee', '#f6ebb0', '#c9e8e3', '#ead6c3', '#dfe3c4', '#f0d0dc', '#d0d8f0', '#f3dcc9'];
function svgBarras(op, nombreMat) {
  const L = op.L, h = 70, gap = 26, W = 1000, s = W / L;
  const nombres = [...new Set(op.barras.flatMap(b => b.cortes.map(c => c.nombre)))];
  const col = n => COLORES[nombres.indexOf(n) % COLORES.length];
  const o = [];
  op.barras.forEach((b, i) => {
    const y = i * (h + gap) + 20; let x = op.despunte * s;
    o.push(`<text x="0" y="${y - 6}" font-size="15" font-weight="700" fill="#333">Tramo ${i + 1}</text>`);
    o.push(`<rect x="0" y="${y}" width="${W}" height="${h}" fill="#e9e4dc" stroke="#777"/>`);
    if (op.despunte) o.push(`<rect x="0" y="${y}" width="${op.despunte * s}" height="${h}" fill="#bbb"/>`);
    for (const c of b.cortes) {
      const w = c.largo * s;
      o.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${col(c.nombre)}" stroke="#444"/>`);
      if (c.angulo && c.angulo !== 90) { o.push(`<path d="M${x} ${y + h} L${x + Math.min(12, w / 4)} ${y} M${x + w} ${y + h} L${x + w - Math.min(12, w / 4)} ${y}" stroke="#c0392b" stroke-width="2"/>`); }
      if (w > 46) {
        o.push(`<text x="${x + w / 2}" y="${y + 30}" font-size="${w > 110 ? 16 : 12}" text-anchor="middle" font-weight="700" fill="#222">${cm(c.largo)}</text>`);
        if (w > 90) o.push(`<text x="${x + w / 2}" y="${y + 52}" font-size="12" text-anchor="middle" fill="#444">${esc(c.nombre.slice(0, Math.floor(w / 7)))}</text>`);
      }
      x += w + op.kerf * s;
    }
    if (b.resto > 5) {
      const w = b.resto * s; const xr = W - w;
      o.push(`<rect x="${xr}" y="${y}" width="${w}" height="${h}" fill="url(#rayas)" stroke="#999"/>`);
      if (w > 60) o.push(`<text x="${xr + w / 2}" y="${y + 40}" font-size="12" text-anchor="middle" fill="#666">sobra ${cm(b.resto)}</text>`);
    }
  });
  const H = op.barras.length * (h + gap) + 30;
  return `<svg viewBox="-4 0 ${W + 8} ${H}" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="rayas" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#f6f3ee"/><line x1="0" y1="0" x2="0" y2="8" stroke="#ccc" stroke-width="3"/></pattern></defs>${o.join('')}</svg>`;
}
// Agrupa piezas por material y optimiza; devuelve materiales, avisos y HTML
function cortarPerfiles(piezas, tramo = AJ.tramo) {
  const grupos = {};
  piezas.forEach(p => { (grupos[p.perfil] = grupos[p.perfil] || []).push(p); });
  const mats = [], avisos = []; let html = ''; let kg = 0, area = 0, cortes = 0;
  for (const [k, ps] of Object.entries(grupos)) {
    const P = PERFILES[k] || { nombre: k, kgm: 0, perim: 0 };
    const op = optLineal(ps, tramo, AJ.kerfMetal, AJ.despunte);
    const mLin = ps.reduce((a, p) => a + p.largo * p.cant, 0) / 1000;
    kg += mLin * P.kgm; area += mLin * P.perim; cortes += ps.reduce((a, p) => a + p.cant, 0);
    mats.push([`${P.nombre} — tramo de ${fmt(tramo / 1000, 2)} m`, op.barras.length, 'tramos', `${fmt(mLin, 2)} m usados · ${Math.round(op.aprov * 100)}% aprovechamiento`]);
    op.over.forEach(o => avisos.push({ err: true, t: `Pieza "${o.nombre}" de ${cm(o.largo)} cm es más larga que el tramo: necesita empalme soldado a tope con placa de refuerzo, o pedir tramo especial.` }));
    html += `<div class="sheet"><b>${esc(P.nombre)}</b> <span class="muted">${op.barras.length} tramo(s) · disco ${AJ.kerfMetal} mm · despunte ${AJ.despunte} mm</span>${svgBarras(op)}</div>`;
  }
  return { mats, avisos, html, kg, area, cortes };
}
// Tabla de cortes para perfiles
function tablaCortesLineal(piezas) {
  return '<table class="t"><tr><th>Pieza</th><th>Material</th><th class="n">Cant.</th><th class="n">Largo</th><th>Corte</th></tr>' +
    piezas.map(p => `<tr><td>${esc(p.nombre)}</td><td class="muted">${esc((PERFILES[p.perfil] || MADERAS[p.perfil] || { nombre: p.perfil }).nombre)}</td><td class="n">${p.cant}</td><td class="n"><b>${cm(p.largo)}</b> cm</td><td>${p.angulo && p.angulo !== 90 ? `<span class="tag r">${p.angulo}°</span>` : '<span class="tag">recto</span>'}</td></tr>`).join('') + '</table>';
}
// Consumibles de herrería a partir de uniones, cortes, área y kg
function consumiblesHerreria({ uniones, perimSoldaduraM, cortes, area, kg }) {
  const L = [];
  const elec = Math.max(0.5, perimSoldaduraM * 0.12);           // ~0.12 kg de electrodo por metro de cordón
  L.push(['Electrodo E6013 1/8" (o microalambre si usas MIG)', Math.ceil(elec * 2) / 2, 'kg', `~${fmt(perimSoldaduraM, 1)} m de cordón en ${uniones} uniones`]);
  L.push(['Disco de corte 4½" para metal', Math.max(2, Math.ceil(cortes / 18)), 'pzas', `${cortes} cortes`]);
  L.push(['Disco de desbaste 4½"', Math.max(1, Math.ceil(uniones / 40)), 'pzas', '']);
  L.push(['Disco flap (lija) 4½" grano 60', Math.max(1, Math.ceil(uniones / 60)), 'pzas', 'Para dejar liso el cordón']);
  const prim = area * 1.15 / 9, esm = area * 2 * 1.15 / 11;
  L.push(['Primer anticorrosivo', litrosComerciales(prim), '', `${fmt(area, 1)} m² de superficie, 1 mano`]);
  L.push(['Esmalte alquidálico', litrosComerciales(esm), '', '2 manos']);
  L.push(['Thinner estándar', litrosComerciales((prim + esm) * 0.25), '', 'Para diluir y limpiar']);
  return L;
}
function litrosComerciales(l) {
  l = Math.max(0.25, l);
  if (l <= 0.25) return '¼ L'; if (l <= 0.5) return '½ L'; if (l <= 1) return '1 L';
  if (l <= 4) return `${Math.ceil(l)} L (o 1 galón)`;
  const c19 = Math.floor(l / 19); const rest = l - c19 * 19; const gal = Math.ceil(rest / 4);
  if (c19 && gal >= 4) return `${c19 + 1} cubeta(s) 19 L`;
  return [c19 ? `${c19} cubeta(s) 19 L` : '', gal ? `${gal} galón(es) 4 L` : ''].filter(Boolean).join(' + ') + ` (${fmt(l, 1)} L)`;
}

/* --------- Tableros: guillotina con varias estrategias --------- */
function hojaDims() { const [a, b] = AJ.hoja.split('x').map(Number); return { SW: Math.max(a, b), SH: Math.min(a, b) }; }
function empacar(items, SW, SH, kerf, margen, rot) {
  const orden = [
    (a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h) || b.w * b.h - a.w * a.h,
    (a, b) => b.w * b.h - a.w * a.h,
    (a, b) => b.h - a.h || b.w - a.w,
    (a, b) => b.w - a.w || b.h - a.h,
    (a, b) => Math.min(b.w, b.h) - Math.min(a.w, a.h) || Math.max(b.w, b.h) - Math.max(a.w, a.h),
  ];
  let best = null;
  for (const o of orden) for (const regla of [0, 1, 2]) {
    const r = empacar1(items, SW, SH, kerf, margen, rot, o, regla);
    const ult = r.sheets.length ? r.sheets[r.sheets.length - 1].aprov : 0;
    const score = r.sheets.length * 10 + ult;
    if (!best || score < best.score) best = { ...r, score };
  }
  return best;
}
function empacar1(items, SW, SH, kerf, margen, rot, orden, regla) {
  const UW = SW - 2 * margen + kerf, UH = SH - 2 * margen + kerf;
  const sorted = items.map(it => ({ ...it })).sort(orden);
  const sheets = [], over = [];
  for (const it of sorted) {
    const w = it.w + kerf, h = it.h + kerf;
    if (!((w <= UW && h <= UH) || (rot && h <= UW && w <= UH))) { over.push(it); continue; }
    let ok = false;
    for (const s of sheets) if (colocar(s, it, w, h, rot, kerf, regla)) { ok = true; break; }
    if (!ok) { const s = { free: [{ x: 0, y: 0, w: UW, h: UH }], used: [] }; sheets.push(s); colocar(s, it, w, h, rot, kerf, regla); }
  }
  sheets.forEach(s => { s.aprov = s.used.reduce((a, u) => a + u.w * u.h, 0) / (SW * SH); s.used.forEach(u => { u.x += margen; u.y += margen; }); });
  return { sheets, over };
}
function colocar(s, it, w, h, rot, kerf, regla) {
  let best = null;
  s.free.forEach((f, i) => {
    const opts = [[w, h, false]]; if (rot && w !== h) opts.push([h, w, true]);
    for (const [ww, hh, r] of opts) if (ww <= f.w && hh <= f.h) {
      const sc = f.w * f.h - ww * hh, ss = Math.min(f.w - ww, f.h - hh);
      if (!best || sc < best.sc || (sc === best.sc && ss < best.ss)) best = { i, ww, hh, r, sc, ss };
    }
  });
  if (!best) return false;
  const f = s.free[best.i]; s.free.splice(best.i, 1);
  const { ww, hh } = best;
  s.used.push({ x: f.x, y: f.y, w: ww - kerf, h: hh - kerf, id: it.id, nombre: it.nombre, rot: best.r, L: it.w, A: it.h });
  const dw = f.w - ww, dh = f.h - hh;
  const vert = regla === 0 ? dw * f.h >= dh * f.w : regla === 1 ? dw < dh : dw >= dh;
  const [a, b] = vert ? [{ x: f.x + ww, y: f.y, w: dw, h: f.h }, { x: f.x, y: f.y + hh, w: ww, h: dh }] : [{ x: f.x, y: f.y + hh, w: f.w, h: dh }, { x: f.x + ww, y: f.y, w: dw, h: hh }];
  [a, b].forEach(r => { if (r.w > 20 && r.h > 20) s.free.push(r); });
  return true;
}
function svgHoja(h, s) {
  const { SW, SH } = h;
  const o = [`<rect x="0" y="0" width="${SW}" height="${SH}" fill="#eee7dc" stroke="#8a6440" stroke-width="4"/>`];
  for (const u of s.used) {
    o.push(`<rect x="${u.x}" y="${u.y}" width="${u.w}" height="${u.h}" fill="${COLORES[(u.id - 1) % COLORES.length]}" stroke="#6b4e31" stroke-width="3"/>`);
    const f = Math.min(55, u.w / 6, u.h / 2.6);
    if (f > 9) {
      o.push(`<text x="${u.x + u.w / 2}" y="${u.y + u.h / 2 - f * .15}" font-size="${f}" font-weight="700" text-anchor="middle" fill="#2b2118">#${u.id}</text>`);
      o.push(`<text x="${u.x + u.w / 2}" y="${u.y + u.h / 2 + f * .95}" font-size="${f * .7}" text-anchor="middle" fill="#5a4632">${u.L}×${u.A}${u.rot ? ' ↻' : ''}</text>`);
    }
  }
  return `<svg viewBox="-10 -10 ${SW + 20} ${SH + 20}" xmlns="http://www.w3.org/2000/svg">${o.join('')}</svg>`;
}

/* =========================================================================
   SVG: utilidades para planos
   ========================================================================= */
const SV = {
  wrap(W, H, body, padF = 0.14) { const p = Math.max(W, H) * padF; return `<svg viewBox="${-p} ${-p} ${W + 2 * p} ${H + 2 * p}" xmlns="http://www.w3.org/2000/svg" font-family="system-ui">${body}</svg>`; },
  rect(x, y, w, h, fill = '#cfd6dd', st = '#33414d', sw = 1) { return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${st}" stroke-width="${sw}"/>`; },
  line(x1, y1, x2, y2, st = '#33414d', sw = 1, dash = '') { return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${st}" stroke-width="${sw}" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`; },
  text(x, y, t, fs, col = '#222', anchor = 'middle', extra = '') { return `<text x="${x}" y="${y}" font-size="${fs}" fill="${col}" text-anchor="${anchor}" ${extra}>${esc(t)}</text>`; },
  // cota horizontal (y = línea de cota) o vertical
  cotaH(x1, x2, y, t, fs) { const c = '#c0392b', w = fs * .08; return SV.line(x1, y, x2, y, c, w) + SV.line(x1, y - fs * .5, x1, y + fs * .5, c, w) + SV.line(x2, y - fs * .5, x2, y + fs * .5, c, w) + SV.text((x1 + x2) / 2, y - fs * .35, t, fs, c); },
  cotaV(x, y1, y2, t, fs) { const c = '#c0392b', w = fs * .08; const cy = (y1 + y2) / 2; return SV.line(x, y1, x, y2, c, w) + SV.line(x - fs * .5, y1, x + fs * .5, y1, c, w) + SV.line(x - fs * .5, y2, x + fs * .5, y2, c, w) + `<text x="${x - fs * .35}" y="${cy}" font-size="${fs}" fill="${c}" text-anchor="middle" transform="rotate(-90 ${x - fs * .35} ${cy})">${esc(t)}</text>`; },
};

/* =========================================================================
   FORMULARIOS GENÉRICOS
   campo: {k, l, t:'num'|'sel'|'chk'|'txt'|'lista', u, def, op:[[v,l]], si:p=>bool, g:'Grupo', ayuda, step}
   ========================================================================= */
function valoresDefecto(calc) { const p = {}; calc.campos.forEach(c => p[c.k] = typeof c.def === 'function' ? c.def() : c.def); return p; }
function pintarForm(calc, params) {
  const root = $('#calc-form'); let html = ''; let grupo = null;
  for (const c of calc.campos) {
    if (c.g && c.g !== grupo) { if (grupo !== null) html += '</div>'; html += `<h3>${esc(c.g)}</h3><div class="grid">`; grupo = c.g; }
    else if (grupo === null) { html += '<div class="grid">'; grupo = ''; }
    const v = params[c.k]; const id = 'p-' + c.k; const full = c.t === 'lista' || c.full ? ' style="grid-column:1/-1"' : '';
    html += `<div class="campo" data-k="${c.k}"${full}>`;
    if (c.t === 'chk') html += `<label class="chk"><input type="checkbox" id="${id}" ${v ? 'checked' : ''}>${esc(c.l)}</label>`;
    else {
      html += `<label for="${id}">${esc(c.l)}${c.u ? ` <span class="u">(${esc(c.u)})</span>` : ''}</label>`;
      if (c.t === 'sel') html += `<select id="${id}">${(typeof c.op === 'function' ? c.op() : c.op).map(([ov, ol]) => `<option value="${esc(ov)}" ${String(ov) === String(v) ? 'selected' : ''}>${esc(ol)}</option>`).join('')}</select>`;
      else if (c.t === 'lista') html += editorLista(id, v || [], c);
      else html += `<input id="${id}" ${c.t === 'num' ? `type="number" inputmode="decimal" step="${c.step || 'any'}"` : 'type="text"'} value="${esc(v ?? '')}">`;
    }
    if (c.ayuda) html += `<div class="ayuda">${esc(c.ayuda)}</div>`;
    html += '</div>';
  }
  html += '</div>';
  root.innerHTML = html;
  root.querySelectorAll('input,select').forEach(el => el.addEventListener('change', () => {
    const c = calc.campos.find(x => 'p-' + x.k === el.id);
    if (c && c.alCambiar) { const nuevos = c.alCambiar(el.type === 'checkbox' ? el.checked : el.value) || {}; for (const [k, v] of Object.entries(nuevos)) { const e2 = $('#p-' + k); if (e2) { if (e2.type === 'checkbox') e2.checked = !!v; else e2.value = v; } } }
    visibilidad(calc);
  }));
  root.querySelectorAll('.lista').forEach(enlazarLista);
  visibilidad(calc);
}
function editorLista(id, filas, c) {
  return `<div class="lista" id="${id}" data-cols='${JSON.stringify(c.cols)}'>${filas.map(f => filaLista(c.cols, f)).join('')}<button type="button" class="sm add">+ Agregar pieza</button></div>`;
}
function filaLista(cols, f = {}) {
  return `<div class="fila">${cols.map(col => `<input data-c="${col.k}" placeholder="${esc(col.l)}" ${col.t === 'num' ? 'type="number" inputmode="decimal"' : ''} value="${esc(f[col.k] ?? '')}" style="flex:${col.flex || 1}">`).join('')}<button type="button" class="sm del">✕</button></div>`;
}
function enlazarLista(el) {
  const cols = JSON.parse(el.dataset.cols);
  el.querySelector('.add').onclick = () => { el.querySelector('.add').insertAdjacentHTML('beforebegin', filaLista(cols)); enlazarDel(el); };
  enlazarDel(el);
}
function enlazarDel(el) { el.querySelectorAll('.del').forEach(b => b.onclick = () => b.parentElement.remove()); }
function leerForm(calc) {
  const p = {};
  for (const c of calc.campos) {
    const el = $('#p-' + c.k); if (!el) { p[c.k] = c.def; continue; }
    if (c.t === 'chk') p[c.k] = el.checked;
    else if (c.t === 'num') { const v = parseFloat(el.value); p[c.k] = isFinite(v) ? v : 0; }
    else if (c.t === 'lista') {
      p[c.k] = [...el.querySelectorAll('.fila')].map(f => { const o = {}; f.querySelectorAll('input').forEach(i => o[i.dataset.c] = i.type === 'number' ? (parseFloat(i.value) || 0) : i.value.trim()); return o; }).filter(o => Object.values(o).some(v => v));
    }
    else p[c.k] = el.value;
  }
  return p;
}
function visibilidad(calc) {
  const p = leerForm(calc);
  calc.campos.forEach(c => { if (!c.si) return; const d = $(`.campo[data-k="${c.k}"]`); if (d) d.hidden = !c.si(p); });
}

/* =========================================================================
   VISTAS
   ========================================================================= */
let ACT = { calc: null, params: null, res: null, nota: null };
function irVista(id) {
  $$('section.vista').forEach(s => s.classList.toggle('on', s.id === id));
  const tabMap = { 'v-inicio': 'v-inicio', 'v-calc': 'v-inicio', 'v-dibujo': 'v-inicio', 'v-foto': 'v-inicio', 'v-medir': 'v-medir', 'v-aprende': 'v-aprende', 'v-presu': 'v-presu', 'v-mas': 'v-mas' };
  $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.v === tabMap[id]));
  scrollTo(0, 0);
  if (id === 'v-dibujo' && window.DIB) setTimeout(DIB.resize, 30);
  if (id === 'v-presu') pintarPresupuesto();
  if (id === 'v-mas') pintarProyectos();
  if (id === 'v-medir' && window.MED) MED.historial();
}
function pintarInicio() {
  let html = '';
  for (const [k, o] of Object.entries(OFICIOS)) {
    const cs = Object.values(REG).filter(c => c.oficio === k);
    if (!cs.length) continue;
    html += `<h2 class="oficio" style="--c:${o.color}">${esc(o.nombre)}</h2><div class="tiles">` +
      cs.map(c => `<button class="tile" data-calc="${c.id}"><span class="ic">${c.icono || ''}</span><b>${esc(c.nombre)}</b><small>${esc(c.desc || '')}</small></button>`).join('') + '</div>';
  }
  $('#oficios').innerHTML = html;
  $$('[data-calc]').forEach(b => b.onclick = () => abrirCalc(b.dataset.calc));
}
function abrirCalc(id, params, nota) {
  const calc = REG[id]; if (!calc) return;
  ACT = { calc, params: Object.assign(valoresDefecto(calc), params || {}), res: null, nota: nota || null };
  $('#calc-titulo').textContent = calc.nombre;
  $('#calc-oficio').textContent = OFICIOS[calc.oficio].nombre;
  $('#calc-desc').textContent = calc.ayuda || calc.desc || '';
  $('#calc-dibujar').hidden = !calc.dibujable;
  pintarNotaIA();
  pintarForm(calc, ACT.params);
  $('#calc-res').hidden = true;
  irVista('v-calc');
  if (params) calcularActual(false);
}
function pintarNotaIA() {
  const n = ACT.nota; const d = $('#calc-ia');
  if (!n) { d.hidden = true; return; }
  d.hidden = false;
  d.innerHTML = `<b>✨ Lo que vio la IA en tu foto</b>${n.descripcion ? `<p>${esc(n.descripcion)}</p>` : ''}${n.confianza ? `<p class="muted">Confianza: ${esc(n.confianza)}</p>` : ''}${(n.preguntas || []).length ? `<p><b>Verifica:</b></p><ul>${n.preguntas.map(q => `<li>${esc(q)}</li>`).join('')}</ul>` : ''}<p class="muted">Revisa las medidas abajo: la foto no da precisión de milímetros. Corrige lo que haga falta y presiona Calcular.</p>`;
}
function calcularActual(saltar = true) {
  const calc = ACT.calc; const p = leerForm(calc); ACT.params = p;
  let res;
  try { res = calc.calc(p); } catch (e) { console.error(e); toast('Revisa los datos: ' + e.message); return; }
  if (ACT.nota) {
    res.problemas = [...(ACT.nota.problemas || []).map(x => typeof x === 'string' ? { p: x, s: '' } : x), ...(res.problemas || [])];
    if (ACT.nota.pasos && ACT.nota.pasos.length && !(res.pasos || []).length) res.pasos = ACT.nota.pasos.map(t => ({ titulo: '', texto: t }));
  }
  ACT.res = res; pintarResultado(res);
  if (saltar) setTimeout(() => $('#calc-res').scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
}
function pintarResultado(R) {
  $('#calc-res').hidden = false;
  $('#r-avisos').innerHTML = (R.avisos || []).map(a => `<div class="aviso ${a.err ? 'err' : ''}">${esc(a.t)}</div>`).join('');
  $('#r-kpis').innerHTML = (R.kpis || []).map(([b, s]) => `<div class="kpi"><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('');
  const mats = R.materiales || [];
  $('#r-mat').innerHTML = mats.length ? '<table class="t"><tr><th>Material</th><th class="n">Cantidad</th><th>Nota</th></tr>' + mats.map(([c, n, u, nota]) => `<tr><td>${esc(c)}</td><td class="n"><b>${esc(n)}</b> ${esc(u || '')}</td><td class="muted">${esc(nota || '')}</td></tr>`).join('') + '</table>' : '';
  $('#r-mat-card').hidden = !mats.length;
  $('#r-dib').innerHTML = (R.dibujos || []).map(d => `<div class="card draw"><h3>${esc(d.titulo)}</h3>${d.svg}</div>`).join('') || '<p class="muted">Sin dibujo para este cálculo.</p>';
  $('#r-cortes').innerHTML = R.cortesHTML || '<p class="muted">Este cálculo no lleva lista de cortes.</p>';
  if (typeof pintarGuiado === 'function') pintarGuiado(R);
  else $('#r-pasos').innerHTML = (R.pasos || []).map(p => `<li>${p.titulo ? `<b>${esc(p.titulo)}</b>` : ''}${esc(p.texto)}</li>`).join('') || '<li class="muted">—</li>';
  $('#r-tools').innerHTML = (R.herramientas || []).map(t => `<li>${esc(t)}</li>`).join('');
  $('#r-prob').innerHTML = (R.problemas || []).map(x => `<div class="prob"><b>⚠ ${esc(x.p)}</b>${x.s ? `<p>${esc(x.s)}</p>` : ''}</div>`).join('') || '<p class="muted">—</p>';
  const segs = [['resumen', 'Resumen'], ['dibujo', 'Plano'], ['cortes', 'Cortes'], ['pasos', 'Guía paso a paso'], ['problemas', 'Problemas']].filter(([k]) => (k !== 'cortes' || R.cortesHTML) && (k !== 'dibujo' || (R.dibujos || []).length));
  $('#r-segs').innerHTML = segs.map(([k, l], i) => `<button data-r="${k}" class="${i ? '' : 'on'}">${l}</button>`).join('');
  $$('#r-segs button').forEach(b => b.onclick = () => verSeg(b.dataset.r));
  verSeg('resumen');
}
function verSeg(k) { $$('#r-segs button').forEach(b => b.classList.toggle('on', b.dataset.r === k)); $$('[data-rp]').forEach(d => d.hidden = d.dataset.rp !== k); }
function textoResultado() {
  const R = ACT.res; if (!R) return '';
  const L = [`TALLER Y OBRA — ${ACT.calc.nombre}${R.titulo ? ': ' + R.titulo : ''}`, ''];
  (R.kpis || []).forEach(([b, s]) => L.push(`${s}: ${b}`));
  L.push('', 'MATERIALES'); (R.materiales || []).forEach(([c, n, u]) => L.push(`- ${c}: ${n} ${u || ''}`));
  if (R.cortesTexto) L.push('', 'CORTES', R.cortesTexto);
  return L.join('\n');
}

/* =========================================================================
   PROYECTOS Y PRESUPUESTO
   ========================================================================= */
function guardarProyecto() {
  if (!ACT.calc) return;
  const nombre = ACT.params.nombre || ACT.calc.nombre;
  const L = LS.get('proyectos', []);
  L.unshift({ id: Date.now(), nombre: `${ACT.calc.nombre}${ACT.res?.titulo ? ' · ' + ACT.res.titulo : ''}`, calc: ACT.calc.id, params: ACT.params, nota: ACT.nota, fecha: new Date().toISOString() });
  LS.set('proyectos', L.slice(0, 80)); toast('Proyecto guardado en Más');
}
function pintarProyectos() {
  const L = LS.get('proyectos', []);
  $('#p-lista').innerHTML = L.length ? L.map(p => `<div class="proj"><div><b>${esc(p.nombre)}</b><br><small>${esc((REG[p.calc] && OFICIOS[REG[p.calc].oficio].nombre) || '')} · ${new Date(p.fecha).toLocaleDateString('es-MX')}</small></div><div class="row"><button class="sm" data-abrir="${p.id}">Abrir</button><button class="sm" data-borrar="${p.id}">🗑</button></div></div>`).join('') : '<p class="muted">Aún no guardas proyectos.</p>';
  $$('[data-abrir]').forEach(b => b.onclick = () => { const p = LS.get('proyectos', []).find(x => x.id == b.dataset.abrir); if (p && REG[p.calc]) abrirCalc(p.calc, p.params, p.nota); });
  $$('[data-borrar]').forEach(b => b.onclick = () => dosToques(b, () => { LS.set('proyectos', LS.get('proyectos', []).filter(x => x.id != b.dataset.borrar)); pintarProyectos(); }, '¿Borrar?'));
}
function agregarPresupuesto() {
  if (!ACT.res) return;
  const P = LS.get('presupuesto', { cliente: '', partidas: [] });
  P.partidas.push({ id: Date.now(), nombre: `${ACT.calc.nombre}${ACT.res.titulo ? ' · ' + ACT.res.titulo : ''}`, lineas: (ACT.res.materiales || []).map(([c, n, u]) => ({ c, n: parseFloat(String(n).replace(/[^\d.]/g, '')) || 1, u: u || '', txt: String(n) })) });
  LS.set('presupuesto', P); toast('Agregado al presupuesto');
}
function pintarPresupuesto() {
  const P = LS.get('presupuesto', { cliente: '', partidas: [] });
  $('#pr-cliente').value = P.cliente || '';
  $('#pr-mo').value = AJ.manoObraPct; $('#pr-ut').value = AJ.utilidadPct;
  if (!P.partidas.length) { $('#pr-lista').innerHTML = '<p class="muted">Vacío. En cualquier cálculo presiona <b>Agregar a presupuesto</b>. Los precios que captures aquí se recuerdan para la próxima vez.</p>'; $('#pr-total').innerHTML = ''; return; }
  $('#pr-lista').innerHTML = P.partidas.map((pa, i) => `<div class="card"><div class="row" style="justify-content:space-between"><b>${esc(pa.nombre)}</b><button class="sm" data-quitar="${i}">Quitar</button></div><table class="t"><tr><th>Concepto</th><th class="n">Cant.</th><th class="n">P. unit.</th><th class="n">Importe</th></tr>${pa.lineas.map((l, j) => `<tr><td>${esc(l.c)}<br><small class="muted">${esc(l.txt)} ${esc(l.u)}</small></td><td class="n"><input class="qty" data-i="${i}" data-j="${j}" type="number" inputmode="decimal" value="${l.n}"></td><td class="n"><input class="pu" data-c="${esc(l.c)}" type="number" inputmode="decimal" value="${PRECIOS[l.c] ?? ''}" placeholder="0"></td><td class="n imp" data-i="${i}" data-j="${j}"></td></tr>`).join('')}</table></div>`).join('');
  $$('[data-quitar]').forEach(b => b.onclick = () => { P.partidas.splice(+b.dataset.quitar, 1); LS.set('presupuesto', P); pintarPresupuesto(); });
  $$('.pu').forEach(inp => inp.oninput = () => { PRECIOS[inp.dataset.c] = parseFloat(inp.value) || 0; $$(`.pu`).forEach(o => { if (o !== inp && o.dataset.c === inp.dataset.c) o.value = inp.value; }); LS.set('precios', PRECIOS); totales(); });
  $$('.qty').forEach(inp => inp.oninput = () => { P.partidas[inp.dataset.i].lineas[inp.dataset.j].n = parseFloat(inp.value) || 0; LS.set('presupuesto', P); totales(); });
  totales();
  function totales() {
    let mat = 0;
    P.partidas.forEach((pa, i) => pa.lineas.forEach((l, j) => { const imp = l.n * (PRECIOS[l.c] || 0); mat += imp; const td = $(`.imp[data-i="${i}"][data-j="${j}"]`); if (td) td.textContent = imp ? money(imp) : '—'; }));
    const mo = mat * (parseFloat($('#pr-mo').value) || 0) / 100; const sub = mat + mo; const ut = sub * (parseFloat($('#pr-ut').value) || 0) / 100;
    $('#pr-total').innerHTML = `<table class="t"><tr><td>Materiales</td><td class="n">${money(mat)}</td></tr><tr><td>Mano de obra</td><td class="n">${money(mo)}</td></tr><tr><td>Utilidad / imprevistos</td><td class="n">${money(ut)}</td></tr><tr class="tot"><td><b>Total</b></td><td class="n"><b>${money(sub + ut)}</b></td></tr></table>`;
    P._tot = { mat, mo, ut, total: sub + ut };
  }
  $('#pr-mo').oninput = $('#pr-ut').oninput = () => { AJ.manoObraPct = parseFloat($('#pr-mo').value) || 0; AJ.utilidadPct = parseFloat($('#pr-ut').value) || 0; LS.set('ajustes', AJ); totales(); };
  $('#pr-cliente').oninput = () => { P.cliente = $('#pr-cliente').value; LS.set('presupuesto', P); };
  $('#pr-compartir').onclick = () => compartir(textoPresupuesto(P));
  $('#pr-vaciar').onclick = e => dosToques(e.currentTarget, () => { LS.set('presupuesto', { cliente: '', partidas: [] }); pintarPresupuesto(); }, '¿Vaciar?');
}
function money(n) { return AJ.moneda + Number(n).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function textoPresupuesto(P) {
  const L = [`PRESUPUESTO${P.cliente ? ' — ' + P.cliente : ''}`, new Date().toLocaleDateString('es-MX'), ''];
  P.partidas.forEach(pa => { L.push(`▶ ${pa.nombre}`); pa.lineas.forEach(l => L.push(`  ${l.c}: ${fmt(l.n, 2)} ${l.u}${PRECIOS[l.c] ? ` × ${money(PRECIOS[l.c])} = ${money(l.n * PRECIOS[l.c])}` : ''}`)); L.push(''); });
  if (P._tot) L.push(`Materiales: ${money(P._tot.mat)}`, `Mano de obra: ${money(P._tot.mo)}`, `Utilidad/imprevistos: ${money(P._tot.ut)}`, `TOTAL: ${money(P._tot.total)}`);
  return L.join('\n');
}
async function compartir(txt) {
  if (navigator.share) { try { await navigator.share({ text: txt }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(txt); toast('Copiado: pégalo en WhatsApp'); } catch (e) { $('#copia-txt').value = txt; $('#copia').hidden = false; }
}

/* =========================================================================
   AJUSTES
   ========================================================================= */
function initAjustes() {
  const m = { '#a-hoja': 'hoja', '#a-kerf': 'kerf', '#a-margen': 'margen', '#a-kerfm': 'kerfMetal', '#a-desp': 'despunte', '#a-tramo': 'tramo', '#a-moneda': 'moneda', '#a-iamodo': 'iaModo', '#a-iakey': 'iaKey', '#a-iamodelo': 'iaModelo', '#a-iaworker': 'iaWorker', '#a-gemkey': 'gemKey', '#a-gemmodelo': 'gemModelo' };
  const txt = ['hoja', 'moneda', 'iaModo', 'iaKey', 'iaModelo', 'iaWorker', 'gemKey', 'gemModelo'];
  for (const [s, k] of Object.entries(m)) $(s).value = AJ[k];
  const vis = () => { const m = $('#a-iamodo').value; $('#a-key-row').hidden = m !== 'directo'; $('#a-worker-row').hidden = m !== 'worker'; $('#a-gem-row').hidden = m !== 'gemini'; $('#a-modelo-row').hidden = !(m === 'directo' || m === 'worker'); };
  $('#a-iamodo').onchange = vis; vis();
  if (iaLista()) $('#a-estado').innerHTML = `<span class="ok">✓ IA activa: ${{ gemini: 'Gemini', directo: 'Claude', worker: 'tu servicio' }[AJ.iaModo]}</span>`;
  $('#a-guardar-ia').onclick = () => $('#a-guardar').onclick();
  $('#a-guardar').onclick = () => {
    for (const [s, k] of Object.entries(m)) { const v = $(s).value; AJ[k] = txt.includes(k) ? v.trim() : (parseFloat(v) || 0); }
    AJ.tramo = AJ.tramo < 1000 ? AJ.tramo * 1000 : AJ.tramo;
    LS.set('ajustes', AJ);
    const ok = LS.get('ajustes', {}).gemKey === AJ.gemKey && LS.get('ajustes', {}).iaKey === AJ.iaKey;
    const nom = { gemini: 'Gemini', directo: 'Claude', worker: 'tu servicio', no: 'sin IA' }[AJ.iaModo];
    $('#a-estado').innerHTML = ok ? `<span class="ok">✓ Guardado. IA: ${nom}${iaLista() ? ' (lista)' : AJ.iaModo === 'no' ? '' : ' — falta la clave'}</span>` : '<span class="warn">✗ Este navegador no dejó guardar. Abre la app desde 2603jorge.github.io/taller-y-obra en Chrome (no desde la vista previa de Claude).</span>';
    toast(ok ? 'Ajustes guardados' : 'No se pudo guardar'); pintarEstadoIA();
  };
}
function iaLista() { return (AJ.iaModo === 'directo' && AJ.iaKey) || (AJ.iaModo === 'worker' && AJ.iaWorker) || (AJ.iaModo === 'gemini' && AJ.gemKey); }
function pintarEstadoIA() {
  const d = $('#foto-estado'); if (!d) return;
  d.innerHTML = iaLista() ? (navigator.onLine ? '<span class="ok">● IA lista</span>' : '<span class="warn">● Sin señal: la foto se guarda y se analiza al volver la conexión</span>')
    : '<span class="warn">● Falta activar la IA (Más → Ajustes). Sin IA puedes medir sobre la foto y elegir el trabajo a mano.</span>';
}

/* =========================================================================
   ARRANQUE
   ========================================================================= */
let promptInstalar = null;
if (typeof window !== 'undefined') {
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptInstalar = e; const b = $('#btn-instalar'); if (b) b.hidden = false; });
  document.addEventListener('DOMContentLoaded', () => {
    pintarInicio(); initAjustes();
    $$('#nav button').forEach(b => b.onclick = () => irVista(b.dataset.v));
    $$('[data-ir]').forEach(b => b.onclick = () => irVista(b.dataset.ir));
    $$('[data-abrir-calc]').forEach(b => b.onclick = () => abrirCalc(b.dataset.abrirCalc));
    $('#calc-btn').onclick = () => calcularActual();
    $('#calc-volver').onclick = () => irVista('v-inicio');
    $('#calc-dibujar').onclick = () => irVista('v-dibujo');
    $('#r-guardar').onclick = guardarProyecto;
    $('#r-presu').onclick = agregarPresupuesto;
    $('#r-compartir').onclick = () => compartir(textoResultado());
    $('#r-print').onclick = () => { $$('[data-rp]').forEach(d => d.hidden = false); setTimeout(() => { try { window.print(); } catch (e) {} verSeg('resumen'); }, 60); };
    $('#copia-cerrar').onclick = () => $('#copia').hidden = true;
    const red = () => { const on = navigator.onLine; $('#net').textContent = on ? 'En línea' : 'Sin conexión'; $('#net').classList.toggle('off', !on); pintarEstadoIA(); if (on && window.IA) IA.procesarCola(); };
    red(); addEventListener('online', red); addEventListener('offline', red);
    $('#btn-instalar').onclick = async () => { if (!promptInstalar) return; promptInstalar.prompt(); await promptInstalar.userChoice; promptInstalar = null; $('#btn-instalar').hidden = true; };
    if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
    document.dispatchEvent(new Event('tyo-listo'));
  });
}
