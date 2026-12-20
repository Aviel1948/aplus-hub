// "משימת הביצה" (lesson 19): a sunny drop field, far out past the colony's gate. A tower 20 m tall with
// a brave egg on its top; balls, paper and the egg fall from it with strobe "ghosts" every 0.1 s, so the
// growing gaps show the acceleration; a little Moon stage (a hammer and a feather, no air); a skydiver
// high above the clouds with the two force arrows and the canopy; a lab table with the kit (cardboard
// box, cotton wool, string, a bag) and a small test balcony; and the class brick tower for the game.
// The beats only set numbers in the scene state (BASE below); each value eases at its own pace (RATE);
// the counters (eggFall, dball, paper, moon, test) start one animation each time they step up.
//   space  the drop world is shown · egg: the egg on the tower top · ghost: strobe copies while falling
//   eggFall  each step drops the egg (it breaks) · dball: 1 one ball, 2 a bowling ball and a tennis ball
//   pair  the two balls wait on the top · paper: a flat sheet and a crumpled one fall
//   moon  each step: the astronaut drops the hammer and the feather · diver: the skydiver's fall (0..1)
//   arrows  the two force arrows on the diver · chute: the canopy opens
//   kit  the device on the lab table: 0 the parts, 1 chute only, 2 cushion only, 3 both
//   test  each step drops the device from the balcony (survives only with both) · ball: the brick tower
import * as THREE from 'three';
import {BASE as CBASE} from './colony.js?v=1721-0200';

export const BASE = {...CBASE, space: 0, egg: 0, eggFall: 0, ghost: 0, dball: 0, pair: 0, paper: 0, moon: 0, diver: 0, arrows: 0, chute: 0, kit: 0, test: 0, ball: 0};
export const nextState = (prev, set = {}) => ({...prev, ...set});
const COUNTERS = ['eggFall', 'dball', 'paper', 'moon', 'test', 'kit'];
export function blendState(a, b, k) {
	const s = {};
	for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
		const x = a[key], y = b[key];
		if (COUNTERS.includes(key)) { s[key] = k < 0.5 ? x : y; continue; } // counters jump, they do not ease
		s[key] = typeof x === 'number' && typeof y === 'number' ? x + (y - x) * k : (k < 0.5 ? x : y) ?? y ?? x;
	}
	return s;
}
const RATE = {egg: 0.6, ghost: 0.3, pair: 0.6, diver: 5, arrows: 0.8, chute: 1.6, ball: 1};

