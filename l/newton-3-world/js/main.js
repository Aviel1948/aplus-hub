// A⁺-Hub · Newton's third law, as a world the student walks through.
// Five stations, each: arrive → predict → feel it (the student acts) → slow-motion replay with the
// force pair drawn to scale → one question aimed at a known misconception (M1–M4, docs/PHYSICS.md).
// All motion is closed-form from the shared units/phys.mjs (copied here by scripts/build-world.mjs).
import * as THREE from 'three';
import {createWorld, buildProps, createSpace, PLACES, glowTexture, WATER_Y} from './world.js?v=1614-1500';
import {makePerson, makeFPArms, Arrow3D, Label} from './actors.js?v=1614-1500';
import {sfx} from './audio.js?v=1614-1500';
import {pushOff, pushOffStop, fly as flyMotion, G} from './phys.js?v=1614-1500';

// The class feed: the same events as every A⁺-Hub lesson (docs/app/FOR-ROI.md). It stays on this
// device and reaches a class board in the same browser; on the site, app/js/feed-bridge.js fills in
// send() and the events reach the teacher's screens. phase: 0 opening, 2 the stations, 6 the end.
const FEED = (() => {
	const KEY = 'ahub:feed';
	const ch = 'BroadcastChannel' in window ? new BroadcastChannel('ahub-class') : null;
	let who = '';
	try { who = localStorage.getItem('ahub:nick') ?? ''; } catch {}
	return {
		phase: 0,
		emit(type, payload = {}) {
			const e = {type, lesson: 'newton-3-world', num: 10, who: who || null, t: Date.now(), step: this.phase, ...payload};
			try { const a = JSON.parse(localStorage.getItem(KEY) ?? '[]'); a.push(e); localStorage.setItem(KEY, JSON.stringify(a.slice(-300))); } catch {}
			try { ch?.postMessage(e); } catch {}
			this.send(e);
		},
		send() {},
	};
})();
window.AHUB_FEED = FEED;

const $ = (s) => document.querySelector(s);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const N = (v) => `<span class="num">${v}</span>`;

// --- Quality: phones get fewer blades and a smaller shadow map; the frame rate adjusts it live.
const mobile = matchMedia('(pointer:coarse)').matches || /Mobi|Android|iPhone|iPad/.test(navigator.userAgent);
const Q = mobile
	? {dprMax: Math.min(devicePixelRatio, 2), dpr: Math.min(devicePixelRatio, 1.5), shadows: true, shadowSize: 1024, grass: 24000, grassFar: 30, trees: 42, motes: 120, terrainSeg: 160}
	: {dprMax: Math.min(devicePixelRatio, 2), dpr: Math.min(devicePixelRatio, 2), shadows: true, shadowSize: 2048, grass: 70000, grassFar: 48, trees: 75, motes: 260, terrainSeg: 256};

const canvas = $('#stage');
let renderer;
try {
	renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
} catch (e) {
	document.body.insertAdjacentHTML('beforeend', '<div id="nogl">הדפדפן הזה לא מצליח להציג תלת-ממד. נסו בכרום או בספארי מעודכנים.</div>');
	throw e;
}
renderer.setPixelRatio(Q.dpr);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.62;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = Q.shadows;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const W = createWorld(renderer, Q);
const props = buildProps(W.scene, Q);
const SPACE = createSpace();
let active = W.scene;

const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.05, 6000);
W.scene.add(camera);
const fp = makeFPArms(camera);

// --- People -----------------------------------------------------------------------------------
const me = makePerson({H: 1.62, shirt: 0x2b6cb0, pants: 0x30343c, skates: true, skin: 0xd9a07a, shirtLogo: 0xffc23d});
me.root.visible = false; W.scene.add(me.root);
const kid = makePerson({H: 1.5, shirt: 0xff7a2e, pants: 0x274060, hair: 0x6a3d1e, skates: true, skin: 0xf0c09a});
const coach = makePerson({H: 1.86, shirt: 0x1f2937, pants: 0x3a4250, hair: 0x111111, skates: true, skin: 0xa8714f, shirtLogo: 0x38d1c4});
W.scene.add(kid.root, coach.root);
const jumper = makePerson({H: 1.62, shirt: 0x2b6cb0, pants: 0x30343c, skin: 0xd9a07a});
jumper.root.visible = false; W.scene.add(jumper.root);

// --- Arrows and labels ------------------------------------------------------------------------
const labels = $('#labels');
const arrows = [];
const mkArrow = (color) => { const a = new Arrow3D(color); W.scene.add(a.group); arrows.push(a); return a; };
const allLabels = [];
const mkLabel = (html, cls) => { const l = new Label(labels, html, cls); allLabels.push(l); return l; };
const hideAll = () => { for (const a of arrows) a.opacity(0); for (const l of allLabels) l.show(false); };

// --- Camera: one driver decides where it is and where it looks, every frame --------------------
const cam = {pos: V(-40, 38, -70), look: V(0, 0, 6), drive: null, yaw: 0, pitch: 0, yawT: 0, pitchT: 0, shake: 0, hand: 0.6};
function shot(pos, look) { cam.drive = null; cam.pos.copy(pos); cam.look.copy(look); }
function flyTo(pos, look, dur = 2.5, {arc = 0, fn = ease} = {}) {
	const p0 = cam.pos.clone(), l0 = cam.look.clone(), p1 = pos.clone(), l1 = look.clone();
	let t = 0;
	return new Promise((res) => {
		cam.drive = (dt) => {
			t += dt / dur;
			const k = fn(clamp(t));
			cam.pos.lerpVectors(p0, p1, k); cam.pos.y += Math.sin(Math.PI * k) * arc;
			cam.look.lerpVectors(l0, l1, k);
			if (t >= 1) { cam.drive = null; res(); }
		};
	});
}
function follow(fn) { cam.drive = fn; }

// --- The view: the panel never covers the scene, the scene moves aside -------------------------
const view = {sx: 0, sy: 0, tx: 0, ty: 0};
function baseFov(aspect) {
	const h = THREE.MathUtils.degToRad(aspect < 1 ? 78 : 72);
	return clamp(THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(h / 2) / aspect)), 44, 80);
}
function applyView() {
	const w = innerWidth, h = innerHeight;
	renderer.setSize(w, h, false);
	const fw = w + view.sx, fh = h + view.sy;
	camera.aspect = fw / fh;
	const f = baseFov(w / h);
	camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f) / 2) * fh / h));
	if (view.sx || view.sy) camera.setViewOffset(fw, fh, view.sx, view.sy, w, h); else camera.clearViewOffset();
	camera.updateProjectionMatrix();
}
addEventListener('resize', () => { panelShift(); applyView(); });
const landscape = () => innerWidth > innerHeight && innerWidth >= 700;
function panelShift() {
	const p = $('#panel');
	if (!p.classList.contains('on')) { view.tx = 0; view.ty = 0; return; }
	if (landscape()) { view.tx = p.offsetWidth + 14; view.ty = 0; } else { view.tx = 0; view.ty = Math.min(p.offsetHeight, innerHeight * 0.62); }
}

// --- Look around by dragging (it eases back on release) ----------------------------------------
let dragging = null;
canvas.addEventListener('pointerdown', (e) => { dragging = {x: e.clientX, y: e.clientY, yaw: cam.yawT, pitch: cam.pitchT}; $('#hint').classList.remove('on'); });
addEventListener('pointermove', (e) => {
	if (!dragging) return;
	const k = 2.4 / Math.max(innerWidth, 500);
	cam.yawT = clamp(dragging.yaw + (e.clientX - dragging.x) * k, -0.75, 0.75);
	cam.pitchT = clamp(dragging.pitch + (e.clientY - dragging.y) * k, -0.4, 0.4);
});
addEventListener('pointerup', () => { dragging = null; });
addEventListener('pointercancel', () => { dragging = null; });

// --- Simulation clock with slow motion ---------------------------------------------------------
let simJob = null;
function sim(dur, step, {speed = () => 1} = {}) {
	return new Promise((res) => {
		let t = 0;
		step(0);
		simJob = (dt) => {
			t = Math.min(dur, t + dt * speed(t));
			step(t);
			if (t >= dur) { simJob = null; res(); }
		};
	});
}
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));

