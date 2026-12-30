// Lesson 26 · כלל המקבילית וכוח שקול (ח׳, about 45 minutes; everything is written in the notebook).
// opening film (the rule) → two quick checks → optional second explanations → dictation → forces on one line →
// the rule in the notebook → drawing parallelograms → film: Pythagoras → a worked example → calculations → summary.
// Each exercise: solve in the notebook → answer here → compare with the full solution and fix the notebook.
// One student at a time is called to the station (js/station-call.js), from the first minute.
// Test flags: ?fast (no waiting, right answers), ?auto (with ?fast: runs itself), ?quick (no writing waits), ?jump=<step>.
import * as St from './stage.js?v=3012-p1';
import * as T from './content.js?v=3012-p1';
import {net as sum, len, one, dirWord, DIRS, solution, steps as wayOf} from './vec.js?v=3012-p1';
import {CLASS_KEYS} from './classes.js?v=3012-p1';
import {FEED, ask, begin} from './feed.js?v=3012-p1';
import {progress} from './resume.js?v=3012-p1';
import {startStation} from './station-call.js?v=3012-p1';
const P = progress('parallelogram');

begin('parallelogram', 26);

const $ = (s) => document.querySelector(s);
const q = new URLSearchParams(location.search);
const FAST = q.has('fast'), QUICK = q.has('quick'); // ?quick: a test run without the writing waits
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const rich = St.rich;
const store = (k, v) => { try { v === undefined ? localStorage.removeItem(k) : localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch {} };
const load = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const STATE = window.__lesson = {stage: 'intro', items: [], done: false};

St.init($('#stage'), {fast: FAST}); St.run(['scene', {f: [{v: [4, 1]}, {v: [1, 3]}], cam: 'top', grid: true, para: true}]);

// ---- Entry: class from the QR, the name once (kept on this device) ------------------------------
async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 24); }
let CLASS = null;
try { CLASS = JSON.parse(load('ahub:class')); } catch {}
const code = (q.get('c') ?? '').trim().toUpperCase();
if (code) {
	const hit = await sha('ahub:' + code).then((h) => CLASS_KEYS[h]).catch(() => null);
	if (hit) { CLASS = hit; store('ahub:class', hit); }
	q.delete('c'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : ''));
}
let app = null; try { app = JSON.parse(load('ahub:student')); } catch {}
let NICK = app?.name ?? load('ahub:nick') ?? '';
if (CLASS) { $('#clsline').hidden = false; $('#clsname').textContent = CLASS.title; }
const showName = () => {
	$('#nameask').hidden = !!NICK; $('#namehi').hidden = !NICK; $('#hiname').textContent = NICK;
	$('#who').textContent = NICK ? `${NICK}${CLASS ? ' · ' + CLASS.title : ''}` : '';
};
showName();
P.offer($('#go'));
$('#notme').onclick = () => { NICK = ''; store('ahub:nick'); showName(); P.offer($('#go')); $('#nick').value = ''; $('#nick').focus(); };

