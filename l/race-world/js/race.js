// "The desert race track" (lesson 16): an open-air track at sunset with four racers, a distance
// scale and a stopwatch, and the class race car in its garage (it gets parts as the class plays).
// The beats only set numbers in the scene state (BASE below) and the picture follows:
//   track   the track is shown · show: the racers on the start line ('cheetah,car,ostrich,tortoise')
//   go      '' | a run name in RUNS: the run starts from t = 0 when it changes, and plays in real time
//   graph   the live position-time graph (main.js draws it from RUNS and wire.tau)
//   flag    a flag at this distance in metres (0 = none) · garage: the class car's pad
// Scale: the track is 120 m long, drawn 24 units long (K = 0.2 units per metre).
// Speeds (the lesson's race, not world records): cheetah 30 m/s, car 25 m/s (90 km/h) or 20 m/s
// (72 km/h, the big race), ostrich 20 m/s, tortoise 0.5 m/s.
import * as THREE from 'three';

export const BASE = {track: 0, show: '', go: '', graph: 0, flag: 0, garage: 0};
export const nextState = (prev, set = {}) => ({...prev, ...set});
export function blendState(a, b, k) {
	const s = {};
	for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
		const x = a[key], y = b[key];
		s[key] = typeof x === 'number' && typeof y === 'number' ? x + (y - x) * k : (k < 0.5 ? x : y) ?? y ?? x;
	}
	return s;
}

export const LEN = 120;
const K = 0.2, X0 = -12, Z = {cheetah: -6, car: -8, ostrich: -10, tortoise: -12};
export const LANES = Object.keys(Z);
export const RACER = {
	cheetah: {name: 'ברדלס', icon: '🐆', color: '#ffb020'},
	car: {name: 'מכונית', icon: '🚗', color: '#ff5a5f'},
	ostrich: {name: 'יען', icon: '🦤', color: '#5aa2ff'},
	tortoise: {name: 'צב', icon: '🐢', color: '#7ee081'},
};
// A run: for each racer, segments [speed m/s, seconds] (speed 0 = standing still).
export const RUNS = {
	r1: {cheetah: [[30, 4]], car: [[25, 4.8]], ostrich: [[20, 6]]},
	r4: {cheetah: [[30, 4]], car: [[25, 4]], ostrich: [[20, 4]]},
	ost3: {ostrich: [[20, 3]]},
	car100: {car: [[25, 4]]},
	graph: {cheetah: [[30, 4]], car: [[25, 2], [0, 2], [25, 2.8]], ostrich: [[20, 6]], tortoise: [[0.5, 8]]},
	big: {cheetah: [[30, 4]], car: [[20, 6]], ostrich: [[20, 6]]},
};
export const runLength = (run) => Math.max(...Object.values(run).map((sg) => sg.reduce((a, [, d]) => a + d, 0)));
export function posAt(segs, t) {
	let x = 0, left = t;
	for (const [v, d] of segs) { if (left < d) return {x: x + v * left, v, done: false}; x += v * d; left -= d; }
	return {x, v: 0, done: true};
}
export const endTime = (segs) => segs.reduce((a, [, d]) => a + d, 0);

export const SPOTS = {track: new THREE.Vector3(0, 0, -9), garage: new THREE.Vector3(16, 0, 4)};

