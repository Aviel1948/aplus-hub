# Builds the four teacher documents of a lesson from one spec file:
#   open.html    – lesson plan BEFORE the lesson: a plan page (goals, prior knowledge, board map, timed run sheet),
#                  then one page per board stage: what to write (numbered in writing order) + the teacher's flow.
#   close.html   – lesson plan AFTER the lesson: same structure, practice on the board.
#   worksheet.html – self-work sheet for students (no answers).
#   answers.html – the full solutions, in a separate file.
# Usage (repo root):  python3 tools/lesson-docs.py tools/docs/<lesson-id>.py
#   then:  node tools/html-pdf.cjs t/4e9dcf9c89e0/<id>/{open,close,worksheet,answers}.html
#          node tools/brand-pdf.cjs t/4e9dcf9c89e0/<id>/<name>.pdf   (each)
# The spec is a Python file that defines META, OPEN, CLOSE, WORKSHEET (see tools/docs/current-world.py).
# Styles and embedded fonts come from the board stylesheet of lesson 12, so every document looks the same.
import os, re, runpy, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPEC = runpy.run_path(sys.argv[1])
META, OPEN, CLOSE, WS = SPEC['META'], SPEC['OPEN'], SPEC['CLOSE'], SPEC['WORKSHEET']
OUT = os.path.join(ROOT, 't/4e9dcf9c89e0', META['id'])
os.makedirs(OUT, exist_ok=True)

head = open(os.path.join(ROOT, 'tools/docs/board-head.html'), encoding='utf8').read()  # board stylesheet + embedded fonts
head = re.sub(r'<title>.*?</title>', '<title>{T}</title>', head, count=1)
CSS = '''
/* ── lesson-plan layout (tools/lesson-docs.py) ── */
.plan h1 { font-size: 24pt; margin: 0; }
.kick { font-size: 12pt; font-weight: 900; letter-spacing: .02em; border: 2px solid #111; border-radius: 99px; padding: 0 10px; align-self: flex-start; }
.chips { display: flex; gap: 2mm; flex-wrap: wrap; font-size: 11.5pt; }
.chips span { border: 1.5px solid #111; border-radius: 99px; padding: 0 8px; }
.cols { display: grid; grid-template-columns: 1fr 1fr; gap: 4mm; }
.box { border: 2px solid #111; border-radius: 8px; padding: 2mm 4mm; font-size: 12pt; }
.box h3 { margin: 0 0 1mm; font-size: 13pt; }
.box ul, .box ol { margin: 0; padding-inline-start: 6mm; }
.flowbar { display: grid; grid-auto-flow: column; gap: 2mm; font-size: 11.5pt; }
.flowbar div { border: 2px solid #111; border-radius: 8px; padding: 1.5mm 3mm; text-align: center; }
.flowbar div.on { background: #111; color: #fff; }
.flowbar b { display: block; font-size: 13pt; }
table.run { width: 100%; border-collapse: collapse; font-size: 10.5pt; line-height: 1.35; }
table.run th { background: #111; color: #fff; text-align: start; padding: 1.2mm 2mm; font-size: 10.5pt; }
table.run td { border-bottom: 1px solid #999; padding: 1.2mm 2mm; vertical-align: top; }
table.run td.t { white-space: nowrap; font-weight: 900; }
.map { display: grid; grid-template-columns: 1fr 1.4fr 1fr; border: 3px solid #111; border-radius: 8px; min-height: 30mm; font-size: 11pt; }
.map div { padding: 2mm 3mm; border-inline-start: 2px dashed #111; }
.map div:first-child { border-inline-start: 0; }
.map b { display: block; font-size: 12pt; }
.stand { border: 2.5px solid #111; border-radius: 8px; padding: 2mm 4mm; font-size: 11.5pt; background: #f2f2f2; }
/* stage pages: the board, numbered in writing order, then the teacher's flow */
.stage .board { flex: 1 1 auto; min-height: 0; padding-inline-start: 11mm; counter-reset: w; }
.stage .board .fit { display: flex; flex-direction: column; gap: 3mm; transform-origin: top right; }
.stage .board .fit > * { position: relative; }
.stage .board .chain { flex-wrap: wrap; row-gap: 1.5mm; }
.plan .box { font-size: 11pt; }
table.run { font-size: 10pt; }
.stage .board .fit > *:not(.nonum)::before { counter-increment: w; content: counter(w); position: absolute; inset-inline-start: -9.5mm; top: .5mm;
  width: 6.4mm; height: 6.4mm; border-radius: 50%; background: #111; color: #fff; font: 900 10.5pt/6.4mm Heebo, sans-serif; text-align: center; font-style: normal; }
.bh { display: flex; justify-content: space-between; align-items: baseline; font-size: 11pt; font-weight: 800; margin-bottom: -2mm; }
.flow { display: grid; grid-template-columns: 22mm 1fr; border: 2px solid #111; border-radius: 8px; overflow: hidden; font-size: 11pt; line-height: 1.4; flex: 0 0 auto; }
.flow > b { background: #111; color: #fff; padding: 1.1mm 2mm; border-top: 1px solid #555; font-size: 10.5pt; }
.flow > div { padding: 1.1mm 3mm; border-top: 1px solid #bbb; }
.flow > b:first-child, .flow > b:first-child + div { border-top: 0; }
.flow ul { margin: 0; padding-inline-start: 5mm; }
.flow .exp { font-weight: 800; }
/* worksheet */
.ws .page { height: auto; min-height: 0; overflow: visible; page-break-after: auto; break-after: auto; }
.ws .who { display: flex; gap: 6mm; font-size: 12pt; border-bottom: 2.5px solid #111; padding-bottom: 2mm; }
.ws .who span { flex: 1; }
.ws h2 { font-size: 15pt; margin: 3mm 0 1mm; border-bottom: 1.5px solid #111; break-after: avoid; page-break-after: avoid; }
.ws .it { break-inside: avoid; font-size: 12.5pt; margin: 2mm 0; display: grid; grid-template-columns: 8mm 1fr; }
.ws .it > b { font-size: 13pt; }
.ws .lines { margin-top: 1.5mm; }
.ws .lines i { display: block; border-bottom: 1px solid #888; height: 8.5mm; }
.ws .fig { margin: 1.5mm 0; }
.ws .sol { margin-top: 1mm; }
.ws .tip { font-size: 10.5pt; border: 1.5px dashed #111; border-radius: 6px; padding: 1mm 3mm; margin-top: 2mm; }
</style>'''