// --- UI: captions, the main button, the question panel -----------------------------------------
const capEl = $('#cap'), capIn = $('#cap .in');
let capSkip = null;
capEl.addEventListener('click', () => capSkip?.());
// say: one sentence on screen, word by word. *word* is highlighted.
async function say(text, {hold = null} = {}) {
	const words = text.split(' ');
	capIn.innerHTML = words.map((w) => {
		const hl = /^\*.*\*[.,:!?]?$/.test(w);
		return `<span class="w${hl ? ' hl' : ''}">${w.replace(/\*/g, '')}</span>`;
	}).join(' ');
	capEl.classList.add('on');
	const spans = [...capIn.querySelectorAll('.w')];
	const FAST = new URLSearchParams(location.search).has('fast');
	const per = FAST ? 0.02 : 0.2, read = FAST ? 0.5 : hold ?? Math.max(2.2, words.length * 0.36 + 1.3);
	let skipped = false;
	const done = new Promise((r) => { capSkip = () => { skipped = true; r(); }; setTimeout(r, read * 1000); });
	spans.forEach((s, i) => setTimeout(() => s.classList.add('s'), i * per * 1000));
	await done;
	capSkip = null;
	if (skipped) spans.forEach((s) => s.classList.add('s'));
	capEl.classList.remove('on');
	await wait(0.28);
}
function instr(t) { $('#instr').textContent = t; }
function button(label, {pulse = true, instruction} = {}) {
	const b = $('#main');
	if (instruction) instr(instruction);
	b.innerHTML = label;
	b.classList.add('on'); b.classList.toggle('pulse', pulse);
	return new Promise((res) => {
		b.onclick = () => { sfx.click(); b.onclick = null; b.classList.remove('on', 'pulse'); res(); };
	});
}

let score = 0, asked = 0;
function setStars() { $('#stars').innerHTML = `★ ${N(score)}`; }
function shuffle(a, seed) { const r = [...a]; let s = seed; for (let i = r.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor((s / 233280) * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }

// ask: the question is always written above the answers. predict=true has no right or wrong.
// q = {text, options: [{t, ok?, fb}], hint, explain, predict?}
function ask(q, seed = 1) {
	const panel = $('#panel'), opts = $('#opts'), fb = $('#fb'), go = $('#panelGo'), idk = $('#idk');
	panel.querySelector('.tag').textContent = q.predict ? '🔮 מה לדעתכם יקרה?' : '❓ שאלה';
	panel.querySelector('.tag').classList.toggle('pred', !!q.predict);
	$('#q').textContent = q.text;
	fb.className = ''; fb.innerHTML = ''; go.classList.remove('on');
	const list = q.fixed ? q.options : shuffle(q.options, seed);
	opts.innerHTML = '';
	const letters = ['א', 'ב', 'ג', 'ד'];
	list.forEach((o, i) => {
		const b = document.createElement('button');
		b.className = 'opt';
		b.innerHTML = `<b>${letters[i]}</b><span>${o.t}</span>`;
		b.dataset.i = i;
		opts.appendChild(b);
	});
	idk.style.display = q.predict ? 'none' : '';
	panel.classList.add('on');
	instr(q.predict ? 'בחרו מה לדעתכם יקרה' : 'בחרו תשובה');
	sfx.pop();
	requestAnimationFrame(() => requestAnimationFrame(panelShift));
	let tries = 0, usedIdk = false, firstPick = null;
	const shown = performance.now();
	return new Promise((res) => {
		const finish = (result) => {
			// One event per question: first try right or not, the time to the first answer, the mistake tag.
			if (!q.predict) FEED.emit('concept', {first: !!result.first, right: !!result.correct, ms: Math.round((firstPick?.ms ?? performance.now() - shown)), ...(firstPick && !firstPick.o.ok && firstPick.o.mis ? {mis: firstPick.o.mis} : {}), ...(q.skill ? {skill: q.skill} : {})});
			go.classList.add('on'); go.focus?.();
			instr('לחצו "המשך"');
			go.onclick = () => { sfx.click(); go.onclick = null; panel.classList.remove('on'); panelShift(); res(result); };
			if (result.correct && !q.predict) setTimeout(() => go.onclick?.(), 2600);
		};
		const lock = () => opts.querySelectorAll('.opt').forEach((b) => (b.disabled = true));
		idk.onclick = () => {
			sfx.click();
			if (!usedIdk) { usedIdk = true; tries++; fb.className = 'on hint'; fb.innerHTML = '💡 ' + q.hint; return; }
		};
		opts.onclick = (e) => {
			const b = e.target.closest('.opt');
			if (!b || b.disabled) return;
			const o = list[+b.dataset.i];
			firstPick ??= {o, ms: performance.now() - shown};
			if (q.predict) {
				sfx.click(); lock(); b.classList.add('picked'); idk.style.display = 'none';
				fb.className = 'on hint'; fb.innerHTML = '👀 נשמר. עכשיו בואו נבדוק מה קורה באמת.';
				finish({choice: o, correct: !!o.ok});
				return;
			}
			tries++;
			if (o.ok) {
				lock(); b.classList.add('ok'); sfx.good();
				const first = tries === 1 && !usedIdk;
				if (first) { score++; setStars(); }
				fb.className = 'on ok'; fb.innerHTML = (first ? '⭐ ' : '✅ ') + (o.fb || 'נכון!') + (q.explain ? '<br>' + q.explain : '');
				idk.style.display = 'none';
				finish({choice: o, correct: true, first});
			} else if (tries < 2) {
				b.classList.add('bad'); b.disabled = true; sfx.soft();
				fb.className = 'on bad'; fb.innerHTML = '🤔 ' + o.fb + '<br><b>נסו שוב.</b>';
			} else {
				lock(); b.classList.add('bad'); sfx.soft();
				const right = [...opts.children].find((x) => list[+x.dataset.i].ok);
				right?.classList.add('ok');
				fb.className = 'on bad'; fb.innerHTML = '🤔 ' + o.fb + '<br><b>התשובה הנכונה מסומנת בירוק.</b> ' + (q.explain || '');
				idk.style.display = 'none';
				finish({choice: o, correct: false});
			}
		};
	}).finally(() => { asked += q.predict ? 0 : 1; });
}

function card(el, html) { el.innerHTML = html; el.classList.add('on'); }
function uncard(el) { el.classList.remove('on'); }
async function chapter(k, t) {
	const c = $('#chapter');
	c.querySelector('.k').textContent = k; c.querySelector('.t').textContent = t;
	c.classList.add('on'); sfx.whoosh(1.4);
	await wait(2.2);
	c.classList.remove('on');
	await wait(0.4);
}
function dots(i) { [...$('#dots').children].forEach((d, j) => { d.className = j < i ? 'done' : j === i ? 'now' : ''; }); }
const replay = (on) => { $('#replay').classList.toggle('on', on); $('#letterbox').classList.toggle('on', on); };
async function flash(inS = 0.4, outS = 0.8, mid = null) {
	const f = $('#flash');
	f.style.transition = `opacity ${inS}s`; f.style.opacity = 1;
	await wait(inS);
	mid?.();
	f.style.transition = `opacity ${outS}s`; f.style.opacity = 0;
	await wait(outS * 0.6);
}
async function countdown() {
	for (const n of ['3', '2', '1']) { $('#count').innerHTML = `<span>${n}</span>`; sfx.click(); await wait(0.85); }
	$('#count').innerHTML = '';
}

// --- Ripples on the water (station 3) ----------------------------------------------------------
const ripples = [];
const rippleMat = new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false});
function ripple(x, z, size = 1) {
	const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), rippleMat.clone());
	m.position.set(x, WATER_Y + 0.02, z); m.userData = {t: 0, size};
	W.scene.add(m); ripples.push(m);
}

