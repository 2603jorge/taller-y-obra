'use strict';
/* =========================================================================
   ESCUADRA, MODO GUIADO, CONSEJOS, VIDEOS Y GUÍAS PARA PRINCIPIANTES
   Los videos abren una búsqueda en YouTube (siempre hay resultados recientes
   y en español), no un video fijo que pueda desaparecer.
   ========================================================================= */
const yt = q => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
const vidBtn = (q, txt = '▶ Ver videos') => `<a class="vid" href="${yt(q)}" target="_blank" rel="noopener">${esc(txt)}</a>`;

/* ===================== ¿Está a escuadra? ===================== */
const TOLERANCIA = { herreria: 2, carpinteria: 1, construccion: 5 };
registrar({
  id: 'escuadrar', oficio: 'herramientas', icono: '📐', nombre: '¿Está a escuadra?', desc: 'Mide las 2 diagonales y te digo cuánto y hacia dónde corregir',
  ayuda: 'Sirve para marcos, puertas, ventanas, portones, muebles, cimbras y trazos en obra. Mide de esquina a esquina por fuera (o por dentro), pero las dos diagonales igual.',
  campos: [
    { k: 'oficio', l: 'Trabajo', t: 'sel', def: 'herreria', op: [['herreria', 'Herrería (tolerancia ±2 mm)'], ['carpinteria', 'Carpintería (±1 mm)'], ['construccion', 'Construcción / trazo (±5 mm)']] },
    { k: 'etapa', l: '¿En qué momento estás?', t: 'sel', def: 'soldar', op: [['soldar', 'Punteado, antes de soldar'], ['soldado', 'Ya soldado / ya armado'], ['cortar', 'Antes de cortar / al trazar'], ['colocar', 'Colocando puerta o ventana en el muro']] },
    { k: 'ancho', l: 'Ancho', u: 'cm', t: 'num', def: 120, g: 'Medidas' }, { k: 'alto', l: 'Alto', u: 'cm', t: 'num', def: 210 },
    { k: 'd1', l: 'Diagonal 1: abajo-izq → arriba-der', u: 'cm', t: 'num', def: 0, g: 'Diagonales medidas (déjalas en 0 si aún no mides)' },
    { k: 'd2', l: 'Diagonal 2: abajo-der → arriba-izq', u: 'cm', t: 'num', def: 0 },
    { k: 'arriba', l: 'Lado de arriba (opcional)', u: 'cm', t: 'num', def: 0, g: 'Lados opuestos (opcional, para detectar trapecio)' }, { k: 'abajo', l: 'Lado de abajo', u: 'cm', t: 'num', def: 0 },
    { k: 'izq', l: 'Lado izquierdo', u: 'cm', t: 'num', def: 0 }, { k: 'der', l: 'Lado derecho', u: 'cm', t: 'num', def: 0 },
  ],
  calc(p) {
    const L = p.ancho * 10, H = p.alto * 10, D = Math.hypot(L, H), tol = TOLERANCIA[p.oficio];
    const avisos = [], kpis = [[`${fmt(D / 10, 1)} cm`, 'diagonal correcta']];
    let estado = null, s = 0, ang = 0, larga = '';
    if (p.arriba && p.abajo && Math.abs(p.arriba - p.abajo) * 10 > tol) avisos.push({ err: true, t: `Arriba mide ${p.arriba} y abajo ${p.abajo} cm: no es rectángulo (es trapecio). Corrige el largo de los lados ANTES de escuadrar: con diagonales iguales no basta.` });
    if (p.izq && p.der && Math.abs(p.izq - p.der) * 10 > tol) avisos.push({ err: true, t: `Izquierda mide ${p.izq} y derecha ${p.der} cm: los lados no son iguales. Corrige eso primero.` });
    if (p.d1 > 0 && p.d2 > 0) {
      const d1 = p.d1 * 10, d2 = p.d2 * 10, dif = d1 - d2;
      s = (d1 * d1 - d2 * d2) / (4 * L); ang = Math.atan(Math.abs(s) / H) * 180 / Math.PI;
      estado = Math.abs(dif) <= tol; larga = dif > 0 ? 'd1' : 'd2';
      kpis.unshift([estado ? '✓ A escuadra' : '✗ Fuera de escuadra', `diferencia de diagonales ${fmt(Math.abs(dif), 1)} mm (tolerancia ${tol} mm)`]);
      if (!estado) kpis.push([`${fmt(ang, 2)}°`, 'error de ángulo'], [`${fmt(Math.abs(s), 1)} mm`, 'corrimiento a corregir']);
      if (Math.abs(p.d1 * 10 - D) > tol * 3 && Math.abs(p.d2 * 10 - D) > tol * 3) avisos.push({ t: `Ninguna diagonal se parece a la correcta (${fmt(D / 10, 1)} cm). Revisa el ancho y alto que capturaste, o que midas siempre por el mismo lado (fuera o dentro).` });
    }
    // Instrucciones de corrección
    const pasos = [];
    if (estado === false) {
      const dir = larga === 'd1' ? 'derecha' : 'izquierda', opuesta = larga === 'd1' ? 'izquierda' : 'derecha';
      const esqLarga = larga === 'd1' ? 'abajo-izquierda y arriba-derecha' : 'abajo-derecha y arriba-izquierda';
      pasos.push({ titulo: 'Qué está pasando', texto: `La parte de arriba está corrida ${fmt(Math.abs(s), 1)} mm hacia la ${dir} respecto a la de abajo. La diagonal ${larga === 'd1' ? '1' : '2'} es la larga: las esquinas ${esqLarga} están "cerradas" (menos de 90°) y las otras dos "abiertas".` });
      const corr = {
        soldar: `Con el marco solo punteado: pon un sargento o prensa en la diagonal LARGA (de esquina ${esqLarga.replace(' y ', ' a ')}) y aprieta poco a poco, o empuja la parte de arriba hacia la ${opuesta}. Vuelve a medir: cuando las dos diagonales midan igual, refuerza los puntos y suelda en cruz (una esquina, luego la opuesta).`,
        soldado: `Ya soldado: tensa con sargento, gato o cadena con matraca en la diagonal LARGA hasta igualar diagonales (te pasas 1–2 mm porque el acero regresa). Si no regresa, corta un punto de soldadura en una esquina, corrige y vuelve a soldar. Para que no se vuelva a mover, suelda una cartela (triángulo de lámina) en las esquinas o un tensor diagonal.`,
        cortar: `Si las piezas ya salen así de la sierra, el problema es el corte: revisa que la sierra o tronzadora corte a 90° (corta una tabla, voltea una mitad y junta: si hay hueco, el disco no está a escuadra). Marca siempre con escuadra y corta por fuera de la línea. Si es un mueble: empuja la esquina de la diagonal larga y clava el trasero mientras se mantiene a escuadra.`,
        colocar: `Marco en el vano: afloja las cuñas del lado que está alto, revisa con nivel el cabezal y con plomo las jambas. Mueve la jamba de la diagonal larga hacia adentro hasta que las diagonales midan igual, acuña de nuevo y fija primero el lado de las bisagras.`,
      }[p.etapa];
      pasos.push({ titulo: 'Cómo corregirlo', texto: corr });
      pasos.push({ titulo: 'Vuelve a medir', texto: 'Mide las dos diagonales otra vez con el mismo flexómetro, enganchado igual. Repite hasta que la diferencia sea menor a la tolerancia.' });
    } else if (estado === true) {
      pasos.push({ titulo: '¡Está a escuadra!', texto: p.etapa === 'soldar' ? 'Ya puedes soldar. Suelda en cruz (esquinas opuestas alternadas) y vuelve a medir las diagonales después de cada esquina: el calor jala el marco.' : p.etapa === 'colocar' ? 'Fija con pijas o anclas sin quitar las cuñas y revisa diagonales otra vez después de fijar.' : 'Continúa. Revisa de nuevo después de fijar o soldar, porque las piezas se pueden mover.' });
    } else {
      pasos.push({ titulo: 'Mide las diagonales', texto: `Mide de la esquina de abajo a la izquierda a la de arriba a la derecha, y luego la otra diagonal. Si está a escuadra, las dos deben medir ${fmt(D / 10, 1)} cm. Captúralas arriba y presiona Calcular.` });
      pasos.push({ titulo: 'Sin flexómetro largo: regla 3-4-5', texto: `Marca 60 cm en un lado y 80 cm en el otro desde la misma esquina: entre las dos marcas debe haber 100 cm exactos. (O 90-120-150 para piezas grandes.)` });
    }
    pasos.push(...CONSEJOS_ESCUADRA[p.etapa].map(t => ({ titulo: '', texto: '💡 ' + t })));
    // Dibujo exagerado para que se vea hacia dónde corregir
    const W = 1000, Hd = 1000 * H / L, k = estado === false ? Math.sign(s) * Math.min(160, Math.max(60, Math.abs(s) * 8)) : 0, fs = 42;
    const pts = [[0, Hd], [W, Hd], [W + k, 0], [k, 0]];
    let d = `<polygon points="${pts.map(q => q.join(',')).join(' ')}" fill="#e8edf2" stroke="#23303b" stroke-width="10"/>`;
    if (estado !== null) {
      d += SV.line(0, Hd, W + k, 0, larga === 'd1' && !estado ? '#c0392b' : '#2f8f4e', 6, '24 14') + SV.line(W, Hd, k, 0, larga === 'd2' && !estado ? '#c0392b' : '#2f8f4e', 6, '24 14');
      d += SV.text((W + k) * .25, Hd * .78 - 10, `D1 ${p.d1} cm`, fs, '#23303b') + SV.text(W * .78, Hd * .78 - 10, `D2 ${p.d2} cm`, fs, '#23303b');
      if (!estado) {
        const ax = W / 2 + k, ay = -60, dx = -Math.sign(k) * 220;
        d += `<path d="M${ax} ${ay} h${dx}" stroke="#e07a1f" stroke-width="16" marker-end="url(#fl)"/>` + SV.text(ax + dx / 2, ay - 30, `empuja ${fmt(Math.abs(s), 1)} mm`, fs, '#e07a1f');
        const a1 = fmt(90 - ang, 1), a2 = fmt(90 + ang, 1);
        const acute = larga === 'd1' ? [0, 2] : [1, 3];
        pts.forEach((q, i) => d += SV.text(q[0] + (i === 0 || i === 3 ? 60 : -60), q[1] + (i < 2 ? -24 : 60), `${acute.includes(i) ? a1 : a2}°`, fs * .9, acute.includes(i) ? '#c0392b' : '#555'));
      }
    }
    const svg = `<svg viewBox="-260 -200 ${W + 520} ${Hd + 320}" xmlns="http://www.w3.org/2000/svg" font-family="system-ui"><defs><marker id="fl" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#e07a1f"/></marker></defs>${d}</svg>`;
    return {
      titulo: estado === null ? 'sin medir' : estado ? 'a escuadra' : 'fuera de escuadra', avisos, kpis,
      dibujos: [{ titulo: estado === false ? 'Así está (exagerado) y hacia dónde corregir' : 'Diagonales', svg }],
      pasos, herramientas: ['Flexómetro (el mismo para las dos diagonales)', 'Escuadra de carpintero o magnética', 'Sargentos o prensas', 'Nivel y plomada'],
      problemas: [{ p: 'Las diagonales salen iguales pero sigue chueco', s: 'Revisa que los lados opuestos midan igual (si no, es trapecio) y que esté plano: pon el marco en el piso y revisa que no "cojee" (alabeo). Un marco torcido en 3D también engaña a las diagonales.' }, { p: 'Se descuadra al soldar', s: 'Puntea las 4 esquinas, mide, corrige y luego suelda en cruz con cordones cortos. Prensa el marco a la mesa mientras sueldas.' }],
      videos: ['cómo escuadrar un marco midiendo diagonales', 'regla 3 4 5 escuadra construcción'],
    };
  },
});
const CONSEJOS_ESCUADRA = {
  soldar: ['Arma sobre una mesa o piso plano y nivelado: si la base está chueca, el marco sale chueco.', 'Usa escuadras magnéticas en las esquinas para sostener mientras punteas.', 'Puntea en el lado de adentro primero; así puedes corregir rompiendo el punto con facilidad.'],
  soldado: ['La próxima vez: mide diagonales antes de soldar completo, es mucho más fácil corregir con puntos.', 'Una cartela o un tensor diagonal evita que un portón o puerta se descuadre con el uso.'],
  cortar: ['Comprueba tu escuadra: traza una línea, voltea la escuadra y traza otra encima. Si no coinciden, tu escuadra está mala.', 'Mide dos veces, corta una. Marca con una "V" el lado del sobrante.'],
  colocar: ['Usa cuñas de madera en pares (una contra otra) para ajustar fino sin golpear.', 'En puertas: el lado de las bisagras debe estar perfecto a plomo; es el que manda.', 'Antes de rellenar con mortero o espuma, abre y cierra la puerta o ventana para comprobar.'],
};

