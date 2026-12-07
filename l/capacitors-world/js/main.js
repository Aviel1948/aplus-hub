// The capacitors world lesson: plays the content (content.js) in the hangar (stage.js) with the
// lesson rules (logic.js). Every beat can be rewound; key beats cannot be skipped; a tap
// anywhere moves on; every written thing opens big in the reader.
// Test flags: ?s=entry|e1..e6|dict|mission|bonus|end  ?fast (short timings, no think wait)
import * as THREE from 'three';
import {createStage, nextState, blendState, capOf} from './stage.js?v=0712-2305';
import {Label} from './actors.js?v=0712-2305';
import {sfx} from './audio.js?v=0712-2305';
import * as C from './content.js?v=0712-2305';
import * as L from './logic.js?v=0712-2305';
import {RARITY, plusonSvg} from './plusons.js?v=0712-2305';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const FAST = params.has('fast');
const START = params.get('s');
const BOT = params.get('bot');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const wait = (s) => new Promise((r) => setTimeout(r, (FAST ? Math.min(s, 0.05) : s) * 1000));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
// [[math]] → an LTR island; plain Latin/number runs in options are isolated too.
const rich = (s) => esc(s).replace(/\[\[(.+?)\]\]/g, '<span class="m">$1</span>');
const HEB = /[֐-׿]/;
const autoMath = (s) => HEB.test(s) ? esc(s).replace(/([A-Za-z0-9εᵣ₀₁₂μ±−+·⁻¹²³⁴⁶⁸⁹/=.,\s'Δ()²]*[A-Za-z0-9][A-Za-z0-9εᵣ₀₁₂μ±−+·⁻¹²³⁴⁶⁸⁹/=.,'Δ()²]*)/g, (m) => m.trim() ? m.replace(/^(\s*)(.*?)([.,]*\s*)$/, '$1<span class="m">$2</span>$3') : m) : `<span class="m">${esc(s)}</span>`;
const words = (s) => s.split(/\s+/).length;

// ---- Quality, stage ----------------------------------------------------------------------------
const mobile = matchMedia('(pointer:coarse)').matches || /Mobi|Android|iPhone|iPad/.test(navigator.userAgent);
const Q = mobile ? {dpr: Math.min(devicePixelRatio, 1.5), dprMax: Math.min(devicePixelRatio, 2), shadowSize: 1024, motes: 120} : {dpr: Math.min(devicePixelRatio, 2), dprMax: Math.min(devicePixelRatio, 2), shadowSize: 2048, motes: 260};
let S;
try { S = createStage($('#stage'), Q); } catch (e) {
	document.body.insertAdjacentHTML('beforeend', '<div id="nogl">הדפדפן הזה לא מצליח להציג תלת-ממד. נסו בכרום או בספארי מעודכנים.</div>');
	throw e;
}
const {renderer, scene, camera, cap, twin, keyObj, city, mia, kids, SHOTS} = S;
S.fills.init();
const st = L.makeState(C.LESSON.id);
L.FEED.lesson = C.LESSON.id;

// ---- Camera driver: shots, a hand-held drift, and drag to look around ------------------------
const cam = {pos: SHOTS.gate[0].clone(), look: SHOTS.gate[1].clone(), drive: null, yaw: 0, pitch: 0, yawT: 0, pitchT: 0, shot: 'gate'};
function flyTo(name, dur = 2.2) {
	const s = SHOTS[name]; if (!s) return;
	cam.shot = name;
	const p0 = cam.pos.clone(), l0 = cam.look.clone(), far = p0.distanceTo(s[0]) > 400;
	let t = 0;
	if (FAST) dur = 0.01;
	cam.drive = (dt) => {
		t += dt / (far ? Math.max(dur, 3.2) : dur);
		const k = ease(clamp(t));
		cam.pos.lerpVectors(p0, s[0], far ? k * k * (3 - 2 * k) : k);
		cam.look.lerpVectors(l0, s[1], k);
		if (t >= 1) cam.drive = null;
	};
}
const view = {sx: 0, sy: 0, tx: 0, ty: 0};
const landscape = () => innerWidth > innerHeight && innerWidth >= 700;
function panelShift() {
	const p = $('#panel');
	// the instruction pop stays centred on the part of the screen the panel leaves free
	$('#pop').style.left = '';
	if (!p.classList.contains('on')) { view.tx = 0; view.ty = 0; return; }
	if (landscape()) { view.tx = p.offsetWidth; view.ty = 0; $('#pop').style.left = `${(innerWidth - p.offsetWidth) / 2}px`; } else { view.tx = 0; view.ty = Math.min(p.offsetHeight, innerHeight * 0.62); }
}
function applyView() {
	const w = innerWidth, h = innerHeight;
	renderer.setSize(w, h, false);
	const fw = w + view.sx, fh = h + view.sy;
	camera.aspect = fw / fh;
	const base = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(w < h ? 74 : 66) / 2) / Math.min(1.6, w / h) * (w < h ? 1 : 1.25)));
	const f = clamp(base, 46, 82);
	camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f) / 2) * fh / h));
	if (view.sx || view.sy) camera.setViewOffset(fw, fh, view.sx, view.sy, w, h); else camera.clearViewOffset();
	camera.updateProjectionMatrix();
}
addEventListener('resize', () => { panelShift(); applyView(); });
let drag = null;
$('#stage').addEventListener('pointerdown', (e) => { drag = {x: e.clientX, y: e.clientY, yaw: cam.yawT, pitch: cam.pitchT}; });
addEventListener('pointermove', (e) => {
	if (!drag) return;
	const k = 2.2 / Math.max(innerWidth, 500);
	cam.yawT = clamp(drag.yaw + (e.clientX - drag.x) * k, -0.7, 0.7);
	cam.pitchT = clamp(drag.pitch + (e.clientY - drag.y) * k, -0.35, 0.35);
});
addEventListener('pointerup', () => { drag = null; });

// ---- Tap anywhere (a short tap, not a drag, not on a button or a panel) -----------------------
let tapWaiter = null, downAt = null;
addEventListener('pointerdown', (e) => { downAt = {x: e.clientX, y: e.clientY, t: performance.now(), el: e.target}; }, true);
addEventListener('pointerup', (e) => {
	if (!downAt) return;
	const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y), dt = performance.now() - downAt.t;
	const onUi = downAt.el.closest('button, input, #panel, #card, #reader, .cardpick, #holo, #ctrl, #top, #intro');
	downAt = null;
	if (moved < 14 && dt < 450 && !onUi && tapWaiter) { const w = tapWaiter; tapWaiter = null; w('tap'); }
}, true);

