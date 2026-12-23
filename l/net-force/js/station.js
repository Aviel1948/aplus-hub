// The 3D station of lesson 13: a deep-dive film for one student at a time, watched on a tablet with
// RayNeo glasses (the tablet's screen, mirrored large). One tap starts it (then 5 seconds to put the glasses on); after that nothing is
// tapped. The only input is tilting the tablet to answer (DeviceMotion; arrow keys or a click on the
// left/middle/right of the screen on a computer), and a question with no answer goes on by itself.
// The episode is chosen by the clock (js/rotation.js), the same one the class predicts on its phones.
// Physics: a box of mass m on ice with no friction; every motion below is x = x0 + v·t + ½·(F/m)·t².
import * as St from './stage.js?v=2412-0040';
import {STATION} from './content.js?v=2412-0040';
import {stationTurn, episodeOf} from './rotation.js?v=2412-0040';

const Q = new URLSearchParams(location.search);
let FAST = Q.has('fast');
const FLAT = Q.has('flat'), FROM = Number(Q.get('from') ?? 0); // ?from=n: a test jumps to beat n
const $ = (s) => document.querySelector(s);
const hashText = (s) => { let h = 5381; for (const ch of s) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0; return h.toString(16); };
const M = STATION.mass, G = STATION.g;
let S, K, THREE, world, kid, crate, KIDS, ice;
const PL = 0xFFB547, MI = 0xB06CFF, NET = 0x3DDC97, UPC = 0xFFE7A3; // anaglyph-safe: no pure red or cyan

// ---- Voice: the lesson's clips (voice/index.json, by hashText); a timer by word count when missing.
const AU = new Audio();
let VOICE = {};
const voiceReady = fetch('../voice/index.json').then((r) => (r.ok ? r.json() : {})).then((v) => { VOICE = v; }).catch(() => {});
const capEl = () => $('#cap');
function caption(t) { capEl().innerHTML = (t ?? '').replace(/(\d+(?:\.\d+)?(?: ?N| m)?)/g, '⁦$1⁩'); capEl().classList.toggle('on', !!t); }
async function speak(s) {
	caption(s);
	if (FAST) return;
	const f = VOICE[hashText(s)];
	if (f) {
		AU.src = `../voice/${f}`;
		const ok = await AU.play().then(() => true).catch(() => false);
		if (ok) { await new Promise((r) => { AU.onended = r; AU.onerror = r; }); return; }
	}
	await new Promise((r) => setTimeout(r, 900 + s.split(/\s+/).length * 420));
}
const wait = (sec) => new Promise((r) => setTimeout(r, FAST ? 0 : sec * 1000));
const anim = (sec, fn, opts) => S.anim(sec, fn, opts);

// ---- Arrows: a bar and a head, F newtons long at U units per newton, from a point on a body.
let U = 0.06;
const arrows = new Map();
function arrow(id, {on, at = [0, 0.7, 0.8], dir, F, color, label = '', note = ''}) {
	const v = {up: [0, 1, 0], down: [0, -1, 0], right: [1, 0, 0], left: [-1, 0, 0]}[dir];
	const mat = new THREE.MeshStandardMaterial({color, emissive: color, emissiveIntensity: 0.35, roughness: 0.4, transparent: true});
	const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 14), mat), head = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.4, 20), mat);
	const g = new THREE.Group(); g.add(bar, head); g.position.set(...at);
	g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...v));
	on.add(g);
	const L = S.label('', [0, 0, 0], {cls: 'al', anchor: on});
	const a = {id, g, bar, head, mat, F, L, v, at, k: 0, set(k = a.k) {
		a.k = k; const len = Math.max(0.001, a.F * U * k), hl = Math.min(0.4, len * 0.6);
		bar.scale.set(1, Math.max(0.001, len - hl), 1); bar.position.y = (len - hl) / 2;
		head.scale.setScalar(Math.max(0.001, hl / 0.4)); head.position.y = len - hl / 2;
		g.visible = len > 0.01;
		// beside a vertical arrow, halfway along (never under the caption); past a horizontal one's tip
		const tip = new THREE.Vector3(...v).multiplyScalar(v[1] === 0 ? len + 0.45 : len * 0.6).add(new THREE.Vector3(...at));
		if (v[1] === 0) tip.y += 0.32; else tip.x += 1.0;
		L.pos.copy(tip); L.set(k > 0.5 ? `<span class="num">${a.F} N</span>${note ? ` <small>${note}</small>` : ''}` : '');
	}};
	a.set(0); arrows.set(id, a);
	return anim(0.7, (k) => a.set(k)).then(() => a);
}
function dropArrow(id) { const a = arrows.get(id); if (!a) return; a.g.parent?.remove(a.g); a.L.remove(); arrows.delete(id); }

