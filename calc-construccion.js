'use strict';
/* =========================================================================
   CONSTRUCCIÓN: muros, concreto (losa, firme, zapata, columna, trabe),
   escalera de concreto, aplanado, pintura, piso/azulejo, impermeabilizante.
   Dosificaciones aproximadas por m³ con cemento gris en bulto de 50 kg.
   ========================================================================= */
const DOS_CONC = {
  100: { b: 5.5, ar: 0.56, gr: 0.70, ag: 190, uso: 'plantillas, banquetas sin carga' },
  150: { b: 6.5, ar: 0.53, gr: 0.68, ag: 200, uso: 'firmes, castillos y dalas de casa' },
  200: { b: 7.5, ar: 0.50, gr: 0.66, ag: 210, uso: 'losas, trabes, zapatas de casa' },
  250: { b: 8.5, ar: 0.47, gr: 0.65, ag: 215, uso: 'estructura con más carga, cisternas' },
  300: { b: 9.5, ar: 0.44, gr: 0.63, ag: 220, uso: 'estructural especial (mejor premezclado)' },
};
const DOS_MORT = { '1:3': { kg: 454, ar: 1.10 }, '1:4': { kg: 364, ar: 1.16 }, '1:5': { kg: 302, ar: 1.20 }, '1:6': { kg: 260, ar: 1.22 } };
const VARILLA = { '1/4': { kgm: 0.248, d: 6.35, n: 'Alambrón ¼"' }, '5/16': { kgm: 0.384, d: 7.9, n: 'Varilla 5/16"' }, '3/8': { kgm: 0.557, d: 9.5, n: 'Varilla ⅜" (#3)' }, '1/2': { kgm: 0.996, d: 12.7, n: 'Varilla ½" (#4)' }, '5/8': { kgm: 1.56, d: 15.9, n: 'Varilla ⅝" (#5)' }, '3/4': { kgm: 2.25, d: 19.1, n: 'Varilla ¾" (#6)' } };
const opVar = Object.entries(VARILLA).map(([k, v]) => [k, v.n]);
const opFc = Object.entries(DOS_CONC).map(([k, v]) => [k, `f'c ${k} kg/cm² — ${v.uso}`]);
const BOTE = 0.019; // bote de 19 L

function matsConcreto(vol, fc, desp = 0.05) {
  const D = DOS_CONC[fc], v = vol * (1 + desp);
  const L = [
    ['Cemento gris (bulto 50 kg)', Math.ceil(v * D.b), 'bultos', `f'c ${fc} · ${fmt(v, 2)} m³ con ${desp * 100}% de desperdicio`],
    ['Arena', fmt(v * D.ar, 2), 'm³', `${fmt(v * D.ar / BOTE, 0)} botes`],
    ['Grava ¾"', fmt(v * D.gr, 2), 'm³', `${fmt(v * D.gr / BOTE, 0)} botes`],
    ['Agua', fmt(v * D.ag, 0), 'L', ''],
  ];
  const porBulto = `Por cada bulto: ${fmt(D.ar / D.b / BOTE, 1)} botes de arena, ${fmt(D.gr / D.b / BOTE, 1)} de grava y ${fmt(D.ag / D.b / 19, 1)} de agua (bote de 19 L).`;
  return { L, porBulto, v };
}
function matsMortero(vol, prop, desp = 0.15) {
  const D = DOS_MORT[prop], v = vol * (1 + desp);
  return { L: [['Cemento gris (bulto 50 kg) para mortero', Math.ceil(v * D.kg / 50), 'bultos', `Mortero ${prop} · ${fmt(v, 3)} m³`], ['Arena para mortero', fmt(v * D.ar, 2), 'm³', `${fmt(v * D.ar / BOTE, 0)} botes`], ['Agua', fmt(v * 250, 0), 'L', '']], porBulto: `Por bulto: ${fmt(D.ar / (D.kg / 50) / BOTE, 1)} botes de arena.`, v };
}
function matsAcero(metros) {   // {diam: metros}
  const L = []; let kg = 0;
  for (const [d, m] of Object.entries(metros)) {
    if (!m) continue; const V = VARILLA[d]; const mt = m * 1.07; kg += mt * V.kgm;
    L.push([`${V.n} (pieza de 12 m)`, Math.ceil(mt / 12), 'pzas', `${fmt(mt, 1)} m · ${fmt(mt * V.kgm, 1)} kg (incluye traslapes)`]);
  }
  if (kg) L.push(['Alambre recocido', Math.max(1, Math.ceil(kg * 0.025)), 'kg', 'Para amarres']);
  return { L, kg };
}
const estribo = (b, h, rec = 25) => 2 * ((b - 2 * rec) + (h - 2 * rec)) + 100; // mm, con ganchos
const HERR_ALB = ['Pala y carretilla', 'Botes de 19 L para medir', 'Cuchara de albañil', 'Plana / llana', 'Nivel de mano y de manguera', 'Hilo y plomada', 'Flexómetro', 'Regla de aluminio'];
const PROB_CONC = [
  { p: 'Concreto con grietas', s: 'Exceso de agua o falta de curado. No le agregues agua de más para que "corra" y mantenlo húmedo 7 días (riego o plástico).' },
  { p: 'Hoyos y piedras a la vista (oquedades)', s: 'Falta vibrado: usa vibrador o golpea la cimbra con mazo y pica con varilla.' },
  { p: 'La varilla se oxida y revienta el concreto', s: 'Recubrimiento mínimo 2–3 cm (5 cm en contacto con tierra): usa calzas o silletas.' },
];

