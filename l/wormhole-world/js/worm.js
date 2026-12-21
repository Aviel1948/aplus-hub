// "חור תולעת" (lesson 20): deep space around the Earth. Every stop of the lesson is a small stage in it:
//   home   the Earth, our Sun far off, and Proxima Centauri, the nearest star; a pulse of light crosses
//          the 4.2 light years between them while the Voyager probe barely leaves home
//   apple  an apple: an ant walks the long way round on the skin, a worm digs straight through (x-ray)
//   paper  space as a sheet of paper with the Earth and a far star on it; the sheet folds, and a tunnel
//          (a wormhole) joins the two points; a little ship passes through
//   well   a rubber-sheet grid: a heavy star curves space, a planet circles in the dip
//   bridge the Einstein–Rosen bridge: two funnels of space joined at a throat, light flowing through;
//          then the throat pinches shut (it closes faster than light could cross it)
//   mouth  what a wormhole mouth might look like: a sphere that shows another part of the universe,
//          with our own stars bent around its edge
//   tunnel the ride inside the tunnel (the film)
//   bh     a black hole (real: first image 2019, M87) with its glowing disc and bent light
//   ball   the class star for the game: it grows with the class total
// The beats only set numbers in the scene state (BASE); each value eases at its own pace (RATE);
// the counters (pulse, race, ship, enter) start one animation each time they step up.
import * as THREE from 'three';
import {BASE as CBASE} from './colony.js?v=1723-0100';

export const BASE = {...CBASE, space: 0, pulse: 0, probe: 0, race: 0, xray: 0, path: 0, fold: 0, pierce: 0, ship: 0, mass: 0, orbit: 0, bridge: 0, collapse: 0, enter: 0, warp: 0, ball: 0};
export const nextState = (prev, set = {}) => ({...prev, ...set});
const COUNTERS = ['pulse', 'race', 'ship', 'enter'];
export function blendState(a, b, k) {
	const s = {};
	for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
		const x = a[key], y = b[key];
		if (COUNTERS.includes(key)) { s[key] = k < 0.5 ? x : y; continue; }
		s[key] = typeof x === 'number' && typeof y === 'number' ? x + (y - x) * k : (k < 0.5 ? x : y) ?? y ?? x;
	}
	return s;
}
const RATE = {probe: 9, xray: 1, path: 0.8, fold: 2.6, pierce: 1.8, mass: 2, orbit: 0.8, bridge: 1.2, collapse: 3, warp: 1.2, ball: 1};

export const O = new THREE.Vector3(0, 0, 1500);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const at = (base, x, y, z) => base.clone().add(V3(x, y, z));
const E = O.clone();                          // the Earth
const PX = at(O, -150, 18, -120);             // Proxima Centauri
const AP = at(O, 110, -20, 60);               // the apple
const PP = at(O, -110, -30, 90);              // the paper of space
const WP = at(O, 40, -45, 190);               // the gravity well
const BP = at(O, -190, 0, -10);               // the Einstein–Rosen bridge
const MP = at(O, 170, 30, -80);               // the wormhole mouth
const TP = at(O, 0, 260, 0);                  // the tunnel ride
const BHP = at(O, 60, 40, -230);              // the black hole
const GP = at(O, -40, -50, 60);               // the class star (game)
const PD = 13.5;                               // the two points on the paper: ±PD along it
const SUN_DIR = V3(0.9, 0.28, -0.75).normalize();