// ---- The world of one episode
const E = {};
function reset() {
	K.clear();
	for (const o of [...world.children]) world.remove(o);
	arrows.clear();
	Object.assign(E, {box: null, x: 0, follow: false, ghosts: [], lanes: {}, frozen: null});
	ice.material.transparent = false; ice.material.depthWrite = true; ice.material.opacity = 1; ice.material.needsUpdate = true;
}
function makeBox(x, z = 0) { const b = new THREE.Group(); b.add(crate()); b.position.set(x, 0, z); world.add(b); return b; }
function addKid(on, side, who, k = 0) {
	const dir = side === 'right' ? 1 : -1, x = dir * (2.3 + k * 1.1);
	const kd = kid(dir, KIDS[(dir > 0 ? 0 : 2) + k]); kd.position.set(x, 0, 0); on.add(kd);
	const rope = K.bar([dir * 0.7, 0.85, 0], [x - dir * 0.15, 0.95, 0], 0xd9c7a0, 0.045); on.add(rope);
	const L = S.label(`<b>${who}</b>`, [x, 2.45, 0], {cls: 'kn', anchor: on});
	return {kd, rope, L, remove() { on.remove(kd); on.remove(rope); L.remove(); }};
}
// The camera: d from the target, a little from above, a little from the side.
const view = (tx, d = 8, side = 0.18, up = 0.32, ty = 0.8) => S.look([tx + d * side, ty + d * up, d], [tx, ty, 0], FAST ? 0.01 : 1.6);
// A slow arc around the target (never fast: comfort in the glasses).
async function orbit(arc = 0.9, sec = 7) {
	const t = S.target.clone(), p = S.camera.position.clone().sub(t), r = Math.hypot(p.x, p.z), a0 = Math.atan2(p.x, p.z);
	await anim(FAST ? 0.01 : sec, (k) => { const a = a0 + Math.sin(k * Math.PI) * arc; S.camera.position.set(t.x + r * Math.sin(a), t.y + p.y, t.z + r * Math.cos(a)); S.camera.lookAt(t); });
}
// Motion of a body with velocity v under net force F for sec seconds (F/m = acceleration); the
// camera follows when E.follow; a ghost is left every `ghostEvery` seconds when asked.
async function move(b, {v = 0, F = 0, sec, ghostEvery = 0, onGhost}) {
	const x0 = b.position.x, a = F / M, cam0 = S.camera.position.clone(), tg0 = S.target.clone();
	let nextG = ghostEvery;
	if (ghostEvery) ghost(b);
	await anim(FAST ? 0.01 : sec, (k) => {
		const t = (FAST ? 1 : k) * sec, x = x0 + v * t + 0.5 * a * t * t;
		b.position.x = x;
		if (E.follow) { const dx = x - x0; S.camera.position.set(cam0.x + dx, cam0.y, cam0.z); S.target.set(tg0.x + dx, tg0.y, tg0.z); S.camera.lookAt(S.target); }
		while (ghostEvery && t >= nextG - 1e-6) { b.position.x = x0 + v * nextG + 0.5 * a * nextG * nextG; ghost(b); onGhost?.(); b.position.x = x; nextG += ghostEvery; }
	}, {easing: (t) => t});
	return {x: b.position.x, v: v + a * sec};
}
function ghost(b) {
	const g = crate(); g.position.set(b.position.x, 0, b.position.z);
	g.traverse((o) => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.28; o.material.depthWrite = false; } });
	world.add(g); E.ghosts.push(g.position.x);
}
function frozen(on) { $('#freeze').classList.toggle('on', on); }

