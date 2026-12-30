// כמה רחוק זה רחוק? (lesson 25, ח׳ משולב). A 3D opening film that cannot be skipped, then five stations in
// space (cosmos.js): the speed of light, the solar system, the light year, the Milky Way, the universe.
// Each: watch, guess, see the answer, then multiple choice. Nothing is written in a notebook. Two class
// duels (the capsule game), the class podium after each, prize cards, and a class galaxy that grows.
// Test flags: ?s=c1|c2|g1|c3|c4|c5|g2|end  ?fast  ?bot=right|mixed|idk  ?pace=slow|fast  ?noonb
import * as THREE from 'three';
import {createStage} from './stage.js?v=2712-1200';
import {BASE as WBASE, nextState, blendState, O as SPACE_O} from './cosmos.js?v=2712-1200';
import {runQuest} from './quest.js?v=2712-1200';
import {FIG} from './figs.js?v=2712-1200';
import {Label} from './actors.js?v=2712-1200';
import {sfx} from './audio.js?v=2712-1200';
import * as C from './content.js?v=2712-1200';
import * as L from './logic.js?v=2712-1200';
import {RARITY, plusonSvg} from './plusons.js?v=2712-1200';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const FAST = params.has('fast');
const START = params.get('s');
const BOT = params.get('bot');
const NO_ONB = params.has('noonb');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const wait = (s) => new Promise((r) => setTimeout(r, (FAST ? Math.min(s, 0.05) : s) * 1000));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
// [[math]] → an LTR island; plain Latin/number runs in options are isolated too.
// Superscripts (10⁻¹⁹, m²) as real <sup> with ordinary digits: the Unicode superscript glyphs come from
// different fallback fonts on phones and look mismatched.
const SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺', SUPD = '0123456789−+';
const sup = (h) => String(h).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, (m) => `<sup>${[...m].map((c) => SUPD[SUPS.indexOf(c)]).join('')}</sup>`);
const rich = (s) => sup(String(s ?? '').split(/\[\[(.+?)\]\]/).map((x, i) => i % 2 ? `<span class="m">${esc(x)}</span>` : mathRuns(x).replace(/ · /g, ' ·&nbsp;')).join(''));
const HEB = /[֐-׿]/;
// Latin, numbers and math inside Hebrew: each run becomes an LTR island, so "2r → F/4" or "v = d/t" read the right way.
const MC = "A-Za-z0-9εᵣ₀-₉⁰-⁹⁺⁻μΩΔπθλ±−+·×÷=≈≠≤≥∝→/^.,'()°%²³¹ \\t";
const MATH_RUN = new RegExp(`([${MC}]*[A-Za-z0-9][${MC}]*)`, 'u');
const mathRuns = (s) => String(s ?? '').split(MATH_RUN).map((x, i) => {
	if (!(i % 2)) return esc(x);
	const [, a, b, c] = x.match(/^([\s).,:]*)(.*?)([\s(.,:]*)$/s);
	return b ? `${esc(a)}<span class="m">${sup(esc(b))}</span>${esc(c)}` : esc(x);
}).join('');
const autoMath = (s) => HEB.test(String(s ?? '')) ? (/\[\[/.test(s) ? rich(s) : mathRuns(s)) : `<span class="m">${sup(esc(s))}</span>`;
const words = (s) => s.split(/\s+/).length;

// ---- Quality, stage ----------------------------------------------------------------------------
const mobile = matchMedia('(pointer:coarse)').matches || /Mobi|Android|iPhone|iPad/.test(navigator.userAgent);
const Q = mobile ? {dpr: Math.min(devicePixelRatio, 1.5), dprMax: Math.min(devicePixelRatio, 2), shadowSize: 1024, motes: 120} : {dpr: Math.min(devicePixelRatio, 2), dprMax: Math.min(devicePixelRatio, 2), shadowSize: 2048, motes: 260};
let S;
try { S = createStage($('#stage'), Q); } catch (e) {
	document.body.insertAdjacentHTML('beforeend', '<div id="nogl">הדפדפן הזה לא מצליח להציג תלת-ממד. נסו בכרום או בספארי מעודכנים.</div>');
	throw e;
}
const {renderer, scene, camera, wire, space, mia, kids, SHOTS} = S;
const HANGAR_FOG = scene.fog.color.clone();
space.sfx = (k) => { if (k === 'splat') { sfx.thud(1.2); sfx.splash(0.5); } else if (k === 'thud') sfx.thud(1); else if (k === 'tap') sfx.thud(0.4); else if (k === 'whoosh') sfx.whoosh(1, false); else if (k === 'win') sfx.fanfare(); else if (k === 'crack') { sfx.thud(0.8); sfx.pop(); } };
S.fills.init();
const st = L.makeState(C.LESSON.id);
st.paceLog = []; st.copies = [];
L.FEED.lesson = C.LESSON.id;

// ---- Camera driver: shots, a hand-held drift, and drag to look around ------------------------
const cam = {pos: SHOTS.deep[0].clone(), look: SHOTS.deep[1].clone(), drive: null, yaw: 0, pitch: 0, yawT: 0, pitchT: 0, shot: 'deep'};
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
	const onUi = downAt.el.closest('button, input, #panel, #card, #reader, .cardpick, #holo, #ctrl, #top, #intro, #pace, #copybar, #onb, .pick');
	downAt = null;
	if (moved < 14 && dt < 450 && !onUi && tapWaiter) { const w = tapWaiter; tapWaiter = null; w('tap'); }
}, true);

// ---- Labels in the world: meters, battery, names -----------------------------------------------
const layer = $('#labels');
const L_ = (cls = 'meter') => new Label(layer, '', cls);
const T_ = () => L_('meter tag');
const SL = {}; // labels in space, by the anchor name in worm.js
for (const k of ['earthH', 'laps', 'earthM', 'moonM', 'moonD', 'starN', 'earthT', 'clock', 'sunSol', 'belt', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'foot', 'm_mercury', 'm_venus', 'm_earth', 'm_mars', 'm_jupiter', 'm_saturn', 'm_uranus', 'm_neptune', 'ySun', 'prox', 'voy', 'ySunN', 'yClock', 'y1', 'y2', 'y3', 'core', 'here', 'mwClock', 'mwL', 'andro', 'aClock', 'us', 'webL', 'ball', 'yd_sun', 'yd_mercury', 'yd_venus', 'yd_earth', 'yd_mars', 'yd_belt', 'yd_jupiter', 'yd_saturn', 'yd_uranus', 'yd_neptune', 'ydClock']) SL[k] = T_();
const nameLbls = kids.map(() => new Label(layer, '', 'name'));
const allLabels = [...Object.values(SL), ...nameLbls];
// Numbers on the labels: whole metres stay whole, otherwise one decimal; a minus sign for "before".
const num = (x) => { const r = Math.round(x * 10) / 10; const a = Math.abs(r); const t = Number.isInteger(a) ? `${a}` : a.toFixed(1); return r < 0 ? `−${t}` : t; };
function setNames(i) { nameLbls.forEach((l, k) => l.html(C.NAMES[(i * 3 + k) % C.NAMES.length]).show(true)); }
const fx = (x, d = 1) => x.toFixed(d);

// ---- The scene state: a transition from state a to state b ------------------------------------
const BASE = {...WBASE};
const scn = {a: {...BASE}, b: {...BASE}, k: 1, dur: 1, s: blendState(BASE, BASE, 1), prevQ: 0, done: null};
function sceneTo(target, dur = 1.5) {
	scn.a = {...scn.s};

	scn.b = target; scn.k = 0; scn.dur = FAST ? 0.01 : dur;
	return new Promise((r) => { scn.done = r; });
}
function sceneSet(target) { scn.a = target; scn.b = target; scn.k = 1; scn.s = blendState(target, target, 1); scn.done?.(); scn.done = null; }

// ---- Pace (the bar on the left): faster / as is / slower -----------------------------------------
// Faster: the same recordings a little quicker, beats marked 'full' skipped, try-first in example 2,
// exercises a level up. Slower: a little slower, extra beats marked 'slow', a level down.
let pace = ['fast', 'slow'].includes(params.get('pace')) ? params.get('pace') : 'normal';
const RATE = {slow: 0.92, normal: 1, fast: 1.12};
const paceOk = (b) => !b?.pace || (b.pace === 'slow' ? pace === 'slow' : b.pace === 'fast' ? pace === 'fast' : b.pace === 'full' ? pace !== 'fast' : true);
const effLevel = () => clamp(st.level + (pace === 'fast' ? 1 : pace === 'slow' ? -1 : 0), 1, 3);
const PACE_TOAST = {slow: '🐢 מאטים: הסברים פשוטים ואיטיים יותר, מהקטע הבא', normal: '● קצב רגיל', fast: '🚀 מגבירים: תמציתי יותר, ותרגילים קשים יותר'};
let paceWaiter = null;
function paintPace() { document.querySelectorAll('#pace button').forEach((b) => b.classList.toggle('sel', b.dataset.p === pace)); }
function setPace(p, by = 'student') {
	if (p === pace) return;
	pace = p; paintPace(); toast(PACE_TOAST[p]);
	st.paceLog.push({p, by, at: Math.round(minutes() * 10) / 10});
	L.FEED.emit('pace', {pace: p, by});
}
document.querySelectorAll('#pace button').forEach((b) => b.addEventListener('click', () => {
	const bar = $('#pace'), w = paceWaiter; paceWaiter = null; w?.();
	if (!bar.classList.contains('open')) { bar.classList.add('open'); clearTimeout(bar._t); bar._t = setTimeout(() => bar.classList.remove('open'), 6000); return; } // collapsed: open it
	bar.classList.remove('open'); setPace(b.dataset.p);
}));

// ---- UI pieces ---------------------------------------------------------------------------------
function pop(text) {
	const p = $('#pop');
	if (!text) { p.classList.remove('on'); return; }
	p.querySelector('.tx').textContent = text;
	p.classList.remove('on'); void p.offsetWidth; p.classList.add('on');
}
function toast(t) {
	t = String(t).replace(/\[\[(.*?)\]\]/g, '$1'); const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600); }
