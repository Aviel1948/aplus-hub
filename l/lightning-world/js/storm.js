// "הברק של נאמק" (lesson 18): a stormy green plain, far out past the colony's gate. The class follows
// one storm: ice and hail collide inside the cloud and the charge separates (+ up, − down), the cloud's
// negative base draws + to the ground below (induction, most on the high rock), the charge jumps through
// the air (the strike), the hot channel, the light that arrives at once and the sound that comes later,
// and the lightning rod on a building. The class energy ball for the game floats beside the plain.
// The beats only set numbers in the scene state (BASE below); each value eases to its target at its own
// pace (RATE), so a jump back into the lesson shows the right picture.
//   space  the storm world is shown · dark: how dark the storm sky is (0..1)
//   rub    ice crystals rise and hail falls inside the cloud · sep: the charge separates (+ up, − down)
//   ind    the ground charges move: + gathers under the cloud and on the rock, − moves away
//   bolt   a counter: each step up fires one strike (to the rod when it is up, else to the rock)
//   zap    the hot channel stays lit · boom: a counter: each step up sends the light and sound rings
//   rod    the building's lightning rod · ball: the class energy ball (its size: setBall)
import * as THREE from 'three';
import {BASE as CBASE} from './colony.js?v=1720-0100';

export const BASE = {...CBASE, space: 0, dark: 0, rub: 0, sep: 0, ind: 0, bolt: 0, zap: 0, boom: 0, rod: 0, ball: 0};
export const nextState = (prev, set = {}) => ({...prev, ...set});
export function blendState(a, b, k) {
	const s = {};
	for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
		const x = a[key], y = b[key];
		if (key === 'bolt' || key === 'boom') { s[key] = k < 0.5 ? x : y; continue; } // counters jump, they do not ease
		s[key] = typeof x === 'number' && typeof y === 'number' ? x + (y - x) * k : (k < 0.5 ? x : y) ?? y ?? x;
	}
	return s;
}
const RATE = {dark: 2, rub: 1.2, sep: 3.5, ind: 3.5, zap: 0.4, rod: 1.2, ball: 1};