// --- Water jet (station 4) ----------------------------------------------------------------------
const JET = 700;
const jet = (() => {
	const g = new THREE.BufferGeometry();
	const p = new Float32Array(JET * 3), v = new Float32Array(JET * 3), life = new Float32Array(JET), grav = new Float32Array(JET);
	g.setAttribute('position', new THREE.BufferAttribute(p, 3));
	const mat = new THREE.PointsMaterial({map: glowTexture('rgba(220,240,255,1)', 'rgba(150,200,255,0)'), size: 0.12, transparent: true, depthWrite: false, opacity: 0.95});
	const pts = new THREE.Points(g, mat);
	pts.frustumCulled = false;
	W.scene.add(pts);
	let next = 0;
	return {
		pts, p, v, life,
		frozen: false,
		emit(origin, n, {vy = -9, spread = 1.6, t = 0.7} = {}) {
			for (let i = 0; i < n; i++) {
				const k = next++ % JET;
				p.set([origin.x + (Math.random() - 0.5) * 0.02, origin.y, origin.z + (Math.random() - 0.5) * 0.02], k * 3);
				v.set([(Math.random() - 0.5) * spread, vy - Math.random() * 5 * (vy < -2 ? 1 : 0.1), (Math.random() - 0.5) * spread], k * 3);
				life[k] = t; grav[k] = t > 1 ? 0.03 : 1;
			}
		},
		step(dt) {
			if (this.frozen) return;
			for (let k = 0; k < JET; k++) {
				if (life[k] <= 0) { p[k * 3 + 1] = -99; continue; }
				life[k] -= dt;
				v[k * 3 + 1] -= G * grav[k] * dt;
				p[k * 3] += v[k * 3] * dt; p[k * 3 + 1] += v[k * 3 + 1] * dt; p[k * 3 + 2] += v[k * 3 + 2] * dt;
				if (p[k * 3 + 1] < 0.02) { p[k * 3 + 1] = 0.02; v[k * 3 + 1] *= -0.25; v[k * 3] *= 2.2; v[k * 3 + 2] *= 2.2; }
			}
			g.attributes.position.needsUpdate = true;
		},
		clear() { life.fill(0); },
	};
})();
let jetOn = null; // function returning the nozzle position, while the jet runs
let trailOn = null; // a mist trail behind the rocket

// --- The frame loop -----------------------------------------------------------------------------
const clock = new THREE.Clock();
let time = 0, fpsAcc = 0, fpsN = 0, fpsT = 0;
const tmpL = V(0, 0, 0);
function frame() {
	const dt = Math.min(0.05, clock.getDelta());
	time += dt;
	// frame-rate guard: lower the resolution on a slow phone, raise it again when there is room
	fpsAcc += dt; fpsN++;
	if (fpsAcc > 2) {
		const fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0;
		if (fps < 42 && Q.dpr > 0.8) { Q.dpr = Math.max(0.8, Q.dpr - 0.2); renderer.setPixelRatio(Q.dpr); applyView(); }
		else if (fps > 58 && Q.dpr < Q.dprMax) { Q.dpr = Math.min(Q.dprMax, Q.dpr + 0.1); renderer.setPixelRatio(Q.dpr); applyView(); }
	}
	if (cam.drive) cam.drive(dt);
	simJob?.(dt);
	if (jetOn) jet.emit(jetOn(), 12);
	if (trailOn) jet.emit(trailOn(), 2, {vy: -0.3, spread: 0.3, t: 2.2});
	jet.step(dt);
	for (let i = ripples.length - 1; i >= 0; i--) {
		const r = ripples[i]; r.userData.t += dt;
		const s = 0.2 + r.userData.t * 1.6 * r.userData.size;
		r.scale.setScalar(s); r.material.opacity = Math.max(0, 0.45 - r.userData.t * 0.18);
		if (r.material.opacity <= 0) { W.scene.remove(r); ripples.splice(i, 1); }
	}
	// panel slide, eased
	view.sx += (view.tx - view.sx) * Math.min(1, dt * 7);
	view.sy += (view.ty - view.sy) * Math.min(1, dt * 7);
	if (Math.abs(view.sx - view.tx) > 0.5 || Math.abs(view.sy - view.ty) > 0.5) applyView();
	else if (view.sx !== view.tx || view.sy !== view.ty) { view.sx = view.tx; view.sy = view.ty; applyView(); }
	// the camera: driver + a little hand-held life + the student's own look-around
	if (!dragging) { cam.yawT *= 1 - Math.min(1, dt * 1.2); cam.pitchT *= 1 - Math.min(1, dt * 1.2); }
	cam.yaw += (cam.yawT - cam.yaw) * Math.min(1, dt * 8);
	cam.pitch += (cam.pitchT - cam.pitch) * Math.min(1, dt * 8);
	camera.position.copy(cam.pos);
	const hh = cam.hand;
	tmpL.copy(cam.look).add(V(Math.sin(time * 0.7) * 0.012 * hh, Math.sin(time * 1.1) * 0.01 * hh, 0));
	if (cam.shake > 0) { tmpL.x += (Math.random() - 0.5) * cam.shake; tmpL.y += (Math.random() - 0.5) * cam.shake; cam.shake *= 0.9; if (cam.shake < 0.001) cam.shake = 0; }
	camera.lookAt(tmpL);
	camera.rotateY(-cam.yaw); camera.rotateX(-cam.pitch);
	W.update(time, camera);
	SPACE.update(time);
	if (active === W.scene) W.setShadowFocus(V(cam.look.x, 0, cam.look.z));
	camera.updateMatrixWorld();
	for (const l of allLabels) l.place(camera, innerWidth, innerHeight);
	renderer.render(active, camera);
	requestAnimationFrame(frame);
}

