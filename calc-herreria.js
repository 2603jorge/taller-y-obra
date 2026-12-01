'use strict';
/* =========================================================================
   HERRERÍA: protecciones, portones, barandales, estructuras, escaleras,
   techumbres y cortes de perfiles. Medidas internas en mm.
   ========================================================================= */
const opTubos = () => opsPerfiles((k, p) => p.tipo === 'tubo');
const opBarrote = () => opsPerfiles((k, p) => ['macizo', 'tubo'].includes(p.tipo) && p.ancho <= 32);
const opTodos = () => opsPerfiles();
const opPlano = () => opsPerfiles((k, p) => ['solera', 'angulo', 'tubo', 'macizo'].includes(p.tipo));
const PF = k => PERFILES[k] || { nombre: k, ancho: 25, lado: 25, kgm: 1, perim: 0.1 };

function piezasMarco(W, H, perfil, union, pre = 'Marco') {
  const b = PF(perfil).ancho;
  return union === '45'
    ? [{ nombre: `${pre} horizontal`, perfil, largo: W, cant: 2, angulo: 45 }, { nombre: `${pre} vertical`, perfil, largo: H, cant: 2, angulo: 45 }]
    : [{ nombre: `${pre} horizontal`, perfil, largo: W, cant: 2, angulo: 90 }, { nombre: `${pre} vertical`, perfil, largo: H - 2 * b, cant: 2, angulo: 90 }];
}
function barrotes(span, s, bb) { const n = Math.max(0, Math.ceil((span - s) / (s + bb))); return { n, claro: (span - n * bb) / (n + 1) }; }
const svgSteel = '#9fb0bf', svgSteelS = '#2c3a46';
function totalesHerreria(piezas, extra = {}) {
  const corte = cortarPerfiles(piezas);
  const uniones = extra.uniones || 0, perimS = extra.perimS || 0;
  const cons = consumiblesHerreria({ uniones, perimSoldaduraM: perimS, cortes: corte.cortes, area: corte.area, kg: corte.kg });
  return { corte, cons };
}
const HERR_BASE = ['Esmeriladora 4½" con disco de corte y desbaste', 'Soldadora (arco eléctrico o MIG)', 'Careta, guantes y peto de carnaza', 'Escuadra magnética', 'Flexómetro y rayador / gis', 'Prensas tipo C', 'Martillo de bola y piqueta', 'Cepillo de alambre', 'Taladro con brocas para metal', 'Nivel'];
const PROB_SOLDADURA = [
  { p: 'El marco se deforma al soldar (se "jala")', s: 'Puntea las 4 esquinas primero, revisa diagonales y luego suelda en cruz: un cordón en una esquina, el siguiente en la esquina opuesta. Deja enfriar sin agua.' },
  { p: 'Óxido a los pocos meses', s: 'Quita escoria y cascarilla con cepillo o flap, limpia con thinner y aplica primer el mismo día. No dejes la pieza a la intemperie sin primer.' },
  { p: 'Soldadura porosa o que no penetra', s: 'Electrodo seco (guárdalo cerrado), metal limpio sin pintura ni óxido, amperaje adecuado al grueso (6013 1/8": ~90–120 A).' },
];

/* ===================== Protección / reja de ventana ===================== */
registrar({
  id: 'reja', oficio: 'herreria', icono: '🪟', nombre: 'Protección / reja', desc: 'Rejas para ventana, puerta o fachada',
  campos: [
    { k: 'ancho', l: 'Ancho', u: 'cm', t: 'num', def: 120, g: 'Medidas' }, { k: 'alto', l: 'Alto', u: 'cm', t: 'num', def: 100 },
    { k: 'marco', l: 'Perfil del marco', t: 'sel', def: 'ptr-1-18', op: opTubos, g: 'Perfiles', full: true },
    { k: 'union', l: 'Esquinas del marco', t: 'sel', def: '90', op: [['90', 'Corte recto'], ['45', 'Corte a 45° (inglete)']] },
    { k: 'orient', l: 'Barrotes', t: 'sel', def: 'v', op: [['v', 'Verticales'], ['h', 'Horizontales']] },
    { k: 'barrote', l: 'Perfil del barrote', t: 'sel', def: 'cua-0.5', op: opBarrote, full: true },
    { k: 'sep', l: 'Separación máxima entre barrotes', u: 'cm', t: 'num', def: 10, ayuda: 'Máximo 10 cm para que no pase la cabeza de un niño.' },
    { k: 'trav', l: 'Travesaños', t: 'sel', def: 'auto', op: [['auto', 'Automático (cada ~60 cm)'], ['0', '0'], ['1', '1'], ['2', '2'], ['3', '3']] },
    { k: 'travP', l: 'Perfil del travesaño', t: 'sel', def: 'sol-1-1/8', op: opPlano, full: true },
    { k: 'fij', l: 'Fijación', t: 'sel', def: 'taquete', op: [['taquete', 'Taquete expansivo (a muro terminado)'], ['unas', 'Uñas empotradas (muro en obra negra)']] },
  ],
  calc(p) {
    const W = p.ancho * 10, H = p.alto * 10, Pm = PF(p.marco), b = Pm.ancho, Pb = PF(p.barrote), bb = Pb.ancho, Pt = PF(p.travP);
    const Wi = W - 2 * b, Hi = H - 2 * b; const vert = p.orient === 'v';
    const span = vert ? Wi : Hi, len = vert ? Hi : Wi;
    const { n, claro } = barrotes(span, p.sep * 10, bb);
    const nt = p.trav === 'auto' ? Math.max(0, Math.round(len / 600) - 1) : +p.trav;
    const piezas = [...piezasMarco(W, H, p.marco, p.union), { nombre: 'Barrote', perfil: p.barrote, largo: len, cant: n, angulo: 90 }];
    if (nt) piezas.push({ nombre: 'Travesaño', perfil: p.travP, largo: span, cant: nt, angulo: 90 });
    const nAnc = Math.max(4, Math.ceil(2 * (W + H) / 500));
    if (p.fij === 'unas') piezas.push({ nombre: 'Uña de anclaje', perfil: 'sol-1-1/8', largo: 100, cant: nAnc, angulo: 90 });
    const uniones = 4 + 2 * n + nt * (2 + n) + (p.fij === 'unas' ? nAnc : 0);
    const perimS = 4 * Pm.perim + 2 * n * Pb.perim + nt * (2 * Pt.perim + n * Pb.perim * 0.5) + (p.fij === 'unas' ? nAnc * 0.05 : 0);
    const { corte, cons } = totalesHerreria(piezas, { uniones, perimS });
    const mats = [...corte.mats, ...(p.fij === 'taquete' ? [['Taquete expansivo ¼" con tornillo', nAnc, 'pzas', 'Cada 50 cm aprox.']] : [['Mortero para empotrar uñas', 1, 'bote', '']]), ...cons];
    const avisos = [...corte.avisos];
    if (p.sep > 10) avisos.push({ t: 'Con más de 10 cm entre barrotes puede pasar la cabeza de un niño. Para seguridad usa 10 cm o menos.' });
    avisos.push({ t: 'Si es ventana de recámara, considera hacerla abatible con bisagras y candado por dentro: es salida de emergencia en un incendio.' });
    // dibujo
    const fs = Math.max(W, H) * .035; let d = SV.rect(0, 0, W, H, svgSteel, svgSteelS, fs * .08) + SV.rect(b, b, Wi, Hi, '#f4f6f8', svgSteelS, fs * .05);
    const paso = (span - n * bb) / (n + 1);
    for (let i = 0; i < n; i++) { const o = b + paso + i * (bb + paso); d += vert ? SV.rect(o, b, bb, Hi, '#6d7f8f', 'none') : SV.rect(b, o, Wi, bb, '#6d7f8f', 'none'); }
    for (let i = 1; i <= nt; i++) { const o = b + i * len / (nt + 1) - Pt.ancho / 2; d += vert ? SV.rect(b, o, Wi, Pt.ancho, '#8fa1b1', svgSteelS, fs * .03) : SV.rect(o, b, Pt.ancho, Hi, '#8fa1b1', svgSteelS, fs * .03); }
    d += SV.cotaH(0, W, -fs * 1.4, `${cm(W)} cm`, fs) + SV.cotaV(-fs * 1.4, 0, H, `${cm(H)} cm`, fs);
    if (n > 1) d += SV.cotaH(b, b + paso, H + fs * 1.6, `${cm(claro)}`, fs * .7);
    return {
      titulo: `${p.ancho}×${p.alto} cm`, avisos,
      kpis: [[n, 'barrotes'], [`${cm(claro)} cm`, 'claro entre barrotes'], [`${fmt(corte.kg, 1)} kg`, 'peso aprox.'], [corte.mats.reduce((a, m) => a + m[1], 0), 'tramos de perfil']],
      materiales: mats, dibujos: [{ titulo: 'Vista de frente', svg: SV.wrap(W, H, d) }],
      cortesHTML: tablaCortesLineal(piezas) + corte.html, cortesTexto: piezas.map(x => `${x.nombre}: ${x.cant} × ${cm(x.largo)} cm ${x.angulo === 45 ? '(45°)' : ''}`).join('\n'),
      herramientas: HERR_BASE,
      pasos: [
        { titulo: 'Mide el vano 3 veces', texto: 'Arriba, en medio y abajo (y las 2 diagonales). Usa la medida MENOR y resta 0.5 cm por lado si va dentro del vano.' },
        { titulo: 'Corta', texto: 'Sigue el diagrama de tramos. Corta todas las piezas iguales con un tope para que salgan idénticas. Quita rebaba.' },
        { titulo: 'Arma el marco', texto: 'Sobre una mesa plana, puntea las 4 esquinas con escuadra magnética. Mide diagonales: deben ser iguales (±2 mm).' },
        { titulo: 'Reparte barrotes', texto: `Marca en el marco cada ${cm(bb + paso)} cm (centro a centro). Puntea todos primero, revisa que estén a plomo y luego suelda.` },
        ...(nt ? [{ titulo: 'Travesaños', texto: 'Presenta y puntea los travesaños sobre los barrotes; suelda alternando de un lado al otro para no deformar.' }] : []),
        { titulo: 'Limpia y protege', texto: 'Quita escoria, desbasta cordones visibles, limpia con thinner y aplica primer anticorrosivo el mismo día. Luego 2 manos de esmalte.' },
        { titulo: 'Instala', texto: p.fij === 'taquete' ? 'Presenta, nivela con calzas, marca, barrena con broca para concreto y fija con taquetes expansivos cada 50 cm.' : 'Abre cajas en el muro para las uñas, presenta nivelada y a plomo, y rellena con mortero. No la muevas en 24 h.' },
      ],
      problemas: [...PROB_SOLDADURA, { p: 'No entra en el vano', s: 'Los vanos casi nunca están a escuadra: mide en 3 puntos y diagonales, y fabrica con la medida menor.' }],
    };
  },
});

