// "The test track": a 40 m track in the hangar, with a mark every metre and a number every 5 m, a start
// line, a tree at 20 m (a second reference point) and two small cars. The beats only set numbers in the
// scene state (BASE below) and the picture follows:
//   x1, x2  where each car stands when no run is playing (metres from the start line)
//   car2    the blue car is on the track
//   ref     the reference point: the numbers on the track count from it (0 = start line, 20 = the tree)
//   go      the name of a run in RUNS; a new name starts that run from t = 0 (the stopwatch restarts)
//   dots    each car drops a dot every second while it runs (the paper-tape strip of the grade-7 unit)
//   clock   the stopwatch over the track · graph: the live position-time graph · odo: the odometer
//
// A run is a list of legs [seconds, metres per second]; v = 0 is a stop and v < 0 drives back.
import * as THREE from 'three';

export const BASE = {x1: 0, x2: 0, car2: 0, ref: 0, go: '', dots: 0, clock: 0, graph: 0, odo: 0};
export const nextState = (prev, set = {}) => ({...prev, ...set});
export function blendState(a, b, k) {
	const s = {};
	for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
		const x = a[key], y = b[key];
		s[key] = typeof x === 'number' && typeof y === 'number' ? x + (y - x) * k : (k < 0.5 ? x : y) ?? y ?? x;
	}
	return s;
}

// Every run the lesson plays. The numbers are the lesson's own (content.js says the same in words).
export const RUNS = {
	fwd10: {c1: {x0: 0, legs: [[5, 2]]}},                              // 2 m/s for 5 s → 10 m
	fwdback: {c1: {x0: 0, legs: [[4, 2], [1, 0], [2, -1.5]]}},         // 8 m on, 3 m back: x = 5 m, path 11 m
	race: {c1: {x0: 0, legs: [[5, 2]]}, c2: {x0: 0, legs: [[5, 4]]}},  // red 2 m/s, blue 4 m/s: 10 m and 20 m
	steady: {c1: {x0: 0, legs: [[8, 3]]}},                             // 3 m/s for 8 s → 24 m, equal dots
	stopgo: {c1: {x0: 0, legs: [[3, 4], [3, 0], [3, 4]]}},             // 12 m, a 3 s stop, 12 m more
	avg: {c1: {x0: 0, legs: [[5, 6], [3, 0], [2, 5]]}},                // 30 m, stop 3 s, 10 m: 40 m in 10 s
};
export const runLength = (run) => Math.max(...['c1', 'c2'].map((c) => (run?.[c]?.legs ?? []).reduce((a, [d]) => a + d, 0)));
// Where a car is after tau seconds of its run: position x, path travelled d, speed v.
export function posAt(car, tau) {
	let x = car.x0, d = 0, left = Math.max(0, tau), v = 0;
	for (const [dur, sp] of car.legs) {
		const k = Math.min(dur, left); x += sp * k; d += Math.abs(sp) * k; left -= k; v = sp;
		if (left <= 0) { if (k >= dur) v = sp; break; }
	}
	if (left > 0) v = 0;
	return {x, d, v};
}

const M = 0.5, X0 = -10, Z = -3, Y = 0; // world units per metre; where 0 m is; the track's line
export const TRACK = {M, X0, Z, Y, LEN: 40};
const wx = (m) => X0 + m * M;

function canvasTex(w, h, draw) {
	const c = document.createElement('canvas'); c.width = w; c.height = h;
	draw(c.getContext('2d'), w, h);
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return {t, c};
}
function numberSprite() {
	const {t, c} = canvasTex(256, 128, () => {});
	const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: t, transparent: true, depthWrite: false}));
	sp.scale.set(1.5, 0.75, 1);
	sp.setText = (txt, hot = false) => {
		const g = c.getContext('2d'); g.clearRect(0, 0, 256, 128);
		g.font = '800 84px Heebo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr';
		g.lineWidth = 14; g.strokeStyle = '#0b0f1a'; g.lineJoin = 'round'; g.strokeText(txt, 128, 66);
		g.fillStyle = hot ? '#ffe14d' : '#ffffff'; g.fillText(txt, 128, 66); t.needsUpdate = true;
	};
	return sp;
}

// A small car along +x: body, cabin, four wheels that turn with the speed.
function makeCar(color) {
	const g = new THREE.Group();
	const paint = new THREE.MeshStandardMaterial({color, roughness: 0.35, metalness: 0.35, emissive: color, emissiveIntensity: 0.12});
	const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.36, 0.78), paint); body.position.y = 0.38; body.castShadow = true; g.add(body);
	const cab = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.3, 0.66), new THREE.MeshStandardMaterial({color: 0x1b2433, roughness: 0.15, metalness: 0.6})); cab.position.set(-0.1, 0.7, 0); cab.castShadow = true; g.add(cab);
	const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 0.6), new THREE.MeshBasicMaterial({color: 0xfff3c0, toneMapped: false})); lamp.position.set(0.76, 0.42, 0); g.add(lamp);
	const tyre = new THREE.MeshStandardMaterial({color: 0x15171c, roughness: 0.8});
	const rim = new THREE.MeshStandardMaterial({color: 0xcfd6e0, metalness: 0.8, roughness: 0.3});
	g.wheels = [];
	for (const [x, z] of [[0.48, 0.4], [-0.48, 0.4], [0.48, -0.4], [-0.48, -0.4]]) {
		const w = new THREE.Group(); w.position.set(x, 0.2, z);
		const t = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 20), tyre); t.rotation.x = Math.PI / 2; w.add(t);
		const r = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.15), rim); w.add(r);
		g.add(w); g.wheels.push(w);
	}
	return g;
}

