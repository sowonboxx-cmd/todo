// Lecture d'un calendrier iCal (.ics) et dépliage des rendez-vous sur une période.
// Sans dépendance : utilisé par la fonction « agenda » (Deno) et testable avec Node.
const TZ = 'Europe/Paris';
const pad = (n) => String(n).padStart(2, '0');
// heure de Paris d'un instant UTC
function parisParts(ms) {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
  const p = Object.fromEntries(f.formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour === '24' ? '00' : p.hour}:${p.minute}` };
}
// "20261208T123000Z" | "20261208T123000" (heure locale) | "20261208" (journée entière)
function parseDT(val, params) {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(val.trim());
  if (!m) return null;
  const [, y, mo, d, h, mi, , z] = m;
  if (h === undefined || /VALUE=DATE(?!-)/.test(params || '')) return { allDay: true, date: `${y}-${mo}-${d}`, time: null, key: `${y}${mo}${d}` };
  if (z) { const p = parisParts(Date.UTC(+y, +mo - 1, +d, +h, +mi)); return { allDay: false, date: p.date, time: p.time, key: `${y}${mo}${d}T${h}${mi}Z` }; }
  return { allDay: false, date: `${y}-${mo}-${d}`, time: `${h}:${mi}`, key: `${y}${mo}${d}T${h}${mi}` }; // TZID : gardée telle quelle (Paris)
}
const unesc = (s) => s.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');
function parseICS(text) {
  const lines = text.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/);
  const events = []; let cur = null; let depth = 0;
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') { cur = { exdates: [], attach: [] }; depth = 0; continue; }
    if (!cur) continue;
    if (line.startsWith('BEGIN:')) { depth++; continue; }
    if (line.startsWith('END:') && line !== 'END:VEVENT') { depth--; continue; }
    if (line === 'END:VEVENT') { events.push(cur); cur = null; continue; }
    if (depth > 0) continue; // VALARM…
    if (line.startsWith('ATTACH')) { // pièce jointe : les paramètres (nom de fichier entre guillemets) peuvent contenir « : »
      const u = /:(https?:\/\/[^"]+)$/.exec(line);
      if (u) cur.attach.push({ url: u[1], type: (/FMTTYPE=([^;:]+)/.exec(line) || [])[1] || '', name: (/FILENAME=(?:"([^"]+)"|([^;:]+))/.exec(line) || []).slice(1).find(Boolean) || '' });
      continue;
    }
    const i = line.indexOf(':'); if (i < 0) continue;
    const head = line.slice(0, i), val = line.slice(i + 1);
    const [name, ...ps] = head.split(';'); const params = ps.join(';');
    if (name === 'UID') cur.uid = val;
    else if (name === 'SUMMARY') cur.title = unesc(val);
    else if (name === 'LOCATION') cur.location = unesc(val);
    else if (name === 'DESCRIPTION') cur.desc = unesc(val);
    else if (name === 'URL') cur.url = val;
    else if (name === 'DTSTART') cur.start = parseDT(val, params);
    else if (name === 'DTEND') cur.end = parseDT(val, params);
    else if (name === 'RRULE') cur.rrule = Object.fromEntries(val.split(';').map(kv => kv.split('=')));
    else if (name === 'EXDATE') val.split(',').forEach(v => { const d = parseDT(v, params); if (d) cur.exdates.push(d.date + (d.time || '')); });
    else if (name === 'RECURRENCE-ID') cur.recurrenceId = parseDT(val, params);
    else if (name === 'STATUS') cur.status = val;
  }
  return events;
}
const toDate = (s) => new Date(s + 'T12:00:00Z');
const iso = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const addDays = (s, n) => { const d = toDate(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const dayDiff = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
const WD = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
// dates (AAAA-MM-JJ) des occurrences d'un rendez-vous répété, entre from et to
function occurrences(ev, from, to) {
  const r = ev.rrule, start = ev.start.date;
  const freq = r.FREQ, interval = +(r.INTERVAL || 1), count = r.COUNT ? +r.COUNT : Infinity;
  const until = r.UNTIL ? parseDT(r.UNTIL, '').date : '9999-12-31';
  const byday = r.BYDAY ? r.BYDAY.split(',').map(x => x.slice(-2)) : null;
  const out = []; let n = 0;
  const push = (d) => { if (d < start || d > until || n >= count) return false; n++; if (d >= from && d <= to) out.push(d); return true; };
  if (freq === 'DAILY') {
    for (let d = start; d <= to && d <= until && n < count; d = addDays(d, interval)) push(d);
  } else if (freq === 'WEEKLY') {
    const days = byday || [WD[toDate(start).getUTCDay()]];
    // semaine de départ (lundi)
    const sd = toDate(start); const mon = addDays(start, -((sd.getUTCDay() + 6) % 7));
    for (let w = mon; w <= to && w <= until && n < count; w = addDays(w, 7 * interval))
      for (let k = 0; k < 7; k++) { const d = addDays(w, k); if (days.includes(WD[toDate(d).getUTCDay()])) push(d); }
  } else if (freq === 'MONTHLY') {
    const sd = toDate(start);
    for (let i = 0; i < 1200 && n < count; i += interval) {
      const y = sd.getUTCFullYear() + Math.floor((sd.getUTCMonth() + i) / 12), m = (sd.getUTCMonth() + i) % 12;
      const d = `${y}-${pad(m + 1)}-${pad(sd.getUTCDate())}`;
      if (d > to || d > until) break;
      if (new Date(d + 'T12:00:00Z').getUTCMonth() === m) push(d);
    }
  } else if (freq === 'YEARLY') {
    const sd = toDate(start);
    for (let y = sd.getUTCFullYear(); n < count; y += interval) {
      const d = `${y}-${pad(sd.getUTCMonth() + 1)}-${pad(sd.getUTCDate())}`;
      if (d > to || d > until) break; push(d);
    }
  }
  return out;
}
// tous les rendez-vous d'un calendrier entre from et to (dates AAAA-MM-JJ, heure de Paris)
export function expand(text, from, to, cal) {
  const evs = parseICS(text).filter(e => e.start && e.status !== 'CANCELLED');
  const overrides = new Map();
  evs.filter(e => e.recurrenceId).forEach(e => overrides.set(e.uid + '|' + e.recurrenceId.date, e));
  const out = [];
  const add = (e, date) => {
    const len = e.end && e.end.date ? dayDiff(e.start.date, e.end.date) : 0;
    const allDay = e.start.allDay;
    const lastDay = allDay ? addDays(date, Math.max(0, len - 1)) : addDays(date, Math.max(0, len));
    const link = (e.location && /^https?:\/\//.test(e.location) ? e.location : null) || e.url || ((e.desc || '').match(/https:\/\/meet\.google\.com\/[\w-]+|https:\/\/[\w.]*zoom\.us\/j\/\S+|https:\/\/teams\.microsoft\.com\/\S+/) || [null])[0];
    // un rendez-vous sur plusieurs jours apparaît chaque jour
    for (let d = date; d <= lastDay; d = addDays(d, 1)) {
      if (d < from || d > to) continue;
      out.push({ id: (e.uid || '') + '|' + d, cal, date: d, allDay, start: allDay ? null : (d === date ? e.start.time : null), end: allDay ? null : (d === lastDay && e.end ? e.end.time : null), title: e.title || '(Sans titre)', desc: e.desc || '', url: e.url || '', attach: e.attach || [], endDate: e.end ? e.end.date : null, location: e.location && !/^https?:\/\//.test(e.location) ? e.location : '', link: link || '' });
    }
  };
  for (const e of evs) {
    if (e.recurrenceId) { add(e, e.start.date); continue; }
    if (!e.rrule) { add(e, e.start.date); continue; }
    for (const d of occurrences(e, addDays(from, -31), to)) {
      if (e.exdates.some(x => x.startsWith(d))) continue;
      if (overrides.has(e.uid + '|' + d)) continue;
      add(e, d);
    }
  }
  return out.sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || '')));
}
export function parisToday() { return parisParts(Date.now()).date; }
export { addDays };