/* ===================== Consejos del maestro y videos por proyecto ===================== */
const TIPS = {
  mueble: { tips: ['Pide los cortes en la maderería con la lista: el corte de seccionadora sale más escuadrado que a mano.', 'Arma el casco sobre el piso y mide diagonales ANTES de clavar el trasero: el trasero es lo que lo deja a escuadra.', 'Barrena siempre guía de 3 mm: el aglomerado se raja si atornillas directo.'], videos: ['cómo armar mueble de melamina paso a paso', 'cómo poner bisagras de cazoleta 35 mm', 'cómo poner correderas telescópicas cajón', 'cómo pegar cubrecanto con plancha'] },
  'puerta-madera': { tips: ['Forra las dos caras con el mismo material y guárdala acostada: así no se tuerce.', 'El marco se coloca a plomo con cuñas; revisa diagonales del marco antes de fijarlo.'], videos: ['cómo hacer puerta de tambor de madera', 'cómo instalar marco de puerta de madera a plomo', 'cómo cajear bisagras con formón'] },
  'cortes-madera': { tips: ['Despunta siempre 1 cm: la punta casi siempre viene rajada.', 'Usa un tope en la ingletadora para cortar piezas iguales.'], videos: ['cómo cortar madera recto con sierra circular', 'cómo usar ingletadora principiante'] },
  reja: { tips: ['Mide el vano en 3 puntos y usa la medida menor.', 'Puntea el marco, mide diagonales y corrige ANTES de soldar.', 'Usa un separador de madera del tamaño del claro para colocar los barrotes parejos y rápido.'], videos: ['cómo hacer protección de herrería para ventana paso a paso', 'cómo escuadrar marco de PTR antes de soldar', 'cómo soldar barrotes sin deformar'] },
  porton: { tips: ['Revisa que los postes estén a plomo antes de fabricar: el portón no corrige un poste chueco.', 'El tensor diagonal va de la bisagra de abajo hacia la esquina de arriba del lado de la chapa.', 'Puntea la lámina alternando lados para que no se ondule.'], videos: ['cómo hacer un portón de herrería paso a paso', 'cómo poner tensor diagonal portón para que no se caiga', 'cómo instalar portón corredizo riel y rodajas', 'cómo soldar lámina delgada sin deformar'] },
  barandal: { tips: ['Tensa un hilo entre el primer y último poste para alinear todos.', 'La placa base debe quedar mínimo 7 cm adentro de la orilla de la losa.'], videos: ['cómo hacer barandal de herrería', 'cómo instalar barandal en escalera'] },
  estructura: { tips: ['Arma cada marco horizontal en el piso y revisa diagonales antes de pararlo.', 'En bases altas o de tinaco, las diagonales en X son obligatorias.'], videos: ['cómo hacer base para tinaco de herrería', 'cómo hacer mesa de trabajo de PTR'] },
  'escalera-metal': { tips: ['Mide siempre de piso terminado a piso terminado.', 'Traza los escalones en la zanca con escuadra y una plantilla de cartón del escalón.'], videos: ['cómo hacer escalera metálica de PTR zancas', 'cómo calcular escalones huella y peralte'] },
  techumbre: { tips: ['La pija va en la cresta, nunca en el valle por donde corre el agua.', 'Empieza la lámina en el lado contrario al viento dominante.', 'Trabaja con arnés: las caídas de techo son el accidente más común.'], videos: ['cómo instalar lámina R-101 en estructura', 'cómo poner montén para techo de lámina'] },
  'cortes-perfil': { tips: ['Corta todas las piezas iguales con un tope fijo.', 'En cortes a 45°, la medida es por el lado largo.'], videos: ['cómo cortar PTR a 45 grados con esmeriladora', 'cómo usar cortadora de disco metal'] },
  muro: { tips: ['Levanta primero las esquinas a plomo y tiende hilo entre ellas.', 'No subas más de 1.5 m de muro en un día.', 'Moja el tabique; el block solo humedécelo.'], videos: ['cómo pegar block paso a paso', 'cómo hacer castillo armado y cimbrar', 'cómo usar escantillón albañilería'] },
  concreto: { tips: ['No le agregues agua de más para que "corra": pierde resistencia.', 'Calza el armado para dejar 2–3 cm de recubrimiento.', 'Cura 7 días con agua o plástico.'], videos: ['cómo hacer concreto con botes proporciones', 'cómo armar parrilla de losa', 'cómo colar losa paso a paso'] },
  'escalera-concreto': { tips: ['Traza los escalones en el muro lateral antes de cimbrar.'], videos: ['cómo hacer escalera de concreto cimbra', 'cómo trazar escalera huella peralte'] },
  aplanado: { tips: ['Haz maestras a plomo cada 1.5 m: son tu guía.', 'Moja el muro y aplica zarpeo antes.'], videos: ['cómo hacer aplanado con maestras', 'cómo zarpear muro'] },
  pintura: { tips: ['Resana y sella antes: la pintura no tapa defectos.', 'Trabaja tramos de 1 m sin dejar secar la orilla.'], videos: ['cómo pintar una pared sin marcas de rodillo'] },
  piso: { tips: ['Arranca desde el centro del cuarto.', 'En piezas de 45 cm o más usa doble encolado y niveladores.'], videos: ['cómo colocar piso cerámico paso a paso', 'cómo usar niveladores de piso', 'cómo poner boquilla'] },
  impermeabilizante: { tips: ['Repara grietas y haz chaflanes antes de impermeabilizar.', 'Necesitas 2–3 días sin lluvia.'], videos: ['cómo impermeabilizar azotea con malla'] },
};

