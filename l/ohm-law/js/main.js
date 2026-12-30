// Lesson 21 · זרם, מתח והתנגדות: הניסוי וחוק אוהם (ט׳6, 45 minutes).
// intro → video (the three words) → notebook page 1 (title, aim, equipment, hypothesis) → the
// hypothesis the student wrote → the experiment in the 3D lab (4 measurements + "the same current on the
// other side") → notebook: table, graph → five conclusions → Ohm's law → two worked examples copied →
// the questions (the book's three in the notebook) → back to the lamp → summary → end.
// The lesson QR (scripts/lesson-qr.mjs) opens this page with ?c=<class code> (only its hash is kept).
// Test flags: ?fast (no waiting, right answers), ?auto (with ?fast: runs itself), ?jump=page1|lab|graph|concl|ohm|q|end.
import * as St from './stage.js?v=2612-1826';
import * as T from './content.js?v=2612-1826';
import {CLASS_KEYS} from './classes.js?v=2612-1826';
import {FEED, ask, begin} from './feed.js?v=2612-1826';
import {progress} from './resume.js?v=3012-r1';
const P = progress('ohm-law');

begin('ohm-law', 21);

const $ = (s) => document.querySelector(s);
const q = new URLSearchParams(location.search);
const FAST = q.has('fast'), QUICK = q.has('quick'); // ?quick: a test run without the writing waits
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const rich = St.rich;
const store = (k, v) => { try { v === undefined ? localStorage.removeItem(k) : localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch {} };
const load = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const STATE = window.__lesson = {stage: 'intro', hyp: null, meas: [], concl: [], items: [], done: false};

St.init($('#stage'), {fast: FAST});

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
// formulas, numbers with units and Latin letters stay left to right inside the Hebrew line
const ltr = (t) => t.replace(/\[\[(.+?)\]\]/g, '$1').replace(/[0-9A-Za-zΩ][0-9A-Za-zΩ .=\/×·+−≈()]*[0-9A-Za-zΩ)]|[A-Za-zΩ]/g, (m) => `⁦${m.replace(/ /g, ' ')}⁩`);
function caption(text) {
	const cap = $('#cap');
	cap.innerHTML = ltr(text).split(/( +)/).map((w) => (/^ +$/.test(w) ? w : `<span class="w">${esc(w)}</span>`)).join('');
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
const PARTS = ['הסבר', 'השערה', 'ניסוי', 'תוצאות', 'מסקנות', 'חוק אוהם', 'שאלות', 'סיכום'];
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
	work.scrollIntoView({block: 'nearest', behavior: FAST ? 'auto' : 'smooth'});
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

// ---- The notebook page (lined paper, the margin on the right) ------------------------------------
function tableHTML(meas) {
	const rows = T.PHYS.fracs.map((f) => { const m = meas.find((x) => x.f === f); return `<tr${m ? '' : ' class="empty"'}><td>${T.POS_WORD[f]}</td><td><span class="num">${St.fmt(T.PHYS.Rfull * f)}</span></td><td><span class="num">${m ? m.read : ''}</span></td></tr>`; }).join('');
	return `<table class="nt"><thead><tr><th>החלק מאורך הנגד</th><th>ההתנגדות <span class="num">(Ω)</span></th><th>עוצמת הזרם <span class="num">(A)</span></th></tr></thead><tbody>${rows}</tbody></table>`;
}
function graphSVG(meas, {curve = true} = {}) {
	const X = (r) => 60 + r * 22, Y = (i) => 250 - i * 190; // R: 0..20 Ω, I: 0..1.1 A
	let g = `<svg class="graph" viewBox="0 0 520 300" dir="ltr" style="direction:ltr">`;
	for (let r = 0; r <= 20; r += 2) g += `<line x1="${X(r)}" y1="${Y(0)}" x2="${X(r)}" y2="${Y(1.1)}" class="gl"/>${r % 4 === 0 ? `<text x="${X(r)}" y="${Y(0) + 20}" class="gt">${r}</text>` : ''}`;
	for (let k = 0; k <= 11; k++) { const i = k / 10; g += `<line x1="${X(0)}" y1="${Y(i)}" x2="${X(20)}" y2="${Y(i)}" class="gl"/>${k % 2 === 0 ? `<text x="${X(0) - 10}" y="${Y(i) + 5}" class="gt" text-anchor="end">${i.toFixed(1)}</text>` : ''}`; }
	g += `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(20.5)}" y2="${Y(0)}" class="ax"/><line x1="${X(0)}" y1="${Y(0)}" x2="${X(0)}" y2="${Y(1.15)}" class="ax"/>`;
	g += `<text x="${X(20)}" y="${Y(0) + 42}" class="gx" text-anchor="end">R (Ω)</text><text x="${X(0) + 8}" y="${Y(1.1) - 8}" class="gx">I (A)</text>`;
	if (curve && meas.length === 4) { let d = ''; for (let r = 4; r <= 19.5; r += 0.25) d += `${d ? 'L' : 'M'}${X(r).toFixed(1)},${Y(4.5 / r).toFixed(1)}`; g += `<path d="${d}" class="cv"/>`; }
	for (const m of meas) g += `<circle cx="${X(T.PHYS.Rfull * m.f)}" cy="${Y(m.I)}" r="7" class="pt"/>`;
	return g + '</svg>';
}
function noteHTML(lines, {from = 0, meas = STATE.meas, curve = false} = {}) {
	const body = lines.map((l, i) => {
		const cls = i >= from ? ' new' : '';
		if (l.kind === 'title') return `<div class="nl ttl${cls}"><span class="date">תאריך: ___</span><b>${rich(l.t)}</b></div>`;
		if (l.kind === 'h') return `<div class="nl h${cls}"><span class="sn">${l.n}</span><b>${rich(l.t)}</b></div>`;
		if (l.kind === 'fill') return `<div class="nl fill${cls}">${rich(l.t).replace(/_{3,}/g, '<u>&emsp;&emsp;&emsp;&emsp;</u>')}</div>`;
		if (l.kind === 'table') return `<div class="nl${cls}">${tableHTML(meas)}</div>`;
		if (l.kind === 'graph') return `<div class="nl${cls}">${graphSVG(meas, {curve})}</div>`;
		return `<div class="nl${cls}">${rich(l.t)}</div>`;
	}).join('');
	return `<div class="paper"><div class="ptag">במחברת</div>${body}</div>`;
}
// Show a notebook section, say how to write it, wait for "כתבתי ✓".
async function notebook(lines, talk, {head = '', label = 'כתבתי ✓', extra = ''} = {}) {
	const t0 = Date.now(), part = Object.keys(T.NOTEBOOK).find((k) => T.NOTEBOOK[k] === lines);
	if (P.done(`n-${part}`) && part !== 'graph') return;
	screen(`${head}${noteHTML(lines)}${extra}<div class="row"><button class="b y big" id="wrote">${label}</button></div>`);
	const btn = $('#wrote'); btn.disabled = true;
	$('#ctrl').hidden = false;
	for (const b of talk ?? []) await say(b);
	$('#ctrl').hidden = true;
	await waitButton(btn, writeSec(lines.map((l) => l.t ?? '').join(' ')), label);
	FEED.emit('copy', {id: `note-${part}`, sec: Math.round((Date.now() - t0) / 1000)}); P.mark(`n-${part}`);
}

// ---- Start -----------------------------------------------------------------------------------------
$('#go').onclick = async () => {
	if (!NICK) { const v = $('#nick').value.trim(); if (v.length < 2) { $('#nick').focus(); $('#nick').placeholder = 'כתבו שם כדי להתחיל'; return; } NICK = v; store('ahub:nick', v); showName(); }
	$('#intro').hidden = true;
	AU.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; AU.play().catch(() => {});
	await voiceReady; if (!P.load()) FEED.emit('start');
	if (P.data.items) STATE.items = P.data.items;
	const j = q.get('jump') ?? '';
	const ORDER = ['', 'page1', 'lab', 'graph', 'concl', 'ohm', 'q', 'end'];
	const from = Math.max(0, ORDER.indexOf(j));
	if (from > 2) { STATE.hyp = 'down'; STATE.meas = T.PHYS.fracs.map((f) => ({f, I: T.I_of(f), read: St.fmt(T.I_of(f))})); }
	const steps = [video, page1, experiment, results, conclusions, ohm, questions, finish];
	if (P.data.hyp) STATE.hyp = P.data.hyp;
	if (P.data.meas) STATE.meas = P.data.meas;
	if (P.data.concl) STATE.concl = P.data.concl;
	const keep = () => Object.assign(P.data, {hyp: STATE.hyp, meas: STATE.meas, concl: STATE.concl, items: STATE.items});
	for (let k = from; k < steps.length; k++) { if (P.done(`s${k}`)) continue; await steps[k](); if (k < steps.length - 1) { keep(); P.mark(`s${k}`); } }
};

async function video() { STATE.stage = 'video'; chips(0); await playVideo(T.VIDEO); }

async function page1() {
	STATE.stage = 'page1'; chips(1); St.clearAll();
	await notebook(T.NOTEBOOK.page1, T.NOTE_TALK.page1, {head: '<h2>דף חדש במחברת</h2><p>כותבים בדיוק לפי הסדר הזה: כותרת, ואחריה הסעיפים עם המספרים.</p>'});
	screen(`<h2>מה כתבתם בהשערה?</h2><p>בחרו את מה שכתבתם במחברת. זה לא מבחן: כך הלומדה תדע מה לבדוק איתכם בסוף.</p><div class="opts">${T.HYP.map((h) => `<button class="b opt" data-h="${h.id}">כאשר ההתנגדות גדלה, ${h.t}</button>`).join('')}</div>`);
	STATE.hyp = FAST ? 'down' : await new Promise((r) => work.querySelectorAll('.opt').forEach((b) => { b.onclick = () => r(b.dataset.h); }));
	work.querySelectorAll('.opt').forEach((b) => { b.disabled = true; b.classList.toggle('on', b.dataset.h === STATE.hyp); });
	await say(T.NOTE_TALK.picked);
}

// ---- The experiment --------------------------------------------------------------------------------
async function experiment() {
	STATE.stage = 'lab'; chips(2); St.clearAll();
	document.body.classList.remove('work'); work.hidden = true;
	await playVideo([{beats: T.LAB_INTRO}]);
	// the table in the notebook first, empty
	await notebook(T.NOTEBOOK.table, T.NOTE_TALK.table, {head: '<h2>מכינים טבלה</h2><p>משרטטים במחברת את הטבלה, עם הכותרת והעמודות. את עמודת הזרם ממלאים בזמן הניסוי.</p>', label: 'הטבלה מוכנה ✓'});
	await St.circuit({f: 0.25, closed: false}); St.lab(true); St.inset(true);
	St.view('all');
	if (!P.data.meas) STATE.meas = [];
	for (let n = STATE.meas.length; n < 4; n++) {
		const f = T.PHYS.fracs[n];
		await measure(n, f);
		if (n === 0) await swapCheck(f);
		P.data.meas = STATE.meas; P.mark(`m${n}`);
	}
	St.inset(false);
	labScreen(-1);
	await say(T.LAB.done);
	await waitButton($('#labok'), 3, 'כל המספרים בטבלה ✓');
	St.lab(false);
}
function labScreen(n, f) {
	const target = n >= 0 ? `<p class="q">${n === 0 ? 'מדידה ראשונה' : `מדידה ${n + 1} מתוך 4`}: המגע על <b>${T.POS_WORD[f]}</b></p>` : '<p class="q">סיימתם את ארבע המדידות.</p>';
	screen(`<div class="row"><b>הניסוי</b><span style="flex:1"></span><span class="dim">שלוש סוללות: <span class="num">4.5 V</span>, כל הזמן</span></div>${target}
	<div id="ctl" ${n < 0 ? 'hidden' : ''}>
		<div class="lab-row"><span class="lab-k">1. המגע על הנגד</span><div class="pos">${T.PHYS.fracs.map((x) => `<button class="b posb" data-f="${x}" ${x === f ? '' : 'disabled'}>${T.POS_WORD[x]}</button>`).join('')}</div></div>
		<div class="lab-row"><span class="lab-k">2. המתג</span><button class="b sw" id="sw">${St.state.closed ? 'המתג סגור ✓' : 'סגירת המתג'}</button></div>
		<div class="lab-row"><span class="lab-k">3. מה מראה מד הזרם?</span><label class="field"><input id="rd" inputmode="decimal" disabled> <span class="num">A</span></label><button class="b y" id="chk" disabled>בדיקה</button></div>
	</div>
	<div id="fb"></div>
	<details class="mini" ${n < 0 ? 'open' : ''}><summary>הטבלה עד עכשיו</summary>${tableHTML(STATE.meas)}</details>
	${n < 0 ? '<div class="row"><button class="b y big" id="labok">כל המספרים בטבלה ✓</button></div>' : ''}`, 'lab');
}
async function measure(n, f) {
	labScreen(n, f);
	say(n === 0 ? T.LAB.first : T.LAB.next); // the buttons work while the instruction is spoken
	// 1. the slider
	if (St.state.f !== f || n === 0) {
		const pb = work.querySelector(`.posb[data-f="${f}"]`); pb.classList.add('pulse');
		await click(pb); pb.classList.remove('pulse'); pb.classList.add('on');
		St.setSlider(f); await new Promise((r) => setTimeout(r, FAST ? 0 : 700));
	}
	// 2. the switch (closed once; it stays closed)
	const sw = $('#sw');
	if (!St.state.closed) { sw.classList.add('pulse'); await click(sw); St.setClosed(true); sw.classList.remove('pulse'); sw.textContent = 'המתג סגור ✓'; await new Promise((r) => setTimeout(r, FAST ? 0 : 1200)); }
	sw.disabled = true;
	// 3. the reading
	const I = T.I_of(f), rd = $('#rd'), chk = $('#chk'), fb = $('#fb');
	rd.disabled = false; chk.disabled = false; rd.focus({preventScroll: true});
	say(T.LAB.read);
	let clean = true;
	for (let miss = 0; ; ) {
		await click(chk);
		const v = FAST ? I : Number(rd.value.trim().replace(',', '.'));
		if (rd.value.trim() !== '' || FAST) if (Math.abs(v - I) <= 0.035) break;
		miss++; clean = false;
		if (miss >= 2) { rd.value = St.fmt(I); await feedback(fb, `המחוג מצביע על <span class="num">${St.fmt(I)} A</span>${I < 0.34 && I > 0.32 ? ' (קצת אחרי 0.3, בין הקו של 0.3 לקו של 0.35)' : ''}. כל קו קטן בסקאלה הוא <span class="num">0.05 A</span>.`, true); break; }
		await feedback(fb, rd.value.trim() === '' ? 'כתבו את המספר שעליו המחוג מצביע.' : `עוד לא. בחלון "מד הזרם מקרוב" יש מספר כל <span class="num">0.1 A</span>, ובין כל שני מספרים יש עוד קו קטן: חצי הדרך, <span class="num">0.05 A</span>. על איזה קו המחוג עומד?`);
	}
	rd.classList.add('ok'); rd.disabled = true; chk.hidden = true;
	STATE.meas.push({f, I, read: St.fmt(I)}); FEED.emit('guided', {item: `meas${n + 1}`, clean});
	work.querySelector('details.mini').outerHTML = `<details class="mini" open><summary>הטבלה עד עכשיו</summary>${tableHTML(STATE.meas)}</details>`;
	fb.innerHTML = `<div class="fb good">נכון: <span class="num">${St.fmt(I)} A</span>${Math.abs(I - 1 / 3) < 0.01 ? ' (בערך)' : ''}. כתבו את המספר בטבלה במחברת, בשורה של "${T.POS_WORD[f]}".<div class="row" style="margin-top:8px"><button class="b y" id="wr">כתבתי בטבלה ✓</button></div></div>`;
	say(T.LAB.right);
	await waitButton($('#wr'), 6, 'כתבתי בטבלה ✓');
}
// After the first measurement: the ammeter on the other side of the circuit shows the same current.
async function swapCheck(f) {
	const fb = $('#fb');
	fb.innerHTML = `<div class="fb"><b>בדיקה קטנה:</b> האם הזרם שווה בכל מקום במעגל?<div class="row" style="margin-top:8px"><button class="b y" id="mv">להעביר את מד הזרם לצד השני</button></div></div>`;
	say(T.LAB.swap);
	await click($('#mv'));
	St.setAmmeter('B'); St.inset(true); await St.view('all', 1);
	await new Promise((r) => setTimeout(r, FAST ? 0 : 1500));
	fb.innerHTML = `<div class="fb good">בצד השני, מד הזרם מראה שוב <span class="num">${St.fmt(T.I_of(f))} A</span>. אותו זרם בדיוק.</div>`;
	await say(T.LAB.same);
	St.setAmmeter('A'); St.inset(true);
}

// ---- Results: the graph ------------------------------------------------------------------------------
async function results() {
	STATE.stage = 'graph'; chips(3);
	await notebook(T.NOTEBOOK.graph, T.NOTE_TALK.graph, {head: '<h2>מציירים גרף</h2><p>הנקודות הן המדידות שלכם. בציור במחברת מחברים אותן בקו עקום ורך.</p>'});
	work.querySelector('.paper').outerHTML = noteHTML(T.NOTEBOOK.graph, {from: 9, curve: true});
}

// ---- Conclusions --------------------------------------------------------------------------------------
async function conclusions() {
	STATE.stage = 'concl'; chips(4);
	St.card({kick: 'הטבלה שלכם', list: STATE.meas.map((m) => `[[R = ${St.fmt(T.PHYS.Rfull * m.f)} Ω]] ← [[I = ${m.read} A]]`)});
	screen(noteHTML(T.NOTEBOOK.conclusions));
	await say(T.NOTE_TALK.conclusions);
	for (const c of T.CONCLUSIONS) await P.once(`c${c.n}`, async () => { await conclusion(c); P.data.concl = STATE.concl; });
	St.card(null);
}
async function conclusion(c) {
	const rec = {n: c.n, first: true}; STATE.concl.push(rec);
	let write;
	if (c.answer === 'hyp') {
		const yes = STATE.hyp === 'down';
		write = T.Q2_WRITE[STATE.hyp];
		screen(`<div class="row"><b>מסקנה ${c.n} מתוך 5</b></div><div class="q">${esc(c.q)}</div><p>ההשערה שלכם: <b>כאשר ההתנגדות גדלה, ${esc(T.HYP.find((h) => h.id === STATE.hyp).t)}</b>.<br>התוצאה בניסוי: <b>עוצמת הזרם קטנה</b>.</p><div id="fb"></div>`);
		await say(yes ? T.Q2_TALK.yes : T.Q2_TALK.no);
	} else {
		const order = shuffle(c.opts.length, c.n);
		screen(`<div class="row"><b>מסקנה ${c.n} מתוך 5</b></div><div class="q">${esc(c.q)}</div><div class="opts">${order.map((k) => `<button class="b opt" data-k="${k}">${rich(c.opts[k])}</button>`).join('')}</div><div id="fb"></div>`);
		const fb = $('#fb'), t = ask(`concl${c.n}`, 'מסקנות מהניסוי', 'concept');
		for (let miss = 0; ; ) {
			const k = FAST ? c.answer : await new Promise((r) => work.querySelectorAll('.opt:not(.wrong)').forEach((b) => { b.onclick = () => r(+b.dataset.k); }));
			if (k === c.answer) { t.right(); break; }
			rec.first = false; miss++; t.miss();
			work.querySelector(`.opt[data-k="${k}"]`).classList.add('wrong');
			if (miss >= 2) { await feedback(fb, `התשובה: <b>${rich(c.opts[c.answer])}</b>`, true); break; }
			await feedback(fb, rich(c.why[k]));
		}
		work.querySelectorAll('.opt').forEach((b) => { b.disabled = true; b.classList.toggle('on', +b.dataset.k === c.answer); });
		write = c.write;
	}
	$('#fb').innerHTML = `${noteHTML([{kind: 't', t: `${c.n}. ${write}`}])}<div class="row"><button class="b y big" id="wrote">כתבתי ✓</button></div>`;
	await say(T.WRITE_TALK);
	await waitButton($('#wrote'), writeSec(write), 'כתבתי ✓');
}

// ---- Ohm's law and the worked examples -----------------------------------------------------------------
async function ohm() {
	STATE.stage = 'ohm'; chips(5);
	await playVideo(T.OHM);
	await notebook(T.NOTEBOOK.ohm, [], {head: '<h2>סעיף 7: חוק אוהם</h2>'});
	for (const ex of T.EXAMPLES) {
		if (P.done(ex.id)) continue;
		await playVideo([ex]);
		screen(`<h2>מעתיקים את ${ex.title} למחברת</h2><p>הדוגמה על הלוח. מעתיקים שורה אחרי שורה, לפי הסדר: נתונים, מבוקש, נוסחה, הצבה, תשובה.</p><div class="row"><button class="b y big" id="cp">העתקתי ✓</button></div>`);
		say(T.COPY_TALK);
		await waitButton($('#cp'), 90 / RATES[rateI][0] * (rateI === 1 ? 1.33 : rateI === 2 ? 0.67 : 1), 'העתקתי ✓');
		FEED.emit('copy', {id: ex.id}); P.mark(ex.id);
	}
	St.board(null);
}

// ---- Questions -----------------------------------------------------------------------------------------
async function questions() {
	STATE.stage = 'q'; chips(6);
	St.board(null); St.card({kick: 'חוק אוהם', list: ['[[I = V / R]]', '[[V = I · R]]', '[[R = V / I]]']});
	screen('<h2>שאלות</h2>');
	await say(T.Q_TALK.intro);
	STATE.items = P.data.items ?? [];
	for (let i = 0; i < T.QUESTIONS.length; i++) await P.once('q-' + T.QUESTIONS[i].id, async () => { await question(T.QUESTIONS[i], i); P.data.items = STATE.items; });
	St.card(null);
}
const same = (a, b) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b));
async function question(it, i) {
	const rec = {id: it.id, first: true}, t = ask(it.id, it.kind === 'num' ? 'חישוב לפי חוק אוהם' : 'השפעת ההתנגדות על הזרם'); STATE.items.push(rec);
	const n = T.QUESTIONS.length;
	const top = `<div class="row"><b>שאלה ${i + 1} מתוך ${n}</b>${it.note ? '<span class="nb">פותרים גם במחברת</span>' : ''}</div><div class="prog"><i style="width:${(i / n) * 100}%"></i></div>
	<div class="given"><div><b>הנתונים:</b> ${it.given.map((g) => `<span class="gv">${rich(g)}</span>`).join('')}</div><div><b>מה צריך למצוא:</b> ${rich(it.find)}</div></div><div class="q">${rich(it.text)}</div>`;
	if (it.kind === 'num') {
		screen(`${top}<div class="row"><label class="field"><span class="num">${it.find} =</span> <input id="ans" inputmode="decimal"> <span class="num">${it.unit}</span></label><button class="b y" id="chk">בדיקה</button></div><div id="fb"></div>`);
		const fb = $('#fb');
		for (let miss = 0; ; ) {
			await click($('#chk'));
			const raw = $('#ans').value.trim().replace(',', '.'), v = FAST ? it.answer : Number(raw);
			if ((FAST || raw !== '') && same(v, it.answer)) { t.right(); break; }
			rec.first = false; miss++; if (raw !== '') t.miss(Object.entries(it.tag ?? {}).find(([k]) => Math.abs(Number(k) - v) < 0.01)?.[1]);
			if (miss >= 2) { $('#ans').value = it.answer; await feedback(fb, `הפתרון:<br>${it.solve.map(rich).join('<br>')}`, true); break; }
			const mis = Object.entries(it.mis ?? {}).find(([k]) => Math.abs(Number(k) - v) < 0.01);
			await feedback(fb, raw === '' ? 'כתבו מספר במשבצת.' : rich(mis ? mis[1] : it.hint));
		}
	} else {
		const order = shuffle(it.opts.length, i + 7);
		screen(`${top}<div class="opts">${order.map((k) => `<button class="b opt" data-k="${k}">${rich(it.opts[k])}</button>`).join('')}</div><div id="fb"></div>`);
		const fb = $('#fb');
		for (let miss = 0; ; ) {
			const k = FAST ? it.answer : await new Promise((r) => work.querySelectorAll('.opt:not(.wrong)').forEach((b) => { b.onclick = () => r(+b.dataset.k); }));
			if (k === it.answer) { t.right(); break; }
			rec.first = false; miss++; t.miss();
			work.querySelector(`.opt[data-k="${k}"]`).classList.add('wrong');
			if (miss >= 2) { await feedback(fb, `הפתרון:<br>${it.solve.map(rich).join('<br>')}`, true); break; }
			await feedback(fb, rich(it.why[k]));
		}
		work.querySelectorAll('.opt').forEach((b) => { b.disabled = true; b.classList.toggle('on', +b.dataset.k === it.answer); });
	}
	const fb = $('#fb');
	if (it.note) {
		const lines = [{kind: 't', t: `שאלה ${it.id === 'b1' ? '1' : it.id === 'b2a' ? '2א' : '2ב'}`}, {kind: 't', t: `נתונים: ${it.given.map((g) => `[[${g.replace(/^\[\[|\]\]$/g, '')}]]`).join('   ')}`}, ...it.solve.map((t) => ({kind: 't', t}))];
		fb.innerHTML = `<div class="fb good">${rec.first ? 'נכון מהניסיון הראשון!' : 'נכון.'} עכשיו כותבים במחברת:</div>${noteHTML(lines)}<div class="row"><button class="b y big" id="nx">כתבתי ✓</button></div>`;
		say(T.Q_TALK.write);
		await waitButton($('#nx'), writeSec(lines.map((l) => l.t).join(' ')), 'כתבתי ✓');
	} else {
		fb.innerHTML = `<div class="fb good">${rec.first ? 'נכון מהניסיון הראשון!' : 'נכון.'}<br>${it.solve.map(rich).join('<br>')}<div class="row" style="margin-top:8px"><button class="b y" id="nx">הבא ←</button></div></div>`;
		await click($('#nx'));
	}
}