/* ===================== Portón ===================== */
registrar({
  id: 'porton', oficio: 'herreria', icono: '🚧', nombre: 'Portón', desc: 'Abatible de 1 o 2 hojas, o corredizo',
  campos: [
    { k: 'ancho', l: 'Ancho del vano', u: 'cm', t: 'num', def: 300, g: 'Medidas' }, { k: 'alto', l: 'Alto', u: 'cm', t: 'num', def: 210 },
    { k: 'tipo', l: 'Tipo', t: 'sel', def: 'ab2', op: [['ab1', 'Abatible 1 hoja'], ['ab2', 'Abatible 2 hojas'], ['corr', 'Corredizo']] },
    { k: 'piso', l: 'Holgura al piso', u: 'cm', t: 'num', def: 2 },
    { k: 'marco', l: 'Bastidor perimetral', t: 'sel', def: 'ptr-2-14', op: opTubos, g: 'Perfiles', full: true },
    { k: 'interno', l: 'Travesaños internos', t: 'sel', def: 'ptr-1.5-16', op: opTubos, full: true },
    { k: 'relleno', l: 'Relleno', t: 'sel', def: 'lamina', op: [['lamina', 'Lámina lisa'], ['barrotes', 'Barrotes'], ['ninguno', 'Sin relleno (solo bastidor)']] },
    { k: 'calLam', l: 'Calibre de lámina', t: 'sel', def: '18', op: [['22', 'Cal 22 (delgada)'], ['20', 'Cal 20'], ['18', 'Cal 18 (recomendada)'], ['16', 'Cal 16']], si: p => p.relleno === 'lamina' },
    { k: 'barrote', l: 'Barrote', t: 'sel', def: 'cua-0.5', op: opBarrote, si: p => p.relleno === 'barrotes', full: true },
    { k: 'sep', l: 'Separación entre barrotes', u: 'cm', t: 'num', def: 10, si: p => p.relleno === 'barrotes' },
    { k: 'tensor', l: 'Tensor diagonal (evita que se caiga)', t: 'chk', def: true, si: p => p.tipo !== 'corr' },
    { k: 'postes', l: 'Incluir postes de PTR 4" (si no hay castillos)', t: 'chk', def: false },
  ],
  calc(p) {
    const W = p.ancho * 10, H = p.alto * 10, nH = p.tipo === 'ab2' ? 2 : 1, corr = p.tipo === 'corr';
    const hw = corr ? W + 100 : (W - 2 * 10 - (nH - 1) * 10) / nH;
    const hh = H - p.piso * 10 - (corr ? 60 : 10);
    const Pm = PF(p.marco), b = Pm.ancho, Pi = PF(p.interno);
    const Wi = hw - 2 * b, Hi = hh - 2 * b;
    const nTr = Math.max(1, Math.round(hh / 700) - 1), nMont = Math.floor(hw / 1500);
    const piezas = [];
    piezas.push(...piezasMarco(hw, hh, p.marco, '90', 'Bastidor').map(x => ({ ...x, cant: x.cant * nH })));
    piezas.push({ nombre: 'Travesaño interno', perfil: p.interno, largo: Wi, cant: nTr * nH, angulo: 90 });
    const panelH = (Hi - nTr * Pi.ancho) / (nTr + 1);
    if (nMont) piezas.push({ nombre: 'Montante vertical', perfil: p.interno, largo: panelH, cant: nMont * (nTr + 1) * nH, angulo: 90 });
    const diag = Math.hypot(Wi, Hi);
    if (!corr && p.tensor) piezas.push({ nombre: 'Tensor diagonal', perfil: 'ang-1-1/8', largo: Math.round(diag), cant: nH, angulo: Math.round(Math.atan(Hi / Wi) * 180 / Math.PI) });
    let nBar = 0;
    if (p.relleno === 'barrotes') { const r = barrotes(Wi, p.sep * 10, PF(p.barrote).ancho); nBar = r.n; piezas.push({ nombre: 'Barrote', perfil: p.barrote, largo: Hi, cant: r.n * nH, angulo: 90 }); }
    if (corr) { const lr = 2 * hw + 200, kr = Math.ceil(lr / (AJ.tramo - 100)); piezas.push({ nombre: kr > 1 ? 'Riel (ángulo invertido), se une a tope' : 'Riel (ángulo invertido)', perfil: 'ang-1.5-3/16', largo: Math.round(lr / kr), cant: kr, angulo: 90 }); }
    if (p.postes) piezas.push({ nombre: 'Poste (60 cm empotrado)', perfil: 'ptr-4-11', largo: H + 600, cant: corr ? 2 : 2, angulo: 90 });
    const uniones = nH * (4 + 2 * nTr + 2 * nMont * (nTr + 1) + (p.tensor && !corr ? 2 : 0) + 2 * nBar + nBar * nTr);
    const perimS = nH * (4 * Pm.perim + 2 * nTr * Pi.perim + 2 * nMont * (nTr + 1) * Pi.perim + 2 * nBar * 0.06);
    const { corte, cons } = totalesHerreria(piezas, { uniones, perimS });
    const mats = [...corte.mats];
    let kgLam = 0;
    if (p.relleno === 'lamina') {
      const lamT = { '22': 0.76, '20': 0.91, '18': 1.21, '16': 1.52 }[p.calLam];
      const porHoja = Math.min(Math.ceil(Wi / 1220) * Math.ceil(Hi / 2440), Math.ceil(Wi / 2440) * Math.ceil(Hi / 1220));
      mats.push([`Lámina lisa negra cal ${p.calLam} (1.22×2.44 m)`, porHoja * nH, 'hojas', `${fmt(Wi * Hi * nH / 1e6, 2)} m² de relleno`]);
      kgLam = Wi * Hi / 1e6 * lamT * 7.85 * nH;
      corte.area += Wi * Hi / 1e6 * 2 * nH;
    }
    const consF = p.relleno === 'lamina' ? consumiblesHerreria({ uniones: uniones + nH * Math.ceil(2 * (Wi + Hi) / 100), perimSoldaduraM: perimS + nH * 2 * (Wi + Hi) / 1000 * 0.3, cortes: corte.cortes, area: corte.area, kg: corte.kg }) : cons;
    const kgHoja = (corte.kg + kgLam) / nH;
    if (corr) {
      const rod = hw > 4000 || kgHoja > 250 ? 3 : 2;
      mats.push([`Rodaja con canal en V 4" (capacidad ≥ ${Math.ceil(kgHoja * 1.5 / 50) * 50} kg c/u)`, rod, 'pzas', `Hoja ~${fmt(kgHoja, 0)} kg`], ['Guía superior de rodillos', 2, 'pzas', 'En el poste'], ['Tope de fin de carrera', 2, 'pzas', ''], ['Chapa para portón corredizo', 1, 'pza', ''], ['Taquete expansivo ⅜" para riel', Math.ceil((2 * hw) / 600), 'pzas', 'Cada 60 cm']);
    } else {
      const bis = hh > 2200 || kgHoja > 120 ? 4 : 3;
      mats.push([`Bisagra tubular de munición 1"×4" (o de pivote si pesa más de 150 kg)`, bis * nH, 'pzas', `${bis} por hoja · hoja ~${fmt(kgHoja, 0)} kg`], ['Chapa de sobreponer para portón', 1, 'pza', '']);
      if (nH === 2) mats.push(['Pasador de piso (pistola)', 2, 'pzas', 'Uno por hoja'], ['Pasador superior', 1, 'pza', ''], ['Tope central de piso', 1, 'pza', '']);
    }
    mats.push(...consF);
    const avisos = [...corte.avisos];
    if (!corr && hw > 2500) avisos.push({ err: true, t: `Hoja abatible de ${cm(hw)} cm de ancho: se va a caer con el tiempo aunque lleve tensor. Usa 2 hojas, rueda de apoyo o hazlo corredizo.` });
    if (!corr && kgHoja > 150) avisos.push({ t: `Cada hoja pesa ~${fmt(kgHoja, 0)} kg: usa bisagras de pivote/chumacera y postes de PTR 4" cal 11 o castillo de 20×20 bien armado.` });
    if (corr) avisos.push({ t: `El portón corredizo necesita ${cm(hw)} cm libres a un lado para abrir completo.` });
    // dibujo
    const totW = corr ? hw : W, fs = Math.max(totW, H) * .03; let d = '';
    for (let i = 0; i < nH; i++) {
      const x0 = corr ? 0 : 10 + i * (hw + 10), y0 = H - p.piso * 10 - hh;
      d += SV.rect(x0, y0, hw, hh, svgSteel, svgSteelS, fs * .08) + SV.rect(x0 + b, y0 + b, Wi, Hi, p.relleno === 'lamina' ? '#c7d1da' : '#f4f6f8', svgSteelS, fs * .04);
      for (let k = 1; k <= nTr; k++) d += SV.rect(x0 + b, y0 + b + k * (panelH + Pi.ancho) - Pi.ancho, Wi, Pi.ancho, '#7f93a5', 'none');
      for (let m = 1; m <= nMont; m++) d += SV.rect(x0 + b + m * Wi / (nMont + 1) - Pi.ancho / 2, y0 + b, Pi.ancho, Hi, '#7f93a5', 'none');
      if (nBar) { const ps = (Wi - nBar * PF(p.barrote).ancho) / (nBar + 1); for (let k = 0; k < nBar; k++) d += SV.rect(x0 + b + ps + k * (ps + PF(p.barrote).ancho), y0 + b, PF(p.barrote).ancho, Hi, '#5d7080', 'none'); }
      if (!corr && p.tensor) { const izq = nH === 1 || i === 0; d += SV.line(izq ? x0 + b : x0 + hw - b, y0 + hh - b, izq ? x0 + hw - b : x0 + b, y0 + b, '#c0392b', fs * .25); }
      if (!corr) { const hx = (nH === 1 || i === 0) ? x0 - fs * .3 : x0 + hw + fs * .3; for (let k = 0; k < 3; k++) d += `<circle cx="${hx}" cy="${y0 + 150 + k * (hh - 300) / 2}" r="${fs * .35}" fill="#333"/>`; }
    }
    if (corr) d += SV.line(-200, H, 2 * hw, H, '#333', fs * .3) + `<circle cx="${hw * .15}" cy="${H - 40}" r="${fs * .9}" fill="#555"/><circle cx="${hw * .85}" cy="${H - 40}" r="${fs * .9}" fill="#555"/>`;
    d += SV.line(-100, H, totW + 100, H, '#888', fs * .1) + SV.cotaH(0, corr ? hw : W, -fs * 1.6, corr ? `hoja ${cm(hw)} cm` : `vano ${cm(W)} cm`, fs) + SV.cotaV(-fs * 1.8, H - p.piso * 10 - hh, H - p.piso * 10, `${cm(hh)} cm`, fs);
    return {
      titulo: `${p.ancho}×${p.alto} cm ${{ ab1: 'abatible', ab2: '2 hojas', corr: 'corredizo' }[p.tipo]}`, avisos,
      kpis: [[`${cm(hw)}×${cm(hh)}`, `hoja${nH > 1 ? 's' : ''} (cm)`], [`${fmt(kgHoja, 0)} kg`, 'peso por hoja'], [`${fmt(corte.kg + kgLam, 0)} kg`, 'peso total'], [corte.mats.reduce((a, m) => a + m[1], 0), 'tramos de perfil']],
      materiales: mats, dibujos: [{ titulo: 'Vista desde la calle', svg: SV.wrap(totW, H, d) }],
      cortesHTML: tablaCortesLineal(piezas) + corte.html, cortesTexto: piezas.map(x => `${x.nombre}: ${x.cant} × ${cm(x.largo)} cm`).join('\n'),
      herramientas: [...HERR_BASE, 'Hilo y plomada', 'Gato o calzas para presentar la hoja'],
      pasos: [
        { titulo: 'Revisa el vano', texto: 'Mide ancho arriba y abajo, alto en ambos lados, y que los postes/castillos estén a plomo. Si no lo están, corrígelo antes: el portón no lo arregla.' },
        { titulo: 'Arma el bastidor en piso plano', texto: 'Puntea esquinas, mide diagonales y suelda en cruz. Luego travesaños y montantes.' },
        ...(!corr && p.tensor ? [{ titulo: 'Tensor diagonal', texto: 'El tensor va de la esquina inferior del lado de las bisagras hacia la esquina superior del lado de la chapa: así trabaja a compresión y sostiene la hoja.' }] : []),
        ...(p.relleno === 'lamina' ? [{ titulo: 'Lámina', texto: 'Puntea cada 10 cm alternando lados (no cordón corrido) para que no se ondule. Si se ondula, enfría con trapo húmedo sobre la ondulación.' }] : []),
        corr ? { titulo: 'Riel y rodajas', texto: 'El riel debe quedar perfectamente nivelado y recto: hilo de lado a lado. Ancla con taquetes cada 60 cm o empotra en firme de concreto. Rodajas cerca de los extremos de la hoja.' }
          : { titulo: 'Cuelga la hoja', texto: 'Presenta la hoja sobre calzas con la holgura al piso, nivela y puntea las bisagras en hoja y poste. Prueba que abra libre antes de soldar completo.' },
        { titulo: 'Acabado', texto: 'Desbasta, limpia, primer anticorrosivo y 2 manos de esmalte. Haz un barreno de 6 mm en la parte baja del bastidor para que escurra el agua.' },
      ],
      problemas: [...PROB_SOLDADURA,
        { p: 'La hoja se cae o arrastra', s: 'Falta tensor diagonal, bisagras chicas o el poste se está doblando. Revisa el poste primero: si se mueve, necesita PTR 4" cal 11 empotrado 60 cm o castillo 20×20.' },
        { p: 'El corredizo se atora', s: 'Riel sucio o desnivelado, o rodaja de canal distinto al riel. Barre el riel y usa rodaja con balero.' },
        { p: 'Se oxida la parte baja', s: 'El agua se queda dentro del PTR: barreno de drenaje y sella las puntas del tubo.' }],
    };
  },
});