/* ===================== Guías para principiantes ===================== */
const GUIAS = [
  { o: 'general', i: '🦺', t: 'Seguridad básica (léela primero)', n: 'Todos', p: ['Lentes de seguridad SIEMPRE con esmeriladora, sierra y taladro.', 'Careta de soldar con sombra 10–11 para electrodo; nunca mires el arco sin careta (quema los ojos aunque no duela al momento).', 'Guantes para soldar y cargar; SIN guantes con taladro de banco o sierra de mesa (te jala la mano).', 'Protección auditiva con esmeriladora y sierra.', 'Ten un extintor o cubeta de agua cerca al soldar o cortar metal; retira trapos, solvente y aserrín.', 'Desconecta la herramienta para cambiar disco o broca.', 'En altura: arnés atado a algo firme.'], e: ['Quitar la guarda de la esmeriladora para que "quepa" el disco: es la causa de cortes graves.', 'Usar disco de corte para desbastar (de lado): se revienta.'], v: ['seguridad esmeriladora angular principiantes', 'equipo de protección para soldar'] },
  { o: 'general', i: '📏', t: 'Medir y marcar bien', n: 'Principiante', p: ['El gancho del flexómetro se mueve a propósito (compensa su grueso): no lo aprietes.', 'Para medidas exactas, mide desde la marca de 10 cm y resta 10.', 'Marca con una "V" (la punta indica la medida exacta), no con una raya larga.', 'Marca con escuadra toda la línea de corte y pon una X en el lado que sobra.', 'Mide dos veces, corta una. Usa el mismo flexómetro en todo el proyecto.'], e: ['Cortar sobre la línea: la pieza sale corta por el grueso del disco. Corta del lado del sobrante.'], v: ['cómo medir correctamente con flexómetro', 'cómo marcar cortes con escuadra'] },
  { o: 'general', i: '📐', t: 'Cómo dejar algo a escuadra', n: 'Todos', p: ['Diagonales: en cualquier rectángulo las dos diagonales miden igual. Si una es más larga, empuja en esa diagonal hasta igualarlas.', 'Antes revisa que los lados opuestos midan igual; si no, es trapecio.', 'Regla 3-4-5: 60 cm en un lado, 80 cm en el otro → deben quedar 100 cm entre las marcas.', 'Escuadra magnética para sostener piezas de metal a 90° mientras punteas.', 'En la app: "¿Está a escuadra?" te dice cuánto y hacia dónde mover.'], e: ['Soldar completo sin medir diagonales: después ya no se corrige fácil.'], v: ['cómo escuadrar con diagonales', 'regla 3 4 5 para escuadrar'] },
  { o: 'general', i: '🫧', t: 'Nivel y plomo', n: 'Principiante', p: ['Nivel de burbuja: voltéalo 180° en el mismo lugar; si la burbuja cambia, tu nivel está descalibrado.', 'Nivel de manguera: manguera transparente con agua sin burbujas; el agua queda a la misma altura en los dos extremos aunque estén lejos.', 'Plomada: para muros y postes, cuelga y espera a que deje de moverse.', 'En la app: nivel de burbuja con el teléfono y nivel láser virtual.'], e: ['Confiar en el piso o el techo: casi nunca están a nivel.'], v: ['cómo usar nivel de manguera', 'cómo usar plomada albañil'] },
  { o: 'herreria', i: '⚡', t: 'Tu primera soldadura con electrodo', n: 'Principiante', p: ['Electrodo E6013 de 1/8" para empezar: fácil de encender y cordón bonito.', 'Amperaje inicial ~90–110 A para 1/8" (ajusta: si se pega sube, si salpica mucho y perfora baja).', 'Limpia la zona con cepillo o disco: sin pintura ni óxido.', 'Pinza de tierra bien apretada y cerca de la pieza.', 'Enciende rayando como cerillo, separa el electrodo a la distancia de su grueso y avanza parejo con el electrodo inclinado ~15° hacia donde avanzas.', 'Practica cordones en un pedazo de solera antes de tu proyecto.', 'Quita la escoria con piqueta cuando enfríe.'], e: ['Arco muy largo: salpica y queda poroso.', 'Avanzar muy rápido: cordón delgado sin penetración.', 'Electrodo húmedo: porosidad. Guárdalos cerrados.'], v: ['cómo soldar con electrodo 6013 principiantes', 'cómo ajustar amperaje soldadora', 'cómo encender el arco electrodo'] },
  { o: 'herreria', i: '🔩', t: 'Armar un marco sin que se deforme', n: 'Principiante', p: ['Corta todas las piezas con tope para que salgan iguales.', 'Arma sobre mesa plana con escuadras magnéticas.', 'Puntea las 4 esquinas por dentro.', 'Mide diagonales y corrige (ver "¿Está a escuadra?").', 'Suelda en cruz: una esquina, luego la opuesta, con cordones cortos.', 'Prensa el marco a la mesa mientras sueldas y deja enfriar solo.'], e: ['Soldar un lado completo y luego el otro: el marco se "jala" hacia el primer lado.', 'Enfriar con agua: endurece y puede agrietar.'], v: ['cómo armar marco de PTR a escuadra', 'secuencia de soldadura para evitar deformación'] },
  { o: 'herreria', i: '🪚', t: 'Cortar perfiles con esmeriladora', n: 'Principiante', p: ['Disco de corte delgado (1 mm) para metal, con guarda puesta.', 'Prensa la pieza; nunca la sostengas con la mano.', 'Marca con escuadra los 4 lados del PTR y corta lado por lado siguiendo la línea.', 'Deja que el disco corte solo, sin forzar.', 'Quita rebaba con lima o disco flap.'], e: ['Pararse en la línea del disco: si se revienta, sale en esa dirección.'], v: ['cómo cortar PTR recto con esmeriladora', 'cómo cortar a 45 grados PTR'] },
  { o: 'herreria', i: '🚪', t: 'Puertas, portones y ventanas de herrería', n: 'Intermedio', p: ['Mide el vano arriba, en medio y abajo, y las 2 diagonales. Fabrica con la medida menor.', 'Holguras: 3–5 mm por lado en puertas, 1–2 cm al piso en portones.', 'Revisa que postes o castillos estén a plomo antes de colgar.', 'Bisagras: puntea primero, prueba que abra libre y luego suelda completo.', 'Tensor diagonal en hojas anchas: de la bisagra de abajo hacia la esquina de arriba del lado de la chapa.', 'Barreno de drenaje abajo del bastidor para que no se acumule agua.'], e: ['Fabricar con la medida mayor del vano: después no entra.', 'Hoja abatible de más de 2.5 m sin rueda de apoyo: se cae.'], v: ['cómo hacer puerta de herrería paso a paso', 'cómo colgar portón y poner bisagras', 'cómo hacer ventana de herrería'] },
  { o: 'herreria', i: '🎨', t: 'Pintura que no se oxide', n: 'Principiante', p: ['Quita escoria, cascarilla y óxido con cepillo o disco flap.', 'Limpia con thinner para quitar grasa.', 'Primer anticorrosivo el mismo día (el acero limpio se oxida en horas con humedad).', '2 manos de esmalte cuando seque el primer.'], e: ['Pintar sobre óxido suelto: se cae en meses.'], v: ['cómo pintar herrería con primer anticorrosivo'] },
  { o: 'carpinteria', i: '🪵', t: 'Cortar melamina sin astillar', n: 'Principiante', p: ['Disco de 60–80 dientes para melamina.', 'Con sierra circular: cara buena hacia ABAJO. Con sierra de mesa: hacia ARRIBA.', 'Cinta masking sobre la línea y marca con cúter.', 'Usa guía o riel para cortes rectos.', 'Lo más fácil: pide los cortes en la maderería.'], e: ['Disco de pocos dientes para madera: astilla toda la orilla.'], v: ['cómo cortar melamina sin astillar sierra circular'] },
  { o: 'carpinteria', i: '🔧', t: 'Atornillar aglomerado y MDF', n: 'Principiante', p: ['Barrena guía de 3 mm y avellana.', 'Tornillo de 4×40 mm para unir tableros de 16 mm.', 'Atornillador en fuerza media: para cuando la cabeza quede al ras.', 'Tornillo a 5 cm de las orillas, nunca en la esquina.'], e: ['Atornillar sin guía: el canto se abre.', 'Apretar dos veces el mismo agujero: se barre.'], v: ['cómo atornillar aglomerado sin que se raje'] },
  { o: 'carpinteria', i: '🚪', t: 'Bisagras de cazoleta (puertas de mueble)', n: 'Principiante', p: ['Broca Forstner de 35 mm con tope a 12.5 mm de profundidad.', 'Centro de la cazoleta a 22 mm del canto de la puerta.', 'A 10 cm de arriba y de abajo.', 'Ajuste: tornillo de enfrente mueve de lado, el de atrás de fondo, el de la base de altura.'], e: ['Perforar de más: atraviesa la puerta. Usa tope.'], v: ['cómo instalar bisagras de cazoleta 35 mm', 'cómo ajustar bisagras de cocina'] },
  { o: 'carpinteria', i: '🪟', t: 'Colocar marcos de puertas y ventanas', n: 'Intermedio', p: ['Revisa el vano: plomo de los lados, nivel del cabezal y diagonales.', 'Presenta el marco y acuña con cuñas en pares.', 'Lado de bisagras perfecto a plomo; cabezal a nivel.', 'Mide diagonales del marco y ajusta con las cuñas.', 'Fija con pijas y taquetes cerca de cada cuña; luego espuma o mortero.', 'Prueba que la puerta o ventana abra y cierre antes de rellenar.'], e: ['Fijar sin revisar diagonales: la puerta roza o no cierra.'], v: ['cómo instalar marco de puerta a plomo con cuñas', 'cómo instalar ventana de aluminio en muro'] },
  { o: 'construccion', i: '🪣', t: 'Mezclas con bote (concreto y mortero)', n: 'Principiante', p: ['Bote de 19 L como medida: siempre el mismo bote.', 'Concreto para losa (f\'c 200): 1 bulto de cemento + ~3.5 botes de arena + ~4.5 de grava + ~1.5 de agua.', 'Mortero para pegar block (1:4): 1 bulto de 50 kg + ~8.5 botes de arena.', 'Revuelve primero en seco, luego agrega agua poco a poco.', 'Usa la mezcla antes de 1.5–2 horas.'], e: ['Agregar agua de más: baja mucho la resistencia.'], v: ['proporciones de concreto con botes', 'cómo hacer mezcla de mortero a mano'] },
  { o: 'construccion', i: '🧱', t: 'Pegar block o tabique', n: 'Principiante', p: ['Esquinas primero, a plomo, 4–5 hiladas.', 'Hilo tenso entre esquinas para cada hilada.', 'Cuatrapea: cada hilada media pieza desfasada.', 'Junta pareja de 1–1.5 cm (usa escantillón).', 'Castillos cada 3 m máximo y en esquinas.'], e: ['No revisar plomo cada 3 hiladas.', 'Subir más de 1.5 m en un día.'], v: ['cómo pegar block para principiantes', 'cómo usar hilo y plomada en muro'] },
  { o: 'construccion', i: '🏗️', t: 'Trazo de una construcción a escuadra', n: 'Intermedio', p: ['Pon estacas y puentes de madera fuera del área a excavar.', 'Tensa hilos para los ejes.', 'Escuadra con 3-4-5 (o 3-4-5 metros) en cada esquina.', 'Comprueba con las diagonales del rectángulo completo.', 'Pasa los ejes al piso con plomada y marca con cal.'], e: ['Trazar sobre el terreno sin puentes: al excavar se pierden los ejes.'], v: ['cómo trazar una casa con hilos y escuadra 3 4 5', 'cómo hacer puentes de trazo'] },
];

