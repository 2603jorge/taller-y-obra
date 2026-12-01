'use strict';
/* =========================================================================
   MEDICIÓN: AR estabilizado (cinta y nivel láser), nivel de burbuja,
   foto con referencia (con lupa, zoom, puntos arrastrables, enderezado),
   regla en pantalla y dibujo de muebles.
   ========================================================================= */
const MED = {};

/* --------------- historial y "usar medida" --------------- */
MED.registrar = (mm, fuente) => { const H = LS.get('medidas', []); H.unshift({ mm: Math.round(mm), fuente, f: Date.now() }); LS.set('medidas', H.slice(0, 15)); };
MED.historial = () => {
  const H = LS.get('medidas', []); $('#m-hist-card').hidden = !H.length;
  $('#m-hist').innerHTML = H.map(m => `<div class="proj"><div><b>${cm(m.mm)} cm</b> <small>${esc(m.fuente)} · ${new Date(m.f).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}</small></div><div class="chips">${MED.chips(m.mm)}</div></div>`).join('');
  MED.enlazar($('#m-hist'));
};
MED.chips = mm => {
  const out = [];
  if (ACT.calc) ACT.calc.campos.filter(c => c.t === 'num' && (c.u === 'cm' || c.u === 'm')).slice(0, 4).forEach(c => out.push(`<button class="sm" data-usar="${c.k}" data-mm="${mm}">→ ${esc(c.l.split(' ')[0])}</button>`));
  out.push(`<button class="sm" data-copiar="${mm}">Copiar</button>`);
  return out.join('');
};
MED.enlazar = root => {
  root.querySelectorAll('[data-usar]').forEach(b => b.onclick = () => {
    const c = ACT.calc.campos.find(x => x.k === b.dataset.usar); const mm = +b.dataset.mm; const v = c.u === 'm' ? r2(mm / 1000) : cm(mm);
    ACT.params[c.k] = v; const el = $('#p-' + c.k); if (el) el.value = v; toast(`${c.l} = ${v} ${c.u}`);
  });
  root.querySelectorAll('[data-copiar]').forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(String(cm(+b.dataset.copiar))); toast('Copiado'); } catch (e) {} });
};
function avisoMedir(t) { $('#m-msg').innerHTML = `<div class="aviso err">${esc(t)}</div>`; $('#m-msg').scrollIntoView({ behavior: 'smooth', block: 'center' }); }

/* =========================================================================
   AR (WebXR): cinta métrica estabilizada y nivel láser virtual
   ========================================================================= */