// ---- Labels in the world: meters, battery, names -----------------------------------------------
const layer = $('#labels');
const meterA = new Label(layer, '', 'meter'), meterB = new Label(layer, '', 'meter'), batLbl = new Label(layer, '', 'meter');
const nameLbls = kids.map(() => new Label(layer, '', 'name'));
const allLabels = [meterA, meterB, batLbl, ...nameLbls];
function setNames(i) { nameLbls.forEach((l, k) => l.html(C.NAMES[(i * 3 + k) % C.NAMES.length]).show(true)); }
const fV = (v) => (Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(v % 1000 ? 1 : 0)} kV` : `${v.toFixed(v < 10 ? 2 : 0)} V`);
const fQ = (q) => `${(q * 1e6).toFixed(2)} μC`;
const fC = (c) => `${Math.round(c * 1e12)} pF`;

// ---- The scene state: a transition from state a to state b ------------------------------------
const BASE = {V: 3000, connected: false, d: 1.77, A: 20, er: 1, q: 0, glasses: false, flow: false, glass: 0, twin: 0, city: 0};
const scn = {a: {...BASE}, b: {...BASE}, k: 1, dur: 1, s: blendState(BASE, BASE, 1), prevQ: 0, done: null};
function sceneTo(target, dur = 1.5) {
	scn.a = {...scn.s, connected: scn.b.connected, V: scn.b.V};
	scn.a.q = scn.s.q;
	scn.b = target; scn.k = 0; scn.dur = FAST ? 0.01 : dur;
	return new Promise((r) => { scn.done = r; });
}
function sceneSet(target) { scn.a = target; scn.b = target; scn.k = 1; scn.s = blendState(target, target, 1); scn.done?.(); scn.done = null; }

// ---- UI pieces ---------------------------------------------------------------------------------
function pop(text) {
	const p = $('#pop');
	if (!text) { p.classList.remove('on'); return; }
	p.querySelector('.tx').textContent = text;
	p.classList.remove('on'); void p.offsetWidth; p.classList.add('on');
}
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600); }
function setPlus(gain = 0) {
	$('#plus').textContent = `★ ${st.plus}`;
	if (gain) { toast(`+${gain} פלוסים`); sfx.good(); }
}
const TRACKS = {1: 'צעד אחר צעד', 2: 'רגיל', 3: 'מתקדם'};
function setTrack() { $('#track').textContent = `מסלול: ${TRACKS[Math.min(3, st.level)]}`; }
const CHAPTERS = ['כניסה', ...C.ENCOUNTERS.map((e) => e.id), 'הכתבה', 'משימה', 'סיום'];
function dots(i) {
	const d = $('#dots');
	if (!d.children.length) CHAPTERS.forEach(() => d.append(document.createElement('i')));
	[...d.children].forEach((el, j) => { el.className = j < i ? 'done' : j === i ? 'now' : ''; });
}
async function chapter(k, t, p = '') {
	const c = $('#chapter');
	c.querySelector('.k').textContent = k; c.querySelector('.t').textContent = t; c.querySelector('.p').textContent = p;
	c.classList.add('on'); sfx.reveal();
	await wait(2.3);
	c.classList.remove('on');
	await wait(0.5);
}
// Reader: big and clear, for every written thing.
function reader(html) {
	const r = $('#reader');
	r.querySelector('.body').innerHTML = html;
	r.classList.add('on');
}
$('#reader .x').addEventListener('click', () => $('#reader').classList.remove('on'));
const eqHtml = (lines) => lines.map((l) => HEB.test(l) ? `<p>${autoMath(l)}</p>` : `<div class="eq">${esc(l)}</div>`).join('');

// Holo board.
let board = [];
function boardClear() { board = []; drawBoard(); }
function boardAdd(lines) { for (const l of lines) board.push({t: l, hl: false}); board.forEach((b, i) => { b.hl = i >= board.length - lines.length; }); if (board.length > 8) board = board.slice(-8); drawBoard(true); }
function boardMark(i) { board.forEach((b, j) => { b.hl = j === i; }); drawBoard(); }
function drawBoard() {
	const h = $('#holo');
	h.querySelector('.lines').innerHTML = board.map((b) => `<div class="ln${HEB.test(b.t) ? ' he' : ''}${b.hl ? ' hl' : ''}">${HEB.test(b.t) ? autoMath(b.t) : esc(b.t)}</div>`).join('');
	h.classList.toggle('on', board.length > 0);
}
$('#holoRd').addEventListener('click', () => reader(`<h3>לוח הפתרון</h3>${eqHtml(board.map((b) => b.t))}`));

// Captions: words light up with the narration.
let capText = '';
function capShow(html, plain) {
	capText = html;
	const tx = $('#cap .tx');
	// words appear one by one; punctuation right after a formula stays glued to it (no ' .')
	const toks = html.split(/(<span class="m">.*?<\/span>|\s+)/).filter((x) => x && x.trim());
	const words = [];
	for (const w of toks) { if (words.length && /^[.,:;!?)]+$/.test(w)) words[words.length - 1] += w; else words.push(w); }
	tx.innerHTML = words.map((w) => `<span class="w">${w}</span> `).join('');
	$('#cap').classList.add('on');
	return [...tx.querySelectorAll('.w')];
}
function capHide() { $('#cap').classList.remove('on'); }
$('#capRd').addEventListener('click', () => reader(`<p>${capText}</p>${board.length ? `<h3>על הלוח</h3>${eqHtml(board.map((b) => b.t))}` : ''}`));
$('#cap').style.bottom = '';

// ---- Narration: the recorded voice if it exists, otherwise timed text --------------------------
// The site build stamps every lesson file with ?v=<build> (scripts/build-site.mjs), so a phone never
// keeps last week's copy; the voice files take the same stamp, and the intro shows it.
const VER = new URL(import.meta.url).searchParams.get('v') || '';
const VQ = VER ? `?v=${VER}` : '';
let VOICE = {};
fetch(`voice/index.json${VQ}`).then((r) => (r.ok ? r.json() : {})).then((v) => { VOICE = v; }).catch(() => {});
export const hashText = (s) => { let h = 5381; for (const ch of s) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0; return h.toString(16); };
// One audio element for the whole lesson, unlocked by the start tap: phones (iOS Safari above all)
// refuse to play an element that no tap ever started, so a new Audio() per line would stay silent.
const VOICE_EL = new Audio();
VOICE_EL.preload = 'auto';
let audioEl = null;
function unlockVoice() {
	VOICE_EL.src = `voice/_unlock.m4a${VQ}`; // a real (silent) clip: iPhones do not unlock on an empty one
	VOICE_EL.play().then(() => { if (VOICE_EL.src.includes('_unlock')) VOICE_EL.pause(); }).catch(() => {});
}
function stopVoice() { if (audioEl) { audioEl.onended = audioEl.onloadedmetadata = null; audioEl.pause(); audioEl = null; } sfx.duck(false); }

// ---- The beat player ----------------------------------------------------------------------------
const ctl = {cmd: null, wake: null};
function command(c) { ctl.cmd = c; const w = ctl.wake; ctl.wake = null; w?.(c); if (tapWaiter) { const t = tapWaiter; tapWaiter = null; t(c); } }
$('#cBack').addEventListener('click', () => command('back'));
$('#cAgain').addEventListener('click', () => command('again'));
$('#cSkip').addEventListener('click', () => command('skip'));
function setCtrl(on, must = true) {
	$('#ctrl').classList.toggle('on', on);
	$('#cSkip').hidden = must; $('#cLock').hidden = !must;
}
function speak(b) {
	const html = rich(b.c ?? b.s);
	const ws = capShow(html);
	const file = VOICE[hashText(b.s)];
	return new Promise((resolve) => {
		let done = false, t0 = performance.now(), dur = FAST ? 0.15 : Math.max(2.2, words(b.s) * 0.42 + 0.6);
		const end = (r) => { if (done) return; done = true; clearInterval(tick); stopVoice(); ws.forEach((w) => w.classList.add('s')); resolve(r); };
		ctl.wake = (c) => end(c);
		if (file && !FAST) {
			audioEl = VOICE_EL; sfx.duck(true);
			audioEl.onloadedmetadata = () => { dur = audioEl.duration || dur; };
			audioEl.onended = () => end('done');
			audioEl.src = `voice/${file}${VQ}`;
			audioEl.play().catch(() => {});
		}
		const tick = setInterval(() => {
			const k = (performance.now() - t0) / 1000 / dur;
			const n = Math.ceil(k * ws.length * 1.05);
			ws.forEach((w, i) => w.classList.toggle('s', i < n));
			if (k >= 1 && !(audioEl && !audioEl.ended && !audioEl.paused)) end('done');
		}, 60);
	});
}
function waitTap(text = 'לחצו בכל מקום להמשך', act = false) {
	const tp = $('#tap');
	tp.textContent = text; tp.classList.toggle('act', act); tp.classList.add('on');
	return new Promise((resolve) => {
		tapWaiter = (r) => { tp.classList.remove('on'); resolve(r === 'tap' ? 'done' : r); };
		if (FAST) setTimeout(() => { if (tapWaiter) { const w = tapWaiter; tapWaiter = null; w('tap'); } }, 20);
	});
}
async function runBeat(b, s0) {
	ctl.cmd = null;
	const must = b.must !== false && !b.skippable;
	setCtrl(true, must);
	if (b.instr) pop(b.instr);
	if (b.shot) flyTo(b.shot);
	if (b.board) boardAdd(b.board);
	if (b.mark != null) boardMark(b.mark);
	const target = b.set ? nextState(s0, b.set) : null;
	if (b.act) {
		let r = await speak(b);
		if (r !== 'done' && r !== 'skip') return r;
		r = await waitTap(b.prompt ?? 'לחצו בכל מקום', true);
		if (r !== 'done') return r;
		sfx.whoosh(1, true);
		pop('');
		if (target) await sceneTo(target, b.tr ?? 1.8);
		return 'done';
	}
	const anim = target ? sceneTo(target, b.tr ?? 1.5) : null;
	const r = await speak(b);
	if (r === 'skip') { if (target) sceneSet(target); return 'done'; }
	if (r !== 'done') return r;
	if (anim) await anim;
	return waitTap();
}
// Plays a list of beats from a scene state; returns the scene state at the end.
async function playSeq(beats, s0 = scn.b, {clear = true} = {}) {
	if (clear) boardClear();
	const before = [];
	let s = s0, i = 0;
	while (i < beats.length) {
		before[i] = s;
		const r = await runBeat(beats[i], s);
		if (r === 'back' || r === 'again') {
			if (r === 'back') i = Math.max(0, i - 1);
			s = before[i];
			sceneSet(s);
			boardClear(); for (let j = 0; j < i; j++) { if (beats[j].board) boardAdd(beats[j].board); if (beats[j].mark != null) boardMark(beats[j].mark); }
			if (beats[i].shot) flyTo(beats[i].shot, 0.6); else { for (let j = i; j >= 0; j--) if (beats[j].shot) { flyTo(beats[j].shot, 0.6); break; } }
			continue;
		}
		s = beats[i].set ? nextState(s, beats[i].set) : s;
		i++;
	}
	setCtrl(false); capHide(); pop('');
	return s;
}

// ---- Questions ---------------------------------------------------------------------------------
let qCount = 0;
function arrange(options) {
	// Shuffle the wrong options; put the right one at a place that rotates evenly (≤60% anywhere).
	const right = options.find((o) => o.ok), wrong = options.filter((o) => !o.ok).sort(() => Math.random() - 0.5);
	const at = (qCount++ * 3 + 1) % options.length;
	wrong.splice(at, 0, right);
	return wrong;
}
function openPanel(html) { const p = $('#panel'); p.innerHTML = html; p.classList.add('on'); p.scrollTop = 0; setTimeout(() => { panelShift(); }, 30); }
function closePanel() { $('#panel').classList.remove('on'); panelShift(); }
function choose(q, opts, {second = false, out = -1, note = ''} = {}) {
	return new Promise((resolve) => {
		const short = opts.every((o) => o.t.length <= 16);
		const full = FAST ? 0 : second ? Math.min(10, C.LESSON.answerWait) : C.LESSON.answerWait;
		openPanel(`<div class="qcard"><button class="rd" aria-label="לקרוא בגדול">📖</button>${q.data ? `<div class="dt"><b>הנתונים:</b> ${autoMath(q.data)}</div>` : ''}${q.find ? `<div class="dt"><b>מה צריך למצוא:</b> ${autoMath(q.find)}</div>` : ''}<div class="q">${autoMath(q.q)}</div></div>
			${full ? `<div class="think"><span class="tl"></span><div class="tr"><i></i></div></div>` : ''}
			<div class="opts${short ? ' two' : ''}${full ? ' wait' : ''}">${opts.map((o, i) => `<button class="opt" data-i="${i}" ${i === out ? 'disabled' : ''}><span class="k">${'אבגד'[i]}</span><span>${autoMath(o.t)}</span></button>`).join('')}</div>
			${note ? `<div class="prev">💡 ${autoMath(note)}</div>` : ''}<button class="idk">אני לא יודע/ת — תזכורת קצרה</button><div class="fb"></div>`);
		const p = $('#panel');
		pop(second ? 'עכשיו נסו שוב: בחרו תשובה אחרת' : 'עכשיו קראו את השאלה ובחרו תשובה');
		if (out >= 0) p.querySelector(`[data-i="${out}"]`).classList.add('wrong');
		p.querySelector('.rd').addEventListener('click', () => reader(`${q.data ? `<h3>הנתונים</h3><p>${autoMath(q.data)}</p>` : ''}${q.find ? `<h3>מה צריך למצוא</h3><p>${autoMath(q.find)}</p>` : ''}<h3>השאלה</h3><p>${autoMath(q.q)}</p><h3>התשובות</h3>${opts.map((o, i) => `<p>${'אבגד'[i]}. ${autoMath(o.t)}</p>`).join('')}`));
		let left = full;
		const list = p.querySelector('.opts');
		if (full) {
			const tl = p.querySelector('.tl'), bar = p.querySelector('.tr i');
			const show = () => { tl.textContent = left > 0 ? `⏳ קוראים וחושבים. אפשר לענות בעוד ${left} שניות` : '✓ אפשר לענות'; bar.style.width = `${Math.round(100 * (1 - left / full))}%`; };
			show();
			const timer = setInterval(() => { left--; show(); if (left <= 0) { clearInterval(timer); list.classList.remove('wait'); } }, 1000);
		}
		const openAt = Date.now() + full * 1000;
		p.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => {
			if (list.classList.contains('wait')) return;
			const o = opts[+b.dataset.i];
			p.querySelectorAll('.opt').forEach((x) => { x.disabled = true; });
			p.querySelector('.idk').hidden = true;
			resolve({ok: !!o.ok, o, i: +b.dataset.i, fast: !o.ok && Date.now() - openAt < 1500});
		}));
		p.querySelector('.idk').addEventListener('click', () => resolve({idk: true}));
		// Test bot (?bot=right|mixed|idk): answers by itself, for scripted runs.
		if (BOT) setTimeout(() => {
			list.classList.remove('wait');
			const ri = opts.findIndex((o) => o.ok);
			const miss = BOT === 'mixed' && !second && (qCount % 3 === 1);
			if (BOT === 'idk' && !second) return p.querySelector('.idk').click();
			p.querySelector(`[data-i="${miss ? opts.findIndex((o, i) => !o.ok && i !== out) : ri}"]`).click();
		}, 60);
	});
}
function feedback(ok, text, gain) {
	const fb = $('#panel .fb');
	fb.className = `fb on ${ok ? 'ok' : 'no'}`;
	fb.innerHTML = ok ? `✓ נכון!${gain ? ` +${gain}` : ''}` : `כמעט! ${autoMath(text ?? '')}`;
	ok ? sfx.good() : sfx.soft();
}
function goButton(label = 'ממשיכים ←') {
	return new Promise((r) => {
		const b = document.createElement('button'); b.className = 'go'; b.textContent = label;
		$('#panel').append(b); b.scrollIntoView({block: 'nearest', behavior: 'smooth'}); b.addEventListener('click', () => r());
		if (FAST || BOT) setTimeout(() => b.click(), FAST ? 10 : 1200);
	});
}
// Ask a question with the lesson rules: think time, a second try, "I don't know" brings a hint.
// Returns {ok, first, idk}. The right answer is revealed only after the second try.
async function ask(q, {skill, hint, quiet = false} = {}) {
	const opts = arrange(q.options);
	let r = await choose(q, opts);
	const first = r.ok;
	let helped = false;
	if (r.idk) {
		helped = true;
		closePanel();
		pop('עכשיו צפו בתזכורת, ואז נסו שוב');
		await playSeq(hint ?? C.SKILLS[skill]?.hint ?? []);
		r = await choose(q, opts, {second: true});
	} else if (!r.ok) {
		if (r.fast) { toast('קוראים את השאלה עד הסוף'); await wait(4); }
		feedback(false, r.o.fb);
		pop('עכשיו קראו את ההסבר, ואז נסו שוב');
		await goButton('הבנתי, לנסות שוב ←');
		r = await choose(q, opts, {second: true, out: r.i, note: r.o.fb});
		feedback(r.ok, r.ok ? '' : r.o?.fb, 0);
	}
	const second = !first;
	L.learn(st, skill, first, opts.length);
	const gain = r.ok ? L.scoreAnswer(st, {ok: true, second, mis: r.o?.mis}) : (L.scoreAnswer(st, {ok: false}), 0);
	if (r.ok) feedback(true, '', gain); else {
		const ri = opts.findIndex((o) => o.ok);
		$(`#panel [data-i="${ri}"]`)?.classList.add('right');
		$('#panel .fb').innerHTML += `<br>התשובה הנכונה: ${autoMath(opts[ri].t)}`;
	}
	setPlus(gain && !quiet ? 0 : 0);
	$('#plus').textContent = `★ ${st.plus}`;
	await goButton(r.ok ? 'ממשיכים ←' : 'לראות את ההסבר ←');
	closePanel();
	return {ok: !!r.ok, first, helped};
}