// ---- Voice and captions ----------------------------------------------------------------------------
const hashText = (s) => { let h = 5381; for (const ch of s) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0; return h.toString(16); };
let VOICE = {};
const voiceReady = fetch('voice/index.json').then((r) => (r.ok ? r.json() : {})).then((v) => { VOICE = v; }).catch(() => {});
const AU = $('#voice');
const RATES = [[1, 'רגילה'], [0.9, 'לאט'], [1.12, 'מהר']];
let rateI = 0, paused = false, resumeWait = null;
const words = (s) => s.split(/\s+/).length;
function caption(text) {
	const cap = $('#cap');
	cap.innerHTML = text.split(/(\[\[.+?\]\])/).map((part) => (part.startsWith('[[') ? `<span class="w">${rich(part)}</span>` : part.replace(/(\d+(?:\.\d+)?) (N)/g, '$1\u00a0$2').split(/( +)/).map((w) => (/^ *$/.test(w) ? w : `<span class="w">${rich(w)}</span>`)).join(''))).join('');
	return [...cap.querySelectorAll('.w')];
}
function speak(b) {
	const ws = caption(b.c ?? b.s);
	const file = VOICE[hashText(b.s)];
	return new Promise((resolve) => {
		let done = false, t = 0, last = performance.now(), dur = FAST ? 0.05 : Math.max(2, words(b.s) * 0.45 + 0.5) / RATES[rateI][0];
		const end = () => { if (done) return; done = true; clearInterval(tick); ws.forEach((w) => w.classList.add('s')); resolve(); };
		speak.cancel = end;
		if (file && !FAST) {
			AU.onloadedmetadata = () => { dur = (AU.duration || dur) / RATES[rateI][0]; };
			AU.onended = end;
			AU.src = `voice/${file}`;
			AU.playbackRate = RATES[rateI][0]; AU.preservesPitch = true;
			AU.play().catch(() => {});
		}
		const tick = setInterval(() => {
			const now = performance.now();
			if (!paused) t += (now - last) / 1000;
			last = now;
			const k = file && !FAST && AU.duration ? AU.currentTime / AU.duration : t / dur;
			const n = Math.ceil(k * ws.length * 1.04);
			ws.forEach((w, i) => w.classList.toggle('s', i < n));
			if (!file || FAST || AU.error) { if (t >= dur) end(); } else if (AU.ended) end();
		}, 60);
	});
}
const pauseGate = () => (paused ? new Promise((r) => { resumeWait = r; }) : Promise.resolve());
$('#cPlay').onclick = () => {
	paused = !paused; $('#cPlay').textContent = paused ? 'המשך ▶' : 'השהיה';
	if (paused) AU.pause(); else { if (AU.src && !AU.ended) AU.play().catch(() => {}); resumeWait?.(); resumeWait = null; }
};
$('#cSpeed').onclick = () => { rateI = (rateI + 1) % RATES.length; $('#cSpeed').textContent = `מהירות: ${RATES[rateI][1]}`; AU.playbackRate = RATES[rateI][0]; FEED.emit('pace', {pace: ['normal', 'slow', 'fast'][rateI], by: 'student'}); };
let restart = false;
$('#cAgain').onclick = () => { restart = true; St.abort(); AU.pause(); speak.cancel?.(); if (paused) $('#cPlay').click(); };

// ---- The video player ------------------------------------------------------------------------------
const PARTS = ['פתיחה', 'קו אחד', 'מקבילית', 'פיתגורס', 'סיכום'];
let FILM = false; // a film is playing now
function chips(i) { $('#chips').innerHTML = PARTS.map((c, k) => `<span class="${k === i ? 'now' : k < i ? 'done' : ''}">${c}</span>`).join(''); }
async function playBeat(b) {
	const anim = (async () => { for (const c of b.do ?? []) { if (restart) return; await St.run(c); } })();
	await Promise.all([speak(b), anim]);
	await pauseGate();
	if (!FAST && !restart) await new Promise((r) => setTimeout(r, 450));
}
// Talk over the work panel (the panel stays; the caption shows what is said).
async function say(b) { $('#cap').hidden = false; await playBeat(b); }
async function playVideo(list, {keepWork = false, again = false} = {}) {
	const id = (i) => `v-${hashText(list[i].beats[0]?.s ?? '')}`; // a finished part is not played again on a return
	if (!again && list.every((_, i) => P.done(id(i)))) return;
	FILM = true;
	if (!keepWork) { document.body.classList.remove('work', 'lab'); work.hidden = true; }
	$('#ctrl').hidden = false; $('#cap').hidden = false;
	for (let i = 0; i < list.length; i++) {
		if (!again && P.done(id(i))) continue;
		restart = false; St.clearAll();
		for (const b of list[i].beats) { await playBeat(b); if (restart) break; }
		if (restart) { i--; continue; }
		P.mark(id(i));
	}
	$('#ctrl').hidden = true; FILM = false; St.clearAll();
}