/* ===================== Muro ===================== */
const PIEZAS_MURO = {
  block12: { n: 'Block hueco 12×20×40', l: 400, h: 200, e: 120, hueco: true, desp: 0.03 },
  block15: { n: 'Block hueco 15×20×40', l: 400, h: 200, e: 150, hueco: true, desp: 0.03 },
  block20: { n: 'Block hueco 20×20×40', l: 400, h: 200, e: 200, hueco: true, desp: 0.03 },
  tabique: { n: 'Tabique rojo 7×14×28', l: 280, h: 70, e: 140, hueco: false, desp: 0.07 },
  tabique6: { n: 'Tabique rojo 6×12×24', l: 240, h: 60, e: 120, hueco: false, desp: 0.07 },
  tabicon: { n: 'Tabicón 10×14×28', l: 280, h: 100, e: 140, hueco: false, desp: 0.05 },
};
registrar({
  id: 'muro', oficio: 'construccion', icono: '🧱', nombre: 'Muro de block o tabique', desc: 'Piezas, mortero, castillos y dala',
  campos: [
    { k: 'largo', l: 'Largo', u: 'm', t: 'num', def: 6, g: 'Medidas' }, { k: 'alto', l: 'Alto', u: 'm', t: 'num', def: 2.5 },
    { k: 'vanos', l: 'Área de puertas y ventanas a descontar', u: 'm²', t: 'num', def: 0 },
    { k: 'pieza', l: 'Pieza', t: 'sel', def: 'block15', op: Object.entries(PIEZAS_MURO).map(([k, v]) => [k, v.n]), g: 'Material' },
    { k: 'junta', l: 'Junta de mortero', u: 'cm', t: 'num', def: 1.5 },
    { k: 'mortero', l: 'Mortero', t: 'sel', def: '1:4', op: [['1:3', '1:3 (muy fuerte)'], ['1:4', '1:4 (recomendado)'], ['1:5', '1:5'], ['1:6', '1:6 (relleno)']] },
    { k: 'castillos', l: 'Castillos', t: 'sel', def: 'armado', op: [['armado', 'Armados 15×15 (4 var ⅜", estribos ¼" @20)'], ['no', 'No (ya existen)']], g: 'Estructura' },
    { k: 'dala', l: 'Dala de cerramiento (arriba)', t: 'chk', def: true },
  ],
  calc(p) {
    const P = PIEZAS_MURO[p.pieza], j = p.junta * 10, Lm = p.largo, Hm = p.alto;
    const nCast0 = p.castillos === 'armado' ? Math.ceil(Lm / 3) + 1 : 0;
    const area = Math.max(0, Lm * Hm - p.vanos - nCast0 * 0.15 * (Hm - (p.dala ? 0.2 : 0)) - (p.dala ? Lm * 0.2 : 0));
    const porM2 = 1e6 / ((P.l + j) * (P.h + j));
    const piezas = Math.ceil(area * porM2 * (1 + P.desp));
    const frac = 1 - (P.l * P.h) / ((P.l + j) * (P.h + j));
    const volM = area * frac * P.e / 1000 * (P.hueco ? 0.75 : 1);
    const mort = matsMortero(volM, p.mortero);
    const mats = [[P.n, piezas, 'pzas', `${fmt(porM2, 1)} por m² · ${fmt(area, 2)} m² netos`], ...mort.L];
    let volC = 0; const met = {}; const avisos = [];
    const nCast = p.castillos === 'armado' ? Math.ceil(Lm / 3) + 1 : 0;
    if (nCast) { volC += nCast * 0.15 * 0.15 * Hm; met['3/8'] = (met['3/8'] || 0) + nCast * 4 * (Hm + 0.6); met['1/4'] = (met['1/4'] || 0) + nCast * (Math.ceil(Hm / 0.2) + 1) * estribo(150, 150) / 1000; }
    if (p.dala) { const e = P.e / 1000; volC += Lm * e * 0.2; met['3/8'] = (met['3/8'] || 0) + 4 * Lm; met['1/4'] = (met['1/4'] || 0) + (Math.ceil(Lm / 0.2) + 1) * estribo(P.e, 200) / 1000; }
    let porBultoC = '';
    if (volC) { const c = matsConcreto(volC, 150); mats.push(...c.L.map(x => [x[0] + ' (castillos/dala)', x[1], x[2], x[3]])); porBultoC = c.porBulto; mats.push(...matsAcero(met).L); mats.push(['Cimbra (triplay o duela)', fmt(nCast * 2 * 0.15 * Hm + (p.dala ? Lm * 0.2 * 2 : 0), 1), 'm²', 'Se reutiliza']); }
    if (Lm > 4 && !nCast) avisos.push({ t: 'Muros de más de 3–4 m sin castillo se agrietan y son peligrosos en sismo. Castillo en cada esquina, en cada extremo y a máximo 3 m.' });
    if (Hm > 3) avisos.push({ t: 'Más de 3 m de alto: agrega una dala intermedia.' });
    const Wd = Lm * 1000, Hd = Hm * 1000, fs = Math.max(Wd, Hd) * .025; let d = SV.rect(0, 0, Wd, Hd, '#d8cfc4', '#5a4a3a', fs * .08);
    const pl = P.l + j, ph = P.h + j, filas = Math.ceil(Hd / ph);
    for (let f = 0; f < Math.min(filas, 40); f++) { const y = Hd - (f + 1) * ph; const off = f % 2 ? pl / 2 : 0; for (let x = -off; x < Wd; x += pl) { const x0 = Math.max(0, x), x1 = Math.min(Wd, x + P.l); if (x1 > x0 && y + j > 0) d += SV.rect(x0, Math.max(0, y + j), x1 - x0, P.h - Math.max(0, -(y + j)), p.pieza.startsWith('block') ? '#bdb6ad' : '#c46a43', 'none'); } }
    for (let i = 0; i < nCast; i++) { const x = Math.min(Wd - 150, i * (Wd - 150) / (nCast - 1)); d += SV.rect(x, 0, 150, Hd, '#9a9a9a', '#555', fs * .05); }
    if (p.dala) d += SV.rect(0, 0, Wd, 200, '#9a9a9a', '#555', fs * .05);
    d += SV.cotaH(0, Wd, -fs * 1.6, `${fmt(Lm, 2)} m`, fs) + SV.cotaV(-fs * 1.6, 0, Hd, `${fmt(Hm, 2)} m`, fs);
    return {
      titulo: `${Lm}×${Hm} m`, avisos,
      kpis: [[piezas, 'piezas'], [fmt(area, 1) + ' m²', 'de muro'], [mats[1][1], 'bultos para pegar'], [nCast, 'castillos']],
      materiales: mats, dibujos: [{ titulo: 'Alzado del muro', svg: SV.wrap(Wd, Hd, d) }],
      herramientas: [...HERR_ALB, 'Escantillón (regla marcada por hiladas)', 'Cortadora / segueta para block'],
      pasos: [
        { titulo: 'Trazo', texto: 'Marca el eje del muro sobre la cadena de desplante con hilo y reventón. Coloca los armados de castillo antes de empezar.' },
        { titulo: 'Moja las piezas', texto: p.pieza.startsWith('block') ? 'El block se humedece ligeramente (no saturado).' : 'Sumerge el tabique en agua unos minutos: si está seco "chupa" el agua del mortero y no pega.' },
        { titulo: 'Esquinas primero', texto: 'Levanta 4–5 hiladas en las esquinas, a plomo y nivel; tiende hilo entre ellas y rellena hilada por hilada.' },
        { titulo: 'Cuatrapea', texto: 'Cada hilada se desfasa media pieza de la anterior. Junta pareja de ' + p.junta + ' cm (usa escantillón).' },
        { titulo: 'Castillos y dala', texto: `Cimbra los castillos y cuela con concreto f'c 150. ${porBultoC} Arma la dala, cimbra y cuela.` },
        { titulo: 'Cura', texto: 'Moja el muro y los colados 3 veces al día durante 3–7 días.' },
      ],
      problemas: [{ p: 'Grietas en diagonal en esquinas de ventanas', s: 'Faltan castillos a los lados del vano y cerramiento arriba. En vanos mayores de 1 m pon castillos a ambos lados.' }, { p: 'Muro desplomado', s: 'Revisa plomo cada 3 hiladas y nunca levantes más de 1.5 m en un día (el mortero fresco cede).' }, { p: 'Las piezas no pegan', s: 'Piezas secas o mortero viejo (más de 2 h). Moja piezas y prepara mezcla en cantidades chicas.' }],
    };
  },
});