// ---- Big cards -----------------------------------------------------------------------------------
function card(html, buttons = [{label: 'ממשיכים ←', v: 1}], {onOpen} = {}) {
	const c = $('#card'), box = c.querySelector('.box');
	box.innerHTML = html + `<div class="row">${buttons.map((b, i) => `<button class="go${b.alt ? ' alt' : ''}" data-i="${i}" ${b.disabled ? 'disabled' : ''}>${b.label}</button>`).join('')}</div>`;
	c.classList.add('on'); box.scrollTop = 0;
	onOpen?.(box);
	return new Promise((resolve) => {
		box.querySelectorAll('.row .go').forEach((b) => b.addEventListener('click', () => { if (b.disabled) return; const v = buttons[+b.dataset.i].v; if (v === 'stay') return; c.classList.remove('on'); resolve(v); }));
		if (FAST) setTimeout(() => box.querySelector('.row .go:not([disabled])')?.click(), 20);
	});
}
const readBtn = (id) => `<button class="rd" id="${id}" aria-label="לקרוא בגדול">📖</button>`;

// Card pick (the mission's chest): three cards face down, choose one.
function cardPick(title, boost = 0) {
	const deal = [L.dealCard(boost), L.dealCard(boost), L.dealCard(boost)];
	return new Promise((resolve) => {
		const wrap = document.createElement('div'); wrap.className = 'cardpick';
		wrap.innerHTML = `<h2>${esc(title)}</h2><p>${boost ? '✨ עניתם נכון בפעם הראשונה: הסיכוי לקלף נדיר גדל!' : 'בחרו קלף אחד מתוך שלושה'}</p><div class="cp-row">${deal.map((c, i) => `<button class="pcard" style="--i:${i}"><div class="pc-inner"><div class="pc-back">+</div><div class="pc-face ${RARITY[c.p.r].cls}"><div class="pc-art">${plusonSvg(c.p)}</div><b class="pc-name">${esc(c.p.name)}</b><span class="pc-rar">${RARITY[c.p.r].name}</span><span class="pc-bonus">${esc(c.b.t)}</span></div></div></button>`).join('')}</div><button class="go" hidden>אוספים וממשיכים ←</button>`;
		document.body.append(wrap);
		const btns = [...wrap.querySelectorAll('.pcard')], done = wrap.querySelector('.go');
		let chosen = -1;
		btns.forEach((b, i) => b.addEventListener('click', () => {
			if (chosen >= 0) return; chosen = i;
			b.classList.add('flip'); deal[i].p.r >= 2 ? sfx.fanfare() : sfx.good();
			setTimeout(() => btns.forEach((o) => { if (o !== b) o.classList.add('flip', 'missed'); }), 900);
			setTimeout(() => { done.hidden = false; }, 1300);
			const isNew = L.applyCard(st, deal[i]);
			setPlus();
			toast(`${isNew ? '🆕 חדש באוסף: ' : ''}${deal[i].p.name} (${RARITY[deal[i].p.r].name}) · ${deal[i].b.t}`);
			L.FEED.emit('card', {pluson: deal[i].p.id, rarity: deal[i].p.r, bonus: deal[i].b.k});
		}));
		done.addEventListener('click', () => { wrap.remove(); resolve(); });
		if (FAST) setTimeout(() => { btns[0].click(); setTimeout(() => done.click(), 10); }, 10);
	});
}