// ---- Screens ---------------------------------------------------------------------------------------
const work = $('#work');
function screen(html, cls = 'work') {
	document.body.classList.remove('work', 'lab'); document.body.classList.add(cls);
	$('#intro').hidden = true; work.hidden = false; work.innerHTML = html; $('#cap').innerHTML = '';
	work.scrollIntoView({block: 'nearest', behavior: 'auto'});
}
const click = (b) => new Promise((r) => { b.onclick = () => r(); if (FAST) setTimeout(r, 5); });
// A button that opens only after a minimum time (writing in the notebook takes time).
function waitButton(btn, sec, label) {
	if (FAST || QUICK) sec = 0;
	btn.disabled = sec > 0;
	const t0 = performance.now();
	const iv = setInterval(() => {
		const left = Math.ceil(sec - (performance.now() - t0) / 1000);
		if (left <= 0) { clearInterval(iv); btn.disabled = false; btn.textContent = label; } else btn.textContent = `${label} (${left})`;
	}, 250);
	btn.textContent = sec > 0 ? `${label} (${sec})` : label;
	return click(btn).then(() => clearInterval(iv));
}
const writeSec = (txt) => Math.min(90, Math.max(10, Math.round(txt.replace(/\[\[|\]\]/g, '').length * 0.3)));
function feedback(box, html, good = false) {
	return new Promise((res) => {
		box.innerHTML = `<div class="fb ${good ? 'good' : 'bad'}">${html}${good ? '' : '<div class="row" style="margin-top:8px"><button class="b y">הבנתי, לנסות שוב</button></div>'}</div>`;
		if (good) return res();
		const b = box.querySelector('button'); b.onclick = () => { box.innerHTML = ''; res(); };
		if (FAST) setTimeout(() => b.click(), 5);
	});
}
const shuffle = (n, seed) => [...Array(n).keys()].map((k) => [k, Math.abs(Math.sin(seed * 91.7 + k * 13.3))]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);


// ---- The notebook: dictation, line by line -------------------------------------------------------------
const boldRich = (t) => String(t).split(/(\*\*.+?\*\*)/).map((x) => (x.startsWith('**') ? `<b>${rich(x.slice(2, -2))}</b>` : rich(x))).join('');
const tableHTML = () => `<table class="nt"><thead><tr>${T.TABLE[0].map((c) => `<th>${rich(c)}</th>`).join('')}</tr></thead><tbody>${T.TABLE.slice(1).map((r) => `<tr>${r.map((c, i) => (i ? `<td>${rich(c)}</td>` : `<th>${rich(c)}</th>`)).join('')}</tr>`).join('')}</tbody></table>`;
function noteLine(l, fresh) {
	const cls = fresh ? ' new' : '';
	if (l.kind === 'title') return `<div class="nl ttl${cls}"><span class="date">תאריך: ___</span><b>${rich(l.t)}</b></div>`;
	if (l.kind === 'h') return `<div class="nl h${cls}"><span class="sn">${l.n}</span><b>${rich(l.t)}</b></div>`;
	if (l.kind === 'f') return `<div class="nl f${cls}"><span>${rich(l.t)}</span></div>`;
	if (l.kind === 'draw') return `<div class="nl dr${cls}">${St.sketch(l.f, l.net, {para: l.para !== false})}</div>`;
	if (l.kind === 'table') return `<div class="nl dr${cls}">${tableHTML()}</div>`;
	return `<div class="nl${cls}">${boldRich(l.t)}</div>`;
}
const paper = (lines, from = 0) => `<div class="paper"><div class="ptag">במחברת</div>${lines.map((l, i) => noteLine(l, i >= from)).join('')}</div>`;
const lineSec = (ls) => Math.round(ls.reduce((a, l) => a + (l.kind === 'draw' ? 30 : l.kind === 'table' ? 60 : l.kind === 'h' ? 3 : 4 + (l.t ?? '').replace(/[[\]{}*]/g, '').length * 0.27), 0));
async function dictate(lines) {
	const t0 = Date.now(), part = Object.keys(T.NOTE).find((k) => T.NOTE[k] === lines);
	St.clearAll(); document.body.classList.add('note');
	const steps = []; let cur = [];
	for (const l of lines) { cur.push(l); if ((l.s && l.kind !== 'h') || l.kind === 'table') { steps.push(cur); cur = []; } }
	let done = 0;
	for (const [n, st] of steps.entries()) {
		if (P.done(`d-${part}-${n}`)) { done += st.length; continue; }
		screen(`<h2>כותבים במחברת</h2><p class="dim">שומעים שורה, כותבים אותה, ואז לוחצים "כתבתי".</p>${paper(lines.slice(0, done + st.length), done)}<div class="row stick"><button class="b y big" id="wrote">כתבתי ✓</button><button class="b" id="rep">לשמוע שוב</button></div>`);
		$('#cap').hidden = true;
		const btn = $('#wrote'); let on = true;
		work.querySelector('.nl.new:last-of-type')?.scrollIntoView({block: 'center', behavior: 'auto'});
		const read = async () => { for (const l of st) if (l.s && on) await speak({s: l.s, c: ''}); };
		$('#rep').onclick = () => { speak.cancel?.(); AU.pause(); read(); };
		read();
		await waitButton(btn, lineSec(st), 'כתבתי ✓');
		on = false; speak.cancel?.(); AU.pause(); done += st.length; P.mark(`d-${part}-${n}`);
	}
	document.body.classList.remove('note'); $('#cap').hidden = false;
	FEED.emit('copy', {id: `dict-${part}`, sec: Math.round((Date.now() - t0) / 1000)});
}