def esc(s): return s

def top(n, name, kind, t0, mins):
    span = f' · דקות <bdi dir="ltr">{t0}–{t0 + mins}</bdi>' if mins else ''
    m = f'<span class="min">{mins} ד׳</span>' if mins else ''
    return (f'<div class="top"><span class="n"><b>{n}</b>{name}</span><span class="t">{kind} · {META["title"]} · {META["klass"]}{span}</span>{m}</div>')

def flow(st):
    rows = []
    def add(label, html):
        if html: rows.append(f'<b>{label}</b><div>{html}</div>')
    lst = lambda xs: '<ul>' + ''.join(f'<li>{x}</li>' for x in xs) + '</ul>' if xs else ''
    add('🎯 המטרה', st.get('goal', ''))
    if st.get('ask'):
        add('❓ שואלים', '<ul>' + ''.join(f'<li>{q}' + (f' <span class="exp">← {a}</span>' if a else '') + '</li>' for q, a in st['ask']) + '</ul>')
    add('✎ כותבים', st.get('write', ''))
    add('💬 מסבירים', lst(st.get('explain', [])))
    add('👥 התלמידים', st.get('students', ''))
    add('⚠ טעות נפוצה', lst(st.get('mistakes', [])))
    return f'<div class="flow">{"".join(rows)}</div>'