const AR = { session: null, modo: 'cinta', A: null, u: null, buf: [], f: null, dBuf: [], lastVib: 0, eje: '' };
const v3 = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len: a => Math.hypot(a[0], a[1], a[2]), norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] };
const mediana = arr => { const s = [...arr].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
function filtrarPunto(p) {
  // mediana de las últimas lecturas + promedio exponencial: quita saltos y temblor
  AR.buf.push(p); if (AR.buf.length > 15) AR.buf.shift();
  const m = [0, 1, 2].map(i => mediana(AR.buf.map(q => q[i])));
  AR.f = AR.f ? AR.f.map((v, i) => v + (m[i] - v) * 0.35) : m;
  const sd = Math.sqrt(AR.buf.reduce((a, q) => a + v3.dot(v3.sub(q, m), v3.sub(q, m)), 0) / AR.buf.length) * 1000; // mm
  AR.sd = sd; return AR.f;
}
async function iniciarAR(modo) {
  AR.modo = modo;
  let ok = false; try { ok = !!navigator.xr && await navigator.xr.isSessionSupported('immersive-ar'); } catch (e) {}
  if (!ok) { avisoMedir('Este teléfono o navegador no tiene realidad aumentada (WebXR). Necesitas Android con Chrome y "Servicios de Google Play para RA". Mientras, usa "Medir sobre una foto" o el nivel de burbuja: funcionan en cualquier teléfono.'); return; }
  const ov = $('#ar-overlay'); ov.classList.add('on');
  $('#ar-target-row').hidden = modo !== 'cinta'; $('#ar-b').hidden = modo !== 'cinta'; $('#ar-imant').parentElement.hidden = modo !== 'cinta';
  AR.esq = [];
  $('#ar-a').textContent = modo === 'cinta' ? '1 · Fijar inicio' : modo === 'laser' ? '1 · Fijar altura' : 'Fijar esquina 1/4';
  $('#ar-paso').textContent = modo === 'cinta' ? 'Pon el círculo en el borde de la pieza' : modo === 'laser' ? 'Pon el círculo en la altura de referencia' : 'Esquina 1: ABAJO a la IZQUIERDA del marco';
  try {
    const session = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test', 'local'], optionalFeatures: ['dom-overlay'], domOverlay: { root: ov } });
    Object.assign(AR, { session, A: null, u: null, buf: [], f: null, dBuf: [], eje: '' });
    const gl = document.createElement('canvas').getContext('webgl', { xrCompatible: true });
    session.updateRenderState({ baseLayer: new XRWebGLLayer(session, gl) });
    const local = await session.requestReferenceSpace('local'), viewer = await session.requestReferenceSpace('viewer');
    const hts = await session.requestHitTestSource({ space: viewer });
    const cv = $('#ar-cv'), ctx = cv.getContext('2d');
    const fit = () => { const dpr = devicePixelRatio || 1; cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    fit(); addEventListener('resize', fit);
    session.addEventListener('end', () => { AR.session = null; ov.classList.remove('on'); removeEventListener('resize', fit); try { hts.cancel(); } catch (e) {} MED.historial(); });
    const onFrame = (t, frame) => {
      session.requestAnimationFrame(onFrame);
      const layer = session.renderState.baseLayer; gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const pose = frame.getViewerPose(local); ctx.clearRect(0, 0, innerWidth, innerHeight); if (!pose) return;
      const view = pose.views[0], P = view.projectionMatrix, V = view.transform.inverse.matrix; const cp = view.transform.position; AR.cam = [cp.x, cp.y, cp.z];
      const proj = q => { const a = mul4(V, [q[0], q[1], q[2], 1]), c = mul4(P, a); if (c[3] <= 0) return null; return [(c[0] / c[3] * .5 + .5) * innerWidth, (1 - (c[1] / c[3] * .5 + .5)) * innerHeight]; };
      const hits = frame.getHitTestResults(hts);
      if (hits.length) { const q = hits[0].getPose(local).transform.position; filtrarPunto([q.x, q.y, q.z]); } else { AR.buf = []; AR.f = null; }
      dibujarAR(ctx, proj);
    };
    session.requestAnimationFrame(onFrame);
  } catch (e) { ov.classList.remove('on'); avisoMedir('No se pudo iniciar la cámara AR: ' + e.message); }
}
function mul4(m, v) { const r = [0, 0, 0, 0]; for (let i = 0; i < 4; i++) r[i] = m[i] * v[0] + m[4 + i] * v[1] + m[8 + i] * v[2] + m[12 + i] * v[3]; return r; }
function confianza() {
  if (!AR.f) return 0; const dist = AR.cam ? v3.len(v3.sub(AR.f, AR.cam)) : 1;
  let c = 1 - Math.min(1, (AR.sd || 10) / 8); if (dist > 1.5) c *= 0.6; if (AR.buf.length < 8) c *= 0.5; return Math.max(0, c);
}
function dibujarAR(ctx, proj) {
  const read = $('#ar-read'), conf = confianza(), bar = $('#ar-conf');
  bar.style.width = Math.round(conf * 100) + '%'; bar.style.background = conf > .7 ? '#5be37f' : conf > .4 ? '#f2b705' : '#e74c3c';
  read.classList.remove('ok');
  const cur = AR.f ? proj(AR.f) : null;
  // retícula fija al centro + punto filtrado
  const cx = innerWidth / 2, cy = innerHeight / 2;
  ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 16, 0, 7); ctx.moveTo(cx - 26, cy); ctx.lineTo(cx - 8, cy); ctx.moveTo(cx + 8, cy); ctx.lineTo(cx + 26, cy); ctx.moveTo(cx, cy - 26); ctx.lineTo(cx, cy - 8); ctx.moveTo(cx, cy + 8); ctx.lineTo(cx, cy + 26); ctx.stroke();
  if (cur) { ctx.fillStyle = '#ff7043'; ctx.beginPath(); ctx.arc(cur[0], cur[1], 4, 0, 7); ctx.fill(); }
  if (AR.modo === 'escuadra') return dibujarEscuadraAR(ctx, proj, read, conf);
  if (!AR.A) { read.innerHTML = AR.f ? `Superficie detectada<small>${conf > .6 ? 'Estable. Toca "Fijar".' : 'Detén el teléfono un momento…'}</small>` : '—<small>Mueve el teléfono despacio sobre la superficie (necesita textura y luz)</small>'; return; }
  const a = proj(AR.A); if (a) { ctx.fillStyle = '#4fc3f7'; ctx.beginPath(); ctx.arc(a[0], a[1], 8, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
  if (AR.modo === 'laser') return dibujarLaser(ctx, proj, read, conf);
  const T = (parseFloat($('#ar-target').value) || 0) * 10;
  let d = null, lat = 0;
  if (AR.u) {
    const along = mm => v3.add(AR.A, v3.mul(AR.u, mm / 1000));
    if (AR.f) { const w = v3.sub(AR.f, AR.A); d = v3.dot(w, AR.u) * 1000; lat = v3.len(v3.sub(w, v3.mul(AR.u, d / 1000))) * 1000; }
    const maxL = Math.max(T + 100, (d || 0) + 200, 400);
    // haz "láser" recto
    const p0 = proj(AR.A), p1 = proj(along(maxL));
    if (p0 && p1) {
      ctx.strokeStyle = 'rgba(255,40,40,.35)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(...p0); ctx.lineTo(...p1); ctx.stroke();
      ctx.strokeStyle = '#ff3b30'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(...p0); ctx.lineTo(...p1); ctx.stroke();
      for (let k = 10; k <= maxL; k += 10) {
        const q = proj(along(k)), q2 = proj(along(k + 1)); if (!q || !q2) continue;
        const dx = q2[0] - q[0], dy = q2[1] - q[1], n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n;
        const L = k % 100 === 0 ? 18 : k % 50 === 0 ? 12 : 6;
        ctx.strokeStyle = '#ffe066'; ctx.lineWidth = k % 100 === 0 ? 2.5 : 1.3; ctx.beginPath(); ctx.moveTo(q[0] - nx * L, q[1] - ny * L); ctx.lineTo(q[0] + nx * L, q[1] + ny * L); ctx.stroke();
        if (k % 100 === 0) { ctx.fillStyle = '#fff'; ctx.font = 'bold 14px system-ui'; ctx.fillText(k / 10, q[0] + nx * 22 - 8, q[1] + ny * 22 + 5); }
      }
      // proyección del punto actual sobre la línea
      if (d !== null) { const pp = proj(along(d)); if (pp) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(pp[0], pp[1], 5, 0, 7); ctx.fill(); } }
      if (T > 0) {
        const pt = proj(along(T)), cerca = d !== null && Math.abs(d - T) <= 2 && conf > .5;
        if (pt) { ctx.strokeStyle = cerca ? '#5be37f' : '#ff5252'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(pt[0], pt[1], 13, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(pt[0] - 26, pt[1]); ctx.lineTo(pt[0] + 26, pt[1]); ctx.moveTo(pt[0], pt[1] - 26); ctx.lineTo(pt[0], pt[1] + 26); ctx.stroke(); }
      }
    }
  } else if (AR.f) d = v3.len(v3.sub(AR.f, AR.A)) * 1000;
  if (d === null) { read.innerHTML = '…<small>Sin superficie bajo el círculo</small>'; return; }
  AR.dBuf.push(d); if (AR.dBuf.length > 20) AR.dBuf.shift();
  const ds = mediana(AR.dBuf); AR.ultima = ds;
  const eje = AR.eje ? ` · ${AR.eje}` : '';
  const fuera = AR.u && lat > 30 ? ' · ⚠ te saliste de la línea' : '';
  if (T > 0 && AR.u) {
    const falta = T - ds;
    if (Math.abs(falta) <= 2 && conf > .5) { read.classList.add('ok'); read.innerHTML = `${cm(ds)} cm ✓<small>¡Aquí! Marca con el lápiz en el círculo verde${eje}</small>`; if (Date.now() - AR.lastVib > 700) { navigator.vibrate && navigator.vibrate(90); AR.lastVib = Date.now(); } }
    else read.innerHTML = `${cm(ds)} cm<small>${falta > 0 ? 'avanza' : 'regresa'} ${cm(Math.abs(falta))} cm${eje}${fuera}</small>`;
  } else read.innerHTML = `${cm(ds)} cm<small>${AR.u ? 'sobre la línea fija' : 'en línea recta desde el inicio'}${eje}${fuera} · ±${conf > .7 ? '0.5' : '1'} cm</small>`;
  if (AR.modo === 'cinta' && (!AR.chipT || Date.now() - AR.chipT > 1200)) { $('#ar-usar').innerHTML = MED.chips(Math.round(ds)); MED.enlazar($('#ar-usar')); AR.chipT = Date.now(); }
}
const NOM_ESQ = ['abajo-izquierda', 'abajo-derecha', 'arriba-derecha', 'arriba-izquierda'];
function analizarEscuadra(P) {
  const ang = P.map((q, i) => { const a = v3.sub(P[(i + 3) % 4], q), b = v3.sub(P[(i + 1) % 4], q); return Math.acos(Math.max(-1, Math.min(1, v3.dot(a, b) / (v3.len(a) * v3.len(b))))) * 180 / Math.PI; });
  const lados = P.map((q, i) => v3.len(v3.sub(P[(i + 1) % 4], q)) * 1000);
  const d1 = v3.len(v3.sub(P[2], P[0])) * 1000, d2 = v3.len(v3.sub(P[3], P[1])) * 1000;
  return { ang, lados, d1, d2 };
}
function dibujarEscuadraAR(ctx, proj, read, conf) {
  const P = AR.esq, pts = P.map(proj);
  const tmp = AR.f && P.length < 4 ? [...pts, proj(AR.f)] : pts;
  ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3; ctx.beginPath(); tmp.forEach((q, i) => q && (i ? ctx.lineTo(...q) : ctx.moveTo(...q))); if (P.length === 4) ctx.closePath(); ctx.stroke();
  pts.forEach((q, i) => { if (!q) return; ctx.fillStyle = '#4fc3f7'; ctx.beginPath(); ctx.arc(q[0], q[1], 8, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold 14px system-ui'; ctx.fillText(String(i + 1), q[0] + 10, q[1] - 10); });
  if (P.length < 4) { read.innerHTML = `Esquina ${P.length + 1} de 4<small>${NOM_ESQ[P.length]} · ${conf > .6 ? 'estable, toca Fijar' : 'quédate quieto un momento'}</small>`; return; }
  const R = AR.escRes || (AR.escRes = analizarEscuadra(P));
  R.ang.forEach((a, i) => { const q = pts[i]; if (!q) return; const ok = Math.abs(a - 90) <= 1; ctx.font = 'bold 16px system-ui'; const t = `${fmt(a, 1)}°`, w = ctx.measureText(t).width + 12; ctx.fillStyle = ok ? 'rgba(47,143,78,.9)' : 'rgba(192,57,43,.9)'; ctx.fillRect(q[0] - w / 2, q[1] + 14, w, 24); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(t, q[0], q[1] + 31); ctx.textAlign = 'left'; });
  const peor = R.ang.reduce((m, a, i) => Math.abs(a - 90) > Math.abs(R.ang[m] - 90) ? i : m, 0), dif = R.d1 - R.d2;
  const ok = Math.abs(R.ang[peor] - 90) <= 1 && Math.abs(dif) <= 10;
  read.classList.toggle('ok', ok);
  read.innerHTML = ok ? `A escuadra ✓<small>Esquinas entre ${fmt(Math.min(...R.ang), 1)}° y ${fmt(Math.max(...R.ang), 1)}° · diagonales ${cm(R.d1)} y ${cm(R.d2)} cm. Confirma con flexómetro (±1°).</small>`
    : `Fuera de escuadra<small>Esquina ${peor + 1} (${NOM_ESQ[peor]}) a ${fmt(R.ang[peor], 1)}° · diagonal ${Math.abs(dif) > 0 ? (dif > 0 ? '1→3' : '2→4') : ''} ${cm(Math.abs(dif))} cm más larga: empuja esas esquinas hacia adentro. Toca "Ver cómo corregir".</small>`;
}
function dibujarLaser(ctx, proj, read, conf) {
  if (!AR.f || !AR.cam) { read.innerHTML = '…<small>Apunta a una pared</small>'; return; }
  const dy = (AR.f[1] - AR.A[1]) * 1000;
  // punto a la altura de referencia sobre la misma vertical del círculo
  const P = [AR.f[0], AR.A[1], AR.f[2]], ver = v3.sub(P, AR.cam); const h = v3.norm(v3.cross([0, 1, 0], ver));
  const a = proj(v3.add(P, v3.mul(h, -0.6))), b = proj(v3.add(P, v3.mul(h, 0.6))), pp = proj(P);
  if (a && b) { ctx.strokeStyle = 'rgba(255,40,40,.4)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); ctx.strokeStyle = '#ff3b30'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); }
  const ok = Math.abs(dy) <= 3 && conf > .5;
  if (pp) { ctx.strokeStyle = ok ? '#5be37f' : '#ffe066'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(pp[0], pp[1], 10, 0, 7); ctx.stroke(); }
  if (ok) { read.classList.add('ok'); read.innerHTML = `Al nivel ✓<small>Marca aquí: misma altura que tu referencia</small>`; if (Date.now() - AR.lastVib > 700) { navigator.vibrate && navigator.vibrate(90); AR.lastVib = Date.now(); } }
  else read.innerHTML = `${dy > 0 ? 'Baja' : 'Sube'} ${cm(Math.abs(dy))} cm<small>La línea roja marca la altura de referencia en esta pared</small>`;
}
function initAR() {
  $('#m-ar').onclick = () => iniciarAR('cinta');
  $('#m-laser').onclick = () => iniciarAR('laser');
  $('#ar-salir').onclick = () => AR.session && AR.session.end();
  $('#m-esc').onclick = () => iniciarAR('escuadra');
  $('#ar-a').onclick = () => {
    if (!AR.f || AR.buf.length < 5) { toast('Aún no detecto la superficie: mueve despacio y luego quédate quieto'); return; }
    if (AR.modo === 'escuadra') {
      if (AR.esq.length >= 4) return;
      AR.esq.push([0, 1, 2].map(i => mediana(AR.buf.map(q => q[i])))); AR.escRes = null; navigator.vibrate && navigator.vibrate(40);
      const n = AR.esq.length;
      if (n < 4) { $('#ar-a').textContent = `Fijar esquina ${n + 1}/4`; $('#ar-paso').textContent = `Esquina ${n + 1}: ${NOM_ESQ[n].toUpperCase()}`; }
      else {
        const R = AR.escRes = analizarEscuadra(AR.esq); $('#ar-a').textContent = 'Listo'; $('#ar-paso').textContent = 'Resultado de escuadra';
        $('#ar-usar').innerHTML = '<button class="sm" id="ar-ver-esc">📐 Ver cómo corregir</button>';
        $('#ar-ver-esc').onclick = () => { const a = (R.lados[0] + R.lados[2]) / 2, h = (R.lados[1] + R.lados[3]) / 2; AR.session && AR.session.end(); abrirCalc('escuadrar', { ancho: cm(a), alto: cm(h), d1: cm(R.d1), d2: cm(R.d2), arriba: cm(R.lados[2]), abajo: cm(R.lados[0]), der: cm(R.lados[1]), izq: cm(R.lados[3]) }); };
      }
      return;
    }
    AR.A = [0, 1, 2].map(i => mediana(AR.buf.map(q => q[i]))); AR.u = null; AR.dBuf = []; AR.eje = '';
    $('#ar-paso').textContent = AR.modo === 'cinta' ? 'Inicio fijado. Apunta más adelante sobre la pieza y fija la línea' : 'Altura fijada. Apunta a otra pared';
    navigator.vibrate && navigator.vibrate(40);
  };
  $('#ar-b').onclick = () => {
    if (!AR.A || !AR.f) { toast('Primero fija el inicio'); return; }
    let d = v3.sub(AR.f, AR.A); if (v3.len(d) < 0.04) { toast('Apunta al menos 4 cm más adelante'); return; }
    let u = v3.norm(d); AR.eje = '';
    if ($('#ar-imant').checked) {
      const s = Math.abs(u[1]);
      if (s < Math.sin(7 * Math.PI / 180)) { u = v3.norm([u[0], 0, u[2]]); AR.eje = 'a nivel'; }
      else if (s > Math.cos(7 * Math.PI / 180)) { u = [0, Math.sign(u[1]), 0]; AR.eje = 'a plomo'; }
    }
    AR.u = u; AR.dBuf = []; $('#ar-paso').textContent = 'Línea fija. Sigue la línea roja: el temblor de lado no cambia la medida';
    navigator.vibrate && navigator.vibrate(40);
  };
  $('#ar-cap').onclick = () => { if (AR.modo === 'escuadra' || AR.ultima == null) return; MED.registrar(AR.ultima, AR.modo === 'cinta' ? 'cámara AR' : 'nivel láser'); toast(`Capturado: ${cm(AR.ultima)} cm (promedio)`); };
  $('#ar-reset').onclick = () => { AR.A = AR.u = null; AR.dBuf = []; AR.esq = []; AR.escRes = null; if (AR.modo === 'escuadra') { $('#ar-a').textContent = 'Fijar esquina 1/4'; $('#ar-paso').textContent = 'Esquina 1: ABAJO a la IZQUIERDA del marco'; $('#ar-usar').innerHTML = ''; return; } $('#ar-paso').textContent = 'Pon el círculo en el borde de la pieza'; $('#ar-usar').innerHTML = ''; };
  $('#ar-overlay').addEventListener('beforexrselect', e => e.preventDefault());
}

/* =========================================================================
   NIVEL DE BURBUJA / PLOMADA / INCLINÓMETRO (sensores, sin cámara)
   ========================================================================= */
const NV = { modo: 'plano', ref: null, g: null, hold: false, off: LS.get('nivelOff', { x: 0, y: 0, c: 0 }), cal: null, lastVib: 0 };
function initNivel() {
  const cv = $('#nivel-cv'), ctx = cv.getContext('2d');
  $('#m-nivel').onclick = async () => {
    try { if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) await DeviceMotionEvent.requestPermission(); } catch (e) {}
    $('#nivel-panel').classList.add('on'); NV.g = null; addEventListener('devicemotion', onMotion); setTimeout(pintar, 50);
    setTimeout(() => { if (!NV.g) $('#nivel-ayuda').textContent = 'No llegan datos del sensor. Abre la app instalada en el teléfono (no funciona en computadora ni dentro de vista previa).'; }, 1500);
  };
  $('#nivel-cerrar').onclick = () => { $('#nivel-panel').classList.remove('on'); removeEventListener('devicemotion', onMotion); };
  const AYUDA_NV = { plano: 'Pon el teléfono acostado sobre la superficie.', canto: 'Apoya el canto largo del teléfono contra la pieza (horizontal para nivel, vertical para plomo).', angulo: 'Apoya el canto del teléfono en la primera pieza y toca "Fijar pieza 1". Luego apóyalo en la segunda pieza (en el mismo plano): te digo el ángulo entre las dos. Para escuadra debe dar 90°.' };
  $$('#nivel-modo button').forEach(b => b.onclick = () => { NV.modo = b.dataset.m; NV.ref = null; $$('#nivel-modo button').forEach(x => x.classList.toggle('on', x === b)); $('#nivel-ayuda').textContent = AYUDA_NV[NV.modo]; $('#nivel-p1').hidden = NV.modo !== 'angulo'; $('#nivel-p1').textContent = 'Fijar pieza 1'; });
  $('#nivel-p1').onclick = () => { const r = lectura(false); if (!r) return; NV.ref = r.raw; $('#nivel-p1').textContent = 'Volver a fijar pieza 1'; navigator.vibrate && navigator.vibrate(40); toast('Pieza 1 fijada: apoya el teléfono en la pieza 2'); };
  $('#nivel-hold').onclick = () => { NV.hold = !NV.hold; $('#nivel-hold').textContent = NV.hold ? 'Soltar' : 'Congelar'; };
  $('#nivel-cero').onclick = () => {
    const r = lectura(true); if (!r) return;
    if (!NV.cal) { NV.cal = r; $('#nivel-cero').textContent = 'Gíralo 180° y toca otra vez'; return; }
    if (NV.modo === 'plano') { NV.off.x = (NV.cal.x + r.x) / 2; NV.off.y = (NV.cal.y + r.y) / 2; } else NV.off.c = (NV.cal.c + r.c) / 2;
    NV.cal = null; LS.set('nivelOff', NV.off); $('#nivel-cero').textContent = 'Calibrar cero'; toast('Nivel calibrado');
  };
  function onMotion(e) {
    const a = e.accelerationIncludingGravity; if (!a || a.x == null) return;
    const g = [a.x, a.y, a.z]; NV.g = NV.g ? NV.g.map((v, i) => v + (g[i] - v) * 0.12) : g;   // filtro contra temblor
    if (!NV.raf) NV.raf = requestAnimationFrame(() => { NV.raf = 0; pintar(); });
  }
  function lectura(cruda) {
    if (!NV.g) return null; const [x, y, z] = NV.g, D = 180 / Math.PI;
    const r = { x: Math.atan2(x, Math.hypot(y, z)) * D, y: Math.atan2(y, Math.hypot(x, z)) * D, c: Math.atan2(x, y) * D };
    if (cruda) return r;
    let c = r.c - NV.off.c; const k = Math.round(c / 90); const dev = c - k * 90;
    return { x: r.x - NV.off.x, y: r.y - NV.off.y, c: dev, raw: c, eje: Math.abs(k) % 2 ? 'nivel' : 'plomo' };
  }
  function pintar() {
    if (!$('#nivel-panel').classList.contains('on')) return;
    const r0 = cv.getBoundingClientRect(), dpr = devicePixelRatio || 1; if (cv.width !== Math.round(r0.width * dpr)) { cv.width = r0.width * dpr; cv.height = r0.height * dpr; } ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = r0.width, H = r0.height; ctx.fillStyle = '#111'; ctx.fillRect(0, 0, W, H);
    if (!NV.hold) NV.r = lectura(false); const r = NV.r; if (!r) return;
    const L = $('#nivel-lect'); let ang, ok;
    if (NV.modo === 'plano') {
      const R = Math.min(W, H) * .38, cx = W / 2, cy = H / 2;
      ang = Math.hypot(r.x, r.y); ok = ang < 0.3;
      ctx.strokeStyle = '#444'; ctx.lineWidth = 2; for (const k of [1, .5, .15]) { ctx.beginPath(); ctx.arc(cx, cy, R * k, 0, 7); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.stroke();
      const s = R / 10, bx = cx - Math.max(-10, Math.min(10, r.x)) * s, by = cy + Math.max(-10, Math.min(10, r.y)) * s;
      ctx.fillStyle = ok ? 'rgba(91,227,127,.85)' : 'rgba(242,183,5,.85)'; ctx.beginPath(); ctx.arc(bx, by, R * .13, 0, 7); ctx.fill();
      L.innerHTML = `${fmt(ang, 1)}°<small>lado a lado ${fmt(r.x, 1)}° · frente/atrás ${fmt(r.y, 1)}° · ${fmt(Math.tan(ang * Math.PI / 180) * 1000, 1)} mm por metro</small>`;
    } else if (NV.modo === 'angulo') {
      const cx = W / 2, cy = H * .55, R = Math.min(W, H) * .35;
      if (NV.ref === null) {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(r.raw * Math.PI / 180); ctx.strokeStyle = '#f2b705'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-R, 0); ctx.lineTo(R, 0); ctx.stroke(); ctx.restore();
        L.innerHTML = `Pieza 1<small>Apoya el teléfono en la primera pieza y toca "Fijar pieza 1"</small>`; L.classList.remove('ok'); return;
      }
      let d = r.raw - NV.ref; while (d > 180) d -= 360; while (d < -180) d += 360; const a = Math.abs(d), err = a - 90;
      ok = Math.abs(err) <= 0.3;
      ctx.lineWidth = 6; ctx.strokeStyle = '#4fc3f7'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + R, cy); ctx.stroke();
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(-d * Math.PI / 180); ctx.strokeStyle = ok ? '#5be37f' : '#f2b705'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R, 0); ctx.stroke(); ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R * .3, 0, -d * Math.PI / 180, d > 0); ctx.stroke();
      L.innerHTML = `${fmt(a, 1)}°<small>${ok ? '✓ A escuadra (90°)' : Math.abs(err) < 15 ? `${err > 0 ? 'abierto' : 'cerrado'} ${fmt(Math.abs(err), 1)}° respecto a 90° · ${fmt(Math.tan(Math.abs(err) * Math.PI / 180) * 1000, 1)} mm por metro` : 'ángulo entre la pieza 1 y la pieza 2'}</small>`;
      L.classList.toggle('ok', ok);
      if (ok && Date.now() - NV.lastVib > 1500) { navigator.vibrate && navigator.vibrate(60); NV.lastVib = Date.now(); }
      return;
    } else {
      ang = Math.abs(r.c); ok = ang < 0.2;
      const cy = H / 2, w = W * .85, x0 = (W - w) / 2, hV = 70;
      ctx.fillStyle = '#1f2a1f'; ctx.strokeStyle = '#7a7'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x0, cy - hV / 2, w, hV, hV / 2) : ctx.rect(x0, cy - hV / 2, w, hV); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ccc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(W / 2 - 40, cy - hV / 2); ctx.lineTo(W / 2 - 40, cy + hV / 2); ctx.moveTo(W / 2 + 40, cy - hV / 2); ctx.lineTo(W / 2 + 40, cy + hV / 2); ctx.stroke();
      const bx = W / 2 + Math.max(-1, Math.min(1, r.c / 5)) * (w / 2 - 40);
      ctx.fillStyle = ok ? 'rgba(91,227,127,.9)' : 'rgba(242,183,5,.9)'; ctx.beginPath(); ctx.ellipse(bx, cy, 36, 24, 0, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(W / 2, cy + 120); ctx.rotate(r.c * Math.PI / 180); ctx.strokeStyle = '#ff3b30'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-W * .4, 0); ctx.lineTo(W * .4, 0); ctx.stroke(); ctx.restore();
      const mm = Math.tan(ang * Math.PI / 180) * 1000;
      L.innerHTML = `${fmt(r.c, 2)}°<small>${r.eje === 'plomo' ? 'Plomo' : 'Nivel'} · ${fmt(mm, 1)} mm por metro · ${fmt(Math.tan(ang * Math.PI / 180) * 100, 2)}%</small>`;
    }
    L.classList.toggle('ok', ok);
    if (ok && Date.now() - NV.lastVib > 1500) { navigator.vibrate && navigator.vibrate(60); NV.lastVib = Date.now(); }
  }
}

/* =========================================================================
   MEDIR SOBRE FOTO (referencia rectangular u otra medida conocida)
   ========================================================================= */
const RF = { img: null, pts: [], view: { s: 1, ox: 0, oy: 0 }, drag: -1, toques: new Map(), cb: null };
function homografia(src, dst) {
  const A = [], b = [];
  for (let i = 0; i < 4; i++) { const [x, y] = src[i], [u, v] = dst[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v); }
  const n = 8, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; if (Math.abs(M[p][c]) < 1e-12) return null; [M[c], M[p]] = [M[p], M[c]]; for (let r = 0; r < n; r++) { if (r === c) continue; const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; } }
  return [...M.map((r, i) => r[n] / r[i]), 1];
}
const aplicarH = (H, [x, y]) => { const w = H[6] * x + H[7] * y + H[8]; return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w]; };
function initRef() {
  const cv = $('#ref-cv'), ctx = cv.getContext('2d');
  MED.abrirFoto = (img, cb) => { RF.img = img; RF.pts = []; RF.cb = cb || null; $('#ref-listo').hidden = !cb; $('#ref-panel').classList.add('on'); setTimeout(ajustar, 60); };
  $('#m-ref').onclick = () => { RF.cb = null; $('#ref-listo').hidden = true; $('#ref-panel').classList.add('on'); setTimeout(() => { ajustar(); if (!RF.img) $('#ref-file').click(); }, 60); };
  $('#ref-cerrar').onclick = () => $('#ref-panel').classList.remove('on');
  $('#ref-foto').onclick = () => $('#ref-file').click();
  $('#ref-file').onchange = e => { const f = e.target.files[0]; if (!f) return; cargarImagen(f, img => { RF.img = img; RF.pts = []; ajustar(); }); e.target.value = ''; };
  $('#ref-undo').onclick = () => { RF.pts.pop(); act(); };
  $('#ref-reset').onclick = () => { RF.pts = []; act(); };
  $('#ref-tipo').onchange = () => { RF.pts = []; act(); };
  $('#ref-modo').onchange = () => { RF.pts = RF.pts.slice(0, nRef()); act(); };
  $('#ref-conocida').oninput = act; $('#ref-trazar').oninput = act;
  $('#ref-listo').onclick = () => { if (RF.cb) RF.cb(resumen()); $('#ref-panel').classList.remove('on'); };
  addEventListener('resize', () => { if ($('#ref-panel').classList.contains('on')) ajustar(); });
  const P = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const aImg = ([sx, sy]) => [(sx - RF.view.ox) / RF.view.s, (sy - RF.view.oy) / RF.view.s];
  const aPant = ([x, y]) => [RF.view.ox + x * RF.view.s, RF.view.oy + y * RF.view.s];
  cv.addEventListener('pointerdown', e => {
    if (!RF.img) return; cv.setPointerCapture(e.pointerId); RF.toques.set(e.pointerId, P(e));
    if (RF.toques.size === 2) { RF.pinch = { d: dist2(), s: RF.view.s, ox: RF.view.ox, oy: RF.view.oy, c: centro() }; RF.lupa = null; RF.drag = -1; return; }
    const p = P(e); RF.drag = -1;
    RF.pts.forEach((q, i) => { const s = aPant(q); if (Math.hypot(s[0] - p[0], s[1] - p[1]) < 26) RF.drag = i; });
    RF.lupa = p; RF.t0 = Date.now(); pintar();
  });
  cv.addEventListener('pointermove', e => {
    if (!RF.toques.has(e.pointerId)) return; RF.toques.set(e.pointerId, P(e));
    if (RF.pinch && RF.toques.size === 2) { const k = dist2() / RF.pinch.d, c = centro(); const s = Math.max(.2, Math.min(12, RF.pinch.s * k)); RF.view.ox = c[0] - (RF.pinch.c[0] - RF.pinch.ox) * s / RF.pinch.s; RF.view.oy = c[1] - (RF.pinch.c[1] - RF.pinch.oy) * s / RF.pinch.s; RF.view.s = s; pintar(); return; }
    RF.lupa = P(e); if (RF.drag >= 0) { RF.pts[RF.drag] = enderezar(RF.drag, aImg([RF.lupa[0], RF.lupa[1] - 50])); act(false); } pintar();
  });
  const fin = e => {
    const was = RF.toques.size; RF.toques.delete(e.pointerId);
    if (RF.pinch) { if (RF.toques.size === 0) RF.pinch = null; return; }
    if (!RF.lupa || was !== 1) return; const p = RF.lupa; RF.lupa = null;
    if (RF.drag >= 0) { RF.drag = -1; act(); return; }
    const q = aImg([p[0], p[1] - 50]);
    if (q[0] < 0 || q[1] < 0 || q[0] > RF.img.width || q[1] > RF.img.height) { pintar(); return; }
    if ($('#ref-modo').value === 'trazar' && RF.pts.length >= nRef() + 2) RF.pts = RF.pts.slice(0, nRef());
    RF.pts.push(enderezar(RF.pts.length, q)); navigator.vibrate && navigator.vibrate(20); act();
  };
  cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
  cv.addEventListener('dblclick', () => { ajustar(); });
  function dist2() { const [a, b] = [...RF.toques.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; }
  function centro() { const [a, b] = [...RF.toques.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
  const nRef = () => $('#ref-tipo').value === 'linea' ? 2 : 4;
  // endereza la línea a horizontal/vertical si está a menos de 3° (quita el temblor del dedo)
  function enderezar(i, q) {
    const nr = nRef(); if (i < nr && nr === 4) return q;
    const pareja = i < nr ? (i % 2 ? RF.pts[i - 1] : null) : ((i - nr) % 2 ? RF.pts[i - 1] : null);
    if (!pareja) return q;
    const dx = q[0] - pareja[0], dy = q[1] - pareja[1], a = Math.abs(Math.atan2(dy, dx) * 180 / Math.PI);
    if (a < 3 || a > 177) return [q[0], pareja[1]]; if (Math.abs(a - 90) < 3) return [pareja[0], q[1]]; return q;
  }
  function ajustar() { const r = cv.getBoundingClientRect(), dpr = devicePixelRatio || 1; cv.width = r.width * dpr; cv.height = r.height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); RF.cw = r.width; RF.ch = r.height; if (RF.img) { const s = Math.min(r.width / RF.img.width, r.height / RF.img.height); RF.view = { s, ox: (r.width - RF.img.width * s) / 2, oy: (r.height - RF.img.height * s) / 2 }; } act(); }
  function escala() {
    const t = $('#ref-tipo').value;
    if (t === 'linea') { const k = (parseFloat($('#ref-conocida').value) || 0) * 10; if (RF.pts.length < 2 || !k) return null; const px = Math.hypot(RF.pts[1][0] - RF.pts[0][0], RF.pts[1][1] - RF.pts[0][1]); return { f: q => [q[0] * k / px, q[1] * k / px] }; }
    if (RF.pts.length < 4) return null; const [rw, rh] = t.split('x').map(Number); const H = homografia(RF.pts.slice(0, 4), [[0, 0], [rw, 0], [rw, rh], [0, rh]]); if (!H) return null;
    const Hi = homografia([[0, 0], [rw, 0], [rw, rh], [0, rh]], RF.pts.slice(0, 4)); return { f: q => aplicarH(H, q), inv: q => aplicarH(Hi, q) };
  }
  function resumen() {
    const E = escala(), nr = nRef(), out = { medidas: [], ancho: RF.img.width, alto: RF.img.height };
    if (!E) return out;
    if ($('#ref-tipo').value === 'linea') out.medidas.push({ a: RF.pts[0], b: RF.pts[1], mm: (parseFloat($('#ref-conocida').value) || 0) * 10, ref: true });
    else out.medidas.push({ ref: true, esquinas: RF.pts.slice(0, 4), mm: $('#ref-tipo').value });
    const rest = RF.pts.slice(nr); for (let i = 0; i + 1 < rest.length; i += 2) { const a = E.f(rest[i]), b = E.f(rest[i + 1]); out.medidas.push({ a: rest[i], b: rest[i + 1], mm: Math.hypot(a[0] - b[0], a[1] - b[1]) }); }
    return out;
  }
  function act(regist = true) {
    const nr = nRef(), n = RF.pts.length, modo = $('#ref-modo').value, L = $('#ref-lect'), t = $('#ref-tipo').value;
    $('#ref-extra').hidden = !(t === 'linea' || modo === 'trazar'); $('#ref-conocida').hidden = t !== 'linea'; $('#ref-trazar').hidden = modo !== 'trazar';
    $('#ref-usar').innerHTML = '';
    const nom = ['superior izquierda', 'superior derecha', 'inferior derecha', 'inferior izquierda'];
    if (!RF.img) { $('#ref-paso').textContent = 'Toma la foto lo más de frente posible'; L.innerHTML = '<small>Con 2 dedos haces zoom; arrastra los puntos para ajustarlos</small>'; pintar(); return; }
    if (n < nr) { $('#ref-paso').textContent = t === 'linea' ? (n ? 'Toca el otro extremo de lo que ya sabes cuánto mide' : 'Toca un extremo de algo cuya medida sabes') : `Toca la esquina ${nom[n]} de la referencia (${n + 1}/4)`; L.innerHTML = '<small>El punto se coloca arriba de tu dedo (mira la lupa)</small>'; pintar(); return; }
    const E = escala();
    if (!E) { $('#ref-paso').textContent = 'Escribe cuánto mide esa línea (cm)'; L.innerHTML = '<small>—</small>'; pintar(); return; }
    const rest = RF.pts.slice(nr);
    if (modo === 'medir') {
      if (rest.length % 2 === 0 && rest.length) { const a = E.f(rest[rest.length - 2]), b = E.f(rest[rest.length - 1]), d = Math.hypot(a[0] - b[0], a[1] - b[1]); L.innerHTML = `${cm(d)} cm<small>${t === 'linea' ? 'Válido si está a la misma distancia de la cámara que tu medida conocida' : 'Válido en el mismo plano que la referencia'}</small>`; $('#ref-usar').innerHTML = MED.chips(Math.round(d)); MED.enlazar($('#ref-usar')); if (regist) MED.registrar(d, 'foto'); $('#ref-paso').textContent = 'Toca otros 2 puntos para otra medida'; }
      else $('#ref-paso').textContent = rest.length ? 'Toca el punto final' : 'Toca el punto inicial de lo que quieres medir';
    } else {
      const T = (parseFloat($('#ref-trazar').value) || 0) * 10;
      $('#ref-paso').textContent = rest.length === 0 ? 'Toca el borde donde inicia' : rest.length === 1 ? 'Toca un punto más adelante sobre la pieza (dirección)' : `La marca naranja está a ${cm(T)} cm del borde`;
      if (rest.length >= 2) L.innerHTML = `${cm(T)} cm<small>Ubica en la pieza real lo que ves junto a la marca</small>`;
    }
    pintar();
  }
  function pintar() {
    ctx.fillStyle = '#111'; ctx.fillRect(0, 0, RF.cw, RF.ch); if (!RF.img) return;
    const v = RF.view, S = q => [v.ox + q[0] * v.s, v.oy + q[1] * v.s];
    ctx.drawImage(RF.img, v.ox, v.oy, RF.img.width * v.s, RF.img.height * v.s);
    const nr = nRef(), ref = RF.pts.slice(0, nr).map(S), E = escala();
    ctx.strokeStyle = '#4fc3f7'; ctx.lineWidth = 2.5;
    if (ref.length) { ctx.beginPath(); ref.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); if (ref.length === 4) ctx.closePath(); ctx.stroke(); ref.forEach(p => punto(p, '#4fc3f7')); }
    if (nr === 2 && ref.length === 2 && E) etiqueta(`${$('#ref-conocida').value} cm (referencia)`, (ref[0][0] + ref[1][0]) / 2, (ref[0][1] + ref[1][1]) / 2 - 18);
    const rest = RF.pts.slice(nr);
    if ($('#ref-modo').value === 'medir') {
      for (let i = 0; i < rest.length; i += 2) {
        const a = S(rest[i]); punto(a, '#ffd54f');
        if (rest[i + 1]) { const b = S(rest[i + 1]); punto(b, '#ffd54f'); ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); if (E) { const pa = E.f(rest[i]), pb = E.f(rest[i + 1]); etiqueta(`${cm(Math.hypot(pa[0] - pb[0], pa[1] - pb[1]))} cm`, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 16); } }
      }
    } else if (rest.length >= 2 && E) {
      const T = (parseFloat($('#ref-trazar').value) || 0) * 10, pa = E.f(rest[0]), pb = E.f(rest[1]), L0 = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) || 1, u = [(pb[0] - pa[0]) / L0, (pb[1] - pa[1]) / L0];
      const inv = E.inv || (q => { const k = Math.hypot(rest[1][0] - rest[0][0], rest[1][1] - rest[0][1]) / L0; return [rest[0][0] + (q[0] - pa[0]) * k, rest[0][1] + (q[1] - pa[1]) * k]; });
      const at = mm => S(inv([pa[0] + u[0] * mm, pa[1] + u[1] * mm]));
      const a = S(rest[0]), end = at(T); punto(a, '#ffd54f');
      ctx.strokeStyle = '#ff3b30'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...end); ctx.stroke();
      for (let k = 10; k < T; k += 10) { const q = at(k); ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(q[0], q[1], k % 100 === 0 ? 3.5 : k % 50 === 0 ? 2.5 : 1.3, 0, 7); ctx.fill(); }
      ctx.strokeStyle = '#ff7043'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(end[0], end[1], 11, 0, 7); ctx.stroke(); etiqueta(`${cm(T)} cm`, end[0], end[1] - 26);
    } else rest.forEach(q => punto(S(q), '#ffd54f'));
    if (RF.lupa) lupa(RF.lupa);
  }
  function punto([x, y], c) { ctx.fillStyle = c; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 12, y); ctx.lineTo(x + 12, y); ctx.moveTo(x, y - 12); ctx.lineTo(x, y + 12); ctx.stroke(); }
  function etiqueta(t, x, y) { ctx.font = 'bold 16px system-ui'; const w = ctx.measureText(t).width + 14; ctx.fillStyle = 'rgba(0,0,0,.78)'; ctx.fillRect(x - w / 2, y - 14, w, 26); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(t, x, y + 5); ctx.textAlign = 'left'; }
  function lupa([sx, sy]) {
    const v = RF.view, ty = sy - 50, ix = (sx - v.ox) / v.s, iy = (ty - v.oy) / v.s, R = 64, Z = 4;
    const cx = sx < RF.cw / 2 ? RF.cw - 80 : 80, cy = 80;
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip(); ctx.fillStyle = '#000'; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    const sw = 2 * R / (v.s * Z); ctx.drawImage(RF.img, ix - sw / 2, iy - sw / 2, sw, sw, cx - R, cy - R, 2 * R, 2 * R); ctx.restore();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#ff3b30'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx - 14, cy); ctx.lineTo(cx + 14, cy); ctx.moveTo(cx, cy - 14); ctx.lineTo(cx, cy + 14); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.moveTo(sx - 12, ty); ctx.lineTo(sx + 12, ty); ctx.moveTo(sx, ty - 12); ctx.lineTo(sx, ty + 12); ctx.stroke();
  }
}