function pintarAprende(filtro = 'todos') {
  const nombres = { todos: 'Todo', general: 'Básico', herreria: 'Herrería', carpinteria: 'Carpintería', construccion: 'Construcción' };
  $('#ap-filtros').innerHTML = Object.entries(nombres).map(([k, v]) => `<button class="sm ${k === filtro ? 'dk' : ''}" data-ap="${k}">${v}</button>`).join('');
  $$('[data-ap]').forEach(b => b.onclick = () => pintarAprende(b.dataset.ap));
  $('#ap-lista').innerHTML = GUIAS.filter(g => filtro === 'todos' || g.o === filtro).map(g => `<details class="card guia"><summary><span class="ic">${g.i}</span><b>${esc(g.t)}</b><small>${esc(nombres[g.o])} · ${esc(g.n)}</small></summary>
    <ol class="pasos">${g.p.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
    ${g.e.length ? `<div class="prob"><b>⚠ Errores comunes</b>${g.e.map(x => `<p>${esc(x)}</p>`).join('')}</div>` : ''}
    <div class="row">${g.v.map(q => vidBtn(q, '▶ ' + q)).join('')}</div></details>`).join('');
}

/* ===================== Modo guiado en los resultados ===================== */
function pintarGuiado(R) {
  const calc = ACT.calc, T = TIPS[calc.id] || {}, clave = 'pasos.' + calc.id;
  const hechos = LS.get(clave, []);
  const pasos = R.pasos || [];
  $('#r-pasos').innerHTML = pasos.map((p, i) => `<li class="paso${hechos.includes(i) ? ' hecho' : ''}"><label><input type="checkbox" data-paso="${i}" ${hechos.includes(i) ? 'checked' : ''}><span>${p.titulo ? `<b>${esc(p.titulo)}</b>` : ''}${esc(p.texto)}</span></label>${p.titulo && !/^💡/.test(p.texto) ? `<a class="vid" href="${yt(calc.nombre + ' ' + p.titulo)}" target="_blank" rel="noopener">▶ Ver cómo se hace</a>` : ''}</li>`).join('') || '<li class="muted">—</li>';
  const prog = () => { const n = $$('#r-pasos input:checked').length; $('#r-prog').innerHTML = pasos.length ? `<div class="barra"><i style="width:${Math.round(n / pasos.length * 100)}%"></i></div><small>${n} de ${pasos.length} pasos${n === pasos.length ? ' · ¡Terminado! 🎉' : ''}</small>` : ''; };
  $$('#r-pasos input').forEach(c => c.onchange = () => { const h = $$('#r-pasos input:checked').map(x => +x.dataset.paso); LS.set(clave, h); c.closest('li').classList.toggle('hecho', c.checked); prog(); });
  prog();
  const tips = [...(T.tips || [])];
  $('#r-tips').innerHTML = tips.length ? `<h3 style="margin-top:0">💡 Consejos del maestro</h3><ul>${tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
  $('#r-tips').hidden = !tips.length;
  const vids = R.videos || T.videos || [`${calc.nombre} paso a paso`];
  $('#r-videos').innerHTML = `<h3 style="margin-top:0">▶ Videos para aprender</h3><div class="row">${vids.map(q => vidBtn(q, q)).join('')}</div><p class="muted" style="margin-bottom:0">Abre una búsqueda en YouTube con videos en español.</p>`;
  // botón para revisar escuadra con las medidas del proyecto
  const p = ACT.params, w = p.ancho ?? p.largo, h = p.alto ?? p.ancho;
  const aplica = calc.id !== 'escuadrar' && w && h && ['herreria', 'carpinteria'].includes(calc.oficio) || ['muro', 'concreto'].includes(calc.id);
  $('#r-escuadra').hidden = !aplica;
  $('#r-escuadra').onclick = () => {
    const unidad = c => (calc.campos.find(f => f.k === c) || {}).u === 'm' ? 100 : 1;
    const anchoCm = (p.ancho ?? p.largo) * unidad(p.ancho !== undefined ? 'ancho' : 'largo'), altoCm = (p.alto ?? p.ancho) * unidad(p.alto !== undefined ? 'alto' : 'ancho');
    abrirCalc('escuadrar', { oficio: calc.oficio === 'construccion' ? 'construccion' : calc.oficio, etapa: calc.oficio === 'carpinteria' ? 'cortar' : calc.oficio === 'construccion' ? 'cortar' : 'soldar', ancho: r1(anchoCm), alto: r1(altoCm) });
  };
}

document.addEventListener('tyo-listo', () => pintarAprende());
