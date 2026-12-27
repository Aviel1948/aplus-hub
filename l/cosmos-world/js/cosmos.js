// "כמה רחוק זה רחוק" (lesson 25): the universe in ten stages, each one drawn to a stated scale.
//   home    the Earth; a flash of light runs round it 7.5 times in one real second
//   moon    the Earth and the Moon, sizes and distance to scale; light crosses in 1.28 real seconds
//   sun     the Sun and the Earth (not to scale); light needs 8 minutes 20 seconds (a sped-up clock)
//   solar   the eight planets in order (sizes and distances squeezed, and the lesson says so)
//   model   the true scale: the Sun is a football (22 cm), 1 unit = 2 m; the Earth, 2 mm, is 24 m away,
//           Neptune 711 m away: almost seven football fields
//   year    a light year is 24 units long: Voyager 1 (one light day), Proxima Centauri (4.24 light years)
//   mw      the Milky Way, 100,000 light years across; the Sun 26,000 light years from its centre
//   local   the Milky Way and Andromeda, sizes and distance to scale (2.5 million light years)
//   deep    galaxies in every direction
//   web     the observable universe, about 93 billion light years across; the galaxies in it form a web
//   yard    the yard model: 1 unit = 1 m = the distance from the Sun to the Earth; Neptune's stone is 30 m away
//   ball    the class galaxy: it grows with the class total in the capsule game
// Beats set numbers in the scene state (BASE); the values ease at their own pace (RATE), and the
// counters start one animation each time they step up.
import * as THREE from 'three';
import {BASE as CBASE} from './colony.js?v=2712-1200';
import {V3, clamp, ease, mulberry, GLOW, SOFT, sprite, points, makeEarth, makePlanet, makeSun, makeGalaxy, galaxyField, makeSky, TEX} from './kit.js?v=2712-1200';

export const BASE = {...CBASE, space: 0, lap: 0, mpulse: 0, spulse: 0, ypulse: 0, cross: 0, apulse: 0, names: 0, belt: 0, voy: 0, here: 0, ball: 0, ylight: 0, ystage: 0};
const COUNTERS = ['lap', 'mpulse', 'spulse', 'ypulse', 'cross', 'apulse', 'ylight'];
export const DUR = {lap: 1, mpulse: 1.28, spulse: 8.33, ypulse: 6, cross: 7, apulse: 7, ylight: 8.33};
export const nextState = (prev, set = {}) => ({...prev, ...set});
export function blendState(a, b, k) {
	const s = {};
	for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
		const x = a[key], y = b[key];
		if (COUNTERS.includes(key)) { s[key] = k < 0.5 ? x : y; continue; }
		s[key] = typeof x === 'number' && typeof y === 'number' ? x + (y - x) * k : (k < 0.5 ? x : y) ?? y ?? x;
	}
	return s;
}
const RATE = {names: 0.8, belt: 1.5, voy: 1, here: 1, ball: 1};

export const O = V3(0, 0, 1500);
const P = (x, y, z) => O.clone().add(V3(x, y, z));
export const SITE = {home: P(0, 0, 0), moon: P(-300, 60, 60), sun: P(300, 0, 120), solar: P(0, 0, -330), model: P(0, -330, 0), year: P(-60, 230, 0), mw: P(320, 120, -260), local: P(-340, 120, -240), deep: P(0, 380, -160), web: P(330, -200, 230), ball: P(-300, -180, 220), yard: P(0, -560, 0)};
const sh = (site, cam, look) => [SITE[site].clone().add(V3(...cam)), SITE[site].clone().add(V3(...look))];
// the sizes behind the pictures
export const SC = {moon: 60.3, ball: 0.055, earthM: 11.8, neptuneM: 355.5, ly: 24, prox: 24 * 4.24, day: 24 / 365.25, mwR: 60, sunR: 31.2, mly: 60, andro: 150};
const MX = -178; // where the football (the Sun of the model) stands, along x
const YX = -51;  // where the Sun stands on the light-year road
const ANDRO = V3(118, 34, -86).setLength(SC.andro), LX = V3(-52, -10, 38); // Andromeda from the Milky Way; the Milky Way in its site