// ---- Timing (the lesson clock) ------------------------------------------------------------------
const minutes = () => (Date.now() - st.started) / 60000;
const late = () => !FAST && minutes() > C.LESSON.maxMinutes;

// ---- The parts of the lesson ------------------------------------------------------------------
// Teach first: the opening explanation, then the three entry questions on what it refreshed.
async function partOpening() {
	dots(0);
	await chapter('פתיחה', C.OPENING.title, 'הסבר קצר לפני שמתחילים');
	scn.b = await playSeq(C.OPENING.beats, scn.b);
}
async function partEntry() {
	dots(0);
	flyTo('lobby');
	await chapter('שלוש שאלות קצרות', 'על מה שרעננו', 'לא מבחן: זה עוזר לבחור את הקצב שלכם');
	pop('עכשיו קראו כל שאלה וענו');
	let score = 0;
	for (const q of C.ENTRY) { const r = await ask(q, {skill: q.skill}); if (r.first) score++; }
	st.level = score === C.ENTRY.length ? 2 : 1;
	setTrack();
	L.FEED.emit('entry', {score, level: st.level});
	toast(st.level === 2 ? 'מתחילים במסלול הרגיל' : 'מתחילים במסלול צעד אחר צעד');
}
const ENC_SKILL = {e1: 'qcv', e2: 'qcv', e3: 'plate', e4: 'units', e5: 'diel', e6: 'link'};
async function partEncounter(e, i) {
	dots(1 + i); setNames(i);
	await chapter(`מפגש ${i + 1} · ${e.place}`, e.title);
	const end = await playSeq(e.beats, scn.b);
	scn.b = end;
	const r = await ask(e.check, {skill: ENC_SKILL[e.id]});
	pop('עכשיו צפו בהסבר');
	await playSeq(e.check.explain, scn.b);
	L.FEED.emit('encounter', {id: e.id, first: r.first});
}
async function partDictation() {
	dots(1 + C.ENCOUNTERS.length);
	sceneSet({...scn.b, twin: 0, glasses: false});
	flyTo('wall');
	await chapter('קיר הכללים', 'הכתבה', 'כל שורה מרוססת על הקיר, ואתם מעתיקים');
	const D = C.DICTATION;
	S.rulesWall.set(D.title, D.lines.map((l) => l.t));
	pop('עכשיו פתחו את המחברת');
	await playSeq([{...D.intro, shot: 'wall'}], scn.b);
	for (const [i, line] of D.lines.entries()) {
		pop('עכשיו העתיקו את השורה למחברת');
		let k = 0;
		const sprayAnim = setInterval(() => { k = Math.min(1, k + 0.03); S.rulesWall.show(i, k); if (k >= 1) clearInterval(sprayAnim); }, 40);
		sfx.whoosh(1.4, false);
		capShow(rich(line.s));
		await speak({s: line.s, c: line.s});
		S.rulesWall.show(i, 1); clearInterval(sprayAnim);
		await card(`<div class="kick">שורה ${i + 1} מתוך ${D.lines.length}</div>${readBtn('dRd')}<p style="font-size:clamp(19px,5vw,24px);font-weight:700">${autoMath(line.t)}</p><p style="color:#9fb3d6;font-size:15px">העתיקו למחברת, ואז לחצו "כתבתי".</p>`, [{label: 'כתבתי ✓', v: 1}], {onOpen: (box) => box.querySelector('#dRd').addEventListener('click', () => reader(`<p>${autoMath(line.t)}</p>`))});
		capHide();
	}
	st.plus += 20; setPlus(20);
	await playSeq([{...D.outro, shot: 'wall'}], scn.b);
	L.FEED.emit('dictation', {});
}
const MIN_WRITE = {1: 40, 2: 45, 3: 55};
async function writeCard(sec) {
	const lv = Math.min(3, st.level);
	let helped = false, left = FAST ? 0 : MIN_WRITE[lv];
	pop('עכשיו כתבו את הסעיף בדף');
	const html = () => `<div class="kick">סעיף ${sec.letter} · ${esc(sec.title)}</div>${readBtn('wRd')}<h2>כתבו בדף</h2><div class="write">${autoMath(sec.write[lv])}</div>${helped ? `<p style="font-size:15px;color:#ffe28a">עזרה בניסוח: ${autoMath(sec.write[1])}</p>` : ''}<p class="wleft" style="font-size:14px;color:#9fb3d6"></p>`;
	return new Promise((resolve) => {
		const go = async () => {
			const v = await card(html(), [{label: 'כתבתי ✓', v: 'done', disabled: left > 0}, ...(lv > 1 && !helped ? [{label: 'עזרה בניסוח', v: 'help', alt: true}] : [])], {onOpen: (box) => {
				box.querySelector('#wRd').addEventListener('click', () => reader(`<h3>סעיף ${sec.letter}</h3><p>${autoMath(sec.write[lv])}</p>`));
				const wl = box.querySelector('.wleft'), btn = box.querySelector('.row .go');
				const show = () => { wl.textContent = left > 0 ? `אפשר ללחוץ "כתבתי" בעוד ${left} שניות` : ''; btn.disabled = left > 0; };
				show();
				const t = setInterval(() => { left = Math.max(0, left - 1); show(); if (!left || !$('#card').classList.contains('on')) clearInterval(t); }, 1000);
			}});
			if (v === 'help') { helped = true; st.helped++; go(); } else resolve(helped);
		};
		go();
	});
}
async function partMission() {
	dots(2 + C.ENCOUNTERS.length);
	const M = C.MISSION;
	sceneSet({...scn.b, twin: 0, glasses: false, glass: 0, er: 1, d: 1.77, A: 20, connected: true, V: 6000});
	await chapter('המשימה של היום', 'המקש של המקלדת', 'כותבים על דף, סעיף אחרי סעיף');
	await playSeq(M.intro, scn.b);
	await card(`<div class="kick">המשימה</div>${readBtn('mRd')}<h2>${esc(M.title)}</h2><p>${autoMath(M.statement)}</p><div class="data">${M.data.map((d) => `<span>${esc(d)}</span>`).join('')}</div><p style="font-size:15px;color:#ffe28a">✎ ${esc(M.sheet)}</p>`, [{label: 'כתבתי את הכותרת, מתחילים', v: 1}], {onOpen: (box) => box.querySelector('#mRd').addEventListener('click', () => reader(`<h3>${esc(M.title)}</h3><p>${autoMath(M.statement)}</p><h3>הנתונים</h3>${eqHtml(M.data)}`))});
	L.FEED.emit('start', {});
	for (const sec of M.sections) {
		if (late()) break;
		await chapter(`סעיף ${sec.letter}`, sec.title);
		// 1. the skill reminders (a strong student may skip them)
		const strong = st.level >= 3 && sec.skills.every((k) => L.know(st, k) >= 0.8);
		if (!strong || FAST) for (const k of sec.skills) await playSeq(C.SKILLS[k].hint.map((b) => ({...b, skippable: true})), scn.b);
		// 2. Mia's worked example on a parallel case
		pop('עכשיו צפו בדוגמה של מיה');
		await playSeq(sec.example.map((b) => ({...b})), scn.b);
		// 3. write at the student's level
		const helped = await writeCard(sec);
		// 4. check
		const r = await ask({q: sec.check.q, options: sec.check.options, data: M.data.join(' · ')}, {skill: sec.skills[0]});
		let failed = !r.ok;
		if (failed) {
			pop('עכשיו שאלה קלה, כדי לבדוק את הבסיס');
			const cut = C.CUTS[sec.skills[0]];
			const r2 = await ask(cut, {skill: sec.skills[0]});
			failed = !r2.ok;
		}
		await card(`<div class="kick">סעיף ${sec.letter} · בדקו את הדף</div><h2>כך נראה פתרון מלא</h2><div class="ans">${autoMath(sec.answer)}</div><p style="font-size:15px;color:#9fb3d6">השוו לדף שלכם ותקנו אם צריך.</p>`, [{label: 'בדקתי ✓', v: 1}]);
		const move = L.moveTrack(st, {clean: r.first && !helped, failed, helpedThenWrong: helped && !r.first});
		setTrack();
		if (move > 0) { await chapter('עולים מסלול!', TRACKS[st.level]); }
		if (move < 0) toast(`ממשיכים במסלול ${TRACKS[st.level]}`);
		const gain = st.double ? 60 : 30; st.double = false; st.plus += gain; setPlus(gain);
		st.sections++;
		L.FEED.emit('section', {section: sec.id, first: r.first, level: st.level});
		await cardPick(r.first ? `סעיף ${sec.letter} נפתר! קלף` : `סעיף ${sec.letter} הושלם! קלף`, r.first ? 1 : 0);
	}
	// Bonus challenge for the advanced track, when there is time.
	if (st.level >= 3 && (minutes() < 22 || FAST)) await partBonus();
	// Submit the page.
	await playSeq([{...M.submit, shot: 'key'}], scn.b);
	await card(`<div class="kick">הגשה</div><h2>צלמו את הדף</h2><p>צלמו את כל הסעיפים בתמונה ברורה, והגישו.</p><input type="file" accept="image/*" capture="environment" multiple id="ph" style="font-size:16px;margin:8px 0">`, [{label: 'הגשתי ✓', v: 1}, {label: 'אגיש אחר כך', v: 0, alt: true}], {onOpen: (box) => box.querySelector('#ph').addEventListener('change', async (e) => {
		const files = [...e.target.files];
		st.photos = files.length;
		if (files.length && navigator.canShare?.({files})) { try { await navigator.share({files, title: C.MISSION.title}); } catch {} }
	})}).then((v) => { if (v && st.photos) { st.plus += 50; setPlus(50); L.FEED.emit('submit', {photos: st.photos}); } });
}
async function partBonus() {
	const X = C.CHALLENGE;
	await chapter('סבב בונוס!', 'שלב האתגר', 'הגעתם למסלול המתקדם');
	await card(`<div class="kick">אתגר</div>${readBtn('xRd')}<h2>${esc(X.title)}</h2><p>${autoMath(X.statement)}</p><div class="data">${X.data.map((d) => `<span>${esc(d)}</span>`).join('')}</div>`, [{label: 'מתחילים ←', v: 1}], {onOpen: (box) => box.querySelector('#xRd').addEventListener('click', () => reader(`<p>${autoMath(X.statement)}</p>${eqHtml(X.data)}`))});
	let good = 0;
	for (const step of X.steps) {
		const r = await ask({...step, data: X.data.join(' · ')}, {skill: step.skill});
		if (r.first) good++;
		await playSeq(step.explain, scn.b);
	}
	st.bonus = good === X.steps.length;
	if (st.bonus) st.level = 4;
	L.FEED.emit('bonus', {good: st.bonus});
	await cardPick(st.bonus ? 'אתגר נפתר! קלף בונוס' : 'ניסיתם אתגר! קלף בונוס', st.bonus ? 2 : 1);
}
async function partEnd() {
	dots(3 + C.ENCOUNTERS.length);
	flyTo('gate');
	sfx.fanfare();
	st.rank = Math.min(4, st.level);
	const code = L.achievement(st, C.LESSON.num ?? 0);
	L.FEED.emit('achievement', {code, plus: st.plus, rank: st.rank, stars: L.stars(st), sections: st.sections});
	const strong = Object.entries(C.SKILLS).filter(([k]) => L.know(st, k) >= 0.8).map(([, s]) => s.name);
	const weak = Object.entries(C.SKILLS).filter(([k]) => (st.know[k] ?? 1) < 0.5).map(([, s]) => s.name);
	await card(`<div class="kick">סיימתם!</div><h2>${esc(C.MISSION.ranks[st.rank])}</h2><div class="big">${'⭐'.repeat(L.stars(st))}</div>
		<p>עניתם נכון בניסיון הראשון על ${st.firstTry} מתוך ${st.asked} שאלות · ★ ${st.plus} פלוסים · ${st.cards.length} קלפים</p>
		<p style="font-size:14px;color:#9fb3d6;margin-bottom:0">קוד ההישג ללוח הכיתה:</p><div class="code">${code}</div>
		${strong.length ? `<p style="font-size:15px">💪 כבר חזק אצלכם: ${strong.map(esc).join(', ')}</p>` : ''}${weak.length ? `<p style="font-size:15px">🎯 כדאי לחזק: ${weak.map(esc).join(', ')}</p>` : ''}
		<h3 style="margin:10px 0 4px">שלושה דברים לזכור</h3><ul>${C.RECAP.map((r) => `<li>${autoMath(r)}</li>`).join('')}</ul>
		<div class="surv">${C.SURVEY.map((s, i) => `<p style="font-size:15px;margin:10px 0 6px"><b>${esc(s.q)}</b></p><div class="opts" data-s="${i}">${s.options.map((o, j) => `<button class="opt" data-j="${j}">${esc(o)}</button>`).join('')}</div>`).join('')}</div>`,
	[{label: 'לסיום ←', v: 1}], {onOpen: (box) => box.querySelectorAll('.surv .opts').forEach((g) => g.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => {
		g.querySelectorAll('.opt').forEach((x) => x.classList.toggle('right', x === b));
		L.FEED.emit('survey', {q: +g.dataset.s, a: +b.dataset.j});
	})))});
	await playSeq([C.TEASER], scn.b);
	window.__done = {...st, code};
	if (BOT) return;
	await card(`<div class="big">🔋</div><h2>נתראה בשיעור הבא!</h2><p>${esc(C.TEASER.c)}</p>`, [{label: 'מתחילים מחדש ↻', v: 1}]);
	location.reload();
}