export const O = new THREE.Vector3(0, 0, 1500);           // the middle of the plain, under the cloud
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const at = (base, x, y, z) => base.clone().add(V3(x, y, z));
const CLOUD = at(O, 0, 60, 0);
const MESA = at(O, -25, 0, -10);                           // the high rock the strikes hit
const HOUSE = at(O, 32, 0, 12);                            // the building with the rod
const OBS = at(O, 0, 0, 132);                              // the observer, far from the strike
const BALLP = at(O, -70, 16, 70);                          // the class energy ball
export const SPACE_SHOTS = {
	storm: [at(O, 0, 22, 135), at(O, 0, 30, 0)],
	cloud: [at(O, 0, 58, 105), CLOUD.clone()],
	inside: [at(O, -18, 60, 34), CLOUD.clone()],
	ground: [at(O, 8, 12, 60), at(O, -6, 5, 0)],
	mesa: [at(O, -6, 16, 34), at(MESA, 0, 10, 0)],
	far: [at(O, 7, 7, 160), at(O, 0, 26, 0)],
	rod: [at(HOUSE, 16, 14, 36), at(HOUSE, 0, 12, 0)],
	ball: [at(BALLP, 6, 4, 30), BALLP.clone()],
};

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (k) => k * k * (3 - 2 * k);
const rnd = (a, b) => a + Math.random() * (b - a);
function canvasTex(w, h, draw) {
	const c = document.createElement('canvas'); c.width = w; c.height = h;
	draw(c.getContext('2d'), w, h);
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const SOFT = canvasTex(64, 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
const GLOW = canvasTex(256, 256, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,.75)'); r.addColorStop(0.45, 'rgba(255,255,255,.18)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
// a cloud puff: a soft lumpy blob
const PUFF = canvasTex(128, 128, (g, w) => {
	for (let i = 0; i < 9; i++) {
		const x = w / 2 + rnd(-22, 22), y = w / 2 + rnd(-14, 14), r = rnd(22, 40);
		const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(0.6, 'rgba(255,255,255,.25)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
		g.fillStyle = gr; g.fillRect(0, 0, w, w);
	}
});
// a charge sign: + (warm) or − (blue) in a ring
const SIGN = (plus) => canvasTex(96, 96, (g, w) => {
	g.fillStyle = plus ? '#ff8a3d' : '#3d9bff'; g.beginPath(); g.arc(w / 2, w / 2, 40, 0, 7); g.fill();
	g.strokeStyle = '#fff'; g.lineWidth = 6; g.stroke();
	g.fillStyle = '#fff'; g.fillRect(24, 42, 48, 12); if (plus) g.fillRect(42, 24, 12, 48);
});
const PLUS = SIGN(true), MINUS = SIGN(false);
const sprite = (map, size, {color = 0xffffff, opacity = 1, add = false} = {}) => {
	const s = new THREE.Sprite(new THREE.SpriteMaterial({map, color, transparent: true, opacity, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false}));
	s.scale.setScalar(size); return s;
};
const glow = (color, size, opacity = 1) => sprite(GLOW, size, {color, opacity, add: true});
function inEllipsoid(rx, ry, rz) { for (;;) { const x = rnd(-1, 1), y = rnd(-1, 1), z = rnd(-1, 1); if (x * x + y * y + z * z <= 1) return V3(x * rx, y * ry, z * rz); } }

// A zigzag channel from a to b: a few jittered points, each segment a thin bright core and a soft halo.
function zigzag(a, b, steps = 16) {
	const pts = [a.clone()];
	for (let i = 1; i < steps; i++) {
		const p = a.clone().lerp(b, i / steps);
		const j = 4.2 * Math.sin(Math.PI * i / steps);
		p.x += rnd(-j, j); p.z += rnd(-j, j) * 0.6;
		pts.push(p);
	}
	pts.push(b.clone());
	return pts;
}
function channel(pts, r, mat) {
	const g = new THREE.Group();
	for (let i = 0; i < pts.length - 1; i++) {
		const p = pts[i], q = pts[i + 1], len = p.distanceTo(q);
		const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6, 1, true), mat);
		m.position.copy(p).add(q).multiplyScalar(0.5);
		m.quaternion.setFromUnitVectors(V3(0, 1, 0), q.clone().sub(p).normalize());
		g.add(m);
	}
	return g;
}
// A person: body, head, legs (the observer far away).
function person(color) {
	const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({color, roughness: 0.8}), skin = new THREE.MeshStandardMaterial({color: 0xe8b48f, roughness: 0.8});
	const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.7, 4, 10), m); body.position.y = 1.15; g.add(body);
	const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), skin); head.position.y = 1.85; g.add(head);
	for (const x of [-0.14, 0.14]) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.6, 4, 8), new THREE.MeshStandardMaterial({color: 0x1f2937})); l.position.set(x, 0.42, 0); g.add(l); }
	return g;
}

