// Lesson 27 · מהירות והתמדה (ז׳6, about 45 minutes; everything is written in the notebook).
// film 1 (speed, steady motion, two graphs) → two quick checks → optional second explanations → dictation → exercises →
// graphs: dictation, one drawn together, exercises → film 2 (inertia) → dictation → exercises → film 3 (changing speed) → … → summary.
// Each exercise: solve in the notebook → answer here → compare with the full solution and fix the notebook.
// One student at a time is called to the station (js/station-call.js), from the first minute.
// Test flags: ?fast (no waiting, right answers), ?auto (with ?fast: runs itself), ?quick (no writing waits), ?jump=<step>.
import * as St from './stage.js?v=3012-s1';
import * as T from './content.js?v=3012-s1';
import {graph, follow, frameOf, spinFig} from './graph.js?v=3012-s1';
import {pos, dur, secs, cuts, kindOf} from './motion.js?v=3012-s1';
import {CLASS_KEYS} from './classes.js?v=3012-s1';
import {FEED, ask, begin} from './feed.js?v=3012-s1';
import {progress} from './resume.js?v=3012-s1';
import {startStation} from './station-call.js?v=3012-s1';
const P = progress('steady-motion');

begin('steady-motion', 27);

const $ = (s) => document.querySelector(s);
const q = new URLSearchParams(location.search);
const FAST = q.has('fast'), QUICK = q.has('quick'); // ?quick: a test run without the writing waits
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const rich = St.rich;
const store = (k, v) => { try { v === undefined ? localStorage.removeItem(k) : localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch {} };
const load = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const STATE = window.__lesson = {stage: 'intro', items: [], done: false};

St.init($('#stage'), {fast: FAST}); St.run(['road', {L: 20, cars: [{m: [[6, 3, 3]], who: 'car'}], still: true}]);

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
	cap.innerHTML = text.split(/(\[\[.+?\]\])/).map((part) => (part.startsWith('[[') ? `<span class="w">${rich(part)}</span>` : part.replace(/(\d+(?:\.\d+)?) (m)/g, '$1\u00a0$2').split(/( +)/).map((w) => (/^ *$/.test(w) ? w : `<span class="w">${rich(w)}</span>`)).join(''))).join('');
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
const PARTS = ['פתיחה', 'מהירות', 'גרפים', 'התמדה', 'מהירות משתנה', 'סיכום'];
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
		box.scrollIntoView({block: 'nearest'}); const b = box.querySelector('button'); b.onclick = () => { box.innerHTML = ''; res(); };
		if (FAST) setTimeout(() => b.click(), 5);
	});
}
const shuffle = (n, seed) => [...Array(n).keys()].map((k) => [k, Math.abs(Math.sin(seed * 91.7 + k * 13.3))]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);