/* ===================== Concreto ===================== */
registrar({
  id: 'concreto', oficio: 'construccion', icono: '🪨', nombre: 'Concreto y armado', desc: 'Losa, firme, zapata, columna o trabe',
  campos: [
    { k: 'elem', l: 'Elemento', t: 'sel', def: 'losa', op: [['losa', 'Losa maciza'], ['firme', 'Firme / piso de concreto'], ['zapata', 'Zapata aislada'], ['columna', 'Columna / castillo'], ['trabe', 'Trabe / dala']], full: true,
      alCambiar: v => ({ losa: { largo: 4, ancho: 4, esp: 10, fc: '200' }, firme: { largo: 5, ancho: 4, esp: 8, fc: '150' }, zapata: { largo: 1, ancho: 1, esp: 25, fc: '200' }, columna: { largo: 0.2, ancho: 0.2, esp: 0, fc: '200' }, trabe: { largo: 4, ancho: 0.15, esp: 30, fc: '200' } }[v]) },
    { k: 'largo', l: 'Largo', u: 'm', t: 'num', def: 4, g: 'Medidas' }, { k: 'ancho', l: 'Ancho', u: 'm', t: 'num', def: 4 },
    { k: 'esp', l: 'Espesor / peralte', u: 'cm', t: 'num', def: 10, si: p => p.elem !== 'columna' },
    { k: 'alto', l: 'Alto de la columna', u: 'm', t: 'num', def: 2.6, si: p => p.elem === 'columna' },
    { k: 'cant', l: 'Cantidad de elementos iguales', t: 'num', def: 1 },
    { k: 'fc', l: 'Resistencia', t: 'sel', def: '200', op: opFc, g: 'Concreto', full: true },
    { k: 'varD', l: 'Varilla principal', t: 'sel', def: '3/8', op: opVar, g: 'Armado' },
    { k: 'varSep', l: 'Separación', u: 'cm', t: 'num', def: 20, si: p => ['losa', 'zapata'].includes(p.elem) },
    { k: 'varN', l: 'Número de varillas', t: 'num', def: 4, si: p => ['columna', 'trabe'].includes(p.elem) },
    { k: 'estD', l: 'Estribo', t: 'sel', def: '1/4', op: opVar, si: p => ['columna', 'trabe'].includes(p.elem) },
    { k: 'estSep', l: 'Separación de estribos', u: 'cm', t: 'num', def: 15, si: p => ['columna', 'trabe'].includes(p.elem) },
    { k: 'malla', l: 'Malla electrosoldada 6-6/10-10', t: 'chk', def: true, si: p => p.elem === 'firme' },
  ],
  calc(p) {
    const n = Math.max(1, p.cant | 0), L = p.largo, A = p.ancho, e = p.esp / 100; let vol = 0, cimbra = 0; const met = {}; const avisos = []; const extra = []; let dib = '';
    const add = (d, m) => met[d] = (met[d] || 0) + m;
    if (p.elem === 'losa') {
      vol = L * A * e; cimbra = L * A + 2 * (L + A) * e;
      const nx = Math.ceil(A / (p.varSep / 100)) + 1, ny = Math.ceil(L / (p.varSep / 100)) + 1;
      add(p.varD, nx * (L + 0.3) + ny * (A + 0.3));
      const hMin = 2 * (L + A) / 180 * 100;
      if (p.esp < hMin) avisos.push({ err: true, t: `Para una losa de ${L}×${A} m apoyada en sus 4 lados el espesor mínimo práctico es perímetro/180 ≈ ${fmt(hMin, 1)} cm (tienes ${p.esp}). Aumenta el espesor o divide el claro con una trabe.` });
      if (Math.min(L, A) > 4.5) avisos.push({ t: 'Claros mayores de 4.5 m: pide revisión a un ingeniero estructurista.' });
      extra.push(['Puntal (polín 4×4) o puntal metálico', Math.ceil(L * A), 'pzas', '~1 por m²'], ['Silletas / calzas', Math.ceil(L * A * 4), 'pzas', '4 por m²']);
      dib = planoParrilla(L, A, p.varSep / 100);
    } else if (p.elem === 'firme') {
      vol = L * A * e; cimbra = 2 * (L + A) * e;
      if (p.malla) { const m2 = L * A * 1.1; extra.push(['Malla electrosoldada 6-6/10-10 (rollo 2.5×40 m = 100 m²)', Math.ceil(m2 / 100 * 10) / 10, 'rollos', `${fmt(m2, 1)} m² con traslape`]); }
      extra.push(['Plástico (polietileno) bajo el firme', fmt(L * A * 1.1, 1), 'm²', 'Evita que suba la humedad'], ['Tepetate / grava para base compactada 10 cm', fmt(L * A * 0.1 * 1.3, 2), 'm³', 'Abundado 30%']);
      if (L * A > 30) avisos.push({ t: 'Haz juntas de control (corte con disco de 1/3 del espesor) cada 3–4 m para que las grietas salgan derechas en la junta.' });
      dib = SV.wrap(L * 1000, A * 1000, SV.rect(0, 0, L * 1000, A * 1000, '#cfcfcf', '#555', 20));
    } else if (p.elem === 'zapata') {
      vol = L * A * e; cimbra = 2 * (L + A) * e;
      const nx = Math.ceil(A / (p.varSep / 100)) + 1, ny = Math.ceil(L / (p.varSep / 100)) + 1; add(p.varD, nx * (L + 0.2) + ny * (A + 0.2));
      extra.push(['Plantilla de concreto pobre 5 cm (f\'c 100)', fmt(L * A * 0.05 * n, 3), 'm³', 'Bajo la zapata']);
      extra.push(['Excavación', fmt((L + 0.4) * (A + 0.4) * 1.0 * n, 2), 'm³', 'Suponiendo 1 m de profundidad']);
      dib = planoParrilla(L, A, p.varSep / 100);
    } else if (p.elem === 'columna') {
      const b = L * 1000, h = A * 1000; vol = L * A * p.alto; cimbra = 2 * (L + A) * p.alto;
      add(p.varD, p.varN * (p.alto + 0.6)); add(p.estD, (Math.ceil(p.alto / (p.estSep / 100)) + 1) * estribo(b, h) / 1000);
      dib = seccion(b, h, p.varN);
    } else {
      const b = A * 1000, h = p.esp * 10; vol = L * A * e; cimbra = (A + 2 * e) * L;
      add(p.varD, p.varN * (L + 0.6)); add(p.estD, (Math.ceil(L / (p.estSep / 100)) + 1) * estribo(b, h) / 1000);
      if (p.esp < L * 100 / 12) avisos.push({ t: `Peralte bajo para un claro de ${L} m: como regla práctica usa claro/10 a claro/12 ≈ ${fmt(L * 100 / 11, 0)} cm.` });
      dib = seccion(b, h, p.varN);
    }
    vol *= n; cimbra *= n; Object.keys(met).forEach(k => met[k] *= n);
    const c = matsConcreto(vol, p.fc); const ac = matsAcero(met);
    const mats = [...c.L, ...ac.L, ...extra, ['Cimbra (triplay 16 mm o duela)', fmt(cimbra, 1), 'm²', 'Contacto']];
    if (vol > 3) avisos.push({ t: `Son ${fmt(c.v, 1)} m³: considera concreto premezclado (más parejo y rápido). Pide ${Math.ceil(c.v * 2) / 2} m³ en olla y bomba si no hay acceso.` });
    return {
      titulo: `${{ losa: 'Losa', firme: 'Firme', zapata: 'Zapata', columna: 'Columna', trabe: 'Trabe' }[p.elem]} ${n > 1 ? '×' + n : ''}`, avisos,
      kpis: [[fmt(c.v, 2) + ' m³', 'de concreto'], [c.L[0][1], 'bultos de cemento'], [fmt(ac.kg, 0) + ' kg', 'de acero'], [fmt(cimbra, 1) + ' m²', 'de cimbra']],
      materiales: mats, dibujos: dib ? [{ titulo: p.elem === 'columna' || p.elem === 'trabe' ? 'Sección del armado' : 'Armado en planta', svg: dib }] : [],
      herramientas: [...HERR_ALB, 'Revolvedora (para más de 1 m³)', 'Vibrador para concreto', 'Grifa para doblar varilla', 'Cizalla o esmeriladora', 'Pinzas para amarrar'],
      pasos: [
        { titulo: 'Cimbra', texto: 'Cimbra firme, a nivel y bien apuntalada; engrasa o moja la cimbra para descimbrar fácil.' },
        { titulo: 'Arma el acero', texto: 'Amarra cada cruce (o uno sí y uno no en losas). Traslape mínimo 40 diámetros. Calza el armado para dejar 2–3 cm de recubrimiento.' },
        { titulo: 'Prepara la mezcla', texto: c.porBulto + ' Revuelve primero en seco y agrega el agua poco a poco.' },
        { titulo: 'Cuela de corrido', texto: 'No dejes que una parte endurezca antes de colar la siguiente (junta fría). Vibra o pica con varilla.' },
        { titulo: 'Cura', texto: 'Mantén húmedo 7 días. Descimbra costados a los 3 días; fondo de losa a los 14–21 días.' },
      ],
      problemas: PROB_CONC,
    };
  },
});
function planoParrilla(L, A, s) {
  const W = L * 1000, H = A * 1000, fs = Math.max(W, H) * .03; let d = SV.rect(0, 0, W, H, '#e3e3e3', '#555', fs * .08);
  for (let y = 0; y <= H + 1; y += s * 1000) d += SV.line(0, y, W, y, '#a0522d', fs * .12);
  for (let x = 0; x <= W + 1; x += s * 1000) d += SV.line(x, 0, x, H, '#a0522d', fs * .12);
  d += SV.cotaH(0, W, -fs * 1.6, `${L} m`, fs) + SV.cotaV(-fs * 1.6, 0, H, `${A} m`, fs);
  return SV.wrap(W, H, d);
}
function seccion(b, h, n) {
  const fs = Math.max(b, h) * .07, r = 30; let d = SV.rect(0, 0, b, h, '#d6d6d6', '#555', fs * .1) + `<rect x="${r}" y="${r}" width="${b - 2 * r}" height="${h - 2 * r}" fill="none" stroke="#a0522d" stroke-width="${fs * .12}" rx="${fs * .3}"/>`;
  const pts = [[r + 8, r + 8], [b - r - 8, r + 8], [b - r - 8, h - r - 8], [r + 8, h - r - 8]];
  for (let i = 4; i < n; i++) pts.push(i % 2 ? [b / 2, h - r - 8] : [b / 2, r + 8]);
  pts.slice(0, n).forEach(([x, y]) => d += `<circle cx="${x}" cy="${y}" r="${fs * .35}" fill="#a0522d"/>`);
  d += SV.cotaH(0, b, -fs * 1.4, `${cm(b)} cm`, fs) + SV.cotaV(-fs * 1.4, 0, h, `${cm(h)} cm`, fs);
  return SV.wrap(b, h, d, .3);
}