export const O = new THREE.Vector3(0, 0, 1500);            // the foot of the tower
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const at = (base, x, y, z) => base.clone().add(V3(x, y, z));
const M = 2;                                               // world units per metre on the field
const H = 20 * M;                                          // the tower: 20 m
const EDGE = 3.6;                                          // the drop line, just off the platform's edge
const MOON = at(O, -250, 0, 250);
const SKYP = at(O, 240, 240, -170);
const LAB = at(O, 34, 0, 26);
const BALLP = at(O, -30, 0, 36);
export const SPACE_SHOTS = {
	field: [at(O, 24, 17, 58), at(O, 0, 19, 0)],
	top: [at(O, 11, H + 6, 15), at(O, EDGE, H - 1, 0)],
	fall: [at(O, 30, H * 0.55, 46), at(O, EDGE, H * 0.45, 0)],
	ground: [at(O, 13, 5, 15), at(O, EDGE, 1, 0)],
	moon: [at(MOON, 1.5, 2.8, 8.5), at(MOON, 0, 1.4, 0)],
	sky: [at(SKYP, 5, 3, 9), at(SKYP, 0, 1.2, 0)],
	lab: [at(LAB, 2.5, 10, 21), at(LAB, 2.5, 4.5, 0)],
	ball: [at(BALLP, 8, 14, 36), at(BALLP, 0, 10, 0)],
};

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (k) => k * k * (3 - 2 * k);
const rnd = (a, b) => a + Math.random() * (b - a);
function canvasTex(w, h, draw) {
	const c = document.createElement('canvas'); c.width = w; c.height = h;
	draw(c.getContext('2d'), w, h);
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const repTex = (t, r, r2 = r) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(r, r2); t.anisotropy = 8; return t; };
// cheap smooth noise for the procedural textures (sums of sines; enough for grass, rock and continents)
const fbm = (x, y, seed = 0) => { let v = 0, a = 0.5, f = 1; for (let o = 0; o < 5; o++) { v += a * Math.sin(x * f * 1.7 + seed * 3.1 + Math.sin(y * f * 1.3 + seed)) * Math.cos(y * f * 1.9 - seed * 2.3 + Math.cos(x * f * 0.7)); f *= 2.03; a *= 0.5; } return v; };
function speckle(g, w, h, base, cols, n, s0 = 1, s1 = 3) { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.globalAlpha = rnd(0.2, 0.75); g.fillStyle = cols[(Math.random() * cols.length) | 0]; const z = rnd(s0, s1); g.fillRect(rnd(0, w), rnd(0, h), z, z); } g.globalAlpha = 1; }
const GRASS = repTex(canvasTex(512, 512, (g, w, h) => {
	speckle(g, w, h, '#4c9a3c', ['#5eae46', '#3c8332', '#6dbf53', '#44903a', '#7cc65d', '#356f2c'], 30000);
	g.lineWidth = 1; for (let i = 0; i < 3200; i++) { g.strokeStyle = ['#2c6a26', '#68b84e', '#8ad06a'][i % 3]; g.globalAlpha = rnd(0.2, 0.55); const x = rnd(0, w), y = rnd(0, h); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-2, 2), y - rnd(3, 8)); g.stroke(); }
	g.globalAlpha = 1;
}), 110);
// the infield: mowing stripes, the way a real stadium lawn looks from above
const LAWN = canvasTex(1024, 1024, (g, w, h) => {
	for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#3f8a35' : '#4a983d'; g.fillRect(i * w / 16, 0, w / 16 + 1, h); }
	for (let i = 0; i < 40000; i++) { g.globalAlpha = rnd(0.08, 0.3); g.fillStyle = ['#2a6a25', '#6fb655', '#357c2e'][i % 3]; g.fillRect(rnd(0, w), rnd(0, h), 2, 2); }
	g.globalAlpha = 1;
});
const TARTAN = repTex(canvasTex(256, 256, (g, w, h) => speckle(g, w, h, '#c0533b', ['#d4664b', '#a8432f', '#cf5a40', '#b84a34'], 9000, 1, 2)), 30);
const REGOLITH = repTex(canvasTex(512, 512, (g, w, h) => {
	const im = g.createImageData(w, h);
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = fbm(x / 40, y / 40, 2) * 0.5 + fbm(x / 7, y / 7, 5) * 0.25 + Math.random() * 0.12; const v = 128 + n * 70; const i = (y * w + x) * 4; im.data[i] = v; im.data[i + 1] = v * 0.98; im.data[i + 2] = v * 0.95; im.data[i + 3] = 255; }
	g.putImageData(im, 0, 0);
}), 9);
const EARTH = canvasTex(512, 256, (g, w, h) => {
	const im = g.createImageData(w, h);
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
		const lat = Math.abs(y / h - 0.5) * 2, n = fbm(x / 46, y / 46, 7) + 0.35 * fbm(x / 12, y / 12, 3), i = (y * w + x) * 4;
		let c;
		if (lat > 0.86) c = [240, 246, 250];
		else if (n > 0.12) { const dry = fbm(x / 30, y / 30, 11) > 0.15 && lat < 0.5; c = dry ? [196, 164, 108] : [62 + n * 60, 128 + n * 40, 58]; }
		else { const d = Math.max(0, -n); c = [18 + 30 * (1 - d), 64 + 50 * (1 - d), 150 + 60 * (1 - d)]; }
		im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = 255;
	}
	g.putImageData(im, 0, 0);
});
const EARTH_CLOUDS = canvasTex(512, 256, (g, w, h) => {
	const im = g.createImageData(w, h);
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = fbm(x / 22, y / 14, 19) + 0.4 * fbm(x / 6, y / 6, 23); const a = Math.max(0, Math.min(1, (n - 0.15) * 2.4)); const i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = a * 230; }
	g.putImageData(im, 0, 0);
});
const FOIL = canvasTex(256, 256, (g, w, h) => {
	g.fillStyle = '#c9971c'; g.fillRect(0, 0, w, h);
	for (let i = 0; i < 260; i++) { g.fillStyle = ['#f2c94c', '#a87a12', '#e0b33a', '#7a5608', '#ffe08a'][i % 5]; g.globalAlpha = rnd(0.35, 0.8); g.beginPath(); const x = rnd(0, w), y = rnd(0, h); g.moveTo(x, y); g.lineTo(x + rnd(-30, 30), y + rnd(-30, 30)); g.lineTo(x + rnd(-30, 30), y + rnd(-30, 30)); g.fill(); }
	g.globalAlpha = 1;
});
// soft cumulus: bright tops, blue-grey bellies
const CLOUD = canvasTex(256, 160, (g, w, h) => {
	for (let i = 0; i < 16; i++) {
		const x = w / 2 + rnd(-80, 80), y = h * 0.55 + rnd(-30, 18) - (Math.abs(x - w / 2) < 50 ? 18 : 0), r = rnd(26, 52);
		const gr = g.createRadialGradient(x, y - r * 0.3, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(250,252,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
		g.fillStyle = gr; g.fillRect(0, 0, w, h);
	}
	g.globalCompositeOperation = 'source-atop';
	const sh = g.createLinearGradient(0, h * 0.35, 0, h); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(120,140,170,.55)');
	g.fillStyle = sh; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
});
const GLOW = canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
const PUFF = canvasTex(128, 128, (g, w) => {
	for (let i = 0; i < 9; i++) {
		const x = w / 2 + rnd(-24, 24), y = w / 2 + rnd(-12, 12), r = rnd(22, 40);
		const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.8)'); gr.addColorStop(0.6, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
		g.fillStyle = gr; g.fillRect(0, 0, w, w);
	}
});
const STAR = canvasTex(32, 32, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
// the result badge after a test drop: a cracked egg (red ring) or a whole egg (green ring)
const BADGE = (ok) => canvasTex(160, 160, (g, w) => {
	g.fillStyle = ok ? '#16a34a' : '#dc2626'; g.beginPath(); g.arc(80, 80, 74, 0, 7); g.fill();
	g.fillStyle = '#fff'; g.beginPath(); g.arc(80, 80, 62, 0, 7); g.fill();
	g.fillStyle = '#fdf6e3'; g.strokeStyle = '#8a7a5a'; g.lineWidth = 4; g.beginPath(); g.ellipse(80, 86, 30, 40, 0, 0, 7); g.fill(); g.stroke();
	if (ok) { g.strokeStyle = '#16a34a'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(64, 88); g.lineTo(77, 101); g.lineTo(100, 72); g.stroke(); }
	else { g.strokeStyle = '#dc2626'; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath(); g.moveTo(52, 78); g.lineTo(64, 70); g.lineTo(72, 84); g.lineTo(84, 72); g.lineTo(94, 86); g.lineTo(108, 76); g.stroke(); }
});
const sprite = (map, size, {color = 0xffffff, opacity = 1, add = false, fog = false} = {}) => {
	const s = new THREE.Sprite(new THREE.SpriteMaterial({map, color, transparent: true, opacity, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog}));
	s.scale.setScalar(size); return s;
};
const std = (color, o = {}) => new THREE.MeshStandardMaterial({color, roughness: 0.75, ...o});

// The egg: a lathe of an egg outline; the hero egg gets two eyes.
const EGG_GEO = (() => {
	const pts = [];
	for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI; const y = -Math.cos(a); const r = Math.sin(a) * (y > 0 ? 0.72 - 0.12 * y : 0.74); pts.push(new THREE.Vector2(r * 0.62, y * 0.62 * 1.18)); }
	return new THREE.LatheGeometry(pts, 28);
})();
const EGG_M = new THREE.MeshPhysicalMaterial({color: 0xfdf3e1, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.4, sheen: 0.3, sheenColor: new THREE.Color(0xfff6e6),
	map: canvasTex(128, 128, (g, w, h) => speckle(g, w, h, '#fdf6ea', ['#efe2c8', '#e6d5b5', '#f7ecd8'], 900, 1, 3))});
function egg(eyes = false) {
	const g = new THREE.Group(), e = new THREE.Mesh(EGG_GEO, EGG_M); e.position.y = 0.73; g.add(e);
	if (eyes) {
		const w = std(0xffffff, {roughness: 0.3}), b = new THREE.MeshBasicMaterial({color: 0x111827});
		for (const x of [-0.17, 0.17]) {
			const s = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), w); s.position.set(x, 0.95, 0.5); s.scale.z = 0.5; g.add(s);
			const p = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), b); p.position.set(x, 0.97, 0.56); g.add(p);
		}
		const brow = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 6, 12, Math.PI), b); brow.position.set(0, 0.72, 0.56); brow.rotation.z = Math.PI; g.add(brow);
	}
	return g;
}
// The splat: white and yolk discs and a few shell bits.
function splat() {
	const g = new THREE.Group();
	const white = new THREE.Mesh(new THREE.CircleGeometry(1.5, 24), new THREE.MeshStandardMaterial({color: 0xf4f1ea, roughness: 0.2, transparent: true, opacity: 0.92}));
	white.rotation.x = -Math.PI / 2; white.position.y = 0.04; white.scale.set(1, 0.75, 1); g.add(white);
	const yolk = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 10), std(0xf5b301, {roughness: 0.25})); yolk.scale.y = 0.35; yolk.position.set(0.2, 0.1, 0.1); g.add(yolk);
	for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 4, 0, 2.2, 0, 1.2), new THREE.MeshStandardMaterial({color: 0xfbf3e2, side: THREE.DoubleSide})); const a = i / 8 * 6.28 + rnd(-0.3, 0.3), d = rnd(1.2, 2.4); s.position.set(Math.cos(a) * d, 0.12, Math.sin(a) * d); s.rotation.set(rnd(0, 3), rnd(0, 3), 0); g.add(s); }
	return g;
}
// A person: body, head, arms, legs.
function person(color, {skin = 0xe8b48f, helmet = false} = {}) {
	const g = new THREE.Group(), m = std(color), sk = std(skin);
	const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.7, 4, 10), m); body.position.y = 1.15; g.add(body);
	const head = new THREE.Mesh(new THREE.SphereGeometry(helmet ? 0.34 : 0.24, 16, 12), helmet ? std(0xf2f4f7, {roughness: 0.3}) : sk); head.position.y = 1.9; g.add(head);
	if (helmet) { const visor = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12, -0.9, 1.8, 0.9, 1.1), std(0xd4a017, {metalness: 0.9, roughness: 0.15})); visor.position.set(0, 1.9, 0.12); g.add(visor); const pack = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 0.3), std(0xdfe3e8)); pack.position.set(0, 1.25, -0.4); g.add(pack); }
	g.userData.arms = [];
	for (const x of [-0.42, 0.42]) { const a = new THREE.Group(); a.position.set(x, 1.5, 0); const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.55, 4, 8), m); arm.position.y = -0.33; a.add(arm); g.add(a); g.userData.arms.push(a); }
	g.userData.legs = [];
	for (const x of [-0.15, 0.15]) { const l = new THREE.Group(); l.position.set(x, 0.75, 0); const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.55, 4, 8), std(helmet ? 0xf2f4f7 : 0x1f2937)); leg.position.y = -0.38; l.add(leg); g.add(l); g.userData.legs.push(l); }
	return g;
}
// An arrow along +y of length 1 (scaled): a shaft and a head.
function arrow(color) {
	const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({color, toneMapped: false, fog: false});
	const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 10), m); shaft.position.y = 0.5; g.add(shaft);
	const head = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.55, 14), m); head.position.y = 1; g.add(head);
	g.userData = {shaft, head};
	return g;
}
function setArrow(a, len) { a.visible = len > 0.05; a.userData.shaft.scale.y = Math.max(0.01, len - 0.4); a.userData.shaft.position.y = (len - 0.4) / 2; a.userData.head.position.y = len - 0.25; }
// The canopy: a striped dome with lines down to the harness.
function canopy(r = 2.6, lines = 1.2) {
	const g = new THREE.Group();
	const cols = [0xef4444, 0xfacc15, 0x3b82f6, 0xffffff];
	for (let i = 0; i < 8; i++) { const seg = new THREE.Mesh(new THREE.SphereGeometry(r, 6, 8, i / 8 * Math.PI * 2, Math.PI / 4, 0, Math.PI / 2.4), std(cols[i % 4], {side: THREE.DoubleSide, roughness: 0.6})); seg.scale.y = 0.6; g.add(seg); }
	const lm = new THREE.LineBasicMaterial({color: 0x334155});
	for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const geo = new THREE.BufferGeometry().setFromPoints([V3(Math.cos(a) * r * 0.86, r * 0.6 * Math.cos(Math.PI / 2.4) + 0.05, Math.sin(a) * r * 0.86), V3(0, -r * lines, 0)]); g.add(new THREE.Line(geo, lm)); }
	return g;
}
// A cardboard box with open top flaps.
function box(w = 1.6, h = 1.3, d = 1.6) {
	const g = new THREE.Group(), m = std(0xc8a06a, {roughness: 0.95});
	const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), m); base.position.y = 0.03; g.add(base);
	for (const [x, z, sx, sz] of [[0, d / 2, w, 0.05], [0, -d / 2, w, 0.05], [w / 2, 0, 0.05, d], [-w / 2, 0, 0.05, d]]) { const s = new THREE.Mesh(new THREE.BoxGeometry(sx, h, sz), m); s.position.set(x, h / 2, z); g.add(s); }
	const tape = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.12, d + 0.02), std(0x9a7a4a)); tape.position.y = h * 0.82; g.add(tape);
	return g;
}
function cotton(n, r) {
	const g = new THREE.Group(), m = std(0xffffff, {roughness: 1});
	for (let i = 0; i < n; i++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(rnd(0.22, 0.36), 1), m); const a = rnd(0, 6.28), d = rnd(0.25, r); p.position.set(Math.cos(a) * d, rnd(0.15, 0.9), Math.sin(a) * d); g.add(p); }
	return g;
}