/* ===================== Barandal ===================== */
registrar({
  id: 'barandal', oficio: 'herreria', icono: '🛤️', nombre: 'Barandal', desc: 'Balcón, pasillo o escalera',
  campos: [
    { k: 'largo', l: 'Largo (en planta)', u: 'cm', t: 'num', def: 400, g: 'Medidas' }, { k: 'alto', l: 'Alto', u: 'cm', t: 'num', def: 95 },
    { k: 'tipo', l: 'Va en', t: 'sel', def: 'recto', op: [['recto', 'Piso plano'], ['escalera', 'Escalera (inclinado)']] },
    { k: 'ang', l: 'Inclinación de la escalera', u: '°', t: 'num', def: 33, si: p => p.tipo === 'escalera' },
    { k: 'poste', l: 'Poste', t: 'sel', def: 'ptr-1.5-14', op: opTubos, g: 'Perfiles', full: true },
    { k: 'sepPoste', l: 'Separación máxima de postes', u: 'cm', t: 'num', def: 120 },
    { k: 'pasam', l: 'Pasamanos', t: 'sel', def: 'tub-1.5-16', op: opTubos, full: true },
    { k: 'barrote', l: 'Barrote', t: 'sel', def: 'cua-0.5', op: opBarrote, full: true },
    { k: 'sep', l: 'Separación entre barrotes', u: 'cm', t: 'num', def: 10 },
    { k: 'fij', l: 'Fijación de postes', t: 'sel', def: 'placa', op: [['placa', 'Placa base con taquetes'], ['empotrar', 'Empotrado 15 cm']] },
  ],
  calc(p) {
    const a = p.tipo === 'escalera' ? p.ang * Math.PI / 180 : 0, Lh = p.largo * 10, Lr = Lh / Math.cos(a), H = p.alto * 10;
    const Pp = PF(p.poste), Ph = PF(p.pasam), Pb = PF(p.barrote), bt = 'ptr-1-16', Pbt = PF(bt);
    const nP = Math.ceil(Lr / (p.sepPoste * 10)) + 1, tramoR = Lr / (nP - 1), claroH = (Lh / (nP - 1)) - Pp.ancho / Math.cos(a) * Math.cos(a);
    const piezas = [{ nombre: 'Poste', perfil: p.poste, largo: H - Ph.ancho / 2 + (p.fij === 'empotrar' ? 150 : 0), cant: nP, angulo: a ? Math.round(90 - p.ang) : 90 }];
    const kP = Math.ceil(Lr / (AJ.tramo - 200)); piezas.push({ nombre: 'Pasamanos', perfil: p.pasam, largo: Math.round(Lr / kP + 50), cant: kP, angulo: a ? Math.round(90 - p.ang) : 90 });
    piezas.push({ nombre: 'Travesaño inferior (a 10 cm del piso)', perfil: bt, largo: Math.round(tramoR - Pp.ancho / Math.cos(a)), cant: nP - 1, angulo: a ? Math.round(90 - p.ang) : 90 });
    const r = barrotes(claroH - Pp.ancho, p.sep * 10, Pb.ancho);
    const largoB = H - 100 - Pbt.ancho - Ph.ancho;
    piezas.push({ nombre: 'Barrote', perfil: p.barrote, largo: Math.round(largoB), cant: r.n * (nP - 1), angulo: a ? Math.round(90 - p.ang) : 90 });
    if (p.fij === 'placa') piezas.push({ nombre: 'Placa base 10×10 cm', perfil: 'sol-4-1/4', largo: 100, cant: nP, angulo: 90 });
    const uniones = nP * 3 + 2 * (nP - 1) + 2 * r.n * (nP - 1);
    const perimS = nP * (Pp.perim * 2 + Ph.perim * .5) + 2 * (nP - 1) * Pbt.perim + 2 * r.n * (nP - 1) * Pb.perim;
    const { corte, cons } = totalesHerreria(piezas, { uniones, perimS });
    const mats = [...corte.mats]; if (p.fij === 'placa') mats.push(['Taquete expansivo ⅜" × 3"', nP * 4, 'pzas', '4 por poste']); mats.push(...cons);
    const avisos = [...corte.avisos];
    if (p.alto < 90) avisos.push({ err: true, t: 'Altura menor a 90 cm: riesgo de caída. Usa 90 cm en escaleras y 95–110 cm en balcones y azoteas.' });
    if (p.sep > 10) avisos.push({ t: 'Más de 10 cm entre barrotes: un niño puede meter la cabeza.' });
    avisos.push({ t: 'No pongas barrotes horizontales donde hay niños: funcionan como escalera.' });
    const fs = Math.max(Lh, H) * .03, dy = Lh * Math.tan(a); let d = '';
    const Y = (x, y) => H + dy - (y + x * Math.tan(a));
    d += `<polyline points="0,${Y(0, H)} ${Lh},${Y(Lh, H)}" stroke="${svgSteelS}" stroke-width="${Ph.ancho}" fill="none"/>`;
    d += `<polyline points="0,${Y(0, 0)} ${Lh},${Y(Lh, 0)}" stroke="#999" stroke-width="${fs * .3}" fill="none"/>`;
    d += `<polyline points="0,${Y(0, 100)} ${Lh},${Y(Lh, 100)}" stroke="#6d7f8f" stroke-width="${Pbt.ancho}" fill="none"/>`;
    for (let i = 0; i < nP; i++) { const x = i * Lh / (nP - 1); d += SV.line(x, Y(x, 0), x, Y(x, H), svgSteelS, Pp.ancho); if (i < nP - 1) for (let k = 1; k <= r.n; k++) { const xb = x + k * (Lh / (nP - 1)) / (r.n + 1); d += SV.line(xb, Y(xb, 100), xb, Y(xb, H), '#5d7080', Pb.ancho); } }
    d += SV.cotaV(-fs * 1.6, Y(0, H), Y(0, 0), `${cm(H)} cm`, fs) + SV.cotaH(0, Lh, H + dy + fs * 2, `${cm(Lh)} cm`, fs);
    return {
      titulo: `${p.largo} cm`, avisos,
      kpis: [[nP, 'postes'], [r.n * (nP - 1), 'barrotes'], [`${fmt(corte.kg, 0)} kg`, 'peso'], [`${cm(r.claro)} cm`, 'claro entre barrotes']],
      materiales: mats, dibujos: [{ titulo: 'Vista lateral', svg: SV.wrap(Lh, H + dy, d) }],
      cortesHTML: tablaCortesLineal(piezas) + corte.html, cortesTexto: piezas.map(x => `${x.nombre}: ${x.cant} × ${cm(x.largo)} cm`).join('\n'),
      herramientas: [...HERR_BASE, 'Hilo para alinear postes', 'Rotomartillo con broca ⅜" para concreto'],
      pasos: [
        { titulo: 'Traza postes', texto: `Marca el primer y último poste, tensa un hilo y reparte los demás cada ${cm(Lh / (nP - 1))} cm.` },
        { titulo: 'Fija postes', texto: p.fij === 'placa' ? 'Suelda placa a cada poste, presenta a plomo en 2 caras y ancla con 4 taquetes. Que la placa no quede en la orilla de la losa (se despostilla): mínimo 7 cm del borde.' : 'Perfora 15 cm, coloca a plomo y rellena con grout o mortero sin contracción. No cargues en 3 días.' },
        { titulo: 'Pasamanos y travesaño', texto: 'Presenta el pasamanos sobre los postes con el hilo como guía, puntea, revisa y suelda. Igual el travesaño inferior.' },
        { titulo: 'Barrotes', texto: 'Usa un separador de madera del claro exacto para colocarlos parejos y rápido. Revisa plomo cada 5 barrotes.' },
        { titulo: 'Acabado', texto: 'Desbasta uniones del pasamanos (es lo que se toca), primer y esmalte.' },
      ],
      problemas: [...PROB_SOLDADURA, { p: 'Barandal que se mueve', s: 'Postes más separados de 1.20 m o placa en la orilla de la losa. Agrega poste intermedio o placa lateral (anclada al canto de la losa).' }],
    };
  },
});