// --- Station 1: the wall ------------------------------------------------------------------------
const WALL_FACE = PLACES.wall.x - 0.225;
async function stationWall() {
	dots(0);
	const z = PLACES.wall.z, x0 = WALL_FACE - 0.6, xFar = WALL_FACE - 3.6, eye = 1.62;
	await flyTo(V(x0 - 3, 2.6, z + 3), V(WALL_FACE, 1.4, z), 2.6, {arc: 1});
	await chapter('תחנה 1', 'הקיר');
	await flyTo(V(xFar, eye, z), V(WALL_FACE + 1, 1.25, z), 1.6);
	cam.hand = 1;
	follow(() => { fp.set(0.12, time); });
	await say('אתם עומדים על *גלגיליות*, מול קיר.');
	await say('עוד רגע תגלגלו אליו ותדחפו אותו חזק, בשתי הידיים.');
	const pred = await ask({predict: true, text: 'מה יקרה לכם כשתדחפו את הקיר?', options: [
		{t: 'אזוז אחורה, הרחק מהקיר', ok: true}, {t: 'לא אזוז בכלל, כי הקיר לא זז'}, {t: 'אזוז קדימה, לכיוון הקיר'}]}, 3);
	await button('👐 דחפו את הקיר!', {instruction: 'לחצו כדי לדחוף'});
	cam.drive = null;
	// roll up to the wall (1 s), then the push: F = 150 N for 0.5 s on a 50 kg student;
	// the wall does not move (its mass is huge). The glide after it is phys.pushOff with friction.
	const M = {mA: 50, mB: 1e9, F: 150, tc: 0.5, mu: 0.03};
	const A = 1.6, R0 = 0.25; // approach time, reach time
	let rolled = false;
	sfx.roll(1.8);
	await sim(A + 5.4, (T) => {
		if (T < A) {
			const k = T / A, e = k * k * (3 - 2 * k);
			fp.set(0.12 + 0.5 * clamp((k - 0.5) * 2), time);
			cam.pos.set(xFar + (x0 - xFar) * e, eye + Math.sin(k * Math.PI * 3) * 0.008, z);
			cam.look.set(WALL_FACE + 1, 1.25 - 0.05 * e, z);
			return;
		}
		const t = T - A;
		const reach = clamp(t / R0);
		const s = pushOff(M, Math.max(0, t - R0));
		fp.set(t < 1.1 ? 0.62 + 0.38 * easeOut(reach) : Math.max(0.12, 1 - (t - 1.1) * 0.8), time, t > R0 && t < R0 + 0.5 ? 1 : 0);
		cam.pos.set(x0 + s.dA, eye, z);
		cam.look.set(WALL_FACE + 1 + s.dA * 0.3, 1.2, z);
		if (t > R0 && !rolled) { rolled = true; sfx.thud(1); sfx.roll(4.5); cam.shake = 0.03; }
	}, {speed: (T) => (T > A + 0.15 && T < A + 0.8 ? 0.4 : 1)});
	cam.drive = null;
	fp.set(0.1, time);
	await say(pred.correct ? 'בדיוק כמו שניבאתם: *זזתם אחורה!*' : 'ניבאתם אחרת, אבל *זזתם אחורה!*');
	await say('רגע… רק הקיר נגע בכם. *מי דחף אתכם?*');
	// replay, seen from the side, with the force pair (one colour, equal length)
	fp.set(0);
	me.root.visible = true; me.root.rotation.y = Math.PI / 2;
	const side = V(x0 - 0.9, 1.25, z + 4.2);
	await flash(0.25, 0.5, () => { shot(side, V(x0 - 0.6, 1.0, z)); replay(true); });
	const pair = 0xff8a1f, k = 0.008; // metres per newton
	const aWall = mkArrow(pair), aMe = mkArrow(pair);
	const lWall = mkLabel(`<span class="sw" style="background:#ff8a1f"></span>הידיים דוחפות את הקיר · ${N('150 N')}`);
	const lMe = mkLabel(`<span class="sw" style="background:#ff8a1f"></span>הקיר דוחף אתכם · ${N('?')}`);
	await sim(4.2, (t) => {
		const s = pushOff(M, Math.max(0, t - 0.25));
		me.root.position.set(x0 + 0.62 * 0 + s.dA - 0.0, 0, z);
		me.root.position.x = WALL_FACE - 0.5 + s.dA;
		me.pose({reach: t < 0.25 ? t / 0.25 : t < 0.95 ? 1 : Math.max(0, 1 - (t - 0.95) * 2), lean: t < 0.75 ? 0.08 : 0});
		const on = t > 0.25 && t < 0.75 ? 1 : t >= 0.75 ? Math.max(0, 1 - (t - 0.75) * 0.5) : 0;
		const h = V(WALL_FACE, 1.28, z);
		aWall.set(h.clone().add(V(0, 0.12, 0)), V(1, 0, 0), 150 * k).opacity(on);
		aMe.set(me.handsPoint().setY(1.12).add(V(0.02, 0, 0)), V(-1, 0, 0), 150 * k).opacity(on);
		lWall.at(aWall.tip, 0, -26).show(on > 0.5);
		lMe.at(aMe.tip, 0, 26).show(on > 0.5);
		cam.look.set(me.root.position.x * 0.4 + WALL_FACE * 0.6 - 0.3, 1.0, z);
	}, {speed: (t) => (t > 0.15 && t < 0.9 ? 0.16 : 0.8)});
	// hold the pair on screen at full size for the explanation
	const freezeM = () => {
		const h = V(WALL_FACE, 1.28, z);
		me.root.position.x = WALL_FACE - 0.5; me.pose({reach: 1, lean: 0.08});
		aWall.set(h.clone().add(V(0, 0.12, 0)), V(1, 0, 0), 150 * k).opacity(1);
		aMe.set(me.handsPoint().setY(1.12), V(-1, 0, 0), 150 * k).opacity(1);
		lWall.at(aWall.tip, 0, -26).show(); lMe.at(aMe.tip, 0, 26).show();
	};
	freezeM();
	await flyTo(V(WALL_FACE - 1.2, 1.4, z + 2.8), V(WALL_FACE - 0.4, 1.15, z), 1.6);
	sfx.reveal();
	await say('הידיים שלכם דחפו את הקיר. ובאותו רגע, *הקיר דחף אתכם* בחזרה.');
	await say('שני הכוחות באותו צבע, כי הם *צמד*: שני הצדדים של אותה דחיפה.');
	const r = await ask({text: 'דחפתם את הקיר בכוח של 150 N. באיזה כוח הקיר דחף אתכם?', hint: 'הסתכלו על שני החצים הכתומים: מה אפשר להגיד על האורך שלהם?', explain: 'הכוחות בצמד תמיד שווים בגודלם.', options: [
		{t: N('150 N'), ok: true, fb: 'נכון! הקיר דחף אתכם בדיוק ב-150 N, לכיוון ההפוך.'},
		{t: `${N('0 N')}: קיר לא יכול לדחוף`, fb: 'אבל משהו כן דחף אתכם אחורה, ורק הקיר נגע בכם.'},
		{t: `פחות מ-${N('150 N')}, כי הקיר לא זז`, fb: 'הקיר לא זז כי הוא מחובר לאדמה. זה לא משנה את גודל הכוח שלו.'},
		{t: `יותר מ-${N('150 N')}, כי הקיר כבד`, fb: 'כבד או קל, זה לא משנה: שני הכוחות בצמד תמיד שווים.'},
	]}, 5);
	lMe.html(`<span class="sw" style="background:#ff8a1f"></span>הקיר דוחף אתכם · ${N('150 N')}`);
	sfx.reveal();
	await wait(0.6);
	card($('#law'), `<div class="k">החוק השלישי של ניוטון</div><h3>כוח תמיד בא <span class="em">בזוג</span></h3>
		<p>כשגוף A מפעיל כוח על גוף B, גוף B מפעיל על A כוח <span class="em">שווה בגודלו</span> ו<span class="em">הפוך בכיוונו</span>.</p>
		<p style="margin-top:8px;opacity:.85">יש לו גם שם שתשמעו בכיתה: חוק הפעולה והתגובה.</p>`);
	await button('הבנתי ✓', {pulse: false, instruction: 'קראו את החוק, ואז לחצו'});
	uncard($('#law'));
	replay(false); hideAll(); me.root.visible = false;
	return r;
}