/* =========================================================================
   REGLA EN PANTALLA (recta, con cursor y lectura a 0.5 mm)
   ========================================================================= */
const RG = { pxmm: LS.get('pxmm', 0), tramo: 0, cursor: 0 };
function initRegla() {
  const cv = $('#ruler-cv'), ctx = cv.getContext('2d'), TOP = 18, EDGE = 6;
  $('#m-reg').onclick = () => { $('#reg-panel').classList.add('on'); RG.tramo = 0; if (!RG.pxmm) calibrar(); else usar(); };
  $('#reg-cerrar').onclick = () => $('#reg-panel').classList.remove('on');
  $('#reg-recal').onclick = calibrar; $('#reg-cal-r').oninput = pintar;
  $('#reg-cal-ok').onclick = () => { RG.pxmm = +$('#reg-cal-r').value / 85.6; LS.set('pxmm', RG.pxmm); usar(); };
  $('#reg-next').onclick = () => { RG.tramo++; pintar(); }; $('#reg-prev').onclick = () => { RG.tramo = Math.max(0, RG.tramo - 1); pintar(); };
  const mover = e => { const r = cv.getBoundingClientRect(); RG.cursor = Math.max(0, (e.clientY - r.top - TOP) / RG.pxmm); RG.cursor = Math.round(RG.cursor * 2) / 2; pintar(); };
  cv.addEventListener('pointerdown', e => { if (!$('#reg-cal').hidden) return; cv.setPointerCapture(e.pointerId); mover(e); });
  cv.addEventListener('pointermove', e => { if (e.buttons && $('#reg-cal').hidden) mover(e); });
  function calibrar() { $('#reg-cal').hidden = false; $('#reg-uso').hidden = true; $('#reg-titulo').textContent = 'Calibrar con una tarjeta'; if (RG.pxmm) $('#reg-cal-r').value = RG.pxmm * 85.6; setTimeout(pintar, 30); }
  function usar() { $('#reg-cal').hidden = true; $('#reg-uso').hidden = false; $('#reg-titulo').textContent = 'Regla'; setTimeout(pintar, 30); }
  function pintar() {
    const r = cv.getBoundingClientRect(), dpr = devicePixelRatio || 1; cv.width = r.width * dpr; cv.height = r.height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = r.width, H = r.height; ctx.fillStyle = '#fffef6'; ctx.fillRect(0, 0, W, H);
    // canto recto de la regla
    ctx.fillStyle = '#f2b705'; ctx.fillRect(0, 0, EDGE, H);
    if (!$('#reg-cal').hidden) {
      const px = +$('#reg-cal-r').value;
      ctx.strokeStyle = '#111'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, TOP); ctx.lineTo(W, TOP); ctx.stroke();
      ctx.fillStyle = 'rgba(224,122,31,.12)'; ctx.fillRect(EDGE, TOP, px * 53.98 / 85.6, px);
      ctx.strokeStyle = '#e53935'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, TOP + px); ctx.lineTo(W, TOP + px); ctx.stroke();
      ctx.fillStyle = '#333'; ctx.font = '14px system-ui'; ctx.fillText('Inicio de la tarjeta', EDGE + 8, TOP - 4); ctx.fillText('Final de la tarjeta (lado largo)', EDGE + 8, TOP + px + 18);
      return;
    }
    const pm = RG.pxmm, lenMm = Math.floor((H - TOP - 10) / pm / 10) * 10, off = RG.tramo * lenMm;
    ctx.strokeStyle = '#111'; ctx.fillStyle = '#111'; ctx.font = 'bold 15px system-ui';
    for (let mm = 0; mm <= lenMm; mm++) {
      const y = TOP + mm * pm, L = mm % 10 === 0 ? 48 : mm % 5 === 0 ? 32 : 18;
      ctx.lineWidth = mm % 10 === 0 ? 1.6 : 1; ctx.beginPath(); ctx.moveTo(EDGE, y + .5); ctx.lineTo(EDGE + L, y + .5); ctx.stroke();
      if (mm % 10 === 0) ctx.fillText(String((mm + off) / 10), EDGE + 54, y + 5);
    }
    // cursor
    const yc = TOP + Math.min(RG.cursor, lenMm) * pm;
    ctx.strokeStyle = '#e53935'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, yc); ctx.lineTo(W, yc); ctx.stroke();
    ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.moveTo(W - 18, yc - 12); ctx.lineTo(W, yc); ctx.lineTo(W - 18, yc + 12); ctx.fill();
    // lupa de lectura
    const lx = W - 130, ly = Math.max(70, Math.min(H - 70, yc)); ctx.fillStyle = 'rgba(35,48,59,.92)'; ctx.fillRect(lx - 12, ly - 34, 112, 68);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 22px system-ui'; ctx.fillText(`${fmt((Math.min(RG.cursor, lenMm) + off) / 10, 2)}`, lx - 2, ly + 4); ctx.font = '12px system-ui'; ctx.fillText('cm', lx + 72, ly + 4); ctx.fillText(`tramo ${RG.tramo + 1}`, lx - 2, ly + 24);
    $('#reg-lect').textContent = `${fmt((Math.min(RG.cursor, lenMm) + off) / 10, 2)} cm`;
  }
}