/* ===================== Escalera de concreto ===================== */
registrar({
  id: 'escalera-concreto', oficio: 'construccion', icono: '🪜', nombre: 'Escalera de concreto', desc: 'Peraltes, huellas, concreto y armado',
  campos: [
    { k: 'altura', l: 'Altura de piso a piso terminado', u: 'cm', t: 'num', def: 270 }, { k: 'ancho', l: 'Ancho', u: 'cm', t: 'num', def: 100 },
    { k: 'espacio', l: 'Espacio horizontal disponible (0 = libre)', u: 'cm', t: 'num', def: 0 },
    { k: 'garganta', l: 'Espesor de la losa (garganta)', u: 'cm', t: 'num', def: 12 },
    { k: 'fc', l: 'Concreto', t: 'sel', def: '200', op: opFc, full: true },
  ],
  calc(p) {
    const H = p.altura * 10, W = p.ancho / 100, bl = blondel(H, p.espacio * 10);
    const Li = Math.hypot(bl.run, H) / 1000, e = p.garganta / 100;
    const vol = Li * W * e + (bl.n - 1) * (bl.pe / 1000) * (bl.h / 1000) / 2 * W;
    const nl = Math.ceil(W / 0.15) + 1, nt = Math.ceil(Li / 0.2) + 1;
    const c = matsConcreto(vol, p.fc), ac = matsAcero({ '3/8': nl * (Li + 0.8) + nt * (W + 0.2) });
    const mats = [...c.L, ...ac.L, ['Cimbra (fondo y costados)', fmt(Li * W + 2 * (Li * e + (bl.n - 1) * bl.pe * bl.h / 2e6), 1), 'm²', ''], ['Puntales', Math.ceil(Li * 1.5), 'pzas', '']];
    const fs = Math.max(bl.run, H) * .035; let d = `<polygon points="0,${H} ${bl.run},0 ${bl.run},${e * 1000 / Math.cos(Math.atan(H / bl.run))} ${-e * 1000 * Math.sin(Math.atan(H / bl.run))},${H}" fill="#d6d6d6"/>`;
    for (let i = 0; i < bl.n; i++) { const x = i * bl.h, y = H - (i + 1) * bl.pe; d += `<polyline points="${x},${y + bl.pe} ${x},${y} ${x + bl.h},${y}" fill="none" stroke="#444" stroke-width="${fs * .2}"/>`; }
    d += SV.cotaV(-fs * 2, 0, H, `${cm(H)} cm`, fs) + SV.cotaH(0, bl.run, H + fs * 2, `${cm(bl.run)} cm`, fs);
    return {
      titulo: `${bl.n} escalones`, avisos: [...bl.avisos, { t: 'Mide de piso terminado a piso terminado: si después pones loseta solo arriba o solo abajo, el primer o último escalón queda diferente.' }],
      kpis: [[bl.n, 'peraltes'], [`${cm(bl.pe)} cm`, 'peralte'], [`${cm(bl.h)} cm`, 'huella'], [`${fmt(bl.ang, 1)}°`, 'inclinación'], [fmt(c.v, 2) + ' m³', 'concreto']],
      materiales: mats, dibujos: [{ titulo: 'Perfil', svg: SV.wrap(bl.run, H, d) }],
      herramientas: [...HERR_ALB, 'Vibrador', 'Grifa'],
      pasos: [{ titulo: 'Traza en el muro', texto: `Dibuja los escalones en el muro lateral con lápiz: ${cm(bl.pe)} cm de alto × ${cm(bl.h)} cm de huella. Revisa que el último llegue exacto a la losa.` }, { titulo: 'Cimbra el fondo', texto: 'Fondo inclinado bien apuntalado; luego costados y frentes de escalón (tablas) a escuadra.' }, { titulo: 'Arma', texto: 'Varilla longitudinal anclada en la losa de arriba y en la cimentación abajo; transversal amarrada encima.' }, { titulo: 'Cuela de abajo hacia arriba', texto: c.porBulto + ' Cuela de corrido, vibra y cura 7 días.' }],
      problemas: [...PROB_CONC, { p: 'Escalones de distinta altura', s: 'Peralte desigual hace tropezar: tolerancia máxima 5 mm entre escalones.' }],
    };
  },
});

