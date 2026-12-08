// Ultimate Dashboard — widget iPhone (grand format) : Today + Demain
// À coller dans l'app Scriptable (gratuite). Lit la fonction Supabase « widget » en lecture seule.
// La clé d'accès (KEY) est propre à votre téléphone : ne pas la publier.
const KEY = 'COLLER_LA_CLE_ICI';
const API = 'https://pjjpsvohzeueoivtbenp.supabase.co/functions/v1/widget?key=' + encodeURIComponent(KEY);
const APP_URL = 'https://baka.willskyice.com/';

// couleurs de l'app (clair / sombre)
const C = {
  bg: Color.dynamic(new Color('#FFFFFF'), new Color('#1C1C1E')),
  ink: Color.dynamic(new Color('#1F1F1F'), new Color('#F2F2F3')),
  muted: Color.dynamic(new Color('#6B6B6B'), new Color('#A1A1A6')),
  faint: Color.dynamic(new Color('#9A9A9A'), new Color('#7D7D83')),
  line: Color.dynamic(new Color('#EFEEEA'), new Color('#2A2A2C')),
  evBg: Color.dynamic(new Color('#4FAF2F', 0.17), new Color('#63DA38', 0.15)),
  evBar: Color.dynamic(new Color('#4FAF2F'), new Color('#5BC43A')),
  evTime: Color.dynamic(new Color('#2E8A1E'), new Color('#6BD34A')),
  red: Color.dynamic(new Color('#C8342B'), new Color('#FF6B5E')),
  blue: Color.dynamic(new Color('#3E72A6'), new Color('#5B8FD0')),
  amber: Color.dynamic(new Color('#B4842B'), new Color('#E0A43A')),
  box: Color.dynamic(new Color('#C4C3BD'), new Color('#5A5A5E')),
  gift: new Color('#F5A524'),
};
const PRIO = { high: C.red, med: C.amber, low: C.blue };
const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const dayLabel = (iso) => { const d = new Date(iso + 'T12:00:00'); return DAYS[d.getDay()] + ' ' + d.getDate(); };

async function load() {
  const fm = FileManager.local(), cache = fm.joinPath(fm.cacheDirectory(), 'ud-widget.json');
  try {
    const r = new Request(API); r.timeoutInterval = 20;
    const d = await r.loadJSON();
    if (d.error) throw new Error(d.error);
    fm.writeString(cache, JSON.stringify(d));
    return d;
  } catch (e) {
    if (fm.fileExists(cache)) return JSON.parse(fm.readString(cache)); // hors ligne : dernière version connue
    throw e;
  }
}