// ---- The commands of the films (content.js: STATION.episodes[].beats[].do)
const CMD = {
	async box({x = 0, v = 0} = {}) { E.box = makeBox(x); E.v = v; U = 0.06; await view(x, 7.5); if (v) { E.follow = true; const r = await move(E.box, {v, sec: 4}); E.v = r.v; frozen(true); } },
	async orbit() { await orbit(); },
	follow() { E.follow = true; },
	async force({id, dir, F, label = ''}) {
		if (dir === 'down') ice.material.transparent = true; ice.material.depthWrite = false; ice.material.needsUpdate = true; await anim(0.8, (k) => { ice.material.opacity = 1 - 0.55 * k; });
		const vertical = dir === 'up' || dir === 'down';
		const color = dir === 'right' || dir === 'up' ? (vertical ? UPC : PL) : MI;
		if (vertical && !E.box.userData.raised) { E.box.userData.raised = true; await S.look([E.box.position.x + 2.8, 1.3, 9.8], [E.box.position.x + 0.4, 0.6, 0], FAST ? 0.01 : 1.6); }
		await arrow(id, {on: E.box, dir, F, color, note: label, at: [vertical ? (dir === 'up' ? 0.22 : -0.22) : 0, 0.7, 0.8]});
	},
	async zero(axis) {
		const L = S.label('השקול: <span class="num">0</span>', axis === 'y' ? [-1.9, 0.7, 0.8] : [0, 1.9, 0.8], {cls: 'zero', anchor: E.box});
		E.zeroL = L; await wait(1.2);
	},
	async wobble() { const b = E.box; await anim(1.4, (k) => { b.position.y = -Math.sin(k * Math.PI * 2) * 0.03; }); b.position.y = 0; },
	async kid({side, who, skate}) { E.zeroL?.remove(); E.zeroL = null; E.k = addKid(E.box, side, who); if (skate) frozen(true); await wait(0.4); },
	dim(ids) { for (const id of ids) { const a = arrows.get(id); if (a) { a.mat.opacity = 0.3; a.L.el.style.opacity = 0.35; } } },
	async slide({F, sec}) { frozen(false); E.follow = true; await move(E.box, {F, sec}); E.follow = false; },
	async ghosts() { E.zeroL?.remove(); frozen(false); E.follow = true; const r = await move(E.box, {v: E.v, sec: 4, ghostEvery: 1}); E.v = r.v; frozen(true); },
	async ruler() {
		const xs = E.ghosts, z = 1.35;
		for (let i = 1; i < xs.length; i++) {
			world.add(K.bar([xs[i - 1], 0.03, z], [xs[i], 0.03, z], 0xffffff, 0.025));
			world.add(K.bar([xs[i], 0.03, z - 0.15], [xs[i], 0.03, z + 0.15], 0xffffff, 0.025));
			K.kept.push(S.label(`<span class="num">${Math.round((xs[i] - xs[i - 1]) * 100) / 100} m</span>`, [(xs[i - 1] + xs[i]) / 2, 0.05, z + 0.5], {cls: 'rl'}));
		}
		const mid = (xs[0] + xs.at(-1)) / 2, span = xs.at(-1) - xs[0] + 3;
		await S.look([mid, span * 0.55, span * 1.05], [mid, 0.3, 0.6], FAST ? 0.01 : 1.6);
		await wait(0.5);
	},
	async brake({F}) {
		// the box slows from v to 0 in v/(F/m) seconds and travels v²/(2F/m); then the kid lets go
		frozen(false); E.ghosts = []; E.follow = true;
		const t = E.v / (F / M);
		await view(E.box.position.x - 0.2, 10);
		const before = E.ghosts.length;
		await move(E.box, {v: E.v, F: -F, sec: t, ghostEvery: 1});
		if (E.ghosts.length === before || Math.abs(E.ghosts.at(-1) - E.box.position.x) > 0.01) ghost(E.box);
		E.v = 0; dropArrow('B'); E.k?.remove();
		const xs = E.ghosts;
		for (let i = 1; i < xs.length; i++) K.kept.push(S.label(`<span class="num">${Math.round((xs[i] - xs[i - 1]) * 100) / 100} m</span>`, [(xs[i - 1] + xs[i]) / 2, 0.05, 1.8], {cls: 'rl'}));
		E.follow = false;
	},
	// the race: two lanes, far (z = -1.7) and near (z = 1.7), from the start line at x = -6
	async race() {
		U = 0.22;
		for (const [lane, z] of [['far', -1.9], ['near', 1.9]]) E.lanes[lane] = {b: makeBox(-6, z), z, kids: [], net: 0};
		const fin = -6 + 0.5 * (5 / M) * 2 * 2; // where a net of 5 N takes the box in 2 seconds
		E.fin = fin;
		world.add(K.bar([-6, 0.02, -3.3], [-6, 0.02, 3.3], 0xffffff, 0.04));
		world.add(K.bar([fin, 0.02, -3.3], [fin, 0.02, 3.3], 0xFFC928, 0.05));
		K.kept.push(S.label('קו הסיום', [fin, 0.1, -3.8], {cls: 'rl'}));
		await S.look([-4.2, 7.6, 12], [-4.2, 0.6, 0], FAST ? 0.01 : 2);
	},
	async lane({lane, p, m}) {
		const L = E.lanes[lane];
		if (p) { L.kids.push(addKid(L.b, 'right', lane === 'far' ? 'מאיה' : 'עומר')); await arrow(`${lane}p`, {on: L.b, dir: 'right', F: p, color: PL, at: [0, 0.7, 0.8]}); }
		if (m) { L.kids.push(addKid(L.b, 'left', 'דן')); await arrow(`${lane}m`, {on: L.b, dir: 'left', F: m, color: MI, at: [0, 0.7, 0.8]}); }
		L.net = p - m;
		L.netL?.remove(); L.netL = S.label(`השקול: <span class="num">${L.net} N</span>`, [0, 1.75, 0], {cls: 'netl', anchor: L.b});
	},
	async run({sec}) {
		await Promise.all(Object.values(E.lanes).map((L) => move(L.b, {F: L.net, sec})));
	},
	async tie() { K.kept.push(S.label('יחד!', [E.fin + 1.2, 0.3, 3.6], {cls: 'zero'})); await wait(0.6); },
	async restart({near}) {
		for (const L of Object.values(E.lanes)) L.b.position.x = -6;
		const L = E.lanes.near; L.kids.forEach((k) => k.remove()); L.kids = []; dropArrow('nearp'); dropArrow('nearm');
		await CMD.lane({lane: 'near', p: near, m: 0});
		await S.look([-1.5, 7.6, 11.5], [-1.5, 0.6, 0], FAST ? 0.01 : 1.4);
	},
};

