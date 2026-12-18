// "המסע בחיי הכוכבים" (lesson 17): deep space, far out past the colony's gate. The class flies from the
// colony base into space and watches a star's life: a nebula that gravity pulls in, a star that lights,
// nuclear fusion in its core, the balance of gravity and radiation, a red giant, a planetary nebula and
// a white dwarf, a heavy star's supernova and the black hole left behind, and galaxies moving apart.
// The beats only set numbers in the scene state (BASE below); each value eases to its target at its
// own pace (RATE), so a jump back into the lesson shows the right picture.
//   neb      the nebula (0..1 shown) · shrink: gravity pulls it in (0..1) · born: the star lights (0..1)
//   pillars  the "pillars of creation" beside the nebula
//   star     the adult star · bal: the inward gravity and outward radiation arrows
//   core     the core view (beside the star) · fuse: nuclei collide and fuse there (loop)
//   giant    red giant (0..1) · pn: the planetary nebula spreads and the white dwarf is left (0..1)
//   heavy    the heavy blue star · sn: its supernova (0..1) · bh: the black hole left (0..1)
//   gal      the galaxies · expand: they move apart, the farther the faster (0..1)
import * as THREE from 'three';
import {BASE as CBASE} from './colony.js?v=1718-1100';

export const BASE = {...CBASE, space: 0, neb: 0, shrink: 0, born: 0, pillars: 0, star: 0, bal: 0, core: 0, fuse: 0, giant: 0, pn: 0, heavy: 0, sn: 0, bh: 0, gal: 0, expand: 0};
export const nextState = (prev, set = {}) => ({...prev, ...set});
export function blendState(a, b, k) {
	const s = {};
	for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
		const x = a[key], y = b[key];
		s[key] = typeof x === 'number' && typeof y === 'number' ? x + (y - x) * k : (k < 0.5 ? x : y) ?? y ?? x;
	}
	return s;
}
// Seconds each value takes to go from 0 to 1 (the story's slow processes are slow on screen too).
const RATE = {neb: 1.2, shrink: 7, born: 3, pillars: 1.2, star: 1.2, bal: 1, core: 0.6, fuse: 0.5, giant: 6, pn: 7, heavy: 1.2, sn: 3.5, bh: 3, gal: 1.2, expand: 9};