/* ===================== Aplanado ===================== */
registrar({
  id: 'aplanado', oficio: 'construccion', icono: '🧽', nombre: 'Aplanado / enjarre', desc: 'Mortero o yeso por m²',
  campos: [
    { k: 'area', l: 'Área', u: 'm²', t: 'num', def: 30 },
    { k: 'tipo', l: 'Tipo', t: 'sel', def: '1:4', op: [['1:4', 'Mortero cemento-arena 1:4 (exterior)'], ['1:5', 'Mortero 1:5 (interior)'], ['yeso', 'Yeso (interior)']] },
    { k: 'esp', l: 'Espesor promedio', u: 'cm', t: 'num', def: 1.5 },
  ],
  calc(p) {
    const mats = []; let porBulto = '';
    if (p.tipo === 'yeso') { const kg = p.area * p.esp * 11 * 1.1; mats.push(['Yeso (bulto 40 kg)', Math.ceil(kg / 40), 'bultos', `${fmt(kg, 0)} kg`]); }
    else { const m = matsMortero(p.area * p.esp / 100, p.tipo, 0.15); mats.push(...m.L); porBulto = m.porBulto; mats.push(['Cemento para zarpeo (1:3)', Math.ceil(p.area * 0.004 * 454 / 50), 'bultos', 'Capa de salpicado para que agarre']); }
    return {
      titulo: `${p.area} m²`, kpis: [[mats[0][1], 'bultos'], [fmt(p.area * p.esp / 100 * 1.15, 2) + ' m³', 'de mezcla']], materiales: mats,
      herramientas: ['Llana de madera', 'Plana metálica', 'Regla de aluminio 2 m', 'Cuchara', 'Nivel e hilo', 'Esponja'],
      pasos: [{ titulo: 'Maestras', texto: 'Coloca tiras (maestras) de mezcla a plomo cada 1.5 m: son la guía del espesor.' }, { titulo: 'Moja y zarpea', texto: 'Moja el muro y avienta una capa delgada de mezcla aguada 1:3 (zarpeo). Deja orear.' }, { titulo: 'Aplana', texto: (porBulto ? porBulto + ' ' : '') + 'Carga la mezcla, recorre la regla apoyada en las maestras y rellena huecos.' }, { titulo: 'Afina y cura', texto: 'Afina con llana de madera (rústico) o esponja (fino). Moja 3 días.' }],
      problemas: [{ p: 'Se desprende o "suena hueco"', s: 'Muro seco o liso: mójalo y zarpea antes.' }, { p: 'Fisuras finas como telaraña', s: 'Mezcla con mucho cemento o se secó muy rápido (sol/viento): cura con agua.' }],
    };
  },
});