// ---- Another explanation: after the opening for whoever wants, and from a button in every exercise -----------------
async function explain(k) { FEED.emit('help', {exercise: `film-${k}`, kind: 'steps'}); await playVideo(T.EXTRA[k].film, {again: true}); }
const helpRow = '<details class="helpd"><summary>לא בטוחים? הסבר נוסף בסרטון</summary><div class="row">' + Object.entries(T.EXTRA).map(([k, e]) => `<button class="b" data-x="${k}">${e.title}</button>`).join('') + '</div></details>';
function wireHelp(it) { // the exercise waits behind the film, exactly as it was
	work.querySelectorAll('.helpd [data-x]').forEach((b) => { b.onclick = async () => {
		const cls = document.body.className, y = scrollY; speak.cancel?.(); AU.pause();
		await explain(b.dataset.x); document.body.className = cls; work.hidden = false; $('#cap').innerHTML = ''; work.querySelector('.helpd').open = false; await St.figure(it); it.tap?.(); scrollTo(0, y);
	}; });
}
async function choose() {
	chips(0);
	for (;;) {
		screen(`<h2>הבנתם את כלל המקבילית?</h2><p class="q">אפשר להמשיך, ואפשר לראות עוד הסבר לפני שמתחילים לכתוב.</p><div class="levels">${Object.entries(T.EXTRA).map(([k, e]) => `<button class="level" data-x="${k}"><b>${e.title}</b><span>${e.note}</span></button>`).join('')}</div><div class="row"><button class="b y big" id="on">הבנתי, ממשיכים לכתוב ←</button></div>`);
		say(T.TALK.extra);
		const k = FAST ? null : await new Promise((r) => { $('#on').onclick = () => r(null); work.querySelectorAll('.level').forEach((b) => { b.onclick = () => r(b.dataset.x); }); });
		speak.cancel?.(); AU.pause(); if (!k) return; await explain(k);
	}
}
async function checks() {
	for (const [i, it] of T.CHECKS.entries()) await P.once('k-' + it.id, async () => {
		const rec = await mc({...it, f: it.fig.f, para: it.fig.para, noNet: it.fig.noNet}, `<div class="row"><b>בדיקה קצרה ${i + 1} מתוך ${T.CHECKS.length}</b></div>`, i);
		if (!rec.first) { $('#fb').innerHTML += `<div class="fb"><div class="row"><button class="b y" id="see">לראות הסבר נוסף בסרטון</button><button class="b" id="nx2">הבנתי, ממשיכים</button></div></div>`; $('#nx').hidden = true; const see = await new Promise((r) => { $('#see').onclick = () => r(true); $('#nx2').onclick = () => r(false); }); if (see) await explain(it.extra); }
		else await click($('#nx'));
	});
}

