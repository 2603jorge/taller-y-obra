'use strict';
/* =========================================================================
   FOTO → IA → CALCULADORA
   La IA solo identifica qué es y llena los datos; los cálculos los hace la app.
   ========================================================================= */
const IA = {};
const FOTO = { img: null, b64: null, escala: null };

function catalogoIA() {
  const L = [];
  for (const c of Object.values(REG)) {
    if (c.oficio === 'herramientas') continue;
    const ps = c.campos.map(f => {
      if (f.t === 'sel') { const op = typeof f.op === 'function' ? f.op() : f.op; if (op.length > 12) return `${f.k} (clave de perfil, ej: ${op.slice(0, 3).map(o => o[0]).join(', ')}…)`; return `${f.k} (${op.map(o => o[0]).join('|')})`; }
      if (f.t === 'lista') return `${f.k} (lista de {${f.cols.map(x => x.k).join(',')}})`;
      return `${f.k}${f.u ? ' [' + f.u + ']' : ''}${f.t === 'chk' ? ' (true/false)' : ''}`;
    });
    L.push(`- ${c.id}: ${c.nombre} (${OFICIOS[c.oficio].nombre}). ${c.desc || ''}. Datos: ${ps.join('; ')}`);
  }
  return L.join('\n');
}
const CLAVES_PERFIL = 'Claves de perfil: ptr-{0.5,0.75,1,1.25,1.5,2,2.5,3,4}-{20,18,16,14,12,11,3/16} (PTR cuadrado, pulgadas-calibre), rect-{1x2,1x3,2x3,2x4,2x6}-{16,14,12,11}, ang-{0.75..3}-{1/8,3/16,1/4} (ángulo), sol-{0.5..4}-{1/8,3/16,1/4} (solera), cua-{0.375,0.5,0.625,0.75} (cuadrado macizo), red-{0.375,0.5,0.625}, tub-{0.75,1,1.25,1.5,2}-{18,16,14} (tubo redondo), mon-{3,4,5,6}-{14,12} (montén).';

