'use strict';
/* =========================================================================
   CARPINTERÍA: muebles de tablero, puertas de tambor, cortes de madera
   ========================================================================= */
const MATERIALES = {
  mel16: { nombre: 'Melamina 16 mm', t: 16, canto: true, veta: false, tipo: 'melamina' },
  mel19: { nombre: 'Melamina 19 mm', t: 19, canto: true, veta: false, tipo: 'melamina' },
  mdf15: { nombre: 'MDF 15 mm', t: 15, canto: false, veta: false, tipo: 'mdf' },
  mdf18: { nombre: 'MDF 18 mm', t: 18, canto: false, veta: false, tipo: 'mdf' },
  pino19: { nombre: 'Tablero de pino 19 mm', t: 19, canto: false, veta: true, tipo: 'pino' },
  tri15: { nombre: 'Triplay 15 mm', t: 15, canto: false, veta: true, tipo: 'triplay' },
};
const TIPOS_MUEBLE = {
  librero: { n: 'Librero', alto: 180, ancho: 80, fondo: 30, entrepanos: 4, divisiones: 0, puertas: 0, cajones: 0, poscaj: 'abajo', altocaj: 18, zoclo: 5, tubo: false },
  alacena: { n: 'Alacena / gabinete', alto: 180, ancho: 80, fondo: 40, entrepanos: 3, divisiones: 0, puertas: 2, cajones: 0, poscaj: 'abajo', altocaj: 18, zoclo: 7, tubo: false },
  bajo: { n: 'Mueble bajo / cocina', alto: 90, ancho: 80, fondo: 55, entrepanos: 1, divisiones: 0, puertas: 2, cajones: 1, poscaj: 'arriba', altocaj: 16, zoclo: 10, tubo: false },
  cajonera: { n: 'Cajonera', alto: 75, ancho: 50, fondo: 50, entrepanos: 0, divisiones: 0, puertas: 0, cajones: 4, poscaj: 'abajo', altocaj: 17, zoclo: 5, tubo: false },
  buro: { n: 'Buró', alto: 55, ancho: 45, fondo: 40, entrepanos: 0, divisiones: 0, puertas: 0, cajones: 1, poscaj: 'arriba', altocaj: 15, zoclo: 5, tubo: false },
  closet: { n: 'Closet', alto: 200, ancho: 120, fondo: 55, entrepanos: 4, divisiones: 1, puertas: 2, cajones: 0, poscaj: 'abajo', altocaj: 18, zoclo: 7, tubo: true },
  tv: { n: 'Mueble de TV', alto: 50, ancho: 160, fondo: 40, entrepanos: 0, divisiones: 2, puertas: 0, cajones: 0, poscaj: 'abajo', altocaj: 15, zoclo: 5, tubo: false },
  escritorio: { n: 'Escritorio / mesa', alto: 75, ancho: 120, fondo: 60, entrepanos: 0, divisiones: 0, puertas: 0, cajones: 0, poscaj: 'abajo', altocaj: 15, zoclo: 0, tubo: false },
};
const CORREDERAS = [250, 300, 350, 400, 450, 500, 550];
const MUEB = { custom: null };

