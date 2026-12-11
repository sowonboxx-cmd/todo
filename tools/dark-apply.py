"""Régénère le bloc « MODE SOMBRE » de index.html : python3 tools/dark-apply.py"""
import re, subprocess, sys, os
here = os.path.dirname(os.path.abspath(__file__)); p = os.path.join(here, '..', 'index.html')
s = open(p).read()
A, B = '/* === MODE SOMBRE (généré par tools/dark-apply.py, ne pas modifier à la main) === */', '/* === FIN MODE SOMBRE === */'
if A in s: s = s[:s.index(A)] + s[s.index(B) + len(B):]
tmp = p + '.tmp'; open(tmp, 'w').write(s)
gen = subprocess.run([sys.executable, os.path.join(here, 'dark-gen.py'), tmp], capture_output=True, text=True, check=True).stdout
os.remove(tmp)
tokens = '''html[data-theme="dark"], html[data-theme="dark"] #v2, html[data-theme="dark"] #v2m {
    color-scheme: dark;
    --v-bg: #000000; --v-card: #1C1C1E; --v-ink: #F2F2F3; --v-ink2: #E6E6E8;
    --v-muted: #A1A1A6; --v-faint: #8A8A90; --v-line: #2A2A2C; --v-soft: #242426;
    --v-soft2: #242426; --v-chip: #2C2C2E; --v-seg: #1C1C1E; --v-check: #3A3A3C; --v-chk-ring: #5A5A5E;
    --v-red: #FF6B5E; --v-orange: #F2A33A; --v-green: #4CC27A; --v-gold: #F0C45A;
    --bg: #000000; --paper: #0E0E0F; --card: #1C1C1E; --ink: #F2F2F3; --muted: #A1A1A6; --faint: #8A8A90; --line: #2A2A2C; --line-soft: #242426;
  }
  html[data-theme="dark"], html[data-theme="dark"] body { background: #000; }
  html[data-theme="dark"] .vm-bar { background: rgba(38,38,40,.66); box-shadow: 0 6px 18px rgba(0,0,0,.4), inset 0 1px 0 rgba(255,255,255,.06); }
  html[data-theme="dark"] .vm-bar button { color: #b9b9bd; }
  html[data-theme="dark"] .vm-bar button.on { background: rgba(255,255,255,.13); color: #fff; }
  html[data-theme="dark"] .vm-bar button.add { background: #fff; color: #111; }
  html[data-theme="dark"] img { color-scheme: normal; }
  html[data-theme="dark"] .v-seg button.on { background: #3A3A3C; color: #fff; box-shadow: none; }
  html[data-theme="dark"] .v-opts-btn.on { background: #3A3A3C; color: #fff; }
  html[data-theme="dark"] .czi-go, html[data-theme="dark"] .cz-addbtn, html[data-theme="dark"] .cz-chip.on { color: #111; }
  html[data-theme="dark"] .lb-jpt, html[data-theme="dark"] .lb-mjp { color: #d2d2d6; }
  html[data-theme="dark"] .czv-notes { color: #f2f2f3; }
  html[data-theme="dark"] .lb-ms-seg.lb-ms-seg, html[data-theme="dark"] .lb-ms-row, html[data-theme="dark"] .lb-sh-list .lb-nx, html[data-theme="dark"] .lb-sh-fmt { background: #2c2c2e; border-color: transparent; color: #f2f2f3; }
  html[data-theme="dark"] .lb-ms-cvs .lb-cv { box-shadow: 0 0 0 2px #2c2c2e; }
  html[data-theme="dark"] .lb-ms-rt small, html[data-theme="dark"] .lb-sh-h h3 small, html[data-theme="dark"] .lb-sh-stat em, html[data-theme="dark"] .lb-sh-k, html[data-theme="dark"] .lb-sh-fmt small, html[data-theme="dark"] .lb-sh-empty, html[data-theme="dark"] .lb-allc small { color: #9a9aa0; }
  html[data-theme="dark"] .lb-ms-n { background: #242426; color: #f5a524; }
  html[data-theme="dark"] .lb-sh-x, html[data-theme="dark"] .lb-allp button { background: #2c2c2e; color: #f2f2f3; }
  html[data-theme="dark"] .lb-sh-stat > i { background: #2c2c2e; }
  html[data-theme="dark"] .lb-duo-h { background: #242426; border-color: #2a2a2c; }
  html[data-theme="dark"] .lb-duo-t { color: #9a9aa0; }
  html[data-theme="dark"] .lb-duo-all { color: #c7c7cc; }
  html[data-theme="dark"] .lb-duo-h.go:hover { background: #2a2a2c; border-color: #3a3a3c; }
  html[data-theme="dark"] .lb-duo-h.go:hover .lb-duo-all { background: #3a3a3c; }
  html[data-theme="dark"] .lb-duo .lb-nx { background: #1c1c1e; }
  html[data-theme="dark"] .lb-allp button.p1 { color: #ff6b5e; } html[data-theme="dark"] .lb-allp button.p2 { color: #f5a524; } html[data-theme="dark"] .lb-allp button.p3 { color: #7fa6f0; }
  html[data-theme="dark"] .lb-allp button.on { background: #f2f2f3; color: #111; }
  html[data-theme="dark"] .lb-pr.p2.p2 { background: #242426; color: #f5a524; }
  html[data-theme="dark"] .v-ev.v-ev { --ev-bg: rgba(99,218,56,.15); --ev-bar: #5BC43A; --ev-time: #6BD34A; }
  html[data-theme="dark"] .v-ev.v-ev:hover { --ev-bg: rgba(99,218,56,.21); }
  html[data-theme="dark"] .ag-pp.ag-pp { --p-card: #1C1C1E; --p-ink: #F2F2F3; --p-text: #D1D1D6; --p-faint: #8A8A90; --p-line: #2A2A2C; --p-soft: #2C2C2E; --p-blue: #3D7EE8; --p-blue-bg: rgba(61,126,232,.16); --p-green: #6BD34A; --p-green-bg: rgba(99,218,56,.14); --p-btn: #F2F2F3; --p-btn-ink: #111; box-shadow: 0 30px 80px rgba(0,0,0,.6); }
  html[data-theme="dark"] .ag-bd.ag-bd { background: rgba(0,0,0,.5); }
  html[data-theme="dark"] .tcal.tcal, html[data-theme="dark"] .tcal-mob.tcal-mob { --cal-ev-bg: rgba(99,218,56,.15); --cal-ev-bar: #5BC43A; --cal-ev-t: #6BD34A; --cal-today-bg: #232325; --cal-out: #161618; }
  html[data-theme="dark"] .v-col-body.v-col-body { scrollbar-color: rgba(255,255,255,.2) transparent; }
  html[data-theme="dark"] .v-col-body.v-col-body::-webkit-scrollbar-thumb { background: rgba(255,255,255,.2); }
  html[data-theme="dark"] [data-task-sheet][data-task-sheet] { --td-btn-bg: #2C2C2E; }
  html[data-theme="dark"] .td-act.td-act { color: #E5E5EA; } html[data-theme="dark"] .td-act.td-act svg { color: #A1A1A6; } html[data-theme="dark"] .td-act.td-act:hover { background: #3A3A3C; }
  html[data-theme="dark"] .td-prio.td-prio button.on { background: #3A3A3C; }
  html[data-theme="dark"] .td-actbar.td-actbar { border-top-color: #2A2A2C; background: var(--card, #1C1C1E); }
  html[data-theme="dark"] [data-task-sheet] .td-tcat.td-tcat.empty { color: #C7C7CC !important; }
  html[data-theme="dark"] .tcal-dots i.g.g { background: var(--cal-ev-bar); }
  html[data-theme="dark"] .tcal-dots i.r.r { background: var(--v-red); }
  html[data-theme="dark"] .tcal-ev.tcal-ev:hover, html[data-theme="dark"] .tcal-sp.tcal-sp:hover { background: rgba(99,218,56,.22); }
  html[data-theme="dark"] .czph-d.czph-d { color: #c7c7cc; }
  html[data-theme="dark"] .czph-h.czph-h b { color: #f2f2f3; }
  html[data-theme="dark"] .vm-views.vm-views:has(.lb-hbtn) { background: none; }
  html[data-theme="dark"] .vm-views .lb-hbtn.lb-hbtn { background: #1c1c1e; color: #f2f2f3; }
  html[data-theme="dark"] .lb-hsearch.lb-hsearch, html[data-theme="dark"] .lb-mm.lb-mm, html[data-theme="dark"] .lb-md.lb-md { background: #1c1c1e; }
  html[data-theme="dark"] .lb-hsearch.lb-hsearch { color: #8e8e93; }
  html[data-theme="dark"] .lb-hsearch.lb-hsearch input { color: #f2f2f3; }
  html[data-theme="dark"] .lb-mm-tabs.lb-mm-tabs button { color: #8e8e93; background: none; }
  html[data-theme="dark"] .lb-mm-tabs.lb-mm-tabs button b { color: #c7c7cc; }
  html[data-theme="dark"] .lb-mm-tabs.lb-mm-tabs button.on { background: #3a3a3c; color: #c7c7cc; }
  html[data-theme="dark"] .lb-mm-tabs.lb-mm-tabs button.on b { color: #f2f2f3; }
  html[data-theme="dark"] .lb-mm-tabs.lb-mm-tabs .lb-sf[style*="#8b8b8b"] { color: #c7c7cc !important; }
  html[data-theme="dark"] .lb-mm-bar.lb-mm-bar { color: #a1a1a6; }
  html[data-theme="dark"] .lb-mm-bar.lb-mm-bar b { color: #7fa6f0; }
  html[data-theme="dark"] .lb-mm-bar.lb-mm-bar .lb-ms-tr { background: #2c2c2e; }
  html[data-theme="dark"] .lb-mm-bar.lb-mm-bar .lb-ms-tr i { background: #4c7be0; }
  html[data-theme="dark"] .lb-mm-bar.lb-mm-bar svg { stroke: #8e8e93; }
  html[data-theme="dark"] .lb-md-sep.lb-md-sep { background: #2c2c2e; }
  html[data-theme="dark"] .lb-md.lb-md .lb-ms-cvs .lb-cv { box-shadow: 0 0 0 2px #1c1c1e; }
  html[data-theme="dark"] .lb-md.lb-md .lb-ms-rt b { color: #f2f2f3; }
  html[data-theme="dark"] .lb-md.lb-md .lb-ms-rt small { color: #a1a1a6; }
  html[data-theme="dark"] .lb-md-p.lb-md-p.p1 { color: #ff6b5e; }
  html[data-theme="dark"] .lb-md-p.lb-md-p.p2 { color: #f5a524; }
  html[data-theme="dark"] .lb-md-p.lb-md-p.p3 { color: #a1a1a6; }
  html[data-theme="dark"] .lb-viewer.lb-viewer { background: #000; color: #fff; }
  html[data-theme="dark"] .lb-vw-top.lb-vw-top { color: #d6d4ce; }
  html[data-theme="dark"] .lb-vw-top.lb-vw-top b { color: #fff; }
  html[data-theme="dark"] .lb-vw-b.lb-vw-b, html[data-theme="dark"] .lb-vw-nav.lb-vw-nav { background: rgba(255,255,255,.1); color: #fff; }
  html[data-theme="dark"] .lb-tr .vm-switch.on[data-lb-trd] { background: #30A46C; }
  html[data-theme="dark"] .czv-snew b { box-shadow: inset 0 0 0 1.5px #5a5a5e; color: #a1a1a6 !important; }
  html[data-theme="dark"] .qp-optmenu .qp-push { border-top-color: #2C2C2E; color: #7FA6F0; }
  html[data-theme="dark"] .push-row { color: #7FA6F0; }
  html[data-theme="dark"] .qp-optmenu .qp-push.info, html[data-theme="dark"] .push-row.info { color: #A1A1A6; }
  html[data-theme="dark"] .lb-sqs .lb-sq.img, html[data-theme="dark"] .lb-sqs .lb-sq.img:hover { background: #1f1f1f; border-color: transparent; color: #fff; }
  html[data-theme="dark"] .v-cat, html[data-theme="dark"] .v-block, html[data-theme="dark"] .v-tcat { background: color-mix(in srgb, var(--c-bg) 9%, #1C1C1E); }
  html[data-theme="dark"] .v-cat.active-cat { background: color-mix(in srgb, var(--c-fg) 24%, #1C1C1E); }
  html[data-theme="dark"] .v-cat-name, html[data-theme="dark"] .v-cat-btn, html[data-theme="dark"] .v-page svg, html[data-theme="dark"] .v-block-head h2, html[data-theme="dark"] .v-count-sq, html[data-theme="dark"] .v-tcat { color: color-mix(in srgb, var(--c-fg) 45%, #fff); }
  html[data-theme="dark"] .v-count-sq { background: #2C2C2E; }
'''
block = A + '\n  ' + tokens + '\n' + gen + '\n  ' + B + '\n'
s = s.replace('</style>', block + '</style>', 1)
open(p, 'w').write(s)
print('ok', gen.count('\n'))