// ---- The notebook: dictation, line by line -------------------------------------------------------------
const boldRich = (t) => String(t).split(/(\*\*.+?\*\*)/).map((x) => (x.startsWith('**') ? `<b>${rich(x.slice(2, -2))}</b>` : rich(x))).join('');
const tab = (rows, miss = null) => `<div class="tabw"><table class="nt" dir="ltr">${rows.map((x) => `<tr>${x.map((c, i) => (i ? `<td${c === null ? ' class="miss"' : ''}>${c ?? '?'}</td>` : `<th>${rich(c)}</th>`)).join('')}</tr>`).join('')}</table></div>`;
const tableHTML = () => `<table class="nt"><thead><tr>${T.TABLE[0].map((c) => `<th>${rich(c)}</th>`).join('')}</tr></thead><tbody>${T.TABLE.slice(1).map((r) => `<tr>${r.map((c, i) => (i ? `<td>${rich(c)}</td>` : `<th>${rich(c)}</th>`)).join('')}</tr>`).join('')}</tbody></table>`;
function noteLine(l, fresh) {
	const cls = fresh ? ' new' : '';
	if (l.kind === 'title') return `<div class="nl ttl${cls}"><span class="date">תאריך: ___</span><b>${rich(l.t)}</b></div>`;
	if (l.kind === 'h') return `<div class="nl h${cls}"><span class="sn">${l.n}</span><b>${rich(l.t)}</b></div>`;
	if (l.kind === 'f') return `<div class="nl f${cls}"><span>${rich(l.t)}</span></div>`;
	if (l.kind === 'graphs') return `<div class="nl dr two${cls}">${l.g.map((g) => graph({...g, w: 300, h: 210})).join('')}</div>`;
	if (l.kind === 'graph') return `<div class="nl dr${cls}">${graph(l.g)}</div>`;
	if (l.kind === 'tab') return `<div class="nl dr${cls}">${tab(l.rows)}</div>`;
	if (l.kind === 'table') return `<div class="nl dr${cls}">${tableHTML()}</div>`;
	return `<div class="nl${cls}">${boldRich(l.t)}</div>`;
}
const paper = (lines, from = 0) => `<div class="paper"><div class="ptag">במחברת</div>${lines.map((l, i) => noteLine(l, i >= from)).join('')}</div>`;
const lineSec = (ls) => Math.round(ls.reduce((a, l) => a + (l.kind === 'graphs' ? 60 : l.kind === 'table' ? 60 : l.kind === 'h' ? 3 : 4 + (l.t ?? '').replace(/[[\]{}*]/g, '').length * 0.27), 0));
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
const HELP = {speed: ['speed'], graphs: ['speed', 'graph'], law: ['law'], vary: ['graph', 'law']};
const helpRow = (sec) => '<details class="helpd"><summary>לא בטוחים? הסבר נוסף בסרטון</summary><div class="row">' + HELP[sec].map((k) => `<button class="b" data-x="${k}">${T.EXTRA[k].title}</button>`).join('') + '</div></details>';
function wireHelp(it) { // the exercise waits behind the film, exactly as it was
	work.querySelectorAll('.helpd [data-x]').forEach((b) => { b.onclick = async () => {
		const cls = document.body.className, y = scrollY; speak.cancel?.(); AU.pause();
		await explain(b.dataset.x); document.body.className = cls; work.hidden = false; $('#cap').innerHTML = ''; work.querySelector('.helpd').open = false; await St.figure(it); scrollTo(0, y);
	}; });
}
async function choose() {
	chips(0); const ks = ['speed', 'graph'];
	for (;;) {
		screen(`<h2>הבנתם מהי תנועה קצובה?</h2><p class="q">אפשר להמשיך, ואפשר לראות עוד הסבר לפני שמתחילים לכתוב.</p><div class="levels">${ks.map((k) => `<button class="level" data-x="${k}"><b>${T.EXTRA[k].title}</b><span>${T.EXTRA[k].note}</span></button>`).join('')}</div><div class="row"><button class="b y big" id="on">הבנתי, ממשיכים לכתוב ←</button></div>`);
		say(T.TALK.extra);
		const k = FAST ? null : await new Promise((r) => { $('#on').onclick = () => r(null); work.querySelectorAll('.level').forEach((b) => { b.onclick = () => r(b.dataset.x); }); });
		speak.cancel?.(); AU.pause(); if (!k) return; await explain(k);
	}
}
async function checks() {
	for (const [i, it] of T.CHECKS.entries()) await P.once('k-' + it.id, async () => {
		const rec = {id: it.id, first: true}, t = ask(it.id, it.skill); STATE.items.push(rec); const fig = St.figure(it);
		screen(`<div class="row"><b>בדיקה קצרה ${i + 1} מתוך ${T.CHECKS.length}</b></div>${given(it)}<div class="q">${rich(it.q)}</div>${optsHTML(it, i)}<div id="fb"></div>`); live(it);
		await pickOne(it, rec, t); fig.then(() => it.g && St.solve(it));
		$('#fb').innerHTML = `<div class="fb good">${rec.first ? 'נכון מהניסיון הראשון!' : 'התשובה:'}<br>${rich(it.solve)}</div><div class="row">${rec.first ? '' : '<button class="b y" id="see">לראות הסבר נוסף בסרטון</button>'}<button class="b${rec.first ? ' y' : ''}" id="nx">${rec.first ? 'הבא ←' : 'הבנתי, ממשיכים'}</button></div>`; $('#nx').scrollIntoView({block: 'nearest'});
		const see = await new Promise((r) => { if ($('#see')) $('#see').onclick = () => r(true); $('#nx').onclick = () => r(false); if (FAST) r(false); }); if (see) await explain(it.extra);
	});
}