export class MotionWorld {
	constructor(scene) {
		const g = this.group = new THREE.Group(); scene.add(g);
		this.tau = 0; this.go = ''; this.k1 = {x: 0, d: 0, v: 0}; this.k2 = {x: 0, d: 0, v: 0}; this.ref = 0;

		// the track: dark asphalt with white edges, a mark every metre, a long mark and a number every 5 m
		const len = 44 * M;
		const asphalt = canvasTex(1024, 64, (c, w, h) => { c.fillStyle = '#23262d'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }).t;
		const lane = new THREE.Mesh(new THREE.PlaneGeometry(len, 2.6), new THREE.MeshStandardMaterial({map: asphalt, roughness: 0.85}));
		lane.rotation.x = -Math.PI / 2; lane.position.set(wx(20), 0.015, Z); lane.receiveShadow = true; g.add(lane);
		const white = new THREE.MeshBasicMaterial({color: 0xf1f5f9, toneMapped: false});
		for (const dz of [-1.25, 1.25]) { const e = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.06), white); e.rotation.x = -Math.PI / 2; e.position.set(wx(20), 0.02, Z + dz); g.add(e); }
		for (let m = 0; m <= 40; m++) {
			const big = m % 5 === 0, t = new THREE.Mesh(new THREE.PlaneGeometry(big ? 0.07 : 0.035, big ? 2.5 : 0.5), white);
			t.rotation.x = -Math.PI / 2; t.position.set(wx(m), 0.022, big ? Z : Z + 1.0); g.add(t);
		}
		this.nums = [];
		for (let m = 0; m <= 40; m += 5) { const sp = numberSprite(); sp.position.set(wx(m), 0.45, Z + 1.95); sp.userData.m = m; g.add(sp); this.nums.push(sp); }
		this.unit = numberSprite(); this.unit.position.set(wx(42.2), 0.45, Z + 1.95); this.unit.setText('m'); g.add(this.unit);
		this.paintNums(0);

		// the start line (a chequered strip) and its flag
		const check = canvasTex(64, 256, (c) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? '#111' : '#fff'; c.fillRect(i * 32, j * 32, 32, 32); } }).t;
		const sl = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 2.5), new THREE.MeshBasicMaterial({map: check})); sl.rotation.x = -Math.PI / 2; sl.position.set(wx(0) - 0.15, 0.025, Z); g.add(sl);
		const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 10), new THREE.MeshStandardMaterial({color: 0xcbd5e1, metalness: 0.7, roughness: 0.3})); pole.position.set(wx(0) - 0.2, 1.1, Z - 1.5); g.add(pole);
		this.flag = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5, 8, 1), new THREE.MeshStandardMaterial({map: check, side: THREE.DoubleSide})); this.flag.position.set(wx(0) + 0.2, 1.95, Z - 1.5); g.add(this.flag);

		// the tree at 20 m, beside the track
		const tree = this.tree = new THREE.Group(); tree.position.set(wx(20), 0, Z - 2.3); g.add(tree);
		const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.6, 12), new THREE.MeshStandardMaterial({color: 0x6b4423, roughness: 0.9})); trunk.position.y = 0.8; trunk.castShadow = true; tree.add(trunk);
		const leaf = new THREE.MeshStandardMaterial({color: 0x2f9e55, roughness: 0.8, emissive: 0x0b3d1d, emissiveIntensity: 0.25});
		for (const [x, y, r] of [[0, 2.1, 0.85], [0.45, 1.75, 0.55], [-0.45, 1.8, 0.6], [0, 2.7, 0.55]]) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leaf); b.position.set(x, y, 0); b.castShadow = true; tree.add(b); }

		// the reference point: a glowing ring on the track and a post with "0"
		const glow = new THREE.MeshBasicMaterial({color: 0xffe14d, transparent: true, opacity: 0.9, toneMapped: false});
		this.refG = new THREE.Group(); g.add(this.refG);
		const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 40), glow); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; this.refG.add(ring);
		const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 8), glow); post.position.set(0, 0.7, -1.3); this.refG.add(post);
		this.refG.position.set(wx(0), 0, Z);

		// the two cars, and the dots each drops every second
		this.car1 = makeCar(0xe5383b); this.car2 = makeCar(0x2f7bff); g.add(this.car1, this.car2);
		this.car1.position.set(wx(0), Y, Z + 0.55); this.car2.position.set(wx(0), Y, Z - 0.55);
		this.star = this.car1;
		const dotGeo = new THREE.CircleGeometry(0.2, 20);
		this.dots = [0xff6b6e, 0x6aa4ff].map((c) => { const im = new THREE.InstancedMesh(dotGeo, new THREE.MeshBasicMaterial({color: c, toneMapped: false}), 64); im.count = 0; im.rotation.x = 0; g.add(im); return im; });
		this.dotN = [0, 0];

		// the stopwatch over the middle of the track
		const sw = canvasTex(512, 200, () => {});
		this.swTex = sw; this.sw = new THREE.Sprite(new THREE.SpriteMaterial({map: sw.t, transparent: true, depthWrite: false}));
		this.sw.scale.set(3.4, 1.33, 1); this.sw.position.set(wx(20), 4.9, Z - 1); g.add(this.sw); this.swShown = '';
	}

	paintNums(ref) {
		const r = Math.round(ref);
		for (const sp of this.nums) { const v = sp.userData.m - r; sp.setText(v < 0 ? `−${-v}` : `${v}`, v === 0); }
		this.refShown = r;
	}

	drawWatch(tau) {
		const txt = `${tau.toFixed(1)} s`;
		if (txt === this.swShown) return; this.swShown = txt;
		const g = this.swTex.c.getContext('2d'), w = 512, h = 200;
		g.clearRect(0, 0, w, h);
		g.fillStyle = 'rgba(11,17,30,.92)'; g.strokeStyle = '#7de8ff'; g.lineWidth = 8;
		g.beginPath(); g.roundRect(8, 8, w - 16, h - 16, 40); g.fill(); g.stroke();
		g.font = '800 104px Heebo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr';
		g.fillStyle = '#7dfcff'; g.fillText(`⏱ ${txt}`, w / 2, h / 2 + 6);
		this.swTex.t.needsUpdate = true;
	}

	// anchor points for the screen labels
	at(name) {
		switch (name) {
			case 'car1': return this.car1.position.clone().add(new THREE.Vector3(0, 1.45, 0));
			case 'car2': return this.car2.position.clone().add(new THREE.Vector3(0, 1.45, -0.2));
			case 'ref': return new THREE.Vector3(this.refG.position.x, 1.75, Z - 1.3);
			case 'tree': return this.tree.position.clone().add(new THREE.Vector3(0, 3.5, 0));
			case 'track': return new THREE.Vector3(wx(20), 0.2, Z + 2.6);
		}
		return new THREE.Vector3(0, 1, Z);
	}

	update(s, t, dt) {
		const run = RUNS[s.go];
		if (s.go !== this.go) { this.go = s.go; this.tau = 0; this.dotN = [0, 0]; this.dots.forEach((d) => { d.count = 0; }); }
		if (run) this.tau = Math.min(this.tau + dt, runLength(run) + 0.001);
		const tau = this.tau;
		this.k1 = run?.c1 ? posAt(run.c1, tau) : {x: s.x1, d: 0, v: 0};
		this.k2 = run?.c2 ? posAt(run.c2, tau) : {x: s.x2, d: 0, v: 0};
		const show2 = s.car2 > 0.5 || !!run?.c2;
		this.car2.visible = show2;
		[[this.car1, this.k1], [this.car2, this.k2]].forEach(([car, k], i) => {
			const prev = car.position.x;
			car.position.x = wx(k.x);
			const moved = car.position.x - prev;
			for (const w of car.wheels) w.rotation.z -= moved / 0.2;
			car.rotation.y = k.v < -0.01 ? Math.PI : 0;
			car.position.y = Y + (Math.abs(k.v) > 0.01 ? Math.sin(t * 30 + i) * 0.008 : 0);
		});
		// dots: one each whole second of the run, under the car
		if (run && s.dots > 0.5) {
			[['c1', this.k1, 0], ['c2', this.k2, 1]].forEach(([c, k, i]) => {
				if (!run[c]) return;
				const want = Math.floor(tau + 1e-6) + 1; // a dot at t = 0, 1, 2, ...
				while (this.dotN[i] < want && this.dotN[i] < 64) {
					const p = posAt(run[c], this.dotN[i]);
					const m4 = new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(wx(p.x), 0.045, Z + (i ? -0.75 : 0.75));
					this.dots[i].setMatrixAt(this.dotN[i], m4); this.dotN[i]++; this.dots[i].count = this.dotN[i]; this.dots[i].instanceMatrix.needsUpdate = true;
				}
			});
		}
		this.dots.forEach((d) => { d.visible = s.dots > 0.5; });
		// the reference point
		this.refG.position.x = wx(s.ref);
		// the numbers change once, when the ring arrives (not at every whole metre on the way)
		for (const r of [0, 20]) if (Math.abs(s.ref - r) < 0.05 && this.refShown !== r) this.paintNums(r);
		// the stopwatch
		this.sw.visible = s.clock > 0.5;
		if (this.sw.visible) this.drawWatch(run ? tau : 0);
		this.flag.rotation.y = Math.sin(t * 2.2) * 0.25;
	}
}