// ---- Exercises ------------------------------------------------------------------------------------------------------------
const WAIT = {line: 45, tap: 60, pyth: 90, mc: 0};
const WRITE = {line: ['מציירים את החצים', 'כותבים את החישוב', 'כותבים תשובה: גודל, יחידות וכיוון'], tap: ['מציירים את שני הכוחות מאותה נקודה', 'משלימים למקבילית בקווים מקווקווים', 'מציירים את השקול באלכסון'], pyth: ['מציירים את הכוחות ואת המלבן', 'כותבים את הנוסחה ומציבים', 'מחשבים, וכותבים תשובה: גודל, יחידות וכיוון']};
const topOf = (i, n) => `<div class="row"><b>תרגיל ${i + 1} מתוך ${n}</b></div><div class="prog"><i style="width:${(i / n) * 100}%"></i></div>`;
async function section(key, list, talk, base = 0, total = list.length) {
	const s = T.SECTIONS[key]; if (list.every((it) => P.done('q-' + it.id))) return;
	await P.once('sec-' + key, async () => {
		St.figure(list[0]);
		screen(`<h2>כותבים כותרת במחברת</h2>${paper([{kind: 'h', n: s.n, t: s.t}])}<div class="row"><button class="b y big" id="wrote">כתבתי ✓</button></div>`);
		say(talk); await waitButton($('#wrote'), 8, 'כתבתי ✓'); speak.cancel?.(); AU.pause();
	});
	for (const [i, it] of list.entries()) await P.once('q-' + it.id, async () => {
		const it2 = {...it};
		if (it.kind === 'mc') { await mc(it2, topOf(i + base, total), i + 3); await click($('#nx')); } else await exercise(it2, i + base, total);
		P.data.items = STATE.items;
	});
}
const SKILL = {line: 'חישוב כוח שקול', tap: 'כלל המקבילית', pyth: 'שקול של כוחות מאונכים'};
// Solve on paper → answer → compare with the solution.
async function exercise(it, i, n) {
	let got = false; const rec = {id: it.id, first: true}, t = ask(it.id, SKILL[it.kind]), want = sum(it.f), t0 = Date.now(); STATE.items.push(rec); const fig = St.figure(it);
	const head = `${topOf(i, n)}<div class="q">${rich(it.text)}</div>`, list = `<ol class="todo">${WRITE[it.kind].map((x) => `<li>${x}</li>`).join('')}</ol>`;
	screen(`${head}<div class="step now"><h3>קודם במחברת: תרגיל ${i + 1}</h3>${list}</div><div class="row stick"><button class="b y big" id="did">פתרתי במחברת ✓</button></div>${helpRow}`); wireHelp(it);
	if (it.guided) await guided(it); else await waitButton($('#did'), WAIT[it.kind], 'פתרתי במחברת ✓');
	if (it.kind === 'tap') {
		screen(`${head}<div class="step now"><h3>נוגעים בציור: באיזו פינה השקול נגמר?</h3><p id="at" class="q">עוד לא נגעתם.</p></div><div class="row"><button class="b y" id="chk" disabled>בדיקה</button></div><div id="fb"></div>${helpRow}`);
		let p = null; const on = (x) => { p = x; $('#at').innerHTML = `הנקודה שלכם: ${wayOf(p) || 'הנקודה המשותפת'}`; $('#chk').disabled = false; };
		it.tap = () => St.tapCorner(on); it.tap(); wireHelp(it); if (FAST) on(want);
		for (let miss = 0; ; ) {
			await click($('#chk')); const [a, b] = it.f, eq = (x, y) => x[0] === y[0] && x[1] === y[1];
			if (eq(p, want)) { got = true; t.right(); break; }
			rec.first = false; miss++; const tip = eq(p, a) || eq(p, b), dif = eq(p, [a[0] - b[0], a[1] - b[1]]) || eq(p, [b[0] - a[0], b[1] - a[1]]);
			t.miss(tip ? 'נעצרו בקצה של כוח' : dif ? 'אלכסון לא נכון' : 'השלמה לא נכונה'); if (miss >= 2) break;
			await feedback($('#fb'), tip ? 'זה הקצה של אחד הכוחות. ממשיכים משם במקביל לכוח השני.' : dif ? 'זה הכיוון של האלכסון השני. השקול יוצא מהנקודה המשותפת אל הפינה שממול.' : 'בודקים שוב: עומדים בקצה של ' + rich('[[F1]]') + ', ועושים משם את הדרך של ' + rich('[[F2]]') + `: ${wayOf(b)}.`);
		}
	} else {
		const pyth = it.kind === 'pyth', dirs = pyth ? [[1, 1], [-1, 1], [1, -1], [-1, -1]].map((v) => [dirWord(v), v]) : DIRS;
		screen(`${head}<div class="row"><label class="field" dir="ltr"><span class="m">ΣF =</span> <input id="ans" inputmode="decimal"> <span class="num">N</span></label></div><div class="step now"><h3>באיזה כיוון?</h3><div class="dirs">${dirs.map(([w], k) => `<button class="b dir" data-k="${k}">${w}</button>`).join('')}</div></div><div class="row"><button class="b y" id="chk">בדיקה</button></div><div id="fb"></div>${helpRow}`); wireHelp(it);
		let d = null; const pick = (k) => { d = k; work.querySelectorAll('.dir').forEach((b) => b.classList.toggle('on', +b.dataset.k === k)); };
		work.querySelectorAll('.dir').forEach((b) => { b.onclick = () => pick(+b.dataset.k); });
		const rd = dirs.findIndex(([w]) => w === dirWord(want)), L = len(want), all = it.f.reduce((a, v) => a + len(v), 0), inp = $('#ans'); inp.onkeydown = (e) => { if (e.key === 'Enter') $('#chk').click(); };
		if (FAST) { inp.value = one(L); pick(rd); }
		for (let miss = 0; ; ) {
			await click($('#chk')); const v = Number(inp.value.trim().replace(',', '.'));
			if (inp.value.trim() === '' || Number.isNaN(v)) { await feedback($('#fb'), 'כתבו את הגודל כמספר.'); continue; }
			if (d === null) { await feedback($('#fb'), 'בחרו גם כיוון. לכוח יש גודל וכיוון.'); continue; }
			const okV = Math.abs(v - L) < (Number.isInteger(L) ? 0.051 : 0.11), okD = d === rd; if (okV && okD) { got = true; t.right(); break; }
			rec.first = false; miss++; const sq = pyth && Math.abs(v - L * L) < 0.6, plus = Math.abs(v - all) < 0.01;
			t.miss(okV ? 'כיוון השקול שגוי' : sq ? 'שכחו שורש' : plus ? (pyth ? 'חיבור במאונכים' : 'חיבור במקום חיסור') : 'טעות בחישוב'); if (miss >= 2) break;
			await feedback($('#fb'), okV ? (pyth ? 'הגודל נכון! הכיוון הוא באלכסון, בין שני הכוחות. הסתכלו לאן הולך האלכסון.' : 'הגודל נכון! הכיוון הוא של הצד החזק יותר.') : sq ? rich('כמעט! זה [[ΣF²]]. עכשיו מוציאים שורש.') : plus ? (pyth ? 'חיברתם את כל הכוחות, וזה נכון רק כשהם באותו כיוון. כאן יש כוחות מאונכים: משתמשים בפיתגורס.' : 'חיברתם את כל הכוחות. יש כאן כוחות בכיוונים שונים: מחברים כל כיוון לבד, ואז מחסרים.') : pyth ? 'בודקים שוב: מעלים כל כוח בריבוע, מחברים, ומוציאים שורש.' + (it.f.length > 2 ? ' ולפני הכול: כמה נשאר מהכוחות שעל אותו קו?' : '') : 'בודקים שוב: מחברים כוחות באותו כיוון, ומחסרים כוחות הפוכים.');
		}
	}
	// the full solution: compare, and fix the notebook
	fig.then(() => St.solve(it)); it.tap = null;
	screen(`${head}<div class="fb good">${rec.first ? 'נכון מהניסיון הראשון!' : got ? 'נכון!' : 'הפתרון המלא:'} משווים למחברת, ומשלימים מה שחסר.</div>${paper([{kind: 'h', n: i + 1, t: 'הפתרון'}, ...solution(it)])}<div class="row stick"><button class="b y big" id="nx">כתוב לי במחברת כל הפתרון ✓</button></div>`);
	if (i === 0) say(T.TALK.fix);
	await waitButton($('#nx'), rec.first ? 12 : 40, 'כתוב לי במחברת כל הפתרון ✓'); speak.cancel?.(); AU.pause();
	FEED.emit('copy', {id: `sol-${it.id}`, sec: Math.round((Date.now() - t0) / 1000)});
}
// The first parallelogram is drawn together: the stage draws a step, the student draws it on paper.
async function guided(it) {
	const [a, b] = it.f, S3 = [['מציירים את שני הכוחות מאותה נקודה', `${rich('[[F1]]')}: ${wayOf(a)}. ${rich('[[F2]]')}: ${wayOf(b)}.`, []], ['משלימים למקבילית', `מהקצה של ${rich('[[F1]]')}: ${wayOf(b)}. מהקצה של ${rich('[[F2]]')}: ${wayOf(a)}. בקווים מקווקווים.`, [['side', 1], ['side', 0], ['fill', {}]]], ['מציירים את השקול', 'חץ מהנקודה המשותפת אל הפינה שממול. כותבים לידו ' + rich('[[ΣF]]') + '.', [['diag', {}]]]];
	for (const [k, [h, txt, moves]] of S3.entries()) {
		work.querySelector('.step').innerHTML = `<h3>צעד ${k + 1} מתוך 3: ${h}</h3><p class="q">${txt}</p>`; St.step(k + 1);
		(async () => { for (const m of moves) await St.run(m); })(); await waitButton($('#did'), 22, 'ציירתי במחברת ✓');
	}
	FEED.emit('guided', {item: it.id, clean: true}); await St.figure(it);
}
// A choice: the question above, the options shuffled.
async function mc(it, top, seed) {
	const rec = {id: it.id, first: true}, t = ask(it.id, it.skill), order = shuffle(it.opts.length, seed + 7); STATE.items.push(rec); const fig = St.figure(it);
	screen(`${top}<div class="q">${rich(it.text ?? it.q)}</div><div class="opts">${order.map((k) => `<button class="b opt" data-k="${k}">${rich(it.opts[k])}</button>`).join('')}</div><div id="fb"></div>`);
	for (let miss = 0; ; ) {
		const k = FAST ? 0 : await new Promise((r) => work.querySelectorAll('.opt:not(.wrong)').forEach((b) => { b.onclick = () => r(+b.dataset.k); }));
		if (k === 0) { t.right(); break; }
		rec.first = false; miss++; t.miss(it.tag[k] || undefined); work.querySelector(`.opt[data-k="${k}"]`).classList.add('wrong'); if (miss >= 2) break; await feedback($('#fb'), rich(it.why[k]));
	}
	work.querySelectorAll('.opt').forEach((b) => { b.disabled = true; b.classList.toggle('on', b.dataset.k === '0'); });
	fig.then(() => { if (!St.isOn(it)) return; if (it.anim) St.run(['turn', it.anim]); else if (it.id === 'k1') St.solve(it); else if (it.noNet) St.run(['diag', {size: it.id === 'c4'}]); });
	const w = [].concat(it.solve), inBook = !!it.text; if (inBook) FEED.emit('copy', {id: `sol-${it.id}`});
	$('#fb').innerHTML = `<div class="fb good">${rec.first ? 'נכון מהניסיון הראשון!' : 'התשובה:'}<br>${w.map(rich).join('<br>')}<div class="row" style="margin-top:8px"><button class="b y" id="nx">${inBook ? 'כתבתי את התשובה במחברת ✓' : 'הבא ←'}</button></div></div>`; $('#nx').scrollIntoView({block: 'nearest'}); return rec;
}