// ---- The run -----------------------------------------------------------------------------------
// The scene state at the start of encounter n (all earlier sets applied), for ?s= jumps.
function stateBefore(n) {
	let s = {...BASE};
	for (const e of C.ENCOUNTERS.slice(0, n)) for (const b of e.beats) if (b.set) s = nextState(s, b.set);
	return s;
}
async function run() {
	const order = ['open', 'entry', ...C.ENCOUNTERS.map((e) => e.id), 'dict', 'mission', 'end'];
	const from = Math.max(0, order.indexOf(START ?? 'open'));
	sceneSet(stateBefore(Math.max(0, Math.min(C.ENCOUNTERS.length, from - 2))));
	$('#top').classList.add('on'); setTrack(); setPlus(); dots(Math.max(0, from - 1));
	if (from <= 0) await partOpening();
	if (from <= 1) await partEntry();
	for (const [i, e] of C.ENCOUNTERS.entries()) if (from <= i + 2) await partEncounter(e, i);
	if (from <= 2 + C.ENCOUNTERS.length) await partDictation();
	if (START === 'bonus') { st.level = 3; await partBonus(); }
	if (from <= 3 + C.ENCOUNTERS.length) await partMission();
	await partEnd();
}
// The build stamp, small on the intro: tells at a glance which version a phone is running.
if (VER) { const v = document.createElement('div'); v.className = 'ver'; v.textContent = `גרסה ${VER}`; $('#intro')?.appendChild(v); }
let started = false;
$('#start').addEventListener('click', () => {
	if (started) return; started = true;
	const n = $('#nick').value.trim(); if (n) L.FEED.nick(n);
	sfx.start();
	unlockVoice();
	$('#intro').classList.add('off');
	setTimeout(() => $('#intro')?.remove(), 900);
	run();
});
$('#mute').addEventListener('click', () => { const m = $('#mute').textContent === '🔊'; sfx.mute(m); VOICE_EL.muted = m; $('#mute').textContent = m ? '🔇' : '🔊'; });
if (FAST || params.has('auto')) setTimeout(() => $('#start').click(), 300);