def plan_doc(P, kind, name_after):
    t, pages = 0, []
    stages = P['stages']
    run = ''.join(f'<tr><td class="t"><bdi dir="ltr">{(t0 := sum(s["minutes"] for s in stages[:i]))}–{t0 + s["minutes"]}</bdi></td><td><b>{s["title"]}</b></td><td>{s.get("board_sum", "")}</td><td>{s.get("teacher_sum", "")}</td><td>{s.get("students_sum", "")}</td></tr>' for i, s in enumerate(stages))
    total = sum(s['minutes'] for s in stages)
    fb = ''.join(f'<div class="{"on" if k == P["phase"] else ""}"><b>{a}</b>{b}</div>' for k, (a, b) in enumerate(P['flowbar']))
    cover = (f'<section class="page plan">{top("מערך שיעור", kind, kind, 0, 0)}'
        f'<span class="kick">{kind}</span><h1>{META["title"]}</h1>'
        f'<div class="chips"><span>{META["klass"]}</span><span>{total} דקות על הלוח</span><span>לומדה {META["num"]}</span>{"".join(f"<span>{c}</span>" for c in META.get("chips", []))}</div>'
        f'<div class="flowbar">{fb}</div><div class="stand">{P["note"]}</div>'
        f'<div class="cols"><div class="box"><h3>מטרות: בסוף השלב התלמידים…</h3><ul>{"".join(f"<li>{g}</li>" for g in P["goals"])}</ul></div>'
        f'<div class="box"><h3>ידע קודם וציוד</h3><ul>{"".join(f"<li>{g}</li>" for g in P["prior"])}</ul></div></div>'
        f'<div class="map">{"".join(f"<div><b>{a}</b>{b}</div>" for a, b in P["map"])}</div>'
        f'<table class="run"><thead><tr><th>דקות</th><th>שלב</th><th>על הלוח</th><th>המורה</th><th>התלמידים</th></tr></thead><tbody>{run}</tbody></table>'
        '</section>\n')
    pages.append(cover)
    for i, s in enumerate(stages):
        pages.append(f'<section class="page stage">{top(f"שלב {i + 1}", s["title"], kind, t, s["minutes"])}'
            f'<div class="bh"><span>על הלוח · כותבים לפי המספרים</span><span>{s.get("zone", "")}</span></div>'
            f'<div class="board"><div class="fit">{s["board"]}</div></div>{flow(s)}</section>\n')
        t += s['minutes']
    return ''.join(pages)

def write(name, title, body, cls=''):
    html = head.replace('{T}', title) + CSS + f'</head><body class="{cls}">' + body + '</body></html>'
    open(os.path.join(OUT, name + '.html'), 'w', encoding='utf8').write(html)

write('open', f'מערך שיעור · לפני הלומדה · {META["title"]}', plan_doc(OPEN, 'לפני הלומדה', 'open'))
write('close', f'מערך שיעור · אחרי הלומדה · {META["title"]}', plan_doc(CLOSE, 'אחרי הלומדה', 'close'))

def sheet(with_answers):
    out = [f'<section class="page"><div class="top"><span class="n"><b>{"פתרונות" if with_answers else "דף עבודה"}</b>{META["title"]}</span><span class="t">{META["klass"]} · לומדה {META["num"]}</span></div>']
    if not with_answers:
        out.append('<div class="who"><span>שם: ____________________</span><span>כיתה: ________</span><span>תאריך: __________</span></div>')
        out.append(f'<div class="tip">{WS["intro"]}</div>')
    else:
        out.append(f'<div class="tip">{WS.get("answers_tip", "פתרונות מלאים לדף העבודה. מבנה קבוע: נתונים ← נוסחה ← הצבה ← תשובה עם יחידה.")}</div>')
    k = 0
    for sec in WS['sections']:
        out.append(f'<h2>{sec["title"]}</h2>')
        for it in sec['items']:
            k += 1
            body = it['q'] + (f'<div class="fig">{it["fig"]}</div>' if it.get('fig') else '')
            if with_answers: body += f'<div class="sol">{it["a"]}</div>'
            else: body += '<div class="lines">' + '<i></i>' * it.get('lines', 3) + '</div>'
            out.append(f'<div class="it"><b>{k}.</b><div>{body}</div></div>')
    if not with_answers and WS.get('outro'): out.append(f'<div class="tip">{WS["outro"]}</div>')
    out.append('</section>')
    return ''.join(out)

write('worksheet', f'דף עבודה · {META["title"]}', sheet(False), 'ws')
write('answers', f'פתרונות לדף העבודה · {META["title"]}', sheet(True), 'ws')
print('wrote', OUT)
