// Lesson 13 · שקול כוחות. Entry → the video (VIDEO) → level choice → worked examples → practice → end.
// The lesson QR (scripts/lesson-qr.mjs) opens this page with ?c=<class code>: the class is known
// without the personal area. The page keeps only a hash of each code (js/classes.js), never a code.
// Test flags: ?fast (no waiting), ?jump=choice|easy|hard|end, ?ch=<n> (the video from chapter n).
import * as St from './stage.js?v=2612-1826';
import {VIDEO, EXAMPLES, PRACTICE, SENTENCE} from './content.js?v=2612-1826';
import {CLASS_KEYS} from './classes.js?v=2612-1826';
import {FEED, ask, begin} from './feed.js?v=2612-1826';
import {progress} from './resume.js?v=3012-r1';
const P = progress('net-force');

begin('net-force', 20);
import {startStation} from './station-call.js?v=2612-1826';

const $ = (s) => document.querySelector(s);
const q = new URLSearchParams(location.search);
const FAST = q.has('fast');
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const nN = (x) => `<span class="num">${x} N</span>`;
const store = (k, v) => { try { v === undefined ? localStorage.removeItem(k) : localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch {} };
const load = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const STATE = window.__lesson = {stage: 'intro', track: null, items: [], done: false};

St.init($('#stage'), {fast: FAST});

// ---- Entry: class from the QR, the name once (kept on this device) ------------------------------
async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 24); }
let CLASS = null;
try { CLASS = JSON.parse(load('ahub:class')); } catch {}
const code = (q.get('c') ?? '').trim().toUpperCase();
if (code) {
	const hit = await sha('ahub:' + code).then((h) => CLASS_KEYS[h]).catch(() => null);
	if (hit) { CLASS = hit; store('ahub:class', hit); }
	// the code leaves the address bar: a shared screenshot or link does not carry it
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
fetch('voice/index.json').then((r) => (r.ok ? r.json() : {})).then((v) => { VOICE = v; }).catch(() => {});
const AU = $('#voice');
const RATES = [[1, 'רגילה'], [0.9, 'לאט'], [1.12, 'מהר']];
let rateI = 0, paused = false, resumeWait = null;
const words = (s) => s.split(/\s+/).length;
function caption(text) {
	const cap = $('#cap');
	// numbers with N, and sums like "3 + 5 = 8 N", stay left to right inside the Hebrew line
	text = text.replace(/\d+(?:\.\d+)?(?: [+−] \d+(?:\.\d+)?)*(?: = \d+(?:\.\d+)?)?(?: ?N\b)?/g, (m) => (/[+−=N]/.test(m) ? `\u2066${m.replace(/ /g, '\u00a0')}\u2069` : m));
	cap.innerHTML = text.split(/( +)/).map((w) => (/^ +$/.test(w) ? w : `<span class="w">${esc(w)}</span>`)).join('');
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
			if (!file || FAST || AU.error) { if (t >= dur) end(); }
			else if (AU.ended) end();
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
// The 3D station (js/station-call.js): a student it sends there finds the lesson waiting when back.
const narrated = () => ['video', 'examples'].includes(STATE.stage);
startStation({
	isVideo: narrated,
	pause: (on) => { if (narrated() && on !== paused) $('#cPlay').click(); },
	place: (p) => { if (p) window.AHUB_PLACE = p; else delete window.AHUB_PLACE; },
});
$('#cAgain').onclick = () => { restart = true; St.abort(); AU.pause(); speak.cancel?.(); if (paused) $('#cPlay').click(); };

// ---- The video player ------------------------------------------------------------------------------
function chips(list, i) {
	$('#chips').innerHTML = list.map((c, k) => `<span class="${k === i ? 'now' : k < i ? 'done' : ''}">${esc(c.title)}</span>`).join('');
}
async function playBeat(b) {
	const anim = (async () => { for (const c of b.do ?? []) { if (restart) return; await St.run(c); } })();
	await Promise.all([speak(b), anim]);
	await pauseGate();
	if (!FAST && !restart) await new Promise((r) => setTimeout(r, 450));
}
async function playVideo(list, keep = '') {
	document.body.classList.remove('work'); work.hidden = true;
	$('#ctrl').hidden = false;
	for (let i = list === VIDEO ? Math.min(+(q.get('ch') ?? 0), list.length - 1) : 0; i < list.length; i++) {
		if (keep && P.done(keep + i)) continue;
		chips(list, i);
		St.clearAll();
		restart = false;
		for (const b of list[i].beats) { await playBeat(b); if (restart) break; }
		if (restart) { i--; continue; }
		if (keep) P.mark(keep + i);
	}
	$('#ctrl').hidden = true; $('#cap').innerHTML = '';
}

// ---- Screens ---------------------------------------------------------------------------------------
const work = $('#work');
function screen(html) { document.body.classList.add('work'); $('#intro').hidden = true; work.hidden = false; work.innerHTML = html; work.scrollIntoView({block: 'nearest', behavior: FAST ? 'auto' : 'smooth'}); }
const sentenceHTML = () => `<div class="sent"><div class="pre">${SENTENCE.pre}</div><div class="main">${SENTENCE.main}</div><div class="post">${SENTENCE.post}</div></div>`;

$('#go').onclick = async () => {
	if (!NICK) { const v = $('#nick').value.trim(); if (v.length < 2) { $('#nick').focus(); $('#nick').placeholder = 'כתבו שם כדי להתחיל'; return; } NICK = v; store('ahub:nick', v); showName(); }
	$('#intro').hidden = true;
	AU.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; AU.play().catch(() => {}); // unlock audio on the tap
	const back = P.load(); if (!back) FEED.emit('start');
	const j = q.get('jump');
	if (back && !j && P.data.track) return startTrack(P.data.track);
	if (j === 'easy' || j === 'hard') return startTrack(j, true);
	if (j === 'end') return end();
	if (j !== 'choice') { STATE.stage = 'video'; await playVideo(VIDEO, 'v'); }
	choice();
};
function choice() {
	STATE.stage = 'choice'; chips([], -1);
	St.scene({forces: [], net: {side: '+', F: 3}}).then(() => St.card({kick: 'המשפט של הלומדה', ...SENTENCE}));
	screen(`<h2>איך ממשיכים?</h2><p>בוחרים מה מתאים לכם עכשיו. אפשר להחליף אחר כך.</p>
	<div class="levels">
		<button class="level" data-t="easy"><b>צעד אחר צעד</b><span>עוד שתי דוגמאות לאט, ותרגילים שבהם עושים יחד כל צעד.</span></button>
		<button class="level" data-t="hard"><b>אני מוכן/ה לאתגר</b><span>דוגמאות של למעלה ולמטה ושאלה הפוכה, ותרגילים בלי עזרה.</span></button>
	</div>
	<div class="row"><button class="b" id="again">לראות שוב את הסרטון</button></div>`);
	work.querySelectorAll('.level').forEach((b) => { b.onclick = () => startTrack(b.dataset.t); });
	$('#again').onclick = async () => { work.hidden = true; St.card(null); await playVideo(VIDEO); choice(); };
}
async function startTrack(t, skipExamples = false) {
	STATE.track = t; STATE.done = false; P.data.track = t; P.save(); St.card(null); FEED.emit('level', {to: t === 'hard' ? 2 : 1});
	if (!skipExamples) { STATE.stage = 'examples'; work.hidden = true; await playVideo(EXAMPLES[t], `ex-${t}-`); }
	STATE.stage = 'practice'; chips([], -1);
	practice(t);
}

// ---- Practice --------------------------------------------------------------------------------------
const W = (side, axis = 'x') => St.sideWord(side, axis);
function dataHTML(it) {
	const ax = it.axis ?? 'x';
	const show = (arr, s, names) => arr.length ? `<span class="${s === '+' ? 'p' : 'm'}">${W(s, ax)}: ${arr.map((F, i) => `${names?.[i] ? names[i] + ' ' : ''}${F === null ? '<span class="num">F</span>' : nN(F)}`).join(' , ')}</span>` : `<span class="${s === '+' ? 'p' : 'm'}">${W(s, ax)}: אין כוחות</span>`;
	return `<div class="data">${show(it.p, '+', it.names?.p)}${show(it.m, '-', it.names?.m)}</div>`;
}
const dirButtons = (ax) => `<div class="dirs">${['+', '-', '0'].map((s) => `<button class="b dir" data-s="${s}">${W(s, ax)}${s === '0' ? ' (השקול 0)' : ''}</button>`).join('')}</div>`;
function wireDirs(root, cb) { root.querySelectorAll('.dir').forEach((b) => { b.onclick = () => { root.querySelectorAll('.dir').forEach((x) => x.classList.toggle('on', x === b)); cb?.(b.dataset.s); }; }); }
const val = (el) => { const v = el.value.trim().replace(',', '.'); return v === '' ? null : Number(v); };
// Wrong-answer feedback stays until the student taps it away (teach-first rule).
function feedback(box, html, good = false) {
	return new Promise((res) => {
		box.innerHTML = `<div class="fb ${good ? 'good' : 'bad'}">${html}${good ? '' : '<div class="row" style="margin-top:8px"><button class="b y">הבנתי, לנסות שוב</button></div>'}</div>`;
		if (good) return res();
		box.querySelector('button').onclick = () => { box.innerHTML = ''; res(); };
	});
}
function shuffle(a, seed) { const r = a.map((x, i) => [x, Math.sin(seed * 99 + i * 7.1) * 1e4 % 1]); return r.sort((x, y) => x[1] - y[1]).map((x) => x[0]); }

async function practice(track) {
	const list = PRACTICE[track];
	STATE.items = P.data[`items-${track}`] ?? [];
	for (let i = STATE.items.length; i < list.length; i++) {
		const it = list[i], rec = {i, kind: it.kind, first: true, steps: false};
		const t = ask(`${track}-${i + 1}`, it.kind === 'inv' ? 'מציאת כוח חסר' : it.kind === 'err' ? 'איתור טעות בפתרון' : 'חישוב השקול');
		STATE.items.push(rec);
		await St.figure(it);
		Object.defineProperty(rec, 't', {value: t}); // (not part of the saved record)
		await item(it, rec, i, list.length, track);
		P.data[`items-${track}`] = STATE.items; P.mark(`${track}-${i}`);
	}
	end();
}
function head(i, n, it) {
	const ax = it.axis ?? 'x';
	const ask = it.kind === 'inv' ? `מה צריך להיות <span class="num">F</span>?` : it.kind === 'err' ? 'מה הטעות?' : 'מה השקול? כמה ניוטון, ולאיזה כיוון?';
	return `<div class="row"><b>תרגיל ${i + 1} מתוך ${n}</b><span class="sp" style="flex:1"></span><span class="dim">${STATE.track === 'easy' ? 'צעד אחר צעד' : 'אתגר'}</span></div><div class="prog"><i style="width:${(i / n) * 100}%"></i></div>
	${it.story ? `<p>${esc(it.story)}</p>` : ''}${dataHTML(it)}<div class="q">${ask}</div>`;
}
function summary(it) {
	const ax = it.axis ?? 'x', P = St.sum(it.p), M = St.sum(it.m), n = St.netOf(it.p, it.m);
	const sumTxt = (arr) => arr.length > 1 ? `${arr.join(' + ')} = ${St.sum(arr)}` : `${St.sum(arr)}`;
	const big = Math.max(P, M), small = Math.min(P, M);
	return `${W('+', ax)}: <span class="num">${sumTxt(it.p)}</span> · ${W('-', ax)}: <span class="num">${it.m.length ? sumTxt(it.m) : 0}</span><br>חזק פחות חלש: <span class="num">${big} − ${small} = ${n.N}</span><br>השקול: <b>${n.N === 0 ? `${nN(0)}, אין כיוון` : `${nN(n.N)} ${W(n.side, ax)}`}</b>`;
}
async function next(box, html) {
	await new Promise((res) => { box.innerHTML = `<div class="fb good">${html}<div class="row" style="margin-top:8px"><button class="b y" id="nx">הבא ←</button></div></div>`; $('#nx').onclick = res; if (FAST) setTimeout(res, 10); });
}

async function item(it, rec, i, n, track) {
	if (it.kind === 'inv') return invItem(it, rec, i, n);
	if (it.kind === 'err') return errItem(it, rec, i, n);
	const guided = it.guided || false;
	screen(head(i, n, it) + `<div id="body"></div><div id="fb"></div>`);
	const ok = guided ? await stepsFlow(it, rec) : await finalFlow(it, rec, track);
	if (!rec.shown) rec.t.right(); // sent at once, not after "הבא"
	if (ok !== 'shown') await St.solve();
	await next($('#fb'), `${rec.first ? 'נכון מהניסיון הראשון!' : 'נכון.'}<br>${summary(it)}`);
}
// The three steps, one by one. Each: a miss → hint; a second miss → the step is shown.
async function stepsFlow(it, rec) {
	rec.steps = true;
	const ax = it.axis ?? 'x', P = St.sum(it.p), M = St.sum(it.m), N = St.netOf(it.p, it.m);
	const body = $('#body'), fb = $('#fb');
	body.innerHTML = `
	<div class="step now" id="s1"><h3>צעד 1 · מחברים כל צד לבד</h3><div class="row"><label class="field">${W('+', ax)} בסך הכול <input id="iP" inputmode="decimal"> N</label><label class="field">${W('-', ax)} בסך הכול <input id="iM" inputmode="decimal"> N</label></div><div class="row"><button class="b y" id="k1">בדיקה</button></div></div>
	<div class="step" id="s2" hidden><h3>צעד 2 · הצד החזק פחות הצד החלש</h3><div class="row"><label class="field">השקול <input id="iN" inputmode="decimal"> N</label><button class="b y" id="k2">בדיקה</button></div></div>
	<div class="step" id="s3" hidden><h3>צעד 3 · לאיזה כיוון?</h3>${dirButtons(ax)}</div>`;
	St.step(1);
	// step 1
	for (let miss = 0; ; ) {
		await click($('#k1'));
		if (FAST) { $('#iP').value = P; $('#iM').value = M; }
		const a = val($('#iP')), b = val($('#iM'));
		if (a === P && b === M) break;
		rec.first = false; miss++;
		const one = (arr, v) => arr.length > 1 && arr.includes(v);
		if (a !== null && b !== null) rec.t.miss(one(it.p, a) || one(it.m, b) ? 'לא חיברו את כל הצד' : '');
		let h = one(it.p, a) || one(it.m, b) ? 'באחד הצדדים יש יותר מכוח אחד: מחברים את כולם.' : (a === null || b === null) ? 'כתבו מספר בשתי המשבצות. בצד שאין בו כוחות כותבים 0.' : 'מחברים רק את המספרים של אותו צד. בצד שאין בו כוחות כותבים 0.';
		if (miss >= 2) { rec.shown = true; $('#iP').value = P; $('#iM').value = M; h = `ככה: ${W('+', ax)} <span class="num">${it.p.length ? it.p.join(' + ') : 0} = ${P}</span>, ${W('-', ax)} <span class="num">${it.m.length ? it.m.join(' + ') : 0} = ${M}</span>.`; await feedback(fb, h, true); break; }
		await feedback(fb, h);
	}
	$('#iP').classList.add('ok'); $('#iM').classList.add('ok');
	await St.stepShow(1);
	$('#s1').className = 'step done'; $('#k1').hidden = true; $('#s2').hidden = false; $('#s2').classList.add('now'); St.step(2); $('#iN').focus({preventScroll: true});
	// step 2
	for (let miss = 0; ; ) {
		await click($('#k2'));
		if (FAST) $('#iN').value = N.N;
		const v = val($('#iN'));
		if (v === N.N) break;
		rec.first = false; miss++;
		if (v !== null) rec.t.miss(v === P + M && P && M ? 'חיבור במקום חיסור' : '');
		let h = v === P + M && P && M ? 'חיברתם את שני הצדדים. כאן מחסרים: הגדול פחות הקטן.' : 'לוקחים את הסכום הגדול, ומחסרים ממנו את הקטן.';
		if (miss >= 2) { rec.shown = true; $('#iN').value = N.N; await feedback(fb, `ככה: <span class="num">${Math.max(P, M)} − ${Math.min(P, M)} = ${N.N}</span>.`, true); break; }
		await feedback(fb, h);
	}
	fb.innerHTML = '';
	$('#iN').classList.add('ok');
	await St.stepShow(2);
	$('#s2').className = 'step done'; $('#k2').hidden = true; $('#s3').hidden = false; $('#s3').classList.add('now'); St.step(3);
	// step 3
	for (let miss = 0; ; ) {
		const s = FAST ? N.side : await new Promise((r) => wireDirs($('#s3'), r));
		if (s === N.side) break;
		rec.first = false; miss++; rec.t.miss('כיוון השקול שגוי');
		const h = N.side === '0' ? 'כשהשקול 0, אין לו כיוון.' : s === '0' ? 'השקול אינו 0, ולכן יש לו כיוון.' : 'הכיוון הוא לצד שבו הסכום גדול יותר.';
		if (miss >= 2) { rec.shown = true; await feedback(fb, `הצד החזק: ${N.side === '0' ? 'אין, שני הצדדים שווים' : W(N.side, ax)}.`, true); break; }
		await feedback(fb, h);
	}
	$('#s3').className = 'step done'; St.step(0);
	return 'shown';
}
const click = (b) => new Promise((r) => { b.onclick = r; if (FAST) setTimeout(() => answerFast(r), 5); });
// ?fast: the test run answers right (the flow, not the student, is tested).
let answerFast = (r) => r();
// Final answer only: number + direction. Two misses → the three steps open (help, not a penalty).
async function finalFlow(it, rec, track) {
	const ax = it.axis ?? 'x', P = St.sum(it.p), M = St.sum(it.m), N = St.netOf(it.p, it.m);
	const body = $('#body'), fb = $('#fb');
	let dir = null;
	body.innerHTML = `<div class="row"><label class="field">השקול <input id="iN" inputmode="decimal"> N</label></div>${dirButtons(ax)}<div class="row"><button class="b y" id="k">בדיקה</button><button class="b" id="help">${track === 'easy' ? 'לפרק לשלבים' : 'צריך עזרה? לשלבים'}</button></div>`;
	wireDirs(body, (s) => { dir = s; });
	const help = new Promise((r) => { $('#help').onclick = () => r('help'); });
	for (let miss = 0; ; ) {
		const r = await Promise.race([click($('#k')).then(() => 'check'), help]);
		if (r === 'help') { rec.first = false; rec.t.helped(); FEED.emit('help', {exercise: `${track}-${rec.i + 1}`, kind: 'steps'}); return stepsFlow(it, rec); }
		const v = val($('#iN'));
		if (FAST) { $('#iN').value = N.N; return true; }
		if (v === N.N && dir === N.side) return true;
		rec.first = false; miss++;
		if (v !== null && dir !== null) rec.t.miss(v === P + M && P && M ? 'חיבור במקום חיסור' : v === N.N ? 'כיוון השקול שגוי' : '');
		if (miss >= 2) { await feedback(fb, 'נפרק את התרגיל לשלושת הצעדים, ונעשה אותו יחד.'); return stepsFlow(it, rec); }
		let h;
		if (dir === null) h = 'חסר הכיוון: בחרו לאיזה צד השקול פונה.';
		else if (v === P + M && P && M) h = 'חיברתם את כל הכוחות. כוחות בכיוונים מנוגדים לא מחברים: מחסרים, הצד החזק פחות הצד החלש.';
		else if (v === N.N && N.side === '0') h = 'המספר נכון. כשהשקול 0, אין לו כיוון.';
		else if (v === N.N) h = `המספר נכון. הכיוון: לצד החזק. כמה יש ${W('+', ax)} בסך הכול, וכמה ${W('-', ax)}?`;
		else h = `נבדוק שוב לפי המשפט: קודם מחברים כל צד לבד, ואז החזק פחות החלש.`;
		await feedback(fb, h);
	}
}
async function invItem(it, rec, i, n) {
	const unknownP = it.p.includes(null);
	const kp = St.sum(it.p.filter((x) => x !== null)), km = St.sum(it.m.filter((x) => x !== null));
	const T = it.target; // the net force, toward '+' (right)
	const F = unknownP ? T + km - kp : kp - km - T;
	const solved = {...it, p: it.p.map((x) => x ?? F), m: it.m.map((x) => x ?? F)};
	screen(head(i, n, it) + `<p>השקול צריך להיות: <b>${T === 0 ? `${nN(0)}` : `${nN(T)} ימינה`}</b></p><div class="row"><label class="field"><span class="num">F =</span> <input id="iF" inputmode="decimal"> N</label><button class="b y" id="k">בדיקה</button></div><div id="fb"></div>`);
	const fb = $('#fb');
	for (let miss = 0; ; ) {
		await click($('#k'));
		const v = FAST ? F : val($('#iF'));
		if (v === F) break;
		rec.first = false; miss++;
		const other = unknownP ? km : kp;
		if (v !== null) rec.t.miss(v === other && T !== 0 ? 'התעלמות מהשקול' : '');
		let h = T === 0 ? `שקול 0 אומר ששני הצדדים שווים. כמה יש בצד השני בסך הכול?` : `השקול ${nN(T)} ימינה: הצד הימני צריך להיות גדול יותר מהשמאלי ב-<span class="num">${T}</span>.`;
		if (v === other && T !== 0) h = 'אם F שווה לצד השני, השקול 0. כאן השקול לא 0: ' + h;
		if (miss >= 2) {
			rec.shown = true;
			h = T === 0 ? `הצד השני: <span class="num">${other}</span>. שקול 0, ולכן <span class="num">F = ${F} N</span>.` : unknownP ? `שמאלה יש <span class="num">${km}</span>. ימינה צריך יותר ב-<span class="num">${T}</span>: <span class="num">F = ${km} + ${T} = ${F} N</span>.` : `ימינה יש <span class="num">${kp}</span>. שמאלה צריך פחות ב-<span class="num">${T}</span>: <span class="num">F = ${kp} − ${T} = ${F} N</span>.`;
			$('#iF').value = F; await feedback(fb, h, true); break;
		}
		await feedback(fb, h);
	}
	if (!rec.shown) rec.t.right(); // sent at once, not after "הבא"
	await St.figure(solved); await St.solve();
	await next(fb, `${rec.first ? 'נכון מהניסיון הראשון!' : 'נכון.'} <span class="num">F = ${F} N</span><br>${summary(solved)}`);
}
async function errItem(it, rec, i, n) {
	const order = shuffle(it.opts.map((t, k) => k), i + 3);
	const claim = `${nN(it.claim.N)} ${W(it.claim.side)}`;
	screen(head(i, n, it) + `<p>רון פתר וכתב: השקול הוא <b>${claim}</b>.</p><div class="opts">${order.map((k) => `<button class="b opt" data-k="${k}">${esc(it.opts[k])}</button>`).join('')}</div><div id="fb"></div>`);
	const fb = $('#fb');
	for (let miss = 0; ; ) {
		const k = FAST ? it.answer : await new Promise((r) => work.querySelectorAll('.opt:not(.wrong)').forEach((b) => { b.onclick = () => r(+b.dataset.k); }));
		if (k === it.answer) break;
		rec.first = false; miss++;
		rec.t.miss();
		work.querySelector(`.opt[data-k="${k}"]`).classList.add('wrong');
		const P = St.sum(it.p), M = St.sum(it.m);
		const h = `בדקו את החישוב של רון: ימינה <span class="num">${P}</span>, שמאלה <span class="num">${M}</span>. מה הוא עשה עם שני המספרים?`;
		if (miss >= 2) { rec.shown = true; await feedback(fb, `רון חיבר: <span class="num">${P} + ${M} = ${P + M}</span>. אבל הכוחות בכיוונים מנוגדים, ולכן מחסרים.`, true); break; }
		await feedback(fb, h);
	}
	if (!rec.shown) rec.t.right(); // sent at once, not after "הבא"
	await St.solve();
	await next(fb, `${rec.first ? 'נכון מהניסיון הראשון!' : 'נכון.'} רון חיבר במקום לחסר.<br>${summary(it)}`);
}

function end() {
	STATE.stage = 'end'; STATE.done = true; if (STATE.items.length) FEED.emit('finish');
	const n = STATE.items.length, first = STATE.items.filter((r) => r.first).length;
	store('ahub:net-force', {track: STATE.track, first, n, at: Date.now(), cls: CLASS?.id ?? null});
	St.scene({forces: [], net: {side: '+', F: 3}}).then(() => St.card({kick: 'יוצאים עם משפט אחד', ...SENTENCE}));
	const other = STATE.track === 'easy' ? 'hard' : 'easy';
	screen(`<h2>כל הכבוד${NICK ? ', ' + esc(NICK) : ''}!</h2>
	${n ? `<p class="q">פתרתם ${n} תרגילים. מהניסיון הראשון: <span class="num">${first}</span> מתוך <span class="num">${n}</span>.</p>` : ''}
	<p>זה המשפט שיוצאים איתו מהלומדה. נסו להגיד אותו בקול:</p>${sentenceHTML()}
	<div class="row"><button class="b y" id="o">לנסות גם את המסלול ${other === 'hard' ? 'המתקדם' : 'צעד אחר צעד'}</button><button class="b" id="v">לראות שוב את הסרטון</button></div>`);
	P.clear(); // finished: the next visit starts from the beginning
	$('#o').onclick = () => startTrack(other);
	$('#v').onclick = async () => { work.hidden = true; St.card(null); await playVideo(VIDEO); end(); };
}
if (FAST && q.has('auto')) $('#go').click();