// --- Station 2: two skaters (M1: the heavy one pushes harder?) --------------------------------
async function stationSkaters() {
	dots(1);
	const {x: cx, z} = PLACES.skaters;
	const contact = cx + 0.5;
	kid.root.rotation.y = Math.PI / 2; coach.root.rotation.y = -Math.PI / 2;
	const kid0 = contact - 0.47, coach0 = contact + 0.58;
	kid.root.position.set(kid0, 0, z); coach.root.position.set(coach0, 0, z);
	kid.pose({reach: 1}); coach.pose({reach: 1});
	cam.hand = 0.6;
	await flyTo(V(contact, 4, z + 9), V(contact, 0.8, z), 2.8, {arc: 2});
	await chapter('תחנה 2', 'מי חזק יותר?');
	await flyTo(V(contact - 0.2, 1.3, z + 5.4), V(contact - 0.2, 1.0, z), 1.5);
	const lKid = mkLabel(`נועם · ${N('40')} ק״ג`, 'name'), lCoach = mkLabel(`המאמן · ${N('80')} ק״ג`, 'name');
	const headK = () => V(kid.root.position.x, 1.85, z), headC = () => V(coach.root.position.x, 2.25, z);
	lKid.at(headK()).show(); lCoach.at(headC()).show();
	await say('תכירו: *נועם* והמאמן שלו. שניהם על גלגיליות.');
	await say('המסה של נועם: 40 ק״ג. של המאמן: 80 ק״ג, *פי שניים.*');
	await say('הם יידחפו זה מזה, כף יד מול כף יד.');
	const pred = await ask({predict: true, text: 'כשהם נדחפים זה מזה, מי מפעיל כוח גדול יותר?', options: [
		{t: 'המאמן, כי הוא כבד יותר'}, {t: 'נועם, כי הוא יזוז רחוק יותר'}, {t: 'שניהם מפעילים כוח שווה', ok: true}]}, 7);
	// two force meters between the hands
	const mK = mkLabel('', 'meter'), mC = mkLabel('', 'meter');
	const meter = (F) => `${N(F + ' N')}<small>מד-כוח</small>`;
	await say('שמנו *מד-כוח* בכף היד של כל אחד מהם. תסתכלו על המספרים.');
	await button('🛼 שחררו אותם!', {instruction: 'לחצו כדי שיידחפו'});
	const M = {mA: 40, mB: 80, F: 120, tc: 0.5, mu: 0.03};
	const stop = pushOffStop(M);
	let started = false;
	await sim(6.5, (t) => {
		const s = pushOff(M, Math.max(0, t - 0.3));
		const pushing = t > 0.3 && t < 0.8;
		const F = t < 0.3 ? Math.round(120 * easeOut(t / 0.3) * 0) : pushing ? 120 : 0;
		const ramp = t < 0.3 ? Math.round(120 * (t / 0.3)) : F;
		kid.root.position.x = kid0 + s.dA; coach.root.position.x = coach0 + s.dB;
		kid.pose({reach: t < 0.8 ? 1 : Math.max(0.1, 1 - (t - 0.8) * 1.5)});
		coach.pose({reach: t < 0.8 ? 1 : Math.max(0.1, 1 - (t - 0.8) * 1.5)});
		mK.html(meter(ramp)).at(V(kid.root.position.x, 1.25, z), -40, -10).show(t < 1.6);
		mC.html(meter(ramp)).at(V(coach.root.position.x, 1.45, z), 40, -10).show(t < 1.6);
		lKid.at(headK()); lCoach.at(headC());
		const mid = (kid.root.position.x + coach.root.position.x) / 2;
		const spread = coach.root.position.x - kid.root.position.x;
		cam.pos.set(mid - 0.1, 1.3 + spread * 0.12, z + 5.4 + spread * 0.55);
		cam.look.set(mid, 0.9, z);
		if (t > 0.3 && !started) { started = true; sfx.thud(0.6); sfx.roll(5); }
	}, {speed: (t) => (t > 0.15 && t < 1.0 ? 0.3 : 1.1)});
	mK.show(false); mC.show(false);
	// distance marks on the ground
	const dK = Math.abs(stop.dA), dC = Math.abs(stop.dB);
	const lDK = mkLabel(`נועם: ${N(dK.toFixed(1) + ' מ׳')}`), lDC = mkLabel(`המאמן: ${N(dC.toFixed(1) + ' מ׳')}`);
	lDK.at(V(kid0 + stop.dA / 2, 0.15, z + 0.6)).show(); lDC.at(V(coach0 + stop.dB / 2, 0.15, z + 0.6)).show();
	await say(pred.correct ? 'צדקתם! שני מדי-הכוח הראו *120 N*, כל הזמן.' : 'ראיתם את מדי-הכוח? שניהם הראו *120 N*, כל הזמן.');
	await say('הכוחות שווים. אז למה *נועם* החליק רחוק הרבה יותר?');
	await say('כי הוא קל יותר. *אותו כוח* מזיז גוף קל יותר הרבה יותר בקלות.');
	lDK.show(false); lDC.show(false);
	// replay with the pair
	const pair = 0xb06cff, k = 0.009;
	const aK = mkArrow(pair), aC = mkArrow(pair);
	const lAK = mkLabel(`<span class="sw" style="background:#b06cff"></span>המאמן דוחף את נועם · ${N('120 N')}`);
	const lAC = mkLabel(`<span class="sw" style="background:#b06cff"></span>נועם דוחף את המאמן · ${N('120 N')}`);
	await flash(0.25, 0.5, () => {
		kid.root.position.x = kid0; coach.root.position.x = coach0; kid.pose({reach: 1}); coach.pose({reach: 1});
		shot(V(contact, 1.35, z + 4.2), V(contact, 1.0, z)); replay(true);
	});
	await sim(3.2, (t) => {
		const s = pushOff(M, Math.max(0, t - 0.3));
		kid.root.position.x = kid0 + s.dA; coach.root.position.x = coach0 + s.dB;
		const on = t > 0.3 && t < 0.8 ? 1 : 0;
		const hand = V(contact + s.dA * 0.5 + s.dB * 0.5, 1.22, z);
		aK.set(V(kid.root.position.x + 0.42, 1.3, z), V(-1, 0, 0), 120 * k).opacity(on);
		aC.set(V(coach.root.position.x - 0.5, 1.12, z), V(1, 0, 0), 120 * k).opacity(on);
		lAK.at(aK.tip, -10, -24).show(on > 0.5); lAC.at(aC.tip, 10, 26).show(on > 0.5);
		lKid.at(headK()); lCoach.at(headC());
		cam.look.set((kid.root.position.x + coach.root.position.x) / 2, 1.0, z);
		cam.pos.set(cam.look.x, 1.35, z + 4.2 + (coach.root.position.x - kid.root.position.x - 1) * 0.6);
		void hand;
	}, {speed: (t) => (t > 0.2 && t < 0.85 ? 0.12 : 0.9)});
	// freeze at the push
	kid.root.position.x = kid0; coach.root.position.x = coach0;
	aK.set(V(kid0 + 0.42, 1.3, z), V(-1, 0, 0), 120 * k).opacity(1);
	aC.set(V(coach0 - 0.5, 1.12, z), V(1, 0, 0), 120 * k).opacity(1);
	lAK.at(aK.tip, -10, -24).show(); lAC.at(aC.tip, 10, 26).show();
	lKid.at(headK()); lCoach.at(headC());
	shot(V(contact, 1.35, z + 4.4), V(contact, 1.05, z));
	sfx.reveal();
	await say('שני חצים, *אותו אורך*, כיוונים הפוכים. כל חץ פועל על גוף אחר.');
	const r = await ask({text: 'משאית גדולה מתנגשת במכונית קטנה. מה נכון לגבי הכוחות בזמן ההתנגשות?', hint: 'חשבו על נועם והמאמן: מה הראו שני מדי-הכוח?', explain: 'המכונית נפגעת יותר כי היא קלה יותר, לא כי הכוח עליה גדול יותר.', options: [
		{t: 'המשאית מפעילה על המכונית כוח גדול יותר', fb: 'זו הטעות הכי נפוצה! גם המאמן היה כבד יותר, ושני מדי-הכוח הראו אותו מספר.'},
		{t: 'המשאית והמכונית מפעילות זו על זו כוחות שווים', ok: true, fb: 'נכון! כוחות שווים, בדיוק כמו אצל נועם והמאמן.'},
		{t: 'המכונית מפעילה כוח גדול יותר, כי היא נמעכת', fb: 'המכונית נמעכת כי היא חלשה וקלה יותר. הכוחות עצמם שווים.'},
		{t: 'רק המשאית מפעילה כוח, כי היא זו שזזה', fb: 'כוח לא בא לבד: אם המשאית דוחפת את המכונית, המכונית דוחפת את המשאית.'},
	]}, 11);
	replay(false); hideAll();
	return r;
}