// Where things are: far out beyond the hangar's gate (the camera flies there).
export const O = new THREE.Vector3(0, 60, 1500);     // the nebula, the star, its death
export const CORE = new THREE.Vector3(160, 60, 1500); // inside the core: fusion
export const PIL = new THREE.Vector3(-55, 52, 1480);  // the pillars of creation
export const GAL = new THREE.Vector3(0, 60, 1150);    // the galaxies
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const at = (base, x, y, z) => base.clone().add(V3(x, y, z));
export const SPACE_SHOTS = {
	space: [at(O, 0, 14, 95), O.clone()],
	neb: [at(O, 0, 6, 62), O.clone()],
	pillars: [at(PIL, 14, 6, 52), at(PIL, 0, 4, 0)],
	star: [at(O, 0, 3, 24), O.clone()],
	core: [at(CORE, 0, 2, 15), CORE.clone()],
	giant: [at(O, 0, 9, 70), O.clone()],
	bh: [at(O, 0, 7, 26), O.clone()],
	sn: [at(O, 0, 12, 110), O.clone()],
	gal: [at(GAL, 0, 70, 175), GAL.clone()],
};

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (k) => k * k * (3 - 2 * k);
const mix = (a, b, k) => a + (b - a) * k;
function canvasTex(w, h, draw) {
	const c = document.createElement('canvas'); c.width = w; c.height = h;
	draw(c.getContext('2d'), w, h);
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const SOFT = canvasTex(64, 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
const GLOW = canvasTex(256, 256, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,.75)'); r.addColorStop(0.45, 'rgba(255,255,255,.18)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
// the star's surface: bright granules
const SURF = canvasTex(512, 256, (g, w, h) => {
	g.fillStyle = '#fff4d6'; g.fillRect(0, 0, w, h);
	for (let i = 0; i < 2600; i++) { const v = 150 + Math.random() * 105; g.fillStyle = `rgba(${v},${v * 0.72},${v * 0.35},${0.16 + Math.random() * 0.2})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 1.5 + Math.random() * 4, 0, 7); g.fill(); }
});
SURF.wrapS = THREE.RepeatWrapping;
function glowSprite(color, size, opacity = 1) {
	const s = new THREE.Sprite(new THREE.SpriteMaterial({map: GLOW, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}));
	s.scale.setScalar(size); return s;
}
function points(n, place, {size = 1.6, map = SOFT, opacity = 0.9, blending = THREE.AdditiveBlending, atten = true} = {}) {
	const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color();
	for (let i = 0; i < n; i++) { const [x, y, z, hex] = place(i); pos.set([x, y, z], i * 3); c.set(hex); col.set([c.r, c.g, c.b], i * 3); }
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
	geo.userData.home = pos.slice();
	return new THREE.Points(geo, new THREE.PointsMaterial({size, map, vertexColors: true, transparent: true, opacity, depthWrite: false, blending, sizeAttenuation: atten, fog: false}));
}
const rnd = (a, b) => a + Math.random() * (b - a);
function inBall(r) { for (;;) { const x = rnd(-1, 1), y = rnd(-1, 1), z = rnd(-1, 1); if (x * x + y * y + z * z <= 1) return [x * r, y * r, z * r]; } }
function onShell(r) { const u = rnd(-1, 1), a = rnd(0, Math.PI * 2), q = Math.sqrt(1 - u * u); return [q * Math.cos(a) * r, u * r, q * Math.sin(a) * r]; }
// An arrow (shaft + head) along +y, length 1, in a group so it can be aimed and scaled.
function arrow(color) {
	const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({color, transparent: true, toneMapped: false, fog: false});
	const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.72, 10), m); shaft.position.y = 0.36; g.add(shaft);
	const head = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.3, 14), m); head.position.y = 0.85; g.add(head);
	g.userData.m = m; return g;
}
// A spiral galaxy, drawn once on a canvas.
function galaxyTex(hue) {
	return canvasTex(256, 256, (g, w) => {
		const cx = w / 2;
		const r = g.createRadialGradient(cx, cx, 0, cx, cx, cx); r.addColorStop(0, 'rgba(255,245,220,1)'); r.addColorStop(0.12, `hsla(${hue},70%,75%,.85)`); r.addColorStop(1, 'rgba(0,0,0,0)');
		g.fillStyle = r; g.fillRect(0, 0, w, w);
		for (let arm = 0; arm < 2; arm++) for (let i = 0; i < 900; i++) {
			const k = i / 900, a = arm * Math.PI + k * 4.2 + rnd(-0.25, 0.25), d = 10 + k * 105 + rnd(-6, 6);
			g.fillStyle = `hsla(${hue + rnd(-20, 20)},80%,${70 + rnd(0, 25)}%,${0.5 * (1 - k)})`;
			g.beginPath(); g.arc(cx + Math.cos(a) * d, cx + Math.sin(a) * d * 0.55, rnd(0.8, 2.4), 0, 7); g.fill();
		}
	});
}

export class SpaceWorld {
	constructor(scene) {
		const root = this.root = new THREE.Group(); scene.add(root);
		this.v = Object.fromEntries(Object.keys(RATE).map((k) => [k, 0]));
		this.labels = {};
		// the sky: thousands of far stars around the whole area
		this.sky = points(4200, () => { const [x, y, z] = onShell(rnd(500, 700)); const t = Math.random(); return [O.x + x, O.y + y, O.z - 150 + z, t < 0.15 ? 0xffd2a0 : t < 0.3 ? 0xa8c8ff : 0xffffff]; }, {size: 3.2, atten: false, opacity: 1});
		this.sky.add(points(260, () => { const [x, y, z] = onShell(rnd(480, 520)); const t = Math.random(); return [O.x + x, O.y + y, O.z - 150 + z, t < 0.25 ? 0xffd2a0 : t < 0.5 ? 0xa8c8ff : 0xffffff]; }, {size: 6, atten: false, opacity: 1}));
		root.add(this.sky);
		// a faint milky band
		this.band = points(2600, () => { const a = rnd(0, Math.PI * 2), r = rnd(560, 640); return [O.x + Math.cos(a) * r, O.y + Math.sin(a) * r * 0.35 + rnd(-30, 30), O.z - 150 + Math.sin(a) * 60 + rnd(-40, 40), Math.random() < 0.5 ? 0x8fa8ff : 0xffc8e8]; }, {size: 4, atten: false, opacity: 0.55});
		root.add(this.band);

		// ── the nebula: gas (mostly hydrogen) and dust ──
		const N = this.N = new THREE.Group(); N.position.copy(O); root.add(N);
		const NEB = [0xff5fa8, 0xff8a5c, 0x6fd6ff, 0xb38cff, 0xffc46b];
		this.gas = points(3200, (i) => { const [x, y, z] = inBall(26); return [x * 1.25, y * 0.75, z, NEB[i % NEB.length]]; }, {size: 2.4, opacity: 0.75});
		this.dust = points(900, () => { const [x, y, z] = inBall(24); return [x * 1.3, y * 0.7, z, 0x3a2a24]; }, {size: 3.2, opacity: 0.55, blending: THREE.NormalBlending});
		this.puffs = new THREE.Group();
		for (let i = 0; i < 14; i++) { const [x, y, z] = inBall(18); const p = glowSprite(NEB[i % NEB.length], rnd(16, 30), 0.22); p.position.set(x * 1.2, y * 0.7, z); p.userData.home = p.position.clone(); this.puffs.add(p); }
		N.add(this.gas, this.dust, this.puffs);
		// the young star in the middle of the collapsing cloud
		this.proto = glowSprite(0xffe2a8, 1, 1); N.add(this.proto);

		// ── the pillars of creation: dark dusty columns with glowing edges, a baby star near one ──
		const P = this.P = new THREE.Group(); P.position.copy(PIL); root.add(P);
		for (const [x, h, r, lean] of [[-9, 34, 3.4, 0.08], [2, 24, 2.6, -0.05], [11, 16, 2.0, 0.1]]) {
			P.add(points(1100, () => { const y = rnd(0, h), rr = r * (1 - (y / h) * 0.45) * Math.sqrt(Math.random()), a = rnd(0, 7); return [x + Math.cos(a) * rr + y * lean, y - 16, Math.sin(a) * rr, Math.random() < 0.82 ? 0x4a2f22 : 0xffb46b]; }, {size: 2.6, opacity: 0.85, blending: THREE.NormalBlending}));
			const cap = glowSprite(0x7fe0c0, r * 4.2, 0.35); cap.position.set(x + h * lean, h - 16, 0); P.add(cap);
		}
		P.add(points(1400, () => { const [x, y, z] = inBall(30); return [x * 1.2, y, z - 10, Math.random() < 0.5 ? 0x2f8f7a : 0x7a5cff]; }, {size: 3, opacity: 0.3}));
		const baby = glowSprite(0xff8de0, 6, 0.9); baby.position.set(-4, 2, 4); P.add(baby); this.baby = baby;

		// ── the star (sun-like, or the heavy blue star) ──
		const S = this.S = new THREE.Group(); S.position.copy(O); root.add(S);
		this.ball = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), new THREE.MeshBasicMaterial({map: SURF, color: 0xffd27a, toneMapped: false, fog: false}));
		this.halo = glowSprite(0xffc55a, 1, 0.95); this.halo2 = glowSprite(0xff8a3a, 1, 0.45);
		S.add(this.ball, this.halo, this.halo2);
		// gravity (in, blue) and radiation (out, orange): eight of each around the star
		this.inArrows = []; this.outArrows = [];
		for (let i = 0; i < 8; i++) {
			const a = (i / 8) * Math.PI * 2;
			const dir = V3(Math.cos(a), Math.sin(a), 0);
			const gi = arrow(0x5aa8ff), go = arrow(0xffa23a);
			gi.userData.dir = dir; go.userData.dir = dir.clone().applyAxisAngle(V3(0, 0, 1), Math.PI / 8);
			S.add(gi, go); this.inArrows.push(gi); this.outArrows.push(go);
		}
		// the planetary nebula: a glowing shell of gas, and the white dwarf left in the middle
		this.shell = points(2400, (i) => { const [x, y, z] = onShell(1); const ring = Math.abs(y) < 0.35; return [x, y * 0.8, z, ring ? (i % 2 ? 0x7fe8ff : 0x9fffd8) : 0xff6fb5]; }, {size: 1.6, opacity: 0.85});
		this.dwarf = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({color: 0xeaf4ff, toneMapped: false, fog: false}));
		this.dwarfGlow = glowSprite(0xbfe0ff, 1, 0.9);
		S.add(this.shell, this.dwarf, this.dwarfGlow);
		// the supernova: a flash, and filaments thrown out fast (the remnant nebula)
		this.flash = glowSprite(0xffffff, 1, 1);
		this.blast = points(3600, (i) => { const [x, y, z] = onShell(rnd(0.75, 1)); return [x, y, z, [0x8fe8ff, 0xfff0a0, 0xff7a4a, 0x7affb0][i % 4]]; }, {size: 1.9, opacity: 0.9});
		S.add(this.flash, this.blast);
		// the black hole: nothing comes out, a hot disc of gas spirals around it
		const BH = this.BH = new THREE.Group(); S.add(BH);
		this.hole = new THREE.Mesh(new THREE.SphereGeometry(2.2, 48, 24), new THREE.MeshBasicMaterial({color: 0x000000, fog: false}));
		const ringTex = canvasTex(512, 512, (g, w) => { const c = w / 2; const r = g.createRadialGradient(c, c, c * 0.32, c, c, c); r.addColorStop(0, 'rgba(255,250,230,1)'); r.addColorStop(0.15, 'rgba(255,190,90,.95)'); r.addColorStop(0.45, 'rgba(255,110,40,.6)'); r.addColorStop(1, 'rgba(120,20,0,0)'); g.fillStyle = r; g.beginPath(); g.arc(c, c, c, 0, 7); g.arc(c, c, c * 0.3, 0, 7, true); g.fill('evenodd'); for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(255,${180 + rnd(0, 70)},${rnd(80, 160)},${rnd(0.05, 0.25)})`; g.lineWidth = rnd(1, 3); g.beginPath(); g.arc(c, c, rnd(c * 0.35, c * 0.95), rnd(0, 7), rnd(0, 7)); g.stroke(); } });
		this.disc = new THREE.Mesh(new THREE.RingGeometry(2.6, 9, 96), new THREE.MeshBasicMaterial({map: ringTex, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false}));
		this.disc.rotation.x = -Math.PI / 2 + 0.32;
		// the light bent over the top of the hole (a thin bright ring)
		this.photon = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.08, 8, 96), new THREE.MeshBasicMaterial({color: 0xffe6b0, transparent: true, opacity: 0.9, toneMapped: false, fog: false}));
		this.fall = points(500, () => { const a = rnd(0, 7), r = rnd(3, 12); return [Math.cos(a) * r, rnd(-0.3, 0.3), Math.sin(a) * r, 0xffc070]; }, {size: 0.6, opacity: 0.9});
		this.fall.rotation.x = 0.32;
		BH.add(this.disc, this.hole, this.photon, this.fall);

		// ── the core: light nuclei collide and fuse into a heavier one, energy flies out ──
		const K = this.K = new THREE.Group(); K.position.copy(CORE); root.add(K);
		K.add(glowSprite(0xff9a3a, 70, 0.55), glowSprite(0xffd27a, 40, 0.35));
		K.add(points(700, () => { const [x, y, z] = inBall(22); return [x, y, z, Math.random() < 0.5 ? 0xffb060 : 0xffe0a0]; }, {size: 0.5, opacity: 0.7}));
		const nuc = (color) => new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), new THREE.MeshStandardMaterial({color, roughness: 0.35, emissive: color, emissiveIntensity: 0.35, fog: false}));
		const key = new THREE.PointLight(0xffffff, 40, 40, 1.4); key.position.set(4, 8, 10); K.add(key);
		this.pairs = [];
		for (let i = 0; i < 3; i++) {
			const g = new THREE.Group(); K.add(g);
			const a = new THREE.Group(), b = new THREE.Group();
			// each light nucleus: a proton and a neutron stuck together
			for (const o of [a, b]) { const p = nuc(0xe5484d), n = nuc(0xf3f4f6); p.position.x = -0.36; n.position.x = 0.36; o.add(p, n); }
			const big = new THREE.Group();
			for (const [x, y, z, c] of [[-0.38, 0.3, 0], [0.38, 0.3, 0.1], [-0.3, -0.34, 0.2], [0.34, -0.3, -0.1]].map((p, j) => [...p, j % 2 ? 0xf3f4f6 : 0xe5484d])) { const m = nuc(c); m.position.set(x, y, z); big.add(m); }
			const pop = glowSprite(0xfff3b0, 1, 1);
			const wave = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 64), new THREE.MeshBasicMaterial({color: 0xffe066, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, fog: false}));
			const photons = [0, 1, 2].map(() => glowSprite(0xffef7a, 1.2, 1));
			g.add(a, b, big, pop, wave, ...photons);
			g.position.set([-5.5, 5.5, 0][i], [1.5, -1.5, 3.8][i], [0, 0, -2][i]);
			g.rotation.z = [0.3, -0.5, 1.2][i];
			this.pairs.push({g, a, b, big, pop, wave, photons, off: i / 3});
		}

		// ── the galaxies: ours in the middle, others around; they all move apart ──
		const G = this.G = new THREE.Group(); G.position.copy(GAL); root.add(G);
		this.gals = [];
		const spots = [[0, 0, 0, 210], [-30, 4, -14, 30], [34, -3, 8, 330], [-18, -6, 30, 280], [26, 6, -30, 180], [-52, 2, 20, 250], [58, -4, -22, 40], [8, 8, -58, 300], [-6, -8, 62, 120]];
		for (const [x, y, z, hue] of spots) {
			const m = new THREE.Mesh(new THREE.PlaneGeometry(x || z ? 24 : 32, x || z ? 24 : 32), new THREE.MeshBasicMaterial({map: galaxyTex(hue), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false}));
			m.rotation.x = -0.45 + rnd(-0.3, 0.3); m.rotation.z = rnd(0, 7);
			m.userData.home = V3(x, y, z);
			const tr = arrow(0x7fffb0); tr.visible = false; G.add(tr); m.userData.arrow = tr;
			G.add(m); this.gals.push(m);
		}
		this.time = 0;
	}

	// Screen anchors for the labels (main.js).
	at(name) {
		const w = (g, x, y, z) => g.localToWorld(V3(x, y, z));
		const r = this.ball.scale.x;
		switch (name) {
			case 'neb': return w(this.N, 0, 22, 0);
			case 'proto': return w(this.N, 0, 3.5, 0);
			case 'pillars': return w(this.P, -9, 22, 0);
			case 'star': return w(this.S, 0, r + 1.6, 0);
			case 'gravity': return w(this.S, -(r + 3.2), -0.4, 0);
			case 'radiation': return w(this.S, r + 3.4, 0.6, 0);
			case 'giant': return w(this.S, 0, r + 2, 0);
			case 'pn': return w(this.S, this.shell.scale.x * 0.72, this.shell.scale.x * 0.72, 0);
			case 'dwarf': return w(this.S, 0, -2.2, 0);
			case 'sn': return w(this.S, 0, this.blast.scale.x * 0.8 + 2, 0);
			case 'bh': return w(this.S, 0, 4.2, 0);
			case 'light': return w(this.K, -5.5, 3.6, 0);
			case 'heavyN': return w(this.K, 5.5, -3.4, 0);
			case 'energy': return w(this.K, 0, 6.6, -2);
			case 'home': return w(this.G, 0, 6, 0);
			case 'far': return this.gals[5].localToWorld(V3(0, 0, 0)).add(V3(0, 7, 0));
			case 'near': return this.gals[2].localToWorld(V3(0, 0, 0)).add(V3(0, 7, 0));
		}
		return O.clone();
	}

	update(s, t, dt) {
		this.time += dt;
		// every value eases toward its target at its own pace
		for (const k of Object.keys(RATE)) {
			const want = clamp(+s[k] || 0), cur = this.v[k], step = dt / RATE[k];
			this.v[k] = cur < want ? Math.min(want, cur + step) : Math.max(want, cur - step * 2);
		}
		const v = this.v, inSpace = (s.space ?? 0) > 0.01;
		this.root.visible = inSpace;
		if (!inSpace) return;
		this.sky.rotation.y = t * 0.002;

		// nebula and collapse: the particles slide toward the centre and swirl, brighter as they pack
		const nebK = ease(v.neb), shr = ease(v.shrink);
		this.N.visible = nebK > 0.01 && v.born < 0.999;
		if (this.N.visible) {
			for (const [pts, keep] of [[this.gas, 0.12], [this.dust, 0.08]]) {
				const p = pts.geometry.attributes.position, home = pts.geometry.userData.home, f = 1 - shr * (1 - keep), spin = shr * 1.6;
				for (let i = 0; i < p.count; i++) {
					const x = home[i * 3], y = home[i * 3 + 1], z = home[i * 3 + 2], d = Math.hypot(x, z) + 1e-3;
					const a = Math.atan2(z, x) + spin * (1.2 - Math.min(1, d / 30)) + t * 0.02;
					p.setXYZ(i, Math.cos(a) * d * f, y * f * (1 - shr * 0.4), Math.sin(a) * d * f);
				}
				p.needsUpdate = true;
				pts.material.opacity = (keep > 0.1 ? 0.75 : 0.55) * nebK * (1 - ease(v.born) * 0.85) * (keep > 0.1 ? 1 - shr * 0.7 : 1); // packed gas stays readable, not a white blob
			}
			this.puffs.children.forEach((p, i) => { p.position.copy(p.userData.home).multiplyScalar(1 - shr * 0.85); p.material.opacity = 0.22 * nebK * (1 - v.born * 0.9) * (1 - shr * 0.4); p.material.rotation = t * 0.02 * (i % 2 ? 1 : -1); });
			this.N.rotation.y = t * 0.03;
			// the centre heats up while the cloud shrinks, then the star lights
			const b = ease(v.born);
			this.proto.scale.setScalar(2 + shr * 6 + b * 26 + Math.sin(t * 6) * b * 0.8);
			this.proto.material.opacity = 0.25 * shr + 0.75 * b;
			this.proto.material.color.setHSL(0.09, 1, 0.55 + 0.25 * shr + 0.2 * b);
		}
		// pillars
		this.P.visible = v.pillars > 0.01;
		if (this.P.visible) { this.P.children.forEach((c) => { if (c.material) { c.material.userData.o ??= c.material.opacity; c.material.opacity = c.material.userData.o * v.pillars; } }); this.baby.scale.setScalar(5 + Math.sin(t * 3) * 0.6); }

		// the star: sun-like (yellow, radius 4) or heavy (blue, radius 6); the giant swells and reddens
		const star = Math.max(ease(v.star), ease(v.born) * (s.star > 0.5 ? 1 : 0)), heavy = ease(v.heavy), g = ease(v.giant), pn = ease(v.pn), sn = ease(v.sn), bh = ease(v.bh);
		const alive = Math.max(star * (1 - pn) * (1 - sn), heavy * (1 - sn));
		this.S.visible = alive > 0.01 || pn > 0.01 || sn > 0.01 || bh > 0.01;
		const R = mix(mix(4, 6, heavy), 15, g) * (1 - pn * 0.98);
		this.ball.visible = alive > 0.01;
		this.ball.scale.setScalar(Math.max(0.01, R * (0.6 + 0.4 * alive)));
		this.ball.rotation.y = t * 0.05;
		const col = new THREE.Color(0xffd27a).lerp(new THREE.Color(0x9fc4ff), heavy).lerp(new THREE.Color(0xff6a3a), g);
		this.ball.material.color.copy(col);
		this.halo.material.color.copy(col); this.halo2.material.color.copy(col).offsetHSL(-0.03, 0, -0.1);
		this.halo.scale.setScalar(R * 4.2 * alive + Math.sin(t * 2) * 0.2); this.halo2.scale.setScalar(R * 7 * alive);
		this.halo.material.opacity = 0.9 * alive; this.halo2.material.opacity = 0.4 * alive;
		// the balance: gravity in, radiation out, pulsing
		const bal = ease(v.bal) * alive;
		this.inArrows.forEach((a, i) => {
			const d = a.userData.dir, len = 2.4, k = (t * 0.6 + i * 0.13) % 1;
			a.visible = bal > 0.02; a.scale.setScalar(len * bal);
			a.position.copy(d).multiplyScalar(R + 4.2 - k * 1.2);
			a.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().negate());
			a.userData.m.opacity = bal;
		});
		this.outArrows.forEach((a, i) => {
			const d = a.userData.dir, len = 2.4, k = (t * 0.6 + i * 0.13) % 1;
			a.visible = bal > 0.02; a.scale.setScalar(len * bal);
			a.position.copy(d).multiplyScalar(R + 0.6 + k * 1.2);
			a.quaternion.setFromUnitVectors(V3(0, 1, 0), d);
			a.userData.m.opacity = bal;
		});
		// planetary nebula and the white dwarf
		this.shell.visible = pn > 0.01;
		this.shell.scale.setScalar(mix(15, 34, pn));
		this.shell.rotation.y = t * 0.04;
		this.shell.material.opacity = 0.85 * Math.min(1, pn * 3) * (1 - Math.max(0, pn - 0.85) * 2);
		const wd = clamp((pn - 0.55) / 0.45);
		this.dwarf.visible = this.dwarfGlow.visible = wd > 0.01;
		this.dwarf.scale.setScalar(0.9 * wd); this.dwarfGlow.scale.setScalar(7 * wd + Math.sin(t * 3) * 0.3);
		// supernova: a flash, then the filaments race outward and fade a little
		this.flash.visible = sn > 0.001 && sn < 0.999;
		const fk = sn < 0.15 ? sn / 0.15 : 1 - (sn - 0.15) / 0.85;
		this.flash.scale.setScalar(20 + 160 * sn); this.flash.material.opacity = clamp(fk);
		this.blast.visible = sn > 0.02;
		this.blast.scale.setScalar(2 + 50 * Math.sqrt(sn));
		this.blast.rotation.y = t * 0.03; this.blast.rotation.x = 0.3;
		this.blast.material.opacity = 0.9 - 0.45 * bh;
		// black hole
		this.BH.visible = bh > 0.01;
		this.BH.scale.setScalar(bh);
		this.disc.rotation.z = -t * 0.8;
		const fp = this.fall.geometry.attributes.position;
		for (let i = 0; i < fp.count; i++) {
			let x = fp.getX(i), z = fp.getZ(i); let r = Math.hypot(x, z), a = Math.atan2(z, x);
			a += dt * (6 / Math.max(2.4, r)); r -= dt * (0.6 + 3 / r);
			if (r < 2.4) r = rnd(9, 12);
			fp.setXYZ(i, Math.cos(a) * r, fp.getY(i), Math.sin(a) * r);
		}
		fp.needsUpdate = true;

		// the core: each pair flies in, merges, flashes, and sends out energy; then again
		this.K.visible = v.core > 0.01;
		if (this.K.visible) {
			const on = v.fuse > 0.5;
			for (const P of this.pairs) {
				const T = on ? (this.time * 0.28 + P.off) % 1 : 0;
				const inK = clamp(T / 0.4), mk = clamp((T - 0.4) / 0.1), out = clamp((T - 0.45) / 0.5);
				const gap = on ? 4.2 * (1 - ease(inK)) : 4.2;
				P.a.position.set(-gap, 0, 0); P.b.position.set(gap, 0, 0);
				P.a.rotation.z += dt * 2; P.b.rotation.z -= dt * 2;
				P.a.visible = P.b.visible = !on || T < 0.42;
				P.big.visible = on && T >= 0.42; P.big.rotation.y += dt * 1.5; P.big.scale.setScalar(0.8 + 0.2 * mk);
				P.pop.visible = on && T > 0.38 && T < 0.62; P.pop.scale.setScalar(2 + 9 * clamp((T - 0.38) / 0.24)); P.pop.material.opacity = 1 - clamp((T - 0.4) / 0.22);
				P.wave.visible = on && out > 0 && out < 1; P.wave.scale.setScalar(1 + out * 7); P.wave.material.opacity = 1 - out;
				P.photons.forEach((ph, j) => { ph.visible = P.wave.visible; const a = j * 2.1 + P.off * 5; ph.position.set(Math.cos(a) * out * 8, Math.sin(a) * out * 8, 0); ph.material.opacity = 1 - out; });
			}
		}

		// galaxies: they all move apart, each at a speed that grows with its distance
		this.G.visible = v.gal > 0.01;
		if (this.G.visible) {
			const e = ease(v.expand), grow = 1 + 0.75 * e;
			this.gals.forEach((m, i) => {
				m.position.copy(m.userData.home).multiplyScalar(grow);
				m.rotation.z += dt * 0.05 * (i % 2 ? 1 : -1);
				m.material.opacity = v.gal;
				const a = m.userData.arrow, d = m.userData.home.length();
				a.visible = i > 0 && e > 0.05;
				if (a.visible) {
					const dir = m.userData.home.clone().normalize();
					a.position.copy(m.position).addScaledVector(dir, 14);
					a.quaternion.setFromUnitVectors(V3(0, 1, 0), dir);
					a.scale.setScalar(Math.max(2, d / 3.2));
				}
			});
		}
	}
}