function promptIA(extra) {
  return `Eres un maestro con 30 años de experiencia en carpintería, herrería y construcción en México. Te mando una foto de algo del mundo real.
Tu trabajo: identificar QUÉ es, elegir la calculadora de la app que mejor sirve para fabricarlo o construirlo, y llenar sus datos con las medidas más probables.

CALCULADORAS DISPONIBLES:
${catalogoIA()}
${CLAVES_PERFIL}

ESCALA Y MEDIDAS:
${extra.escala || 'No hay referencia de escala en la foto: estima medidas por proporciones y por medidas estándar (puertas 90×210 cm, block 40×20 cm, escalón ~18 cm, mesa 75 cm de alto, ventana típica, etc.) y dilo en "confianza".'}
${extra.medidas ? 'Medidas que dio el usuario: ' + extra.medidas : ''}
Objetivo del usuario: ${extra.objetivo || 'hacer uno igual'}. ${extra.nota ? 'Detalles: ' + extra.nota : ''}
Las coordenadas de la imagen van de 0 a 1000 en ambos ejes (0,0 = esquina superior izquierda).

RESPONDE SOLO con un JSON válido, sin texto antes ni después:
{
 "calc": "<id de la calculadora>",
 "params": { <solo claves de esa calculadora, con valores en sus unidades> },
 "descripcion": "Qué es, de qué material parece, cómo está construido (uniones, perfiles, piezas) en 2–4 frases.",
 "confianza": "alta|media|baja y por qué (sobre todo de las medidas)",
 "preguntas": ["cosas que el usuario debe verificar o medir", "..."],
 "problemas": [{"p": "problema común o defecto que ves en este objeto", "s": "cómo evitarlo o arreglarlo"}]
}
Si el objetivo es reparar, en "problemas" describe el daño que ves y cómo repararlo.`;
}
function escalaTexto(e) {
  if (!e || !e.medidas || !e.medidas.length) return '';
  const n = (p) => `(${Math.round(p[0] / e.ancho * 1000)},${Math.round(p[1] / e.alto * 1000)})`;
  return e.medidas.map(m => m.esquinas ? `Hay un objeto de referencia de ${m.mm.replace('x', '×')} mm con esquinas en ${m.esquinas.map(n).join(' ')}.` : `La línea de ${n(m.a)} a ${n(m.b)} mide ${cm(m.mm)} cm en la realidad${m.ref ? ' (dato del usuario)' : ' (medida con referencia)'}.`).join('\n');
}
async function reducir(img, max = 1568) {
  const s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85).split(',')[1];
}
async function llamarIA(b64, texto) {
  let r;
  if (AJ.iaModo === 'gemini') {
    const modelo = AJ.gemModelo || 'gemini-flash-latest';
    r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': AJ.gemKey },
      body: JSON.stringify({ contents: [{ parts: [{ inline_data: { mime_type: 'image/jpeg', data: b64 } }, { text: texto }] }], generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 8192 } }),
    });
    const j = await r.json();
    if (!r.ok) { const m = j.error?.message || 'error ' + r.status; if (r.status === 400 && /API key/i.test(m)) throw new Error('la clave de Gemini no es válida'); if (r.status === 429) throw new Error('se acabaron los usos gratis de hoy o vas muy rápido; espera un rato'); if (r.status === 404) throw new Error(`el modelo "${modelo}" no existe; revisa el nombre en Ajustes`); throw new Error(m); }
    const txt = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
    if (!txt) throw new Error('Gemini no devolvió respuesta' + (j.candidates?.[0]?.finishReason ? ' (' + j.candidates[0].finishReason + ')' : ''));
    return txt;
  }
  if (AJ.iaModo === 'worker') {
    r = await fetch(AJ.iaWorker, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ imagen: b64, texto, modelo: AJ.iaModelo }) });
    const j = await r.json(); if (j.error) throw new Error(j.error); return j.texto;
  }
  r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': AJ.iaKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json', 'anthropic-dangerous-direct-browser-access': 'true' },
    body: JSON.stringify({ model: AJ.iaModelo, max_tokens: 1500, messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } }, { type: 'text', text: texto }] }] }),
  });
  const j = await r.json();
  if (!r.ok) { if (r.status === 401) throw new Error('la clave de API no es válida'); throw new Error(j.error?.message || 'error ' + r.status); }
  return j.content.map(c => c.text || '').join('');
}
function validar(resp) {
  const calc = REG[resp.calc]; if (!calc) throw new Error('la IA eligió una calculadora que no existe');
  const p = {};
  for (const f of calc.campos) {
    if (!(f.k in (resp.params || {}))) continue; const v = resp.params[f.k];
    if (f.t === 'num') { const n = parseFloat(v); if (isFinite(n)) p[f.k] = n; }
    else if (f.t === 'chk') p[f.k] = v === true || v === 'true';
    else if (f.t === 'sel') { const op = (typeof f.op === 'function' ? f.op() : f.op).map(o => String(o[0])); if (op.includes(String(v))) p[f.k] = String(v); }
    else if (f.t === 'lista' && Array.isArray(v)) p[f.k] = v;
    else if (f.t === 'txt') p[f.k] = String(v);
  }
  return { calc: calc.id, params: p, nota: { descripcion: resp.descripcion, confianza: resp.confianza, preguntas: resp.preguntas || [], problemas: (resp.problemas || []).filter(x => x && (x.p || typeof x === 'string')) } };
}
function parsear(txt) { const i = txt.indexOf('{'), k = txt.lastIndexOf('}'); if (i < 0) throw new Error('la IA no devolvió datos'); return JSON.parse(txt.slice(i, k + 1)); }