export const SPACE_SHOTS = {
	deep: [at(O, 18, 8, 30), at(O, -40, 0, -60)],
	home: [at(E, 12, 4, 11), at(E, -1, 0, 0)],
	far: [at(O, 30, 46, 62), at(O, -78, 6, -62)],
	apple: [at(AP, 1.5, 5, 15.5), at(AP, 0, 0.6, 0)],
	paper: [at(PP, 0, 46, 34), at(PP, 0, 0, 3)],
	paperIn: [at(PP, -2, 8, 22), at(PP, -13, 3.6, 0)],
	well: [at(WP, 0, 24, 36), at(WP, 0, -5, 0)],
	bridge: [at(BP, 0, 12, 72), at(BP, 0, 0, 0)],
	throat: [at(BP, 0, 3, 24), at(BP, 0, 0, 0)],
	mouth: [at(MP, -6, 2, 27), at(MP, 0, 0, 0)],
	tunnel: [at(TP, 0, 0, 0), at(TP, 0, 0, -100)],
	bh: [at(BHP, 0, 5, 38), at(BHP, 0, 0, 0)],
	ball: [at(GP, 0, 9, 34), at(GP, 0, 4, 0)],
};

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (k) => k * k * (3 - 2 * k);
const rnd = (a, b) => a + Math.random() * (b - a);
function canvasTex(w, h, draw, srgb = true) {
	const c = document.createElement('canvas'); c.width = w; c.height = h;
	draw(c.getContext('2d'), w, h);
	const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
const fbm = (x, y, seed = 0) => { let v = 0, a = 0.5, f = 1; for (let o = 0; o < 5; o++) { v += a * Math.sin(x * f * 1.7 + seed * 3.1 + Math.sin(y * f * 1.3 + seed)) * Math.cos(y * f * 1.9 - seed * 2.3 + Math.cos(x * f * 0.7)); f *= 2.03; a *= 0.5; } return v; };
const GLOW = canvasTex(256, 256, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,.75)'); r.addColorStop(0.45, 'rgba(255,255,255,.18)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
const SOFT = canvasTex(64, 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
// a star with four thin spikes (the bright ones)
const FLARE = canvasTex(256, 256, (g, w) => {
	const c = w / 2; const r = g.createRadialGradient(c, c, 0, c, c, c * 0.5); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.2, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)');
	g.fillStyle = r; g.fillRect(0, 0, w, w);
	for (const [dx, dy] of [[1, 0], [0, 1]]) { const l = g.createLinearGradient(c - dx * c, c - dy * c, c + dx * c, c + dy * c); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(0.5, 'rgba(255,255,255,.9)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; if (dx) g.fillRect(0, c - 1.5, w, 3); else g.fillRect(c - 1.5, 0, 3, w); }
});
const EARTH = canvasTex(1024, 512, (g, w, h) => {
	const im = g.createImageData(w, h);
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
		const lat = Math.abs(y / h - 0.5) * 2, n = fbm(x / 92, y / 92, 7) + 0.35 * fbm(x / 24, y / 24, 3), i = (y * w + x) * 4;
		const k = fbm(x / 9, y / 9, 5) * 16, k2 = fbm(x / 30, y / 30, 11);
		let c;
		if (lat > 0.88 - 0.05 * fbm(x / 20, y / 20, 2)) c = [232 + k * 0.5, 240, 248];
		else if (n > 0.12) {
			const hi = clamp((n - 0.12) * 2.2);
			if (k2 > 0.18 && lat < 0.55) c = [196 + k, 160 + k, 108 + k * 0.6];                       // desert
			else if (lat > 0.62) c = [96 + k, 104 + k, 78 + k];                                            // tundra
			else c = [42 + 40 * hi + k, 92 + 36 * (1 - hi) + k, 40 + k * 0.6];                             // forest
			if (hi > 0.7) c = c.map((v) => v * 0.8 + 40);                                                  // mountains
		} else { const d = clamp(-n * 2.6); c = [8 + 40 * (1 - d) ** 3, 38 + 90 * (1 - d) ** 3, 92 + 80 * (1 - d) ** 2]; }
		im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = 255;
	}
	g.putImageData(im, 0, 0);
	g.filter = 'blur(1.1px)'; g.drawImage(g.canvas, 0, 0); g.filter = 'none';
});
const EARTH_NIGHT = canvasTex(1024, 512, (g, w, h) => {
	g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
	for (let i = 0; i < 9000; i++) { const x = rnd(0, w), y = rnd(h * 0.18, h * 0.82); const n = fbm(x / 92, y / 92, 7) + 0.35 * fbm(x / 24, y / 24, 3); if (n < 0.16 || fbm(x / 30, y / 30, 11) > 0.2) continue; const a = rnd(0.25, 0.9); g.fillStyle = `rgba(255,${190 + rnd(0, 40)},120,${a})`; g.fillRect(x, y, rnd(0.8, 2), rnd(0.8, 2)); }
});
const EARTH_ROUGH = canvasTex(512, 256, (g, w, h) => {
	const im = g.createImageData(w, h);
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = fbm(x / 46, y / 46, 7) + 0.35 * fbm(x / 12, y / 12, 3); const v = n > 0.12 ? 235 : 70; const i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
	g.putImageData(im, 0, 0);
}, false);
const EARTH_CLOUDS = canvasTex(1024, 512, (g, w, h) => {
	const im = g.createImageData(w, h);
	for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = fbm(x / 44, y / 28, 19) + 0.4 * fbm(x / 12, y / 12, 23); const a = clamp((n - 0.15) * 2.4); const i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = a * 235; }
	g.putImageData(im, 0, 0);
});
// soft clouds of colour on a canvas (screen blend), for the sky and the other universe
function clouds(g, w, h, cols, n, r0, r1, a0, a1, band) {
	g.globalCompositeOperation = 'screen';
	for (let i = 0; i < n; i++) {
		const x = rnd(0, w), y = band ? h / 2 + Math.sin(x / w * Math.PI * 2) * h * 0.12 + rnd(-1, 1) * h * band : rnd(0, h), r = rnd(r0, r1);
		const gr = g.createRadialGradient(x, y, 0, x, y, r), c = cols[i % cols.length], a = rnd(a0, a1);
		gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`);
		g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
		if (x < r) { g.save(); g.translate(w, 0); g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); } // wrap around
	}
	g.globalCompositeOperation = 'source-over';
}
function dots(g, w, h, n, band) {
	for (let i = 0; i < n; i++) {
		const x = rnd(0, w), y = band && i % 2 ? h / 2 + Math.sin(x / w * Math.PI * 2) * h * 0.12 + (Math.random() - 0.5) * h * band : rnd(0, h);
		const b = Math.random(), s = b > 0.985 ? 1.8 : b > 0.9 ? 1.1 : 0.6;
		g.fillStyle = `rgba(${200 + rnd(0, 55)},${210 + rnd(0, 45)},255,${0.4 + 0.6 * Math.random()})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
	}
}
// Our sky: dark, the Milky Way as a glowing band, many stars (an equirectangular picture).
const SKYTEX = canvasTex(2048, 1024, (g, w, h) => {
	g.fillStyle = '#02030a'; g.fillRect(0, 0, w, h);
	clouds(g, w, h, ['70,90,170', '110,70,160', '170,120,90', '60,120,170'], 260, 40, 160, 0.05, 0.16, 0.07);
	clouds(g, w, h, ['255,230,200', '200,210,255'], 120, 10, 50, 0.05, 0.14, 0.04);
	g.globalCompositeOperation = 'multiply'; // dark dust lanes in the band
	for (let i = 0; i < 90; i++) { const x = rnd(0, w), y = h / 2 + Math.sin(x / w * Math.PI * 2) * h * 0.12 + rnd(-1, 1) * h * 0.02, r = rnd(8, 40); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(20,10,20,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
	g.globalCompositeOperation = 'source-over';
	clouds(g, w, h, ['140,60,170', '40,90,160', '170,60,90'], 10, 120, 260, 0.05, 0.1, 0);
	dots(g, w, h, 9000, 0.06);
});
// The other side of the wormhole: a golden nebula and a big spiral galaxy (also equirectangular).
const OTHERTEX = canvasTex(2048, 1024, (g, w, h) => {
	const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#120624'); bg.addColorStop(0.5, '#2a0d2e'); bg.addColorStop(1, '#071a2a'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
	clouds(g, w, h, ['255,140,60', '255,80,140', '255,200,90', '120,60,220', '60,200,220'], 170, 40, 200, 0.04, 0.14, 0);
	dots(g, w, h, 5000, 0);
	// the galaxy, near the middle of what the camera sees through the mouth
	const cx = w * 0.28, cy = h * 0.5;
	g.globalCompositeOperation = 'screen';
	const core = g.createRadialGradient(cx, cy, 0, cx, cy, 160); core.addColorStop(0, 'rgba(255,248,225,1)'); core.addColorStop(0.15, 'rgba(255,210,150,.85)'); core.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = core; g.fillRect(cx - 160, cy - 160, 320, 320);
	for (let arm = 0; arm < 2; arm++) for (let i = 0; i < 2600; i++) {
		const k = i / 2600, a = arm * Math.PI + k * 5 + rnd(-0.22, 0.22), d = 14 + k * 230 + rnd(-10, 10);
		g.fillStyle = `hsla(${k < 0.3 ? 40 : 205 + rnd(-25, 25)},85%,${65 + rnd(0, 30)}%,${0.55 * (1 - k * 0.8)})`;
		g.beginPath(); g.arc(cx + Math.cos(a + 0.4) * d, cy + Math.sin(a + 0.4) * d * 0.5, rnd(0.8, 2.6), 0, 7); g.fill();
	}
	g.globalCompositeOperation = 'source-over';
});
OTHERTEX.wrapS = SKYTEX.wrapS = THREE.RepeatWrapping;
const OTHERPIC = canvasTex(1024, 1024, (g, w) => {
	const bg = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w * 0.75); bg.addColorStop(0, '#2a0f3a'); bg.addColorStop(0.6, '#140726'); bg.addColorStop(1, '#06121f'); g.fillStyle = bg; g.fillRect(0, 0, w, w);
	clouds(g, w, w, ['255,120,60', '255,70,150', '120,70,230', '60,190,230', '255,190,90'], 90, 50, 210, 0.05, 0.16, 0);
	dots(g, w, w, 2600, 0);
	const cx = w / 2, cy = w / 2;
	g.globalCompositeOperation = 'screen';
	for (let arm = 0; arm < 2; arm++) for (let i = 0; i < 5200; i++) {
		const k = i / 5200, a = arm * Math.PI + k * 5.6 + rnd(-0.28, 0.28), d = 18 + k * 330 + rnd(-14, 14);
		g.fillStyle = `hsla(${k < 0.25 ? 38 : 200 + rnd(-30, 40)},90%,${62 + rnd(0, 30)}%,${0.6 * (1 - k * 0.75)})`;
		const x = Math.cos(a) * d, y = Math.sin(a) * d * 0.62;
		g.beginPath(); g.arc(cx + x * 0.94 - y * 0.34, cy + x * 0.34 + y * 0.94, rnd(0.8, 2.8), 0, 7); g.fill();
	}
	for (let i = 0; i < 40; i++) { const k = rnd(0.2, 0.9), a = rnd(0, 6.28), d = 18 + k * 330, x = Math.cos(a) * d, y = Math.sin(a) * d * 0.62, r = rnd(6, 16); const gr = g.createRadialGradient(cx + x * 0.94 - y * 0.34, cy + x * 0.34 + y * 0.94, 0, cx + x * 0.94 - y * 0.34, cy + x * 0.34 + y * 0.94, r); gr.addColorStop(0, 'rgba(255,120,200,.5)'); gr.addColorStop(1, 'rgba(255,120,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); }
	const core = g.createRadialGradient(cx, cy, 0, cx, cy, 120); core.addColorStop(0, 'rgba(255,250,235,1)'); core.addColorStop(0.2, 'rgba(255,215,150,.9)'); core.addColorStop(1, 'rgba(255,160,80,0)'); g.fillStyle = core; g.fillRect(0, 0, w, w);
	g.globalCompositeOperation = 'source-over';
});
// space drawn as a sheet: dark blue with a faint grid and stars
const PAPER = canvasTex(1024, 564, (g, w, h) => {
	const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#0b1a3f'); bg.addColorStop(0.5, '#13154a'); bg.addColorStop(1, '#2a1247'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
	clouds(g, w, h, ['80,120,255', '200,90,255', '60,200,255'], 60, 30, 140, 0.05, 0.18, 0);
	g.strokeStyle = 'rgba(140,190,255,.28)'; g.lineWidth = 1.5;
	for (let x = 0; x <= w; x += w / 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
	for (let y = 0; y <= h; y += h / 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
	dots(g, w, h, 900, 0);
	g.strokeStyle = 'rgba(190,220,255,.7)'; g.lineWidth = 5; g.strokeRect(2, 2, w - 4, h - 4);
});
PAPER.anisotropy = 8;
// the apple's skin: red with yellow streaks and tiny pores
const APPLE = canvasTex(512, 256, (g, w, h) => {
	const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#9b1b12'); bg.addColorStop(0.5, '#c62a1a'); bg.addColorStop(1, '#8f1a10'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
	for (let i = 0; i < 380; i++) { const x = rnd(0, w); g.strokeStyle = `rgba(${230 + rnd(0, 25)},${rnd(120, 190)},60,${rnd(0.05, 0.22)})`; g.lineWidth = rnd(1, 4); g.beginPath(); g.moveTo(x, rnd(0, h * 0.2)); g.bezierCurveTo(x + rnd(-14, 14), h * 0.4, x + rnd(-14, 14), h * 0.6, x + rnd(-8, 8), rnd(h * 0.8, h)); g.stroke(); }
	for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(255,230,170,${rnd(0.15, 0.45)})`; g.fillRect(rnd(0, w), rnd(0, h), 1.4, 1.4); }
});
const sprite = (map, size, {color = 0xffffff, opacity = 1, add = true} = {}) => {
	const s = new THREE.Sprite(new THREE.SpriteMaterial({map, color, transparent: true, opacity, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false, toneMapped: false}));
	s.scale.setScalar(size); return s;
};
function points(n, place, {size = 1.6, map = SOFT, opacity = 0.9, atten = true} = {}) {
	const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color();
	for (let i = 0; i < n; i++) { const [x, y, z, hex] = place(i); pos.set([x, y, z], i * 3); c.set(hex); col.set([c.r, c.g, c.b], i * 3); }
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
	return new THREE.Points(geo, new THREE.PointsMaterial({size, map, vertexColors: true, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: atten, fog: false, toneMapped: false}));
}
// equirectangular lookup, shared by the shaders
const EQ = `vec2 eq(vec3 d){ return vec2(atan(d.z, d.x) / 6.2831853 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / 3.1415927 + 0.5); }`;
// glowing grid lines on a surface, from its uv (n0 lines around, n1 along), for the funnels and the tunnel
const GRID_FS = `uniform vec3 col; uniform float amp, grow, t; varying vec2 vUv; varying float vF;
	float line(float x, float n){ float f = abs(fract(x * n) - 0.5); return smoothstep(0.5 - 0.035 * n / 20.0, 0.5, f); }
	void main(){ if (vF > grow) discard;
		float g = max(line(vUv.x, 36.0), line(vUv.y - t * 0.08, 14.0));
		float glow = 0.16 + 0.84 * g;
		gl_FragColor = vec4(col * glow * amp, glow * amp); }`;

export class SpaceWorld {
	constructor(scene) {
		const root = this.root = new THREE.Group(); scene.add(root);
		this.v = Object.fromEntries(Object.keys(RATE).map((k) => [k, 0]));
		this.time = 0; this.last = {}; this.shotName = ''; this.ballSize = 3;
		this.fogColor = new THREE.Color(0x000004);
		this.sfx = null;
		this.hangarLights = scene.children.filter((o) => o.isLight).map((l) => ({l, i: l.intensity}));
		this.scene = scene; this.envI = scene.environmentIntensity ?? 1;
		// light: the Sun, far to one side; a faint blue fill for the dark sides
		this.sun = new THREE.DirectionalLight(0xfff3e0, 3.2); this.sun.position.copy(E).addScaledVector(SUN_DIR, 300); this.sun.target.position.copy(E); root.add(this.sun, this.sun.target);
		this.fill = new THREE.HemisphereLight(0x4058a0, 0x0a0610, 0.22); root.add(this.fill);
		// ── the sky: a painted sphere (the Milky Way's glow) and crisp stars in front of it ──
		const sky = this.skyBall = new THREE.Mesh(new THREE.SphereGeometry(1500, 64, 32), new THREE.MeshBasicMaterial({map: SKYTEX, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false}));
		sky.position.copy(O); sky.renderOrder = -2; sky.rotation.set(0.5, 0.3, 0.25); root.add(sky);
		const SC = [0xffffff, 0xcfe0ff, 0xfff0d8, 0xffd2a8, 0xa8c8ff];
		this.stars = points(2600, (i) => { const u = rnd(-1, 1), a = rnd(0, 6.283), q = Math.sqrt(1 - u * u), r = 1300; return [O.x + q * Math.cos(a) * r, O.y + u * r, O.z + q * Math.sin(a) * r, SC[i % SC.length]]; }, {size: 2.2, atten: false, opacity: 0.95});
		root.add(this.stars);
		for (let i = 0; i < 26; i++) { const u = rnd(-0.8, 0.8), a = rnd(0, 6.283), q = Math.sqrt(1 - u * u); const s = sprite(FLARE, rnd(16, 34), {color: SC[i % SC.length], opacity: rnd(0.5, 0.9)}); s.position.set(O.x + q * Math.cos(a) * 1250, O.y + u * 1250, O.z + q * Math.sin(a) * 1250); root.add(s); }
		// the Sun: a bright disc with a big soft glow, far away
		const sunP = E.clone().addScaledVector(SUN_DIR, 900);
		const sunG = sprite(GLOW, 260, {color: 0xffd9a0, opacity: 0.9}); sunG.position.copy(sunP); root.add(sunG);
		const sunF = sprite(FLARE, 120, {color: 0xffffff}); sunF.position.copy(sunP); root.add(sunF);

		// ── home: the Earth with clouds and a blue rim of air ──
		const EG = this.EG = new THREE.Group(); EG.position.copy(E); root.add(EG);
		this.earth = new THREE.Mesh(new THREE.SphereGeometry(6, 96, 48), new THREE.MeshStandardMaterial({map: EARTH, roughnessMap: EARTH_ROUGH, roughness: 1, metalness: 0, emissiveMap: EARTH_NIGHT, emissive: 0xffffff, emissiveIntensity: 1}));
		// city lights only on the night side
		this.earth.material.onBeforeCompile = (sh) => { sh.uniforms.sunW = {value: SUN_DIR}; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWN = normalize(mat3(modelMatrix) * normal);');
			sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWN; uniform vec3 sunW;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= smoothstep(0.1, -0.25, dot(normalize(vWN), sunW)) * 0.9;'); };
		this.earth.rotation.z = 0.41; EG.add(this.earth);
		this.eClouds = new THREE.Mesh(new THREE.SphereGeometry(6.07, 96, 48), new THREE.MeshStandardMaterial({map: EARTH_CLOUDS, transparent: true, depthWrite: false, roughness: 1}));
		this.eClouds.rotation.z = 0.41; EG.add(this.eClouds);
		const rim = (r, col, pw, k) => new THREE.Mesh(new THREE.SphereGeometry(r, 64, 32), new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: {col: {value: new THREE.Color(col)}, sun: {value: SUN_DIR}},
			vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
			fragmentShader: `uniform vec3 col, sun; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - max(dot(vN, vV), 0.0), ${pw.toFixed(1)}); float lit = 0.25 + 0.75 * smoothstep(-0.3, 0.5, dot(vN, sun)); gl_FragColor = vec4(col * f * lit * ${k.toFixed(2)}, 1.0); }`}));
		EG.add(rim(6.22, 0x5ab4ff, 2.6, 1.15));
		// Proxima Centauri: a small red star, glowing
		const PG = this.PG = new THREE.Group(); PG.position.copy(PX); root.add(PG);
		PG.add(new THREE.Mesh(new THREE.SphereGeometry(2.4, 32, 16), new THREE.MeshBasicMaterial({color: 0xff8a5a, toneMapped: false, fog: false})));
		PG.add(sprite(GLOW, 26, {color: 0xff5a2a, opacity: 0.95}), sprite(FLARE, 44, {color: 0xffb08a, opacity: 0.8}));
		// the path of light between them: faint dots; a bright pulse runs along it
		this.pathPts = []; const PN = 90;
		for (let i = 0; i <= PN; i++) { const k = i / PN; const p = E.clone().lerp(PX, k); p.y += Math.sin(k * Math.PI) * 10; this.pathPts.push(p); }
		this.pathDots = this.pathPts.map((p) => { const s = sprite(SOFT, 1.3, {color: 0x7fd8ff, opacity: 0.35}); s.position.copy(p); root.add(s); return s; });
		this.pulseS = sprite(GLOW, 9, {color: 0xbff0ff}); this.pulseS.visible = false; root.add(this.pulseS);
		this.pulseT = 99;
		// the Voyager probe: a dish, a body, a long boom (tiny, near home)
		const VG = this.VG = new THREE.Group(); root.add(VG);
		const mw = new THREE.MeshStandardMaterial({color: 0xe8e8ee, roughness: 0.4, metalness: 0.5}), mg = new THREE.MeshStandardMaterial({color: 0xc9a227, roughness: 0.35, metalness: 0.8});
		const dish = new THREE.Mesh(new THREE.SphereGeometry(0.7, 24, 8, 0, 6.3, 0, 0.6), mw); dish.rotation.x = Math.PI / 2; VG.add(dish);
		const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.3, 10), mg); body.rotation.x = Math.PI / 2; body.position.z = -0.35; VG.add(body);
		const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), mw); boom.rotation.z = Math.PI / 2; boom.position.set(0.9, 0, -0.4); VG.add(boom);
		VG.add(sprite(GLOW, 2.2, {color: 0xfff2c0, opacity: 0.6}));

		// ── the apple: an ant on the skin, a worm straight through ──
		const AG = this.AG = new THREE.Group(); AG.position.copy(AP); root.add(AG);
		const prof = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI; let r = Math.sin(a) * 5 * (1 + 0.08 * Math.sin(a * 2)), y = -Math.cos(a) * 4.7; if (i < 4) { r *= 1; y += (4 - i) * 0.12; } if (i > 36) y -= (i - 36) * 0.22; prof.push(new THREE.Vector2(Math.max(0.01, r), y)); }
		this.appleMat = new THREE.MeshPhysicalMaterial({map: APPLE, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.25, transparent: true, side: THREE.DoubleSide});
		this.apple = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), this.appleMat); AG.add(this.apple);
		const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.8, 8), new THREE.MeshStandardMaterial({color: 0x5a3a1a, roughness: 0.9})); stem.position.set(0.15, 4.4, 0); stem.rotation.z = -0.2; AG.add(stem);
		const leafS = new THREE.Shape(); leafS.moveTo(0, 0); leafS.quadraticCurveTo(0.9, 0.6, 2.2, 0); leafS.quadraticCurveTo(0.9, -0.6, 0, 0);
		const leaf = new THREE.Mesh(new THREE.ShapeGeometry(leafS), new THREE.MeshStandardMaterial({color: 0x3f9d2f, roughness: 0.6, side: THREE.DoubleSide})); leaf.position.set(0.3, 4.9, 0); leaf.rotation.set(0.6, 0.3, 0.4); AG.add(leaf);
		// inside (seen with the x-ray): the flesh core and the worm's tunnel
		this.flesh = new THREE.Mesh(new THREE.SphereGeometry(4.6, 40, 20), new THREE.MeshStandardMaterial({color: 0xfff1c2, roughness: 0.8, transparent: true, opacity: 0, depthWrite: false})); AG.add(this.flesh);
		this.tunnelA = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 9.6, 20, 1, true), new THREE.MeshBasicMaterial({color: 0x3f8f3a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending}));
		this.tunnelA.rotation.z = Math.PI / 2; AG.add(this.tunnelA);
		// the ant (black, six legs) and the worm (green segments)
		this.ant = new THREE.Group(); const am = new THREE.MeshStandardMaterial({color: 0x141414, roughness: 0.5});
		[[-0.32, 0.18], [0, 0.14], [0.3, 0.22]].forEach(([x, r]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), am); b.position.x = x; b.scale.set(1.3, 0.85, 0.9); this.ant.add(b); });
		for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 4), am); l.position.set(-0.15 + (i % 3) * 0.15, -0.05, i < 3 ? 0.18 : -0.18); l.rotation.x = i < 3 ? 0.9 : -0.9; this.ant.add(l); }
		this.ant.scale.setScalar(1.5); AG.add(this.ant);
		this.worm = new THREE.Group(); const wm = new THREE.MeshStandardMaterial({color: 0x9be86a, roughness: 0.4, emissive: 0x3a8a20, emissiveIntensity: 0.9});
		for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.42 - i * 0.02, 12, 10), wm); this.worm.add(s); }
		const eyeM = new THREE.MeshBasicMaterial({color: 0x111111}); for (const z of [0.18, -0.18]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), eyeM); e.position.set(0.3, 0.2, z); this.worm.children[0].add(e); }
		AG.add(this.worm);
		// the two routes, as glowing dots: the long way round (orange) and the short way through (green)
		this.antPath = []; this.wormPath = [];
		for (let i = 0; i <= 40; i++) { const a = Math.PI - i / 40 * Math.PI; const p = V3(Math.cos(a) * 5.25, Math.sin(a) * 5.0, 1.6 * Math.sin(a)); const s = sprite(SOFT, 0.75, {color: 0xffb347, opacity: 0}); s.position.copy(p); AG.add(s); this.antPath.push(s); }
		for (let i = 0; i <= 14; i++) { const s = sprite(SOFT, 0.85, {color: 0x9dff7a, opacity: 0}); s.position.set(-5.2 + i / 14 * 10.4, 0, 0); AG.add(s); this.wormPath.push(s); }
		this.raceT = 99;

		// ── the paper of space, which folds; a tunnel joins the two points ──
		const PG2 = this.PPG = new THREE.Group(); PG2.position.copy(PP); root.add(PG2);
		this.sheetGeo = new THREE.PlaneGeometry(36, 22, 120, 24); this.sheetGeo.rotateX(-Math.PI / 2);
		this.sheetHome = this.sheetGeo.attributes.position.array.slice();
		this.sheet = new THREE.Mesh(this.sheetGeo, new THREE.MeshStandardMaterial({map: PAPER, emissiveMap: PAPER, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.7, side: THREE.DoubleSide}));
		PG2.add(this.sheet);
		// the two points on it: the Earth and a far star
		this.pA = new THREE.Group(); this.pA.add(new THREE.Mesh(new THREE.SphereGeometry(1.1, 32, 16), new THREE.MeshStandardMaterial({map: EARTH, roughness: 0.8, emissive: 0x0a2040})), sprite(GLOW, 4.5, {color: 0x6ab8ff, opacity: 0.7})); PG2.add(this.pA);
		this.pB = new THREE.Group(); this.pB.add(new THREE.Mesh(new THREE.SphereGeometry(0.9, 24, 12), new THREE.MeshBasicMaterial({color: 0xffe3a0, toneMapped: false})), sprite(FLARE, 9, {color: 0xffd27a})); PG2.add(this.pB);
		this.sheetDots = []; for (let i = 0; i <= 44; i++) { const s = sprite(SOFT, 0.8, {color: 0xffb347, opacity: 0}); PG2.add(s); this.sheetDots.push(s); }
		// the tunnel: a funnel at each end and a narrow throat (a catenoid), drawn as a glowing grid
		const cat = []; const CN = 40, GAP = 2 * 12 / Math.PI, c0 = 1.55;
		for (let i = 0; i <= CN; i++) { const y = i / CN * GAP; cat.push(new THREE.Vector2(c0 * Math.cosh((y - GAP / 2) / c0 * 1.25), y)); }
		this.gap = GAP;
		this.tube = new THREE.Mesh(new THREE.LatheGeometry(cat, 72), new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
			uniforms: {col: {value: new THREE.Color(0x66e0ff)}, amp: {value: 0}, grow: {value: 0}, t: {value: 0}},
			vertexShader: 'varying vec2 vUv; varying float vF; void main(){ vUv = uv; vF = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: GRID_FS}));
		PG2.add(this.tube);
		this.tubeGlow = sprite(GLOW, 10, {color: 0x7a6bff, opacity: 0}); PG2.add(this.tubeGlow);
		this.shipP = this.makeShip(0x9ef0ff); PG2.add(this.shipP); this.shipT = 99;

		// ── the gravity well: a grid that a heavy star pulls down; a planet circles in the dip ──
		const WG = this.WG = new THREE.Group(); WG.position.copy(WP); root.add(WG);
		const wg = new THREE.PlaneGeometry(76, 76, 150, 150); wg.rotateX(-Math.PI / 2);
		this.wellU = {mass: {value: 0}, col: {value: new THREE.Color(0x5ad1ff)}};
		this.well = new THREE.Mesh(wg, new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: this.wellU,
			vertexShader: `uniform float mass; varying vec2 vP; varying float vD;
				float depth(float r){ return -mass * 15.0 / (1.0 + r * r / 26.0); }
				void main(){ vec3 p = position; float r = length(p.xz); p.y += depth(r); vP = p.xz; vD = r; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
			fragmentShader: `uniform vec3 col; varying vec2 vP; varying float vD;
				float line(float x){ float f = abs(fract(x / 3.8) - 0.5); return smoothstep(0.43, 0.5, f); }
				void main(){ float g = max(line(vP.x), line(vP.y)); float fade = 1.0 - smoothstep(26.0, 38.0, vD);
					vec3 c = mix(col, vec3(0.75, 0.55, 1.0), smoothstep(14.0, 2.0, vD)); float a = (0.05 + 0.95 * g) * fade;
					gl_FragColor = vec4(c * a, a); }`}));
		WG.add(this.well);
		this.wStar = new THREE.Group(); this.wStar.add(new THREE.Mesh(new THREE.SphereGeometry(3, 40, 20), new THREE.MeshBasicMaterial({color: 0xfff0c8, toneMapped: false})), sprite(GLOW, 22, {color: 0xffc46b}), sprite(FLARE, 30, {color: 0xffe3b0, opacity: 0.8})); WG.add(this.wStar);
		this.planet = new THREE.Mesh(new THREE.SphereGeometry(1.1, 32, 16), new THREE.MeshStandardMaterial({map: EARTH, roughness: 0.8, emissive: 0x0a1a30})); WG.add(this.planet);
		this.orbitDots = []; for (let i = 0; i < 60; i++) { const s = sprite(SOFT, 0.7, {color: 0x9fe6ff, opacity: 0}); WG.add(s); this.orbitDots.push(s); }
		this.orbA = 0;

		// ── the Einstein–Rosen bridge: two funnels joined at a throat (Flamm's paraboloid) ──
		const BG = this.BG = new THREE.Group(); BG.position.copy(BP); root.add(BG);
		const RS = 3.2, RR = 40, prU = [], prL = [];
		for (let i = 0; i <= 60; i++) { const k = i / 60, r = RS + (RR - RS) * k * k, y = 2 * Math.sqrt(RS * (r - RS)); prU.push(new THREE.Vector2(r, y)); prL.push(new THREE.Vector2(r, -y)); }
		this.bridgeU = [];
		for (const [pr, col, sgn] of [[prU, 0x5ad1ff, 1], [prL, 0xff6ad5, -1]]) {
			const u = {col: {value: new THREE.Color(col)}, amp: {value: 0}, grow: {value: 2}, t: {value: 0}, collapse: {value: 0}, sgn: {value: sgn}};
			const m = new THREE.Mesh(new THREE.LatheGeometry(pr, 96), new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: u,
				vertexShader: `uniform float collapse, sgn; varying vec2 vUv; varying float vF;
					void main(){ vUv = uv; vF = 0.0; vec3 p = position; float r = length(p.xz);
						float near = 1.0 - smoothstep(${RS.toFixed(1)}, ${(RS + 12).toFixed(1)}, r);
						float k = mix(1.0, max(0.0, (r - ${RS.toFixed(1)}) / max(r, 0.001)), collapse * near);
						p.xz *= k; p.y += sgn * collapse * (2.0 + 6.0 * near);
						gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
				fragmentShader: GRID_FS.replace('gl_FragColor = vec4(col * glow * amp, glow * amp);', 'float fade = 1.0 - smoothstep(0.75, 1.0, vUv.y); gl_FragColor = vec4(col * glow * amp * fade, glow * amp * fade);')}));
			BG.add(m); this.bridgeU.push(u);
		}
		this.neck = sprite(GLOW, 14, {color: 0xb08cff, opacity: 0}); BG.add(this.neck);
		// light flowing from our side down through the throat to the far side
		this.flowP = []; const FN = 260;
		this.flow = points(FN, (i) => { this.flowP.push({a: rnd(0, 6.283), p: rnd(-1, 1), s: rnd(0.25, 0.45)}); return [0, 0, 0, i % 2 ? 0xbff6ff : 0xffc8f0]; }, {size: 0.9, opacity: 0});
		BG.add(this.flow); this.RS = RS; this.RR = RR;

		// ── the mouth: a sphere that shows another part of the universe, our stars bent around it ──
		const MG = this.MG = new THREE.Group(); MG.position.copy(MP); root.add(MG);
		this.mouthU = {other: {value: OTHERPIC}, sky: {value: SKYTEX}, t: {value: 0}, ctr: {value: MP.clone()}};
		this.mouth = new THREE.Mesh(new THREE.SphereGeometry(9, 96, 64), new THREE.ShaderMaterial({uniforms: this.mouthU, fog: false,
			vertexShader: 'varying vec3 vN; varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
			fragmentShader: `uniform sampler2D other, sky; uniform float t; uniform vec3 ctr; varying vec3 vN; varying vec3 vW; ${EQ}
				vec3 rotY(vec3 d, float a){ float c = cos(a), s = sin(a); return vec3(c * d.x - s * d.z, d.y, s * d.x + c * d.z); }
				void main(){ vec3 V = normalize(vW - cameraPosition); vec3 N = normalize(vN); float mu = clamp(dot(-V, N), 0.0, 1.0);
					vec3 F = normalize(ctr - cameraPosition), R = normalize(cross(F, vec3(0.0, 1.0, 0.0))), U = cross(R, F);
					vec3 dIn = normalize(V - (N + V * mu) * 0.4 * (1.0 - mu));
					vec2 p = vec2(dot(dIn, R), dot(dIn, U)) / max(dot(dIn, F), 0.05);
					float ca = cos(t * 0.03), sa = sin(t * 0.03); p = mat2(ca, -sa, sa, ca) * p;
					vec3 o = texture2D(other, 0.5 + p * 0.95).rgb * 1.3;
					vec3 dOut = reflect(V, N); vec3 s = texture2D(sky, eq(rotY(dOut, 0.4))).rgb * 1.15;
					float m = smoothstep(0.08, 0.42, mu);
					vec3 c = mix(s, o, m);
					c += vec3(0.55, 0.78, 1.0) * pow(1.0 - mu, 9.0) * 1.3;
					c += vec3(1.0, 0.85, 0.6) * smoothstep(0.42, 0.3, mu) * smoothstep(0.18, 0.3, mu) * 0.25;
					gl_FragColor = vec4(c, 1.0);
					#include <colorspace_fragment>
				}`}));
		MG.add(this.mouth);
		MG.add(sprite(GLOW, 34, {color: 0x6aa8ff, opacity: 0.32}));
		this.mouthRing = new THREE.Mesh(new THREE.RingGeometry(9.05, 9.6, 128), new THREE.MeshBasicMaterial({color: 0xcfe6ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide}));
		MG.add(this.mouthRing);
		this.shipM = this.makeShip(0xffe39a); root.add(this.shipM); this.shipM.visible = false; this.enterT = 99;

		// ── the tunnel ride: inside a long glowing tube, streaks of light rush past ──
		const TG = this.TG = new THREE.Group(); TG.position.copy(TP); root.add(TG);
		this.tunU = {t: {value: 0}, sp: {value: 0}};
		const tun = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 700, 72, 1, true), new THREE.ShaderMaterial({uniforms: this.tunU, side: THREE.BackSide, depthWrite: false, fog: false,
			vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
			fragmentShader: `uniform float t, sp; varying vec2 vUv;
				float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
				float n(vec2 p, float P){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 j = vec2(mod(i.x + 1.0, P), i.y); i.x = mod(i.x, P);
					return mix(mix(h(i), h(vec2(j.x, i.y)), f.x), mix(h(i + vec2(0, 1)), h(vec2(j.x, i.y + 1.0)), f.x), f.y); }
				void main(){ float z = vUv.y * 700.0;
					float flow = z * 0.06 + t * (0.6 + sp * 9.0);
					float u = vUv.x;
					float s = pow(n(vec2(u * 48.0, flow * 0.35), 48.0), 6.0) * 3.0 + n(vec2(u * 12.0, flow * 0.5), 12.0) * 0.35 + pow(n(vec2(u * 16.0, flow * 0.12), 16.0), 3.0) * 0.9;
					vec3 c1 = vec3(0.15, 0.35, 1.0), c2 = vec3(0.75, 0.25, 1.0), c3 = vec3(1.0, 0.7, 0.35);
					float m = 0.5 + 0.5 * sin(z * 0.012 + t * 0.7);
					vec3 col = mix(mix(c1, c2, m), c3, smoothstep(0.75, 1.0, n(vec2(u * 6.0, flow * 0.05), 6.0))) * s;
					col += vec3(0.9, 0.95, 1.0) * smoothstep(0.9, 1.0, 1.0 - vUv.y) * 0.0;
					float rings = smoothstep(0.92, 1.0, sin(z * 0.15 + t * (2.0 + sp * 18.0)) * 0.5 + 0.5) * 0.35;
					gl_FragColor = vec4(col + vec3(0.5, 0.6, 1.0) * rings, 1.0); }`}));
		tun.rotation.x = Math.PI / 2; tun.position.z = -340; TG.add(tun);
		const endG = sprite(GLOW, 90, {color: 0xffffff, opacity: 0.95}); endG.position.z = -560; TG.add(endG);
		this.streaks = []; const sg = new THREE.BufferGeometry(); const sp = new Float32Array(240 * 6);
		sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
		this.streakLines = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({color: 0xcfe3ff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false}));
		for (let i = 0; i < 240; i++) { const a = rnd(0, 6.283), r = rnd(2.5, 6.6); this.streaks.push({x: Math.cos(a) * r, y: Math.sin(a) * r, z: rnd(-400, 5)}); }
		TG.add(this.streakLines);

		// ── the black hole: a black ball, a glowing disc, the disc's far side bent over and under it ──
		const HG = this.HG = new THREE.Group(); HG.position.copy(BHP); root.add(HG);
		this.hole = new THREE.Mesh(new THREE.SphereGeometry(6, 64, 32), new THREE.MeshBasicMaterial({color: 0x000000, fog: false})); HG.add(this.hole);
		const DISC_FS = `uniform float t, alpha; varying vec2 vP;
			float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
			float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
			void main(){ float r = length(vP), a = atan(vP.y, vP.x);
				float k = clamp((r - 7.0) / 19.0, 0.0, 1.0);
				float sw = a + t * 1.6 / (0.4 + k * 2.0);
				float bands = n(vec2(sw * 6.0, r * 0.9)) * 0.6 + n(vec2(sw * 18.0, r * 2.5)) * 0.4;
				vec3 hot = vec3(1.0, 0.95, 0.85), mid = vec3(1.0, 0.62, 0.22), cool = vec3(0.75, 0.18, 0.05);
				vec3 c = mix(mix(hot, mid, smoothstep(0.0, 0.35, k)), cool, smoothstep(0.35, 1.0, k));
				float dop = 1.0 + 0.75 * cos(a - 2.8);
				float inten = (1.0 - k) * (1.0 - k) * (0.55 + 0.9 * bands) * dop * 2.2 * smoothstep(0.0, 0.04, k);
				gl_FragColor = vec4(c * inten * alpha, inten * alpha); }`;
		this.discU = {t: {value: 0}, alpha: {value: 1}};
		const discM = new THREE.ShaderMaterial({uniforms: this.discU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
			vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: DISC_FS});
		this.disc = new THREE.Mesh(new THREE.RingGeometry(7, 26, 192, 6), discM); this.disc.rotation.x = -Math.PI / 2 + 0.16; HG.add(this.disc);
		this.haloU = {t: {value: 0}, alpha: {value: 0.75}};
		this.halo = new THREE.Mesh(new THREE.RingGeometry(6.4, 13, 192, 4), new THREE.ShaderMaterial({uniforms: this.haloU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
			vertexShader: 'varying vec2 vP; void main(){ vP = position.xy * 2.0 - normalize(position.xy) * 6.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: DISC_FS}));
		HG.add(this.halo);
		this.photon = new THREE.Mesh(new THREE.RingGeometry(6.08, 6.32, 160), new THREE.MeshBasicMaterial({color: 0xffe9c4, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide})); HG.add(this.photon);
		this.infall = points(900, () => { const a = rnd(0, 6.283), r = rnd(8, 30); return [Math.cos(a) * r, rnd(-0.25, 0.25), Math.sin(a) * r, [0xffd9a0, 0xffa060, 0xfff3d6][Math.floor(rnd(0, 3))]]; }, {size: 0.22, opacity: 0.8});
		this.infall.rotation.x = 0.16; HG.add(this.infall);

		// ── the class star: it grows with the class total ──
		const GG = this.GG = new THREE.Group(); GG.position.copy(GP); root.add(GG);
		this.cStar = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.MeshBasicMaterial({color: 0xffe9a8, toneMapped: false})); GG.add(this.cStar);
		this.cGlow = sprite(GLOW, 10, {color: 0xffb84a, opacity: 0.9}); GG.add(this.cGlow);
		this.cFlare = sprite(FLARE, 14, {color: 0xffffff, opacity: 0.7}); GG.add(this.cFlare);
		this.cRing = points(500, () => { const a = rnd(0, 6.283), r = rnd(1.4, 2.6); return [Math.cos(a) * r, rnd(-0.08, 0.08), Math.sin(a) * r, [0x9fe6ff, 0xffd27a, 0xff9ad5][Math.floor(rnd(0, 3))]]; }, {size: 0.35, opacity: 0.9}); GG.add(this.cRing);
	}

	makeShip(col) {
		const g = new THREE.Group();
		const hull = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.6, 16), new THREE.MeshStandardMaterial({color: 0xe8eef8, roughness: 0.3, metalness: 0.6, emissive: 0x223355}));
		hull.rotation.x = -Math.PI / 2; g.add(hull);
		const flame = sprite(GLOW, 2.6, {color: col}); flame.position.z = 1.1; g.add(flame);
		g.add(sprite(GLOW, 3.4, {color: col, opacity: 0.45}));
		g.visible = false; return g;
	}

	setBall(r) { this.ballSize = r; }

	// the sheet of paper, folded by f (0 flat .. 1 folded over): arc length s along it → x, y and the normal
	fold(s, f) {
		const LB = 12, s0 = -LB / 2, s1 = LB / 2, al = f * Math.PI;
		if (al < 1e-4) return {x: s, y: 0, nx: 0, ny: 1};
		const r = LB / al;
		if (s <= s0) return {x: s, y: 0, nx: 0, ny: 1};
		if (s <= s1) { const th = (s - s0) / r; return {x: s0 + r * Math.sin(th), y: r * (1 - Math.cos(th)), nx: -Math.sin(th), ny: Math.cos(th)}; }
		const ex = s0 + r * Math.sin(al), ey = r * (1 - Math.cos(al)), d = s - s1;
		return {x: ex + d * Math.cos(al), y: ey + d * Math.sin(al), nx: -Math.sin(al), ny: Math.cos(al)};
	}

	at(name) {
		const w = (g, x, y, z) => g.localToWorld(V3(x, y, z));
		switch (name) {
			case 'earth': return at(E, 0, 8.4, 0);
			case 'prox': return at(PX, 0, 6, 0);
			case 'dist': return this.pathPts[45].clone().add(V3(0, 4, 0));
			case 'probe': return this.VG.position.clone().add(V3(0, 2.2, 0));
			case 'ant': return this.ant.getWorldPosition(new THREE.Vector3()).add(V3(0, 1.6, 0));
			case 'worm': return w(this.AG, 0, -2.2, 5.4);
			case 'A': return this.pA.getWorldPosition(new THREE.Vector3()).add(V3(0, -2.6 + 4.4 * (1 - this.v.fold), 0));
			case 'B': return this.pB.getWorldPosition(new THREE.Vector3()).add(V3(0, 2.6, 0));
			case 'tube': return w(this.PPG, -PD + 4.5, this.gap / 2, 4);
			case 'mass': return w(this.WG, 0, -15 * this.v.mass + 7, 0);
			case 'planet': return this.planet.getWorldPosition(new THREE.Vector3()).add(V3(0, 2.2, 0));
			case 'up': return at(BP, 22, 21, 0);
			case 'down': return at(BP, 22, -21, 0);
			case 'neck': return at(BP, 7, 0, 0);
			case 'mouth': return at(MP, 0, 11.5, 0);
			case 'bh': return at(BHP, 0, 15, 0);
			case 'ball': return at(GP, 0, 4 + this.ballSize * 0.55 + 3, 0);
		}
		return O.clone();
	}

	update(s, t, dt) {
		this.time += dt;
		for (const k of Object.keys(RATE)) {
			const want = clamp(+s[k] || 0), cur = this.v[k], st = dt / RATE[k];
			this.v[k] = cur < want ? Math.min(want, cur + st) : Math.max(want, cur - st * 2);
		}
		const v = this.v, on = (s.space ?? 0) > 0.01;
		this.root.visible = on;
		const step = (k) => { const n = +s[k] || 0, up = n > (this.last[k] ?? 0); this.last[k] = n; return up && on ? n : 0; };
		if (step('pulse')) { this.pulseT = 0; this.sfx?.('whoosh'); }
		if (step('race')) { this.raceT = 0; this.sfx?.('tap'); }
		if (step('ship')) { this.shipT = 0; this.sfx?.('whoosh'); }
		if (step('enter')) { this.enterT = 0; this.sfx?.('whoosh'); }
		// in space the hangar's lights are dimmed (they would light the dark side of the Earth)
		const inSpace = on && (this.camPos ?? E).distanceTo(O) < 700;
		for (const {l, i} of this.hangarLights) l.intensity = inSpace ? i * 0.08 : i;
		this.scene.environmentIntensity = inSpace ? 0.02 : this.envI; // the hangar's soft room light would light the dark side of the Earth
		if (!on) return;
		const ek = ease, cp = this.camPos ?? E, dst = SPACE_SHOTS[this.shotName]?.[0];
		for (const [g, c, r] of [[this.AG, AP, 120], [this.PPG, PP, 120], [this.WG, WP, 130], [this.BG, BP, 160], [this.MG, MP, 140], [this.TG, TP, 60], [this.HG, BHP, 170], [this.GG, GP, 110]]) g.visible = cp.distanceTo(c) < r || (dst && dst.distanceTo(c) < r);

		// home: the Earth turns, the clouds drift; the pulse of light runs to Proxima (about 5 s on screen)
		this.earth.rotation.y += dt * 0.05; this.eClouds.rotation.y += dt * 0.065;
		this.pulseT += dt;
		const pk = clamp(this.pulseT / 5);
		this.pulseS.visible = this.pulseT < 5.6;
		if (this.pulseS.visible) { const i = Math.min(89, Math.floor(pk * 90)), f = pk * 90 - i; this.pulseS.position.lerpVectors(this.pathPts[i], this.pathPts[i + 1], f); this.pulseS.scale.setScalar(7 + Math.sin(t * 20) * 0.8); }
		this.pathDots.forEach((d, i) => { const lit = this.pulseT < 99 && i / 90 <= pk; d.material.opacity = lit ? 0.85 : 0.3; d.scale.setScalar(lit ? 1.7 : 1.2); });
		// Voyager: in the time light crosses, it moves almost nothing (a few percent of the way)
		{ const k = v.probe * 0.035, i = Math.floor(k * 90); this.VG.position.lerpVectors(this.pathPts[i], this.pathPts[i + 1], k * 90 - i).add(V3(0, 1.2, 0)); if (v.probe < 0.01) this.VG.position.copy(this.pathPts[3]).add(V3(0, 1.2, 0)); this.VG.lookAt(PX); this.VG.rotateY(Math.PI); }

		// apple: x-ray shows the inside; the race starts on its counter (worm through, ant round the top)
		const xr = v.xray;
		this.appleMat.opacity = 1 - 0.7 * xr; this.appleMat.depthWrite = xr < 0.05;
		this.flesh.material.opacity = 0.22 * xr; this.tunnelA.material.opacity = 0.32 * xr;
		this.raceT += dt;
		const wk = clamp(this.raceT / 3.2), ak = clamp(this.raceT / (3.2 * Math.PI / 2 * 1.05));
		const racing = this.raceT < 99;
		this.worm.visible = racing || xr > 0.05;
		this.worm.children.forEach((sg, i) => { const x = -5.6 + (racing ? wk : 0) * 11.2 - i * 0.55; sg.position.set(Math.max(-6, x), Math.sin(t * 8 + i * 0.9) * 0.12, Math.cos(t * 8 + i * 0.9) * 0.08); sg.visible = x > -5.9 || !racing ? true : false; });
		{ const a = Math.PI - (racing ? ak : 0) * Math.PI; const p = V3(Math.cos(a) * 5.25, Math.sin(a) * 5.0, 1.6 * Math.sin(a)); this.ant.position.copy(p); const a2 = a - 0.05; this.ant.lookAt(this.AG.localToWorld(V3(Math.cos(a2) * 5.25, Math.sin(a2) * 5.0, 1.6 * Math.sin(a2)))); this.ant.rotateY(-Math.PI / 2); }
		this.antPath.forEach((d, i) => { d.material.opacity = racing && i / 40 <= ak ? 0.9 : 0; });
		this.wormPath.forEach((d, i) => { d.material.opacity = racing && i / 14 <= wk ? 0.95 : 0; });
		this.AG.rotation.y = Math.sin(t * 0.25) * 0.12;

		// paper: fold the sheet (CPU, about 3,000 points), place the two points and the long way
		const f = v.fold;
		if (f !== this.lastFold) {
			this.lastFold = f;
			const P = this.sheetGeo.attributes.position, H = this.sheetHome;
			for (let i = 0; i < P.count; i++) { const q = this.fold(H[i * 3], ek(f)); P.setXYZ(i, q.x, q.y, H[i * 3 + 2]); }
			P.needsUpdate = true; this.sheetGeo.computeVertexNormals();
		}
		const qa = this.fold(-PD, ek(f)), qb = this.fold(PD, ek(f));
		this.pA.position.set(qa.x + qa.nx * 1.1, qa.y + qa.ny * 1.1, 0);
		this.pB.position.set(qb.x + qb.nx * 1.0, qb.y + qb.ny * 1.0, 0);
		const pathOn = v.path * (1 - v.pierce * 0.8);
		this.sheetDots.forEach((d, i) => { const q = this.fold(-PD + i / 44 * 2 * PD, ek(f)); d.position.set(q.x + q.nx * 0.35, q.y + q.ny * 0.35, 0); d.material.opacity = 0.9 * pathOn * (0.6 + 0.4 * Math.sin(t * 3 - i * 0.4)); });
		const tu = this.tube.material.uniforms;
		tu.grow.value = v.pierce * 1.02; tu.amp.value = Math.min(1, v.pierce * 1.6) * ek(f); tu.t.value = t;
		this.tube.position.set(-PD, 0, 0);
		this.tubeGlow.position.set(-PD, this.gap / 2, 0); this.tubeGlow.material.opacity = 0.5 * v.pierce * ek(f);
		this.shipT += dt;
		{ const k = clamp(this.shipT / 2.4); this.shipP.visible = this.shipT < 2.6 && f > 0.9; this.shipP.position.set(-PD, 0.8 + ek(k) * (this.gap - 1.6), 0); this.shipP.rotation.set(-Math.PI / 2, 0, 0); }

		// the gravity well
		this.wellU.mass.value = v.mass;
		const depth = (r) => -v.mass * 15 / (1 + r * r / 26);
		this.wStar.position.y = depth(0) + 3 * v.mass + (1 - v.mass) * 3; this.wStar.scale.setScalar(0.35 + 0.65 * v.mass);
		this.orbA += dt * 0.7 * (0.3 + v.orbit);
		this.planet.visible = v.orbit > 0.02;
		this.planet.position.set(Math.cos(this.orbA) * 12, depth(12) + 1.1, Math.sin(this.orbA) * 12); this.planet.rotation.y += dt;
		this.orbitDots.forEach((d, i) => { const a = this.orbA - i * 0.09; d.position.set(Math.cos(a) * 12, depth(12) + 1.1, Math.sin(a) * 12); d.material.opacity = v.orbit * 0.7 * (1 - i / 60); });

		// the bridge: the grid shows, light flows through the throat; the throat pinches shut
		for (const u of this.bridgeU) { u.amp.value = 0.25 + 0.75 * v.bridge; u.t.value = t; u.collapse.value = ek(v.collapse); }
		this.neck.material.opacity = (0.15 + 0.6 * v.bridge) * (1 - v.collapse) * (0.85 + 0.15 * Math.sin(t * 4));
		{ const P = this.flow.geometry.attributes.position, RS = this.RS, RR = this.RR, col = ek(v.collapse);
			this.flow.material.opacity = 0.95 * v.bridge;
			this.flowP.forEach((q, i) => {
				q.p -= dt * q.s * (1 - col * 0.9);
				if (q.p < -1) q.p = 1;
				if (col > 0.3 && q.p < 0.12 && q.p > -0.12) q.p = 0.95; // the throat is shut: nothing gets through
				q.a += dt * 0.35;
				const r = RS + (RR - RS) * q.p * q.p * 0.8, y = Math.sign(q.p) * 2 * Math.sqrt(RS * Math.max(0, r - RS)) + Math.sign(q.p) * col * 8;
				P.setXYZ(i, Math.cos(q.a) * r, y, Math.sin(q.a) * r);
			});
			P.needsUpdate = true; }

		// the mouth: its other universe turns slowly; a ship flies in on its counter
		this.mouthU.t.value = t;
		if (this.camPos) this.mouthRing.lookAt(this.camPos);
		this.enterT += dt;
		{ const k = clamp(this.enterT / 3.2); this.shipM.visible = this.enterT < 3.1; const p0 = at(MP, -16, -3, 26), p1 = MP.clone(); this.shipM.position.lerpVectors(p0, p1, ek(k)); this.shipM.lookAt(MP); this.shipM.rotateY(Math.PI); this.shipM.scale.setScalar(1.6 * (1 - 0.6 * ek(k))); }

		// the tunnel: the streaks rush past faster with warp
		this.tunU.t.value = t; this.tunU.sp.value = v.warp;
		{ const P = this.streakLines.geometry.attributes.position, sp = 20 + 260 * v.warp, len = 1 + 14 * v.warp;
			this.streaks.forEach((q, i) => { q.z += dt * sp; if (q.z > 6) q.z = rnd(-420, -200); P.setXYZ(i * 2, q.x, q.y, q.z); P.setXYZ(i * 2 + 1, q.x, q.y, q.z - len); });
			P.needsUpdate = true; this.streakLines.material.opacity = 0.25 + 0.65 * v.warp; }

		// the black hole: the disc turns; the bent image of its far side always faces the camera
		this.discU.t.value = t; this.haloU.t.value = t;
		if (this.camPos) { this.halo.lookAt(this.camPos); this.photon.lookAt(this.camPos); }
		{ const P = this.infall.geometry.attributes.position;
			for (let i = 0; i < P.count; i++) { let x = P.getX(i), z = P.getZ(i); let r = Math.hypot(x, z), a = Math.atan2(z, x); a += dt * (9 / Math.max(6.5, r)); r -= dt * (0.5 + 5 / r); if (r < 6.6) r = rnd(24, 30); P.setXYZ(i, Math.cos(a) * r, P.getY(i), Math.sin(a) * r); }
			P.needsUpdate = true; }

		// the class star
		const bs = this.ballSize * (0.4 + 0.6 * v.ball);
		this.cStar.scale.setScalar(bs * 0.55); this.cGlow.scale.setScalar(bs * 3.2 * (1 + 0.05 * Math.sin(t * 3))); this.cFlare.scale.setScalar(bs * 4.2);
		this.cRing.scale.setScalar(bs * 0.9); this.cRing.rotation.y += dt * 0.4;
	}
}