// ---- Labels never sit on each other or on the screen's panels ----------------------------------
// In order of importance, each shown label takes the nearest free spot (up or down, up to 140 px);
// with no free spot it hides for this frame. Panels, the instruction, the board and the caption win.
const BLOCKERS = ['#top', '#pop.on .in', '#holo.on', '#cap.on .in', '#panel.on', '#ctrl.on', '#tap.on'];
let blockT = 0, blocks = [];
function declutter() {
	const now = performance.now();
	if (now - blockT > 200) { // the panels move rarely: measure them five times a second
		blockT = now;
		blocks = BLOCKERS.flatMap((q) => [...document.querySelectorAll(q)]).map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height);
	}
	const taken = [...blocks], pad = 6;
	const hit = (a) => taken.some((b) => a.l < b.right + pad && a.r > b.left - pad && a.t < b.bottom + pad && a.b > b.top - pad);
	for (const l of allLabels) {
		if (!l.shown || !l.vis) continue;
		const wl = l.el.offsetWidth, hl = l.el.offsetHeight;
		const left = l.ax === '0%' ? l.sx : l.ax === '-100%' ? l.sx - wl : l.sx - wl / 2;
		let spot = null;
		for (const dy of [0, -14, 14, -28, 28, -42, 42, -56, 56, -70, 70, -90, 90, -115, 115, -140, 140]) {
			const r = {l: left, r: left + wl, t: l.sy - hl / 2 + dy, b: l.sy + hl / 2 + dy};
			if (r.t < 0 || r.b > innerHeight) continue;
			if (!hit(r)) { spot = {r, dy}; break; }
		}
		if (!spot) { l.el.style.visibility = 'hidden'; continue; }
		if (spot.dy) l.el.style.transform += ` translateY(${spot.dy}px)`;
		taken.push({left: spot.r.l, right: spot.r.r, top: spot.r.t, bottom: spot.r.b});
	}
}