// ---- The end -----------------------------------------------------------------------------------------
async function finish() {
	STATE.stage = 'end'; chips(7);
	await playVideo(T.END);
	await notebook(T.NOTEBOOK.summary, [T.NOTE_TALK.summary], {head: '<h2>סעיף 10: סיכום</h2>'});
	STATE.done = true; FEED.emit('finish'); P.clear();
	const first = STATE.items.filter((r) => r.first).length, n = STATE.items.length;
	store('ahub:ohm-law', {hyp: STATE.hyp, meas: STATE.meas.map((m) => m.read), concl: STATE.concl.filter((c) => c.first).length, first, n, at: Date.now(), cls: CLASS?.id ?? null});
	St.card({kick: 'יוצאים עם משפט אחד', ...T.SENTENCE});
	screen(`<h2>כל הכבוד${NICK ? ', ' + esc(NICK) : ''}!</h2>
	<p class="q">עשיתם ניסוי שלם: השערה, ארבע מדידות, טבלה, גרף ומסקנות.${n ? ` בשאלות: <span class="num">${first}</span> מתוך <span class="num">${n}</span> מהניסיון הראשון.` : ''}</p>
	<p>זה המשפט שיוצאים איתו. נסו להגיד אותו בקול:</p><div class="sent"><div class="pre">${rich(T.SENTENCE.pre)}</div><div class="main">${rich(T.SENTENCE.main)}</div><div class="post">${rich(T.SENTENCE.post)}</div></div>
	<p class="dim">המחברת שלכם: כותרת, ועשרה סעיפים לפי הסדר. הראו אותה למורה.</p>
	<div class="row"><button class="b" id="v">לראות שוב את הסרטון</button></div>`);
	$('#v').onclick = async () => { St.card(null); await playVideo(T.VIDEO); finish(); };
}
if (FAST && q.has('auto')) $('#go').click();