// ---- Tilt to answer: the angle the tablet turned (like a steering wheel) since the question began.
// Gravity seen by the device turns the other way; the signed angle between the first reading and now
// does not depend on the platform's sign conventions or on the screen orientation.
let grav = null;
addEventListener('devicemotion', (e) => { const a = e.accelerationIncludingGravity; if (a && a.x !== null) grav = [a.x, a.y]; });
async function tilt(t, answer) {
	const opts = t.straight ? [['left', t.left], ['straight', t.straight], ['right', t.right]] : [['left', t.left], ['right', t.right]];
	const el = $('#tilt');
	el.innerHTML = opts.map(([k, txt]) => `<div class="opt ${k}" data-k="${k}"><b>${txt}</b><i></i></div>`).join('') + '<div class="needle"><i></i></div>';
	el.classList.add('on');
	if (FAST) { el.classList.remove('on'); return answer; }
	const base = grav;
	let chosen = null, holdK = null, held = 0, last = performance.now(), keyDir = null, keyT = 0;
	const onKey = (e) => { if (e.key === 'ArrowLeft') keyDir = 'left'; else if (e.key === 'ArrowRight') keyDir = 'right'; else if (e.key === 'ArrowDown' || e.key === ' ') keyDir = 'straight'; keyT = performance.now(); };
	const onClick = (e) => { const f = e.clientX / innerWidth; keyDir = f < 0.33 ? 'left' : f > 0.67 ? 'right' : 'straight'; keyT = performance.now(); };
	addEventListener('keydown', onKey); el.addEventListener('pointerdown', onClick);
	const t0 = performance.now();
	await new Promise((done) => {
		const step = () => {
			const now = performance.now(), dt = (now - last) / 1000; last = now;
			let ang = 0;
			if (base && grav) { const [bx, by] = base, [cx, cy] = grav; ang = Math.atan2(bx * cy - by * cx, bx * cx + by * cy) * 180 / Math.PI; }
			let k = ang > 14 ? 'right' : ang < -14 ? 'left' : 'straight';
			if (keyDir && now - keyT < 2500) k = keyDir;
			if (!t.straight && k === 'straight') k = null;
			el.querySelector('.needle i').style.transform = `rotate(${Math.max(-40, Math.min(40, ang))}deg)`;
			if (k && k === holdK) held += dt; else { holdK = k; held = 0; }
			for (const o of el.querySelectorAll('.opt')) { o.classList.toggle('hot', o.dataset.k === holdK); o.querySelector('i').style.width = o.dataset.k === holdK ? `${Math.min(100, held / 1.5 * 100)}%` : '0'; }
			if (holdK && held >= 1.5 && (holdK !== 'straight' || now - t0 > 3000)) { chosen = holdK; return done(); }
			if (now - t0 > 14000) return done();
			requestAnimationFrame(step);
		};
		requestAnimationFrame(step);
	});
	removeEventListener('keydown', onKey);
	for (const o of el.querySelectorAll('.opt')) o.classList.toggle('pick', o.dataset.k === chosen);
	await wait(1.2);
	el.classList.remove('on');
	return chosen;
}