function canvasTex(w, h, draw) {
	const c = document.createElement('canvas'); c.width = w; c.height = h;
	draw(c.getContext('2d'), w, h);
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({color, roughness: 0.6, ...o});
const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; return o; };
function textSprite(text, {size = 64, color = '#fff', bg = 'rgba(15,23,42,.82)', w = 256, h = 96, scale = 1} = {}) {
	const tex = canvasTex(w, h, (g) => {
		g.fillStyle = bg; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 18); g.fill();
		g.fillStyle = color; g.font = `800 ${size}px Heebo, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr'; g.fillText(text, w / 2, h / 2 + 3);
	});
	const s = new THREE.Sprite(new THREE.SpriteMaterial({map: tex, depthWrite: false, transparent: true}));
	s.scale.set((w / h) * 0.6 * scale, 0.6 * scale, 1); return s;
}

// ---- The racers: low-poly figures with a run cycle ----------------------------------------------
function cheetah() {
	const g = new THREE.Group(), fur = new THREE.MeshStandardMaterial({roughness: 0.8, map: canvasTex(256, 128, (c, w, h) => {
		c.fillStyle = '#e8a83a'; c.fillRect(0, 0, w, h);
		for (let i = 0; i < 140; i++) { c.fillStyle = '#2a1a0a'; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, 3 + Math.random() * 4, 0, Math.PI * 2); c.fill(); }
	})});
	const body = mesh(new THREE.CapsuleGeometry(0.22, 0.9, 6, 12), fur, 0, 0.62, 0); body.rotation.z = Math.PI / 2; g.add(body);
	const head = mesh(new THREE.SphereGeometry(0.2, 14, 10), fur, 0.72, 0.74, 0); head.scale.set(1.15, 0.9, 0.9); g.add(head);
	const snout = mesh(new THREE.SphereGeometry(0.09, 10, 8), mat(0xf3d9a6), 0.9, 0.7, 0); g.add(snout);
	for (const z of [-0.09, 0.09]) { const e = mesh(new THREE.ConeGeometry(0.06, 0.1, 6), fur, 0.66, 0.94, z); g.add(e); }
	const tail = mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.75, 8), fur, -0.82, 0.72, 0); tail.rotation.z = 1.1; g.add(tail);
	const legs = [];
	for (const [x, z] of [[0.38, 0.1], [0.38, -0.1], [-0.38, 0.1], [-0.38, -0.1]]) {
		const pivot = new THREE.Group(); pivot.position.set(x, 0.56, z); g.add(pivot);
		const l = mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.56, 8), fur, 0, -0.28, 0); pivot.add(l); legs.push(pivot);
	}
	g.userData = {legs, body, stride: 7, height: 1};
	return g;
}
function ostrich() {
	const g = new THREE.Group(), feather = mat(0x1d1f24, {roughness: 0.9}), skin = mat(0xe9a6a0), white = mat(0xf2f2f2);
	const body = mesh(new THREE.SphereGeometry(0.42, 16, 12), feather, 0, 1.25, 0); body.scale.set(1.3, 0.85, 0.9); g.add(body);
	const tail = mesh(new THREE.SphereGeometry(0.18, 10, 8), white, -0.55, 1.35, 0); g.add(tail);
	const neck = mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.95, 8), skin, 0.38, 1.9, 0); neck.rotation.z = -0.2; g.add(neck);
	const head = mesh(new THREE.SphereGeometry(0.11, 12, 8), skin, 0.5, 2.38, 0); g.add(head);
	const beak = mesh(new THREE.ConeGeometry(0.04, 0.16, 8), mat(0xffc46b), 0.64, 2.36, 0); beak.rotation.z = -Math.PI / 2; g.add(beak);
	const legs = [];
	for (const z of [0.12, -0.12]) {
		const pivot = new THREE.Group(); pivot.position.set(0.05, 1.05, z); g.add(pivot);
		const l = mesh(new THREE.CylinderGeometry(0.04, 0.035, 1.05, 8), skin, 0, -0.52, 0); pivot.add(l); legs.push(pivot);
	}
	g.userData = {legs, body, stride: 5, height: 2.6};
	return g;
}
function car(color = 0xe53935) {
	const g = new THREE.Group(), paint = mat(color, {metalness: 0.5, roughness: 0.3});
	g.add(mesh(new THREE.BoxGeometry(1.9, 0.38, 0.9), paint, 0, 0.42, 0));
	const cabin = mesh(new THREE.BoxGeometry(0.95, 0.34, 0.8), mat(0x1c2a3a, {metalness: 0.4, roughness: 0.15}), -0.1, 0.78, 0); g.add(cabin);
	const wheels = [];
	for (const [x, z] of [[0.62, 0.46], [0.62, -0.46], [-0.62, 0.46], [-0.62, -0.46]]) {
		const w = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 16), mat(0x15171c), x, 0.22, z); w.rotation.x = Math.PI / 2; g.add(w); wheels.push(w);
	}
	for (const z of [0.3, -0.3]) g.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({color: 0xfff3c4, toneMapped: false}), 0.96, 0.46, z));
	g.userData = {legs: [], wheels, height: 1.2};
	return g;
}
function tortoise() {
	const g = new THREE.Group(), shell = mesh(new THREE.SphereGeometry(0.42, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x3f7d3a, {roughness: 0.7}), 0, 0.12, 0);
	shell.scale.set(1.2, 0.8, 1); g.add(shell);
	const skin = mat(0x9bbf6a);
	g.add(mesh(new THREE.SphereGeometry(0.13, 10, 8), skin, 0.56, 0.2, 0));
	const legs = [];
	for (const [x, z] of [[0.3, 0.3], [0.3, -0.3], [-0.3, 0.3], [-0.3, -0.3]]) { const l = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 8), skin, x, 0.08, z); g.add(l); legs.push(l); }
	g.userData = {legs: [], body: shell, height: 0.7, slow: legs};
	return g;
}

// ---- The class race car: it gets a part at each energy total (all year) ---------------------
export const CAR_PARTS = [0, 300, 1000, 2500, 5000, 9000, 15000];
function classCar() {
	const g = new THREE.Group();
	const pad = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.22, 48), mat(0x2b3442, {metalness: 0.5, roughness: 0.35})); pad.position.y = 0.11; pad.receiveShadow = true; g.add(pad);
	const ring = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.05, 8, 64), new THREE.MeshBasicMaterial({color: 0xffc23d, toneMapped: false})); ring.rotation.x = Math.PI / 2; ring.position.y = 0.23; g.add(ring);
	const top = new THREE.Group(); top.position.y = 0.24; g.add(top);
	const grey = mat(0x7b8494, {metalness: 0.7, roughness: 0.35});
	const chassis = mesh(new THREE.BoxGeometry(3.2, 0.14, 1.3), grey, 0, 0.36, 0); top.add(chassis);
	const seat = mesh(new THREE.BoxGeometry(0.5, 0.45, 0.6), mat(0x1f2430), -0.25, 0.62, 0); top.add(seat);
	const parts = [];
	// 1 wheels
	const wheels = new THREE.Group(); top.add(wheels);
	for (const [x, z] of [[1.05, 0.78], [1.05, -0.78], [-1.05, 0.82], [-1.05, -0.82]]) { const w = mesh(new THREE.CylinderGeometry(x < 0 ? 0.42 : 0.34, x < 0 ? 0.42 : 0.34, x < 0 ? 0.36 : 0.26, 20), mat(0x15171c), x, x < 0 ? 0.42 : 0.34, z); w.rotation.x = Math.PI / 2; wheels.add(w); }
	parts.push(wheels);
	// 2 engine
	const engine = new THREE.Group(); top.add(engine);
	engine.add(mesh(new THREE.BoxGeometry(0.8, 0.5, 0.8), mat(0x3a3f4b, {metalness: 0.8, roughness: 0.3}), -0.95, 0.68, 0));
	for (const z of [-0.22, 0, 0.22]) engine.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 10), mat(0xc0c6d2, {metalness: 0.9, roughness: 0.2}), -1.1, 1.0, z));
	parts.push(engine);
	// 3 body and spoiler
	const body = new THREE.Group(); top.add(body);
	const shell = mesh(new THREE.BoxGeometry(2.6, 0.32, 1.1), mat(0x8a93a3, {metalness: 0.6, roughness: 0.3}), 0.25, 0.56, 0); body.add(shell);
	const nose = mesh(new THREE.ConeGeometry(0.55, 1.0, 4), shell.material, 1.95, 0.52, 0); nose.rotation.z = -Math.PI / 2; nose.rotation.x = Math.PI / 4; nose.scale.set(1, 1, 0.6); body.add(nose);
	const spoiler = mesh(new THREE.BoxGeometry(0.35, 0.06, 1.7), mat(0x1f2430), -1.55, 1.3, 0); body.add(spoiler);
	for (const z of [-0.5, 0.5]) body.add(mesh(new THREE.BoxGeometry(0.06, 0.6, 0.06), mat(0x1f2430), -1.5, 1.0, z));
	parts.push(body);
	// 4 race paint (recolours the body) — a stripe and a number
	const stripe = mesh(new THREE.BoxGeometry(2.62, 0.02, 0.3), new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.4}), 0.25, 0.73, 0); top.add(stripe);
	parts.push(stripe);
	// 5 turbo: two exhaust flames
	const turbo = new THREE.Group(); top.add(turbo);
	for (const z of [-0.3, 0.3]) { const f = mesh(new THREE.ConeGeometry(0.12, 0.6, 10), new THREE.MeshBasicMaterial({color: 0x5ad1ff, transparent: true, opacity: 0.85, toneMapped: false}), -1.75, 0.55, z); f.rotation.z = Math.PI / 2; turbo.add(f); }
	parts.push(turbo);
	// 6 the gold cup
	const cup = new THREE.Group(); cup.position.set(0, 0, -2.4); g.add(cup);
	const gold = mat(0xffc23d, {metalness: 0.95, roughness: 0.2, emissive: 0x332200});
	cup.add(mesh(new THREE.CylinderGeometry(0.25, 0.32, 0.2, 16), gold, 0, 0.35, 0), mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 10), gold, 0, 0.65, 0), mesh(new THREE.CylinderGeometry(0.38, 0.12, 0.55, 20, 1, true), gold, 0, 1.1, 0));
	parts.push(cup);
	g.userData = {parts, shell, top};
	return g;
}

export class RaceWorld {
	constructor(scene) {
		this.group = new THREE.Group(); scene.add(this.group);
		this.tau = 0; this.run = ''; this.energy = -1;
		// ---- the track ----
		const track = new THREE.Group(); this.group.add(track); this.track = track;
		const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(30, 9.5), new THREE.MeshStandardMaterial({color: 0x3a3d45, roughness: 0.9, map: canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#3a3d45'; c.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } })}));
		asphalt.rotation.x = -Math.PI / 2; asphalt.position.set(0, 0.03, -9); asphalt.receiveShadow = false; track.add(asphalt);
		const white = new THREE.MeshBasicMaterial({color: 0xf4f4f4});
		for (const z of [-5, -7, -9, -11, -13]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(28, 0.06), white); l.rotation.x = -Math.PI / 2; l.position.set(0, 0.045, z); track.add(l); }
		const startLine = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 8), white); startLine.rotation.x = -Math.PI / 2; startLine.position.set(X0, 0.047, -9); track.add(startLine);
		const checker = canvasTex(64, 512, (c, w, h) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 2; x++) { c.fillStyle = (x + y) % 2 ? '#111' : '#fff'; c.fillRect(x * 32, y * 32, 32, 32); } });
		const finish = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 8), new THREE.MeshBasicMaterial({map: checker})); finish.rotation.x = -Math.PI / 2; finish.position.set(X0 + LEN * K, 0.047, -9); track.add(finish);
		// finish arch
		const pole = mat(0xe6e9ef, {metalness: 0.6});
		for (const z of [-4.4, -13.6]) track.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 4, 10), pole, X0 + LEN * K, 2, z));
		const banner = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.8, 9.4), [0, 0, 0, 0, 1, 1].map((k) => k ? new THREE.MeshBasicMaterial({map: canvasTex(1024, 96, (c, w, h) => { c.fillStyle = '#ff3d6e'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 64px Heebo'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🏁  סיום · 120 m  🏁', w / 2, h / 2 + 4); })}) : mat(0xff3d6e)));
		banner.position.set(X0 + LEN * K, 4.0, -9); track.add(banner);
		// distance posts every 20 m on the near side
		for (let m = 0; m <= LEN; m += 20) {
			const x = X0 + m * K;
			track.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 8), pole, x, 0.45, -4.5));
			const s = textSprite(`${m} m`, {size: 54, scale: 0.9}); s.position.set(x, 1.15, -4.5); track.add(s);
		}
		// grandstand with a crowd
		const stand = new THREE.Group(); stand.position.set(0, 0, -17); track.add(stand);
		for (let i = 0; i < 4; i++) { const step = mesh(new THREE.BoxGeometry(30, 0.6, 1.4), mat(0x8a5a3c, {roughness: 0.85}), 0, 0.3 + i * 0.6, -i * 1.4); step.scale.y = 1 + i * 2; step.position.y = (0.6 * (1 + i * 2)) / 2; stand.add(step); }
		const N = 220, crowd = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshStandardMaterial({roughness: 0.7}), N), o = new THREE.Object3D(), col = new THREE.Color();
		for (let i = 0; i < N; i++) { const row = i % 4; o.position.set(-14 + Math.random() * 28, 0.6 * (1 + row * 2) + 0.25, -row * 1.4 - 0.2); o.updateMatrix(); crowd.setMatrixAt(i, o.matrix); crowd.setColorAt(i, col.setHSL(Math.random(), 0.7, 0.55)); }
		stand.add(crowd); this.crowd = crowd;
		// cacti along the far side
		const cactus = mat(0x3f8f4a, {roughness: 0.8});
		for (const [x, z] of [[-16, -3], [17, -3], [-17, -14], [18, -12], [-20, 6], [22, 10]]) {
			const c = new THREE.Group(); c.position.set(x, 0, z); this.group.add(c);
			c.add(mesh(new THREE.CapsuleGeometry(0.28, 2.2, 4, 10), cactus, 0, 1.4, 0));
			const arm = mesh(new THREE.CapsuleGeometry(0.18, 0.7, 4, 8), cactus, 0.42, 1.6, 0); c.add(arm);
		}
		// ---- the racers ----
		this.racers = {cheetah: cheetah(), car: car(), ostrich: ostrich(), tortoise: tortoise()};
		for (const [k, r] of Object.entries(this.racers)) { r.position.set(X0 - 0.9, 0.02, Z[k]); r.visible = false; track.add(r); }
		this.pos = Object.fromEntries(LANES.map((k) => [k, 0]));
		this.done = {};
		// the flag at a distance
		const flag = new THREE.Group(); track.add(flag); this.flag = flag;
		flag.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 8), pole, 0, 1.1, 0));
		const cloth = mesh(new THREE.PlaneGeometry(0.9, 0.55), new THREE.MeshStandardMaterial({color: 0x5aa2ff, side: THREE.DoubleSide}), 0.45, 1.9, 0); flag.add(cloth);
		flag.visible = false;
		// ---- the garage with the class car ----
		this.garage = classCar(); this.garage.position.copy(SPOTS.garage); this.garage.rotation.y = -0.5; this.group.add(this.garage);
		this.setEnergy(0);
	}
	setEnergy(n) {
		if (n === this.energy) return; this.energy = n;
		const {parts} = this.garage.userData;
		parts.forEach((p, i) => { p.visible = n >= CAR_PARTS[i + 1]; });
		this.garage.userData.shell.material.color.set(n >= CAR_PARTS[4] ? 0xe53935 : 0x8a93a3);
	}
	// world position of a named spot (for labels)
	at(name) {
		const [k, part] = name.split(':');
		const r = this.racers[k];
		if (r) return r.position.clone().add(new THREE.Vector3(0, part === 'low' ? -0.2 : r.userData.height + 0.35, 0));
		if (name === 'clock') return new THREE.Vector3(0, 5.6, -9);
		if (name === 'flag') return this.flag.position.clone().add(new THREE.Vector3(0, 2.5, 0));
		if (name === 'garage') return this.garage.position.clone().add(new THREE.Vector3(0, 2.6, 0));
		return new THREE.Vector3();
	}
	update(s, t, dt) {
		this.track.visible = s.track > 0.01;
		this.garage.visible = s.garage > 0.5 || s.track < 0.5;
		const run = RUNS[s.go];
		if (s.go !== this.run) { this.run = s.go; this.tau = 0; this.done = {}; }
		if (run) this.tau += dt;
		const shown = run ? Object.keys(run) : String(s.show || '').split(',').filter(Boolean);
		for (const k of LANES) {
			const r = this.racers[k], on = shown.includes(k);
			r.visible = on && this.track.visible;
			let x = 0, v = 0;
			if (run?.[k]) { const p = posAt(run[k], this.tau); x = Math.min(p.x, LEN + 6); v = p.done ? 0 : p.v; if (p.done && this.done[k] == null) this.done[k] = endTime(run[k]); }
			this.pos[k] = x;
			r.position.x = X0 - 0.9 + x * K;
			const u = r.userData, phase = t * (v > 0 ? 4 + v * 0.35 : 0);
			u.legs.forEach((l, i) => { l.rotation.z = v > 0 ? Math.sin(phase + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.6 : 0)) * 0.7 : 0; });
			if (u.body && v > 0) u.body.position.y = (k === 'ostrich' ? 1.25 : k === 'tortoise' ? 0.12 : 0.62) + Math.abs(Math.sin(phase)) * 0.06;
			u.wheels?.forEach((w) => { w.rotation.y -= v * K * dt / 0.22; });
		}
		this.flag.visible = s.flag > 0.5 && this.track.visible;
		this.flag.position.set(X0 + s.flag * K, 0, -4.6);
		// the crowd bounces while a run plays
		if (run && this.tau < runLength(run) + 1) this.crowd.position.y = Math.abs(Math.sin(t * 9)) * 0.08; else this.crowd.position.y = 0;
		const turbo = this.garage.userData.parts[4]; if (turbo.visible) turbo.children.forEach((f, i) => { f.scale.y = 0.8 + 0.3 * Math.sin(t * 20 + i); });
		this.garage.userData.top.rotation.y = Math.sin(t * 0.3) * 0.15;
	}
}