// --- Station 3: jumping off a boat (M2: action first, reaction later?) -------------------------
async function stationBoat() {
	dots(2);
	const B = PLACES.boat, D = PLACES.dock;
	const boat = props.boat;
	const bx0 = B.x;
	boat.position.x = bx0;
	const eye = 1.58 + WATER_Y, deckY = D.y + 0.03 - WATER_Y;
	const land = D.x + 0.45;
	let bob = true;
	const bobJob = () => { if (!bob) return; boat.position.y = WATER_Y + Math.sin(time * 1.3) * 0.025; boat.rotation.z = Math.sin(time * 0.9) * 0.025; boat.rotation.x = Math.sin(time * 1.1 + 1) * 0.012; };
	const bobIv = setInterval(bobJob, 16);
	await flyTo(V(-7, 5, -14), V(D.x, 0.5, B.z), 3.2, {arc: 3});
	await chapter('תחנה 3', 'הסירה');
	await flyTo(V(bx0 + 0.25, eye, B.z + 0.3), V(D.x - 2, 0.35, B.z - 0.6), 1.8);
	cam.hand = 1.4;
	follow(() => { cam.pos.y = eye + boat.position.y - WATER_Y; });
	await say('אתם עומדים בסירה קטנה, ליד המזח.');
	await say('המטרה: *לקפוץ* מהסירה אל המזח.');
	const pred = await ask({predict: true, text: 'מה יקרה לסירה ברגע שתקפצו אל המזח?', options: [
		{t: 'הסירה תישאר במקום'}, {t: 'הסירה תזוז אחורה, הרחק מהמזח', ok: true}, {t: 'הסירה תזוז יחד איתי, לכיוון המזח'}]}, 13);
	await button('🦘 קפצו!', {instruction: 'לחצו כדי לקפוץ'});
	// the push off the boat: 300 N for 0.3 s, a 50 kg student and a 100 kg boat. Water slows the boat.
	const M = {mA: 50, mB: 100, F: 300, tc: 0.3, mu: 0.06};
	const flightT = 1.05;
	let splashed = false;
	cam.drive = null;
	sfx.whoosh(0.9);
	await sim(5.2, (t) => {
		const s = pushOff(M, Math.max(0, t - 0.15));
		bob = false;
		boat.position.x = bx0 + s.dB;
		boat.rotation.z = -Math.min(0.12, s.vB * 0.08) + Math.sin(time * 0.9) * 0.02;
		boat.position.y = WATER_Y + Math.sin(time * 1.3) * 0.025 - (t > 0.15 && t < 0.5 ? 0.05 : 0);
		const k = clamp((t - 0.15) / flightT);
		const x = bx0 + 0.15 + (land - bx0 - 0.15) * k;
		const y = (k <= 0 ? eye - 0.12 * clamp(t / 0.15) : eye + deckY * k + 0.75 * 4 * k * (1 - k)) + (k >= 1 ? -0.1 * Math.exp(-(t - 0.15 - flightT) * 6) : 0);
		cam.pos.set(x, y, B.z + 0.3 - 0.2 * k);
		// look ahead while flying, then turn around to see the boat
		const turn = clamp((t - 1.5) / 1.2);
		const ahead = V(D.x - 2, 1.1 + deckY * k, B.z - 0.4);
		const back = V(boat.position.x, 0.6, B.z);
		cam.look.lerpVectors(ahead, back, ease(turn));
		if (t > 0.15 && !splashed) { splashed = true; sfx.thud(0.7); sfx.splash(0.8); ripple(bx0, B.z, 1.2); ripple(bx0 + 1, B.z, 0.8); }
		if (k >= 1 && t < 1.3) cam.shake = 0.02;
		if (Math.random() < 0.06 && Math.abs(s.vB) > 0.15) ripple(boat.position.x - 0.5 * Math.sign(s.vB), B.z + (Math.random() - 0.5) * 2, 0.6);
	}, {speed: (t) => (t < 0.6 ? 0.55 : 1)});
	const stop = pushOffStop(M);
	await say(pred.correct ? 'ניבאתם נכון: *הסירה ברחה אחורה!*' : 'ראיתם? *הסירה ברחה אחורה!*');
	await say('הרגליים דחפו את הסירה אחורה, והסירה *דחפה אתכם קדימה*, אל המזח.');
	// replay from the side
	const pair = 0x23c7d9, k = 0.0035;
	const aBoat = mkArrow(pair), aMe = mkArrow(pair);
	const lB = mkLabel(`<span class="sw" style="background:#23c7d9"></span>הרגליים דוחפות את הסירה · ${N('300 N')}`);
	const lM = mkLabel(`<span class="sw" style="background:#23c7d9"></span>הסירה דוחפת אתכם · ${N('300 N')}`);
	jumper.root.rotation.y = -Math.PI / 2;
	await flash(0.25, 0.5, () => {
		boat.position.x = bx0; jumper.root.visible = true; jumper.root.position.set(bx0, WATER_Y + 0.02, B.z); jumper.pose({crouch: 0.6});
		shot(V((bx0 + land) / 2 + 0.3, 1.3, B.z + 5.2), V((bx0 + land) / 2 + 0.3, 0.8, B.z)); replay(true);
	});
	await sim(2.6, (t) => {
		const s = pushOff(M, Math.max(0, t - 0.15));
		boat.position.x = bx0 + s.dB;
		const kk = clamp((t - 0.15) / flightT);
		jumper.root.position.set(bx0 + (land - bx0) * kk, WATER_Y + 0.05 + deckY * kk + 0.7 * 4 * kk * (1 - kk), B.z);
		jumper.pose({crouch: t < 0.15 ? 0.6 : kk < 1 ? 0.25 * (1 - kk) : 0.3 * Math.exp(-(t - 0.15 - flightT) * 4), armsUp: kk > 0 && kk < 1 ? 0.35 : 0, lean: kk > 0 && kk < 1 ? -0.25 : 0});
		const on = t > 0.15 && t < 0.45 ? 1 : 0;
		aBoat.set(V(jumper.root.position.x + 0.1, WATER_Y + 0.25, B.z + 0.25), V(1, 0, 0), 300 * k).opacity(on);
		aMe.set(V(jumper.root.position.x + 0.05, WATER_Y + 0.55, B.z + 0.25), V(-1, 0, 0), 300 * k).opacity(on);
		lB.at(aBoat.tip, 20, 18).show(on > 0.5); lM.at(aMe.tip, -20, -22).show(on > 0.5);
	}, {speed: (t) => (t > 0.08 && t < 0.55 ? 0.1 : 0.85)});
	// freeze at the moment of the push
	boat.position.x = bx0; jumper.root.position.set(bx0, WATER_Y + 0.05, B.z); jumper.pose({crouch: 0.45, lean: -0.15});
	aBoat.set(V(bx0 + 0.1, WATER_Y + 0.25, B.z + 0.25), V(1, 0, 0), 300 * k).opacity(1);
	aMe.set(V(bx0 + 0.05, WATER_Y + 0.55, B.z + 0.25), V(-1, 0, 0), 300 * k).opacity(1);
	lB.at(aBoat.tip, 20, 18).show(); lM.at(aMe.tip, -20, -22).show();
	await flyTo(V(bx0 - 0.3, 1.1, B.z + 3.2), V(bx0 - 0.2, 0.5, B.z), 1.4);
	sfx.reveal();
	await say('שני הכוחות מתחילים *באותו רגע*, ונגמרים באותו רגע.');
	const r = await ask({text: 'דנה קופצת מסירה אל המזח. מתי הסירה דוחפת את דנה?', hint: 'בהילוך האיטי: האם ראיתם חץ אחד מופיע לפני השני?', explain: 'אין "קודם פעולה ואחר כך תגובה": שני הכוחות קורים יחד.', options: [
		{t: 'באותו רגע שדנה דוחפת את הסירה', ok: true, fb: 'נכון! שני הכוחות של הצמד קורים באותו רגע בדיוק.'},
		{t: 'רק אחרי שדנה דוחפת אותה', fb: 'המילה "תגובה" מטעה! בהילוך האיטי ראיתם ששני החצים הופיעו יחד.'},
		{t: 'לפני שדנה דוחפת אותה', fb: 'הסירה לא יכולה לדחוף לפני שיש מגע. שני הכוחות מתחילים יחד.'},
		{t: 'אף פעם: סירה לא יכולה לדחוף', fb: 'אז מה דחף את דנה קדימה? רק הסירה נגעה ברגליים שלה.'},
	]}, 17);
	replay(false); hideAll(); jumper.root.visible = false;
	bob = true; clearInterval(bobIv);
	void stop;
	return r;
}