/* ===================== Pintura ===================== */
registrar({
  id: 'pintura', oficio: 'construccion', icono: '🎨', nombre: 'Pintura', desc: 'Litros y cubetas para muros y techos',
  campos: [
    { k: 'area', l: 'Área a pintar', u: 'm²', t: 'num', def: 60, ayuda: 'Largo × alto de cada muro (+ techo si aplica)' },
    { k: 'vanos', l: 'Descontar puertas y ventanas', u: 'm²', t: 'num', def: 4 },
    { k: 'tipo', l: 'Pintura', t: 'sel', def: '8', op: [['8', 'Vinílica (rinde ~8 m²/L por mano)'], ['10', 'Esmalte (~10 m²/L)'], ['6', 'Elastomérica exterior (~6 m²/L)']] },
    { k: 'manos', l: 'Manos', t: 'num', def: 2 },
    { k: 'sup', l: 'Superficie', t: 'sel', def: '1', op: [['1', 'Lisa / ya pintada'], ['1.25', 'Rugosa o aplanado nuevo'], ['1.5', 'Muy porosa (block aparente)']] },
    { k: 'sellador', l: 'Aplicar sellador primero', t: 'chk', def: true },
  ],
  calc(p) {
    const a = Math.max(0, p.area - p.vanos), lit = a * p.manos / (+p.tipo) * (+p.sup) * 1.05, sel = p.sellador ? a / 8 * (+p.sup) : 0;
    return {
      titulo: `${fmt(a, 1)} m²`, kpis: [[fmt(lit, 1) + ' L', 'de pintura'], [fmt(sel, 1) + ' L', 'de sellador']],
      materiales: [['Pintura', litrosComerciales(lit), '', `${p.manos} manos`], ...(p.sellador ? [['Sellador vinílico', litrosComerciales(sel), '', '1 mano']] : []), ['Rodillo 9" + charola', 1, 'juego', ''], ['Brocha 3"', 1, 'pza', 'Para orillas'], ['Cinta masking 1"', Math.max(1, Math.ceil(a / 40)), 'rollos', ''], ['Plástico para cubrir piso', Math.ceil(a / 3), 'm²', ''], ['Resanador / pasta', a > 20 ? 1 : 0, 'kg', 'Para grietas y hoyos']],
      herramientas: ['Rodillo y extensión', 'Brocha', 'Espátula', 'Lija 120', 'Escalera'],
      pasos: [{ titulo: 'Prepara', texto: 'Limpia polvo y grasa, resana grietas, lija lo áspero. Lava manchas de humedad con cloro y deja secar.' }, { titulo: 'Sella', texto: 'Sellador diluido según la etiqueta; deja secar.' }, { titulo: 'Recorta', texto: 'Con brocha las orillas, esquinas y junto a la cinta.' }, { titulo: 'Rodillo', texto: 'Aplica en "W" y empareja sin dejar secar la orilla. Segunda mano cuando la primera esté seca al tacto (2–4 h).' }],
      problemas: [{ p: 'Se ven las marcas del rodillo', s: 'Trabaja tramos de 1 m y siempre sobre pintura fresca; no repases zonas ya secas.' }, { p: 'La pintura se cae o hace ampollas', s: 'Humedad en el muro: arregla la causa (impermeabilizar, bajar humedad) antes de pintar.' }],
    };
  },
});

