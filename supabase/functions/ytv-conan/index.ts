// Prochains épisodes de Détective Conan d'après le site officiel ytv (data/caseTop.json, sans CORS).
const H = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=1800' };
let cache: { at: number; body: string } | null = null;
Deno.serve(async () => {
  if (cache && Date.now() - cache.at < 30 * 60e3) return new Response(cache.body, { headers: H });
  try {
    const r = await fetch('https://www.ytv.co.jp/conan/data/caseTop.json', { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!r.ok) throw new Error('ytv ' + r.status);
    const items = await r.json();
    const eps = (items || []).map((x: any) => x?.data).filter((d: any) => d?.episode && d?.onair_date)
      .map((d: any) => ({ episode: String(d.episode), date: d.onair_date, time: d.onair_time || '', title: d.title || '' }));
    const body = JSON.stringify({ at: new Date().toISOString(), eps });
    cache = { at: Date.now(), body };
    return new Response(body, { headers: H });
  } catch (e) {
    if (cache) return new Response(cache.body, { headers: H });
    return new Response(JSON.stringify({ error: String(e) }), { status: 502, headers: H });
  }
});