function text(stack, s, font, color, lines = 1) {
  const t = stack.addText(s); t.font = font; t.textColor = color; t.lineLimit = lines; return t;
}
function header(w, title, date, right) {
  const h = w.addStack(); h.centerAlignContent();
  text(h, title, Font.boldSystemFont(15), C.ink);
  h.addSpacer(6);
  text(h, dayLabel(date).toUpperCase(), Font.semiboldSystemFont(10.5), C.faint);
  h.addSpacer();
  if (right) text(h, right, Font.semiboldSystemFont(11), C.red);
}
function eventRow(w, e) {
  const row = w.addStack(); row.backgroundColor = C.evBg; row.cornerRadius = 9; row.size = new Size(0, 36);
  const bar = row.addStack(); bar.backgroundColor = C.evBar; bar.size = new Size(3, 36);
  row.addSpacer(8);
  const tcol = row.addStack(); tcol.layoutVertically(); tcol.size = new Size(36, 0);
  tcol.addSpacer();
  text(tcol, e.allDay ? 'Jour' : (e.start || '…'), Font.boldSystemFont(11.5), C.evTime);
  if (!e.allDay && e.end) text(tcol, e.end, Font.systemFont(10), C.faint);
  tcol.addSpacer();
  row.addSpacer(6);
  const col = row.addStack(); col.layoutVertically();
  col.addSpacer();
  text(col, e.title, Font.semiboldSystemFont(12.5), C.ink);
  const meta = e.location || (/meet\.google/.test(e.link) ? 'Google Meet' : /zoom\.us/.test(e.link) ? 'Zoom' : /teams\.microsoft/.test(e.link) ? 'Teams' : '');
  if (meta) {
    const m = col.addStack(); m.centerAlignContent();
    const ic = m.addImage(SFSymbol.named(e.location ? 'mappin' : 'video.fill').image); ic.imageSize = new Size(9, 9); ic.tintColor = C.evBar;
    m.addSpacer(3);
    text(m, meta, Font.systemFont(10.5), C.muted);
  }
  col.addSpacer();
  row.addSpacer(); // la carte va jusqu'au bord droit
}
function taskRow(w, t, first) {
  if (!first) { const l = w.addStack(); l.backgroundColor = C.line; l.size = new Size(0, 0.5); l.addSpacer(); }
  const row = w.addStack(); row.centerAlignContent(); row.setPadding(4, 0, 4, 0);
  const box = row.addStack(); box.size = new Size(12, 12); box.cornerRadius = 3.5; box.borderWidth = 1.5; box.borderColor = PRIO[t.priority] || C.box;
  row.addSpacer(8);
  text(row, t.title, Font.systemFont(12.5), C.ink);
  row.addSpacer();
  const right = t.sub || t.time;
  if (right) text(row, right, Font.systemFont(10.5), C.faint);
}
function birthdays(w, list) {
  list.forEach(b => {
    const r = w.addStack(); r.centerAlignContent(); r.setPadding(1, 0, 3, 0);
    const ic = r.addImage(SFSymbol.named('gift.fill').image); ic.imageSize = new Size(10, 10); ic.tintColor = C.gift;
    r.addSpacer(5);
    text(r, 'Anniversaire de ' + b.name + (b.age ? ' · ' + b.age + ' ans' : ''), Font.systemFont(11), C.muted);
  });
}
// une journée, dans une hauteur donnée (rendez-vous 41 pt, tâche 22 pt)
function day(w, d, budget) {
  w.addSpacer(6);
  birthdays(w, d.birthdays || []); budget -= (d.birthdays || []).length * 15;
  const evs = d.events.slice(0, Math.max(1, Math.min(3, Math.floor((budget - 15) / 41))));
  evs.forEach((e, i) => { if (i) w.addSpacer(5); eventRow(w, e); });
  budget -= evs.length * 41;
  if (evs.length && d.tasks.length) w.addSpacer(4);
  let n = Math.max(0, Math.floor((budget - 15) / 22));
  if (n >= d.tasks.length) n = d.tasks.length;
  d.tasks.slice(0, n).forEach((t, i) => taskRow(w, t, i === 0));
  const more = d.tasks.length - n + (d.events.length - evs.length);
  if (more > 0) { w.addSpacer(2); text(w, '+ ' + more + (more > 1 ? ' autres' : ' autre'), Font.systemFont(10.5), C.faint); }
  if (!evs.length && !d.tasks.length) text(w, 'Rien de prévu', Font.systemFont(12), C.faint);
}

async function build() {
  const w = new ListWidget();
  w.backgroundColor = C.bg; w.setPadding(14, 14, 12, 14); w.url = APP_URL;
  w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
  let d;
  try { d = await load(); }
  catch (e) { text(w, 'Dashboard indisponible', Font.semiboldSystemFont(13), C.ink); text(w, String(e.message || e), Font.systemFont(11), C.faint, 3); return w; }
  const size = (config.widgetFamily || 'large');
  // seuls les petits formats sont serrés ; tout le reste (grand, Affichage du jour…) a la place du grand widget
  const total = (size === 'small' || size === 'medium') ? 140 : 330;
  // Today prend un peu plus de place que Demain
  const need = (x) => x.events.length * 41 + x.tasks.length * 22 + (x.birthdays || []).length * 15 + 20;
  let tb = Math.round(total * 0.52);
  if (need(d.tomorrow) < total - tb) tb = total - need(d.tomorrow);
  header(w, 'Today', d.today.date, d.late ? d.late + ' en retard' : '');
  day(w, d.today, Math.min(tb, need(d.today)));
  if (size !== 'small' && size !== 'medium') {
    w.addSpacer(8);
    const s = w.addStack(); s.backgroundColor = C.line; s.size = new Size(0, 0.5); s.addSpacer();
    w.addSpacer(8);
    header(w, 'Demain', d.tomorrow.date, '');
    day(w, d.tomorrow, total - Math.min(tb, need(d.today)) - 36);
  }
  w.addSpacer();
  return w;
}

const widget = await build();
if (config.runsInWidget) Script.setWidget(widget);
else await widget.presentLarge();
Script.complete();