// ---- Exercises ------------------------------------------------------------------------------------------------------------
const WAIT = {num: 60, plot: 75, seg: 45, mc: 45, story: 100};
const WRITE = {num: ['כותבים מה נתון', 'כותבים נוסחה, ומציבים', 'מחשבים, וכותבים תשובה עם יחידות'], plot: ['מציירים שני צירים, וכותבים מה יש על כל ציר', 'מסמנים נקודה לכל שנייה', 'מחברים את הנקודות בסרגל'], seg: ['מעתיקים את הגרף למחברת', 'כותבים ליד כל קטע מה קורה: מאיץ, קצוב, מאט או עומד', 'כותבים איך יודעים את זה מהקו'], story: ['כותבים משפט אחד לכל קטע', 'בכל משפט: מה קורה, כמה זמן, ומה המהירות', 'מחשבים את המהירות מהגרף']};
const topOf = (i, n) => `<div class="row"><b>תרגיל ${i + 1} מתוך ${n}</b></div><div class="prog"><i style="width:${(i / n) * 100}%"></i></div>`;
// What the exercise gives: a table, a drawing or a graph. The graph follows the motion on the stage once it plays.
let LIVE = null;
const given = (it) => (it.head ? tab([it.head, it.row]) : '') + (it.spin ? spinFig() : '') + (it.g && it.kind !== 'plot' ? `<div id="gv">${graph(it.g)}</div>` : '');
const live = (it, sel = '#gv svg') => { const svg = work.querySelector(sel); LIVE = it.g && svg ? {svg, o: it.g} : null; };
St.setTime((t) => { if (LIVE?.svg.isConnected && t > 0) follow(LIVE.svg, LIVE.o, t); });
async function section(key, list, talk, base = 0, total = list.length) {
	const s = T.SECTIONS[key]; if (list.every((it) => P.done('q-' + it.id))) return;
	await P.once('sec-' + key, async () => {
		St.figure(list[0]);
		screen(`<h2>כותבים כותרת במחברת</h2>${paper([{kind: 'h', n: s.n, t: s.t}])}<div class="row"><button class="b y big" id="wrote">כתבתי ✓</button></div>`);
		say(talk); await waitButton($('#wrote'), 8, 'כתבתי ✓'); speak.cancel?.(); AU.pause();
	});
	for (const [i, it] of list.entries()) await P.once('q-' + it.id, async () => { await exercise({...it}, i + base, total, key); P.data.items = STATE.items; });
}
// The options, shuffled; graphs as options stand two in a row.
const optsHTML = (it, seed) => { const n = (it.opts ?? it.gopts).length, o = it.keep ? [...Array(n).keys()] : shuffle(n, seed + 7 + it.id.charCodeAt(0)); return `<div class="${it.gopts ? 'gopts' : 'opts'}">${o.map((k) => `<button class="b opt" data-k="${k}">${it.gopts ? graph(it.gopts[k]) : rich(it.opts[k])}</button>`).join('')}</div>`; };
async function pickOne(it, rec, t) {
	let got = false; for (let miss = 0; ; ) {
		const k = FAST ? 0 : await new Promise((r) => work.querySelectorAll('.opt:not(.wrong)').forEach((b) => { b.onclick = () => r(+b.dataset.k); }));
		if (k === 0) { t.right(); got = true; break; }
		rec.first = false; miss++; t.miss(it.tag[k] || undefined); work.querySelector(`.opt[data-k="${k}"]`).classList.add('wrong'); if (miss >= 2) break; await feedback($('#fb'), rich(it.why[k]));
	}
	work.querySelectorAll('.opt').forEach((b) => { b.disabled = true; b.classList.toggle('on', b.dataset.k === '0'); }); return got;
}
// Numbers, each in its own field. Two misses in all, and then the solution.
async function fields(it, rec, t, head, sec) {
	screen(`${head}${it.ask ? `<div class="q">${rich(it.ask)}</div>` : ''}<div class="step now"><h3>כותבים את התשובות מהמחברת</h3><div class="fields">${it.f.map((f, i) => `<label class="field"><span>${rich(f.l)}</span><input inputmode="decimal" data-i="${i}"><span class="num">${f.u}</span></label>`).join('')}</div></div><div class="row"><button class="b y" id="chk">בדיקה</button></div><div id="fb"></div>${helpRow(sec)}`); wireHelp(it); live(it);
	const ins = [...work.querySelectorAll('.fields input')]; ins.forEach((x, i) => { if (FAST) x.value = it.f[i].a; x.onkeydown = (e) => { if (e.key === 'Enter') $('#chk').click(); }; });
	for (let miss = 0; ; ) {
		await click($('#chk')); const v = ins.map((x) => (x.value.trim() === '' ? NaN : Number(x.value.trim().replace(',', '.').replace('−', '-'))));
		if (v.some(Number.isNaN)) { await feedback($('#fb'), 'כתבו מספר בכל שורה. את היחידות כבר רשמנו.'); continue; }
		const ok = v.map((x, i) => Math.abs(x - it.f[i].a) < 0.011); ins.forEach((x, i) => { x.classList.toggle('ok', ok[i]); x.disabled = ok[i]; });
		if (ok.every(Boolean)) { t.right(); return true; }
		rec.first = false; miss++; const j = ok.indexOf(false), e = Object.entries(it.f[j].e ?? {}).find(([k]) => Math.abs(k - v[j]) < 0.06); t.miss(e ? e[1][0] : 'טעות בחישוב'); if (miss >= 2) return false;
		await feedback($('#fb'), `<b>${it.f.length > 1 ? rich(it.f[j].l.replace(/\s*=\s*\]\]$/, ']]').replace(/:$/, '')) + ':' : ''}</b> ${rich(e ? e[1][1] : it.tip ?? (it.g ? 'בודקים שוב בגרף: מתי הקטע מתחיל, מתי הוא נגמר, וכמה הקו עלה.' : `בודקים שוב את החישוב: ${{m: 'דרך היא מהירות כפול זמן', s: 'זמן הוא דרך חלקי מהירות'}[it.f[j].u] ?? 'מהירות היא דרך חלקי זמן'}.`))}`);
	}
}
// The graph is touched point by point, as it was drawn in the notebook.
async function plot(it, rec, t, head, sec) {
	const q0 = it.g.ms[0], T0 = secs(q0.m), want = T0.map((s) => pos(q0.m, s)), F = frameOf(it.g), got = {};
	screen(`${head}<div class="step now"><h3>נוגעים בגרף: איפה הנקודה בכל שנייה?</h3>${graph({...it.g, line: false, pts: false})}<p id="at" class="q">מתחילים ב-<span class="m">t = 0</span>. אפשר לגרור נקודה כדי לתקן.</p></div><div class="row"><button class="b y" id="chk" disabled>בדיקה</button><button class="b" id="clr">לנקות</button></div><div id="fb"></div>${helpRow(sec)}`); wireHelp(it); LIVE = null;
	const svg = work.querySelector('.step svg.graph'), NS = 'http://www.w3.org/2000/svg', g = document.createElementNS(NS, 'g'); svg.classList.add('tap'); svg.append(g);
	const draw = () => { const ks = Object.keys(got).map(Number).sort((a, b) => a - b); g.innerHTML = `<path class="ul" d="${ks.length ? 'M' + ks.map((k) => `${F.X(k)} ${F.Y(got[k])}`).join('L') : ''}"/>` + ks.map((k) => `<circle class="up" cx="${F.X(k)}" cy="${F.Y(got[k])}" r="8"/>`).join(''); $('#chk').disabled = ks.length < T0.length; };
	let down = false; const put = (e) => { const b = svg.getBoundingClientRect(), k = Math.min(b.width / F.w, b.height / F.h), px = (e.clientX - b.left - (b.width - F.w * k) / 2) / k, py = (e.clientY - b.top - (b.height - F.h * k) / 2) / k, s = Math.round(F.tOf(px)), y = Math.round(F.yOf(py)); if (s < 0 || s > T0.at(-1) || y < 0 || y > it.g.Y) return; got[s] = y; $('#at').innerHTML = `<span class="m">t = ${s} s, x = ${y} m</span>`; draw(); };
	svg.onpointerdown = (e) => { down = true; try { svg.setPointerCapture(e.pointerId); } catch {} put(e); }; svg.onpointermove = (e) => down && put(e); svg.onpointerup = svg.onpointercancel = () => { down = false; };
	$('#clr').onclick = () => { for (const k in got) delete got[k]; draw(); }; if (FAST) { T0.forEach((s, i) => { got[s] = want[i]; }); draw(); }
	for (let miss = 0; ; ) {
		await click($('#chk')); const j = want.findIndex((y, i) => got[T0[i]] !== y); if (j < 0) { t.right(); return true; }
		rec.first = false; miss++; const y = got[T0[j]], C = cuts(q0.m), part = q0.m[Math.max(0, C.findIndex((c) => c >= T0[j]) - 1)], stand = !part[1]; t.miss(stand && y === 0 ? 'חזרה לאפס בעמידה' : stand ? 'ממשיך בזמן עמידה' : 'נקודה לא במקום'); if (miss >= 2) return false;
		await feedback($('#fb'), rich(`בודקים את הנקודה ב-[[t = ${T0[j]} s]]. `) + rich(j === 0 ? 'איפה היא מתחילה?' : stand ? 'בזמן הזה היא עומדת, ולכן המקום נשאר אותו מקום.' : `בשנייה שלפני היא הייתה ב-[[${want[j - 1]} m]]. כמה מטרים היא עוברת בשנייה הזאת?`));
	}
}
async function segments(it, rec, t, head, sec) {
	const ms = it.g.ms[0].m, KS = ['מאיץ', 'קצוב', 'מאט', 'עומד'], LET = ['א', 'ב', 'ג', 'ד'], pick = ms.map(() => null), want = ms.map(kindOf);
	screen(`${head}<div class="step now"><h3>בוחרים לכל קטע, לפי המחברת</h3><div class="seg">${ms.map((_, i) => `<div data-i="${i}"><b>קטע ${LET[i]}</b>${KS.map((k) => `<button class="b" data-k="${k}">${k}</button>`).join('')}</div>`).join('')}</div></div><div class="row"><button class="b y" id="chk" disabled>בדיקה</button></div><div id="fb"></div>${helpRow(sec)}`); wireHelp(it); live(it);
	const rows = [...work.querySelectorAll('.seg>div')], set = (i, k) => { pick[i] = k; rows[i].querySelectorAll('.b').forEach((b) => b.classList.toggle('on', b.dataset.k === k)); $('#chk').disabled = pick.includes(null); };
	rows.forEach((r, i) => r.querySelectorAll('.b').forEach((b) => { b.onclick = () => set(i, b.dataset.k); })); if (FAST) want.forEach((k, i) => set(i, k));
	for (let miss = 0; ; ) {
		await click($('#chk')); rows.forEach((r, i) => { const ok = pick[i] === want[i]; r.classList.toggle('ok', ok); r.querySelectorAll('.b').forEach((b) => { b.disabled = ok; }); });
		const j = pick.findIndex((k, i) => k !== want[i]); if (j < 0) { t.right(); return true; }
		rec.first = false; miss++; t.miss(`${pick[j]} במקום ${want[j]}`); if (miss >= 2) return false; await feedback($('#fb'), `<b>קטע ${LET[j]}.</b> ${rich(it.why[pick[j]])}`);
	}
}
// Solve on paper → answer → compare with the solution.
async function exercise(it, i, n, sec) {
	const rec = {id: it.id, first: true}, t = it.kind === 'story' ? null : ask(it.id, it.skill), t0 = Date.now(); if (t) STATE.items.push(rec); const fig = St.figure(it);
	const head = `${topOf(i, n)}<div class="q">${rich(it.text)}</div>${given(it)}`, list = `<ol class="todo">${(it.write ?? WRITE[it.kind]).map((x) => `<li>${x}</li>`).join('')}</ol>`;
	screen(`${head}<div class="step now"><h3>קודם במחברת: תרגיל ${i + 1}</h3>${list}</div><div class="row stick"><button class="b y big" id="did">פתרתי במחברת ✓</button></div>${helpRow(sec)}`); wireHelp(it); live(it);
	if (it.guided) await guided(it); else await waitButton($('#did'), WAIT[it.kind], it.kind === 'story' ? 'כתבתי את הסיפור ✓' : 'פתרתי במחברת ✓');
	let got = true; const seed = i + 3;
	if (it.f) got = await fields(it, rec, t, it.guided ? `${topOf(i, n)}<div class="q">${rich(it.text)}</div>${graph(it.g)}` : head, sec);
	else if (it.kind === 'plot') got = await plot(it, rec, t, `${topOf(i, n)}<div class="q">${rich(it.text)}</div>`, sec);
	else if (it.kind === 'seg') got = await segments(it, rec, t, head, sec);
	else if (it.kind === 'mc') { screen(`${head}<div class="step now"><h3>מה כתבתם? בוחרים את התשובה המתאימה</h3>${optsHTML(it, seed)}</div><div id="fb"></div>${helpRow(sec)}`); wireHelp(it); live(it); got = await pickOne(it, rec, t); }
	// the full solution: compare, and fix the notebook; the motion runs on the stage, and a dot runs on the graph
	const lines = [].concat(it.solve ?? []).map((x) => (typeof x === 'string' ? {kind: 't', t: x} : {kind: 't', ...x})), pic = it.kind === 'plot' ? [{kind: 'graph', g: it.g}] : it.gopts ? [{kind: 'graph', g: it.gopts[0]}] : it.id === 'a2' ? [] : [];
	screen(`${topOf(i, n)}<div class="q">${rich(it.text)}</div>${it.g && it.kind !== 'plot' ? given(it) : it.spin ? spinFig() : ''}<div class="fb good">${!t ? 'הנה דוגמה.' : rec.first ? 'נכון מהניסיון הראשון!' : got ? 'נכון!' : 'הפתרון המלא:'} ${t ? 'משווים למחברת, ומשלימים מה שחסר.' : 'הסיפור שלכם יכול להיות אחר. בודקים שיש בו את כל אלה:'}</div>${it.ticks ? `<div class="opts">${it.ticks.map((x) => `<button class="b opt tk"><span class="tick"></span>${rich(x)}</button>`).join('')}</div>` : ''}${paper([{kind: 'h', n: i + 1, t: t ? 'הפתרון' : 'דוגמה'}, ...pic, ...lines])}<div class="row stick"><button class="b y big" id="nx">כתוב לי במחברת כל הפתרון ✓</button></div>`);
	live(it, it.kind === 'plot' ? '.paper svg.graph' : '#gv svg'); fig.then(() => St.solve(it));
	if (i === 0) say(T.TALK.fix);
	if (it.ticks) { const on = new Set(), bs = work.querySelectorAll('.tk'), nx = $('#nx'), upd = () => { nx.disabled = on.size < bs.length; }; bs.forEach((b) => { b.onclick = () => { on.has(b) ? on.delete(b) : on.add(b); b.classList.toggle('on', on.has(b)); upd(); }; if (FAST) b.click(); }); upd(); await click(nx); } else await waitButton($('#nx'), rec.first ? 12 : 40, 'כתוב לי במחברת כל הפתרון ✓');
	speak.cancel?.(); AU.pause(); LIVE = null;
	FEED.emit('copy', {id: `sol-${it.id}`, sec: Math.round((Date.now() - t0) / 1000)});
}
// The first graph is drawn together: the page draws a step, the student draws it on paper.
async function guided(it) {
	const S3 = [['מציירים שני צירים', 'למטה הזמן, <span class="m">t (s)</span>: משבצת אחת לכל שנייה. ולמעלה המקום, <span class="m">x (m)</span>: משבצת אחת לכל 2 מטרים.', {line: false, pts: false}], ['מסמנים את הנקודות', 'קוראים מהטבלה. ב-0 שניות הרובוט ב-0. ב-1 שנייה הוא ב-2 מטרים. ממשיכים כך עד 5 שניות.', {line: false, pts: true}], ['מחברים בסרגל', 'הנקודות על קו ישר אחד. קו ישר בגרף מקום-זמן: תנועה קצובה.', {pts: true}]];
	for (const [k, [h, txt, o]] of S3.entries()) { work.querySelector('.step').innerHTML = `<h3>צעד ${k + 1} מתוך 3: ${h}</h3><p class="q">${txt}</p>${graph({...it.g, ...o})}`; await waitButton($('#did'), [35, 30, 15][k], 'ציירתי במחברת ✓'); }
	FEED.emit('guided', {item: it.id, clean: true});
}