/* ===================== Estructura: mesa, base de tinaco, anaquel ===================== */
registrar({
  id: 'estructura', oficio: 'herreria', icono: '🏗️', nombre: 'Mesa / base / anaquel', desc: 'Mesa de trabajo, base para tinaco, anaquel metálico',
  campos: [
    { k: 'uso', l: 'Uso', t: 'sel', def: 'mesa', op: [['mesa', 'Mesa de trabajo'], ['tinaco', 'Base para tinaco'], ['anaquel', 'Anaquel / repisa metálica']], alCambiar: v => v === 'tinaco' ? { largo: 120, ancho: 120, alto: 200, patas: 'ptr-2-14', marcoP: 'ptr-2-14', niveles: 1, cubierta: 'lamina' } : v === 'anaquel' ? { largo: 120, ancho: 45, alto: 180, patas: 'ang-1.5-1/8', marcoP: 'ang-1.5-1/8', niveles: 4, cubierta: 'madera' } : { largo: 180, ancho: 80, alto: 90, patas: 'ptr-1.5-14', marcoP: 'ptr-1.5-14', niveles: 2, cubierta: 'madera' } },
    { k: 'largo', l: 'Largo', u: 'cm', t: 'num', def: 180, g: 'Medidas' }, { k: 'ancho', l: 'Ancho (fondo)', u: 'cm', t: 'num', def: 80 }, { k: 'alto', l: 'Alto', u: 'cm', t: 'num', def: 90 },
    { k: 'niveles', l: 'Niveles (marcos horizontales)', t: 'num', def: 2 },
    { k: 'carga', l: 'Carga por nivel', u: 'kg', t: 'num', def: 200, ayuda: 'Tinaco: 1,100 L = ~1,150 kg lleno' },
    { k: 'patas', l: 'Perfil de patas', t: 'sel', def: 'ptr-1.5-14', op: opsPerfiles((k, p) => ['tubo', 'angulo'].includes(p.tipo)), g: 'Perfiles', full: true },
    { k: 'marcoP', l: 'Perfil de marcos', t: 'sel', def: 'ptr-1.5-14', op: opsPerfiles((k, p) => ['tubo', 'angulo', 'monten'].includes(p.tipo)), full: true },
    { k: 'cubierta', l: 'Cubierta', t: 'sel', def: 'madera', op: [['ninguna', 'Ninguna'], ['lamina', 'Lámina cal 14 (3/16 para tinaco)'], ['madera', 'Triplay / MDF 18 mm'], ['rejilla', 'Rejilla / metal desplegado']] },
  ],
  calc(p) {
    const L = p.largo * 10, A = p.ancho * 10, H = p.alto * 10, Pp = PF(p.patas), Pm = PF(p.marcoP), b = Pm.ancho;
    const tinaco = p.uso === 'tinaco', nPat = L > 2000 ? 6 : 4, nNiv = Math.max(1, p.niveles | 0);
    const travC = Math.max(0, Math.ceil(L / 600) - 1);
    const piezas = [{ nombre: 'Pata', perfil: p.patas, largo: H, cant: nPat, angulo: 90 },
      { nombre: 'Larguero de marco', perfil: p.marcoP, largo: L, cant: 2 * nNiv, angulo: 90 },
      { nombre: 'Cabecero de marco', perfil: p.marcoP, largo: A - 2 * b, cant: 2 * nNiv, angulo: 90 }];
    if (travC) piezas.push({ nombre: 'Travesaño central', perfil: p.marcoP, largo: A - 2 * b, cant: travC * nNiv, angulo: 90 });
    if (tinaco || H > 1500) { const dg = Math.hypot(L - Pp.ancho, Math.min(H, 1200)); piezas.push({ nombre: 'Contraventeo (diagonal en X)', perfil: 'ang-1.5-3/16', largo: Math.round(dg), cant: 4, angulo: Math.round(Math.atan(Math.min(H, 1200) / L) * 180 / Math.PI) }); }
    if (tinaco) piezas.push({ nombre: 'Placa base 15×15 cm', perfil: 'sol-4-1/4', largo: 150, cant: nPat, angulo: 90 });
    const uniones = nPat * nNiv * 2 + travC * nNiv * 2 + (tinaco || H > 1500 ? 8 : 0) + (tinaco ? nPat : 0);
    const { corte, cons } = totalesHerreria(piezas, { uniones, perimS: uniones * Pm.perim });
    const mats = [...corte.mats];
    if (p.cubierta === 'lamina') { const hojas = Math.ceil(L / 2440) * Math.ceil(A / 1220) * nNiv; mats.push([tinaco ? 'Placa 3/16" (1.22×2.44)' : 'Lámina negra cal 14 (1.22×2.44)', hojas, 'hojas', '']); }
    if (p.cubierta === 'madera') mats.push(['Triplay / MDF 18 mm (1.22×2.44)', Math.ceil(L * A * nNiv / (2440 * 1220)), 'hojas', 'Fija con pija broca desde abajo']);
    if (p.cubierta === 'rejilla') mats.push(['Metal desplegado / rejilla', fmt(L * A * nNiv / 1e6 * 1.05, 2), 'm²', '']);
    if (tinaco) mats.push(['Taquete expansivo ½"', nPat * 4, 'pzas', '4 por placa']);
    else mats.push(['Regatón / nivelador', nPat, 'pzas', '']);
    mats.push(...cons);
    // revisión de flexión del larguero
    const avisos = [...corte.avisos];
    const q = p.carga * 9.81 / 2 / L;       // N/mm por larguero (carga repartida en 2 largueros)
    const tramo = nPat === 6 ? L / 2 : L;
    let flex = null;
    if (Pm.I) {
      const M = q * tramo * tramo / 8, sigma = M * Pm.c / Pm.I, delta = 5 * q * tramo ** 4 / (384 * 200000 * Pm.I);
      flex = { sigma, delta };
      if (sigma > 150 || delta > tramo / 240) avisos.push({ err: true, t: `El ${Pm.nombre} se queda corto para ${p.carga} kg en ${cm(tramo)} cm: esfuerzo ~${fmt(sigma, 0)} MPa (máx. recomendado 150) y flecha ~${fmt(delta, 1)} mm (máx. ${fmt(tramo / 240, 1)}). Usa un perfil más alto o pon pata central.` });
    }
    if (tinaco) avisos.push({ t: 'Base de tinaco: el tinaco lleno pesa más de una tonelada. Ancla las placas a losa o dados de concreto, nunca sobre tierra suelta. Revisa que la losa lo aguante.' });
    const fs = Math.max(L, H) * .03; let d = '';
    for (let i = 0; i < nPat / 2; i++) { const x = i * (L - Pp.ancho) / (nPat / 2 - 1); d += SV.rect(x, 0, Pp.ancho, H, svgSteel, svgSteelS, fs * .05); }
    for (let k = 0; k < nNiv; k++) { const y = nNiv === 1 ? 0 : k * (H - 150 - b) / (nNiv - 1); d += SV.rect(0, y, L, b, '#7f93a5', svgSteelS, fs * .05); }
    if (tinaco || H > 1500) d += SV.line(Pp.ancho, H - 50, L - Pp.ancho, H - Math.min(H, 1200), '#c0392b', fs * .2) + SV.line(Pp.ancho, H - Math.min(H, 1200), L - Pp.ancho, H - 50, '#c0392b', fs * .2);
    d += SV.cotaH(0, L, -fs * 1.6, `${cm(L)} cm`, fs) + SV.cotaV(-fs * 1.6, 0, H, `${cm(H)} cm`, fs);
    return {
      titulo: `${p.largo}×${p.ancho}×${p.alto} cm`, avisos,
      kpis: [[nPat, 'patas'], [`${fmt(corte.kg, 0)} kg`, 'peso de la estructura'], ...(flex ? [[`${fmt(flex.delta, 1)} mm`, 'flecha con carga'], [`${fmt(flex.sigma, 0)} MPa`, 'esfuerzo en larguero']] : [])],
      materiales: mats, dibujos: [{ titulo: 'Vista de frente', svg: SV.wrap(L, H, d) }],
      cortesHTML: tablaCortesLineal(piezas) + corte.html, cortesTexto: piezas.map(x => `${x.nombre}: ${x.cant} × ${cm(x.largo)} cm`).join('\n'),
      herramientas: HERR_BASE,
      pasos: [
        { titulo: 'Arma los marcos horizontales', texto: 'Arma cada nivel en piso plano: largueros + cabeceros + travesaños. Diagonales iguales.' },
        { titulo: 'Para las patas', texto: 'Suelda el marco superior a 2 patas, luego las otras 2. Revisa plomo en ambos sentidos antes de soldar el siguiente nivel.' },
        ...(tinaco || H > 1500 ? [{ titulo: 'Contraventeo', texto: 'Las diagonales en X evitan que se ladee: son obligatorias en bases altas y de tinaco.' }] : []),
        { titulo: 'Cubierta y acabado', texto: 'Primer, esmalte y al final la cubierta.' },
      ],
      problemas: [...PROB_SOLDADURA, { p: 'La mesa cojea', s: 'Arma sobre piso plano y verifica nivel; pon niveladores en las patas.' }, { p: 'Se ladea con el peso', s: 'Falta contraventeo (diagonales) o las uniones son de solo punto.' }],
    };
  },
});