export const SPACE_SHOTS = {
	deep: sh('home', [17, 5, 19], [-6, 1, 0]), // the engine's resting shot
	home: sh('home', [9.5, 3.4, 12.5], [-0.8, 0, 0]),
	orbit: sh('home', [-3, 2.4, 8.6], [4, 1.6, -4]),
	moon: sh('moon', [30, 9, 46], [30, 0, 0]),
	moonNear: sh('moon', [-3.4, 1.2, 4.6], [6, -0.2, -2]),
	sun: sh('sun', [22, 16, 66], [18, 0, 0]),
	sunNear: sh('sun', [-46, 7, 34], [-26, 1, 0]),
	solar: sh('solar', [0, 44, 76], [0, -6, 0]),
	inner: sh('solar', [4, 9, 27], [2, -1, 0]),
	outer: sh('solar', [34, 16, 62], [30, -2, 0]),
	model: sh('model', [MX - 0.62, 0.3, 0.92], [MX + 0.3, 0.02, -0.2]),
	modelEarth: sh('model', [MX + 17.5, 1.7, 3.6], [MX + 7, 0, 0]),
	modelFar: sh('model', [MX - 26, 44, 74], [MX + 128, -28, -34]),
	year: sh('year', [0, 20, 74], [0, -3, 0]),
	voyager: sh('year', [YX + 0.03, 0.045, 0.17], [YX + 0.032, 0.004, 0]),
	mw: sh('mw', [10, 58, 84], [0, -6, 0]),
	mwHere: sh('mw', [SC.sunR + 5, 13, 24], [SC.sunR - 5, 0, -5]),
	mwEdge: sh('mw', [-6, 7, 104], [0, 0, 0]),
	andro: sh('local', [-70, 4, 62], [40, -32, -40]),
	local: sh('local', [6, 74, 118], [6, 0, -8]),
	deepA: sh('deep', [0, 0, 170], [0, 0, -100]),
	deepB: sh('deep', [36, 14, 10], [30, 0, -200]),
	web: sh('web', [0, 24, 138], [0, 0, 0]),
	webIn: sh('web', [10, 4, 34], [0, 0, 0]),
	yard: sh('yard', [9, 9.5, 21], [14, 0, 0]),
	yardIn: sh('yard', [0.85, 1.15, 2.5], [0.8, 0.22, 0]),
	yardMid: sh('yard', [2.2, 2.6, 6.6], [3, 0.2, 0]),
	yardFar: sh('yard', [-4, 2.3, 4.2], [12, 0, -0.6]),
	ball: sh('ball', [0, 13, 21], [0, -0.5, 0]),
};
const siteOf = (shot) => Object.keys(SITE).filter((k) => SPACE_SHOTS[shot] && SPACE_SHOTS[shot][1].distanceTo(SITE[k]) < 215).sort((a, b) => SPACE_SHOTS[shot][1].distanceTo(SITE[a]) - SPACE_SHOTS[shot][1].distanceTo(SITE[b]))[0] ?? 'home';
export const SHOT_SITE = Object.fromEntries(Object.keys(SPACE_SHOTS).map((k) => [k, siteOf(k)]));
const OUTSIDE = ['mw', 'local', 'deep', 'web', 'ball']; // outside our galaxy: no night sky around us
const YARD = {mercury: [0.39, 0xc9bfb0], venus: [0.72, 0xf0dcac], earth: [1, 0x6ab8ff], mars: [1.52, 0xe07a48], jupiter: [5.2, 0xe8d2b0], saturn: [9.58, 0xf0d898], uranus: [19.2, 0xa8e2e8], neptune: [30.07, 0x5a8cf0]};
export const PLANETS = [['mercury', 9, 0.55, 0.241, 2.2], ['venus', 12.5, 0.9, 0.615, 4.1], ['earth', 16.5, 0.95, 1, 0.9], ['mars', 20.5, 0.7, 1.881, 5.5], ['jupiter', 32, 3.1, 11.86, 0.55], ['saturn', 43, 2.5, 29.46, 5.7], ['uranus', 53, 1.6, 84, 2.75], ['neptune', 62, 1.55, 164.8, 0.95]];