export class SpaceWorld {
	constructor(scene) {
		const root = this.root = new THREE.Group(); scene.add(root);
		this.v = Object.fromEntries(Object.keys(RATE).map((k) => [k, 0]));
		this.time = 0; this.see = 0; this.lastBolt = 0; this.lastBoom = 0; this.ballSize = 3;
		this.sfx = null; this.fogColor = new THREE.Color(0x6aa880);
		// lights of their own (the hangar's lights are far away)
		this.hemi = new THREE.HemisphereLight(0xbfe8d0, 0x23401f, 1.6); this.hemi.position.copy(O); root.add(this.hemi);
		this.sun = new THREE.DirectionalLight(0xfff3d8, 1.6); this.sun.position.copy(at(O, 60, 120, 80)); this.sun.target.position.copy(O); root.add(this.sun, this.sun.target);
		this.flashLight = new THREE.PointLight(0xc8e0ff, 0, 400, 1.2); root.add(this.flashLight);
		// the sky dome: Namek-like green-teal, darker overhead as the storm grows
		this.skyMat = new THREE.MeshBasicMaterial({side: THREE.BackSide, fog: false, vertexColors: true});
		const dome = new THREE.SphereGeometry(520, 32, 16), col = [], c = new THREE.Color();
		const pos = dome.attributes.position;
		for (let i = 0; i < pos.count; i++) { const k = clamp(pos.getY(i) / 260); c.setRGB(0.42 - 0.3 * k, 0.66 - 0.48 * k, 0.5 - 0.34 * k); col.push(c.r, c.g, c.b); }
		dome.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
		this.sky = new THREE.Mesh(dome, this.skyMat); this.sky.position.copy(O); root.add(this.sky);
		// the plain, a few rocks, the high flat-topped rock
		const ground = new THREE.Mesh(new THREE.CircleGeometry(480, 48), new THREE.MeshStandardMaterial({color: 0x4fb86a, roughness: 1}));
		ground.rotation.x = -Math.PI / 2; ground.position.copy(O); root.add(ground); this.ground = ground;
		const rockM = new THREE.MeshStandardMaterial({color: 0x8a6a4a, roughness: 1, flatShading: true});
		this.mesa = new THREE.Mesh(new THREE.CylinderGeometry(7, 9.5, 12, 9), rockM); this.mesa.position.copy(MESA).add(V3(0, 6, 0)); root.add(this.mesa);
		for (let i = 0; i < 26; i++) {
			const r = new THREE.Mesh(new THREE.DodecahedronGeometry(rnd(0.8, 3.2), 0), rockM);
			const a = rnd(0, Math.PI * 2), d = rnd(25, 150);
			r.position.copy(O).add(V3(Math.cos(a) * d, 0.4, Math.sin(a) * d - 20)); r.rotation.set(rnd(0, 3), rnd(0, 3), 0); root.add(r);
		}
		// Namek-style trees: thin trunks with round tops, far out
		const trunkM = new THREE.MeshStandardMaterial({color: 0x6b5a3a}), topM = new THREE.MeshStandardMaterial({color: 0x9ad04a, roughness: 0.9});
		for (let i = 0; i < 9; i++) {
			const g = new THREE.Group(), h = rnd(10, 16);
			const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, h, 6), trunkM); tr.position.y = h / 2; g.add(tr);
			const top = new THREE.Mesh(new THREE.SphereGeometry(rnd(3, 4.5), 12, 8), topM); top.position.y = h + 2; g.add(top);
			const a = -1.2 + i * 0.32; g.position.copy(O).add(V3(Math.sin(a) * 190, 0, -Math.cos(a) * 190)); root.add(g);
		}

		// ── the cloud: grey puffs in a wide flat-bottomed heap ──
		const CL = this.CL = new THREE.Group(); CL.position.copy(CLOUD); CL.scale.setScalar(1.5); root.add(CL);
		this.puffs = [];
		for (let i = 0; i < 110; i++) {
			const p = inEllipsoid(30, 10, 17); if (p.y < -6) p.y = -6 - rnd(0, 1.5);
			const shade = 0.42 + 0.28 * (p.y + 10) / 20;
			const s = sprite(PUFF, rnd(12, 20), {color: new THREE.Color(shade, shade, shade + 0.04), opacity: 0.9});
			s.position.copy(p); s.material.rotation = rnd(0, 6); CL.add(s); this.puffs.push(s);
		}
		// ice crystals (small, light) and hail (bigger, heavy) inside the cloud
		this.ice = []; this.hail = [];
		const iceM = new THREE.MeshBasicMaterial({color: 0xe8f6ff, transparent: true, toneMapped: false, fog: false});
		const hailM = new THREE.MeshStandardMaterial({color: 0xa8c4d8, roughness: 0.4, transparent: true, fog: false});
		for (let i = 0; i < 90; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.32), iceM.clone()); m.userData = {x: rnd(-22, 22), z: rnd(-12, 12), off: Math.random(), sp: rnd(0.16, 0.26)}; CL.add(m); this.ice.push(m); }
		for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), hailM.clone()); m.userData = {x: rnd(-20, 20), z: rnd(-11, 11), off: Math.random(), sp: rnd(0.1, 0.16)}; CL.add(m); this.hail.push(m); }
		// the charges in the cloud: + at the top, − at the base
		this.cTop = []; this.cBot = [];
		for (let i = 0; i < 22; i++) { const s = sprite(PLUS, 3.6); s.userData.home = V3(rnd(-24, 24), rnd(5, 9), rnd(-10, 10)); CL.add(s); this.cTop.push(s); }
		for (let i = 0; i < 22; i++) { const s = sprite(MINUS, 3.6); s.userData.home = V3(rnd(-24, 24), rnd(-8, -5), rnd(-10, 10)); CL.add(s); this.cBot.push(s); }

		// ── the charges in the ground: mixed, until the cloud's − base draws the + under it ──
		this.gnd = [];
		for (let i = 0; i < 36; i++) {
			const plus = i % 2 === 0, a = rnd(0, Math.PI * 2), d = rnd(6, 60);
			const s = sprite(plus ? PLUS : MINUS, 3.2);
			const home = V3(Math.cos(a) * d, 1.6, Math.sin(a) * d * 0.7);
			let to;
			if (plus) to = i % 6 === 0 ? V3(MESA.x - O.x + rnd(-4, 4), 13 + rnd(0, 1.5), MESA.z - O.z + rnd(-4, 4)) : V3(rnd(-26, 26), 1.6, rnd(-14, 14));
			else { const b = Math.atan2(home.z, home.x); to = V3(Math.cos(b) * rnd(62, 85), 1.6, Math.sin(b) * rnd(50, 70)); }
			s.userData = {home, to}; s.position.copy(O).add(home); root.add(s); this.gnd.push(s);
		}

		// ── the strike: a zigzag channel, its glow, a flash on the ground ──
		this.coreM = new THREE.MeshBasicMaterial({color: 0xf4f8ff, transparent: true, toneMapped: false, fog: false});
		this.haloM = new THREE.MeshBasicMaterial({color: 0x7fb4ff, transparent: true, opacity: 0.35, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending, fog: false});
		this.boltG = new THREE.Group(); root.add(this.boltG);
		this.hit = glow(0xcfe4ff, 30, 0); root.add(this.hit);
		this.flashT = 9; this.hitAt = at(MESA, 0, 12, 0);

		// ── the building and its lightning rod, with the cable down to the ground ──
		const H = this.H = new THREE.Group(); H.position.copy(HOUSE); root.add(H);
		const wallM = new THREE.MeshStandardMaterial({color: 0xd9d2c3, roughness: 0.9});
		const house = new THREE.Mesh(new THREE.BoxGeometry(12, 16, 10), wallM); house.position.y = 8; H.add(house);
		const roof = new THREE.Mesh(new THREE.ConeGeometry(9, 5, 4), new THREE.MeshStandardMaterial({color: 0xa04a32})); roof.position.y = 18.5; roof.rotation.y = Math.PI / 4; H.add(roof);
		for (const [x, y] of [[-3, 5], [3, 5], [-3, 11], [3, 11]]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.6), new THREE.MeshStandardMaterial({color: 0x3a5a80, emissive: 0x18283a})); w.position.set(x, y, 5.02); H.add(w); }
		const metal = new THREE.MeshStandardMaterial({color: 0xcfd6de, metalness: 0.9, roughness: 0.25});
		this.ROD = new THREE.Group(); H.add(this.ROD);
		const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 6, 8), metal); rod.position.y = 24; this.ROD.add(rod);
		const tip = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.9, 8), metal); tip.position.y = 27.4; this.ROD.add(tip);
		const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 21, 6), new THREE.MeshStandardMaterial({color: 0x9a6a2a, metalness: 0.6, roughness: 0.4})); cable.position.set(6.2, 10.5, 0); this.ROD.add(cable);
		const top = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 6.2, 6), cable.material); top.rotation.z = Math.PI / 2; top.position.set(3.1, 21, 0); this.ROD.add(top);
		const earth = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.6, 10), new THREE.MeshStandardMaterial({color: 0x5a4030})); earth.position.set(6.2, 0.2, 0); this.ROD.add(earth);
		// the current running down the cable after a strike
		this.flow = []; for (let i = 0; i < 6; i++) { const g = glow(0xfff2a0, 2.4, 0); H.add(g); this.flow.push(g); }

		// ── the observer, far away, and the two rings: light (blue, at once) and sound (yellow, slow) ──
		this.obs = person(0x14b8a6); this.obs.position.copy(OBS); this.obs.scale.setScalar(1.8); this.obs.rotation.y = Math.PI; root.add(this.obs);
		const ring = (color, tube) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, tube, 8, 64), new THREE.MeshBasicMaterial({color, transparent: true, toneMapped: false, fog: false})); m.rotation.x = Math.PI / 2; m.visible = false; root.add(m); return m; };
		this.lightRing = ring(0x6fb8ff, 0.7); this.soundRing = ring(0xffd23d, 0.5);
		this.ringT = 99;

		// ── the class energy ball ──
		const B = this.B = new THREE.Group(); B.position.copy(BALLP); root.add(B);
		this.orb = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.MeshBasicMaterial({color: 0x9fe8ff, transparent: true, opacity: 0.85, toneMapped: false, fog: false}));
		this.orbGlow = glow(0x5fd0ff, 1, 0.9); this.orbGlow2 = glow(0xffffff, 1, 0.6);
		B.add(this.orb, this.orbGlow, this.orbGlow2);
		this.sparks = []; for (let i = 0; i < 18; i++) { const g = glow(0xbff4ff, 1.4, 0.8); g.userData = {a: rnd(0, 7), b: rnd(0, 7), sp: rnd(0.6, 1.4)}; B.add(g); this.sparks.push(g); }
	}

	// The class energy ball's size (radius in world units).
	setBall(r) { this.ballSize = r; }

	// Fire one strike: a new zigzag to the rod (when up) or to the high rock.
	fire() {
		const toRod = this.v.rod > 0.5;
		this.hitAt = toRod ? at(HOUSE, 0, 27.8, 0) : at(MESA, rnd(-2, 2), 12, rnd(-2, 2));
		const from = at(CLOUD, (this.hitAt.x - O.x) * 0.4 + rnd(-6, 6), -10, rnd(-4, 4));
		while (this.boltG.children.length) { const c = this.boltG.children.pop(); c.traverse((m) => m.geometry?.dispose()); }
		const pts = zigzag(from, this.hitAt);
		this.boltG.add(channel(pts, 0.45, this.coreM), channel(pts, 1.6, this.haloM));
		// a branch or two
		for (let k = 0; k < 2; k++) {
			const i = 3 + Math.floor(rnd(0, pts.length - 7)), p = pts[i];
			const end = p.clone().add(V3(rnd(-12, 12), -rnd(8, 16), rnd(-5, 5)));
			this.boltG.add(channel(zigzag(p, end, 6), 0.22, this.coreM));
		}
		this.flashT = 0; this.flowT = toRod ? 0 : 99;
		this.sfx?.();
	}
	rings() { this.ringT = 0; this.ringAt = this.hitAt.clone(); }

	at(name) {
		const w = (g, x, y, z) => g.localToWorld(V3(x, y, z));
		switch (name) {
			case 'top': return w(this.CL, 0, 12, 0);
			case 'bottom': return w(this.CL, 22, -10, 4);
			case 'ice': return w(this.CL, -12, 4, 6);
			case 'hail': return w(this.CL, 12, -4, 6);
			case 'ground': return at(O, 0, 7, 8);
			case 'mesa': return at(MESA, 0, 17, 0);
			case 'air': return at(O, -12, 30, 4);
			case 'bolt': return this.hitAt.clone().add(V3(0, 8, 0));
			case 'rod': return at(HOUSE, -3, 29, 0);
			case 'cable': return at(HOUSE, 9, 8, 0);
			case 'obs': return at(OBS, 0, 5, 0);
			case 'light': return this.lightRing.position.clone().add(V3(this.lightRing.scale.x * 0.7, 3, this.lightRing.scale.x * 0.7));
			case 'sound': return this.soundRing.position.clone().add(V3(-this.soundRing.scale.x * 0.7, 3, this.soundRing.scale.x * 0.7));
			case 'ball': return at(BALLP, 0, this.ballSize + 3, 0);
		}
		return O.clone();
	}

	update(s, t, dt) {
		this.time += dt;
		for (const k of Object.keys(RATE)) {
			const want = clamp(+s[k] || 0), cur = this.v[k], step = dt / RATE[k];
			this.v[k] = cur < want ? Math.min(want, cur + step) : Math.max(want, cur - step * 2);
		}
		const v = this.v, on = (s.space ?? 0) > 0.01;
		this.root.visible = on;
		// counters: each step up fires once (a jump back does not replay old strikes)
		const bolt = +s.bolt || 0, boom = +s.boom || 0;
		if (bolt > this.lastBolt && on) this.fire();
		if (boom > this.lastBoom && on) this.rings();
		this.lastBolt = bolt; this.lastBoom = boom;
		if (!on) return;

		// the storm sky darkens
		const dk = ease(v.dark);
		this.skyMat.color.setScalar(1 - 0.6 * dk);
		this.fogColor.setRGB(0.42, 0.66, 0.5).multiplyScalar(1 - 0.6 * dk); // the far plain fades into the horizon
		this.hemi.intensity = 1.6 - 0.9 * dk; this.sun.intensity = 1.6 - 1.2 * dk;

		// the cloud: drifts a little; from inside it turns see-through so the ice and hail show
		this.CL.position.x = CLOUD.x + Math.sin(t * 0.05) * 3;
		const see = clamp(this.see);
		this.puffs.forEach((p, i) => { p.material.opacity = 0.9 * (1 - 0.78 * see); p.material.rotation += dt * 0.01 * (i % 2 ? 1 : -1); });
		// ice up, hail down, colliding in the middle; after the separation they take their charge's colour
		const rub = ease(v.rub), sep = ease(v.sep);
		for (const [list, up] of [[this.ice, true], [this.hail, false]]) for (const m of list) {
			const u = m.userData; m.visible = rub > 0.01;
			if (!m.visible) continue;
			const k = (this.time * u.sp * (0.4 + 0.6 * rub) + u.off) % 1;
			const y = up ? -8 + 17 * k : 9 - 17 * k;
			m.position.set(u.x + Math.sin(k * 6 + u.off * 9) * 1.2, up ? y + sep * 4 * k : y - sep * 3 * k, u.z);
			m.rotation.x += dt * 2; m.rotation.y += dt * 1.5;
			m.material.opacity = rub * (1 - Math.max(0, k - 0.85) * 6);
			m.material.color.set(up ? 0xe8f6ff : 0xa8c4d8).lerp(new THREE.Color(up ? 0xffb27a : 0x6fb0ff), sep * 0.6);
		}
		// the cloud's charges appear as it separates
		const showC = sep > 0.02;
		this.cTop.forEach((c, i) => { c.visible = showC; c.position.copy(c.userData.home).add(V3(0, Math.sin(t * 2 + i) * 0.3, 0)); c.material.opacity = sep; });
		this.cBot.forEach((c, i) => { c.visible = showC; c.position.copy(c.userData.home).add(V3(0, Math.sin(t * 2 + i) * 0.3, 0)); c.material.opacity = sep; });
		// ground charges: shown once the cloud is charged; induction moves them
		const ind = ease(v.ind), gShow = Math.max(sep, ind);
		this.gnd.forEach((g, i) => {
			g.visible = gShow > 0.02;
			const p = g.userData.home.clone().lerp(g.userData.to, ind);
			g.position.copy(O).add(p).add(V3(0, Math.sin(t * 2.2 + i) * 0.15, 0));
			g.material.opacity = gShow;
		});

		// the strike: a bright flicker, then gone (or kept lit while zap is on)
		this.flashT += dt;
		const f = this.flashT, flick = f < 0.5 ? (Math.sin(f * 70) > -0.3 ? 1 : 0.25) * (1 - f / 0.5) : 0;
		const lit = Math.max(flick, ease(v.zap) * (0.75 + 0.25 * Math.sin(t * 40)));
		this.boltG.visible = lit > 0.02;
		this.coreM.opacity = lit; this.haloM.opacity = 0.4 * lit;
		this.hit.position.copy(this.hitAt); this.hit.scale.setScalar(18 + 14 * lit); this.hit.material.opacity = 0.9 * lit;
		this.flashLight.position.copy(this.hitAt).add(V3(0, 30, 0)); this.flashLight.intensity = 6000 * flick;
		this.skyMat.color.offsetHSL(0, 0, 0.35 * flick); this.fogColor.offsetHSL(0, 0, 0.3 * flick);
		// the current runs down the rod's cable after a strike on the rod
		this.flowT = (this.flowT ?? 99) + dt;
		this.flow.forEach((g, i) => {
			const k = this.flowT * 1.6 - i * 0.12;
			g.material.opacity = k > 0 && k < 1 ? 1 - k * 0.6 : 0;
			const y = 21 - 21 * clamp(k);
			g.position.set(k < 0.15 ? 6.2 * (k / 0.15) : 6.2, k < 0.15 ? 21 : y, 0.2);
		});
		this.ROD.visible = v.rod > 0.01; this.ROD.scale.setScalar(Math.max(0.01, ease(v.rod)));

		// the light ring and the sound ring from the strike: light reaches the observer at once, sound much later
		this.ringT += dt;
		const show = this.ringT < 9;
		this.lightRing.visible = this.soundRing.visible = show;
		if (show) {
			const R = OBS.distanceTo(this.ringAt) + 10;
			const rl = Math.min(R, 6 + this.ringT * 900), rs = Math.min(R, 6 + this.ringT * 22);
			for (const [m, r, speed] of [[this.lightRing, rl, 900], [this.soundRing, rs, 22]]) {
				const arrive = (R - 6) / speed;
				m.position.copy(this.ringAt).setY(1.2); m.scale.setScalar(r);
				m.material.opacity = this.ringT < arrive ? 0.95 : Math.max(0, 0.95 - (this.ringT - arrive) * 1.2);
			}
			this.lightRing.geometry.dispose(); this.lightRing.geometry = new THREE.TorusGeometry(1, 0.7 / this.lightRing.scale.x, 8, 96);
			this.soundRing.geometry.dispose(); this.soundRing.geometry = new THREE.TorusGeometry(1, 0.5 / this.soundRing.scale.x, 8, 96);
		}

		// the energy ball: grows with the class total, sparks circle it
		const bk = ease(v.ball);
		this.B.visible = bk > 0.01;
		if (this.B.visible) {
			const r = this.ballSize * bk;
			this.orb.scale.setScalar(Math.max(0.01, r * (1 + 0.04 * Math.sin(t * 5))));
			this.orbGlow.scale.setScalar(r * 4 + Math.sin(t * 3)); this.orbGlow2.scale.setScalar(r * 2.2);
			this.sparks.forEach((g) => { const u = g.userData, a = u.a + t * u.sp, b = u.b + t * u.sp * 0.7; g.position.set(Math.cos(a) * Math.cos(b) * r * 1.5, Math.sin(b) * r * 1.5, Math.sin(a) * Math.cos(b) * r * 1.5); g.material.opacity = bk; });
		}
	}
}