/* ===================== Escalera metálica ===================== */
function blondel(Hmm, espacio = 0) {
  let n = Math.max(2, Math.round(Hmm / 175)); let pe = Hmm / n; if (pe > 185) { n++; pe = Hmm / n; }
  let h = Math.min(300, Math.max(250, 630 - 2 * pe)); const avisos = [];
  if (espacio > 0 && (n - 1) * h > espacio) { h = espacio / (n - 1); if (h < 250) avisos.push({ err: true, t: `Con ${cm(espacio)} cm de espacio la huella queda de ${cm(h)} cm (mínimo cómodo 25 cm). Considera escalera en L o caracol.` }); }
  const run = (n - 1) * h, ang = Math.atan(Hmm / run) * 180 / Math.PI;
  return { n, pe, h, run, ang, avisos, blondel: 2 * pe + h };
}
registrar({
  id: 'escalera-metal', oficio: 'herreria', icono: '🪜', nombre: 'Escalera metálica', desc: 'Recta, con zancas y escalón de placa',
  campos: [
    { k: 'altura', l: 'Altura de piso a piso (terminado)', u: 'cm', t: 'num', def: 270, g: 'Medidas' }, { k: 'ancho', l: 'Ancho', u: 'cm', t: 'num', def: 90 },
    { k: 'espacio', l: 'Espacio horizontal disponible (0 = libre)', u: 'cm', t: 'num', def: 0 },
    { k: 'zanca', l: 'Zanca', t: 'sel', def: 'rect-2x6-11', op: opsPerfiles((k, p) => p.tipo === 'monten' || (p.tipo === 'tubo' && p.lado >= 100)), g: 'Perfiles', full: true },
    { k: 'escalon', l: 'Escalón', t: 'sel', def: 'placa', op: [['placa', 'Placa antiderrapante 1/8" con ménsulas'], ['madera', 'Madera / concreto sobre ménsula'], ['rejilla', 'Rejilla Irving']] },
    { k: 'barandal', l: 'Barandal de un lado', t: 'chk', def: true },
  ],
  calc(p) {
    const H = p.altura * 10, W = p.ancho * 10, bl = blondel(H, p.espacio * 10), Pz = PF(p.zanca);
    const zL = Math.hypot(bl.run + bl.h, H) + 100;
    const piezas = [{ nombre: 'Zanca', perfil: p.zanca, largo: Math.round(zL), cant: 2, angulo: Math.round(bl.ang) },
      { nombre: 'Ménsula de escalón', perfil: 'ang-1.5-3/16', largo: Math.round(bl.h - 20), cant: 2 * (bl.n - 1), angulo: 90 },
      { nombre: 'Placa de anclaje 15×15', perfil: 'sol-4-1/4', largo: 150, cant: 4, angulo: 90 }];
    if (p.barandal) { const nP = Math.ceil(zL / 1000) + 1; piezas.push({ nombre: 'Poste de barandal', perfil: 'ptr-1.5-14', largo: 900, cant: nP, angulo: 90 }, { nombre: 'Pasamanos', perfil: 'tub-1.5-16', largo: Math.round(zL + 300), cant: 1, angulo: Math.round(90 - bl.ang) }); }
    const uniones = 4 * (bl.n - 1) + 8 + (p.barandal ? 10 : 0);
    const { corte, cons } = totalesHerreria(piezas, { uniones, perimS: uniones * 0.12 });
    const mats = [...corte.mats];
    const esc = bl.n - 1;
    if (p.escalon === 'placa') { const porHoja = Math.floor(2440 / W) * Math.floor(1220 / (bl.h + 30)) || 1; mats.push(['Placa antiderrapante 1/8" (1.22×2.44)', Math.ceil(esc / porHoja), 'hojas', `${esc} escalones de ${cm(W)}×${cm(bl.h + 30)} cm (con doblez de nariz)`]); }
    if (p.escalon === 'rejilla') mats.push([`Escalón de rejilla ${cm(W)}×${cm(bl.h)} cm`, esc, 'pzas', '']);
    if (p.escalon === 'madera') mats.push([`Huella de madera 1½" ${cm(W)}×${cm(bl.h + 30)} cm`, esc, 'pzas', '']);
    mats.push(['Taquete expansivo ½"', 16, 'pzas', '4 por placa'], ...cons);
    const avisos = [...bl.avisos, ...corte.avisos, { t: `Deja 2.00 m de altura libre sobre cualquier escalón (cuidado con la losa de arriba). El primer y último peralte deben medir igual que los demás con el piso TERMINADO.` }];
    if (bl.ang > 40) avisos.push({ t: `Inclinación de ${fmt(bl.ang, 0)}°: muy empinada para uso diario (ideal 30–37°).` });
    const fs = Math.max(bl.run, H) * .035; let d = '';
    const X0 = 0; for (let i = 0; i < bl.n; i++) { const x = X0 + i * bl.h, y = H - (i + 1) * bl.pe; d += `<polyline points="${x},${y + bl.pe} ${x},${y} ${x + bl.h},${y}" fill="none" stroke="${svgSteelS}" stroke-width="${fs * .25}"/>`; }
    d += SV.line(0, H, bl.run + bl.h, 0, '#7f93a5', Pz.lado * .5);
    d += SV.line(-fs * 2, H, bl.run + bl.h * 2, H, '#999', fs * .2) + SV.line(bl.run, 0, bl.run + bl.h * 2.5, 0, '#999', fs * .2);
    d += SV.cotaV(-fs * 1.8, 0, H, `${cm(H)} cm`, fs) + SV.cotaH(0, bl.run, H + fs * 2, `${cm(bl.run)} cm`, fs) + SV.cotaV(bl.h * .5, H - bl.pe, H, `${cm(bl.pe)}`, fs * .7) + SV.cotaH(0, bl.h, H - bl.pe - fs * .8, `${cm(bl.h)}`, fs * .7);
    return {
      titulo: `${bl.n} peraltes de ${cm(bl.pe)} cm`, avisos,
      kpis: [[bl.n, 'peraltes'], [`${cm(bl.pe)} cm`, 'peralte (alto de escalón)'], [`${cm(bl.h)} cm`, 'huella'], [`${fmt(bl.ang, 1)}°`, 'inclinación'], [`${cm(bl.run)} cm`, 'largo en planta'], [`${cm(2 * bl.pe + bl.h)}`, '2P+H (ideal 61–65)']],
      materiales: mats, dibujos: [{ titulo: 'Perfil de la escalera', svg: SV.wrap(bl.run + bl.h * 2.5, H, d) }],
      cortesHTML: tablaCortesLineal(piezas) + corte.html, cortesTexto: piezas.map(x => `${x.nombre}: ${x.cant} × ${cm(x.largo)} cm`).join('\n'),
      herramientas: [...HERR_BASE, 'Transportador / falsa escuadra', 'Hilo y plomada'],
      pasos: [
        { titulo: 'Confirma alturas', texto: 'Mide de piso terminado a piso terminado. Si falta poner piso, suma su espesor (o los peraltes saldrán disparejos).' },
        { titulo: 'Traza la zanca', texto: `Marca en la zanca los escalones con escuadra: ${cm(bl.pe)} cm de alto por ${cm(bl.h)} cm de huella. Corta las puntas a ${fmt(bl.ang, 0)}° para que asiente en piso y en losa.` },
        { titulo: 'Ménsulas', texto: 'Suelda las ménsulas a cada zanca, niveladas (usa nivel en cada una, no midas desde la zanca).' },
        { titulo: 'Presenta y ancla', texto: 'Para las zancas paralelas con 2 travesaños temporales, ancla abajo y arriba con placas.' },
        { titulo: 'Escalones y barandal', texto: 'Coloca placas antiderrapantes punteadas en 4 lados; luego el barandal.' },
      ],
      problemas: [...PROB_SOLDADURA, { p: 'El primer o último escalón quedó diferente', s: 'Casi siempre es por el espesor del piso terminado. Mide siempre de piso terminado a piso terminado.' }, { p: 'Te pegas en la cabeza', s: 'Revisa la altura libre (2.00 m) antes de cortar la losa o definir el arranque.' }],
    };
  },
});

