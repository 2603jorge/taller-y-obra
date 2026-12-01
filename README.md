# Taller y Obra v2 — carpintería, herrería y construcción (PWA)

## Qué hace
- **Foto de algo real → IA**: identifica qué es (mueble, reja, portón, barandal, escalera, techumbre, muro, losa…),
  elige la calculadora y llena las medidas. La app calcula material, cortes, plano, pasos y problemas comunes.
  La escala se da trazando una línea sobre algo de medida conocida o con una tarjeta/hoja en la foto.
- **Calculadoras** (funcionan sin internet):
  - Carpintería: muebles de tablero (con optimizador de hojas), puerta de tambor, cortes de tablas (pies-tablón).
  - Herrería: protecciones, portones (abatible/corredizo), barandales, mesas/bases de tinaco (revisa flexión),
    escaleras metálicas (Blondel), techumbres de lámina, cortes de perfiles en tramos de 6.10 m.
  - Construcción: muros (block/tabique + castillos y dala), concreto y armado (losa, firme, zapata, columna, trabe),
    escalera de concreto, aplanado, pintura, piso/azulejo, impermeabilizante.
  - Rápidas: pulgadas↔cm, escuadra 3-4-5, pendiente, ángulo de inglete, peso de perfiles, áreas/volúmenes.
- **Medición**: flexómetro AR estabilizado (filtro de mediana + promedio, línea fija enderezada a nivel/plomo,
  el temblor lateral no cambia la medida, marca verde + vibración en la medida a cortar, captura promediada),
  nivel láser virtual, nivel de burbuja/plomada/inclinómetro (sensores, con calibración por inversión),
  medición sobre foto (homografía, lupa, zoom con 2 dedos, puntos arrastrables, enderezado automático),
  regla en pantalla con cursor.
- **¿Está a escuadra?**: con las 2 diagonales te dice cuánto está corrido, el ángulo de cada esquina y cómo corregir
  según el momento (punteado, ya soldado, al cortar, colocando puerta/ventana). También con la cámara AR (4 esquinas)
  y con el nivel del teléfono (ángulo entre dos piezas).
- **Modo guiado**: pasos que se palomean, consejos del maestro, botón de video por paso y "Revisar escuadra".
- **Aprende**: 16 guías para principiantes (seguridad, medir, escuadrar, nivel, soldar, cortar, puertas y ventanas,
  melamina, bisagras, mezclas, block, trazo) con errores comunes y videos (búsquedas en YouTube).
- **Presupuesto**: suma materiales de varios cálculos, recuerda precios, mano de obra y utilidad, comparte por WhatsApp.

## Activar la IA (una vez)
Más → Inteligencia artificial:
- **Gemini (gratis con límite diario):** aistudio.google.com → Get API key → Create API key. Pega la clave (empieza con AIza).
- **Claude:** platform.claude.com → Settings → API keys (se cobra por uso, aparte de la suscripción de chat).
O usa `worker.js` en Cloudflare para no guardar la clave en el teléfono:
`wrangler secret put ANTHROPIC_API_KEY` y `wrangler deploy`; pega la URL en Ajustes.

## Publicar (HTTPS obligatorio para cámara, sensores, AR e instalación)
GitHub Pages o Cloudflare Pages con todos los archivos (menos worker.js). Abre en Chrome Android → Instalar app.
Para APK: PWABuilder.com → Android.

## Notas técnicas
Medidas internas en mm. Pesos de perfiles calculados por geometría (acero 7.85 g/cm³).
Dosificaciones de concreto/mortero aproximadas para bulto de 50 kg; para elementos estructurales
importantes, consulta a un ingeniero.