// ---- The film
async function runBeat(b) {
	if (b.tilt) { await speak(b.s); return tilt(b.tilt, b.answer); }
	await Promise.all([speak(b.s), (async () => { for (const [n, a] of b.do ?? []) await CMD[n](a); })()]);
}
export async function film(ep) {
	reset();
	window.__station = {ep: ep.id, beat: -1, choices: []};
	S.setView([0, 3, 11], [0, 0.8, 0]);
	if (!FROM) for (const b of STATION.intro) await speak(b.s);
	const fast0 = FAST;
	for (const [i, b] of ep.beats.entries()) {
		window.__station.beat = i;
		FAST = S.fast = fast0 || i < FROM;
		const c = await runBeat(b);
		if (b.tilt) window.__station.choices.push(c);
		await wait(0.5);
	}
	frozen(false);
	for (const b of STATION.outro) await speak(b.s);
	caption('');
	window.__station.done = true;
}

// ---- The page: start screen (one tap), 5 seconds to put the glasses on, the film, then back.
export async function boot() {
	await voiceReady;
	const turn = stationTurn();
	const ep = STATION.episodes[Q.has('ep') ? Number(Q.get('ep')) % STATION.episodes.length : episodeOf(turn)];
	$('#eptitle').textContent = ep.title;
	St.init($('#stage'), {fast: FAST});
	({S, K, THREE, world, kid, crate, KIDS, ice} = St.parts());
	St.clearAll();
	document.querySelector('.stage-steps')?.remove();
	// A regular film: the RayNeo glasses only mirror the tablet's screen, large in front of the eyes. No
	// stereo. (?stereo for red-cyan glasses, if a station ever has them.)
	if (Q.has('stereo')) {
		S.glasses(true, {eyeSep: 0.12, plane: 8});
		S.tick(() => { const d = S.camera.position.distanceTo(S.target); S.plane(d, d / 55); });
	}
	window.__stationS = S;
	const go = async () => {
		$('#start').hidden = true;
		// all asked for at once, inside the tap, and never waited on (a browser may never answer)
		try { if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) DeviceMotionEvent.requestPermission().catch(() => {}); } catch {}
		try { document.documentElement.requestFullscreen?.()?.catch?.(() => {}); } catch {}
		try { navigator.wakeLock?.request('screen')?.catch?.(() => {}); } catch {}
		// unlock sound on this tap (an iPad plays audio only after a tap): a muted start of the first clip
		const first = VOICE[hashText(STATION.intro[0].s)];
		if (first) { AU.src = `../voice/${first}`; AU.muted = true; AU.play().then(() => { AU.pause(); AU.muted = false; }).catch(() => { AU.muted = false; }); }
		const cd = $('#count');
		cd.hidden = false;
		for (let n = FAST ? 0 : 5; n > 0; n--) { cd.querySelector('b').textContent = n; await wait(1); }
		cd.hidden = true;
		await film(ep);
		$('#done').hidden = false;
		// the next student starts from the beginning
		setTimeout(() => { if (!FAST) location.reload(); }, 25000);
	};
	$('#go').onclick = go;
	$('#go').disabled = false; $('#go').textContent = 'התחל';
	if (Q.has('auto')) go();
}
