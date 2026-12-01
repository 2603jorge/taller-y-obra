'use strict';
/* =========================================================================
   CALCULADORAS RÁPIDAS (las que se usan a cada rato en taller y obra)
   ========================================================================= */
function aFraccion(pulg, den = 16) {
  const ent = Math.floor(pulg + 1e-9); let num = Math.round((pulg - ent) * den), d = den;
  if (num === den) return `${ent + 1}"`;
  while (num && num % 2 === 0 && d > 1) { num /= 2; d /= 2; }
  return num ? `${ent ? ent + ' ' : ''}${num}/${d}"` : `${ent}"`;
}
function leerPulgadas(t) {
  t = String(t).replace(/["”]/g, '').trim(); let tot = 0;
  for (const parte of t.split(/\s+/)) { if (parte.includes('/')) { const [a, b] = parte.split('/').map(Number); if (b) tot += a / b; } else tot += parseFloat(parte) || 0; }
  return tot;
}
registrar({
  id: 'pulgadas', oficio: 'herramientas', icono: '📐', nombre: 'Pulgadas ↔ cm', desc: 'Fracciones de pulgada, mm, cm y pies',
  campos: [{ k: 'modo', l: 'Convertir', t: 'sel', def: 'in', op: [['in', 'Pulgadas → cm/mm'], ['mm', 'mm → pulgadas'], ['cm', 'cm → pulgadas']] }, { k: 'valor', l: 'Valor (ej. 3 5/8 o 92)', t: 'txt', def: '3 5/8' }],
  calc(p) {
    const mm = p.modo === 'in' ? leerPulgadas(p.valor) * 25.4 : (parseFloat(p.valor) || 0) * (p.modo === 'cm' ? 10 : 1); const inch = mm / 25.4;
    return { titulo: p.valor, kpis: [[fmt(mm, 1) + ' mm', 'milímetros'], [fmt(mm / 10, 2) + ' cm', 'centímetros'], [aFraccion(inch), 'pulgadas (a 1/16)'], [fmt(inch, 3) + '"', 'pulgadas decimal'], [fmt(mm / 304.8, 3) + "'", 'pies']], pasos: [{ titulo: 'Tip', texto: '1" = 25.4 mm · 1 pie = 30.48 cm · 1/16" ≈ 1.6 mm. En herrería, 6.10 m = 20 pies.' }] };
  },
});
registrar({
  id: 'escuadra', oficio: 'herramientas', icono: '📏', nombre: 'Escuadra y diagonales', desc: 'Comprueba que algo está a 90°',
  campos: [{ k: 'a', l: 'Largo', u: 'cm', t: 'num', def: 300 }, { k: 'b', l: 'Ancho', u: 'cm', t: 'num', def: 200 }],
  calc(p) {
    const d = Math.hypot(p.a, p.b);
    const m = Math.max(1, Math.floor(Math.min(p.a, p.b) / 60));
    return {
      titulo: `${p.a}×${p.b}`, kpis: [[fmt(d, 1) + ' cm', 'diagonal correcta'], [`${60 * m}-${80 * m}-${100 * m}`, 'regla 3-4-5 (cm)']],
      pasos: [{ titulo: 'Con diagonales', texto: `Mide las dos diagonales: si las dos dan ${fmt(d, 1)} cm, está a escuadra. Si una es más larga, empuja esa esquina hacia adentro.` }, { titulo: 'Con 3-4-5', texto: `Marca ${60 * m} cm en un lado y ${80 * m} cm en el otro desde la esquina: la distancia entre marcas debe ser ${100 * m} cm exactos.` }],
      dibujos: [{ titulo: 'Diagonales', svg: SV.wrap(p.a, p.b, SV.rect(0, 0, p.a, p.b, '#f4f4f4', '#333', p.a * .005) + SV.line(0, 0, p.a, p.b, '#c0392b', p.a * .006, '8 6') + SV.line(p.a, 0, 0, p.b, '#c0392b', p.a * .006, '8 6') + SV.text(p.a / 2, p.b / 2 - p.a * .03, `${fmt(d, 1)} cm`, Math.max(p.a, p.b) * .05, '#c0392b')) }],
    };
  },
});
registrar({
  id: 'pendiente', oficio: 'herramientas', icono: '📉', nombre: 'Pendiente', desc: '% ↔ grados ↔ cm por metro',
  campos: [{ k: 'modo', l: 'Tengo', t: 'sel', def: 'des', op: [['des', 'Desnivel y distancia'], ['pct', 'Porcentaje'], ['grd', 'Grados']] }, { k: 'des', l: 'Desnivel', u: 'cm', t: 'num', def: 20, si: p => p.modo === 'des' }, { k: 'dist', l: 'Distancia horizontal', u: 'cm', t: 'num', def: 400, si: p => p.modo === 'des' }, { k: 'v', l: 'Valor', t: 'num', def: 2, si: p => p.modo !== 'des' }],
  calc(p) {
    const pct = p.modo === 'des' ? p.des / p.dist * 100 : p.modo === 'pct' ? p.v : Math.tan(p.v * Math.PI / 180) * 100;
    return { titulo: fmt(pct, 2) + '%', kpis: [[fmt(pct, 2) + '%', 'porcentaje'], [fmt(Math.atan(pct / 100) * 180 / Math.PI, 2) + '°', 'grados'], [fmt(pct, 1) + ' cm', 'por cada metro'], [`1:${fmt(100 / pct, 1)}`, 'relación']], pasos: [{ titulo: 'Referencias', texto: 'Drenaje y azoteas: 2% mínimo. Rampa peatonal: máx 8–10%. Rampa de cochera: máx 15%. Lámina R-101: 5–10% mínimo.' }] };
  },
});
registrar({
  id: 'inglete', oficio: 'herramientas', icono: '🔺', nombre: 'Ángulo de corte', desc: 'Inglete para marcos y polígonos',
  campos: [{ k: 'modo', l: 'Tengo', t: 'sel', def: 'lados', op: [['lados', 'Número de lados (marco, hexágono…)'], ['ang', 'Ángulo entre las piezas']] }, { k: 'lados', l: 'Lados', t: 'num', def: 4, si: p => p.modo === 'lados' }, { k: 'ang', l: 'Ángulo entre piezas', u: '°', t: 'num', def: 135, si: p => p.modo === 'ang' }],
  calc(p) {
    const interior = p.modo === 'lados' ? 180 - 360 / p.lados : p.ang, corte = interior / 2, sierra = 90 - corte;
    return { titulo: fmt(corte, 1) + '°', kpis: [[fmt(corte, 2) + '°', 'ángulo de cada corte'], [fmt(sierra, 2) + '°', 'en la escala de la ingletadora'], [fmt(interior, 1) + '°', 'ángulo interior']], pasos: [{ titulo: 'Cómo cortar', texto: `Cada pieza se corta a ${fmt(corte, 1)}° (la ingletadora marca ${fmt(sierra, 1)}° desde 0). Corta una prueba en un sobrante y júntala antes de cortar todo.` }] };
  },
});
registrar({
  id: 'peso', oficio: 'herramientas', icono: '⚖️', nombre: 'Peso de perfiles', desc: 'Kilos de PTR, ángulo, solera, varilla',
  campos: [{ k: 'perfil', l: 'Perfil', t: 'sel', def: 'ptr-1-14', op: opsPerfiles(), full: true }, { k: 'largo', l: 'Largo total', u: 'm', t: 'num', def: 6.1 }, { k: 'cant', l: 'Piezas', t: 'num', def: 1 }],
  calc(p) { const P = PERFILES[p.perfil], kg = P.kgm * p.largo * p.cant; return { titulo: P.nombre, kpis: [[fmt(kg, 2) + ' kg', 'peso total'], [fmt(P.kgm, 3) + ' kg/m', 'por metro'], [fmt(P.perim * p.largo * p.cant, 2) + ' m²', 'superficie a pintar']], pasos: [{ titulo: 'Nota', texto: 'Peso teórico con acero de 7.85 g/cm³. El real puede variar ±5% según fabricante y calibre real.' }] }; },
});
registrar({
  id: 'area', oficio: 'herramientas', icono: '⬛', nombre: 'Áreas y volúmenes', desc: 'Rectángulo, círculo, triángulo, trapecio',
  campos: [{ k: 'fig', l: 'Figura', t: 'sel', def: 'rect', op: [['rect', 'Rectángulo'], ['circ', 'Círculo'], ['tri', 'Triángulo'], ['trap', 'Trapecio']] }, { k: 'a', l: 'Largo / diámetro / base', u: 'm', t: 'num', def: 4 }, { k: 'b', l: 'Ancho / altura', u: 'm', t: 'num', def: 3, si: p => p.fig !== 'circ' }, { k: 'c', l: 'Base menor (trapecio)', u: 'm', t: 'num', def: 2, si: p => p.fig === 'trap' }, { k: 'e', l: 'Espesor / profundidad (para volumen)', u: 'cm', t: 'num', def: 10 }],
  calc(p) {
    const A = p.fig === 'rect' ? p.a * p.b : p.fig === 'circ' ? Math.PI * p.a * p.a / 4 : p.fig === 'tri' ? p.a * p.b / 2 : (p.a + p.c) / 2 * p.b;
    const per = p.fig === 'rect' ? 2 * (p.a + p.b) : p.fig === 'circ' ? Math.PI * p.a : NaN;
    return { titulo: fmt(A, 2) + ' m²', kpis: [[fmt(A, 3) + ' m²', 'área'], ...(isFinite(per) ? [[fmt(per, 2) + ' m', 'perímetro']] : []), [fmt(A * p.e / 100, 3) + ' m³', 'volumen'], [fmt(A * p.e / 100 / BOTE, 0), 'botes de 19 L']] };
  },
});