function setPlus(gain = 0) {
	$('#plus').textContent = `★ ${st.plus}`;
	if (gain) { toast(`+${gain} פלוסים`); sfx.good(); }
}
const TRACKS = {1: 'צעד אחר צעד', 2: 'רגיל', 3: 'מתקדם'};
function setTrack() { $('#track').textContent = `מסלול: ${TRACKS[Math.min(3, st.level)]}`; }
const CHAPTERS = ['פתיחה', 'מהירות האור', 'מערכת השמש', 'משחק', 'שנת אור', 'שביל החלב', 'היקום', 'מודל לחצר', 'סדרי גודל', 'משחק', 'סיום'];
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

// ---- The clean board (version 2): black on white, written line by line ---------------------------
// It grows out of the whiteboard in the hangar (the camera flies to it first) and shrinks back onto
// it when the lesson returns to the world; the hangar board then keeps what was written, like a
// classroom board that stays up all lesson.
const WB = {open: false, title: '', lines: [], els: []};
const wbEl = $('#wb'), wbPaper = $('#wb .paper'), wbLines = $('#wb .lines');
const strip = (t) => String(t).replace(/\[\[(.+?)\]\]/g, '$1');
const CAP_SVG = '<svg viewBox="0 0 260 120" aria-label="ציור של קבל"><line x1="10" y1="60" x2="104" y2="60" stroke="#141414" stroke-width="4"/><line x1="156" y1="60" x2="250" y2="60" stroke="#141414" stroke-width="4"/><line x1="108" y1="14" x2="108" y2="106" stroke="#1d4ed8" stroke-width="7"/><line x1="152" y1="14" x2="152" y2="106" stroke="#b91c1c" stroke-width="7"/><text x="86" y="32" font-size="26" font-weight="700" fill="#1d4ed8">+q</text><text x="160" y="32" font-size="26" font-weight="700" fill="#b91c1c">−q</text><text x="112" y="116" font-size="15" fill="#555">מבודד</text></svg>';
function lineHtml(l) { return lineHtml0(l).split(/(<svg[\s\S]*?<\/svg>)/).map((x, i) => i % 2 ? x : sup(x)).join(''); } // figures keep their own text
function lineHtml0(l) {
	if (typeof l === 'string') return HEB.test(l) ? `<div class="ln">${rich(l)}</div>` : `<div class="ln eq">${esc(strip(l))}</div>`;
	if (l.h) return `<div class="ln h">${rich(l.h)}</div>`;
	if (l.sub) return `<div class="ln sub">${rich(l.sub)}</div>`;
	if (l.sec) return `<div class="ln sec">${rich(l.sec)}:</div>`;
	if (l.m) return `<div class="ln eq">${esc(l.m)}</div>`;
	if (l.f) return `<div class="ln fm"><div class="fbox">${esc(l.f)}</div>${l.key?.length ? `<table class="key">${l.key.map(([sym, mean, unit]) => `<tr><td class="s">${esc(sym)}</td><td>${rich(mean)}</td><td class="u">${autoMath(unit)}</td></tr>`).join('')}</table>` : ''}</div>`;
	if (l.q) return `<div class="ln q"><b>השאלה:</b> ${autoMath(l.q)}</div>`;
	if (l.ans) return `<div class="ln an"><span class="ab">${esc(l.ans)}</span></div>`;
	if (l.note) return `<div class="ln note">⚠ שימו לב: ${rich(l.note)}</div>`;
	if (l.table) return `<div class="ln"><table class="tb">${l.table.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`)).join('')}</tr>`).join('')}</table></div>`;
	if (l.fig) {
		const fig = (svg, cap = '') => `<figure>${svg}${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`;
		const f = FIG[l.fig] && (() => fig(FIG[l.fig]()));
		return f ? `<div class="ln fig">${f()}</div>` : '';
	}
	return '';
}
// The same line, plain, for the board in the hangar (title, marker colour).
function linePlain(l) {
	if (typeof l === 'string') return {t: strip(l)};
	if (l.sub || l.sec) return {t: strip(l.sub ?? l.sec), k: 'sec'};
	if (l.m) return {t: l.m};
	if (l.f) return {t: l.f, k: 'f'};
	if (l.q) return {t: l.q};
	if (l.ans) return {t: l.ans, k: 'ans'};
	if (l.note) return {t: strip(l.note), k: 'note'};
	if (l.table) return {t: l.table.map((r) => r.join(' ')).join(' · ')};
	return null;
}
function wbScroll() { requestAnimationFrame(() => wbPaper.scrollTo({top: wbPaper.scrollHeight, behavior: FAST ? 'auto' : 'smooth'})); }
function wbAdd(lines, {anim = true} = {}) {
	wbLines.querySelectorAll('.now').forEach((e) => e.classList.remove('now'));
	lines.forEach((l, i) => {
		if (l.h && !WB.title) WB.title = strip(l.h);
		const html = lineHtml(l); if (!html) return;
		wbLines.insertAdjacentHTML('beforeend', html);
		const el = wbLines.lastElementChild;
		if (anim) { el.classList.add('now'); el.style.animationDelay = `${FAST ? 0 : i * 0.45}s`; } else el.style.animation = 'none';
		WB.lines.push(l); WB.els.push(el);
	});
	wbScroll();
}
function wbTrim(n) { WB.els.slice(n).forEach((e) => e.remove()); WB.els.length = n; WB.lines.length = n; wbLines.querySelectorAll('.pick').forEach((e) => e.remove()); }
function wbPage(title = '') { wbLines.innerHTML = ''; WB.lines = []; WB.els = []; WB.title = title; wbPaper.scrollTop = 0; }
function wbReader() { reader(`<div class="wbx">${WB.els.map((e) => e.outerHTML).join('')}</div>`); }
$('#wbRd').addEventListener('click', wbReader);
// The paper ends just above the caption, the tap pill, the buttons or the copy bar.
function wbLayout() {
	if (!WB.open) return;
	let top = innerHeight - 10;
	for (const q of ['#copybar.on', '#cap.on .in', '#tap.on', '#ctrl.on']) { const e = $(q); if (e) { const r = e.getBoundingClientRect(); if (r.height) top = Math.min(top, r.top); } }
	const bottom = `${Math.max(10, Math.round(innerHeight - top + 10))}px`;
	if (wbEl.style.bottom !== bottom) { const atEnd = wbPaper.scrollHeight - wbPaper.scrollTop - wbPaper.clientHeight < 40; wbEl.style.bottom = bottom; if (atEnd) setTimeout(wbScroll, 380); }
}
// The writing surface of the hangar whiteboard on the screen, in pixels.
function boardRect() {
	const xs = [], ys = [];
	for (const p of S.whiteboard.corners()) { p.project(camera); xs.push((p.x + 1) / 2 * innerWidth); ys.push((1 - p.y) / 2 * innerHeight); }
	const r = {l: Math.min(...xs), t: Math.min(...ys), r: Math.max(...xs), b: Math.max(...ys)};
	const ok = r.r - r.l > 20 && r.b - r.t > 12 && r.r > 0 && r.l < innerWidth && r.b > 0 && r.t < innerHeight;
	return ok ? r : {l: innerWidth * 0.4, t: innerHeight * 0.4, r: innerWidth * 0.6, b: innerHeight * 0.52};
}
function flip(from, to) { return `translate(${from.l - to.left}px, ${from.t - to.top}px) scale(${Math.max(0.02, (from.r - from.l) / to.width)}, ${Math.max(0.02, (from.b - from.t) / to.height)})`; }
async function boardOpen() {
	if (WB.open) return;
	WB.open = true;
	pop(''); setCtrl(false);
	flyTo('board', 1.3);
	await wait(1.35);
	document.body.classList.add('wbmode');
	wbEl.style.display = 'block'; wbLayout();
	const to = wbPaper.getBoundingClientRect();
	wbPaper.style.transformOrigin = '0 0'; wbPaper.style.transition = 'none';
	wbPaper.style.transform = flip(boardRect(), to); wbPaper.style.opacity = '0.5';
	void wbPaper.offsetWidth;
	wbPaper.style.transition = 'transform .75s cubic-bezier(.2,.8,.2,1), opacity .45s';
	wbPaper.style.transform = 'none'; wbPaper.style.opacity = '1';
	$('#wbBg').classList.add('on');
	sfx.whoosh(0.9, true);
	await wait(0.75);
}
async function boardClose() {
	if (!WB.open) return;
	capHide(); setCtrl(false);
	S.whiteboard.draw(WB.title, WB.lines.filter((l) => !l.h).map(linePlain).filter(Boolean));
	const from = wbPaper.getBoundingClientRect();
	wbPaper.style.transition = 'transform .6s cubic-bezier(.6,0,.8,.4), opacity .6s';
	wbPaper.style.transform = flip(boardRect(), from); wbPaper.style.opacity = '0';
	$('#wbBg').classList.remove('on');
	sfx.whoosh(0.7, false);
	await wait(0.62);
	wbEl.style.display = 'none'; wbPaper.style.transition = ''; wbPaper.style.transform = ''; wbPaper.style.opacity = '';
	document.body.classList.remove('wbmode');
	WB.open = false;
}
// A sequence on a fresh page of the board.
async function boardSeq(beats, title = '') {
	await boardOpen();
	wbPage(title);
	await playSeq(beats, scn.b, {wb: true});
}
// Explanations and hints from the world (their recorded words), written on the board.
async function explainSeq(beats, head) {
	const bb = C.toBoard(beats.filter(paceOk));
	if (!bb.length) return;
	bb[0] = {...bb[0], w: [{h: head}, ...bb[0].w]};
	await boardSeq(bb);
	await boardClose();
}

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
$('#capRd').addEventListener('click', () => reader(`<p>${capText}</p>${WB.open && WB.els.length ? `<h3>על הלוח</h3><div class="wbx">${WB.els.map((e) => e.outerHTML).join('')}</div>` : ''}`));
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
function speak(b, {caption = true} = {}) {
	const ws = caption ? capShow(rich(b.c ?? b.s)) : [];
	const file = VOICE[hashText(b.s)];
	return new Promise((resolve) => {
		let done = false, t0 = performance.now(), dur = FAST ? 0.15 : Math.max(2.2, words(b.s) * 0.42 + 0.6) / RATE[pace];
		const end = (r) => { if (done) return; done = true; clearInterval(tick); stopVoice(); ws.forEach((w) => w.classList.add('s')); resolve(r); };
		ctl.wake = (c) => end(c);
		if (file && !FAST) {
			audioEl = VOICE_EL; sfx.duck(true);
			audioEl.onloadedmetadata = () => { dur = (audioEl.duration || dur) / RATE[pace]; };
			audioEl.onended = () => end('done');
			audioEl.src = `voice/${file}${VQ}`;
			// a new src resets the rate: set it after the src (faster 1.12×, slower 0.92×)
			audioEl.defaultPlaybackRate = audioEl.playbackRate = RATE[pace];
			audioEl.preservesPitch = true;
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
// An anime clip in a frame over the world, with its caption and the credit. Skippable; muted when sound is off.
async function playClip(name, caption = '') {
	if (FAST) return;
	const el = document.createElement('div'); el.id = 'clip';
	el.innerHTML = `<div class="box"><video playsinline preload="auto" src="media/${name}.mp4${VQ}"></video><div class="cap"></div><div class="cred"></div><button class="skip" type="button">דלגו ⏭</button></div>`;
	el.querySelector('.cap').innerHTML = rich(caption); el.querySelector('.cred').innerHTML = esc(C.CREDIT).replace(/(Dragon Ball[^·]*?)\s·/, '<bdi dir="ltr">$1</bdi> ·');
	document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
	const vid = el.querySelector('video'); vid.muted = sfx.muted;
	sfx.duck(true);
	await new Promise((done) => {
		let over = false; const end = () => { if (!over) { over = true; done(); } };
		const prevC = ctl.wake, prevF = film.wake;
		ctl.wake = (c) => { if (c === 'skip' || c === 'next') end(); else prevC?.(c); };
		film.wake = end;
		el.querySelector('.skip').addEventListener('click', end);
		vid.addEventListener('ended', end); vid.addEventListener('error', end);
		vid.play().catch(() => { vid.muted = true; vid.play().catch(end); });
		setTimeout(end, 30000);
	});
	vid.pause(); el.classList.remove('on'); sfx.duck(false);
	setTimeout(() => el.remove(), 400);
}
async function runBeat(b, s0) {
	ctl.cmd = null;
	if (b.reveal) await reveal(b.reveal);
	if (b.predict) await predict(b.predict);
	if (b.clip) { await playClip(b.clip, b.cc ?? b.c); if (!b.s) { if (b.set) sceneSet(nextState(s0, b.set)); return 'done'; } }
	const must = b.must !== false && !b.skippable;
	setCtrl(true, must);
	if (b.instr) pop(b.instr);
	if (b.shot) flyTo(b.shot);
	if (b.w) wbAdd(b.w);
	const target = b.set ? nextState(s0, b.set) : null;
	if (b.try && pace === 'fast') { // faster: try it alone before the solution is written
		const r = await speak(b);
		if (r !== 'done' && r !== 'skip') return r;
		return waitTap('סיימתי לנסות, להראות את הפתרון ←', true);
	}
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
// Beats that do not fit the pace are skipped, but their scene changes still apply. With {wb: true}
// the beats write on the clean board; back and again rewrite it as it was.
async function playSeq(beats, s0 = scn.b, {wb: onBoard = false} = {}) {
	const before = [], base = WB.lines.length;
	let s = s0, i = 0;
	const first = SEQ++ === 0; // the first explanation after a save point: its place is kept beat by beat
	if (first && RESUME_BEAT) {
		const to = Math.min(RESUME_BEAT, beats.length - 1); RESUME_BEAT = 0;
		for (; i < to; i++) { before[i] = s; if (beats[i].set) s = nextState(s, beats[i].set); if (onBoard && paceOk(beats[i]) && beats[i].w) wbAdd(beats[i].w, {anim: false}); }
		sceneSet(s);
		for (let j = i - 1; j >= 0; j--) if (beats[j].shot) { flyTo(beats[j].shot, 0.6); break; }
	}
	while (i < beats.length) {
		if (first && i > 0) savePos(CUR, CURSUB, i);
		before[i] = s;
		if (!paceOk(beats[i])) { if (beats[i].set) { s = nextState(s, beats[i].set); sceneTo(s, 1.2); } i++; continue; }
		const r = await runBeat(beats[i], s);
		if (r === 'back' || r === 'again') {
			if (r === 'back') { let j = i - 1; while (j > 0 && !paceOk(beats[j])) j--; i = Math.max(0, j); }
			s = before[i];
			sceneSet(s);
			if (onBoard) { wbTrim(base); for (let j = 0; j < i; j++) if (paceOk(beats[j]) && beats[j].w) wbAdd(beats[j].w, {anim: false}); }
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
function openPanel(html) { const p = $('#panel'); p.innerHTML = html; p.classList.add('on'); document.body.classList.add('pan'); p.scrollTop = 0; setTimeout(() => { panelShift(); }, 30); }
function closePanel() { $('#panel').classList.remove('on'); document.body.classList.remove('pan'); panelShift(); }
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
		p.querySelector('.idk').addEventListener('click', () => { resolve({idk: true}); });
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
// The last answer's details for the teacher's event: skill + knowledge estimate, the mistake tag of a
// wrong first choice, and a rapid guess (under 1.5 s).
let lastAsk = {};
async function ask(q, {skill, hint, quiet = false} = {}) {
	const opts = arrange(q.options);
	let r = await choose(q, opts);
	const first = r.ok;
	const firstMis = !r.ok && r.o ? r.o.mis : undefined, rapid = r.fast ? 1 : 0;
	let helped = false;
	if (r.idk) {
		helped = true;
		closePanel();
		pop('');
		await explainSeq(hint ?? C.SKILLS[skill]?.hint ?? [], 'תזכורת');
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
	lastAsk = {...(skill ? {skill, p: Math.round(L.know(st, skill) * 100) / 100} : {}), ...(firstMis ? {mis: firstMis} : {}), rapid};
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

// ---- Predictions: before a drop every student bets on the result; the drop itself gives the answer ----
// A right guess is worth pluses, and a streak of right guesses is worth more. Each guess is a practice
// answer for the teacher's screen and the report (an existing event, with its own id).
function predict(P) {
	st.pred ??= {};
	if (st.pred[P.id]) return Promise.resolve();
	return new Promise((resolve) => {
		const streak = st.pstreak ?? 0, hold = FAST || BOT ? 0 : C.LESSON.guessWait ?? 0; // a moment to think before guessing
		openPanel(`<div class="pred"><div class="ph">🎯 ניחוש לפני הניסוי</div><div class="q">${autoMath(P.q)}</div>
			${hold ? '<div class="think"><span class="tl"></span><div class="tr"><i></i></div></div>' : ''}<div class="opts${P.opts.length > 2 ? '' : ' two'}${hold ? ' wait' : ''}">${P.opts.map((o, i) => `<button class="opt" data-i="${i}"><span class="k">${'אבג'[i]}</span><span>${autoMath(o)}</span></button>`).join('')}</div>
			<div class="pf">ניחוש נכון: <b>+15</b>${streak ? ` · 🔥 רצף ${streak}: עוד <b>+${5 * streak}</b>` : ' · ניחושים נכונים ברצף שווים יותר 🔥'}</div></div>`);
		pop('נחשו! בחרו תשובה, ואז נבדוק');
		if (hold) {
			const pn = $('#panel'), tl = pn.querySelector('.tl'), bar = pn.querySelector('.tr i'), list = pn.querySelector('.opts'); let left = hold;
			const show = () => { tl.textContent = left > 0 ? `⏳ חושבים רגע. אפשר לנחש בעוד ${left} שניות` : '✓ אפשר לנחש'; bar.style.width = `${Math.round(100 * (1 - left / hold))}%`; };
			show(); const timer = setInterval(() => { left--; show(); if (left <= 0) { clearInterval(timer); list.classList.remove('wait'); } }, 1000);
		}
		$('#panel').querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => {
			if (b.parentElement.classList.contains('wait')) return;
			const i = +b.dataset.i; st.pred[P.id] = {i, ok: i === P.a, P};
			$('#panel').querySelectorAll('.opt').forEach((x) => { x.disabled = true; x.classList.toggle('mine', x === b); });
			sfx.whoosh?.(0.6, true); pop('');
			setTimeout(() => { closePanel(); resolve(); }, FAST ? 0 : 650);
		}));
		if (BOT) setTimeout(() => $('#panel .opt[data-i="' + P.a + '"]')?.click(), 40);
	});
}
async function reveal(id) {
	const p = st.pred?.[id];
	if (!p || p.shown) return;
	p.shown = true;
	await wait(FAST ? 0 : 1.3);
	let gain = 0;
	if (p.ok) { st.pstreak = (st.pstreak ?? 0) + 1; gain = 15 + 5 * (st.pstreak - 1); st.plus += gain; setPlus(gain); sfx.good(); }
	else { st.pstreak = 0; sfx.soft(); }
	st.predRight = (st.predRight ?? 0) + (p.ok ? 1 : 0);
	const el = $('#predres');
	el.innerHTML = p.ok ? `<b>🎯 צדקת!</b> +${gain}${st.pstreak > 1 ? ` · 🔥 רצף ${st.pstreak}` : ''}` : `<b>🤔 הפתעה!</b> ${autoMath(p.P.why)}`;
	el.className = `on ${p.ok ? 'ok' : 'no'}`; clearTimeout(reveal.t); reveal.t = setTimeout(() => { el.className = ''; }, p.ok ? 3200 : 5200);
	L.FEED.emit('practice', {id: `pr-${id}`, option: p.i, right: p.ok, first: p.ok, skill: p.P.skill, level: 1, track: st.level, pace});
}
// ---- The class podium: the live league between the students of the class, at a few moments --------
// In a live class it shows the real class (the league from the server). Without one it shows a
// practice table, so the moment still makes sense, and says so.
const RIVALS = ['נועם', 'תמר', 'יונתן', 'מאיה', 'עומר', 'הדס', 'אורי', 'שירה', 'איתי', 'רוני', 'ליה', 'גיא'];
function leagueNow() {
	const live = window.AHUB_LEAGUE?.();
	if (live) return {...live, live: true};
	const me = 'אני', list = RIVALS.map((n, i) => ({label: n, plus: Math.max(0, Math.round(st.plus * (0.55 + ((i * 37) % 70) / 100) + ((i * 13) % 20) - 10))}));
	list.push({label: me, plus: st.plus});
	list.sort((a, b) => b.plus - a.plus);
	return {me, list, live: false};
}
async function podium(title) {
	const {me, list, live} = leagueNow();
	const rank = list.findIndex((r) => r.label === me) + 1, top = list.slice(0, 3), above = rank > 1 ? list[rank - 2] : null;
	const step = (r, k) => r ? `<div class="pd p${k}${r.label === me ? ' me' : ''}"><div class="nm">${esc(r.label === me ? 'את/ה' : r.label)}</div><div class="pl">${r.plus}+</div><div class="blk">${['1', '2', '3'][k]}</div></div>` : '';
	const near = list.slice(3, 7).map((r, i) => `<li class="${r.label === me ? 'me' : ''}"><b>${i + 4}</b><span>${esc(r.label === me ? 'את/ה' : r.label)}</span><i>${r.plus}+</i></li>`).join('');
	const need = above ? Math.max(1, above.plus - list[rank - 1].plus + 1) : 0;
	const chase = rank === 1 ? '🏆 את/ה במקום הראשון! שמרו על זה' : above ? `🎯 עוד <b>${need}</b> פלוסים כדי לעקוף את ${esc(above.label)}` : '';
	sfx.good?.();
	await card(`<div class="kick">${live ? 'ליגת הכיתה · בזמן אמת' : 'ליגת הכיתה · תרגול'}</div><h2>🏆 ${esc(title)}</h2>
		<div class="podium">${step(top[1], 1)}${step(top[0], 0)}${step(top[2], 2)}</div>
		${near ? `<ol class="near" start="4">${near}</ol>` : ''}
		<div class="mine">את/ה במקום <b>${rank}</b> מתוך ${list.length}</div><div class="chase">${chase}</div>
		${live ? '' : '<p class="note">בשיעור חי רואים כאן את התלמידים של הכיתה.</p>'}`, [{label: 'ממשיכים, לטפס למעלה! ←', v: 1}]);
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
			toast(`${isNew ? '✨ חדש באוסף: ' : ''}${deal[i].p.name} (${RARITY[deal[i].p.r].name}) · ${deal[i].b.t}`);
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
const say = async (b) => { const r = await speak(b); capHide(); return r; };
// Onboarding: each control lights up in turn with one sentence; the pace bar must be tried once.
// After the first time on a device, it can be skipped.
async function onboarding() {
	const o = $('#onb'), spot = o.querySelector('.spot'), bub = o.querySelector('.bub');
	const seen = localStorage.getItem('ahub-onb-v2');
	o.classList.add('on');
	for (const [i, step] of C.ONBOARD.entries()) {
		if (step.target === '#ctrl') setCtrl(true, true); else setCtrl(false);
		const el = step.target ? $(step.target) : null;
		const r = el?.getBoundingClientRect();
		spot.classList.toggle('none', !r);
		if (r) Object.assign(spot.style, {left: `${r.left - 6}px`, top: `${r.top - 6}px`, width: `${r.width + 12}px`, height: `${r.height + 12}px`});
		const last = i === C.ONBOARD.length - 1;
		bub.innerHTML = `<div class="n">הדרכה קצרה · ${i + 1} מתוך ${C.ONBOARD.length}</div><p>${esc(step.c)}</p><div class="row"><button class="ok">${last ? 'מתחילים ▶' : 'הבנתי ←'}</button>${seen && !last ? '<button class="skip">דילוג על ההדרכה</button>' : ''}</div>`;
		bub.style.width = '';
		if (r && r.width < 90) { // the pace bar: the bubble stands beside it
			const w = Math.min(420, innerWidth - r.right - 28);
			bub.style.width = `${w}px`;
			Object.assign(bub.style, {left: `${r.right + 16}px`, top: `${clamp(r.top + r.height / 2 - bub.offsetHeight / 2, 10, innerHeight - bub.offsetHeight - 10)}px`});
		} else if (r) {
			Object.assign(bub.style, {left: `${clamp(r.left + r.width / 2 - bub.offsetWidth / 2, 10, innerWidth - bub.offsetWidth - 10)}px`, top: `${Math.max(10, r.top - bub.offsetHeight - 18)}px`});
		} else Object.assign(bub.style, {left: `${(innerWidth - bub.offsetWidth) / 2}px`, top: `${innerHeight * 0.4}px`});
		const ok = bub.querySelector('.ok');
		if (step.needPace && !FAST && !BOT) { ok.disabled = true; paceWaiter = () => { ok.disabled = false; }; }
		speak({s: step.s}, {caption: false});
		const v = await new Promise((res) => {
			ok.addEventListener('click', () => res('ok'));
			bub.querySelector('.skip')?.addEventListener('click', () => res('skip'));
			if (FAST || BOT) setTimeout(() => res('ok'), 30);
		});
		paceWaiter = null;
		ctl.wake?.('skip'); // stops the sentence if it is still playing
		if (v === 'skip') break;
	}
	setCtrl(false);
	o.classList.remove('on');
	localStorage.setItem('ahub-onb-v2', '1');
	L.FEED.emit('onboard', {pace});
}
// The notebook gates: copy the example / solve the exercise. The button opens after a minimum time.
// "Now write in the notebook": unmistakable — a big sign in the middle, a buzz, then the bar stays lit.
const WN_CSS = document.createElement('style');
WN_CSS.textContent = `#writenow{position:fixed;inset:0;z-index:60;display:grid;place-items:center;pointer-events:none;background:rgba(6,12,30,.55);opacity:0;transition:opacity .35s}
#writenow.on{opacity:1}
#writenow div{background:#ffd166;color:#1a1200;border-radius:24px;padding:22px 30px;text-align:center;box-shadow:0 18px 60px rgba(0,0,0,.5);animation:wnp 1s ease-in-out infinite alternate;max-width:88vw}
#writenow b{display:block;font-size:clamp(28px,7vw,52px);font-weight:900;line-height:1.15}
#writenow span{display:block;font-size:clamp(16px,3.6vw,22px);margin-top:6px;font-weight:600}
@keyframes wnp{to{transform:scale(1.05)}}
#copybar.on .t{font-size:1.15em;font-weight:900;color:#ffd166;animation:wnb 1.2s ease-in-out infinite alternate}
@keyframes wnb{to{opacity:.55}}`;
document.head.appendChild(WN_CSS);
function writeNow(sub = 'פותחים מחברת ועט, וכותבים את מה שעל הלוח') {
	pop('✍️ עכשיו כותבים במחברת');
	let el = $('#writenow');
	if (!el) { el = document.createElement('div'); el.id = 'writenow'; document.body.appendChild(el); }
	el.innerHTML = `<div><b>✍️ עכשיו כותבים במחברת</b><span>${esc(sub)}</span></div>`;
	requestAnimationFrame(() => el.classList.add('on'));
	try { navigator.vibrate?.([80, 60, 80]); } catch {}
	try { sfx.reveal(); } catch {}
	setTimeout(() => el.classList.remove('on'), FAST || BOT ? 50 : 3200);
}
function gate(min, text, label, id) {
	const bar = $('#copybar');
	return new Promise((resolve) => {
		let left = FAST || BOT ? 0 : min;
		const t0 = Date.now();
		bar.innerHTML = `<span class="t">${esc(text)}</span><span class="tm"></span><button class="rdb" aria-label="לקרוא בגדול">📖</button><button class="ok">${esc(label)}</button>`;
		setCtrl(false); capHide(); bar.classList.add('on');
		const tm = bar.querySelector('.tm'), ok = bar.querySelector('.ok');
		const show = () => { tm.textContent = left > 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : ''; ok.disabled = left > 0; };
		show();
		const iv = setInterval(() => { left = Math.max(0, left - 1); show(); if (!left) clearInterval(iv); }, 1000);
		bar.querySelector('.rdb').addEventListener('click', wbReader);
		ok.addEventListener('click', () => {
			if (left > 0) return;
			clearInterval(iv); bar.classList.remove('on');
			const sec = Math.round((Date.now() - t0) / 1000);
			resolve(sec);
		});
		if (FAST || BOT) setTimeout(() => ok.click(), 40);
	});
}
async function copyGate(id, line = C.COPY, label = 'העתקתי ✓') {
	wbLines.querySelectorAll('.now').forEach((e) => e.classList.remove('now'));
	writeNow();
	await say(line);
	const sec = await gate(line.min[pace], '✍️ עכשיו כותבים במחברת', label, id);
	pop('');
	st.copies.push({id, sec});
	L.FEED.emit('copy', {id, sec, pace});
	st.plus += 15; setPlus(15);
}
// ---- Opening film: a short cinematic tour of the lesson's world, before anything else ---------
const film = {on: false};
async function playFilm(beats, s0) {
	if (!beats?.length) return s0;
	const REEL = params.has('reel'); if (REEL) beats = beats.filter((b) => !/תורכם/.test(b.s || ''));
	const el = document.createElement('div'); el.id = 'film';
	const noSkip = !!C.LESSON.noSkipFilm; // this lesson's film is part of the lesson: no skip button
	el.innerHTML = '<div class="bar t"></div><div class="bar b"></div><div class="tag">סרט פתיחה</div><div class="ttl"></div><div class="cc"></div><div class="prog"><i></i></div>' + (noSkip ? '' : '<button class="skip" type="button">דלגו ⏭</button>');
	document.body.appendChild(el); document.body.classList.add('film'); film.on = true;
	let skipped = false;
	el.querySelector('.skip')?.addEventListener('click', () => { skipped = true; ctl.wake?.('skip'); film.wake?.(); });
	const mus = new Audio('media/film-music.m4a' + VQ); mus.loop = false; mus.volume = 0;
	if (!FAST && !sfx.muted && !REEL) { sfx.bed(false); mus.play().catch(() => {}); }
	const fade = (to, ms) => { const v0 = mus.volume, t0 = performance.now(); const f = () => { const k = Math.min(1, (performance.now() - t0) / ms); mus.volume = v0 + (to - v0) * k; if (k < 1) requestAnimationFrame(f); }; f(); };
	fade(0.32, 1500);
	const ttl = el.querySelector('.ttl'), cc = el.querySelector('.cc'), bar = el.querySelector('.prog i');
	const hold = (sec) => new Promise((r) => { film.wake = r; setTimeout(r, (FAST ? 0.02 : sec) * 1000); });
	requestAnimationFrame(() => el.classList.add('in'));
	let s = s0;
	if (REEL && SHOTS[beats[0].shot]) { cam.drive = null; cam.pos.copy(SHOTS[beats[0].shot][0]); cam.look.copy(SHOTS[beats[0].shot][1]); cam.shot = beats[0].shot; }
	for (let i = 0; i < beats.length && !skipped; i++) {
		const b = beats[i];
		bar.style.width = `${Math.round(100 * i / beats.length)}%`;
		if (b.title) { ttl.textContent = b.title; ttl.classList.remove('on'); void ttl.offsetWidth; ttl.classList.add('on'); }
		if (b.from && SHOTS[b.from]) { cam.drive = null; cam.pos.copy(SHOTS[b.from][0]); cam.look.copy(SHOTS[b.from][1]); cam.shot = b.from; } // a cut, not a flight
		if (b.shot) flyTo(b.shot, REEL && i === 0 ? 0.05 : b.fly ?? 3.2);
		if (b.set && b.from) { s = nextState(s, b.set); sceneSet(s); }
		else if (b.set) { s = nextState(s, b.set); sceneTo(s, b.tr ?? 2.4); }
		if (b.clip && !REEL) { fade(0.04, 500); el.classList.add('clipping'); await playClip(b.clip, b.c); el.classList.remove('clipping'); fade(0.32, 1200); }
		if (b.s) {
			cc.innerHTML = rich(REEL ? b.s : (b.c ?? b.s)); cc.classList.add('on');
			await speak(b, {caption: false});
			cc.classList.remove('on');
		}
		if (b.hold && !skipped) await hold(REEL ? b.hold * 0.5 : b.hold);
		if (!skipped) await hold(REEL ? 0.2 : 0.35);
		if (REEL && i === beats.length - 1) { window.__filmEnd = performance.now(); await hold(30); }
	}
	bar.style.width = '100%';
	if (skipped) { stopVoice(); sceneSet(s); }
	fade(0, 900);
	el.classList.remove('in'); el.classList.add('out');
	await wait(0.9);
	mus.pause(); sfx.bed(true);
	el.remove(); document.body.classList.remove('film'); film.on = false;
	try { localStorage.setItem('ahub-film-' + C.LESSON.id, '1'); } catch {}
	return s;
}
// The scene at the start of encounter n (all earlier scene changes applied), for the world demos.
function stateBefore(n) {
	let s = {...BASE};
	for (const e of C.ENCOUNTERS.slice(0, n)) for (const b of e.beats) if (b.set) s = nextState(s, b.set);
	return {...s, go: ''}; // a run from an earlier part does not replay behind the chapter title
}
// 1. Opening: the world shows the topic; then the board: what we learn today, what we will do,
// and the refresh of what the entry questions ask.
async function partOpening() {
	dots(0);
	const k = takeSub();
	if (k < 1) { scn.b = await playFilm(C.FILM, scn.b); savePos(0, 1); }
	if (k < 2) {
		await chapter('פתיחה', C.LESSON.title, 'צופים, מנחשים, ומשחקים נגד כל הכיתה');
		scn.b = await playSeq(C.OPEN_WORLD, scn.b);
		savePos(0, 2);
	} else for (const b of C.OPEN_WORLD) if (b.set) scn.b = nextState(scn.b, b.set);
	if (k >= 2) sceneSet(scn.b);
	if (k < 3 && C.TODAY.length) { await boardSeq(C.TODAY); savePos(0, 3); }
	if (C.REFRESH.length) await boardSeq(C.REFRESH);
	await boardClose();
}
async function partEntry() {
	dots(1);
	flyTo('lobby');
	await chapter('שתי שאלות קצרות', 'על מה שרעננו', 'לא מבחן: זה עוזר לבחור את הקצב שלכם');
	pop('עכשיו קראו כל שאלה וענו');
	let score = 0;
	for (const q of C.ENTRY) { const r = await ask(q, {skill: q.skill}); if (r.first) score++; }
	st.level = score === C.ENTRY.length ? 2 : 1;
	setTrack();
	L.FEED.emit('entry', {score: Math.round((score / C.ENTRY.length) * 100) / 100, right: score, level: st.level});
	toast(st.level === 2 ? 'מתחילים במסלול הרגיל' : 'מתחילים במסלול צעד אחר צעד');
}
// A concept: the demo in the world, then the board (definition, formula with its key), a check
// question, and its explanation on the board.
const CONCEPT_AT = {c1: 1, c2: 2, c3: 3, c4: 4, c5: 5, c6: 6, c7: 7};
async function partConcept(c, i, dot) {
	dots(dot); setNames(i);
	await chapter(`תחנה ${i + 1}`, c.title, c.world.length ? 'צופים, מנחשים, ובודקים' : 'משווים בין המרחקים של כל המסע');
	sceneSet(stateBefore(CONCEPT_AT[c.id]));
	const k = takeSub();
	if (c.shot) flyTo(c.shot);
	if (k < 1) scn.b = await playSeq(c.world, scn.b);
	else { const last = [...c.world].reverse().find((x) => x.shot); if (last) flyTo(last.shot); }
	let clean = true;
	for (const [n, q] of c.checks.entries()) {
		savePos(CUR, n + 1);
		if (k > n + 1) continue;
		const r = await ask(q, {skill: q.skill ?? c.skill});
		if (!r.first) clean = false;
		L.FEED.emit('concept', {id: q.id, first: r.first, right: r.ok, ...lastAsk});
	}
	st.sections++;
	const best = k < 1 && clean;
	if (best) { st.plus += 20; setPlus(20); toast('תחנה בלי טעויות! +20 פלוסים'); await wait(1.2); }
	const next = L.moveTrack(st, {clean: best, failed: false, helpedThenWrong: false}); if (next) setTrack();
}
// A worked example on the board, then copying it into the notebook.
const EX_SUB = {ex1: 'מחזור החיים של השמש'};
async function partExample(key, dot) {
	const X = C.EXAMPLES[key];
	dots(dot);
	await chapter(X.title, EX_SUB[key] ?? '', 'צופים בפתרון, ואז מעתיקים למחברת');
	takeSub(); // the solution is written again: it is what the student copies
	await boardSeq(X.beats);
	if (X.copy) await copyGate(key);
	await boardClose();
}
// Before the first "connected or isolated" exercise: the twin worlds, then the board, then copying.
async function partEx3() {
	st.ex3 = true;
	const X = C.EXAMPLES.ex3;
	await chapter(X.title, 'מחובר או מנותק?', 'הכלל החשוב של הבגרות');
	sceneSet(stateBefore(5));
	scn.b = await playSeq(X.world, scn.b);
	await boardSeq(X.beats);
	await copyGate('ex3');
	await boardClose();
	sceneSet({...scn.b, twin: 0, glasses: false});
}
// Practice together: the board writes the solution; at each missing step the student picks it.
// A wrong pick leaves its note until the next try; the right pick is written on the board.
function wbPick(step) {
	return new Promise((resolve) => {
		const opts = arrange(step.options);
		const box = document.createElement('div'); box.className = 'pick';
		box.innerHTML = `<b>✋ ${autoMath(step.pick)}</b>${opts.map((o, i) => `<button class="po" data-i="${i}">${autoMath(o.t)}</button>`).join('')}<div class="pf" hidden></div>`;
		wbLines.append(box); wbScroll();
		pop('עכשיו בחרו מה כותבים על הלוח');
		let first = true;
		box.querySelectorAll('.po').forEach((b) => b.addEventListener('click', () => {
			const o = opts[+b.dataset.i];
			if (o.ok) { box.remove(); pop(''); sfx.good(); resolve({first}); return; }
			first = false; b.classList.add('wrong'); b.disabled = true; sfx.soft();
			const f = box.querySelector('.pf'); f.hidden = false; f.innerHTML = `כמעט! ${autoMath(o.fb ?? '')}`;
		}));
		if (FAST || BOT) setTimeout(() => {
			const ri = opts.findIndex((o) => o.ok), wi = opts.findIndex((o) => !o.ok);
			if (BOT === 'mixed') { box.querySelector(`[data-i="${wi}"]`).click(); setTimeout(() => box.querySelector(`[data-i="${ri}"]`)?.click(), 60); } else box.querySelector(`[data-i="${ri}"]`).click();
		}, 60);
	});
}
const GUIDED_SKILL = ['qcv', 'plate'];
async function partGuided() {
	dots(7);
	await chapter('תרגול יחד', 'אני כותבת, אתם בוחרים', 'בכל צעד חסר בוחרים מה כותבים');
	await boardOpen();
	for (const [n, item] of C.GUIDED.items.entries()) {
		wbPage('');
		wbAdd([{h: `תרגול יחד ${n + 1}`}, {q: item.q}]);
		await say(n ? C.GUIDED.next : C.GUIDED.intro);
		let clean = true;
		for (const step of item.steps) {
			if (step.pick) {
				const r = await wbPick(step);
				L.learn(st, GUIDED_SKILL[n], r.first, step.options.length);
				if (!r.first) clean = false;
			}
			wbAdd(step.w);
			await wait(0.4 + 0.3 * step.w.length);
		}
		st.plus += clean ? 20 : 10; setPlus(clean ? 20 : 10);
		L.FEED.emit('guided', {item: n, clean});
		await waitTap();
	}
	await boardClose();
}
// Practice alone: the adaptive pool. The level is the track (lesson rules) moved one step by the pace.
function pickExercise(lv, done) {
	const left = C.PRACTICE.pool.filter((p) => !done.has(p.id));
	if (!left.length) return null;
	const best = Math.min(...left.map((p) => Math.abs(p.level - lv)));
	const near = left.filter((p) => Math.abs(p.level - lv) === best);
	return near[0];
}
async function suggestPace(to) {
	const down = to === 'slow';
	const v = await card(`<div class="big">${down ? '🐢' : '🚀'}</div><h2>${down ? 'רוצים להאט קצת?' : 'הולך לכם מצוין! רוצים להגביר?'}</h2><p>${down ? 'אפשר לעבור לקצב רגיל: הסברים מלאים יותר ותרגילים ברמה שלכם.' : 'אפשר לעבור לקצב רגיל: פחות חזרות ותרגילים קשים יותר.'}</p>`,
		[{label: down ? 'כן, להאט' : 'כן, להגביר', v: 1}, {label: 'נשארים בקצב הזה', v: 0, alt: true}]);
	L.FEED.emit('paceSuggest', {to, yes: !!v});
	if (v) setPace('normal', 'suggestion');
}
async function partPractice() {
	dots(8);
	await chapter('תרגול לבד', 'הרמה מתאימה את עצמה אליכם', 'אחרי כל תרגיל: הפתרון המלא על הלוח');
	flyTo('board');
	await say(C.PRACTICE.intro);
	const done = new Set();
	let n = 0, wrongRow = 0, cleanRow = 0;
	while (n < 5 && (n < 2 || !late())) {
		const ex = pickExercise(effLevel(), done);
		if (!ex) break;
		done.add(ex.id); n++;
		if (ex.link && !st.ex3) await partEx3();
		flyTo('board');
		S.whiteboard.draw(`תרגיל ${n}`, [{t: ex.q}, ...(ex.data ? [{t: ex.data, k: 'sec'}] : [])]);
		const r = await ask({q: ex.q, data: ex.data, find: ex.find, options: ex.options}, {skill: ex.skill});
		await boardSeq([{...C.PRACTICE.solved, w: [{h: `פתרון: תרגיל ${n}`}, {q: ex.q}, ...ex.solve]}]);
		await boardClose();
		const move = L.moveTrack(st, {clean: r.first && !r.helped, failed: !r.ok, helpedThenWrong: r.helped && !r.first});
		setTrack();
		L.FEED.emit('practice', {id: ex.id, level: ex.level, first: r.first, track: st.level, pace, ...lastAsk});
		if (move > 0) { await say(C.PRACTICE.up); toast(`עולים למסלול ${TRACKS[st.level]}`); }
		if (move < 0) toast(`ממשיכים במסלול ${TRACKS[st.level]}`);
		if (r.first) { cleanRow++; wrongRow = 0; } else { wrongRow++; cleanRow = 0; }
		if (pace === 'fast' && wrongRow >= 2) { wrongRow = 0; await suggestPace('slow'); }
		if (pace === 'slow' && cleanRow >= 3) { cleanRow = 0; await suggestPace('fast'); }
		st.sections++;
	}
	if (effLevel() >= 3 && (minutes() < 27 || FAST)) await partBonus();
	await cardPick('התרגול הושלם! קלף', st.firstTry >= st.asked * 0.7 ? 1 : 0);
}
async function partBonus() {
	const X = C.CHALLENGE;
	await chapter('סבב בונוס!', 'שלב האתגר', 'הגעתם לרמה המתקדמת');
	await card(`<div class="kick">אתגר</div>${readBtn('xRd')}<h2>${esc(X.title)}</h2><p>${autoMath(X.statement)}</p><div class="data">${X.data.map((d) => `<span>${esc(d)}</span>`).join('')}</div>`, [{label: 'מתחילים ←', v: 1}], {onOpen: (box) => box.querySelector('#xRd').addEventListener('click', () => reader(`<p>${autoMath(X.statement)}</p>${eqHtml(X.data)}`))});
	let good = 0;
	for (const step of X.steps) {
		const r = await ask({...step, data: X.data.join(' · ')}, {skill: step.skill});
		if (r.first) good++;
		await explainSeq(step.explain, 'ההסבר');
	}
	st.bonus = good === X.steps.length;
	if (st.bonus) st.level = 4;
	L.FEED.emit('bonus', {good: st.bonus});
	await cardPick(st.bonus ? 'אתגר נפתר! קלף בונוס' : 'ניסיתם אתגר! קלף בונוס', st.bonus ? 2 : 1);
}
// The final exercise in the notebook (by level), a photo for the teacher, then the full solution
// on the board and a self-check.
async function partFinal() {
	dots(8);
	const lv = effLevel(), F = C.FINAL, V = F.versions[lv];
	await chapter('המשימה המסכמת', 'פותרים במחברת', 'ובסוף מצלמים ומראים למורה');
	await boardSeq([{...F.intro, w: [{h: V.title}, {q: V.q}, ...(F.fig ? [{fig: F.fig}] : []), {sec: 'כותבים במחברת'}, 'עונים על כל סעיף במשפט מלא, עם המילים הנכונות']}]);
	wbLines.querySelectorAll('.now').forEach((e) => e.classList.remove('now'));
	writeNow('עונים על המשימה במחברת: כל סעיף במשפט מלא');
	const sec = await gate(F.min[pace], '✍️ עכשיו פותרים במחברת', 'סיימתי ✓', 'final');
	pop('');
	await playSeq([{...F.photo}], scn.b, {wb: true});
	const sent = await card(`<div class="kick">מראים למורה</div><h2>📷 צלמו את המחברת</h2><p>מה שכתבתם במחברת והמשימה המסכמת, בתמונה ברורה. אחר כך שלחו או הראו למורה.</p><input type="file" accept="image/*" capture="environment" multiple id="ph" style="font-size:16px;margin:8px 0">`,
		[{label: 'צילמתי ✓', v: 1}, {label: 'אראה למורה במחברת', v: 0, alt: true}], {onOpen: (box) => box.querySelector('#ph').addEventListener('change', async (e) => {
			const files = [...e.target.files];
			st.photos = files.length;
			if (files.length && navigator.canShare?.({files})) { try { await navigator.share({files, title: V.title}); } catch {} }
		})});
	if (sent && st.photos) { st.plus += 50; setPlus(50); }
	wbPage('');
	await playSeq([{...F.check, w: [{h: 'הפתרון המלא'}, {q: V.q}, ...(F.fig ? [{fig: F.fig}] : []), ...V.solve]}], scn.b, {wb: true});
	const self = await card(`<div class="kick">בדיקה עצמית</div><h2>כמה יצא לכם נכון?</h2><p>השוו את המחברת לפתרון שעל הלוח, ותקנו בעט בצבע אחר.</p>`,
		[{label: 'הכול נכון ✓', v: 3}, {label: 'רוב הסעיפים', v: 2, alt: true}, {label: 'מעט', v: 1, alt: true}]);
	st.finalSelf = self;
	L.FEED.emit('final', {version: lv, sec, self, photos: st.photos ?? 0});
	st.plus += self * 10; setPlus(self * 10);
	await boardClose();
	await cardPick(self === 3 ? 'משימה מסכמת מושלמת! קלף' : 'המשימה המסכמת הושלמה! קלף', self === 3 ? 1 : 0);
}
async function partSummary() {
	dots(8);
	await boardSeq(C.SUMMARY);
	await boardClose();
}
async function partEnd() {
	dots(10);
	flyTo('mw');
	sfx.fanfare();
	st.rank = Math.min(4, st.level);
	const code = L.achievement(st, C.LESSON.num ?? 0);
	L.FEED.emit('achievement', {code, plus: st.plus, rank: st.rank, stars: L.stars(st), sections: st.sections, copies: st.copies, pace: st.paceLog});
	const strong = Object.entries(C.SKILLS).filter(([k]) => L.know(st, k) >= 0.8).map(([, s]) => s.name);
	const weak = Object.entries(C.SKILLS).filter(([k]) => (st.know[k] ?? 1) < 0.5).map(([, s]) => s.name);
	await card(`<div class="kick">סיימתם!</div><h2>${esc(C.RANKS[st.rank])}</h2><div class="big">${'⭐'.repeat(L.stars(st))}</div>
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
	window.__done = {...st, code, pace};
	if (BOT) return;
	for (;;) {
		const v = await card(`<div class="big">🔭</div><h2>נתראה בשיעור הבא!</h2><p>${esc(C.TEASER.c)}</p><p><b>יוצאים לחצר?</b> קחו אבנים ומקלות, ובנו את מערכת השמש לפי ההוראות של המורה.</p><p>נשאר זמן? אפשר לשחק עוד סיבוב ולהגדיל את הגלקסיה של הכיתה.</p>`, [{label: '⚡ עוד סיבוב במשחק', v: 2}, {label: 'מתחילים מחדש ↻', v: 1, alt: true}]);
		if (v !== 2) break;
		await playGame(4);
	}
	location.reload();
}

// The class game: every right answer's bricks (the class total, all year) raise the class tower.
const COLONY_KEY = `ahub:colony:${C.LESSON.id}`;
let colonyLocal = (() => { try { return Number(localStorage.getItem(COLONY_KEY)) || 0; } catch { return 0; } })();
let ballName = C.COLONY[0].name;
const ballSize = (n) => 3 + 3.6 * Math.log10(1 + n / 40); // 3 at 0, about 11 at the top level (drop.js turns it into rows)
function showColony(n) {
	space.setBall(ballSize(n));
	ballName = [...C.COLONY].reverse().find((c) => c.at <= n)?.name ?? C.COLONY[0].name;
	return C.COLONY.find((c) => c.at > n);
}
const seenQ = new Set();
async function playGame(minutes, skills = null) {
	sceneSet({...scn.b, ball: 1}); showColony(colonyLocal);
	flyTo('ball');
	const r = await runQuest({C: {...C, QUEST: C.QUEST.filter((q) => (!skills || (skills.includes(q.skill) && !q.late)) && (!window.AHUB_QUEST || C.QUEST_ON_SERVER(q.id)))}, L, sfx, minutes, FAST, BOT, seen: seenQ, onColony: (n) => showColony(n)});
	if (!r.online) { colonyLocal = r.colony; try { localStorage.setItem(COLONY_KEY, String(colonyLocal)); } catch {} }
	st.game = {crystals: (st.game?.crystals ?? 0) + r.crystals, earned: (st.game?.earned ?? 0) + r.earned, right: (st.game?.right ?? 0) + r.right, asked: (st.game?.asked ?? 0) + r.asked, rounds: (st.game?.rounds ?? 0) + 1};
	st.plus += r.right * 5; setPlus(r.right * 5);
	return r;
}
async function partGame(round = 2) {
	dots(round === 1 ? 3 : 9);
	const RD = C.GAME.rounds[round];
	sceneSet({...scn.b, space: 1, colony: 0, snow: 0, night: 0, egg: 0, ghost: 0, pair: 0, diver: 0, arrows: 0, chute: 0, ball: 1});
	showColony(colonyLocal);
	await chapter(round === 1 ? 'משחק הקפסולות' : 'משחק הקפסולות · סבב 2', 'הגלקסיה של הכיתה', round === 1 ? 'עונים נכון, פותחים קפסולות, אוספים אנרגיה!' : 'סבב אחרון: מי יוביל את הליגה?');
	if (round === 1) scn.b = await playSeq(C.GAME.intro.map((b, i) => ({...b, shot: i ? undefined : 'ball'})), scn.b);
	else flyTo('ball');
	let r = await playGame(RD.minutes, RD.skills);
	if (r.more && !late()) r = await playGame(2, RD.skills);
	const nxt = C.COLONY.find((c) => c.at > r.colony);
	await playSeq([{...C.GAME.end, shot: 'ball'}], scn.b);
	toast(nxt ? `⚡ הגלקסיה של הכיתה: ${ballName}. הבא: ${nxt.name} (עוד ${nxt.at - r.colony} ⚡)` : '⚡ הגלקסיה של הכיתה בשיא!');
}
// Planning the mission: two design choices at the lab table, then three test drops.
async function partStorm() {
	dots(7);
	sceneSet({...scn.b, space: 1, colony: 0, snow: 0, night: 0, ball: 0, egg: 0, ghost: 0, pair: 0, diver: 0, arrows: 0, chute: 0, kit: 0, moon: 0});
	await chapter('תכנון המשימה', 'איך מגינים על הביצה?', 'בוחרים, ואז בודקים בשלוש הפלות');
	flyTo('lab');
	for (const q of C.STORM) {
		if (q.clip) await playClip(q.clip, q.cc);
		const r = await ask(q, {skill: q.skill});
		L.FEED.emit('practice', {id: q.id, first: r.first, level: 1, track: st.level, pace, ...lastAsk});
	}
	scn.b = await playSeq(C.NIGHT, scn.b);
}

// ---- The run -----------------------------------------------------------------------------------
const ORDER = ['open', 'c1', 'c2', 'g1', 'c3', 'c4', 'c5', 'c6', 'c7', 'g2', 'end'];
// ---- Resume: a student who leaves the lesson comes back to the part they were in ----------------
// Kept on this device per lesson and per signed-in student, with the points and the track so far.
const POS_KEY = (() => { let who = 'guest'; try { who = JSON.parse(localStorage.getItem('ahub:student'))?.id ?? 'guest'; } catch {}
	return `ahub:pos:${location.pathname.split('/l/')[1]?.split('/')[0] || C.LESSON.id}:${who}`; })();
const KEEP = ['pred', 'pstreak', 'predRight', 'game', 'level', 'know', 'plus', 'streak', 'bestStreak', 'cards', 'gift', 'firstTry', 'asked', 'badges', 'misHits', 'path', 'rank', 'section', 'sections', 'helped', 'bonus', 'photos', 'copies', 'paceLog'];
let CURSUB = 0, SEQ = 0, RESUME_BEAT = 0, RESUME_PART = -1; // the beat inside the explanation that is playing now
let CUR = 0, RESUME_SUB = 0; // the part now, and where inside it a returning student continues (once)
function savePos(part, sub = 0, beat = 0) {
	CUR = part; CURSUB = sub; if (!beat) SEQ = 0; if (part !== RESUME_PART) RESUME_BEAT = 0;
	window.AHUB_PLACE = ORDER[part] + (sub ? `·${sub}` : ''); // for the teacher's live screen (feed-bridge pings it)
	if (FAST || BOT) return;
	try { localStorage.setItem(POS_KEY, JSON.stringify({part, sub, beat, at: Date.now(), pace, st: Object.fromEntries(KEEP.filter((k) => k in st).map((k) => [k, st[k]]))})); } catch {}
}
function loadPos() {
	try {
		const p = JSON.parse(localStorage.getItem(POS_KEY));
		return p && (p.part > 0 || p.sub > 0 || p.beat > 0) && p.part < ORDER.length - 1 && Date.now() - p.at < 21 * 864e5 ? p : null;
	} catch { return null; }
}
const clearPos = () => { try { localStorage.removeItem(POS_KEY); } catch {} };
const takeSub = () => { const k = RESUME_SUB; RESUME_SUB = 0; if (k) savePos(CUR, k); return k; };
const SCENE_AT = [0, 1, 2, 3, 3, 4, 5, 6, 7, 7, 7];
async function run() {
	const SAVED = START || FAST || BOT ? null : loadPos();
	const jump = START ?? (SAVED ? ORDER[SAVED.part] : 'open');
	const from = Math.max(0, ORDER.indexOf(jump));
	sceneSet(stateBefore(SCENE_AT[from]));
	if (SAVED) { RESUME_SUB = SAVED.sub ?? 0; RESUME_BEAT = SAVED.beat ?? 0; RESUME_PART = SAVED.part; Object.assign(st, SAVED.st); if (['fast', 'slow', 'normal'].includes(SAVED.pace)) pace = SAVED.pace; }
	
	$('#top').classList.add('on'); $('#pace').classList.add('on'); paintPace(); setTrack(); setPlus(); dots(from);
	if (from === 0 && !SAVED && !NO_ONB && C.ONBOARD.length) await onboarding();
	if (from <= 0) { savePos(0); await partOpening(); }
	if (from <= 1) { savePos(1); await partConcept(C.CONCEPTS[0], 0, 1); }
	if (from <= 2) { savePos(2); await partConcept(C.CONCEPTS[1], 1, 2); }
	if (from <= 3) { savePos(3); await partGame(1); await cardPick('סיימתם סיבוב ראשון! בחרו קלף', (st.game?.right ?? 0) >= 8 ? 1 : 0); await podium('טבלת הכיתה · אמצע הדרך'); }
	if (from <= 4) { savePos(4); await partConcept(C.CONCEPTS[2], 2, 4); }
	if (from <= 5) { savePos(5); await partConcept(C.CONCEPTS[3], 3, 5); }
	if (from <= 6) { savePos(6); await partConcept(C.CONCEPTS[4], 4, 6); }
	if (from <= 7) { savePos(7); await partConcept(C.CONCEPTS[5], 5, 7); }
	if (from <= 8) { savePos(8); await partConcept(C.CONCEPTS[6], 6, 8); }
	if (from <= 9) { savePos(9); await partGame(2); await cardPick('הגעתם עד קצה היקום! בחרו קלף', st.firstTry >= st.asked * 0.7 ? 2 : 1); await podium('טבלת הכיתה · סוף המסע'); }
	clearPos();
	if (C.SUMMARY.length) await partSummary();
	await partEnd();
}
// The build stamp, small on the intro: tells at a glance which version a phone is running.
if (VER) { const v = document.createElement('div'); v.className = 'ver'; v.textContent = `גרסה ${VER}`; $('#intro')?.appendChild(v); }
// A student coming back sees where they will continue, and can start over instead.
{
	const P = START || FAST || BOT ? null : loadPos();
	if (P) {
		$('#start').textContent = 'ממשיכים מאיפה שעצרתי ▶';
		const b = document.createElement('button'); b.type = 'button'; b.className = 'restart'; b.textContent = 'מתחילים מההתחלה ↻';
		b.style.cssText = 'margin-top:10px;background:none;border:0;color:inherit;opacity:.8;text-decoration:underline;font:inherit;cursor:pointer';
		b.onclick = () => { clearPos(); location.reload(); };
		$('#start').after(b);
	}
}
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
const BLOCKERS = ['#top', '#qgraph.on', '#pop.on .in', '#holo.on', '#cap.on .in', '#panel.on', '#ctrl.on', '#tap.on'];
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
		const free = l.ax === '0%' ? l.sx : l.ax === '-100%' ? l.sx - wl : l.sx - wl / 2;
		// A label whose object is on the screen is never cut by the screen's edge.
		const left = l.sx > -10 && l.sx < innerWidth + 10 ? Math.max(6, Math.min(innerWidth - wl - 6, free)) : free;
		let spot = null;
		for (const dy of [0, -14, 14, -28, 28, -42, 42, -56, 56, -70, 70, -90, 90, -115, 115, -140, 140]) {
			const r = {l: left, r: left + wl, t: l.sy - hl / 2 + dy, b: l.sy + hl / 2 + dy};
			if (r.t < 0 || r.b > innerHeight) continue;
			if (!hit(r)) { spot = {r, dy}; break; }
		}
		if (!spot) { l.el.style.visibility = 'hidden'; continue; }
		if (spot.dy || left !== free) l.el.style.transform += ` translate(${left - free}px, ${spot.dy}px)`;
		taken.push({left: spot.r.l, right: spot.r.r, top: spot.r.t, bottom: spot.r.b});
	}
}

// ---- Frame loop ----------------------------------------------------------------------------------
let last = performance.now(), fpsT = 0, fpsN = 0, wbT = 0;
applyView();
function frame(now) {
	requestAnimationFrame(frame);
	const dt = Math.min(0.05, (now - last) / 1000); last = now;
	const t = now / 1000;
	// scene transition
	if (scn.k < 1) { scn.k = Math.min(1, scn.k + dt / scn.dur); if (scn.k >= 1) { const d = scn.done; scn.done = null; d?.(); } }
	const s = blendState(scn.a, scn.b, ease(scn.k));


	scn.s = s;
	wire.update(s, t, dt);
	space.update(s, t, dt);
	// On the drop field: its own fog and no night dimming (black on the Moon stage).
	space.camPos = cam.pos; space.shotName = cam.shot;
	const inSpace = cam.pos.distanceTo(SPACE_O) < 700;
	scene.fog.density = inSpace ? 0.0003 : 0.012;
	scene.fog.color.copy(inSpace ? space.fogColor : HANGAR_FOG);
	S.sky.visible = !inSpace;
	renderer.toneMappingExposure = inSpace ? 1 : 1 - 0.42 * clamp(s.night);
	// Mia talks with her hands when the camera is on her
	mia.pose?.({reach: cam.shot === 'holo' || cam.shot === 'board' ? 0.25 + 0.15 * Math.sin(t * 2.6) : 0.05});
	kids.forEach((k, i) => { k.root.rotation.z = Math.sin(t * 1.3 + i) * 0.02; });
	// camera
	cam.drive?.(dt);
	cam.yaw += (cam.yawT - cam.yaw) * Math.min(1, dt * 6); cam.pitch += (cam.pitchT - cam.pitch) * Math.min(1, dt * 6);
	if (!drag) { cam.yawT *= 0.985; cam.pitchT *= 0.985; }
	if (film.on && !drag) cam.yawT = 0.1 * Math.sin(t * 0.09); // the film camera drifts slowly
	camera.position.copy(cam.pos);
	// Portrait phones see a narrow slice: wide hangar shots move closer so the capacitor stays big.
	if (innerWidth < innerHeight) {
		const dist = cam.pos.distanceTo(cam.look);
		const WIDE = {moon: 1.75, sun: 1.5, solar: 1.45, year: 2.05, mw: 1.3, mwEdge: 1.4, local: 1.45, andro: 1, web: 1.45, home: 1.35, inner: 1.2, ball: 1.1, modelFar: 1.05, yard: 1.5, yardIn: 1.5, yardMid: 1.4, yardFar: 1.1}[cam.shot];
		if (WIDE) camera.position.lerpVectors(cam.look, cam.pos, WIDE);
	}
	camera.position.x += Math.sin(t * 0.37) * 0.04; camera.position.y += Math.sin(t * 0.53) * 0.03;
	camera.lookAt(cam.look);
	camera.rotateY(cam.yaw); camera.rotateX(-cam.pitch);
	// view offset follows the panel
	view.sx += (view.tx - view.sx) * Math.min(1, dt * 7); view.sy += (view.ty - view.sy) * Math.min(1, dt * 7);
	if (Math.abs(view.tx - view.sx) > 0.5 || Math.abs(view.ty - view.sy) > 0.5 || view.sx || view.sy) applyView();
	// labels
	const inHangar = cam.shot !== 'holo' && cam.shot !== 'wall' && cam.shot !== 'board' && cam.shot !== 'boardWide' && !WB.open;
	const near = (...shots) => inHangar && shots.includes(cam.shot);
	const sp = inSpace && !WB.open && cam.shot !== 'holo' && cam.shot !== 'board' && cam.shot !== 'boardWide';
	const on = (k, show, html) => SL[k].show(sp && show).at(space.at(k)).html(html);
	const v = space.v ?? s;
	const st_ = (...shots) => shots.includes(cam.shot);
	const T = space.T, f0 = !film.on, B = (x) => `<b>${x}</b>`, N = (x) => `<bdi dir="ltr">${x}</bdi>`, k01 = (x, d) => clamp(x / d);
	on('earthH', st_('home') && f0, B('כדור הארץ'));
	on('laps', st_('home') && f0 && T.lap < 40, B(`${N((7.5 * k01(T.lap, 1)).toFixed(1))} הקפות · ${N(k01(T.lap, 1).toFixed(2))} שניות`));
	on('earthM', st_('moon') && f0, B('כדור הארץ')); on('moonM', st_('moon') && f0, B('הירח'));
	on('moonD', st_('moon') && f0, B(T.mpulse < 90 ? `האור: ${N(Math.min(1.28, T.mpulse).toFixed(2))} שניות` : `${N('384,000')} ק״מ`));
	on('starN', st_('sun') && f0, B('השמש')); on('earthT', st_('sun') && f0, B('כדור הארץ'));
	{ const q = Math.round(500 * k01(T.spulse, 8.33)); on('clock', st_('sun') && f0, B(T.spulse < 90 ? `השעון: ${N(`${Math.floor(q / 60)}:${String(q % 60).padStart(2, '0')}`)} דקות` : `${N('150,000,000')} ק״מ`)); }
	on('sunSol', st_('solar', 'inner') && f0, B('השמש'));
	const PN = {mercury: 'כוכב חמה', venus: 'נוגה', earth: 'כדור הארץ', mars: 'מאדים', jupiter: 'צדק', saturn: 'שבתאי', uranus: 'אוראנוס', neptune: 'נפטון'};
	const inn = ['mercury', 'venus', 'earth', 'mars'];
	for (const [k, n] of Object.entries(PN)) on(k, f0 && v.names > 0.5 && (st_('inner') ? inn.includes(k) : st_('solar', 'outer') && (v.belt > 0.4 ? !inn.includes(k) : true)), B(n));
	on('belt', st_('solar') && f0 && v.belt > 0.5 && v.names > 0.5, B('חגורת האסטרואידים'));
	on('foot', st_('model', 'modelEarth', 'modelFar') && f0, B('השמש: כדורגל'));
	const MM = {mercury: 9, venus: 17, earth: 24, mars: 36, jupiter: 123, saturn: 226, uranus: 454, neptune: 711};
	for (const [k, m] of Object.entries(MM)) on('m_' + k, f0 && (st_('modelEarth') ? k === 'earth' || k === 'mars' : st_('modelFar') && !inn.includes(k)), B(`${PN[k]}: ${N(m)} מטר`));
	const YD = {mercury: '40 ס״מ', venus: '70 ס״מ', earth: 'מטר', mars: 'מטר וחצי', jupiter: `${N('5.2')} מטר`, saturn: `${N('9.6')} מטר`, uranus: `${N('19.2')} מטר`, neptune: `${N('30')} מטר`};
	on('yd_sun', st_('yard', 'yardIn', 'yardMid', 'yardFar') && f0, B('השמש'));
	for (const [k, d] of Object.entries(YD)) on('yd_' + k, f0 && (inn.includes(k) ? st_('yardIn') : k === 'jupiter' ? st_('yard', 'yardMid', 'yardFar') : st_('yard', 'yardFar')), B((scn.b.ystage ?? 0) >= ({jupiter: 1, saturn: 2, uranus: 2, neptune: 3}[k] ?? 0) ? `${PN[k]}: ${d}` : PN[k]));
	on('yd_belt', st_('yardMid') && f0, B('חגורת האסטרואידים'));
	{ const q = Math.round(500 * k01(T.ylight, 8.33)); on('ydClock', st_('yardIn') && f0 && T.ylight < 90, B(`האור: ${N(`${Math.floor(q / 60)}:${String(q % 60).padStart(2, '0')}`)} דקות`)); }
	on('ySun', st_('year') && f0, B('השמש שלנו')); on('prox', st_('year') && f0, B(`פרוקסימה קנטאורי`));
	on('voy', st_('voyager') && f0, B(`וויאג׳ר 1: יום אור אחד`)); on('ySunN', st_('voyager') && f0, B('השמש'));
	on('yClock', st_('year') && f0 && T.ypulse < 90, B(`${N((4.24 * k01(T.ypulse, 6)).toFixed(1))} שנים`));
	for (const i of [1, 2, 3]) on('y' + i, st_('year') && f0 && scn.b.ypulse > 0, B(i === 1 ? 'שנת אור אחת' : `${N(i)} שנות אור`));
	on('here', st_('mw', 'mwHere') && v.here > 0.5 && f0, B('אנחנו כאן'));
	on('mwClock', st_('mw') && f0 && T.cross < 90, B(`${N((Math.round(k01(T.cross, 7) * 100) * 1000).toLocaleString('en'))} שנים`));
	on('mwL', st_('andro', 'local') && f0, B('שביל החלב')); on('andro', st_('andro', 'local') && f0, B('אנדרומדה'));
	on('aClock', st_('local') && f0, B(T.apulse < 90 ? `${N((2.5 * k01(T.apulse, 7)).toFixed(1))} מיליון שנים` : `${N('2.5')} מיליון שנות אור`));
	on('us', st_('web', 'webIn') && f0, B('אנחנו')); on('webL', st_('web') && f0, B(`${N('93')} מיליארד שנות אור`));
	on('ball', st_('ball') && v.ball > 0.5, `<b>⚡ ${esc(ballName)}</b>`);
	nameLbls.forEach((l, i) => l.at(kids[i].root.position.clone().add(new THREE.Vector3(0, 1.95, 0))));
	const w = innerWidth, h = innerHeight;
	for (const l of [...allLabels]) l.place(camera, w, h, view.sy / 2);
	declutter();
	nameLbls.forEach((l) => l.el.classList.toggle('on', l.shown && !inSpace)); // the kids stay in the hangar
	if (WB.open && now - wbT > 250) { wbT = now; wbLayout(); }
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
window.__lesson = {st, scn, S, cam, C, flyTo, sceneSet, predict, reveal, podium, WB, boardSeq, boardClose, voice: VOICE_EL, get pace() { return pace; }, wbAdd, wbPage, boardOpen, wbReader};