// ---- The end: the notebook is checked, section by section ------------------------------------------------------------------------
async function book() {
	screen(`<h2>בודקים את המחברת</h2><p class="q">עוברים סעיף אחרי סעיף. מסמנים רק מה שכתוב. חסר משהו? משלימים עכשיו.</p><div class="opts">${T.BOOK.map((b, i) => `<button class="b opt" data-i="${i}"><span class="tick"></span>סעיף ${i + 1}: ${b}</button>`).join('')}</div><div class="row stick"><button class="b y big" id="all" disabled>הכול כתוב אצלי</button></div>`); St.clearAll();
	say(T.TALK.photo); const on = new Set(), bs = work.querySelectorAll('.opt');
	bs.forEach((b) => { b.onclick = () => { on.has(b) ? on.delete(b) : on.add(b); b.classList.toggle('on', on.has(b)); $('#all').disabled = on.size < T.BOOK.length; }; if (FAST) b.click(); });
	await click($('#all')); speak.cancel?.(); AU.pause(); FEED.emit('copy', {id: 'notebook'});
}
async function finish() {
	chips(5); await playVideo(T.END); STATE.done = true; FEED.emit('finish'); P.clear();
	const n = STATE.items.length, first = STATE.items.filter((r) => r.first).length; store('ahub:steady-motion', {first, n, at: Date.now(), cls: CLASS?.id ?? null});
	St.run(['road', {L: 20, cars: [{m: [[6, 3, 3]], who: 'car'}], still: true}]);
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
		['note1', 1, () => dictate(T.NOTE.speed)], ['speed', 1, () => section('speed', T.SPEED, T.TALK.speed)],
		['note2', 2, () => dictate(T.NOTE.graphs)], ['guided', 2, () => section('graphs', [T.GUIDED], T.TALK.guided, 0, T.GRAPHS.length + 1)], ['graphs', 2, async () => { if (!P.done('say-graphs')) { St.figure(T.GRAPHS[0]); screen('<h2>עכשיו לבד</h2>'); await say(T.TALK.graphs); P.mark('say-graphs'); } await section('graphs', T.GRAPHS, T.TALK.graphs, 1, T.GRAPHS.length + 1); }],
		['inertia', 3, () => playVideo(T.INERTIA)], ['note3', 3, () => dictate(T.NOTE.law)], ['law', 3, () => section('law', T.LAW, T.TALK.law)],
		['change', 4, () => playVideo(T.CHANGE)], ['note4', 4, () => dictate(T.NOTE.change)], ['vary', 4, () => section('vary', T.VARY, T.TALK.vary)],
		['sum', 5, () => dictate(T.NOTE.end)], ['book', 5, book], ['end', 5, finish],
	];
	const j = q.get('jump'); let go = !j;
	for (const [id, c, f] of plan) { if (id === j) go = true; if (!go || P.done(`s-${id}`)) continue; STATE.stage = id; chips(c); await f(); P.data.items = STATE.items; if (id !== 'end') P.mark(`s-${id}`); }
};
if (FAST && q.has('auto')) $('#go').click();