// ---- The worked example: copied, line by line together ------------------------------------------------------------------------
async function example() {
	const e = T.EXAMPLE; St.figure({f: e.fig.f.map((x) => x.v), para: true});
	screen(`<h2>מעתיקים למחברת</h2>${paper(e.lines)}<div class="row stick"><button class="b y big" id="cp">העתקתי ✓</button></div>`); say(e.talk);
	await waitButton($('#cp'), 100, 'העתקתי ✓'); speak.cancel?.(); AU.pause(); FEED.emit('copy', {id: 'example'});
}

// ---- The end: the notebook is checked, section by section ------------------------------------------------------------------------
const BOOK = ['מה זה כוח שקול', 'כוחות על קו אחד', 'תרגול: 4 תרגילים', 'כלל המקבילית', 'תרגול: ציורי מקבילית', 'נוסחת פיתגורס', 'דוגמה פתורה', 'תרגול: חישובים', 'טבלת סיכום'];
async function book() {
	screen(`<h2>בודקים את המחברת</h2><p class="q">עוברים סעיף אחרי סעיף. מסמנים רק מה שכתוב. חסר משהו? משלימים עכשיו.</p><div class="opts">${BOOK.map((b, i) => `<button class="b opt" data-i="${i}"><span class="tick"></span>סעיף ${i + 1}: ${b}</button>`).join('')}</div><div class="row stick"><button class="b y big" id="all" disabled>הכול כתוב אצלי</button></div>`); St.clearAll();
	say(T.TALK.photo); const on = new Set(), bs = work.querySelectorAll('.opt');
	bs.forEach((b) => { b.onclick = () => { on.has(b) ? on.delete(b) : on.add(b); b.classList.toggle('on', on.has(b)); $('#all').disabled = on.size < BOOK.length; }; if (FAST) b.click(); });
	await click($('#all')); speak.cancel?.(); AU.pause(); FEED.emit('copy', {id: 'notebook'});
}
async function finish() {
	chips(4); await playVideo(T.END); STATE.done = true; FEED.emit('finish'); P.clear();
	const n = STATE.items.length, first = STATE.items.filter((r) => r.first).length; store('ahub:parallelogram', {first, n, at: Date.now(), cls: CLASS?.id ?? null});
	St.run(['scene', {f: [{v: [4, 1]}, {v: [1, 3]}], cam: 'top', grid: true, para: true}]);
	screen(`<h2>כל הכבוד${NICK ? ', ' + esc(NICK) : ''}!</h2>${n ? `<p class="q">הצלחתם <span class="num">${first}</span> מתוך <span class="num">${n}</span> מהניסיון הראשון, וכל הפתרונות כתובים אצלכם במחברת.</p>` : ''}<p>זה המשפט שיוצאים איתו. נסו להגיד אותו בקול:</p><div class="sent"><div class="pre">${T.SENTENCE.pre}</div><div class="main">${T.SENTENCE.main}</div><div class="post">${T.SENTENCE.post}</div></div><p class="q">עכשיו מראים את המחברת למורה.</p>`);
}