// --- Station 4: the water rocket (M3: equal and opposite, so they cancel?) -----------------------
async function stationRocket() {
	dots(3);
	const R = PLACES.rocket, rocket = props.rocket;
	const y0 = 0.12;
	rocket.position.set(R.x, y0, R.z);
	cam.hand = 0.8;
	await flyTo(V(R.x - 2, 5, R.z + 9), V(R.x, 0.4, R.z), 3.2, {arc: 4});
	await chapter('תחנה 4', 'טיל מים');
	await flyTo(V(R.x - 0.4, 0.85, R.z + 1.5), V(R.x, 0.4, R.z), 1.6);
	await say('זה *טיל מים*: בקבוק עם קצת מים, ואוויר דחוס בפנים.');
	await say('כשמשחררים אותו, הבקבוק יורה את המים *למטה*.');
	const pred = await ask({predict: true, text: 'מה ידחוף את הטיל למעלה?', options: [
		{t: 'המים שנורים למטה', ok: true}, {t: 'האוויר שמסביב לטיל'}, {t: 'הקרקע שמתחת לטיל'}, {t: 'שום דבר: הטיל פשוט עף'}]}, 19);
	await button('🚀 שגרו!', {instruction: 'לחצו כדי לשגר'});
	await countdown();
	// thrust: a = 70 m/s² for 0.25 s (phys.fly), then free flight under g, then a parachute
	const TA = 70, TT = 0.25, vmax = TA * TT;
	const hT = flyMotion({a: TA, vmax}, TT).d;
	const apexT = TT + vmax / G, hMax = hT + (vmax * vmax) / (2 * G);
	const yAt = (t) => {
		if (t <= TT) return y0 + flyMotion({a: TA, vmax}, t).d;
		if (t <= apexT) { const u = t - TT; return y0 + hT + vmax * u - 0.5 * G * u * u; }
		return y0 + hMax - 2.2 * (t - apexT);
	};
	const chute = new THREE.Mesh(new THREE.SphereGeometry(0.35, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({color: 0xff4f9a, roughness: 0.7, side: THREE.DoubleSide}));
	chute.visible = false; W.scene.add(chute);
	let launched = false;
	const nozzle = () => V(R.x, rocket.position.y - 0.005, R.z);
	await sim(apexT + 2.2, (t) => {
		rocket.position.y = yAt(t);
		rocket.userData.water.visible = t < TT;
		jetOn = t < TT + 0.05 ? nozzle : null;
		trailOn = t > TT && t < apexT ? nozzle : null;
		if (t > 0 && !launched) { launched = true; sfx.jet(0.7); cam.shake = 0.06; }
		chute.visible = t > apexT + 0.15;
		chute.position.set(R.x, rocket.position.y + 0.75, R.z);
		chute.scale.setScalar(clamp((t - apexT - 0.15) * 3));
		// the camera tilts up after the rocket, and steps back to keep it in view
		const up = Math.sqrt(clamp((rocket.position.y - 0.3) / hMax));
		cam.pos.set(R.x - 0.4 - up * 5, 0.85 + up * 3.5, R.z + 1.5 + up * 15);
		cam.look.set(R.x, Math.max(0.4, rocket.position.y * 0.82), R.z);
	}, {speed: (t) => (t < TT + 0.1 ? 0.25 : t < apexT + 0.5 ? 1 : 0.8)});
	jetOn = null; trailOn = null;
	const lH = mkLabel(`גובה: כ-${N(Math.round(hMax) + ' מ׳')}`);
	lH.at(V(R.x, rocket.position.y + 1.4, R.z)).show();
	await say(pred.correct ? `צדקתם! כמעט ${Math.round(hMax)} מטר לגובה, *בזכות המים*.` : `כמעט ${Math.round(hMax)} מטר לגובה! ומה דחף אותו? *המים.*`);
	lH.show(false);
	chute.visible = false;
	// freeze frame at the thrust
	const pair = 0xff4fa3, k = 0.05; // 12 N each: for a 0.15 kg rocket, F = m·(a + g) ≈ 12 N
	const F = Math.round(0.15 * (TA + G));
	const aR = mkArrow(pair), aW = mkArrow(pair);
	const lR = mkLabel(`<span class="sw" style="background:#ff4fa3"></span>המים דוחפים את הטיל · ${N(F + ' N')}`);
	const lW = mkLabel(`<span class="sw" style="background:#ff4fa3"></span>הטיל דוחף את המים · ${N(F + ' N')}`);
	await flash(0.25, 0.5, () => {
		rocket.position.y = yAt(0.12); rocket.userData.water.visible = true;
		jet.clear(); for (let i = 0; i < 24; i++) { jet.emit(nozzle(), 14); jet.step(0.01); }
		jet.frozen = true;
		shot(V(R.x - 1.25, 0.8, R.z + 1.45), V(R.x, 0.5, R.z)); replay(true);
		$('#replay span').textContent = 'פריים קפוא';
	});
	const ny = rocket.position.y;
	const side = new THREE.Vector3().subVectors(cam.look, cam.pos).cross(V(0, 1, 0)).setY(0).normalize().multiplyScalar(0.16);
	aR.set(V(R.x, ny + 0.02, R.z).sub(side), V(0, 1, 0), F * k).opacity(1);
	aW.set(V(R.x, ny - 0.02, R.z).add(side), V(0, -1, 0), F * k).opacity(1);
	lR.at(aR.tip, 0, -22).show(); lW.at(aW.tip, 0, 22).show();
	sfx.reveal();
	await say('הבקבוק דוחף את המים *למטה*. המים דוחפים את הבקבוק *למעלה*.');
	await say('שני הכוחות שווים והפוכים. אז למה הם *לא מבטלים* זה את זה?');
	const r = await ask({text: 'יוסי אומר: "הכוחות של הטיל ושל המים שווים והפוכים, אז הם מבטלים זה את זה, והטיל לא אמור לזוז." מה הטעות של יוסי?', hint: 'הסתכלו על מי פועל כל חץ: על איזה גוף מצויר החץ הוורוד העליון, ועל איזה התחתון?', explain: 'כוחות מבטלים זה את זה רק כשהם פועלים על אותו גוף.', options: [
		{t: 'הכוחות פועלים על שני גופים שונים, ולכן לא מבטלים זה את זה', ok: true, fb: 'מצוין! כוח אחד פועל על הטיל, והשני על המים.'},
		{t: 'הכוחות לא באמת שווים: הכוח על הטיל גדול יותר', fb: 'שני הכוחות בצמד תמיד שווים, גם כאן. הטעות במקום אחר.'},
		{t: 'אין טעות: הטיל זז רק בגלל הרוח', fb: 'ראיתם את הטיל מזנק ברגע שהמים יצאו. זו לא הרוח.'},
		{t: 'רק המים מפעילים כוח, הטיל לא', fb: 'אם הטיל לא היה דוחף את המים, הם לא היו נורים החוצה.'},
	]}, 23);
	replay(false); hideAll(); $('#replay span').textContent = 'שידור חוזר · הילוך איטי';
	jet.frozen = false; jet.clear();
	rocket.position.y = y0; rocket.userData.water.visible = true;
	return r;
}

// --- Station 5: the book and the Earth (M4: weight and the table's push are a pair?) -------------
async function stationBook() {
	dots(4);
	const P = PLACES.picnic, book = props.book;
	const bp = V(book.position.x, book.position.y + 0.03, book.position.z);
	cam.hand = 0.5;
	await flyTo(V(P.x + 3, 3, P.z + 4), V(P.x, 0.8, P.z), 3, {arc: 3});
	await chapter('תחנה 5', 'הספר והעולם');
	await flyTo(V(P.x + 0.9, 1.15, P.z + 1.35), V(bp.x, 0.8, bp.z), 1.6);
	await say('ספר מונח על שולחן. *הוא לא זז.*');
	const k = 0.055, gC = 0x3ddc84, tC = 0xffc23d;
	const aG = mkArrow(gC), aT = mkArrow(tC);
	const lG = mkLabel(`<span class="sw" style="background:#3ddc84"></span>כדור הארץ מושך את הספר · ${N('10 N')}`);
	const lT = mkLabel(`<span class="sw" style="background:#ffc23d"></span>השולחן דוחף את הספר · ${N('10 N')}`);
	aG.set(bp.clone().add(V(-0.06, 0, 0)), V(0, -1, 0), 10 * k).opacity(1);
	lG.at(aG.tip, -10, 20).show(); sfx.pop();
	await say('כדור הארץ מושך את הספר *למטה*, בכוח של 10 N.');
	aT.set(bp.clone().add(V(0.06, 0.0, 0)), V(0, 1, 0), 10 * k).opacity(1);
	lT.at(aT.tip, 10, -18).show(); sfx.pop();
	await say('והשולחן דוחף את הספר *למעלה*, גם ב-10 N.');
	await say('שני חצים, שווים והפוכים… אבל *בצבעים שונים*. למה?');
	const r = await ask({text: 'מה הצמד (לפי החוק השלישי) של הכוח "כדור הארץ מושך את הספר"?', hint: 'בצמד, הגופים מתחלפים: אם A מושך את B, אז B מושך את... ?', explain: 'הכוח של השולחן פועל על אותו ספר, ולכן הוא לא הצמד.', options: [
		{t: 'השולחן דוחף את הספר למעלה', fb: 'שני הכוחות האלה פועלים על אותו ספר. בצמד, כל כוח פועל על גוף אחר.'},
		{t: 'הספר מושך את כדור הארץ למעלה', ok: true, fb: 'מדהים! הספר מושך את כדור הארץ, ב-10 N בדיוק.'},
		{t: 'הספר לוחץ על השולחן למטה', fb: 'זה הצמד של הכוח של השולחן. בכוח שלנו משתתפים כדור הארץ והספר.'},
		{t: 'אין לו צמד, כי כדור הארץ לא זז', fb: 'לכל כוח יש צמד, תמיד. גם כשגוף אחד כמעט לא זז.'},
	]}, 29);
	await say('בואו נראה את הצמד הזה *מלמעלה*. מאוד מלמעלה.');
	// up, up, through the clouds, into space
	aT.opacity(0); lT.show(false); lG.show(false);
	sfx.whoosh(2.6);
	cam.hand = 0;
	await flyTo(V(bp.x + 0.2, 60, bp.z + 0.6), bp, 2.6, {fn: (t) => t * t * t});
	aG.opacity(0);
	await flash(0.35, 1.2, () => {
		active = SPACE.scene;
		W.scene.remove(camera); SPACE.scene.add(camera);
		hideAll();
		shot(V(0.3, SPACE.RAD + 2.2, 1.2), V(0, SPACE.RAD, 0));
	});
	const E = SPACE.RAD;
	const mark = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTexture('rgba(255,255,255,1)', 'rgba(255,200,80,0)'), color: 0xffd36b, transparent: true, depthTest: false, blending: THREE.AdditiveBlending}));
	mark.position.set(0, E + 0.05, 0); mark.scale.setScalar(0.9); mark.renderOrder = 30;
	SPACE.scene.add(mark);
	const sG = new Arrow3D(gC), sB = new Arrow3D(gC);
	SPACE.scene.add(sG.group, sB.group);
	const lBook = mkLabel('📘 הספר (על השולחן)', 'name');
	const lE1 = mkLabel(`<span class="sw" style="background:#3ddc84"></span>כדור הארץ מושך את הספר · ${N('10 N')}`, 'wrap');
	const lE2 = mkLabel(`<span class="sw" style="background:#3ddc84"></span>הספר מושך את כדור הארץ · ${N('10 N')}`, 'wrap');
	await flyTo(V(16, 19, 30), V(0, 3, 0), 4.2, {fn: easeOut});
	lBook.at(mark.position, 0, -26).show();
	const L = 3.6;
	sG.set(V(0, E + 0.25, 0), V(0, -1, 0), L, 9); sB.set(V(0, 0, 0), V(0, 1, 0), L, 9);
	for (let i = 0; i <= 20; i++) { sG.opacity(i / 20); sB.opacity(i / 20); await wait(0.03); }
	lE1.at(V(0, E + 0.25 - L * 0.4, 0), 16, 0, 'right').show(); lE2.at(V(0, L * 0.4, 0), -16, 0, 'left').show();
	sfx.reveal();
	await say('*הספר מושך את כדור הארץ* בדיוק ב-10 N. זה הצמד!');
	await say('אז למה כדור הארץ לא "קופץ" אל הספר? כי הוא *כבד מאוד מאוד*.');
	await say('והשולחן? הוא דוחף את הספר, אז *הספר לוחץ על השולחן*: צמד אחר.');
	return r;
}