export class SpaceWorld {
	constructor(scene) {
		const root = this.root = new THREE.Group(); scene.add(root);
		this.v = Object.fromEntries(Object.keys(RATE).map((k) => [k, 0]));
		this.time = 0; this.ballSize = 3; this.last = {}; this.shotName = '';
		this.fogColor = new THREE.Color(0xbfdcf3); this.readout = ''; this.readAt = O.clone(); this.readOn = false;
		this.sfx = null;
		// lights: a warm low sun with real shadows over the tower and the lab, and a soft sky fill
		this.hemi = new THREE.HemisphereLight(0xd6ebff, 0x55743a, 1.15); this.hemi.position.copy(O); root.add(this.hemi);
		this.sun = new THREE.DirectionalLight(0xfff0d6, 3.1); this.sun.position.copy(at(O, -90, 150, 115)); this.sun.target.position.copy(at(O, 12, 0, 12)); root.add(this.sun, this.sun.target);
		{ const sz = matchMedia('(pointer: coarse)').matches ? 1024 : 2048, sc = this.sun.shadow.camera; this.sun.castShadow = true; this.sun.shadow.mapSize.set(sz, sz);
			sc.left = -62; sc.right = 62; sc.top = 62; sc.bottom = -62; sc.near = 20; sc.far = 420; this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.05; this.sun.shadow.radius = 3; }
		// the sky: a shader dome, deep blue overhead, a warm haze at the horizon and a real sun disc with its glow
		const sunDir = this.sun.position.clone().sub(this.sun.target.position).normalize();
		this.sky = new THREE.Mesh(new THREE.SphereGeometry(520, 48, 24), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {sunDir: {value: sunDir}},
			vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
			fragmentShader: `uniform vec3 sunDir; varying vec3 vD;
				void main(){ vec3 d = normalize(vD); float h = max(d.y, 0.0);
					vec3 col = mix(vec3(0.86, 0.91, 0.96), vec3(0.20, 0.47, 0.88), pow(h, 0.5));
					col = mix(col, vec3(0.98, 0.90, 0.78), pow(1.0 - h, 10.0) * 0.45);
					col = mix(col, vec3(0.74, 0.82, 0.88), clamp(-d.y * 6.0, 0.0, 1.0));
					float s = max(dot(d, sunDir), 0.0);
					col += vec3(1.0, 0.86, 0.62) * (pow(s, 6.0) * 0.28 + pow(s, 60.0) * 0.5) + vec3(1.0, 0.98, 0.9) * smoothstep(0.9993, 0.9997, s) * 1.6;
					gl_FragColor = vec4(col, 1.0); }`}));
		this.sky.position.copy(O); this.sky.renderOrder = -1; root.add(this.sky);
		// drifting cumulus clouds, big and soft
		this.clouds = [];
		for (let i = 0; i < 30; i++) { const s = sprite(CLOUD, rnd(70, 150), {opacity: rnd(0.8, 0.98)}); s.scale.y *= 0.62; const a = rnd(0, 6.28), d = rnd(240, 430); s.position.copy(O).add(V3(Math.cos(a) * d, rnd(90, 200), Math.sin(a) * d)); s.userData.a = a; s.userData.d = d; root.add(s); this.clouds.push(s); }
		// the field: textured grass, a striped lawn inside a tartan track with lanes, hills, far mountains, trees
		const ground = this.ground = new THREE.Mesh(new THREE.CircleGeometry(480, 72), std(0xffffff, {map: GRASS, roughness: 0.95})); ground.rotation.x = -Math.PI / 2; ground.position.copy(O); ground.receiveShadow = true; root.add(ground);
		const lawn = new THREE.Mesh(new THREE.CircleGeometry(58, 72), std(0xffffff, {map: LAWN, roughness: 0.9})); lawn.rotation.x = -Math.PI / 2; lawn.position.copy(O).add(V3(0, 0.02, 0)); lawn.receiveShadow = true; root.add(lawn);
		const track = new THREE.Mesh(new THREE.RingGeometry(58, 67, 96, 2), std(0xffffff, {map: TARTAN, roughness: 0.85})); track.rotation.x = -Math.PI / 2; track.position.copy(O).add(V3(0, 0.03, 0)); track.receiveShadow = true; root.add(track);
		const lineM = new THREE.MeshBasicMaterial({color: 0xf8fafc});
		for (let r = 58.1; r < 67; r += 1.48) { const l = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.14, 128), lineM); l.rotation.x = -Math.PI / 2; l.position.copy(O).add(V3(0, 0.05, 0)); root.add(l); }
		const kerb = new THREE.Mesh(new THREE.TorusGeometry(57.9, 0.22, 6, 128), std(0xf1f5f9, {roughness: 0.6})); kerb.rotation.x = -Math.PI / 2; kerb.position.copy(O).add(V3(0, 0.1, 0)); root.add(kerb);
		const hillGeo = new THREE.SphereGeometry(1, 32, 14);
		for (let i = 0; i < 16; i++) { const h = new THREE.Mesh(hillGeo, std([0x4f9842, 0x5aa34a, 0x47893c][i % 3], {roughness: 1})); const a = i / 16 * 6.28 + rnd(-0.1, 0.1), r = rnd(55, 95); h.scale.set(r, r * rnd(0.3, 0.48), r * rnd(0.8, 1.1)); h.position.copy(O).add(V3(Math.cos(a) * 320, -r * 0.12, Math.sin(a) * 320)); root.add(h); }
		// the far mountains: rough cones, blue-grey with snow on the tops (the haze softens them)
		for (let i = 0; i < 11; i++) {
			const r = rnd(80, 130), hh = rnd(80, 150), geo = new THREE.ConeGeometry(r, hh, 9, 6), pp = geo.attributes.position, col = [];
			for (let k = 0; k < pp.count; k++) { const y = pp.getY(k), top = (y + hh / 2) / hh; if (top < 0.98) { pp.setX(k, pp.getX(k) * rnd(0.82, 1.12)); pp.setZ(k, pp.getZ(k) * rnd(0.82, 1.12)); } const snow = top > 0.72; col.push(snow ? 0.95 : 0.42, snow ? 0.96 : 0.5, snow ? 0.98 : 0.6); }
			geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
			const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1, flatShading: true})); const a = i / 11 * 6.28 + 0.3; m.position.copy(O).add(V3(Math.cos(a) * 450, hh / 2 - 25, Math.sin(a) * 450)); root.add(m);
		}
		// trees: round leafy trees and pines, each a little different
		const trunkM = std(0x6b4a2f, {roughness: 0.9}), leafG = new THREE.IcosahedronGeometry(1, 3);
		{ const pp = leafG.attributes.position; for (let k = 0; k < pp.count; k++) { const v = V3(pp.getX(k), pp.getY(k), pp.getZ(k)); v.multiplyScalar(1 + 0.12 * Math.sin(v.x * 5 + v.y * 3) * Math.cos(v.z * 4)); pp.setXYZ(k, v.x, v.y, v.z); } leafG.computeVertexNormals(); }
		const leafMs = [0x3f8f3a, 0x4a9a3a, 0x2f7d33, 0x5aa840].map((c) => std(c, {roughness: 0.85})), pineM = std(0x2a6a35, {roughness: 0.9});
		this.trees = [];
		for (let i = 0; i < 64; i++) {
			const g = new THREE.Group(), a = rnd(0, 6.28), d = i < 22 ? rnd(76, 120) : rnd(120, 230);
			if (i % 3 === 2) { const hgt = rnd(9, 15); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, hgt * 0.35, 7), trunkM); tr.position.y = hgt * 0.17; g.add(tr); for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(hgt * (0.32 - k * 0.06), hgt * 0.36, 9), pineM); c.position.y = hgt * (0.38 + k * 0.17); g.add(c); } }
			else { const hgt = rnd(4.5, 7.5); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, hgt, 7), trunkM); tr.position.y = hgt / 2; g.add(tr); const lm = leafMs[i % 4]; for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(leafG, lm); const r = rnd(2.2, 3.4); b.scale.setScalar(r); b.position.set(rnd(-1.6, 1.6), hgt + rnd(0.4, 2.6), rnd(-1.6, 1.6)); g.add(b); } }
			g.rotation.y = rnd(0, 6.28); g.position.copy(O).add(V3(Math.cos(a) * d, 0, Math.sin(a) * d)); root.add(g); if (d < 125) this.trees.push(g);
		}
		// the grandstand on the far side of the track, with a cheering crowd, and a scoreboard
		const ST = this.stand = new THREE.Group(); ST.position.copy(at(O, 0, 0, -80)); root.add(ST);
		const conc = std(0xcbd5e1, {roughness: 0.8});
		for (let r = 0; r < 7; r++) { const step = new THREE.Mesh(new THREE.BoxGeometry(60, 1, 2.2), conc); step.position.set(0, 0.5 + r * 1, -r * 2.2); step.scale.y = 1 + r * 2; step.position.y = (1 + r * 2) * 0.5; ST.add(step); }
		const roof = new THREE.Mesh(new THREE.BoxGeometry(64, 0.5, 18), std(0x1e3a8a, {metalness: 0.4, roughness: 0.4})); roof.position.set(0, 20, -7); roof.rotation.x = -0.08; ST.add(roof);
		for (const x of [-30, -10, 10, 30]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 20, 8), std(0xe2e8f0, {metalness: 0.6, roughness: 0.3})); c.position.set(x, 10, -15); ST.add(c); }
		this.crowd = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.32, 0.5, 3, 6), std(0xffffff, {roughness: 0.7}), 300);
		{ const mt = new THREE.Matrix4(), cc = new THREE.Color(), cols = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x3b82f6, 0x8b5cf6, 0xec4899, 0xffffff, 0x0ea5e9]; this.crowdPos = [];
			for (let i = 0; i < 300; i++) { const r = (i % 6) + 1, x = rnd(-28, 28); const p = V3(x, (1 + r * 2) + 0.7, -r * 2.2 + 0.2); this.crowdPos.push(p); mt.makeTranslation(p.x, p.y, p.z); this.crowd.setMatrixAt(i, mt); this.crowd.setColorAt(i, cc.setHex(cols[i % cols.length])); } }
		ST.add(this.crowd);
		const board = new THREE.Mesh(new THREE.PlaneGeometry(22, 7), new THREE.MeshBasicMaterial({map: canvasTex(704, 224, (g, w, h) => {
			g.fillStyle = '#0b1220'; g.fillRect(0, 0, w, h); g.strokeStyle = '#facc15'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12);
			g.fillStyle = '#facc15'; g.font = '900 64px Heebo, Arial'; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText('🥚 משימת הביצה', w / 2, 96);
			g.fillStyle = '#e2e8f0'; g.font = '700 46px Heebo, Arial'; g.fillText('A⁺ STADIUM · 2026', w / 2, 170); }), toneMapped: false, fog: false}));
		board.position.set(0, 27, -6); ST.add(board);
		// floodlight masts at the corners of the track
		for (const [x, z] of [[-62, -62], [62, -62], [-62, 62], [62, 62]]) { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 30, 8), std(0xcbd5e1, {metalness: 0.7, roughness: 0.3})); m.position.y = 15; g.add(m); const lamp = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 0.6), std(0x334155, {metalness: 0.5})); lamp.position.set(0, 30, 0); g.add(lamp); const face = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.4), new THREE.MeshBasicMaterial({color: 0xfff7d6})); face.position.set(0, 30, 0.31); g.add(face); g.position.copy(at(O, x, 0, z)); g.lookAt(O.x, 30, O.z); root.add(g); }
		// flags on the track
		for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + 0.2, g = new THREE.Group(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 9, 6), std(0xd1d5db, {metalness: 0.6})); pole.position.y = 4.5; g.add(pole); const fl = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.8), std([0xef4444, 0x14b8a6, 0xfacc15, 0x6366f1][i % 4], {side: THREE.DoubleSide})); fl.position.set(1.5, 8, 0); g.add(fl); g.userData.flag = fl; g.position.copy(O).add(V3(Math.cos(a) * 70, 0, Math.sin(a) * 70)); root.add(g); (this.flags ??= []).push(fl); }

		// ── the tower: four legs, cross braces, a deck on the top; red-white marks every 5 m ──
		const T = this.T = new THREE.Group(); T.position.copy(O); root.add(T);
		const steel = std(0x9aa4b1, {metalness: 0.7, roughness: 0.35});
		for (const [x, z] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, H, 8), steel); l.position.set(x, H / 2, z); T.add(l); }
		for (let y = 4; y < H; y += 5) for (const [x, z, ry] of [[0, -2.2, 0], [0, 2.2, 0], [-2.2, 0, Math.PI / 2], [2.2, 0, Math.PI / 2]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 0.16), steel); b.position.set(x, y, z); b.rotation.y = ry; T.add(b); const d = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.1, 0.1), steel); d.position.set(x, y + 2.5, z); d.rotation.set(0, ry, Math.atan2(5, 4.4) * (y % 2 ? 1 : -1)); T.add(d); }
		const deck = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.5, 6.4), std(0x6b7280, {metalness: 0.4})); deck.position.y = H + 0.25; T.add(deck);
		const railM = std(0xfacc15, {metalness: 0.3});
		for (const [x, z, w, d] of [[0, -3.1, 6.4, 0.12], [-3.1, 0, 0.12, 6.4], [0, 3.1, 6.4, 0.12]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), railM); r.position.set(x, H + 1.6, z); T.add(r); }
		for (const [x, z] of [[-3.1, -3.1], [-3.1, 3.1], [3.1, -3.1], [3.1, 3.1]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.4, 6), railM); p.position.set(x, H + 1.2, z); T.add(p); }
		// the measuring pole beside the drop line: red/white bands every 5 m, with the metre marks
		for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5 * M, 0.35), std(k % 2 ? 0xffffff : 0xef4444)); b.position.set(EDGE + 1.6, (k + 0.5) * 5 * M, -1.2); T.add(b); }
		const pad = new THREE.Mesh(new THREE.CircleGeometry(3.2, 32), std(0xf5f5f4)); pad.rotation.x = -Math.PI / 2; pad.position.set(EDGE, 0.06, 0); T.add(pad);
		const ring = new THREE.Mesh(new THREE.RingGeometry(2.4, 2.9, 32), new THREE.MeshBasicMaterial({color: 0xef4444})); ring.rotation.x = -Math.PI / 2; ring.position.set(EDGE, 0.08, 0); T.add(ring);

		// the hero egg on the top, and the falling things
		this.hero = egg(true); this.hero.position.set(EDGE - 0.6, H + 0.5, 0); this.hero.scale.setScalar(1.5); T.add(this.hero);
		this.fEgg = egg(true); this.fEgg.scale.setScalar(1.5); this.fEgg.visible = false; T.add(this.fEgg);
		this.splat = splat(); this.splat.position.set(EDGE, 0, 0); this.splat.userData.k = 1.6; this.splat.visible = false; T.add(this.splat);
		this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.7, 24, 16), std(0x2563eb, {roughness: 0.35})); this.ball.visible = false; T.add(this.ball);
		this.bowl = new THREE.Mesh(new THREE.SphereGeometry(1.1, 28, 18), std(0x1e1b4b, {roughness: 0.15, metalness: 0.2})); this.bowl.visible = false; T.add(this.bowl);
		this.tennis = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 14), std(0xd9f99d, {roughness: 0.9})); this.tennis.visible = false; T.add(this.tennis);
		this.flat = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.9), std(0xffffff, {side: THREE.DoubleSide, roughness: 0.9})); this.flat.visible = false; T.add(this.flat);
		this.crump = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), std(0xf8fafc, {flatShading: true, roughness: 0.9})); this.crump.visible = false; T.add(this.crump);
		// the strobe ghosts (pooled)
		this.ghosts = []; this.ghostM = new THREE.MeshStandardMaterial({color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false});
		for (let i = 0; i < 64; i++) { const g = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), this.ghostM.clone()); g.visible = false; T.add(g); this.ghosts.push(g); }
		this.drops = []; // the running fall animations

		// ── the Moon stage: a dark sphere of sky with stars and the Earth, grey ground, the astronaut ──
		const MN = this.MN = new THREE.Group(); MN.position.copy(MOON); root.add(MN);
		const msky = new THREE.Mesh(new THREE.SphereGeometry(70, 24, 16), new THREE.MeshBasicMaterial({color: 0x02030a, side: THREE.BackSide, fog: false})); MN.add(msky);
		for (let i = 0; i < 260; i++) { const s = sprite(STAR, rnd(0.25, 0.8)); const d = new THREE.Vector3(rnd(-1, 1), rnd(0.05, 1), rnd(-1, 1)).normalize().multiplyScalar(66); s.position.copy(d); MN.add(s); }
		const earthG = new THREE.Group(); earthG.position.set(-18, 26, -46); MN.add(earthG);
		const earth = new THREE.Mesh(new THREE.SphereGeometry(5, 48, 32), new THREE.MeshStandardMaterial({map: EARTH, roughness: 0.7, metalness: 0, fog: false})); earth.rotation.y = 2.2; earthG.add(earth);
		this.earthClouds = new THREE.Mesh(new THREE.SphereGeometry(5.06, 48, 32), new THREE.MeshStandardMaterial({map: EARTH_CLOUDS, transparent: true, depthWrite: false, roughness: 1, fog: false})); earthG.add(this.earthClouds);
		earthG.add(new THREE.Mesh(new THREE.SphereGeometry(5.5, 48, 32), new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, fog: false,
			vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.0); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
			fragmentShader: 'varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 2.5); gl_FragColor = vec4(vec3(0.35, 0.6, 1.0) * f * 1.4, f); }'})));
		const regM = std(0xffffff, {map: REGOLITH, bumpMap: REGOLITH, bumpScale: 3, roughness: 1});
		const mg = new THREE.Mesh(new THREE.CircleGeometry(69, 64), regM); mg.rotation.x = -Math.PI / 2; mg.position.y = 0.02; mg.receiveShadow = true; MN.add(mg);
		// craters: a raised rim around a shallow bowl (a lathe of the profile)
		const craterG = new THREE.LatheGeometry([[0, -0.32], [0.45, -0.3], [0.8, -0.12], [0.98, 0.12], [1.08, 0.16], [1.3, 0.04], [1.6, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 32);
		for (let i = 0; i < 22; i++) { const c2 = new THREE.Mesh(craterG, regM); const r = rnd(0.9, 4.2), a = rnd(0, 6.28), d = rnd(5, 50); c2.scale.set(r, r * 0.9, r); c2.position.set(Math.cos(a) * d, 0.03, Math.sin(a) * d); c2.receiveShadow = true; MN.add(c2); }
		for (let i = 0; i < 40; i++) { const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(rnd(0.08, 0.35), 0), regM); rk.position.set(rnd(-14, 14), 0.05, rnd(-12, 8)); rk.rotation.set(rnd(0, 3), rnd(0, 3), 0); rk.castShadow = true; MN.add(rk); }
		this.moonSun = new THREE.DirectionalLight(0xffffff, 0); this.moonSun.position.set(30, 18, 26); this.moonSun.target.position.set(0, 0, 0); MN.add(this.moonSun, this.moonSun.target);
		this.moonSun.castShadow = true; { const sc = this.moonSun.shadow.camera; sc.left = -16; sc.right = 16; sc.top = 16; sc.bottom = -16; sc.near = 1; sc.far = 90; this.moonSun.shadow.mapSize.set(1024, 1024); this.moonSun.shadow.bias = -0.0008; }
		const lander = new THREE.Group(); const lb = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 2, 8), std(0xffffff, {map: FOIL, metalness: 0.95, roughness: 0.32})); lb.position.y = 2.4; lander.add(lb);
		for (const [x, z] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 6), std(0xcbd5e1)); l.position.set(x * 0.85, 1.2, z * 0.85); l.rotation.set(z * 0.18, 0, -x * 0.18); lander.add(l); }
		const lt = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 1.6, 6), std(0xd1d5db, {metalness: 0.5, roughness: 0.4})); lt.position.y = 4.2; lander.add(lt);
		const dish = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 8, 0, 6.3, 0, 1.2), std(0xf8fafc, {side: THREE.DoubleSide, metalness: 0.3})); dish.position.set(0.9, 5.3, 0); dish.rotation.z = -0.6; lander.add(dish);
		lander.traverse((m) => { if (m.isMesh) m.castShadow = true; });
		lander.position.set(-7, 0, -9); MN.add(lander);
		const flag = new THREE.Group(); const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 6), std(0xe5e7eb)); fp.position.y = 1.5; flag.add(fp); flag.position.set(4.5, 0, -5); MN.add(flag);
		this.astro = person(0xf2f4f7, {helmet: true}); this.astro.position.set(0, 0, 0); MN.add(this.astro);
		this.astro.userData.arms[0].rotation.x = -1.2; this.astro.userData.arms[1].rotation.x = -1.2;
		this.astro.userData.arms[0].rotation.z = -0.25; this.astro.userData.arms[1].rotation.z = 0.25;
		this.hammer = new THREE.Group(); const hh = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 8), std(0x7a5a3a)); hh.rotation.z = Math.PI / 2; this.hammer.add(hh); const hd = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.3), std(0x6b7280, {metalness: 0.8})); hd.position.x = 0.28; this.hammer.add(hd); MN.add(this.hammer);
		this.feather = new THREE.Group(); const fv = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.6), std(0xf5f5f4, {side: THREE.DoubleSide})); fv.scale.x = 1.6; this.feather.add(fv); const fs = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.7, 4), std(0x9ca3af)); this.feather.add(fs); this.feather.rotation.z = 0.4; MN.add(this.feather);
		this.moonT = 99;

		// ── the sky: the skydiver above a sea of clouds, the two arrows, the canopy ──
		const SK = this.SK = new THREE.Group(); SK.position.copy(SKYP); root.add(SK);
		this.diverP = person(0xf97316); this.diverP.position.set(0, 0, 0); SK.add(this.diverP);
		const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.12), std(0x111827)); goggles.position.set(0, 1.95, 0.2); this.diverP.add(goggles);
		const pack = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 0.28), std(0x1e3a8a)); pack.position.set(0, 1.25, -0.36); this.diverP.add(pack);
		this.canopy = canopy(3.2, 1.35); this.canopy.position.set(0, 5.2, 0); this.canopy.visible = false; SK.add(this.canopy);
		this.aDown = arrow(0xef4444); this.aDown.rotation.z = Math.PI; SK.add(this.aDown);
		this.aUp = arrow(0x3b82f6); SK.add(this.aUp);
		this.streak = []; // clouds and wind lines rushing up past the diver
		for (let i = 0; i < 40; i++) { const s = sprite(PUFF, rnd(6, 16), {opacity: 0.7, fog: false}); s.userData = {x: rnd(-26, 26), z: rnd(-30, 6), y: rnd(-40, 40)}; SK.add(s); this.streak.push(s); }
		this.wind = []; const wm = new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.5, fog: false});
		for (let i = 0; i < 30; i++) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.6, 4), wm); w.userData = {x: rnd(-5, 5), z: rnd(-4, 4), y: rnd(-12, 12)}; SK.add(w); this.wind.push(w); }
		for (let i = 0; i < 30; i++) { const s = sprite(PUFF, rnd(40, 70), {opacity: 0.95}); s.position.set(rnd(-120, 120), -90 + rnd(-6, 6), rnd(-120, 60)); SK.add(s); } // the cloud sea far below
		this.dvT = 0; this.dvY = 0;

		// ── the lab table, the kit and the test balcony ──
		const LB = this.LB = new THREE.Group(); LB.position.copy(LAB); root.add(LB);
		const tableM = std(0xe7d3b1, {roughness: 0.7});
		const top = new THREE.Mesh(new THREE.BoxGeometry(10, 0.4, 5), tableM); top.position.set(-1, 3, 0); LB.add(top);
		for (const [x, z] of [[-5.6, -2.2], [3.6, -2.2], [-5.6, 2.2], [3.6, 2.2]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3, 0.3), std(0x9a7a4a)); l.position.set(x, 1.5, z); LB.add(l); }
		// the loose parts
		const P = this.parts = new THREE.Group(); P.position.y = 3.2; LB.add(P);
		const sheet = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 1.8), std(0xc8a06a, {roughness: 0.95})); sheet.position.set(-4.4, 0.03, 0.3); sheet.rotation.y = 0.2; P.add(sheet);
		const ct = cotton(9, 0.7); ct.position.set(-1.6, 0, 0.8); ct.scale.setScalar(0.8); P.add(ct);
		const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.5, 16), std(0xef4444)); spool.position.set(0.3, 0.25, 1.2); P.add(spool);
		const bag = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2), std(0xbae6fd, {transparent: true, opacity: 0.7, side: THREE.DoubleSide, roughness: 0.2})); bag.rotation.x = -Math.PI / 2; bag.position.set(1.4, 0.04, -0.6); bag.rotation.z = 0.4; P.add(bag);
		const scis = new THREE.Group(); for (const r of [0.35, -0.35]) { const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.12), std(0xcbd5e1, {metalness: 0.9})); b2.rotation.y = r; b2.position.x = 0.4; scis.add(b2); } scis.position.set(2.8, 0.05, 1.3); P.add(scis);
		const pEgg = egg(); pEgg.position.set(0.4, 0, -1.1); pEgg.scale.setScalar(0.9); P.add(pEgg);
		// the device: box + cotton + egg, with the bag canopy above
		const D = this.dev = new THREE.Group(); LB.add(D);
		this.dBox = box(); D.add(this.dBox);
		this.dEgg = egg(true); this.dEgg.scale.setScalar(0.75); this.dEgg.position.y = 0.25; D.add(this.dEgg);
		this.dCot = cotton(16, 0.65); D.add(this.dCot);
		this.dChute = canopy(1.9, 1.1); this.dChute.position.y = 4.3; D.add(this.dChute);
		this.devHome = V3(-1, 3.2, -0.4);
		// the test balcony beside the table
		const bal = new THREE.Group(); bal.position.set(7.6, 0, -3); LB.add(bal);
		for (const [x, z] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 12, 6), steel); l.position.set(x, 6, z); bal.add(l); }
		const bd = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.3, 5), std(0x6b7280)); bd.position.y = 12; bal.add(bd);
		const tpad = new THREE.Mesh(new THREE.CircleGeometry(2.2, 24), std(0xf5f5f4)); tpad.rotation.x = -Math.PI / 2; tpad.position.set(7.6, 0.05, 1.2); LB.add(tpad);
		this.dropAt = V3(7.6, 12.3, 1.2); this.landAt = V3(7.6, 0.06, 1.2);
		this.badge = sprite(BADGE(true), 3.2); this.badgeBad = sprite(BADGE(false), 3.2); this.badge.visible = this.badgeBad.visible = false; LB.add(this.badge, this.badgeBad);
		this.testT = 99; this.testKit = 0;

		// ── the class brick tower ──
		const B = this.B = new THREE.Group(); B.position.copy(BALLP); root.add(B);
		const plinth = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 6, 0.8, 24), std(0x94a3b8)); plinth.position.y = 0.4; B.add(plinth);
		const brickCols = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x14b8a6, 0x3b82f6, 0x8b5cf6, 0xec4899];
		this.ROWS = 34; this.PER = 10;
		this.bricks = new THREE.InstancedMesh(new THREE.BoxGeometry(2.1, 0.9, 1.1), std(0xffffff, {roughness: 0.6}), this.ROWS * this.PER);
		const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), cc = new THREE.Color();
		for (let r = 0; r < this.ROWS; r++) for (let i = 0; i < this.PER; i++) {
			const a = (i + (r % 2) * 0.5) / this.PER * Math.PI * 2;
			q.setFromAxisAngle(V3(0, 1, 0), -a + Math.PI / 2);
			mtx.compose(V3(Math.cos(a) * 3.4, 1.25 + r * 0.95, Math.sin(a) * 3.4), q, V3(1, 1, 1));
			this.bricks.setMatrixAt(r * this.PER + i, mtx); this.bricks.setColorAt(r * this.PER + i, cc.setHex(brickCols[(r + i) % brickCols.length]));
		}
		this.bricks.count = 0; B.add(this.bricks);
		this.crown = sprite(GLOW, 8, {color: 0xffe08a, opacity: 0, add: true}); B.add(this.crown);
		this.rowsShown = 0;
		const shade = (g, cast = true) => g.traverse((m) => { if (m.isMesh && !m.material.transparent) { m.castShadow = cast; m.receiveShadow = true; } });
		[this.T, this.LB, this.B, this.stand, this.astro].forEach((g) => shade(g)); this.trees.forEach((g) => shade(g));
		[this.fEgg, this.ball, this.bowl, this.tennis, this.crump, this.flat].forEach((g) => shade(g));
	}

	// The class tower's size (main's number, about 3 at the start and 11 at the top level).
	setBall(r) { this.ballSize = r; }

	// Start a fall: {obj, x, z, y0, y1, g (units/s² in display), drag (terminal speed in units/s or 0), spin, ghost, onLand, label}
	fall(o) { o.t = 0; o.y = o.y0; o.vy = 0; o.done = false; o.obj.visible = true; o.obj.position.set(o.x, o.y0, o.z); o.gi = 0; o.gt = 0; this.drops.push(o); }
	clearGhosts() { this.ghosts.forEach((g) => { g.visible = false; }); this.gHead = 0; }
	ghostAt(p, r, color) { const g = this.ghosts[(this.gHead = ((this.gHead ?? 0) + 1) % this.ghosts.length)]; g.visible = true; g.position.copy(p); g.scale.setScalar(r); g.material.color.set(color); g.material.opacity = 0.6; }

	startEggFall() {
		this.clearGhosts(); this.splat.visible = false;
		this.hero.visible = false;
		this.fall({obj: this.fEgg, x: EDGE, z: 0, y0: H + 0.5, y1: 0, g: 10 * M, ghost: {r: 0.95, color: 0xffa94d, dy: 1.1}, label: true,
			onLand: () => { this.fEgg.visible = false; this.splat.visible = true; this.splatT = 0; this.sfx?.('splat'); }});
	}
	startBalls(n) {
		this.clearGhosts();
		if (n === 1) {
			this.fall({obj: this.ball, x: EDGE, z: 0, y0: H + 1.2, y1: 0.7, g: 10 * M, ghost: {r: 0.7, color: 0x93c5fd}, label: true, onLand: () => this.sfx?.('thud')});
		} else {
			this.fall({obj: this.bowl, x: EDGE, z: -1.6, y0: H + 1.6, y1: 1.1, g: 10 * M, ghost: {r: 1.1, color: 0xa5b4fc}, label: true, onLand: () => this.sfx?.('thud')});
			this.fall({obj: this.tennis, x: EDGE, z: 1.6, y0: H + 1.6, y1: 0.45, g: 10 * M, drag: 70, ghost: {r: 0.45, color: 0xd9f99d}, onLand: () => this.sfx?.('tap')});
		}
	}
	startPaper() {
		this.clearGhosts();
		this.fall({obj: this.crump, x: EDGE, z: 1.6, y0: H + 1.4, y1: 0.55, g: 10 * M, drag: 34, spin: 3, ghost: {r: 0.55, color: 0xf59e0b}});
		this.fall({obj: this.flat, x: EDGE, z: -1.8, y0: H + 1.4, y1: 0.1, g: 10 * M, drag: 4.2, flutter: true});
	}

	at(name) {
		switch (name) {
			case 'egg': return this.hero.getWorldPosition(new THREE.Vector3()).add(V3(0, 3.4, 0));
			case 'height': return at(O, EDGE + 2.4, H * 0.5, -1.2);
			case 'speed': return this.readAt.clone().add(V3(3.2, 0.6, 0));
			case 'heavy': return this.bowl.getWorldPosition(new THREE.Vector3()).add(V3(0, 2, 0));
			case 'light': return this.tennis.getWorldPosition(new THREE.Vector3()).add(V3(0, 1.6, 0));
			case 'flat': return this.flat.getWorldPosition(new THREE.Vector3()).add(V3(0, 2.2, 0));
			case 'crump': return this.crump.getWorldPosition(new THREE.Vector3()).add(V3(0, 1.6, 0));
			case 'hammer': return this.hammer.getWorldPosition(new THREE.Vector3()).add(V3(0.6, 0.5, 0));
			case 'feather': return this.feather.getWorldPosition(new THREE.Vector3()).add(V3(-0.6, 0.5, 0));
			case 'grav': return at(SKYP, 1.4, -1.2 - this.lenDown * 0.6, 0);
			case 'air': return at(SKYP, 1.4, 3.2 + this.lenUp * 0.5, 0);
			case 'chute': return at(SKYP, 0, 9.2, 0);
			case 'kitChute': return this.dev.localToWorld(V3(0, 6.6, 0));
			case 'kitCot': return this.dev.localToWorld(V3(-1.7, 1.2, 0.9));
			case 'test': return this.LB.localToWorld(this.landAt.clone().add(V3(0, 5.5, 0)));
			case 'ball': return at(BALLP, 0, 1.25 + this.rowsShown * 0.95 + 4, 0);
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
		// counters: each step up starts its animation once (a jump back does not replay it)
		const step = (k) => { const n = +s[k] || 0, up = n > (this.last[k] ?? 0); this.last[k] = n; return up && on ? n : 0; };
		if (step('eggFall')) this.startEggFall();
		const db = step('dball'); if (db) this.startBalls(db);
		if (step('paper')) this.startPaper();
		if (step('moon')) { this.moonT = 0; this.sfx?.('whoosh'); }
		const kitN = +s.kit || 0; const tn = step('test'); if (tn) { this.testT = 0; this.landed = false; this.testKit = kitN; this.badge.visible = this.badgeBad.visible = false; this.sfx?.('whoosh'); }
		step('kit');
		if (!on) return;
		const moonView = (this.camPos ?? O).distanceTo(MOON) < 75;
		this.fogColor.set(moonView ? 0x02030a : 0xd2e3f1);
		this.sun.intensity = moonView ? 0 : 3.1; this.hemi.intensity = moonView ? 0.12 : 1.15; this.moonSun.intensity = moonView ? 3.4 : 0; this.sun.castShadow = !moonView; this.moonSun.castShadow = moonView;
		if (this.earthClouds) this.earthClouds.rotation.y += dt * 0.02;
		if (!moonView && this.crowd) { const mt = this.crowdM ??= new THREE.Matrix4(); const cheer = this.cheer = Math.max(0, (this.cheer ?? 0) - dt * 0.5);
			for (let i = 0; i < this.crowdPos.length; i += 1) { const p = this.crowdPos[i]; mt.makeTranslation(p.x, p.y + Math.max(0, Math.sin(t * (6 + (i % 5)) + i)) * (0.08 + cheer * 0.5), p.z); this.crowd.setMatrixAt(i, mt); }
			this.crowd.instanceMatrix.needsUpdate = true; }
		this.flags?.forEach((f, i) => { f.rotation.y = Math.sin(t * 2 + i) * 0.25; });
		this.clouds.forEach((c) => { c.userData.a += dt * 0.004; c.position.x = O.x + Math.cos(c.userData.a) * c.userData.d; c.position.z = O.z + Math.sin(c.userData.a) * c.userData.d; });

		// the hero egg on the top: shown when egg is set and it has not fallen; a tiny nervous wobble
		const heroOn = v.egg > 0.02 && !this.drops.some((d) => d.obj === this.fEgg && !d.done) && !this.splat.visible;
		this.hero.visible = heroOn; this.hero.scale.setScalar(1.5 * Math.max(0.01, ease(v.egg)));
		this.hero.rotation.z = Math.sin(t * 9) * 0.05; this.hero.rotation.y = 0.5 + Math.sin(t * 0.7) * 0.3;
		if (!(v.egg > 0.02) && !this.drops.length) { this.splat.visible = false; }
		// the two balls waiting on the top
		const pk = ease(v.pair), waiting = pk > 0.02 && !this.drops.some((d) => d.obj === this.bowl);
		if (waiting && !this.bowlFell) { this.bowl.visible = this.tennis.visible = true; this.bowl.position.set(EDGE, H + 1.6, -1.6); this.tennis.position.set(EDGE, H + 1.6, 1.6); this.bowl.scale.setScalar(Math.max(0.01, pk)); this.tennis.scale.setScalar(Math.max(0.01, pk)); }
		if (pk < 0.02 && !this.drops.length) { this.bowl.visible = this.tennis.visible = false; this.bowlFell = false; }

		// the running falls (display gravity g in units/s²; drag: a terminal speed in units/s)
		this.readOn = false;
		for (const d of this.drops) {
			if (d.done) continue;
			d.t += dt;
			if (d.drag) d.vy += (d.g * (1 - (d.vy / d.drag) ** 2)) * dt; else d.vy += d.g * dt;
			d.y -= d.vy * dt;
			let x = d.x, z = d.z;
			if (d.flutter) { x += Math.sin(d.t * 2.2) * 1.4; d.obj.rotation.set(Math.sin(d.t * 2.2) * 0.6 - Math.PI / 2 * 0.2, d.t * 0.4, Math.cos(d.t * 2.2) * 0.5); }
			if (d.spin) d.obj.rotation.x += dt * d.spin;
			if (d.y <= d.y1) { d.y = d.y1; d.done = true; if (d.obj === this.bowl) this.bowlFell = true; this.cheer = 1; d.onLand?.(); }
			d.obj.position.set(x, d.y, z);
			if (d.ghost && s.ghost > 0.5) { d.gt += dt; if (d.gt >= 0.1 && !d.done) { d.gt -= 0.1; this.ghostAt(V3(x, d.y + (d.ghost.dy ?? 0), z), d.ghost.r * (d.obj === this.fEgg ? 1.15 : 1), d.ghost.color); } }
			if (d.label && !d.done) { this.readOn = true; this.readAt.copy(this.T.localToWorld(V3(x, d.y, z))); const sec = d.t, vel = 10 * sec; this.readout = `⏱ ${sec.toFixed(1)} s · ${vel.toFixed(0)} m/s`; }
		}
		if (this.drops.length && this.drops.every((d) => d.done)) { this.lastFall = this.drops.find((d) => d.label); this.lastFallAt = this.time; this.drops.length = 0; }
		if (this.lastFall && !this.readOn) { const d = this.lastFall; this.readAt.copy(this.T.localToWorld(V3(d.x, d.y1 + 1.2, d.z))); this.readout = `⏱ ${d.t.toFixed(1)} s · ${(10 * d.t).toFixed(0)} m/s`; }
		this.landedRead = !!this.lastFall && !this.readOn && this.time - this.lastFallAt < 9;
		if (s.ghost < 0.5 && !this.drops.length) this.clearGhosts();
		if (this.splat.visible) { this.splatT = (this.splatT ?? 0) + dt; const k = clamp(this.splatT / 0.25); this.splat.scale.setScalar(1.6 * (0.3 + 0.7 * ease(k))); }
		// the things that are not falling and not waiting are hidden
		if (!this.drops.some((d) => d.obj === this.ball) && !(+s.dball === 1)) this.ball.visible = false;
		if (!(+s.paper > 0)) { this.flat.visible = this.crump.visible = false; }
		if (!(+s.eggFall > 0) && v.egg < 0.02) { this.fEgg.visible = false; this.splat.visible = false; }

		// the Moon: the astronaut drops both; they fall together at g/6 (shown a little slowed)
		const camP = this.camPos ?? O;
		this.MN.visible = (+s.moon || 0) > 0 && camP.distanceTo(MOON) < 160;
		if (this.MN.visible) {
			this.moonT += dt;
			const hold = V3(0.62, 2.05, 0.55), hold2 = V3(-0.62, 2.05, 0.55);
			const tt = Math.max(0, this.moonT - 3.6), y = Math.max(0.12, 2.05 - 0.5 * 1.62 * (tt / 1.6) ** 2 * 1.6);
			this.hammer.position.set(hold.x, this.moonT < 3.6 ? hold.y : y, hold.z);
			this.feather.position.set(hold2.x, this.moonT < 3.6 ? hold2.y : y + 0.05, hold2.z);
			this.hammer.rotation.z = y <= 0.13 ? 0 : 0.3;
			this.astro.userData.arms.forEach((a) => { a.rotation.x = this.moonT < 3.6 ? -1.2 : -1.2 + Math.min(0.15, tt); });
			this.astro.position.y = Math.abs(Math.sin(t * 1.2)) * 0.03;
		}

		// the sky: the diver speeds up (wind and clouds rush faster) until the arrows are equal; the canopy slows him
		const dv = ease(v.diver), ch = ease(v.chute);
		this.SK.visible = v.diver > 0.001 || this.shotName === 'sky';
		const fallSpeed = (1 - ch) * (0.15 + 0.85 * dv) + ch * 0.12;           // 0..1 of the free-fall terminal speed
		this.lenDown = 3.2; this.lenUp = 3.2 * (ch > 0.01 ? Math.min(1, dv) : dv);
		setArrow(this.aDown, this.lenDown * ease(v.arrows)); this.aDown.position.set(1.0, 0.8, 0.4);
		setArrow(this.aUp, this.lenUp * ease(v.arrows)); this.aUp.position.set(1.0, 1.6, 0.4);
		this.canopy.visible = ch > 0.01; this.canopy.scale.set(Math.max(0.01, ch), Math.max(0.01, ch * (0.6 + 0.4 * ch)), Math.max(0.01, ch));
		// freefall pose (belly down, arms out) turning upright under the canopy
		const P2 = this.diverP; P2.rotation.x = (1 - ch) * (-Math.PI / 2 + 0.25); P2.position.y = (1 - ch) * 1.3 + Math.sin(t * 1.7) * 0.15;
		P2.userData.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * ((1 - ch) * 1.25 + ch * 2.6); a.rotation.x = 0; });
		P2.userData.legs.forEach((l, i) => { l.rotation.x = (1 - ch) * 0.6; l.rotation.z = (i ? 1 : -1) * (1 - ch) * 0.25; });
		const rush = 6 + 70 * fallSpeed;
		this.streak.forEach((c) => { c.userData.y += dt * rush; if (c.userData.y > 40) c.userData.y -= 80; c.position.set(c.userData.x, c.userData.y, c.userData.z); });
		this.wind.forEach((w) => { w.userData.y += dt * rush * 1.6; if (w.userData.y > 12) w.userData.y -= 24; w.position.set(w.userData.x, w.userData.y, w.userData.z); w.visible = fallSpeed > 0.25; });

		// the lab: the parts on the table, the device by kit; the test drop from the balcony
		const kit = +s.kit || 0;
		this.parts.visible = kit === 0;
		this.dev.visible = kit > 0;
		const kitNow = this.testT < 99 ? this.testKit : kit;
		this.dChute.visible = kitNow === 1 || kitNow === 3; this.dCot.visible = kitNow >= 2; this.dBox.visible = kitNow >= 2;
		this.dEgg.position.y = kitNow >= 2 ? 0.45 : 0.25;
		this.testT += dt;
		if (this.testT < 99 && kit > 0) {
			const chute = kitNow === 1 || kitNow === 3, T0 = 0.6, tt = Math.max(0, this.testT - T0);
			const y0 = this.dropAt.y, y1 = this.landAt.y;
			let y;
			if (chute) y = Math.max(y1, y0 - 4.2 * tt); else y = Math.max(y1, y0 - 0.5 * 20 * tt * tt);
			this.dev.position.set(this.dropAt.x, this.testT < T0 ? y0 : y, this.dropAt.z);
			this.dChute.scale.setScalar(chute ? clamp(this.testT / T0 + 0.2) : 1);
			if (y <= y1 && !this.landed) { this.landed = true; this.landT = this.testT; this.cheer = 1; const ok = kitNow === 3; (ok ? this.badge : this.badgeBad).visible = true; this.sfx?.(ok ? 'win' : 'crack'); }
			if (this.landed) { const k = clamp((this.testT - this.landT) / 0.3); const b = kitNow === 3 ? this.badge : this.badgeBad; b.position.copy(this.landAt).add(V3(0, 4 + 0.6 * Math.sin(t * 3), 0)); b.scale.setScalar(3.2 * ease(k)); this.dEgg.rotation.z = kitNow === 3 ? 0 : 0.5; }
			if (this.testT > 9) { this.testT = 99; }
		} else {
			this.landed = false; this.dEgg.rotation.z = 0;
			this.dev.position.copy(this.devHome); this.dChute.scale.setScalar(1);
			if (this.testT >= 99) { this.badge.visible = this.badgeBad.visible = false; }
		}
		if (this.testT >= 99 && this.landed) this.landed = false;

		// the class tower: rows of bricks rise with the class total
		const bk = ease(v.ball);
		this.B.visible = bk > 0.01 || this.shotName === 'ball';
		if (this.B.visible) {
			const want = Math.max(1, Math.min(this.ROWS, Math.round(2 + (this.ballSize - 3) * 4))) * bk;
			this.rowsShown += (want - this.rowsShown) * Math.min(1, dt * 2);
			const full = Math.floor(this.rowsShown);
			this.bricks.count = Math.min(this.ROWS * this.PER, full * this.PER + Math.floor((this.rowsShown - full) * this.PER));
			this.crown.position.set(0, 1.25 + this.rowsShown * 0.95 + 1.5, 0); this.crown.material.opacity = 0.5 + 0.3 * Math.sin(t * 3); this.crown.scale.setScalar(7 + Math.sin(t * 2));
		}
	}
}