registrar({
  id: 'mueble', oficio: 'carpinteria', icono: '🗄️', nombre: 'Mueble de tablero', desc: 'Libreros, alacenas, cocinas, closets, cajoneras, burós', dibujable: true,
  ayuda: 'Melamina, MDF, pino o triplay. Te da hojas, cortes acomodados, cubrecanto, herrajes, plano y paso a paso.',
  campos: [
    { k: 'tipo', l: 'Tipo de mueble', t: 'sel', def: 'librero', op: Object.entries(TIPOS_MUEBLE).map(([k, v]) => [k, v.n]), full: true,
      alCambiar: v => { MUEB.custom = null; const T = TIPOS_MUEBLE[v]; return { alto: T.alto, ancho: T.ancho, fondo: T.fondo, entrepanos: T.entrepanos, divisiones: T.divisiones, puertas: T.puertas, cajones: T.cajones, poscaj: T.poscaj, altocaj: T.altocaj, zoclo: T.zoclo, tubo: T.tubo }; } },
    { k: 'alto', l: 'Alto', u: 'cm', t: 'num', def: 180, g: 'Medidas exteriores' }, { k: 'ancho', l: 'Ancho', u: 'cm', t: 'num', def: 80 }, { k: 'fondo', l: 'Fondo', u: 'cm', t: 'num', def: 30 },
    { k: 'mat', l: 'Tablero', t: 'sel', def: 'mel16', op: Object.entries(MATERIALES).map(([k, v]) => [k, v.nombre]), g: 'Material' },
    { k: 'fondoEsp', l: 'Trasero', t: 'sel', def: '3', op: [['3', 'MDF / fibracel 3 mm'], ['6', 'MDF 6 mm'], ['0', 'Sin trasero']] },
    { k: 'entrepanos', l: 'Entrepaños por columna', t: 'num', def: 4, g: 'Distribución', si: p => p.tipo !== 'escritorio' },
    { k: 'divisiones', l: 'Divisiones verticales', t: 'num', def: 0, si: p => p.tipo !== 'escritorio' },
    { k: 'puertas', l: 'Puertas', t: 'sel', def: '0', op: [['0', '0'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']], si: p => p.tipo !== 'escritorio' },
    { k: 'zoclo', l: 'Zoclo', u: 'cm', t: 'num', def: 5, si: p => p.tipo !== 'escritorio' },
    { k: 'cajones', l: 'Cajones', t: 'num', def: 0, si: p => p.tipo !== 'escritorio' },
    { k: 'altocaj', l: 'Alto de cada cajón', u: 'cm', t: 'num', def: 18, si: p => p.tipo !== 'escritorio' && p.cajones > 0 },
    { k: 'poscaj', l: 'Cajones van', t: 'sel', def: 'abajo', op: [['abajo', 'Abajo'], ['arriba', 'Arriba']], si: p => p.tipo !== 'escritorio' && p.cajones > 0 },
    { k: 'tubo', l: 'Tubo para colgar ropa', t: 'chk', def: false, si: p => p.tipo !== 'escritorio' },
  ],
  calc(p) {
    const cfg = { tipo: p.tipo, H: p.alto * 10, W: p.ancho * 10, D: p.fondo * 10, mat: p.mat, fondoEsp: +p.fondoEsp, entrepanos: p.entrepanos, divisiones: p.divisiones, puertas: +p.puertas, cajones: p.cajones, posCaj: p.poscaj, altoCaj: Math.max(80, p.altocaj * 10), zoclo: p.zoclo * 10, tubo: p.tubo, custom: MUEB.custom };
    const R = calcMueble(cfg);
    return salidaMueble(R);
  },
});

function calcMueble(cfg) {
  const M = MATERIALES[cfg.mat]; const t = M.t; const tb = cfg.fondoEsp;
  const { W, H, D } = cfg; const z = cfg.tipo === 'escritorio' ? 0 : cfg.zoclo;
  const piezas = [], avisos = [];
  const geo = { W, H, D, t, z, tb, panels: [], doors: [], fronts: [], tubos: [], cols: [] };
  const cnt = { juntasCasco: 0, entrepanosMov: 0, cajones: 0, puertas: 0, bisagras: 0, tuboLen: 0, escuadras: 0, Ls: 0, divisiones: 0 };
  const add = (nombre, L, A, cant, grupo, cL, cA, mat = 'main') => { if (cant > 0 && L > 0 && A > 0) piezas.push({ nombre, L: Math.round(L), A: Math.round(A), cant, grupo, cL, cA, mat }); };
  if (W < 200 || H < 200 || D < 150) avisos.push({ err: true, t: 'Las medidas son muy chicas. Revisa que estén en centímetros.' });

  if (cfg.tipo === 'escritorio') {
    add('Cubierta', W, D, 1, 'Estructura', 2, 2);
    add('Costado (pata de panel)', H - t, D - 20, 2, 'Estructura', 2, 0);
    add('Faldón trasero', W - 2 * t, 200, 1, 'Estructura', 1, 0);
    geo.panels.push({ x: 0, y: H - t, w: W, h: t, k: 'panel' }, { x: 0, y: 0, w: t, h: H - t, k: 'panel' }, { x: W - t, y: 0, w: t, h: H - t, k: 'panel' }, { x: t, y: H - t - 200, w: W - 2 * t, h: 200, k: 'faldon' });
    cnt.juntasCasco = 4; cnt.escuadras = 6;
    if (W > 1600) avisos.push({ t: 'Cubierta de más de 1.60 m: agrega un travesaño o pata central para que no se pandee.' });
    return finMueble(cfg, M, piezas, avisos, geo, cnt);
  }
  const innerW = W - 2 * t, y0 = z + t, yT = H - t, innerH = yT - y0;
  add('Costado', H, D, 2, 'Casco', 1, 1); add('Techo', innerW, D, 1, 'Casco', 1, 0); add('Piso', innerW, D, 1, 'Casco', 1, 0);
  geo.panels.push({ x: 0, y: 0, w: t, h: H, k: 'panel' }, { x: W - t, y: 0, w: t, h: H, k: 'panel' }, { x: t, y: H - t, w: innerW, h: t, k: 'panel' }, { x: t, y: z, w: innerW, h: t, k: 'panel' });
  cnt.juntasCasco += 4;
  if (z > 0) { add('Zoclo frontal', innerW, z, 1, 'Casco', 1, 0); add('Zoclo trasero', innerW, z, 1, 'Casco', 0, 0); geo.panels.push({ x: t, y: 0, w: innerW, h: z, k: 'zoclo' }); cnt.juntasCasco += 4; }
  const tieneDiv = cfg.divisiones > 0 || (cfg.custom && cfg.custom.divs && cfg.custom.divs.length);
  if (innerW > 1000 && !tieneDiv) avisos.push({ t: `Claro interior de ${cm(innerW)} cm sin división: el techo y los entrepaños se pandean. Pon al menos 1 división vertical.` });

  const nC = Math.max(0, cfg.cajones | 0);
  let soloCaj = false, sep = null, oz0 = y0, oz1 = yT, cz0 = 0, cz1 = 0;
  if (nC > 0) {
    const dz = nC * cfg.altoCaj;
    if (dz >= innerH - t - 150) { soloCaj = true; cz0 = y0; cz1 = yT; }
    else if (cfg.posCaj === 'arriba') { cz1 = yT; cz0 = yT - dz; sep = cz0 - t; oz0 = y0; oz1 = sep; }
    else { cz0 = y0; cz1 = y0 + dz; sep = cz1; oz0 = sep + t; oz1 = yT; }
  }
  if (sep !== null) { add('Entrepaño fijo (separador)', innerW, D, 1, 'Casco', 1, 0); geo.panels.push({ x: t, y: sep, w: innerW, h: t, k: 'panel' }); cnt.juntasCasco += 2; geo.sep = sep; }
  if (!soloCaj) {
    let divLefts = [];
    if (cfg.custom && cfg.custom.divs) divLefts = cfg.custom.divs.map(c => c - t / 2).filter(x => x > t + 60 && x < W - 2 * t - 60).sort((a, b) => a - b);
    else { const n = Math.max(0, cfg.divisiones | 0); const cw = (innerW - n * t) / (n + 1); for (let i = 0; i < n; i++) divLefts.push(t + (i + 1) * cw + i * t); }
    const cols = []; let x = t;
    for (const dl of divLefts) { cols.push({ x0: x, x1: dl }); x = dl + t; }
    cols.push({ x0: x, x1: W - t });
    const hDiv = oz1 - oz0;
    if (divLefts.length) { add('División vertical', hDiv, D, divLefts.length, 'Casco', 1, 0); divLefts.forEach(dl => geo.panels.push({ x: dl, y: oz0, w: t, h: hDiv, k: 'panel' })); cnt.juntasCasco += 2 * divLefts.length; cnt.divisiones = divLefts.length; }
    const shelfD = D - (cfg.puertas > 0 ? 20 : 10) - tb;
    cols.forEach((c, ci) => {
      let ys = []; const w = c.x1 - c.x0;
      if (cfg.custom && cfg.custom.shelves) ys = (cfg.custom.shelves[ci] || []).map(y => y - t / 2).filter(y => y > oz0 + 40 && y + t < oz1 - 40).sort((a, b) => a - b).filter((y, i, a) => !i || y - a[i - 1] > t + 30);
      else if (cfg.tubo && ci === 0) { const y = oz1 - 300 - t; if (y > oz0 + 900) { ys = [y]; c.tubo = y - 60; } else avisos.push({ t: 'El mueble es muy bajo para tubo de ropa (necesita ~1.20 m libres).' }); }
      else { const s = Math.max(0, cfg.entrepanos | 0); const gap = (hDiv - s * t) / (s + 1); if (s > 0 && gap < 120) avisos.push({ t: `Entre entrepaños quedan solo ${cm(gap)} cm.` }); for (let k = 0; k < s; k++) ys.push(oz0 + (k + 1) * gap + k * t); }
      c.shelves = ys;
      if (ys.length) { add('Entrepaño', w - 2, shelfD, ys.length, 'Interior', 1, 0); cnt.entrepanosMov += ys.length; }
      ys.forEach(y => geo.panels.push({ x: c.x0, y, w, h: t, k: 'shelf' }));
      if (c.tubo) { geo.tubos.push({ x0: c.x0, x1: c.x1, y: c.tubo }); cnt.tuboLen += w; }
      const maxClaro = M.tipo === 'mdf' ? 700 : t >= 19 ? 900 : 800;
      if (w > maxClaro && ys.length) avisos.push({ t: `Entrepaño de ${cm(w)} cm: en ${M.nombre} con peso (libros, despensa) se pandea arriba de ~${cm(maxClaro)} cm. Pon una división o un refuerzo (listón al frente).` });
    });
    geo.cols = cols; geo.oz = [oz0, oz1];
  }
  if (tb > 0) {
    const { SW, SH } = hojaDims(); let fw = W - 4, fh = H - z - 4, n = 1;
    const fits = (w, h) => (w <= SW && h <= SH) || (h <= SW && w <= SH);
    if (!fits(fw, fh)) { n = Math.ceil(fw / SH); while (n < 6 && !fits(fw / n, fh)) n++; avisos.push({ t: `El trasero no cabe en una hoja: va en ${n} partes unidas sobre una división o un listón.` }); }
    add(n > 1 ? 'Trasero (parte)' : 'Trasero', fh, n > 1 ? fw / n : fw, n, 'Trasero', 0, 0, 'fondo'); geo.fondo = { fw, fh, n };
  }
  const g = 2, gm = 3, nP = Math.max(0, cfg.puertas | 0);
  if (nP > 0 && !soloCaj) {
    const abajo = sep !== null && cfg.posCaj !== 'arriba';
    const yb = abajo ? sep + t / 2 + 1.5 : (z > 0 ? z + g : g);
    const top = (sep !== null && cfg.posCaj === 'arriba') ? sep + t / 2 - 1.5 : H - g;
    const dh = top - yb, dw = (W - 2 * g - (nP - 1) * gm) / nP;
    add('Puerta', dh, dw, nP, 'Frentes', 2, 2);
    const bis = dh <= 900 ? 2 : dh <= 1600 ? 3 : dh <= 2000 ? 4 : 5;
    for (let i = 0; i < nP; i++) geo.doors.push({ x: g + i * (dw + gm), y: yb, w: dw, h: dh, lado: (nP === 1 || i < nP / 2) ? 'izq' : 'der', bis });
    cnt.puertas = nP; cnt.bisagras = nP * bis;
    if (dw > 600) avisos.push({ t: `Puertas de ${cm(dw)} cm de ancho pesan y se descuadran: usa más puertas.` });
    if (dh > 2400) avisos.push({ err: true, t: 'La puerta mide más que la hoja: divídela en puerta superior e inferior.' });
  }
  if (nC > 0) {
    let bottom, top;
    if (soloCaj) { bottom = z > 0 ? z + g : g; top = H - g; }
    else if (cfg.posCaj === 'arriba') { bottom = sep + t / 2 + 1.5; top = H - g; }
    else { bottom = z > 0 ? z + g : g; top = sep + t / 2 - 1.5; }
    const fh = (top - bottom - (nC - 1) * gm) / nC;
    add('Frente de cajón', W - 2 * g, fh, nC, 'Frentes', 2, 2);
    for (let i = 0; i < nC; i++) geo.fronts.push({ x: g, y: bottom + i * (fh + gm), w: W - 2 * g, h: fh });
    const hz = (cz1 - cz0) / nC, hb = Math.max(60, Math.floor((hz - 40) / 10) * 10);
    const Ls = CORREDERAS.filter(s => s <= D - tb - 15).pop();
    if (!Ls) avisos.push({ err: true, t: 'El fondo es muy corto para correderas (mínimo ~27 cm).' });
    else { const bw = innerW - 26; add('Lateral de cajón', Ls, hb, 2 * nC, 'Cajones', 1, 0); add('Frente y trasera interior de cajón', bw - 2 * t, hb, 2 * nC, 'Cajones', 1, 0); add('Piso de cajón', bw, Ls, nC, 'Cajones', 0, 0, 'fondo'); cnt.Ls = Ls; geo.cajon = { bw, Ls, hb }; }
    cnt.cajones = nC; geo.zonaCaj = [cz0, cz1];
  }
  return finMueble(cfg, M, piezas, avisos, geo, cnt);
}
function finMueble(cfg, M, piezas, avisos, geo, cnt) {
  const map = new Map();
  for (const p of piezas) { const k = [p.nombre, p.L, p.A, p.mat, p.cL, p.cA].join('|'); if (map.has(k)) map.get(k).cant += p.cant; else map.set(k, { ...p }); }
  const lista = [...map.values()]; lista.forEach((p, i) => p.id = i + 1);
  const { SW, SH } = hojaDims(); const tbC = cfg.fondoEsp || 3;
  const hojas = [];
  for (const gr of [{ key: 'main', nombre: M.nombre, rot: !M.veta }, { key: 'fondo', nombre: `MDF / fibracel ${tbC} mm`, rot: true }]) {
    const items = [];
    lista.filter(p => p.mat === gr.key).forEach(p => { for (let i = 0; i < p.cant; i++) items.push({ id: p.id, w: p.L, h: p.A, nombre: p.nombre }); });
    if (!items.length) continue;
    const res = empacar(items, SW, SH, AJ.kerf, AJ.margen, gr.rot);
    res.over.forEach(it => avisos.push({ err: true, t: `La pieza #${it.id} (${it.w}×${it.h} mm) no cabe en la hoja.` }));
    hojas.push({ ...gr, sheets: res.sheets, SW, SH });
    const ult = res.sheets[res.sheets.length - 1];
    if (gr.key === 'main' && res.sheets.length > 1 && ult.aprov < 0.12) avisos.push({ t: `La última hoja solo se usa ${Math.round(ult.aprov * 100)}% (piezas ${[...new Set(ult.used.map(u => '#' + u.id))].join(', ')}). Sácalas de un sobrante o ajusta medidas y te ahorras una hoja.` });
  }
  let cantoMm = 0;
  if (M.canto) lista.filter(p => p.mat === 'main').forEach(p => cantoMm += p.cant * (p.cL * p.L + p.cA * p.A));
  return { cfg, M, lista, hojas, avisos, geo, cnt, cantoM: Math.ceil(cantoMm / 1000 * 1.1) };
}
function herrajesMueble(R) {
  const { cfg, M, cnt: c, geo } = R; const L = [];
  const pack = n => Math.ceil(n * 1.15 / 25) * 25;
  const nT = c.juntasCasco * 4 + c.cajones * 12 + (cfg.tipo === 'escritorio' ? 12 : 0) + (c.tuboLen ? 4 : 0);
  if (nT) L.push([M.tipo === 'melamina' || M.tipo === 'mdf' ? 'Tornillo para aglomerado 4×40 mm (1½")' : 'Tornillo para madera 1½"', pack(nT), 'pzas', '+15% extra']);
  if (cfg.fondoEsp > 0 && geo.fondo) L.push(['Clavo ¾" o grapa para trasero', pack((2 * (geo.fondo.fw + geo.fondo.fh)) / 100 + c.divisiones * geo.fondo.fh / 150), 'pzas', 'Uno cada 10 cm']);
  if (c.entrepanosMov) L.push(['Pivote para entrepaño', c.entrepanosMov * 4, 'pzas', '4 por entrepaño']);
  if (c.bisagras) L.push(['Bisagra bidimensional cazoleta 35 mm', c.bisagras, 'pzas', `${geo.doors[0].bis} por puerta`]);
  if (c.cajones && c.Ls) L.push([`Corredera telescópica ${c.Ls / 10} cm`, c.cajones, 'pares', '12.7 mm por lado']);
  const nCh = c.bisagras * 4 + (c.Ls ? c.cajones * 12 : 0); if (nCh) L.push(['Tornillo 3.5×16 mm (⅝")', pack(nCh), 'pzas', 'Bisagras y correderas']);
  if (c.puertas + c.cajones) L.push(['Jaladera', c.puertas + c.cajones, 'pzas', '']);
  if (c.tuboLen) { L.push(['Tubo para closet', r1(c.tuboLen / 1000 + 0.05), 'm', '2 mm menos que el hueco']); L.push(['Brida para tubo', 2 * geo.tubos.length, 'pzas', '']); }
  if (c.escuadras) L.push(['Escuadra metálica 2"', c.escuadras, 'pzas', '']);
  L.push([cfg.tipo === 'escritorio' ? 'Regatón' : 'Nivelador o regatón', cfg.W > 1200 ? 6 : 4, 'pzas', '']);
  if (M.canto && R.cantoM) L.push([`Cubrecanto PVC ${M.t <= 16 ? 19 : 22} mm`, R.cantoM, 'm', '+10%']);
  L.push(['Pegamento blanco para madera', 1, 'bote', '']);
  if (M.tipo === 'mdf') L.push(['Sellador para MDF', 1, 'L', ''], ['Pintura / laca', 1, 'L', '']);
  if (M.tipo === 'pino' || M.tipo === 'triplay') L.push(['Lija 80/120/220', 3, 'pliegos c/u', ''], ['Sellador y barniz', 1, 'L c/u', '']);
  return L;
}
function salidaMueble(R) {
  const { cfg, M, cnt: c, geo } = R;
  const main = R.hojas.find(h => h.key === 'main'), fon = R.hojas.find(h => h.key === 'fondo');
  const mats = [];
  if (main) mats.push([`${M.nombre} (hoja ${AJ.hoja.replace('x', '×')} mm)`, main.sheets.length, 'hojas', '']);
  if (fon) mats.push([fon.nombre, fon.sheets.length, 'hojas', 'Trasero y pisos de cajón']);
  mats.push(...herrajesMueble(R));
  const aprov = main && main.sheets.length ? Math.round(main.sheets.reduce((a, s) => a + s.aprov, 0) / main.sheets.length * 100) : 0;
  const cantoTxt = p => { if (!M.canto || p.mat !== 'main') return '—'; const a = []; if (p.cL) a.push(`${p.cL} largo${p.cL > 1 ? 's' : ''}`); if (p.cA) a.push(`${p.cA} ancho${p.cA > 1 ? 's' : ''}`); return a.join(' + ') || 'sin canto'; };
  const tabla = '<h3 style="margin-top:0">Lista de cortes (mm)</h3><table class="t"><tr><th>#</th><th>Pieza</th><th class="n">Cant.</th><th class="n">Largo × Ancho</th><th>Canto</th></tr>' +
    R.lista.map(p => `<tr><td><b>${p.id}</b></td><td>${esc(p.nombre)}${p.mat === 'fondo' ? ' <span class="tag">3–6 mm</span>' : ''}</td><td class="n">${p.cant}</td><td class="n">${p.L} × ${p.A}</td><td class="muted">${cantoTxt(p)}</td></tr>`).join('') + '</table>';
  const hojasHTML = '<h3>Acomodo en hojas</h3>' + R.hojas.map(h => h.sheets.map((s, i) => `<div class="sheet"><b>${esc(h.nombre)} — hoja ${i + 1}/${h.sheets.length}</b> <span class="muted">${Math.round(s.aprov * 100)}% aprovechado${h.rot ? '' : ' · respetando veta'}</span>${svgHoja(h, s)}</div>`).join('')).join('') + `<p class="muted">Disco ${AJ.kerf} mm · refile ${AJ.margen} mm · cortes de lado a lado (seccionadora). ↻ = girada.</p>`;
  const T = TIPOS_MUEBLE[cfg.tipo] || { n: 'Mueble' };
  return {
    titulo: `${MUEB.custom ? 'Dibujado' : T.n} ${cm(cfg.H)}×${cm(cfg.W)}×${cm(cfg.D)} cm`,
    avisos: R.avisos,
    kpis: [[main ? main.sheets.length : 0, `hoja(s) ${M.nombre}`], [fon ? fon.sheets.length : 0, 'hoja(s) de trasero'], [M.canto ? R.cantoM + ' m' : '—', 'cubrecanto'], [R.lista.reduce((a, p) => a + p.cant, 0), 'piezas'], [aprov + '%', 'aprovechamiento']],
    materiales: mats,
    dibujos: [{ titulo: 'Frente', svg: svgFrenteMueble(R, true) }, { titulo: 'Interior (sin puertas)', svg: svgFrenteMueble(R, false) }, { titulo: 'Lateral', svg: svgLateralMueble(R) }, { titulo: 'Perspectiva', svg: svgIsoMueble(R) }],
    cortesHTML: tabla + hojasHTML,
    cortesTexto: R.lista.map(p => `#${p.id} ${p.nombre}: ${p.cant} × ${p.L}×${p.A} mm`).join('\n'),
    herramientas: herramientasMueble(R), pasos: pasosMueble(R), problemas: problemasMueble(R),
  };
}
function herramientasMueble(R) {
  const { M, cnt: c } = R;
  const T = ['Flexómetro', 'Escuadra', 'Lápiz', 'Taladro / atornillador', 'Broca 3 mm', 'Avellanador', '2 prensas', 'Mazo de goma'];
  T.push(M.tipo === 'melamina' ? 'Sierra circular con guía y disco de 60–80 dientes (o cortes en maderería)' : 'Sierra circular o caladora con guía');
  if (M.canto) T.push('Plancha para cubrecanto', 'Cúter o rebajador de canto');
  if (c.puertas) T.push('Broca Forstner 35 mm con tope');
  if (c.cajones) T.push('Tablita guía para correderas');
  if (c.entrepanosMov) T.push('Broca 5 mm + plantilla de pivotes');
  if (M.tipo === 'pino' || M.tipo === 'triplay') T.push('Lijadora orbital');
  T.push('Lentes de seguridad');
  return T;
}
function pasosMueble(R) {
  const { cfg, M, cnt: c, geo } = R; const t = M.t; const P = []; const add = (titulo, texto) => P.push({ titulo, texto });
  add('Compra y manda cortar', `Lleva la lista de cortes y el acomodo a la maderería; la seccionadora corta más escuadrado que una sierra de mano. Pide que te marquen el número de cada pieza.`);
  add('Revisa y marca piezas', 'Mide cada pieza al recibirla. Escribe su número por la cara que no se ve.');
  if (M.canto) add('Enchapa cantos', 'Antes de armar: plancha el cubrecanto a temperatura media, presiona con un trapo, deja enfriar, recorta con cúter y lija suave a 45°.');
  if (M.tipo === 'pino' || M.tipo === 'triplay') add('Lija', 'Grano 80 → 120 → 220 a favor de la veta, antes de armar.');
  if (M.tipo === 'mdf') add('Sella cantos', 'El canto del MDF chupa pintura: sellador, secar, lijar 220.');
  if (cfg.tipo === 'escritorio') {
    add('Arma la estructura', 'Atornilla el faldón entre los costados (3 tornillos por lado) y revisa diagonales.');
    add('Coloca la cubierta', 'Cubierta boca abajo; centra la estructura y fija con escuadras metálicas para no perforar la cara de arriba.');
    add('Termina', 'Regatones y revisa que no cojee.'); return P;
  }
  add('Barrena', `Tornillos entran por el costado al canto de techo, piso${c.divisiones ? ', divisiones' : ''}: a ${cm(t / 2)} cm del borde y a 5 cm de las orillas. Broca 3 mm y avellana.${c.entrepanosMov ? ' Pivotes: agujeros de 5 mm × 10 mm cada 3.2 cm, a 3.5 cm del frente y de atrás.' : ''}`);
  add('Arma el casco', `Costado acostado; pega y atornilla techo y piso${geo.z ? ` (el piso a ${cm(geo.z)} cm de abajo por el zoclo)` : ''}. Luego el otro costado.`);
  if (geo.z) add('Zoclo', 'Atornilla zoclo frontal y trasero bajo el piso. El frontal 1–2 cm hacia adentro.');
  if (c.divisiones) add('Divisiones', 'Marca su posición en techo y piso según el plano y atornilla a plomo.');
  if (geo.sep) add('Separador', 'Atornilla el entrepaño fijo a la altura del plano.');
  if (cfg.fondoEsp > 0) add('Escuadra y pon trasero', 'Boca abajo, mide diagonales: iguales = escuadrado. Clava o grapa el trasero cada 10 cm. Es lo que da firmeza.');
  if (c.entrepanosMov) add('Entrepaños', 'Pivotes a la altura deseada y asienta cada entrepaño.');
  if (geo.tubos.length) add('Tubo', 'Bridas en los costados, 6 cm abajo del maletero; tubo 2 mm menos que el hueco.');
  if (c.cajones && geo.cajon) {
    add('Cajas de cajón', `2 laterales de ${cm(geo.cajon.Ls)} cm con frente/trasera interiores entre ellos; pega y atornilla, escuadra y clava el piso por debajo.`);
    add('Correderas', 'Riel al costado del mueble, parte móvil a la caja. Usa una tablita guía para que todos queden a la misma altura. Holgura 12.7 mm por lado.');
    add('Frentes de cajón', 'Presenta el frente con cinta doble cara, 3 mm entre frentes; abre y atornilla desde adentro.');
  }
  if (c.puertas) add('Puertas', 'Cazoletas con Forstner 35 mm a 12.5 mm de profundidad, a 22 mm del canto y a 10 cm de los extremos. Fija bisagra a la puerta, presenta y fija la base al costado. Ajusta a 2–3 mm de separación pareja.');
  if (c.puertas || c.cajones) add('Jaladeras', 'Usa una plantilla de cartón para que todas queden iguales; barrena con una madera atrás para no astillar.');
  add('Ajuste final', 'Niveladores. Si mide más de 1.20 m de alto, fíjalo a la pared con escuadra para que no se vuelque.');
  return P;
}
function problemasMueble(R) {
  const { M, cnt: c } = R; const P = [];
  if (M.tipo === 'melamina') P.push({ p: 'La melamina se astilla al cortar', s: 'Disco de 60–80 dientes, cara buena hacia abajo con sierra circular (hacia arriba en sierra de mesa), cinta masking sobre la línea, o mejor: corte en seccionadora.' });
  P.push({ p: 'El tornillo se barre en el aglomerado', s: 'Barrena guía de 3 mm, no uses el atornillador en máxima fuerza y no lo apriete dos veces en el mismo agujero. Si se barrió: palillo con pegamento o mueve 1 cm.' });
  P.push({ p: 'El mueble queda chueco / se mueve', s: 'Mide diagonales antes de clavar el trasero; el trasero bien clavado es el que lo escuadra.' });
  if (c.entrepanosMov) P.push({ p: 'Entrepaños pandeados con el tiempo', s: 'Claro máximo ~80 cm en 16 mm y ~70 cm en MDF con carga. Listón de refuerzo al frente o división.' });
  if (M.canto) P.push({ p: 'El cubrecanto se despega', s: 'Limpia polvo del canto, plancha caliente y presiona hasta enfriar. En cocina/baño usa canto con pegamento de contacto.' });
  if (c.puertas) P.push({ p: 'Puertas desalineadas o que rozan', s: 'Las bisagras bidimensionales se ajustan con sus tornillos: el de enfrente mueve de lado, el de atrás de fondo.' });
  if (c.cajones) P.push({ p: 'Cajones que se atoran', s: 'Correderas paralelas y a la misma altura (tablita guía); la caja debe ser exactamente 2.6 cm más angosta que el hueco.' });
  P.push({ p: 'Humedad (cocina, baño, exterior)', s: 'Usa tablero hidrófugo (RH), sella todos los cantos y deja el zoclo despegado del piso mojado.' });
  return P;
}
/* ----- dibujos del mueble ----- */
const COLM = { wood: '#d9bf95', woodS: '#6b4e31', inside: '#f5ede0', door: 'rgba(200,164,118,.55)' };
function svgFrenteMueble(R, conPuertas) {
  const g = R.geo, { W, H } = g, fs = Math.max(W, H) * 0.032, pad = fs * 4, Y = y => H - y, o = [];
  o.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="${COLM.inside}"/>`);
  for (const p of g.panels) {
    if (p.k === 'faldon') { o.push(`<rect x="${p.x}" y="${Y(p.y + p.h)}" width="${p.w}" height="${p.h}" fill="none" stroke="${COLM.woodS}" stroke-width="${fs * .06}" stroke-dasharray="${fs * .4} ${fs * .3}"/>`); continue; }
    o.push(`<rect x="${p.x}" y="${Y(p.y + p.h)}" width="${p.w}" height="${p.h}" fill="${COLM.wood}" stroke="${COLM.woodS}" stroke-width="${fs * .06}"/>`);
  }
  for (const tb of g.tubos) { o.push(`<line x1="${tb.x0}" y1="${Y(tb.y)}" x2="${tb.x1}" y2="${Y(tb.y)}" stroke="#777" stroke-width="${fs * .5}" stroke-linecap="round"/>`); for (let k = 1; k <= 4; k++) { const x = tb.x0 + (tb.x1 - tb.x0) * k / 5; o.push(`<path d="M${x} ${Y(tb.y)} l${-fs} ${fs * 1.6} h${2 * fs} z" fill="none" stroke="#999" stroke-width="${fs * .12}"/>`); } }
  if (conPuertas) {
    for (const f of g.fronts) { o.push(`<rect x="${f.x}" y="${Y(f.y + f.h)}" width="${f.w}" height="${f.h}" fill="${COLM.door}" stroke="${COLM.woodS}" stroke-width="${fs * .08}"/>`); o.push(`<rect x="${f.x + f.w / 2 - fs * 2}" y="${Y(f.y + f.h * .5) - fs * .2}" width="${fs * 4}" height="${fs * .4}" rx="${fs * .2}" fill="#3d2b1f"/>`); }
    for (const d of g.doors) {
      o.push(`<rect x="${d.x}" y="${Y(d.y + d.h)}" width="${d.w}" height="${d.h}" fill="${COLM.door}" stroke="${COLM.woodS}" stroke-width="${fs * .08}"/>`);
      const hx = d.lado === 'izq' ? d.x : d.x + d.w, ox = d.lado === 'izq' ? d.x + d.w : d.x;
      o.push(`<path d="M${hx} ${Y(d.y + d.h)} L${ox} ${Y(d.y + d.h / 2)} L${hx} ${Y(d.y)}" fill="none" stroke="${COLM.woodS}" stroke-width="${fs * .05}" stroke-dasharray="${fs * .5} ${fs * .3}"/>`);
      const jx = d.lado === 'izq' ? d.x + d.w - fs * 1.2 : d.x + fs * .8, jy = d.h > 1200 ? d.y + Math.min(d.h * .5, 1050 - g.z) : d.y + d.h * .5;
      o.push(`<rect x="${jx}" y="${Y(jy) - fs * 1.5}" width="${fs * .4}" height="${fs * 3}" rx="${fs * .2}" fill="#3d2b1f"/>`);
      const bx = d.lado === 'izq' ? d.x + fs * .6 : d.x + d.w - fs * .6;
      for (let k = 0; k < d.bis; k++) { const by = d.y + 100 + (d.h - 200) * (k / (d.bis - 1)); o.push(`<circle cx="${bx}" cy="${Y(by)}" r="${fs * .35}" fill="none" stroke="${COLM.woodS}" stroke-width="${fs * .06}"/>`); }
    }
  } else if (g.zonaCaj) {
    const [a, b] = g.zonaCaj, n = g.fronts.length, hz = (b - a) / n;
    for (let i = 0; i < n; i++) { const yb = a + i * hz + 8, h = hz - 30; o.push(`<rect x="${g.t + 13}" y="${Y(yb + h)}" width="${W - 2 * g.t - 26}" height="${h}" fill="#e8d7bb" stroke="${COLM.woodS}" stroke-width="${fs * .05}" stroke-dasharray="${fs * .3} ${fs * .2}"/>`); }
  }
  o.push(SV.cotaH(0, W, H + fs * 2.2, `${cm(W)} cm`, fs));
  o.push(SV.cotaV(W + fs * 2.2, H, 0, `${cm(H)} cm`, fs));
  if (!conPuertas && g.cols.length > 1) g.cols.forEach(c => o.push(SV.cotaH(c.x0, c.x1, -fs * .9, `${cm(c.x1 - c.x0)}`, fs * .75)));
  if (!conPuertas && g.cols.length) {
    const c = g.cols.find(c => c.shelves && c.shelves.length) || g.cols[0];
    const ys = [g.oz[0], ...(c.shelves || []).flatMap(y => [y, y + g.t]), g.oz[1]];
    for (let i = 0; i + 1 < ys.length; i += 2) { const a = ys[i], b = ys[i + 1]; if (b - a > fs * 2) o.push(SV.cotaV(-fs * 1.4, Y(b), Y(a), `${cm(b - a)}`, fs * .7)); }
  }
  return `<svg viewBox="${-pad} ${-pad} ${W + 2 * pad} ${H + 2 * pad}" xmlns="http://www.w3.org/2000/svg" font-family="system-ui">${o.join('')}</svg>`;
}
function svgLateralMueble(R) {
  const g = R.geo, { D, H, t, z } = g, fs = Math.max(D, H) * 0.045, pad = fs * 3.5, Y = y => H - y, o = [];
  o.push(`<rect x="0" y="0" width="${D}" height="${H}" fill="${COLM.wood}" stroke="${COLM.woodS}" stroke-width="${fs * .08}"/>`);
  if (g.tb) o.push(`<rect x="${D - g.tb}" y="0" width="${g.tb}" height="${H - z}" fill="#9c7b55"/>`);
  g.panels.filter(p => p.w > 2 * t && p.k !== 'zoclo').forEach(p => o.push(`<line x1="0" y1="${Y(p.y + p.h / 2)}" x2="${D}" y2="${Y(p.y + p.h / 2)}" stroke="${COLM.woodS}" stroke-width="${fs * .05}" stroke-dasharray="${fs * .4} ${fs * .25}"/>`));
  if (z) o.push(`<rect x="0" y="${Y(z)}" width="${D}" height="${z}" fill="#b89366"/>`);
  o.push(SV.cotaH(0, D, H + fs * 2, `${cm(D)} cm`, fs));
  return `<svg viewBox="${-pad} ${-pad} ${D + 2 * pad} ${H + 2 * pad}" xmlns="http://www.w3.org/2000/svg" font-family="system-ui">${o.join('')}</svg>`;
}
function svgIsoMueble(R) {
  const g = R.geo, { W, H, D } = g, dx = D * .5 * Math.cos(Math.PI / 6), dy = D * .5 * Math.sin(Math.PI / 6), Y = y => H + dy - y, fs = Math.max(W, H) * .03, st = `stroke="${COLM.woodS}" stroke-width="${fs * .1}"`, o = [];
  o.push(`<polygon points="${W},${Y(0)} ${W},${Y(H)} ${W + dx},${Y(H + dy)} ${W + dx},${Y(dy)}" fill="#b89366" ${st}/>`);
  o.push(`<polygon points="0,${Y(H)} ${W},${Y(H)} ${W + dx},${Y(H + dy)} ${dx},${Y(H + dy)}" fill="#e7d2ad" ${st}/>`);
  const inner = svgFrenteMueble(R, true).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '').replace(/<text[\s\S]*?<\/text>/g, '').replace(/<line[^>]*stroke="#c0392b"[^>]*\/>/g, '');
  o.push(`<g transform="translate(0 ${dy})">${inner}</g>`);
  const pad = fs * 2;
  return `<svg viewBox="${-pad} ${-pad} ${W + dx + 2 * pad} ${H + dy + 2 * pad}" xmlns="http://www.w3.org/2000/svg">${o.join('')}</svg>`;
}

/* ===================== Puerta de tambor (madera) ===================== */
registrar({
  id: 'puerta-madera', oficio: 'carpinteria', icono: '🚪', nombre: 'Puerta de tambor', desc: 'Puerta interior de madera con marco y chambrana',
  campos: [
    { k: 'vanoA', l: 'Ancho del vano', u: 'cm', t: 'num', def: 80, g: 'Vano (hueco en el muro)' }, { k: 'vanoH', l: 'Alto del vano', u: 'cm', t: 'num', def: 213 },
    { k: 'muro', l: 'Grueso del muro', u: 'cm', t: 'num', def: 15 },
    { k: 'forro', l: 'Forro', t: 'sel', def: 'tri3', op: [['tri3', 'Triplay 3 mm (económico)'], ['tri6', 'Triplay 6 mm'], ['mdf6', 'MDF 6 mm (para pintar)']], g: 'Hoja' },
    { k: 'bast', l: 'Bastidor', t: 'sel', def: '1x2', op: [['1x2', 'Pino 1"×2"'], ['1x3', 'Pino 1"×3"']] },
    { k: 'travesanos', l: 'Travesaños internos', t: 'num', def: 4 },
    { k: 'marco', l: 'Incluir marco y chambrana', t: 'chk', def: true },
  ],
  calc(p) {
    const VA = p.vanoA * 10, VH = p.vanoH * 10, jamb = 19, holg = 3, piso = 10;
    const marco = p.marco; const anchoBast = p.bast === '1x3' ? 64 : 41, gBast = 19;
    const hojaW = (marco ? VA - 2 * jamb - 2 * 5 : VA) - 2 * holg, hojaH = (marco ? VH - jamb - 5 : VH) - holg - piso;
    const piezas = [
      { nombre: 'Larguero de bastidor', perfil: p.bast, largo: hojaH, cant: 2, angulo: 90 },
      { nombre: 'Cabezal / travesaño', perfil: p.bast, largo: hojaW - 2 * anchoBast, cant: 2 + p.travesanos, angulo: 90 },
      { nombre: 'Taco para chapa', perfil: p.bast, largo: 300, cant: 1, angulo: 90 },
    ];
    if (marco) {
      piezas.push({ nombre: 'Jamba (marco lateral)', perfil: '1x6', largo: VH - 5, cant: 2, angulo: 90 }, { nombre: 'Cabezal de marco', perfil: '1x6', largo: VA - 10, cant: 1, angulo: 90 });
      piezas.push({ nombre: 'Chambrana lateral', perfil: '1x2', largo: VH + 50, cant: 4, angulo: 45 }, { nombre: 'Chambrana superior', perfil: '1x2', largo: VA + 100, cant: 2, angulo: 45 });
    }
    let pies = 0;
    const forroN = { tri3: 'Triplay 3 mm', tri6: 'Triplay 6 mm', mdf6: 'MDF 6 mm' }[p.forro];
    const hojasForro = (hojaW <= 1220 && hojaH <= 2440) ? 2 : 4;
    const grupos = {}; piezas.forEach(x => (grupos[x.perfil] = grupos[x.perfil] || []).push(x));
    const mats = []; let html = tablaCortesLineal(piezas);
    for (const [k, ps] of Object.entries(grupos)) { const o = optLineal(ps, 2440, AJ.kerf, 10); pies += o.barras.length; const M = MADERAS[k]; const pt = M.g * M.a * (8) / 12 * o.barras.length; mats.push([`${M.nombre} pino, tramo 8' (2.44 m)`, o.barras.length, 'pzas', `${fmt(pt, 1)} pies-tablón`]); html += `<div class="sheet"><b>${esc(M.nombre)}</b>${svgBarras(o)}</div>`; }
    mats.push([`${forroN} (1.22×2.44 m)`, hojasForro, 'hojas', 'Una por cada cara'], ['Bisagra de 3½" (libro)', 3, 'pzas', ''], ['Chapa / cerradura de pomo', 1, 'pza', ''], ['Pegamento blanco', 1, 'L', ''], ['Clavo sin cabeza 1"', '¼', 'kg', 'Forro y chambrana'], ['Pija 2½" + taquete (marco)', 9, 'pzas', '3 por jamba y 3 en cabezal'], ['Espuma de poliuretano o cuñas', 1, 'pza', 'Para fijar el marco']);
    const W = hojaW, H = hojaH, fs = Math.max(W, H) * .03; let b = SV.rect(0, 0, W, H, '#e9d6b6', '#6b4e31', fs * .1);
    b += SV.rect(0, 0, anchoBast, H, '#c9a26e', '#6b4e31', fs * .05) + SV.rect(W - anchoBast, 0, anchoBast, H, '#c9a26e', '#6b4e31', fs * .05);
    const nT = 2 + p.travesanos; for (let i = 0; i < nT; i++) { const y = i * (H - anchoBast) / (nT - 1); b += SV.rect(anchoBast, y, W - 2 * anchoBast, anchoBast, '#c9a26e', '#6b4e31', fs * .05); }
    b += SV.rect(W - anchoBast - 40, H * .52 - 150, 40, 300, '#b88a50', '#6b4e31', fs * .05);
    b += SV.cotaH(0, W, -fs * 1.5, `${cm(W)} cm`, fs) + SV.cotaV(-fs * 1.5, 0, H, `${cm(H)} cm`, fs);
    return {
      titulo: `${cm(hojaW)} × ${cm(hojaH)} cm`, kpis: [[`${cm(hojaW)}×${cm(hojaH)}`, 'hoja de puerta (cm)'], [hojasForro, 'hojas de forro'], [pies, 'tramos de 2.44 m']],
      materiales: mats, dibujos: [{ titulo: 'Bastidor interior (sin forro)', svg: SV.wrap(W, H, b) }], cortesHTML: html,
      herramientas: ['Sierra circular o ingletadora', 'Cepillo eléctrico (para ajustar la hoja)', 'Taladro', 'Formón 1"', 'Escuadra', 'Nivel', 'Prensas', 'Martillo y botador'],
      pasos: [
        { titulo: 'Arma el bastidor', texto: 'Largueros y cabezales con pegamento y clavos/grapas; travesaños repartidos parejo. Pon el taco para la chapa a ~95 cm del piso del lado de la chapa.' },
        { titulo: 'Escuadra y forra la primera cara', texto: 'Mide diagonales. Pega y clava el forro; recorta al ras con router o caladora.' },
        { titulo: 'Forra la segunda cara', texto: 'Deja secar la primera cara sobre superficie plana (si no, la puerta se tuerce). Forra la segunda.' },
        { titulo: 'Coloca el marco', texto: 'Jambas a plomo, cabezal a nivel; acuña y fija con pijas y taquetes. Revisa diagonales del marco.' },
        { titulo: 'Cuelga la puerta', texto: `Holgura ${holg} mm a los lados y arriba, ${piso / 10} cm abajo. Cajea las bisagras con formón (a 18 cm de arriba y de abajo y una al centro).` },
        { titulo: 'Chapa y chambrana', texto: 'Perfora para la chapa con broca sierra 2⅛". Coloca chambrana con cortes a 45°.' },
      ],
      problemas: [{ p: 'La puerta se tuerce (alabeo)', s: 'Usa madera seca, forra las dos caras con el mismo material y guárdala acostada y plana.' }, { p: 'Roza el piso o el marco', s: 'Revisa plomo del marco; ajusta con cepillo y sella el canto recién cepillado.' }, { p: 'Marco fuera de escuadra', s: 'Mide diagonales del marco antes de fijarlo; la diferencia máxima tolerable es 3 mm.' }],
    };
  },
});

/* ===================== Cortes lineales de madera ===================== */
registrar({
  id: 'cortes-madera', oficio: 'carpinteria', icono: '🪵', nombre: 'Cortes de tablas y barrotes', desc: 'Cuántas piezas de madera comprar y cómo cortarlas',
  campos: [
    { k: 'madera', l: 'Madera', t: 'sel', def: '2x4', op: Object.entries(MADERAS).map(([k, v]) => [k, v.nombre]) },
    { k: 'tramo', l: 'Largo comercial', t: 'sel', def: '2440', op: [['2440', "8' (2.44 m)"], ['3050', "10' (3.05 m)"], ['3660', "12' (3.66 m)"], ['4270', "14' (4.27 m)"], ['4880', "16' (4.88 m)"]] },
    { k: 'precioPT', l: 'Precio por pie-tablón (opcional)', t: 'num', def: 0 },
    { k: 'piezas', l: 'Piezas que necesitas', t: 'lista', def: [{ n: 'Pata', l: 75, c: 4 }, { n: 'Travesaño', l: 110, c: 4 }], cols: [{ k: 'n', l: 'Nombre', flex: 2 }, { k: 'l', l: 'Largo cm', t: 'num' }, { k: 'c', l: 'Cant.', t: 'num' }] },
  ],
  calc(p) {
    const M = MADERAS[p.madera], L = +p.tramo;
    const piezas = (p.piezas || []).filter(x => x.l > 0 && x.c > 0).map(x => ({ nombre: x.n || 'Pieza', perfil: p.madera, largo: x.l * 10, cant: x.c, angulo: 90 }));
    if (!piezas.length) throw new Error('agrega al menos una pieza');
    const op = optLineal(piezas, L, AJ.kerf, 10);
    const pt = M.g * M.a * (L / 304.8) / 12;
    const totPT = pt * op.barras.length;
    const avisos = op.over.map(o => ({ err: true, t: `"${o.nombre}" de ${cm(o.largo)} cm es más larga que el tramo: compra tramo más largo o empalma.` }));
    return {
      titulo: `${M.nombre}`, avisos,
      kpis: [[op.barras.length, `piezas de ${fmt(L / 1000, 2)} m`], [fmt(totPT, 1), 'pies-tablón'], [Math.round(op.aprov * 100) + '%', 'aprovechamiento'], ...(p.precioPT ? [[money(totPT * p.precioPT), 'costo aprox.']] : [])],
      materiales: [[`${M.nombre} de ${fmt(L / 1000, 2)} m`, op.barras.length, 'pzas', `${fmt(totPT, 1)} pies-tablón`]],
      cortesHTML: tablaCortesLineal(piezas) + `<div class="sheet">${svgBarras(op)}</div><p class="muted">Pie-tablón = grueso(") × ancho(") × largo(pies) ÷ 12. Disco ${AJ.kerf} mm, despunte 1 cm por pieza (puntas rajadas).</p>`,
      cortesTexto: op.barras.map((b, i) => `Tramo ${i + 1}: ${b.cortes.map(c => cm(c.largo)).join(' + ')} cm`).join('\n'),
      herramientas: ['Flexómetro', 'Escuadra', 'Sierra ingletadora o circular', 'Lápiz de carpintero'],
      pasos: [{ titulo: 'Escoge la madera', texto: 'Revisa que esté recta (mira a lo largo de la pieza), sin rajaduras en las puntas y seca.' }, { titulo: 'Despunta', texto: 'Corta 1 cm de la punta: suele venir rajada o fuera de escuadra.' }, { titulo: 'Corta en orden', texto: 'Sigue el diagrama: primero las piezas más largas. Marca con escuadra y corta por fuera de la raya.' }],
      problemas: [{ p: 'La madera se tuerce después de cortar', s: 'Madera verde o húmeda: déjala aclimatarse unos días en el lugar, apilada con separadores.' }, { p: 'Piezas iguales salen diferentes', s: 'Usa un tope fijo en la ingletadora o corta una pieza y úsala de plantilla.' }],
    };
  },
});