/* ===================== Piso / azulejo ===================== */
registrar({
  id: 'piso', oficio: 'construccion', icono: '🔲', nombre: 'Piso o azulejo', desc: 'Cajas, pegazulejo, boquilla y zoclo',
  campos: [
    { k: 'largo', l: 'Largo', u: 'm', t: 'num', def: 4, g: 'Área' }, { k: 'ancho', l: 'Ancho', u: 'm', t: 'num', def: 3.5 },
    { k: 'pA', l: 'Pieza: lado A', u: 'cm', t: 'num', def: 60, g: 'Pieza' }, { k: 'pB', l: 'Pieza: lado B', u: 'cm', t: 'num', def: 60 },
    { k: 'caja', l: 'm² por caja', t: 'num', def: 1.44 }, { k: 'espP', l: 'Espesor de la pieza', u: 'mm', t: 'num', def: 9 },
    { k: 'junta', l: 'Junta', u: 'mm', t: 'num', def: 3 },
    { k: 'diag', l: 'Colocación en diagonal', t: 'chk', def: false },
    { k: 'zoclo', l: 'Zoclo (del mismo piso)', t: 'chk', def: true }, { k: 'puertas', l: 'Ancho total de puertas', u: 'm', t: 'num', def: 0.9, si: p => p.zoclo },
  ],
  calc(p) {
    const A = p.largo * p.ancho, desp = p.diag ? 0.15 : (Math.max(p.pA, p.pB) >= 60 ? 0.10 : 0.08), m2 = A * (1 + desp);
    const cajas = Math.ceil(m2 / p.caja);
    const big = Math.max(p.pA, p.pB), kgm2 = big <= 33 ? 4 : big <= 60 ? 6 : 8;
    const peg = A * kgm2 * 1.05, a = p.pA * 10, b = p.pB * 10, boq = (a + b) / (a * b) * p.espP * p.junta * 1.6 * A * 1.1;
    const mats = [[`Piso ${p.pA}×${p.pB} cm`, cajas, 'cajas', `${fmt(cajas * p.caja, 2)} m² (${Math.round(desp * 100)}% de desperdicio)`], ['Pegazulejo (bulto 20 kg)', Math.ceil(peg / 20), 'bultos', `~${kgm2} kg/m²${big >= 45 ? ', doble encolado' : ''}`], ['Boquilla / junteador', Math.max(1, Math.ceil(boq)), 'kg', `Junta ${p.junta} mm`], ['Crucetas / niveladores', Math.ceil(A / (p.pA * p.pB / 1e4) * 4 * 1.1), 'pzas', '']];
    if (p.zoclo) { const per = 2 * (p.largo + p.ancho) - p.puertas; mats.push(['Zoclo (tiras de 8–10 cm cortadas del mismo piso)', fmt(per * 1.1, 1), 'm', `≈ ${Math.ceil(per * 1.1 / (p.pA / 100) / Math.floor(p.pB / 10))} piezas a cortar`]); }
    return {
      titulo: `${fmt(A, 2)} m²`, kpis: [[cajas, 'cajas'], [fmt(A, 2) + ' m²', 'área'], [Math.ceil(peg / 20), 'bultos de pegazulejo']], materiales: mats,
      herramientas: ['Llana dentada ' + (kgm2 <= 4 ? '¼"' : kgm2 <= 6 ? '⅜"' : '½"'), 'Cortadora de piso / disco de diamante', 'Nivel e hilo', 'Mazo de goma', 'Cubeta y taladro con batidor', 'Esponja y llana de hule (boquilla)'],
      pasos: [{ titulo: 'Revisa el firme', texto: 'Limpio, firme y a nivel (máximo 3 mm de desnivel en 2 m). Si no, autonivelante primero.' }, { titulo: 'Arranca al centro', texto: 'Traza ejes al centro del cuarto y presenta piezas en seco: que los cortes queden iguales en los dos lados y nunca menores a media pieza en la entrada.' }, { titulo: 'Pega', texto: `Pegazulejo con llana dentada${big >= 45 ? ' y también en la parte de atrás de la pieza (doble encolado)' : ''}. Asienta con mazo de goma y crucetas.` }, { titulo: 'Junta', texto: 'Deja 24 h y aplica boquilla en diagonal; limpia con esponja húmeda antes de que seque.' }],
      problemas: [{ p: 'Piezas que suenan huecas o se levantan', s: 'Falta de pegazulejo debajo (sin doble encolado en piezas grandes) o falta de junta perimetral: deja 5 mm junto a muros, que tapa el zoclo.' }, { p: 'Escalones entre piezas (cejas)', s: 'Usa niveladores (clips) en piezas de 45 cm o más.' }],
    };
  },
});

