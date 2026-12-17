// Fonction Supabase « widget » : données du widget iPhone (Scriptable), en lecture seule.
// Accès par une clé rangée dans la table widget_keys (paramètre ?key=) : pas de mot de passe sur le téléphone.
// Renvoie Today et Demain : rendez-vous des calendriers (agenda_sources) et tâches, + nombre de tâches en retard.
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';
import { expand, parisToday, addDays } from './ics.js';

const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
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
const PRIO: Record<string, number> = { high: 0, med: 1, low: 2, none: 3 };

Deno.serve(async (req) => {
  const key = new URL(req.url).searchParams.get('key') || '';
  if (!key) return json({ error: 'clé manquante' }, 401);
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: k } = await sb.from('widget_keys').select('key').eq('key', key).maybeSingle();
  if (!k) return json({ error: 'clé inconnue' }, 401);

  const today = parisToday(), tomorrow = addDays(today, 1);
  const [{ data: todos }, { data: pages }, { data: sources }, { data: bdays }, { data: projects }] = await Promise.all([
    sb.from('todos').select('id,title,due_date,due_time,priority,repeat_rule,page_id,position').eq('is_archived', false).eq('is_done', false).is('parent_todo_id', null).lte('due_date', tomorrow),
    sb.from('pages').select('id,page_type,title,project_id,is_archived'),
    sb.from('agenda_sources').select('name,url,color').eq('enabled', true),
    sb.from('birthdays').select('name,month,day,year'),
    sb.from('projects').select('id,name'),
  ]);
  const projName = new Map((projects || []).map((p: any) => [p.id, p.name]));
  const pageWhere = new Map((pages || []).map((p: any) => [p.id, [projName.get(p.project_id), p.title].filter(Boolean).join(' › ')]));
  const archived = new Set((pages || []).filter((p: any) => p.is_archived).map((p: any) => p.id));
  const docs = new Set((pages || []).filter((p: any) => p.page_type === 'doc').map((p: any) => p.id));
  const list = (todos || []).filter((t: any) => !docs.has(t.page_id) && !archived.has(t.page_id));
  const daily = (t: any) => t.repeat_rule === 'Every day' || t.repeat_rule === 'Daily';
  const dayOf = (t: any) => (daily(t) ? today : t.due_date);

  // sous-tâches (x / y) des tâches affichées
  const shown = list.filter((t: any) => dayOf(t) === today || dayOf(t) === tomorrow);
  const subs = new Map<string, { done: number; all: number }>();
  if (shown.length) {
    const { data: st } = await sb.from('subtasks').select('todo_id,is_done').in('todo_id', shown.map((t: any) => t.id)).eq('is_archived', false);
    (st || []).forEach((s: any) => { const o = subs.get(s.todo_id) || { done: 0, all: 0 }; o.all++; if (s.is_done) o.done++; subs.set(s.todo_id, o); });
  }
  const sortT = (a: any, b: any) => (PRIO[a.priority] ?? 3) - (PRIO[b.priority] ?? 3) || (a.due_time || '99').localeCompare(b.due_time || '99') || (a.position || 0) - (b.position || 0);
  const tasksFor = (d: string) => list.filter((t: any) => dayOf(t) === d).sort(sortT).map((t: any) => {
    const s = subs.get(t.id);
    return { title: t.title, priority: t.priority || 'none', time: t.due_time ? String(t.due_time).slice(0, 5) : null, sub: s && s.all ? `${s.done}/${s.all}` : null, where: pageWhere.get(t.page_id) || '' };
  });

  // rendez-vous du 1er du mois jusqu'à la fin du mois +2 (calendrier du widget Claude)
  const y = +today.slice(0, 4), m = +today.slice(5, 7);
  const rangeFrom = today.slice(0, 8) + '01';
  const rangeTo = new Date(Date.UTC(y, m + 2, 0)).toISOString().slice(0, 10);
  const events: any[] = [], range: any[] = [];
  await Promise.all((sources || []).map(async (s: any) => {
    try {
      expand(await fetchIcs(s.url), rangeFrom, rangeTo, s.name).forEach((e: any) => {
        range.push({ date: e.date, allDay: e.allDay, start: e.start, end: e.end, title: e.title });
        if (e.date === today || e.date === tomorrow) events.push({ date: e.date, allDay: e.allDay, start: e.start, end: e.end, title: e.title, location: (e.location || '').split('\n')[0], link: e.link });
      });
    }
    catch (_) { /* calendrier indisponible : on affiche quand même les tâches */ }
  }));
  range.sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')));
  events.sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')));
  const bd = (d: string) => (bdays || []).filter((b: any) => b.month === +d.slice(5, 7) && b.day === +d.slice(8, 10)).map((b: any) => ({ name: b.name, age: b.year ? +d.slice(0, 4) - b.year : null }));
  const lateList = list.filter((t: any) => !daily(t) && t.due_date && t.due_date < today);
  const late = lateList.length;
  // tâches en retard : les plus récentes d'abord (40 au plus)
  const overdue = lateList.sort((a: any, b: any) => b.due_date.localeCompare(a.due_date) || (PRIO[a.priority] ?? 3) - (PRIO[b.priority] ?? 3)).slice(0, 40)
    .map((t: any) => ({ title: t.title, priority: t.priority || 'none', date: t.due_date, where: pageWhere.get(t.page_id) || '' }));

  return json({
    today: { date: today, events: events.filter(e => e.date === today), tasks: tasksFor(today), birthdays: bd(today) },
    tomorrow: { date: tomorrow, events: events.filter(e => e.date === tomorrow), tasks: tasksFor(tomorrow), birthdays: bd(tomorrow) },
    late, overdue, range: { from: rangeFrom, to: rangeTo, events: range }, at: new Date().toISOString(),
  });
});
