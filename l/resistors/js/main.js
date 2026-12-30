// Lesson 23 · חיבור נגדים: טור, מקביל ומשולב (י״ב, about 45 minutes).
// opening → for each of series / parallel / mixed: the video (how it is connected, why the formula) → the
// student connects it → dictation → a worked example, copied → practice (numbers, choices, and reducing a
// mixed circuit step by step) → the lights from the start → summary table.
// Test flags: ?fast (no waiting, right answers), ?auto (with ?fast: runs itself), ?quick (no writing waits),
// ?jump=series|buildS|parallel|buildP|mixed|buildM|q|end.
import * as St from './stage.js?v=2612-1826';
import * as T from './content.js?v=2612-1826';
import * as N from './net.js?v=2612-1826';
import {CLASS_KEYS} from './classes.js?v=2612-1826';
import {FEED, ask, begin} from './feed.js?v=2612-1826';
import {progress} from './resume.js?v=3012-r1';
const P = progress('resistors');

begin('resistors', 23);

const $ = (s) => document.querySelector(s);
const q = new URLSearchParams(location.search);
const FAST = q.has('fast'), QUICK = q.has('quick'); // ?quick: a test run without the writing waits
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const rich = St.rich;
const store = (k, v) => { try { v === undefined ? localStorage.removeItem(k) : localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch {} };
const load = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const STATE = window.__lesson = {stage: 'intro', items: [], done: false};

St.init($('#stage'), {fast: FAST}); St.circuit({net: T.NETS.M(), V: 18});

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
	cap.innerHTML = text.split(/(\[\[.+?\]\])/).map((part) => (part.startsWith('[[') ? `<span class="w">${rich(part)}</span>` : part.replace(/(\d+(?:\.\d+)?) (Ω|A|V)/g, '$1\u00a0$2').split(/( +)/).map((w) => (/^ *$/.test(w) ? w : `<span class="w">${rich(w)}</span>`)).join(''))).join('');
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
const PARTS = ['פתיחה', 'טור', 'מקביל', 'משולב', 'תרגול', 'סיכום'];
function chips(i) { $('#chips').innerHTML = PARTS.map((c, k) => `<span class="${k === i ? 'now' : k < i ? 'done' : ''}">${c}</span>`).join(''); }
async function playBeat(b) {
	const anim = (async () => { for (const c of b.do ?? []) { if (restart) return; await St.run(c); } })();
	await Promise.all([speak(b), anim]);
	await pauseGate();
	if (!FAST && !restart) await new Promise((r) => setTimeout(r, 450));
}
// Talk over the work panel (the panel stays; the caption shows what is said).
async function say(b) { $('#cap').hidden = false; await playBeat(b); }
async function playVideo(list, {keepWork = false} = {}) {
	const id = (i) => `v-${hashText(list[i].beats[0]?.s ?? '')}`; // a finished part is not played again on a return
	if (list.every((_, i) => P.done(id(i)))) return;
	if (!keepWork) { document.body.classList.remove('work', 'lab'); work.hidden = true; }
	$('#ctrl').hidden = false; $('#cap').hidden = false;
	for (let i = 0; i < list.length; i++) {
		if (P.done(id(i))) continue;
		restart = false;
		for (const b of list[i].beats) { await playBeat(b); if (restart) break; }
		if (restart) { i--; continue; }
		P.mark(id(i));
	}
	$('#ctrl').hidden = true;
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
	if (l.kind === 'draw') return `<div class="nl dr${cls}">${N.schematic(T.NETS[l.net](), l.V ?? null, {values: l.values !== false})}</div>`;
	if (l.kind === 'table') return `<div class="nl dr${cls}">${tableHTML()}</div>`;
	return `<div class="nl${cls}">${boldRich(l.t)}</div>`;
}
const paper = (lines, from = 0) => `<div class="paper"><div class="ptag">במחברת</div>${lines.map((l, i) => noteLine(l, i >= from)).join('')}</div>`;
const lineSec = (ls) => Math.round(ls.reduce((a, l) => a + (l.kind === 'draw' ? 30 : l.kind === 'table' ? 60 : l.kind === 'h' ? 3 : 4 + (l.t ?? '').replace(/[[\]{}*]/g, '').length * 0.27), 0));
async function dictate(lines) {
	const t0 = Date.now(), part = Object.keys(T.DICT).find((k) => T.DICT[k] === lines);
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

// ---- Start ---------------------------------------------------------------------------------------------
$('#go').onclick = async () => {
	if (!NICK) { const v = $('#nick').value.trim(); if (v.length < 2) { $('#nick').focus(); $('#nick').placeholder = 'כתבו שם כדי להתחיל'; return; } NICK = v; store('ahub:nick', v); showName(); }
	$('#intro').hidden = true;
	AU.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; AU.play().catch(() => {});
	await voiceReady; if (!P.load()) FEED.emit('start');
	if (P.data.items) STATE.items = P.data.items;
	const steps = {
		'': async () => { chips(0); await playVideo(T.OPEN); await dictate(T.DICT.basics); },
		series: async () => { chips(1); await playVideo(T.SERIES); },
		buildS: async () => { chips(1); await build(T.BUILD.S); await dictate(T.DICT.series); await example(T.EXAMPLES.ex1); },
		parallel: async () => { chips(2); await playVideo(T.PARALLEL); },
		buildP: async () => { chips(2); await build(T.BUILD.P); await dictate(T.DICT.parallel); await example(T.EXAMPLES.ex2); },
		mixed: async () => { chips(3); await playVideo(T.MIXED); },
		buildM: async () => { chips(3); await build(T.BUILD.M); await quick(); await dictate(T.DICT.mixed); await example(T.EXAMPLES.ex3); },
		q: questions, end: finish,
	};
	let go = false; const j = q.get('jump') ?? '';
	for (const [id, f] of Object.entries(steps)) { if (id === j) go = true; if (go && !P.done(`s-${id}`)) { STATE.stage = id || 'open'; St.clearAll(); await f(); P.data.items = STATE.items; if (id !== 'end') P.mark(`s-${id}`); } }
};

// ---- The student connects the circuit ----------------------------------------------------------------------
async function build(b) {
	if (P.done('b-' + b.net)) return;
	const net = T.NETS[b.net](), ids = N.leaves(net).map((n) => n.id), want = N.canon(net);
	screen(`<h2>${b.title}</h2><p class="q">${rich(b.text)}</p><p class="dim">נוגעים בנקודה צהובה, ואז בנקודה שנייה: נוצר תיל. נוגעים שוב באותן שתי נקודות: התיל נעלם.</p><div id="fb"></div><div class="row" id="bt"><button class="b y" id="chk">בדיקה</button><button class="b" id="un">ביטול תיל</button><button class="b" id="rs">להתחיל מחדש</button></div>`, 'lab');
	const fb = $('#fb'), B = St.build(net, b.V);
	$('#un').onclick = () => B.undo(); $('#rs').onclick = () => B.reset();
	say(b.talk);
	const rec = {id: 'build' + b.net, first: true}; STATE.items.push(rec);
	if (FAST) { const W = {S: [['+', '1a'], ['1b', '2a'], ['2b', '-']], P: [['+', '1a'], ['+', '2a'], ['1b', '-'], ['2b', '-']], M: [['+', '1a'], ['1b', '2a'], ['1b', '3a'], ['2b', '3b'], ['3b', '-']]}[b.net]; for (const w of W) { B.tap(w[0]); B.tap(w[1]); } }
	for (let miss = 0; ; ) {
		await click($('#chk'));
		const r = N.read(ids, B.wires.map((w) => [w.a, w.b]));
		if (r.whole && r.canon === want) break;
		rec.first = false; miss++;
		let t = 'המעגל עוד לא סגור. התחילו מהפלוס, ועקבו עם האצבע: האם יש דרך רצופה עד המינוס, שעוברת בכל הנגדים?';
		if (!B.wires.length) t = 'עוד אין תילים. נגעו בנקודה שליד הפלוס, ואז בקצה של [[R1]].';
		else if (r.short) t = 'קצר! יש דרך מהפלוס למינוס בלי אף נגד. במעגל אמיתי זה מסוכן: התיל מתחמם. מחקו את התיל הזה.';
		else if (r.bypass) t = `שני הקצוות של [[R${r.bypass}]] מחוברים זה לזה, ולכן הזרם עוקף אותו.`;
		else if (r.whole) t = b.wrong;
		if (miss >= 2 && !r.short) t += `<br><b>ככה זה צריך להיראות:</b>${N.schematic(net, b.V, {cls: 'inv'})}`;
		await feedback(fb, t.split(/(<svg.*<\/svg>|<br>|<\/?b>)/s).map((x) => (x.startsWith('<') ? x : rich(x))).join(''));
	}
	FEED.emit('guided', {item: `build${b.net}`, clean: rec.first});
	St.circuit({net, V: b.V, meters: 'I'});
	$('#bt').hidden = true;
	fb.innerHTML = `<div class="fb good">${b.net === 'S' ? 'חיבור בטור: אותו זרם בשני הנגדים.' : b.net === 'P' ? 'חיבור במקביל: הזרם מתחלק בין שני הענפים.' : 'מעגל משולב: כל הזרם עובר ב-' + rich('[[R1]]') + ', ואז מתפצל.'}<div class="row" style="margin-top:8px"><button class="b y" id="nx">הבא ←</button></div></div>`;
	say(T.BUILD_TALK.good);
	await waitButton($('#nx'), 3, 'הבא ←');
	P.data.items = STATE.items; P.mark('b-' + b.net);
}

// ---- A worked example: the board, then the notebook ----------------------------------------------------------
async function example(ex) {
	if (P.done('ex-' + ex.net)) return;
	St.clearAll(); await playVideo([ex]);
	const lines = ex.beats.flatMap((b) => (b.do ?? []).flatMap(([c, a]) => (c === 'line' ? [a] : c === 'board' ? a.lines : [])));
	St.board(null);
	screen(`<h2>מעתיקים למחברת</h2>${paper([{kind: 'h', n: ex.n, t: ex.title}, {kind: 'draw', net: ex.net, V: ex.V}, ...lines.map((t) => ({kind: 't', t}))])}<div class="row stick"><button class="b y big" id="cp">העתקתי ✓</button></div>`);
	document.body.classList.add('note'); $('#cap').hidden = true;
	speak({...T.COPY_TALK, c: ''});
	await waitButton($('#cp'), [90, 120, 60][rateI], 'העתקתי ✓');
	document.body.classList.remove('note');
	FEED.emit('copy', {id: ex.net}); P.mark('ex-' + ex.net);
}

// ---- Questions --------------------------------------------------------------------------------------------------
async function quick() { chips(3); screen('<h2>מזהים: טור או מקביל?</h2>'); await say(T.Q_TALK.quick); for (let i = 0; i < T.QUICK.length; i++) await question(T.QUICK[i], i, T.QUICK.length); }
async function questions() {
	chips(4); St.circuit({net: T.NETS.q1(), V: null});
	screen(`<h2>תרגול</h2>${paper([{kind: 'h', n: 8, t: 'תרגול'}])}`);
	await say(T.Q_TALK.intro);
	for (let i = 0; i < T.QUESTIONS.length; i++) await question(T.QUESTIONS[i], i, T.QUESTIONS.length);
}
const near = (a, b) => Math.abs(a - b) <= 0.011;
async function question(it, i, n) {
	if (P.done('q-' + it.id)) return;
	const rec = {id: it.id, first: true}, t = it.kind === 'reduce' ? null : ask(it.id, it.skill); STATE.items.push(rec);
	const net = T.NETS[it.net]();
	St.clearAll(); St.circuit({net, V: it.V ?? null});
	const top = `<div class="row"><b>שאלה ${i + 1} מתוך ${n}</b></div><div class="prog"><i style="width:${(i / n) * 100}%"></i></div><div class="q">${rich(it.text)}</div>`;
	if (it.kind === 'reduce') await reduceSteps(it, net, rec, top, i);
	else if (it.kind === 'num') {
		screen(`${top}<div class="row"><label class="field"><span class="m">${St.sub(it.find)} =</span> <input id="ans" inputmode="decimal"> <span class="num">${it.unit}</span></label><button class="b y" id="chk">בדיקה</button></div><div id="fb"></div>`);
		await askNum(it.answer, it.hint, it.mis, it.solve, rec, t, it.tag);
	} else {
		const order = shuffle(it.opts.length, i + 7), fb0 = '<div id="fb"></div>';
		screen(`${top}<div class="opts">${order.map((k) => `<button class="b opt" data-k="${k}">${rich(it.opts[k])}</button>`).join('')}</div>${fb0}`);
		for (let miss = 0; ; ) {
			const k = FAST ? 0 : await new Promise((r) => work.querySelectorAll('.opt:not(.wrong)').forEach((b) => { b.onclick = () => r(+b.dataset.k); }));
			if (k === 0) { t.right(); break; }
			rec.first = false; miss++; t.miss(it.tag?.[k]); work.querySelector(`.opt[data-k="${k}"]`).classList.add('wrong');
			if (miss >= 2) break;
			await feedback($('#fb'), rich(it.why[k]));
		}
		work.querySelectorAll('.opt').forEach((b) => { b.disabled = true; b.classList.toggle('on', b.dataset.k === '0'); });
	}
	if (it.kind !== 'reduce') { const m = {q1: 'T', q2: '', i1: 'I', i2: 'I', ch1: 'T', ch2: 'I'}[it.id]; if (m && it.kind === 'mc') St.show(m); if (it.id.startsWith('ch')) St.show(m); }
	$('#fb').innerHTML = `<div class="fb good">${rec.first ? 'נכון מהניסיון הראשון!' : 'הפתרון:'}${it.solve ? '<br>' + it.solve.map(rich).join('<br>') : ''}<div class="row" style="margin-top:8px"><button class="b y" id="nx">${it.kind === 'mc' ? 'הבא ←' : 'כתבתי במחברת, הבא ←'}</button></div></div>`;
	$('#nx').scrollIntoView({block: 'nearest'});
	await click($('#nx'));
	P.data.items = STATE.items; P.mark('q-' + it.id);
}
// A number in #ans: a hint after the first miss, the solution after the second.
async function askNum(want, hint, mis, solve, rec, t, tag) {
	const inp = $('#ans'); inp.onkeydown = (e) => { if (e.key === 'Enter') $('#chk').click(); };
	for (let miss = 0; ; ) {
		await click($('#chk'));
		const raw = inp.value.trim().replace(',', '.'), v = FAST ? want : Number(raw);
		if (FAST || (raw !== '' && near(v, want))) { t.right(); break; }
		if (raw === '') { await feedback($('#fb'), 'כתבו מספר במשבצת.'); continue; }
		rec.first = false; miss++; t.miss(Object.entries(tag ?? {}).find(([k]) => near(Number(k), v))?.[1]);
		if (miss >= 2) { inp.value = N.fmt(want); break; }
		const m = Object.entries(mis ?? {}).find(([k]) => near(Number(k), v));
		await feedback($('#fb'), rich(m ? m[1] : hint));
	}
	inp.value = N.fmt(want); inp.disabled = true; inp.classList.add('ok'); $('#chk').hidden = true;
}
// Reduce a mixed circuit: choose a group on the drawing, name it, compute it, and see it replaced.
const WORD = {s: 'בטור', p: 'במקביל'};
async function reduceSteps(it, net, rec, top, i) {
	const log = [];
	if (it.id === 'r1') say(T.Q_TALK.reduce);
	for (let step = 1; net.k !== 'r'; step++) {
		const L = N.leaves(net); let sel = [];
		screen(`${top}${N.schematic(net, it.V, {cls: 'inv'})}${log.length ? `<div class="log">${log.map((t) => `<div>${rich(t)}</div>`).join('')}</div>` : ''}
		<div class="step now"><h3>צעד ${step}: בחרו קבוצה שכולה בטור או כולה במקביל</h3><div class="pos">${L.map((n) => `<button class="b rs" data-r="${n.id}"><span class="m">R<sub>${n.id}</sub></span></button>`).join('')}</div>
		<div class="row" id="ty"><button class="b" data-t="s">הם בטור</button><button class="b" data-t="p">הם במקביל</button></div></div><div id="fb"></div>`);
		const fb = $('#fb');
		work.querySelectorAll('.rs').forEach((b) => { b.onclick = () => { const r = b.dataset.r; sel = sel.includes(r) ? sel.filter((x) => x !== r) : [...sel, r]; b.classList.toggle('on', sel.includes(r)); St.mark(sel); }; });
		let g; const tg = ask(`${it.id}-g${step}`, 'זיהוי טור ומקביל');
		for (let miss = 0; ; ) {
			const auto = () => { let h = null; (function go(n) { if (n.k === 'r') return; const l = n.c.filter((c) => c.k === 'r'); if (l.length > 1 && !h) h = l.map((c) => c.id); n.c.forEach(go); })(net); return h; };
			let ty; if (FAST) { sel = auto(); ty = N.groupOf(net, sel).k; } else ty = await new Promise((r) => work.querySelectorAll('#ty button').forEach((b) => { b.onclick = () => r(b.dataset.t); }));
			g = N.groupOf(net, sel);
			if (g && g.k === ty) { tg.right(); break; }
			if (sel.length < 2) { await feedback(fb, 'קודם בוחרים לפחות שני נגדים, ואז אומרים איך הם מחוברים.'); continue; }
			rec.first = false; miss++; tg.miss(g ? 'בלבול טור ומקביל' : 'לא זיהו את הצומת');
			if (miss >= 2) { sel = auto(); g = N.groupOf(net, sel); St.mark(sel, WORD[g.k].slice(1)); await feedback(fb, `אפשר להתחיל מ-${sel.map((x) => rich(`[[R${x}]]`)).join(' ו-')}: הם מחוברים <b>${WORD[g.k]}</b>. ${g.k === 's' ? 'אין ביניהם צומת.' : 'הם מחוברים לאותן שתי נקודות.'}`); break; }
			await feedback(fb, g ? (g.k === 's' ? 'הקבוצה טובה, אבל הסתכלו שוב: אין צומת ביניהם, והזרם עובר בזה אחר זה.' : 'הקבוצה טובה, אבל הסתכלו שוב: הם מחוברים לאותן שתי נקודות, והזרם מתפצל ביניהם.') : 'אלה לא קבוצה פשוטה: יש ביניהם צומת שמחבר נגד נוסף. חפשו שניים שאין ביניהם צומת, או שניים שמחוברים לאותן שתי נקודות.');
		}
		const pt = g.c.filter((c) => c.k === 'r' && sel.includes(c.id)), want = N.req({k: g.k, c: pt}), sum = pt.reduce((a, c) => a + c.r, 0), id = pt.map((c) => c.id).join('');
		const last = pt.length === g.c.length && g === net, nm = last ? 'RT' : `R${id}`;
		St.mark(sel, WORD[g.k].slice(1));
		work.querySelector('.step').innerHTML = `<h3>${pt.map((c) => `R${c.id}`).map((x) => rich(`[[${x}]]`)).join(' ו-')} ${WORD[g.k]}. מה ההתנגדות השקולה שלהם?</h3><div class="row"><label class="field"><span class="m">${St.sub(nm)} =</span> <input id="ans" inputmode="decimal"> <span class="num">Ω</span></label><button class="b y" id="chk">בדיקה</button></div>`;
		const calc = g.k === 's' ? pt.map((c) => N.fmt(c.r)).join(' + ') : pt.length === 2 ? `{${N.fmt(pt[0].r)} · ${N.fmt(pt[1].r)}|${N.fmt(pt[0].r)} + ${N.fmt(pt[1].r)}}` : null;
		await askNum(want, g.k === 's' ? 'בטור פשוט מחברים את ההתנגדויות.' : 'במקביל: המכפלה חלקי הסכום, או חיבור של ההופכיים.', g.k === 'p' ? {[sum]: 'חיברתם, וזה נכון רק בטור. במקביל התוצאה קטנה מהנגד הקטן ביותר.', [1 / want]: 'כמעט! מצאתם את אחד חלקי ההתנגדות. עכשיו הופכים את השבר.'} : {}, [], rec, ask(`${it.id}-r${step}`, g.k === 's' ? 'חיבור בטור' : 'חיבור במקביל'), g.k === 'p' ? {[sum]: 'חיבור כמו בטור', [1 / want]: 'שכחו להפוך את השבר'} : null);
		log.push(`${g.k === 's' ? 'טור' : 'מקביל'}: [[${nm}${calc ? ` = ${calc}` : ''} = ${N.fmt(want)} Ω]]`);
		const r = await St.merge(sel); net = r.net;
		if (!FAST) await new Promise((k) => setTimeout(k, 500));
	}
	screen(`${top}<div class="log">${log.map((t) => `<div>${rich(t)}</div>`).join('')}</div><p class="q">נשאר נגד אחד: ${rich(`[[RT = ${N.fmt(it.answer)} Ω]]`)}</p><div id="fb"></div>`);
	St.show('T');
}

// ---- The end -------------------------------------------------------------------------------------------------------
async function finish() {
	chips(5); await playVideo(T.END); await dictate(T.DICT.summary);
	STATE.done = true; FEED.emit('finish'); P.clear();
	const first = STATE.items.filter((r) => r.first).length, n = STATE.items.length;
	store('ahub:resistors', {first, n, at: Date.now(), cls: CLASS?.id ?? null});
	St.circuit({net: T.NETS.ch(), V: 30, meters: 'I'});
	screen(`<h2>כל הכבוד${NICK ? ', ' + esc(NICK) : ''}!</h2>${n ? `<p class="q">הצלחתם <span class="num">${first}</span> מתוך <span class="num">${n}</span> מהניסיון הראשון.</p>` : ''}
	<p>זה המשפט שיוצאים איתו. נסו להגיד אותו בקול:</p><div class="sent"><div class="pre">${rich(T.SENTENCE.pre)}</div><div class="main">${rich(T.SENTENCE.main)}</div><div class="post">${rich(T.SENTENCE.post)}</div></div>
	<p class="dim">במחברת שלכם תשעה סעיפים לפי הסדר. הראו אותה למורה.</p>`);
}
if (FAST && q.has('auto')) $('#go').click();