// ---- Frame loop ----------------------------------------------------------------------------------
let last = performance.now(), fpsT = 0, fpsN = 0;
applyView();
function frame(now) {
	requestAnimationFrame(frame);
	const dt = Math.min(0.05, (now - last) / 1000); last = now;
	const t = now / 1000;
	// scene transition
	if (scn.k < 1) { scn.k = Math.min(1, scn.k + dt / scn.dur); if (scn.k >= 1) { const d = scn.done; scn.done = null; d?.(); } }
	const s = blendState(scn.a, scn.b, ease(scn.k));
	s.dq = (s.q - scn.prevQ) / Math.max(dt, 1e-3); scn.prevQ = s.q;
	s.flow = scn.b.flow; s.glasses = scn.b.glasses;
	scn.s = s;
	const tw = clamp(s.twin);
	cap.group.position.x = -5 * tw;
	const sMain = tw > 0.5 ? {...s, connected: true} : s;
	cap.update(sMain, t, dt, s.glasses);
	twin.group.visible = tw > 0.02;
	twin.group.position.x = 5 * tw;
	let sTwin = null;
	if (twin.group.visible) {
		const q0 = capOf({...s, d: 1.77, A: 20, er: 1, glass: 0}) * 6000;
		const Ct = capOf(s);
		sTwin = {...s, connected: false, q: q0, C: Ct, Vcap: q0 / Ct, E: q0 / Ct / s.d, Vbat: 6000, dq: 0, flow: false};
		twin.update(sTwin, t, dt, s.glasses);
	}
	// the city and the fog
	city.group.visible = s.city > 0.01;
	scene.fog.density = 0.012 * (1 - clamp(s.city)) + 0.00002;
	// the key presses itself while it is on screen
	keyObj.press(cam.shot === 'key' ? 0.5 + 0.5 * Math.sin(t * 2.2) : 0);
	// Mia talks with her hands when the camera is on her
	mia.pose?.({reach: cam.shot === 'holo' ? 0.25 + 0.15 * Math.sin(t * 2.6) : 0.05});
	kids.forEach((k, i) => { k.root.rotation.z = Math.sin(t * 1.3 + i) * 0.02; });
	// camera
	cam.drive?.(dt);
	cam.yaw += (cam.yawT - cam.yaw) * Math.min(1, dt * 6); cam.pitch += (cam.pitchT - cam.pitch) * Math.min(1, dt * 6);
	if (!drag) { cam.yawT *= 0.985; cam.pitchT *= 0.985; }
	camera.position.copy(cam.pos);
	// Portrait phones see a narrow slice: wide hangar shots move closer so the capacitor stays big.
	if (innerWidth < innerHeight) {
		const dist = cam.pos.distanceTo(cam.look);
		if (dist > 9 && dist < 60) camera.position.lerpVectors(cam.look, cam.pos, (9 + (dist - 9) * 0.55) / dist);
	}
	camera.position.x += Math.sin(t * 0.37) * 0.04; camera.position.y += Math.sin(t * 0.53) * 0.03;
	camera.lookAt(cam.look);
	camera.rotateY(cam.yaw); camera.rotateX(-cam.pitch);
	// view offset follows the panel
	view.sx += (view.tx - view.sx) * Math.min(1, dt * 7); view.sy += (view.ty - view.sy) * Math.min(1, dt * 7);
	if (Math.abs(view.tx - view.sx) > 0.5 || Math.abs(view.ty - view.sy) > 0.5 || view.sx || view.sy) applyView();
	// labels
	const inHangar = s.city < 0.3 && cam.shot !== 'holo' && cam.shot !== 'wall';
	const showMeters = inHangar && (s.glasses || s.twin > 0.5) && cam.shot !== 'key';
	meterA.show(showMeters).at(cap.world(0, 5.0, 0)).html(`${tw > 0.5 ? '<b>מחובר</b><br>' : ''}V = ${fV(sMain.Vcap ?? s.Vcap)}<br>q = ±${fQ(sMain.q)}<br>C = ${fC(capOf(sMain))}`);
	meterB.show(showMeters && !!sTwin).at(twin.world(0, 5.0, 0)).html(sTwin ? `<b>מנותק</b><br>V = ${fV(sTwin.Vcap)}<br>q = ±${fQ(sTwin.q)}<br>C = ${fC(sTwin.C)}` : '');
	batLbl.show(inHangar && (sMain.connected || cam.shot === 'battery') && tw < 0.5 && cam.shot !== 'key').at(cap.world(0, 5.6, -6.2)).html(`סוללה ${fV(s.Vbat)}`);
	nameLbls.forEach((l, i) => l.at(kids[i].root.position.clone().add(new THREE.Vector3(0, 1.95, 0))));
	const w = innerWidth, h = innerHeight;
	for (const l of [...allLabels]) l.place(camera, w, h, view.sy / 2);
	declutter();
	renderer.render(scene, camera);
	// frame-rate guard
	fpsT += dt; fpsN++;
	if (fpsT > 2) {
		const fps = fpsN / fpsT; fpsT = 0; fpsN = 0;
		const pr = renderer.getPixelRatio();
		if (fps < 40 && pr > 0.75) { renderer.setPixelRatio(Math.max(0.75, pr - 0.25)); applyView(); }
		else if (fps > 57 && pr < Q.dprMax) { renderer.setPixelRatio(Math.min(Q.dprMax, pr + 0.25)); applyView(); }
	}
}
requestAnimationFrame(frame);
window.__lesson = {st, scn, S, cam, C, flyTo, sceneSet};