IA.procesarCola = async () => {
  if (!navigator.onLine || !iaLista()) return;
  const q = LS.get('colaIA', []); if (!q.length) return; const resto = [];
  for (const it of q) {
    try { const v = validar(parsear(await llamarIA(it.b64, it.texto))); const L = LS.get('proyectos', []); L.unshift({ id: Date.now(), nombre: `Foto ${new Date(it.f).toLocaleDateString('es-MX')} · ${REG[v.calc].nombre}`, calc: v.calc, params: v.params, nota: v.nota, fecha: new Date().toISOString() }); LS.set('proyectos', L); toast('Se analizó una foto pendiente: está en Más → Proyectos'); }
    catch (e) { resto.push(it); }
  }
  LS.set('colaIA', resto);
};

document.addEventListener('tyo-listo', () => {
  pintarEstadoIA();
  $('#foto-tiles').innerHTML = Object.values(REG).filter(c => c.oficio !== 'herramientas').map(c => `<button class="tile" data-fcalc="${c.id}"><span class="ic">${c.icono}</span><b>${esc(c.nombre)}</b></button>`).join('');
  $$('[data-fcalc]').forEach(b => b.onclick = () => abrirCalc(b.dataset.fcalc));
  $('#foto-tomar').onclick = () => $('#foto-file').click();
  $('#foto-file').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    cargarImagen(f, async img => {
      FOTO.img = img; FOTO.escala = null; FOTO.b64 = await reducir(img);
      $('#foto-prev').src = 'data:image/jpeg;base64,' + FOTO.b64; $('#foto-prev').hidden = false;
      $('#foto-escala-card').hidden = false; $('#foto-manual').hidden = false; $('#foto-escala-ok').hidden = true; $('#foto-msg').textContent = '';
    });
    e.target.value = '';
  };
  const conEscala = tipo => { if (!FOTO.img) return; $('#ref-tipo').value = tipo; $('#ref-modo').value = 'medir'; MED.abrirFoto(FOTO.img, res => { FOTO.escala = res; const n = res.medidas.length; $('#foto-escala-ok').hidden = !n; $('#foto-escala-ok').textContent = n ? `✓ Escala lista${n > 1 ? ` y ${n - 1} medida(s) tomadas en la foto` : ''}. Se enviarán a la IA.` : ''; }); };
  $('#foto-escala-linea').onclick = () => conEscala('linea');
  $('#foto-escala-ref').onclick = () => conEscala('85.6x53.98');
  $('#foto-analizar').onclick = async () => {
    if (!FOTO.b64) { toast('Primero toma la foto'); return; }
    if (!iaLista()) { $('#foto-msg').innerHTML = 'Falta activar la IA en <b>Más → Inteligencia artificial</b> (pega tu clave de Gemini o de Claude). Mientras, elige abajo qué es y captura las medidas.'; return; }
    const texto = promptIA({ escala: escalaTexto(FOTO.escala), medidas: $('#foto-medidas').value.trim(), objetivo: $('#foto-objetivo').value, nota: $('#foto-nota').value.trim() });
    if (!navigator.onLine) { const q = LS.get('colaIA', []); q.push({ b64: FOTO.b64, texto, f: Date.now() }); LS.set('colaIA', q.slice(-5)); $('#foto-msg').textContent = 'Sin señal: guardé la foto. Se analiza sola cuando regrese la conexión y aparece en Más → Proyectos.'; return; }
    const btn = $('#foto-analizar'); btn.disabled = true; btn.textContent = 'Analizando… (10–30 s)'; $('#foto-msg').textContent = '';
    try { const v = validar(parsear(await llamarIA(FOTO.b64, texto))); abrirCalc(v.calc, v.params, v.nota); }
    catch (e) { $('#foto-msg').textContent = 'No se pudo analizar: ' + e.message + '. Puedes elegir abajo qué es.'; }
    finally { btn.disabled = false; btn.textContent = '✨ Analizar foto'; }
  };
});
if (typeof module !== 'undefined') module.exports = { validar, parsear, catalogoIA };
