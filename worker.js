// Cloudflare Worker opcional para "Foto de algo real" sin poner la clave en cada teléfono.
// wrangler secret put ANTHROPIC_API_KEY   ·   La app manda { imagen, texto, modelo } y recibe { texto }.
export default {
  async fetch(req, env) {
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method !== 'POST') return new Response('Taller y Obra IA', { headers: cors });
    try {
      const b = await req.json();
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model: b.modelo || env.MODELO || 'claude-sonnet-5-5', max_tokens: 1500, messages: [{ role: 'user', content: [
          { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b.imagen } }, { type: 'text', text: b.texto } ] }] }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error?.message || 'Error de la API');
      return new Response(JSON.stringify({ texto: j.content.map(c => c.text || '').join('') }), { headers: { ...cors, 'Content-Type': 'application/json' } });
    } catch (e) { return new Response(JSON.stringify({ error: e.message }), { headers: { ...cors, 'Content-Type': 'application/json' } }); }
  },
};