export class SpaceWorld {
	constructor(scene) {
		this.v = {}; for (const k of Object.keys(RATE)) this.v[k] = 0;
		this.T = Object.fromEntries(COUNTERS.map((k) => [k, 99])); this.last = {}; this.time = 0; this.fogColor = new THREE.Color(0x02030a); this.skyK = 1; this.ballSize = 3;
		const root = this.root = new THREE.Group(); scene.add(root);
		this.hangarLights = scene.children.filter((o) => o.isLight).map((l) => ({l, i: l.intensity}));
		this.scene = scene; this.envI = scene.environmentIntensity ?? 1;
		this.light = new THREE.DirectionalLight(0xfff3e0, 3.3); root.add(this.light, this.light.target);
		root.add(new THREE.HemisphereLight(0x4058a0, 0x0a0610, 0.12));
		this.sky = makeSky(1500, {stars: 5200}); this.sky.position.copy(O); this.sky.rotation.set(0.5, 2.2, 0.3); root.add(this.sky);
		this.G = {}; for (const k of Object.keys(SITE)) { const g = this.G[k] = new THREE.Group(); g.position.copy(SITE[k]); root.add(g); }
		const G = this.G, R = mulberry(4242), rnd = (a, b) => a + R() * (b - a);
		const pulse = (g, size, col = 0xbff0ff) => { const s = sprite(GLOW(), size, {color: col}); s.visible = false; g.add(s); return s; };
		const trail = (g, n, size, col = 0x7fd8ff) => Array.from({length: n}, () => { const s = sprite(SOFT(), size, {color: col, opacity: 0}); g.add(s); return s; });

		// home: the Earth, lit from the left; the flash of light that runs round it
		this.sunDir = V3(-0.42, 0.34, 0.84).normalize();
		this.earth = makeEarth(6, this.sunDir); G.home.add(this.earth);
		this.lapU = {a: {value: 0}, o: {value: 0}};
		const lap = this.lap = new THREE.Mesh(new THREE.TorusGeometry(6.75, 0.055, 8, 200), new THREE.ShaderMaterial({uniforms: this.lapU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
			vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
			fragmentShader: 'uniform float a, o; varying vec2 vUv; void main(){ float d = fract(a - vUv.x); gl_FragColor = vec4(vec3(0.7, 0.95, 1.0) * (0.16 + 2.2 * exp(-d * 5.0)) * o, 1.0); }'}));
		lap.rotation.set(Math.PI / 2 - 0.35, 0.18, 0); G.home.add(lap); this.lapS = pulse(lap, 2.4);

		// moon: true sizes and true distance (Earth radius = 1)
		this.earthS = makeEarth(1, this.sunDir, {seg: 48}); G.moon.add(this.earthS);
		this.moon = new THREE.Mesh(new THREE.SphereGeometry(0.273, 48, 24), new THREE.MeshStandardMaterial({map: TEX.moon(), roughness: 1})); this.moon.position.set(SC.moon, 0, 0); G.moon.add(this.moon);
		this.moonS = pulse(G.moon, 3.2); this.moonTr = trail(G.moon, 60, 0.7);

		// sun: the Sun and a small Earth
		this.star = makeSun(12); this.star.position.set(-26, 0, 0); G.sun.add(this.star);
		this.earthT = makeEarth(1.9, V3(-1, 0.02, 0.1).normalize(), {seg: 48}); this.earthT.position.set(52, 0, 0); G.sun.add(this.earthT);
		this.sunS = pulse(G.sun, 5, 0xfff2c8); this.sunTr = trail(G.sun, 60, 1.1, 0xffd98a);

		// solar: the eight planets in order, squeezed sizes and distances
		this.solSun = makeSun(4.6); G.solar.add(this.solSun);
		const pl = this.solL = new THREE.PointLight(0xfff0d8, 3.4, 0, 0); G.solar.add(pl);
		this.pl = {};
		for (const [name, r, size, , a0] of PLANETS) {
			const g = makePlanet(name, size); G.solar.add(g); this.pl[name] = {g, r, a0};
			const pts = []; for (let i = 0; i <= 160; i++) pts.push(V3(Math.cos(i / 80 * Math.PI) * r, 0, Math.sin(i / 80 * Math.PI) * r));
			G.solar.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({color: 0x7f9fe0, transparent: true, opacity: 0.34, fog: false, toneMapped: false})));
		}
		this.belt = points(1500, () => { const a = rnd(0, 6.283), r = 25.7 + rnd(-1.6, 1.6) * R(); return [Math.cos(a) * r, rnd(-0.35, 0.35), Math.sin(a) * r, R() > 0.5 ? 0xcbb59a : 0x9a9088, rnd(0.08, 0.2)]; }); G.solar.add(this.belt);

		// model: the Sun is a football. Seven real football fields (105 × 68 m) in a row, 1 unit = 2 m
		const M = G.model;
		const floor = new THREE.Mesh(new THREE.PlaneGeometry(900, 700), new THREE.MeshBasicMaterial({color: 0x05080f, fog: false})); floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.12, 0); M.add(floor);
		const ln = new THREE.LineBasicMaterial({color: 0xd8ffe6, transparent: true, opacity: 0.75, fog: false, toneMapped: false}), seg = [];
		const line = (...q) => { for (let i = 1; i < q.length; i++) seg.push(V3(q[i - 1][0], 0, q[i - 1][1]), V3(q[i][0], 0, q[i][1])); };
		for (let f = 0; f < 7; f++) {
			const x = MX + f * 52.5, w = 52.5, d = 17;
			const turf = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.4, 2 * d), new THREE.MeshBasicMaterial({color: f % 2 ? 0x1c5a34 : 0x236c3f, fog: false})); turf.rotation.x = -Math.PI / 2; turf.position.set(x + w / 2, -0.06, 0); M.add(turf);
			line([x, -d], [x + w, -d], [x + w, d], [x, d], [x, -d]); line([x + w / 2, -d], [x + w / 2, d]);
			for (const s of [0, 1]) { const e = x + s * w, k = s ? -1 : 1; line([e, -10.1], [e + 8.25 * k, -10.1], [e + 8.25 * k, 10.1], [e, 10.1]); }
			const c = []; for (let i = 0; i <= 40; i++) c.push([x + w / 2 + Math.cos(i / 20 * Math.PI) * 4.6, Math.sin(i / 20 * Math.PI) * 4.6]); line(...c);
		}
		const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(seg), ln); lines.position.y = -0.055; M.add(lines);
		const ball = this.foot = makeSun(SC.ball); ball.position.set(MX, 0, 0); M.add(ball);
		// a pin over each planet (the planets themselves are far too small to see)
		this.pins = {}; const AU = SC.earthM;
		for (const [n, au, mm, col] of [['mercury', 0.387, 0.8, 0xc9bfb0], ['venus', 0.723, 1.9, 0xf0dcac], ['earth', 1, 2, 0x6ab8ff], ['mars', 1.524, 1.1, 0xe07a48], ['jupiter', 5.203, 22.6, 0xe8d2b0], ['saturn', 9.54, 19, 0xf0d898], ['uranus', 19.19, 8, 0xa8e2e8], ['neptune', 30.07, 7.8, 0x5a8cf0]]) {
			const g = new THREE.Group(); g.position.set(MX + au * AU, 0, 0); M.add(g);
			const b = new THREE.Mesh(new THREE.SphereGeometry(mm / 2000 / 2, 16, 8), new THREE.MeshBasicMaterial({color: col, fog: false})); g.add(b);
			const h = n === 'earth' || au < 2 ? 0.8 : 7, pole = new THREE.Mesh(new THREE.CylinderGeometry(h / 260, h / 260, h, 6), new THREE.MeshBasicMaterial({color: col, transparent: true, opacity: 0.75, fog: false})); pole.position.y = h / 2 + 0.02; g.add(pole);
			const top = sprite(GLOW(), h * 0.42, {color: col}); top.position.y = h; g.add(top); this.pins[n] = {g, h};
		}

		// yard: a school yard in the evening. A stick is the Sun, a stone and a small stick mark each planet,
		// and a string with a knot at every metre joins them. 1 unit = 1 m = the Earth-Sun distance.
		const D = G.yard, std = (color, o = {}) => new THREE.MeshStandardMaterial({color, roughness: 1, fog: false, ...o});
		const put = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); D.add(o); return o; };
		put(new THREE.PlaneGeometry(130, 90), std(0x6f7f56), 14, -0.012, 0).rotation.x = -Math.PI / 2;
		put(new THREE.PlaneGeometry(40, 9), std(0xb39b74), 14, -0.004, 0).rotation.x = -Math.PI / 2;
		const stone = (r, seed) => { const g = new THREE.SphereGeometry(r, 28, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, f = 1 + 0.13 * Math.sin(2.3 * x + seed) + 0.1 * Math.sin(3.1 * y + 2 * seed) + 0.08 * Math.sin(4.3 * z + 3 * seed); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.72, p.getZ(i) * f); } g.computeVertexNormals(); return g; };
		const wood = std(0x9a6b3f);
		put(new THREE.CylinderGeometry(0.02, 0.028, 1.1, 8), wood, 0, 0.55, 0);
		this.ydSun = sprite(GLOW(), 0.75, {color: 0xffd23c}); this.ydSun.position.set(0, 1.12, 0); D.add(this.ydSun);
		put(new THREE.CylinderGeometry(0.006, 0.006, 30.07, 6), new THREE.MeshBasicMaterial({color: 0xf4ead0, fog: false}), 15.035, 0.03, 0).rotation.z = Math.PI / 2;
		for (let i = 1; i <= 30; i++) put(new THREE.SphereGeometry(i % 5 ? 0.022 : 0.045, 10, 8), new THREE.MeshBasicMaterial({color: i % 5 ? 0xf4ead0 : 0xffc928, fog: false}), i, 0.035, 0);
		Object.entries(YARD).forEach(([n, [x, col]], i) => {
			const far = x > 2, r = far ? 0.17 : 0.055, h = far ? 1 : 0.34, z = -0.09 - (far ? 0.12 : 0);
			put(stone(r, i + 1), std([0x9d958a, 0x8b8378, 0xaaa294][i % 3]), x, r * 0.55, z);
			put(new THREE.CylinderGeometry(h / 70, h / 55, h, 7), wood, x, h / 2, z - r * 1.3);
			const s = sprite(GLOW(), h * 0.5, {color: col}); s.position.set(x, h, z - r * 1.3); D.add(s);
		});
		for (let i = 0; i < 34; i++) put(stone(0.018 + 0.02 * R(), i), std(0x9a9088), 2.7 + rnd(-0.35, 0.35), 0.012, rnd(-0.9, 0.5));
		for (const [x, z, q] of [[-9, -13, 1], [3, -17, 1.25], [15, -15, 0.95], [27, -18, 1.3], [38, -13, 1.1]]) { put(new THREE.CylinderGeometry(0.16 * q, 0.24 * q, 2.6 * q, 8), std(0x5d4330), x, 1.3 * q, z); for (const [a, b, e, f] of [[0, 3.4, 0, 1.5], [0.9, 2.9, 0.3, 1.1], [-0.9, 3, -0.2, 1.15]]) put(stone(f * q, x + a), std(0x558f4e), x + a * q, b * q, z + e * q); }
		this.ydS = pulse(D, 0.3); this.ydTr = trail(D, 40, 0.07, 0xffe08a);

		// year: the road of light, 24 units to a light year
		const Y = G.year; this.yPts = trail(Y, 103, 0.62, 0x6fb8ff);
		this.yPts.forEach((s, i) => { s.position.set(YX + i, 0, 0); });
		this.ySun = sprite(GLOW(), 5, {color: 0xffd48a}); this.ySun.position.set(YX, 0, 0); Y.add(this.ySun);
		this.prox = makeSun(1.1, {tint: [0.9, 0.22, 0.08], hot: [1, 0.6, 0.36], glow: 0xff5a2a}); this.prox.position.set(YX + SC.prox, 0, 0); Y.add(this.prox);
		this.ticks = []; for (let i = 0; i <= 4; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3, 6), new THREE.MeshBasicMaterial({color: 0x9fd4ff, transparent: true, opacity: 0.7, fog: false})); m.position.set(YX + i * SC.ly, 0, 0); Y.add(m); this.ticks.push(m); }
		this.yS = pulse(Y, 6);
		const VG = this.VG = new THREE.Group(), mw = new THREE.MeshStandardMaterial({color: 0xe8e8ee, roughness: 0.45, metalness: 0.4, side: THREE.DoubleSide}), mg = new THREE.MeshStandardMaterial({color: 0xc9a227, roughness: 0.35, metalness: 0.7});
		{ const dish = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 10, 0, 6.3, 0, 0.75), mw); dish.rotation.x = -Math.PI / 2; dish.position.z = -0.3; dish.scale.set(1, 0.6, 1); VG.add(dish);
			const horn = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.55, 8, 1, true), mw); horn.rotation.x = -Math.PI / 2; horn.position.z = -0.85; VG.add(horn);
			const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 10), mg); bus.rotation.x = Math.PI / 2; bus.position.z = 0.05; VG.add(bus);
			const rod = (l, x, y, z, rz, rx = 0) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, l, 6), mw); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); VG.add(m); };
			rod(3.4, -1.9, 0.1, 0.1, Math.PI / 2 - 0.08); rod(1.5, 1, -0.1, 0.1, Math.PI / 2); rod(2, 0.7, -0.9, 0.1, 0.7); rod(2, -0.7, -0.9, 0.1, -0.7);
			const inst = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.3), mg); inst.position.set(1.7, -0.1, 0.1); VG.add(inst);
			for (const i of [0, 1, 2]) { const rtg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.3, 8), mw); rtg.rotation.z = Math.PI / 2; rtg.position.set(-1.1 - i * 0.36, 0.05, 0.1); VG.add(rtg); } }
		VG.scale.setScalar(0.0105); VG.position.set(YX + SC.day, 0.004, 0); VG.rotation.set(0.25, Math.PI / 2 - 0.55, 0.1); Y.add(VG);
		this.vGlow = sprite(GLOW(), 1, {color: 0xfff2c0, opacity: 0.9}); this.vGlow.position.copy(VG.position); Y.add(this.vGlow);

		// mw: our galaxy, the Sun's place in it, and a ray of light that crosses it
		this.mw = makeGalaxy(SC.mwR, {seed: 1, n: 26000, tex: 1024, arms: 2, bar: 1}); G.mw.add(this.mw);
		this.sunP = V3(SC.sunR * Math.cos(0.12), 0.5, SC.sunR * Math.sin(0.12));
		this.hereS = sprite(GLOW(), 3.4, {color: 0xffe08a}); this.hereS.position.copy(this.sunP); G.mw.add(this.hereS);
		this.hereR = new THREE.Mesh(new THREE.RingGeometry(1.7, 1.95, 48), new THREE.MeshBasicMaterial({color: 0xffc928, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false, toneMapped: false})); this.hereR.rotation.x = -Math.PI / 2; this.hereR.position.copy(this.sunP); G.mw.add(this.hereR);
		this.crossS = pulse(G.mw, 7); this.crossTr = trail(G.mw, 90, 1.5);

		// local: the Milky Way and its neighbours (1 unit = 16,700 light years)
		this.mwS = makeGalaxy(3, {seed: 1, n: 5000, tex: 512}); this.mwS.position.copy(LX); this.mwS.rotation.set(0.35, 0, 0.3); G.local.add(this.mwS);
		this.andro = makeGalaxy(4.6, {seed: 6, n: 7000, tex: 512, bar: 0, blue: 0.7}); this.andro.position.copy(LX).add(ANDRO); this.andro.rotation.set(0.95, 0.2, 0.55); G.local.add(this.andro);
		this.tri = makeGalaxy(1.8, {seed: 8, n: 2200, tex: 256, bar: 0}); this.tri.position.copy(LX).add(V3(96, -22, -62).setLength(163)); this.tri.rotation.set(0.7, 0, -0.4); G.local.add(this.tri);
		for (let i = 0; i < 34; i++) { const c = i % 2 ? this.andro.position : LX, d = i < 4 ? rnd(8, 14) : rnd(10, 62), a = rnd(0, 6.283), u = rnd(-1, 1), q = Math.sqrt(1 - u * u); const s = sprite(GLOW(), rnd(0.5, 1.7), {color: [0xffe0b8, 0xcfe0ff, 0xffd2b0][i % 3], opacity: 0.8}); s.position.set(c.x + q * Math.cos(a) * d, c.y + u * d, c.z + q * Math.sin(a) * d); G.local.add(s); }
		this.farL = galaxyField(500, 12, (i, r) => { const u = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - u * u), d = 420 + r() * 500; return [q * Math.cos(a) * d, u * d, q * Math.sin(a) * d, 2.5 + 9 * r() ** 4]; }); G.local.add(this.farL);
		this.aS = pulse(G.local, 5); this.aTr = trail(G.local, 90, 0.9);

		// deep: galaxies everywhere
		this.field = galaxyField(2600, 33, (i, r) => { const z = 160 - r() * 1100, w = 60 + (170 - z) * 0.95; return [(r() * 2 - 1) * w, (r() * 2 - 1) * w * 0.75, z, 2.2 + 11 * r() ** 3]; }); G.deep.add(this.field);

		// web: the observable universe, a ball of galaxies strung along threads
		const nodes = []; while (nodes.length < 340) { const p = V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)); if (p.length() < 1) nodes.push(p.multiplyScalar(58)); }
		const edges = []; nodes.forEach((p, i) => nodes.map((q, j) => [p.distanceTo(q), j]).sort((a, b) => a[0] - b[0]).slice(1, 4).forEach(([, j]) => edges.push([i, j])));
		this.web = points(30000, (i) => {
			let p; if (i % 4) { const [a, b] = edges[Math.floor(R() * edges.length)], k = R(); p = nodes[a].clone().lerp(nodes[b], k); const j = 0.5 + 1.1 * Math.abs(k - 0.5); p.add(V3(rnd(-j, j), rnd(-j, j), rnd(-j, j))); } else { p = nodes[Math.floor(R() ** 1.6 * nodes.length)].clone(); const j = 2.2 * R(); p.add(V3(rnd(-j, j), rnd(-j, j), rnd(-j, j))); }
			return [p.x, p.y, p.z, [0xffc890, 0xc9a0ff, 0x8fb4ff, 0xffe6c8][Math.floor(R() * 4)], 0.28 + 0.6 * R() ** 5, 0.55]; });
		G.web.add(this.web); G.web.add(rim(60.5));
		this.us = sprite(GLOW(), 5, {color: 0xffd23c}); G.web.add(this.us);

		// ball: the class galaxy
		this.cls = makeGalaxy(10, {seed: 14, n: 12000, tex: 512, star: 1.3}); this.cls.rotation.x = 0.12; G.ball.add(this.cls);
		function rim(r) { return new THREE.Mesh(new THREE.SphereGeometry(r, 64, 32), new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
			vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
			fragmentShader: 'varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 4.0); gl_FragColor = vec4(vec3(0.42, 0.5, 1.0) * f * 0.55, 1.0); }'})); }
	}

	setBall(r) { this.ballSize = r; }

	at(name) {
		const w = (site, p, dy = 0) => SITE[site].clone().add(p).add(V3(0, dy, 0));
		if (this.pl[name]) return w('solar', this.pl[name].g.position, PLANETS.find((p) => p[0] === name)[2] + 1.6);
		if (name.startsWith('m_')) { const q = this.pins[name.slice(2)]; return w('model', q.g.position, q.h * 1.25); }
		if (name.startsWith('yd_') && YARD[name.slice(3)]) { const x = YARD[name.slice(3)][0]; return w('yard', V3(x, x > 2 ? 1.35 : 0.5, -0.2)); }
		if (/^y\d$/.test(name)) return w('year', V3(YX + SC.ly * +name[1], 0, 0), -3.6);
		switch (name) {
			case 'earthH': return w('home', V3(0, 8.2, 0));
			case 'laps': return w('home', V3(0, -8.6, 0));
			case 'earthM': return w('moon', V3(0, 3, 0));
			case 'moonM': return w('moon', V3(SC.moon, 2.6, 0));
			case 'moonD': return w('moon', V3(SC.moon / 2, -3.2, 0));
			case 'starN': return w('sun', V3(-26, 15, 0));
			case 'earthT': return w('sun', V3(52, 4.6, 0));
			case 'clock': return w('sun', V3(20, -6, 0));
			case 'sunSol': return w('solar', V3(0, 6.6, 0));
			case 'belt': return w('solar', V3(-18.2, 1.6, 18.2));
			case 'foot': return w('model', V3(MX, 0.15, 0));
			case 'ySun': return w('year', V3(YX, 3.6, 0));
			case 'prox': return w('year', V3(YX + SC.prox, 4, 0));
			case 'voy': return w('year', V3(YX + SC.day, 0.034, 0));
			case 'ySunN': return w('year', V3(YX, 0.016, 0));
			case 'yClock': return w('year', V3(YX + SC.prox * clamp(this.T.ypulse / DUR.ypulse), 5, 0));
			case 'core': return w('mw', V3(0, 9, 0));
			case 'here': return w('mw', this.sunP, 3.6);
			case 'mwClock': return w('mw', V3(0, -9, SC.mwR * 0.7));
			case 'mwL': return w('local', LX, 5);
			case 'andro': return w('local', this.andro.position, 8);
			case 'aClock': return w('local', LX.clone().addScaledVector(ANDRO, 0.5), -5);
			case 'us': return w('web', V3(0, 4.5, 0));
			case 'webL': return w('web', V3(0, -66, 0));
			case 'yd_sun': return w('yard', V3(0, 1.4, 0));
			case 'yd_belt': return w('yard', V3(2.7, 0.75, -0.4));
			case 'ydClock': return w('yard', V3(0.5, -0.22, 0.3));
			case 'ball': return w('ball', V3(0, 7.5, 0));
		}
		return O.clone();
	}

	update(s, t, dt) {
		this.time += dt;
		for (const k of Object.keys(RATE)) { const want = clamp(+s[k] || 0), cur = this.v[k], st = dt / RATE[k]; this.v[k] = cur < want ? Math.min(want, cur + st) : Math.max(want, cur - st * 2); }
		const root = this.root, v = this.v, on = (s.space ?? 0) > 0.01; this.root.visible = on;
		for (const k of COUNTERS) { const n = +s[k] || 0; if (n > (this.last[k] ?? 0) && on) { this.T[k] = 0; this.sfx?.('whoosh'); } else if (!n) this.T[k] = 99; this.last[k] = n; this.T[k] += dt; }
		const cp = this.camPos ?? O, inSpace = on && cp.distanceTo(O) < 700;
		for (const {l, i} of this.hangarLights) l.intensity = inSpace ? 0 : i;
		this.scene.environmentIntensity = inSpace ? 0.015 : this.envI;
		// the old hangar is out of sight here: do not draw it at all
		for (const o of this.scene.children) if (o !== root && !o.isLight && !o.isCamera) { if (inSpace) { o.userData.was ??= o.visible; o.visible = false; } else if (o.userData.was !== undefined) { o.visible = o.userData.was; delete o.userData.was; } }
		if (!on) return;
		const T = this.T, site = SHOT_SITE[this.shotName] ?? 'home', G = this.G;
		for (const k of Object.keys(SITE)) G[k].visible = k === site || cp.distanceTo(SITE[k]) < (k === 'model' ? 60 : k === 'deep' || k === 'local' ? 90 : 110);
		const near = Object.keys(SITE).reduce((a, k) => (cp.distanceTo(SITE[k]) < cp.distanceTo(SITE[a]) ? k : a), 'home');
		const want = OUTSIDE.includes(site) ? 0 : site === 'model' ? 0.55 : 1; this.skyK += clamp(want - this.skyK, -dt * 1.1, dt * 1.1); this.sky.fade(this.skyK);
		this.fogColor.setRGB(0.008 * this.skyK, 0.012 * this.skyK, 0.04 * this.skyK);
		// one lamp: it stands where the Sun is for the stage in view; the planets have the Sun itself
		this.light.intensity = near === 'solar' ? 0 : 3.3; this.light.target.position.copy(SITE[near]);
		this.light.position.copy(SITE[near]).addScaledVector(near === 'sun' ? V3(-1, 0.02, 0.1) : near === 'year' ? V3(-0.5, 0.6, 0.8) : this.sunDir, 200);

		if (G.home.visible) {
			this.earth.spin(-2.1 + t * 0.02);
			const k = clamp(T.lap / DUR.lap), go = T.lap < 1.02; this.lapU.a.value = k * 7.5; this.lapU.o.value = T.lap < 40 ? (go ? 1 : 0.35) : 0; this.lap.visible = T.lap < 40; this.lapS.visible = T.lap < 40;
			const a = k * 7.5 * 2 * Math.PI; this.lapS.position.set(Math.cos(a) * 6.75, Math.sin(a) * 6.75, 0);
		}
		if (G.moon.visible) { this.earthS.spin(-2.1 + t * 0.02); this.moon.rotation.y = 1; this.run(this.moonS, this.moonTr, T.mpulse / DUR.mpulse, V3(1, 0, 0), V3(SC.moon - 0.3, 0, 0), T.mpulse < 90); }
		if (G.sun.visible) { this.star.tick(t); this.earthT.spin(t * 0.05); this.run(this.sunS, this.sunTr, T.spulse / DUR.spulse, V3(-14, 0, 0), V3(50, 0, 0), T.spulse < 90); }
		if (G.solar.visible) {
			this.solSun.tick(t);
			for (const [name, r, , yr] of PLANETS) { const q = this.pl[name], a = q.a0 - t * 0.09 / Math.pow(yr, 0.55); q.g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); q.g.ball.rotation.y = t * 0.25; }
			this.belt.rotation.y = t * 0.012; this.belt.material.uniforms.op.value = 0.45 + 0.75 * v.belt;
		}
		if (G.model.visible) this.foot.tick(t);
		if (G.year.visible) {
			const d = cp.distanceTo(SITE.year.clone().add(V3(YX, 0, 0))), far = clamp((d - 1) / 20);
			this.prox.tick(t); this.ySun.scale.setScalar(Math.min(6, 0.07 * d)); this.vGlow.scale.setScalar(Math.min(1.6, 0.03 * d)); this.vGlow.material.opacity = 0.85 * v.voy * far; this.VG.visible = d < 4;
			this.ticks.forEach((m) => { m.visible = d > 6; });
			const k = clamp(T.ypulse / DUR.ypulse), run = T.ypulse < 90, head = SC.prox * k;
			this.yPts.forEach((p, i) => { p.material.opacity = far * (run && i <= head ? 0.95 : 0.3); });
			this.yS.visible = run && k < 1; this.yS.position.set(YX + head, 0, 0);
		}
		if (G.mw.visible) {
			this.mw.rotation.y = 0; this.hereS.material.opacity = v.here; this.hereR.material.opacity = v.here * (0.55 + 0.45 * Math.sin(t * 3)); this.hereR.scale.setScalar(1 + 0.12 * Math.sin(t * 3));
			this.run(this.crossS, this.crossTr, T.cross / DUR.cross, V3(-SC.mwR, 1.4, 0), V3(SC.mwR, 1.4, 0), T.cross < 90);
		}
		if (G.local.visible) this.run(this.aS, this.aTr, T.apulse / DUR.apulse, LX, this.andro.position, T.apulse < 90);
		if (G.yard.visible) this.run(this.ydS, this.ydTr, T.ylight / DUR.ylight, V3(0, 0.06, 0), V3(1, 0.06, 0), T.ylight < 90);
		if (G.web.visible) { this.web.rotation.y = t * 0.02; this.us.material.opacity = 0.5 + 0.5 * v.here; }
		if (G.ball.visible) { const k = clamp((this.ballSize - 3) / 8.5); this.cls.scale.setScalar(0.42 + 0.72 * k); this.cls.rotation.y = -t * 0.06; this.cls.pts.geometry.setDrawRange(0, Math.floor(400 + 11600 * k)); this.cls.disc.material.opacity = 0.22 + 0.78 * k; }
	}

	// a flash of light runs from a to b and leaves its path lit
	run(s, tr, k0, a, b, live) {
		const k = clamp(k0); s.visible = live && k0 < 1.03; s.position.lerpVectors(a, b, k);
		tr.forEach((d, i) => { const q = (i + 0.5) / tr.length; d.position.lerpVectors(a, b, q); d.material.opacity = live && q <= k ? 0.8 : 0; });
	}
}