/* =========================================================================
   DIBUJO DEL FRENTE DE UN MUEBLE (se interpreta sin internet)
   ========================================================================= */
const DIB = { lines: [], tool: 'rect', cur: null, img: null, opac: .55, w: 0, h: 0 };
function cargarImagen(file, cb) { const url = URL.createObjectURL(file); const img = new Image(); img.onload = () => cb(img); img.src = url; }
function initDibujo() {
  const cv = $('#cv'), ctx = cv.getContext('2d');
  DIB.resize = () => { const r = cv.getBoundingClientRect(); if (!r.width) return; const dpr = devicePixelRatio || 1; cv.width = r.width * dpr; cv.height = r.height * dpr; DIB.w = r.width; DIB.h = r.height; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); dibujar(); };
  addEventListener('resize', DIB.resize);
  $$('[data-tool]').forEach(b => b.onclick = () => { DIB.tool = b.dataset.tool; $$('[data-tool]').forEach(x => x.classList.toggle('on', x === b)); });
  $('#d-undo').onclick = () => { if (DIB.lastBatch > 1) DIB.lines.splice(-DIB.lastBatch); else DIB.lines.pop(); DIB.lastBatch = 0; dibujar(); };
  $('#d-clear').onclick = e => { if (DIB.lines.length) dosToques(e.currentTarget, () => { DIB.lines = []; dibujar(); }, '¿Borrar?'); };
  $('#d-foto').onclick = () => $('#d-file').click();
  $('#d-file').onchange = e => { const f = e.target.files[0]; if (!f) return; cargarImagen(f, img => { DIB.img = img; $('#d-quitafoto').hidden = false; $('#d-opac-row').hidden = false; dibujar(); }); e.target.value = ''; };
  $('#d-quitafoto').onclick = () => { DIB.img = null; $('#d-quitafoto').hidden = true; $('#d-opac-row').hidden = true; dibujar(); };
  $('#d-opac').oninput = e => { DIB.opac = e.target.value / 100; dibujar(); };
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); const p = snap(pos(e)); DIB.cur = { x1: p.x, y1: p.y, x2: p.x, y2: p.y }; });
  cv.addEventListener('pointermove', e => { if (!DIB.cur) return; let p = snap(pos(e)); if (DIB.tool === 'line') { if (Math.abs(p.x - DIB.cur.x1) > Math.abs(p.y - DIB.cur.y1)) p.y = DIB.cur.y1; else p.x = DIB.cur.x1; } DIB.cur.x2 = p.x; DIB.cur.y2 = p.y; dibujar(); });
  cv.addEventListener('pointerup', () => {
    const c = DIB.cur; DIB.cur = null; if (!c || Math.hypot(c.x2 - c.x1, c.y2 - c.y1) < 10) { dibujar(); return; }
    if (DIB.tool === 'rect') { const x1 = Math.min(c.x1, c.x2), x2 = Math.max(c.x1, c.x2), y1 = Math.min(c.y1, c.y2), y2 = Math.max(c.y1, c.y2); DIB.lines.push({ x1, y1, x2, y2: y1 }, { x1, y1: y2, x2, y2 }, { x1, y1, x2: x1, y2 }, { x1: x2, y1, x2, y2 }); DIB.lastBatch = 4; if (DIB.lines.length === 4) { DIB.tool = 'line'; $$('[data-tool]').forEach(x => x.classList.toggle('on', x.dataset.tool === 'line')); toast('Ahora traza divisiones y entrepaños con Línea'); } }
    else { DIB.lines.push({ ...c }); DIB.lastBatch = 1; }
    dibujar();
  });
  $('#d-interp').onclick = interpretar;
  function snap(p) { let { x, y } = p, sx = false, sy = false; for (const l of DIB.lines) { if (l.x1 === l.x2 && Math.abs(x - l.x1) < 14) { x = l.x1; sx = true; } if (l.y1 === l.y2 && Math.abs(y - l.y1) < 14) { y = l.y1; sy = true; } } if (!sx) x = Math.round(x / 10) * 10; if (!sy) y = Math.round(y / 10) * 10; return { x, y }; }
  function dibujar() {
    ctx.clearRect(0, 0, DIB.w, DIB.h);
    if (DIB.img) { const s = Math.min(DIB.w / DIB.img.width, DIB.h / DIB.img.height), w = DIB.img.width * s, h = DIB.img.height * s; ctx.globalAlpha = DIB.opac; ctx.drawImage(DIB.img, (DIB.w - w) / 2, (DIB.h - h) / 2, w, h); ctx.globalAlpha = 1; }
    ctx.strokeStyle = 'rgba(65,86,107,.12)'; ctx.lineWidth = 1;
    for (let x = 0; x < DIB.w; x += 20) { ctx.beginPath(); ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, DIB.h); ctx.stroke(); }
    for (let y = 0; y < DIB.h; y += 20) { ctx.beginPath(); ctx.moveTo(0, y + .5); ctx.lineTo(DIB.w, y + .5); ctx.stroke(); }
    ctx.lineCap = 'round'; ctx.strokeStyle = '#23303b'; ctx.lineWidth = 3;
    for (const l of DIB.lines) { ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke(); }
    if (DIB.cur) { ctx.strokeStyle = '#e07a1f'; ctx.setLineDash([6, 5]); if (DIB.tool === 'rect') ctx.strokeRect(DIB.cur.x1, DIB.cur.y1, DIB.cur.x2 - DIB.cur.x1, DIB.cur.y2 - DIB.cur.y1); else { ctx.beginPath(); ctx.moveTo(DIB.cur.x1, DIB.cur.y1); ctx.lineTo(DIB.cur.x2, DIB.cur.y2); ctx.stroke(); } ctx.setLineDash([]); }
  }
  function interpretar() {
    if (!DIB.lines.length) { toast('Primero dibuja el contorno'); return; }
    const anchoR = parseFloat($('#d-ancho').value) * 10, altoR = parseFloat($('#d-alto').value) * 10, fondoR = parseFloat($('#d-fondo').value) * 10;
    if (!anchoR || !fondoR) { toast('Escribe ancho y fondo reales'); return; }
    const xs = DIB.lines.flatMap(l => [l.x1, l.x2]), ys = DIB.lines.flatMap(l => [l.y1, l.y2]);
    const bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys), bw = bx1 - bx0, bh = by1 - by0;
    const sx = anchoR / bw, sy = altoR ? altoR / bh : sx, H = Math.round(altoR || bh * sx), mmX = x => (x - bx0) * sx, mmY = y => (by1 - y) * sy;
    const t = MATERIALES[ACT.params?.mat || 'mel16']?.t || 16;
    const horiz = DIB.lines.filter(l => l.y1 === l.y2 && l.y1 > by0 + 6 && l.y1 < by1 - 6), vert = DIB.lines.filter(l => l.x1 === l.x2 && l.x1 > bx0 + 6 && l.x1 < bx1 - 6);
    let zoclo = 0; const resto = [];
    for (const l of horiz) { const y = mmY(l.y1); if (y < 160 && Math.abs(l.x2 - l.x1) > bw * .85 && !zoclo) zoclo = Math.round(y); else resto.push(l); }
    const divs = vert.map(l => mmX(l.x1)).sort((a, b) => a - b).filter((x, i, a) => !i || x - a[i - 1] > t * 2);
    const cols = []; let x0 = t; divs.map(c => c - t / 2).forEach(dl => { cols.push([x0, dl]); x0 = dl + t; }); cols.push([x0, anchoR - t]);
    const shelves = cols.map(() => []);
    for (const l of resto) { const xa = mmX(Math.min(l.x1, l.x2)), xb = mmX(Math.max(l.x1, l.x2)), y = mmY(l.y1); cols.forEach((c, i) => { const mid = (c[0] + c[1]) / 2; if (mid >= xa - 5 && mid <= xb + 5) shelves[i].push(Math.round(y)); }); }
    MUEB.custom = { divs: divs.map(Math.round), shelves };
    toast(`Detecté ${divs.length} división(es) y ${shelves.flat().length} entrepaño(s)${zoclo ? ' y zoclo' : ''}`);
    abrirCalc('mueble', { ...(ACT.calc?.id === 'mueble' ? ACT.params : {}), alto: cm(H), ancho: cm(anchoR), fondo: cm(fondoR), entrepanos: Math.max(0, ...shelves.map(s => s.length)), divisiones: divs.length, puertas: $('#d-puertas').value, zoclo: cm(zoclo) });
  }
}

document.addEventListener('tyo-listo', () => { initAR(); initNivel(); initRef(); initRegla(); initDibujo(); });