/* ===================== Techumbre ===================== */
const LAMINAS = { r101: { n: 'Lámina R-101 (pintro / zintro)', util: 1.01 }, r72: { n: 'Lámina R-72', util: 0.72 }, galv: { n: 'Lámina galvanizada acanalada', util: 0.80 }, poli: { n: 'Policarbonato / lámina traslúcida', util: 0.80 } };
registrar({
  id: 'techumbre', oficio: 'herreria', icono: '🏠', nombre: 'Techumbre de lámina', desc: 'Cochera, cobertizo, terraza: largueros + lámina',
  campos: [
    { k: 'caida', l: 'Largo en la dirección del agua', u: 'm', t: 'num', def: 5, g: 'Medidas (en planta)' }, { k: 'ancho', l: 'Ancho', u: 'm', t: 'num', def: 6 },
    { k: 'pend', l: 'Pendiente', u: '%', t: 'num', def: 10 }, { k: 'volado', l: 'Volado al frente', u: 'cm', t: 'num', def: 20 },
    { k: 'lam', l: 'Lámina', t: 'sel', def: 'r101', op: Object.entries(LAMINAS).map(([k, v]) => [k, v.n]), g: 'Lámina', alCambiar: v => ({ util: LAMINAS[v].util }) },
    { k: 'util', l: 'Ancho útil de la lámina', u: 'm', t: 'num', def: 1.01, ayuda: 'Confírmalo con tu proveedor' },
    { k: 'medida', l: 'Largo de lámina', t: 'sel', def: 'medida', op: [['medida', 'Cortada a la medida (una pieza)'], ['3050', '3.05 m'], ['3660', '3.66 m'], ['6100', '6.10 m']] },
    { k: 'larg', l: 'Larguero', t: 'sel', def: 'mon-6-14', op: opsPerfiles((k, p) => p.tipo === 'monten' || (p.tipo === 'tubo' && p.lado >= 50)), g: 'Estructura', full: true },
    { k: 'sepL', l: 'Separación máxima entre largueros', u: 'm', t: 'num', def: 1.2 },
    { k: 'apoyos', l: 'Distancia entre apoyos de los largueros', u: 'm', t: 'num', def: 6, ayuda: 'Muros o vigas sobre los que descansan los largueros' },
    { k: 'canalon', l: 'Canalón y bajada', t: 'chk', def: true },
  ],
  calc(p) {
    const S = p.caida * Math.sqrt(1 + (p.pend / 100) ** 2) + p.volado / 100, A = p.ancho, Lam = LAMINAS[p.lam];
    const cols = Math.ceil(A / p.util);
    let porCol = 1, largoLam = S;
    if (p.medida !== 'medida') { const Lc = +p.medida / 1000; porCol = Math.max(1, Math.ceil((S - 0.2) / (Lc - 0.2))); largoLam = Lc; }
    const nL = Math.ceil(S / p.sepL) + 1;
    const piezas = [{ nombre: 'Larguero', perfil: p.larg, largo: Math.round(A * 1000), cant: nL, angulo: 90 }];
    const { corte, cons } = totalesHerreria(piezas, { uniones: nL * 2, perimS: nL * 2 * .2 });
    const mats = [...corte.mats, [`${Lam.n} de ${p.medida === 'medida' ? fmt(S, 2) + ' m (a la medida)' : fmt(largoLam, 2) + ' m'}`, cols * porCol, 'pzas', `${cols} columnas${porCol > 1 ? ` × ${porCol} con traslape de 20 cm` : ''}`],
      ['Pija autorroscante ¼"×1" con rondana de neopreno', Math.ceil(cols * nL * 3 * 1.1), 'pzas', '3 por lámina en cada larguero'],
      ['Cinta butílica / sellador para traslapes', Math.ceil((cols - 1) * S + (porCol - 1) * A), 'm', '']];
    if (p.canalon) mats.push(['Canalón', fmt(A + 0.2, 1), 'm', ''], ['Bajada pluvial 3"', Math.max(1, Math.ceil(A / 10)), 'pzas', 'Una cada 10 m']);
    mats.push(['Placa de apoyo + taquetes para larguero', nL * 2, 'juegos', 'En cada extremo'], ...cons);
    const avisos = [...corte.avisos];
    if (p.pend < 5) avisos.push({ err: true, t: 'Menos de 5% de pendiente: el agua se encharca y se mete por los traslapes. Usa mínimo 5–10%.' });
    if (p.lam === 'galv' && p.pend < 15) avisos.push({ t: 'La lámina acanalada necesita más pendiente (~15%+) que la R-101 para no filtrar.' });
    const P = PF(p.larg);
    if (P.I) { const q = 50 * 9.81 / 1e6 * p.sepL * 1000, Lap = p.apoyos * 1000; const delta = 5 * q * Lap ** 4 / (384 * 200000 * P.I); if (delta > Lap / 200) avisos.push({ err: true, t: `El ${P.nombre} entre apoyos de ${p.apoyos} m se flexiona ~${fmt(delta, 0)} mm (máx ${fmt(Lap / 200, 0)}). Pon una viga intermedia o usa un perfil más alto.` }); }
    const fs = Math.max(A, S) * 1000 * .03, Wd = A * 1000, Hd = S * 1000; let d = SV.rect(0, 0, Wd, Hd, '#e7ecef', svgSteelS, fs * .05);
    for (let i = 0; i < cols; i++) d += SV.line(i * p.util * 1000, 0, i * p.util * 1000, Hd, '#9aa7b2', fs * .08);
    for (let k = 0; k < nL; k++) { const y = k * Hd / (nL - 1); d += SV.rect(0, y - P.ancho / 2, Wd, P.ancho, '#5d7080', 'none'); }
    d += `<path d="M${Wd / 2} ${Hd * .2} v${Hd * .6} m-${fs} -${fs * 1.5} l${fs} ${fs * 1.5} l${fs} -${fs * 1.5}" stroke="#2a7fd4" stroke-width="${fs * .25}" fill="none"/>` + SV.text(Wd / 2 + fs * 1.5, Hd * .5, 'caída del agua', fs, '#2a7fd4', 'start');
    d += SV.cotaH(0, Wd, -fs * 1.6, `${fmt(A, 2)} m`, fs) + SV.cotaV(-fs * 1.6, 0, Hd, `${fmt(S, 2)} m (con pendiente y volado)`, fs);
    return {
      titulo: `${p.caida}×${p.ancho} m`, avisos,
      kpis: [[fmt(A * S, 1) + ' m²', 'de lámina'], [cols * porCol, 'láminas'], [nL, 'largueros'], [`${fmt(p.caida * p.pend, 0)} cm`, 'desnivel total']],
      materiales: mats, dibujos: [{ titulo: 'Planta del techo', svg: SV.wrap(Wd, Hd, d) }],
      cortesHTML: tablaCortesLineal(piezas) + corte.html,
      herramientas: [...HERR_BASE, 'Atornillador con dado para pija', 'Tijera para lámina o caladora', 'Arnés y línea de vida'],
      pasos: [
        { titulo: 'Da la pendiente', texto: `El lado alto debe quedar ${fmt(p.caida * p.pend, 0)} cm arriba del lado bajo. Marca con nivel de manguera o láser.` },
        { titulo: 'Coloca largueros', texto: `Cada ${fmt(p.sepL, 2)} m como máximo, alineados con hilo. Fíjalos con placas en los extremos.` },
        { titulo: 'Coloca lámina', texto: 'Empieza en el lado contrario al viento dominante, para que los traslapes no levanten. Primera lámina a escuadra con el larguero.' },
        { titulo: 'Atornilla', texto: 'Pija en la cresta (parte alta), nunca en el valle por donde corre el agua. Aprieta hasta que la rondana apenas se aplaste.' },
        { titulo: 'Sella', texto: 'Cinta butílica en traslapes y caballete/tapajuntas contra muro.' },
      ],
      problemas: [{ p: 'Goteras en las pijas', s: 'Pija en el valle o rondana sobre-apretada/rota. Siempre en cresta y con rondana de neopreno nueva.' }, { p: 'La lámina vuela con el viento', s: 'Faltan pijas en los extremos y en el volado: pon pija en cada cresta en la primera y última línea.' }, { p: 'Ruido y condensación', s: 'Usa lámina con aislante (multipanel) o coloca aislante bajo la lámina en zonas de mucho calor.' }],
    };
  },
});