/* ===================== Impermeabilizante ===================== */
registrar({
  id: 'impermeabilizante', oficio: 'construccion', icono: '☔', nombre: 'Impermeabilizante', desc: 'Azotea: cubetas, sellador y malla',
  campos: [
    { k: 'area', l: 'Área de azotea', u: 'm²', t: 'num', def: 60 },
    { k: 'anios', l: 'Duración', t: 'sel', def: '1.3', op: [['1.0', 'Acrílico 3 años (~1.0 L/m²)'], ['1.3', 'Acrílico 5 años (~1.3 L/m²)'], ['1.6', 'Acrílico 7 años (~1.6 L/m²)'], ['2.0', 'Acrílico 10 años (~2.0 L/m²)']] },
    { k: 'malla', l: 'Malla de refuerzo', t: 'sel', def: 'parcial', op: [['total', 'En toda la azotea'], ['parcial', 'Solo grietas, chaflanes y bajadas'], ['no', 'Sin malla']] },
  ],
  calc(p) {
    const lit = p.area * (+p.anios) * 1.05, sel = p.area * 0.2, mallaM2 = p.malla === 'total' ? p.area * 1.1 : p.malla === 'parcial' ? p.area * 0.15 : 0;
    return {
      titulo: `${p.area} m²`, kpis: [[Math.ceil(lit / 19), 'cubetas de 19 L'], [fmt(lit, 0) + ' L', 'impermeabilizante']],
      materiales: [['Impermeabilizante acrílico', litrosComerciales(lit), '', '2 manos cruzadas'], ['Sellador acrílico', litrosComerciales(sel), '', 'Diluido 1:4 con agua'], ...(mallaM2 ? [['Malla de refuerzo poliéster (rollo 1.10×100 m)', Math.max(1, Math.ceil(mallaM2 / 110)), 'rollos', `${fmt(mallaM2, 0)} m²`]] : []), ['Cemento plástico para grietas', Math.max(1, Math.ceil(p.area / 50)), 'kg', ''], ['Cepillo de pelo / rodillo', 1, 'pza', '']],
      herramientas: ['Escoba y cepillo de raíz', 'Espátula', 'Cepillo de pelo o rodillo', 'Brocha', 'Cuchillo para malla'],
      pasos: [{ titulo: 'Limpia', texto: 'Barre, quita impermeabilizante viejo suelto y polvo. Nada de agua encharcada.' }, { titulo: 'Repara', texto: 'Abre las grietas en "V", rellena con cemento plástico. Haz chaflanes (curva) en la unión con pretiles.' }, { titulo: 'Sella', texto: 'Aplica sellador diluido en toda la superficie y deja secar.' }, { titulo: 'Primera mano + malla', texto: 'Primera mano y, fresca, pega la malla sin arrugas; cúbrela con más producto.' }, { titulo: 'Segunda mano', texto: 'Cuando seque (4–6 h), segunda mano en sentido cruzado.' }],
      problemas: [{ p: 'Sigue goteando', s: 'Casi siempre es por encharcamiento (falta pendiente) o por la unión con el pretil/bajadas. Revisa pendiente mínima 2% hacia la bajada.' }, { p: 'Se ampolla', s: 'Se aplicó sobre superficie húmeda o con lluvia cerca. Necesitas 2–3 días secos.' }],
    };
  },
});