// --- The ending ---------------------------------------------------------------------------------
async function ending() {
	dots(5);
	await flyTo(V(22, 14, 34), V(-2, 2, 0), 3, {fn: ease});
	hideAll();
	sfx.fanfare();
	card($('#law'), `<div class="k">מה גיליתם היום</div><h3>בכל אינטראקציה:</h3><ul>
		<li><i>1</i><span>יש <span class="em">שני גופים</span> ו<span class="em">שני כוחות</span>. כוח לא בא לבד.</span></li>
		<li><i>2</i><span>הכוחות <span class="em">שווים בגודלם</span> והפוכים בכיוונם. גם כשגוף אחד ענק.</span></li>
		<li><i>3</i><span>הם קורים <span class="em">באותו רגע</span>. אין "קודם" ו"אחר כך".</span></li>
		<li><i>4</i><span>הם פועלים <span class="em">על גופים שונים</span>, ולכן לא מבטלים זה את זה.</span></li></ul>`);
	await button('לסיום ⭐', {pulse: true, instruction: 'כתבו את ארבעת הכללים במחברת, ואז לחצו'});
	uncard($('#law'));
	FEED.phase = 6;
	FEED.emit('achievement', {plus: score * 10, stars: score >= 4 ? 3 : score >= 2 ? 2 : 1, rank: 0, first: score, of: 5});
	const stars = '★'.repeat(score) + '☆'.repeat(Math.max(0, 5 - score));
	card($('#fin'), `<div class="k">סיימתם את העולם של ניוטון</div>
		<div class="big" style="margin:10px 0 4px;letter-spacing:.08em">${stars}</div>
		<p>עניתם נכון בניסיון הראשון על ${N(score)} מתוך ${N(5)} שאלות.</p>
		<p style="margin-top:8px;opacity:.85">${score >= 4 ? 'מרשים! אתם כבר חושבים כמו פיזיקאים.' : score >= 2 ? 'יפה מאוד! שווה לעבור שוב על התחנות שהיו קשות.' : 'כל התחלה היא צעד. נסו שוב: עכשיו אתם כבר יודעים לחפש את הצמד.'}</p>
		<div class="row"><button class="a" id="again">לשחק שוב ↺</button></div>`);
	$('#again').onclick = () => location.reload();
	instr('כל הכבוד!');
}

// --- Resume: a student who leaves comes back to the station they were at ----------------------
const POS_KEY = (() => { let who = 'guest'; try { who = JSON.parse(localStorage.getItem('ahub:student'))?.id ?? 'guest'; } catch {}
	return `ahub:pos:newton-3-world:${who}`; })();
const savePos = (station) => { window.AHUB_PLACE = `s${station}`; try { localStorage.setItem(POS_KEY, JSON.stringify({station, score, at: Date.now()})); } catch {} };
const clearPos = () => { try { localStorage.removeItem(POS_KEY); } catch {} };
const SAVED = (() => { if (new URLSearchParams(location.search).has('s')) return null;
	try { const p = JSON.parse(localStorage.getItem(POS_KEY)); return p && p.station > 1 && p.station <= 5 && Date.now() - p.at < 21 * 864e5 ? p : null; } catch { return null; } })();
// --- Start --------------------------------------------------------------------------------------
async function run() {
	$('#top').classList.add('on');
	$('#dots').innerHTML = '<i></i><i></i><i></i><i></i><i></i>';
	setStars();
	const from = +(new URLSearchParams(location.search).get('s') || SAVED?.station || 1);
	if (SAVED) { score = SAVED.score ?? 0; setStars(); }
	if (from <= 1) {
		await flyTo(V(-4, 9, 26), V(2, 0.5, 2), 4.2, {fn: ease});
		$('#hint').classList.add('on');
		await say('ערב בפארק ליד האגם. היום *אתם* הניסוי.');
		$('#hint').classList.remove('on');
	}
	const S = [stationWall, stationSkaters, stationBoat, stationRocket, stationBook];
	for (let i = from - 1; i < S.length; i++) { savePos(i + 1); await S[i](); }
	clearPos();
	await ending();
}

// establishing shot behind the intro page: slow drift over the lake
follow((dt) => {
	const a = time * 0.03;
	cam.pos.set(-30 + Math.sin(a) * 10, 30, -62 + Math.cos(a) * 6);
	cam.look.set(0, 0, 6);
});
applyView();
requestAnimationFrame(frame);
// tell the student when the world is ready
setTimeout(() => { $('#page').classList.add('cross'); }, 500);
setTimeout(() => { const g = $('#go'); g.disabled = false; g.textContent = SAVED ? 'ממשיכים מהתחנה שעצרתי בה ▶' : 'יוצאים לפארק ▶'; $('#instr').textContent = '';
	if (SAVED && !$('#restart')) { const b = document.createElement('button'); b.id = 'restart'; b.type = 'button'; b.textContent = 'מתחילים מההתחלה ↻';
		b.style.cssText = 'margin-top:10px;background:none;border:0;color:inherit;opacity:.8;text-decoration:underline;font:inherit;cursor:pointer';
		b.onclick = () => { clearPos(); location.reload(); }; g.after(b); } }, 900);
$('#go').onclick = () => {
	sfx.start(); sfx.whoosh(1.6, false);
	$('#intro').classList.add('gone');
	setTimeout(() => $('#intro').remove(), 1500);
	cam.drive = null;
	FEED.emit('start', {});
	FEED.phase = 2;
	run();
};
$('#mute').onclick = () => { sfx.mute(!sfx.muted); $('#mute').textContent = sfx.muted ? '🔇' : '🔊'; };
// for the automatic checks (scripts / the browser console)
window.__lesson = {Q, renderer, camera, cam, kid, coach, me, jumper, props, get score() { return score; }, PLACES, pushOffStop};
