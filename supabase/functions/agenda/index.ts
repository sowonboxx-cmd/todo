// Fonction Supabase « agenda » : lit les calendriers externes (adresses iCal privées rangées dans
// la table agenda_sources) et les anniversaires (table birthdays), et renvoie à l'app les
// rendez-vous des prochaines semaines, déjà dépliés et à l'heure de Paris.
// Les adresses restent dans la base : rien de personnel dans ce fichier.
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';
import { expand, parisToday, addDays } from './ics.js';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

// petit cache en mémoire (la fonction reste chaude quelques minutes) : 10 min par calendrier
const CACHE = new Map<string, { at: number; text: string }>();
async function fetchIcs(url: string) {
  const u = url.replace(/^webcal:/i, 'https:');
  const c = CACHE.get(u);
  if (c && Date.now() - c.at < 10 * 60 * 1000) return c.text;
  const r = await fetch(u, { headers: { 'User-Agent': 'UltimateDashboard/1.0' } });
  if (!r.ok) throw new Error(`calendrier ${r.status}`);
  const text = await r.text();
  CACHE.set(u, { at: Date.now(), text });
  return text;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const auth = req.headers.get('Authorization') || '';
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
  const { data: user } = await sb.auth.getUser();
  if (!user?.user) return json({ error: 'non connecté' }, 401);

  let days = 62, b: any = null;
  try { b = await req.json(); if (b && b.days) days = Math.min(120, Math.max(7, +b.days)); } catch (_) { /* pas de corps */ }
  let from = addDays(parisToday(), -1), to = addDays(parisToday(), days);
  // période libre (vue Calendrier) : { from, to } en AAAA-MM-JJ, 400 jours au plus
  const isoRe = /^\d{4}-\d{2}-\d{2}$/;
  if (b && isoRe.test(b.from || '') && isoRe.test(b.to || '') && b.from <= b.to) {
    from = b.from; to = b.to < addDays(from, 400) ? b.to : addDays(from, 400);
  }

  const [{ data: sources }, { data: bdays }] = await Promise.all([
    sb.from('agenda_sources').select('id,name,url,color').eq('enabled', true),
    sb.from('birthdays').select('name,month,day,year'),
  ]);
  const events: unknown[] = [], errors: string[] = [];
  await Promise.all((sources || []).map(async (s: any) => {
    try { expand(await fetchIcs(s.url), from, to, s.name).forEach((e: any) => events.push({ ...e, color: s.color || null })); }
    catch (e) { errors.push(`${s.name} : ${(e as Error).message}`); }
  }));
  // anniversaires : une ligne par an, dans la période
  const birthdays: unknown[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const m = +d.slice(5, 7), dd = +d.slice(8, 10);
    (bdays || []).filter((b: any) => b.month === m && b.day === dd).forEach((b: any) =>
      birthdays.push({ date: d, name: b.name, age: b.year ? +d.slice(0, 4) - b.year : null }));
  }
  (events as any[]).sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')));
  return json({ from, to, events, birthdays, errors, at: new Date().toISOString() });
});