/* ===================== Cortes de perfiles (genérico) ===================== */
registrar({
  id: 'cortes-perfil', oficio: 'herreria', icono: '📏', nombre: 'Cortes de perfiles', desc: 'Cuántos tramos de 6.10 m comprar y cómo cortarlos',
  campos: [
    { k: 'perfil', l: 'Perfil', t: 'sel', def: 'ptr-1-14', op: opTodos, full: true },
    { k: 'piezas', l: 'Piezas', t: 'lista', def: [{ n: 'Larguero', l: 180, c: 2, a: 90 }, { n: 'Pata', l: 90, c: 4, a: 90 }], cols: [{ k: 'n', l: 'Nombre', flex: 2 }, { k: 'l', l: 'Largo cm', t: 'num' }, { k: 'c', l: 'Cant.', t: 'num' }, { k: 'a', l: 'Ángulo', t: 'num' }] },
  ],
  calc(p) {
    const piezas = (p.piezas || []).filter(x => x.l > 0 && x.c > 0).map(x => ({ nombre: x.n || 'Pieza', perfil: p.perfil, largo: x.l * 10, cant: x.c, angulo: x.a || 90 }));
    if (!piezas.length) throw new Error('agrega al menos una pieza');
    const corte = cortarPerfiles(piezas);
    return {
      titulo: PF(p.perfil).nombre, avisos: corte.avisos,
      kpis: [[corte.mats[0][1], 'tramos'], [`${fmt(corte.kg, 1)} kg`, 'peso'], [corte.cortes, 'cortes']],
      materiales: corte.mats, cortesHTML: tablaCortesLineal(piezas) + corte.html,
      cortesTexto: corte.mats.map(m => m.join(' ')).join('\n'),
      herramientas: ['Cortadora de disco 14" o esmeriladora', 'Escuadra', 'Tope para cortes repetidos'],
      pasos: [{ titulo: 'Despunta', texto: `Corta ${AJ.despunte / 10} cm de la punta del tramo: suele venir chueca o golpeada.` }, { titulo: 'Corta largos primero', texto: 'Sigue el diagrama tramo por tramo; los sobrantes grandes guárdalos marcados con su medida.' }, { titulo: 'Cortes a 45°', texto: 'En cortes a inglete, la medida es por el lado largo (exterior). Marca la dirección del corte para no invertirlo.' }],
      problemas: [{ p: 'Las piezas salen cortas', s: 'No se contó el grueso del disco: corta por fuera de la raya (del lado del sobrante).' }],
    };
  },
});