// ---- Start ----------------------------------------------------------------------------------------------------------------------------
startStation({
	isVideo: () => FILM, ready: () => STATE.stage !== 'intro' && !STATE.done,
	pause: (on) => { if (FILM && on !== paused) $('#cPlay').click(); else if (on) { speak.cancel?.(); AU.pause(); } },
	place: (p) => { if (p) window.AHUB_PLACE = p; else delete window.AHUB_PLACE; },
});
$('#go').onclick = async () => {
	if (!NICK) { const v = $('#nick').value.trim(); if (v.length < 2) { $('#nick').focus(); $('#nick').placeholder = 'כתבו שם כדי להתחיל'; return; } NICK = v; store('ahub:nick', v); showName(); }
	$('#intro').hidden = true; STATE.stage = 'open';
	AU.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; AU.play().catch(() => {});
	await voiceReady; if (!P.load()) FEED.emit('start'); if (P.data.items) STATE.items = P.data.items;
	const plan = [
		['open', 0, () => playVideo(T.OPEN)], ['checks', 0, checks], ['choose', 0, choose],
		['basics', 1, () => dictate(T.NOTE.basics)], ['line', 1, () => section('line', T.LINE, T.TALK.line)],
		['rule', 2, () => dictate(T.NOTE.rule)], ['guided', 2, () => section('draw', [T.GUIDED], T.TALK.guided, 0, T.DRAW.length + 1)], ['draw', 2, async () => { if (!P.done('say-draw')) { St.figure(T.DRAW[0]); screen('<h2>עכשיו לבד</h2>'); await say(T.TALK.draw); P.mark('say-draw'); } await section('draw', T.DRAW, T.TALK.draw, 1, T.DRAW.length + 1); }],
		['pyth', 3, () => playVideo(T.PYTH)], ['formula', 3, () => dictate(T.NOTE.pyth)], ['example', 3, example], ['calc', 3, () => section('calc', T.CALC, T.TALK.calc)],
		['sum', 4, () => dictate(T.NOTE.end)], ['book', 4, book], ['end', 4, finish],
	];
	const j = q.get('jump'); let go = !j;
	for (const [id, c, f] of plan) { if (id === j) go = true; if (!go || P.done(`s-${id}`)) continue; STATE.stage = id; chips(c); await f(); P.data.items = STATE.items; if (id !== 'end') P.mark(`s-${id}`); }
};
if (FAST && q.has('auto')) $('#go').click();
