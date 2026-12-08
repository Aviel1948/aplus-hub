// The hangar: a night lab with graffiti, the A⁺ neon, and a house-sized parallel-plate capacitor.
// Everything is built in code (no downloads). The capacitor is drawn from its physical state:
// the charges, the field lines and the meters all come from q, V, C computed here.
import * as THREE from 'three';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js?v=0812-1713';
import {RoomEnvironment} from './vendor/RoomEnvironment.js?v=0812-1713';
import {makePerson} from './actors.js?v=0812-1713';
import {WireWorld} from './wire.js?v=0812-1713';

export const E0 = 8.85e-12;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---- Physics of the state (the single source for visuals and meters) -------------------------
// er is the dielectric; glass (0..1) is how far the slab is in, so the effective εr ramps.
export const erEff = (s) => 1 + (s.er - 1) * clamp(s.glass ?? 0);
export const capOf = (s) => E0 * erEff(s) * s.A / s.d;
// The charge rule: explicit q wins; "disconnected with V" means charged to V, then cut off;
// otherwise connected → q = C·V and disconnected → q stays.
export function nextState(prev, set = {}) {
	const s = {...prev, ...set};
	if ('q' in set) s.q = set.q;
	else if (s.connected) s.q = capOf(s) * s.V;
	else if ('V' in set && !set.keepQ) s.q = capOf(s) * s.V;
	else s.q = prev.q;
	return s;
}
// Between two states (k = 0..1) the geometry eases; the charge follows the rule at every moment.
export function blendState(a, b, k) {
	const s = {...b};
	for (const key of ['d', 'A', 'glass', 'city', 'twin']) s[key] = lerp(+(a[key] ?? 0), +(b[key] ?? 0), k);
	s.er = b.er;
	s.Vbat = lerp(a.V, b.V, clamp(k * 3));
	s.C = capOf(s);
	// connected: the battery sets the charge at every moment; disconnected: the charge is fixed
	// (just connected: it charges up over the transition)
	s.q = b.connected ? (a.connected ? s.C * s.Vbat : lerp(a.q, s.C * s.Vbat, k)) : lerp(a.q, b.q, k);
	s.Vcap = s.C ? s.q / s.C : 0;
	s.E = s.Vcap / s.d;
	return s;
}

// ---- Textures drawn on canvases ----------------------------------------------------------------
function canvasTex(w, h, draw, {repeat = null, srgb = true} = {}) {
	const c = document.createElement('canvas'); c.width = w; c.height = h;
	const g = c.getContext('2d'); draw(g, w, h);
	const t = new THREE.CanvasTexture(c);
	if (srgb) t.colorSpace = THREE.SRGBColorSpace;
	if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
	t.anisotropy = 4;
	t.userData.canvas = c;
	return t;
}
function speckle(g, w, h, n, a, seed = 1) {
	let s = seed;
	const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
	for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${a * r()})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
}
const concrete = () => canvasTex(1024, 1024, (g, w, h) => {
	g.fillStyle = '#5b5f66'; g.fillRect(0, 0, w, h);
	speckle(g, w, h, 60000, 0.16, 7);
	g.strokeStyle = 'rgba(20,22,26,.55)'; g.lineWidth = 3;
	for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); }
	for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(30,32,36,${0.08 + Math.random() * 0.1})`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 40 + Math.random() * 120, 20 + Math.random() * 60, Math.random() * 3, 0, 7); g.fill(); }
}, {repeat: [10, 8]});
const corrugated = () => canvasTex(512, 512, (g, w, h) => {
	for (let x = 0; x < w; x++) { const v = 0.5 + 0.5 * Math.sin(x / w * Math.PI * 16); g.fillStyle = `rgb(${46 + v * 30},${52 + v * 32},${62 + v * 34})`; g.fillRect(x, 0, 1, h); }
	speckle(g, w, h, 9000, 0.12, 3);
	g.fillStyle = 'rgba(120,70,40,.18)'; for (let i = 0; i < 30; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 20 + Math.random() * 80);
}, {repeat: [6, 1]});

// Spray-paint text: thick outline, gradient fill, highlights and drips.
function spray(g, text, x, y, size, c1, c2, {rot = 0, font = '900', outline = '#0b0f1a', dir = 'ltr'} = {}) {
	g.save(); g.translate(x, y); g.rotate(rot); g.direction = dir;
	g.font = `${font} ${size}px Heebo, Arial Black, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
	g.lineJoin = 'round'; g.shadowColor = c1; g.shadowBlur = size * 0.35;
	g.lineWidth = size * 0.16; g.strokeStyle = outline; g.strokeText(text, 0, 0);
	g.shadowBlur = 0;
	const gr = g.createLinearGradient(0, -size / 2, 0, size / 2); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
	g.fillStyle = gr; g.fillText(text, 0, 0);
	g.lineWidth = size * 0.03; g.strokeStyle = 'rgba(255,255,255,.55)'; g.strokeText(text, -size * 0.02, -size * 0.02);
	const wdt = g.measureText(text).width;
	g.fillStyle = c2;
	for (let i = 0; i < Math.max(3, text.length / 2); i++) { const dx = (Math.random() - 0.5) * wdt * 0.9, len = size * (0.2 + Math.random() * 0.7); g.fillRect(dx, size * 0.32, size * 0.035, len); g.beginPath(); g.arc(dx + size * 0.017, size * 0.32 + len, size * 0.03, 0, 7); g.fill(); }
	g.restore();
}
function sprayCloud(g, x, y, r, color) {
	const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
	g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
}
const loadImg = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

// ---- The capacitor ----------------------------------------------------------------------------
const H = 4, BASE = 0.25; // plate height (m) and the height of its lower edge
function glowSprite(draw, size = 64) {
	return canvasTex(size, size, (g, w) => draw(g, w), {srgb: true});
}
const plusTex = glowSprite((g, w) => { sprayCloud(g, w / 2, w / 2, w / 2, 'rgba(255,120,70,.9)'); g.fillStyle = '#fff'; g.fillRect(w * .28, w * .45, w * .44, w * .1); g.fillRect(w * .45, w * .28, w * .1, w * .44); });
const minusTex = glowSprite((g, w) => { sprayCloud(g, w / 2, w / 2, w / 2, 'rgba(70,160,255,.9)'); g.fillStyle = '#fff'; g.fillRect(w * .28, w * .45, w * .44, w * .1); });
const dotTex = glowSprite((g, w) => { sprayCloud(g, w / 2, w / 2, w / 2, 'rgba(255,255,255,1)'); });

class Capacitor {
	constructor(scene, x = 0) {
		this.group = new THREE.Group(); this.group.position.x = x; scene.add(this.group);
		const metal = new THREE.MeshStandardMaterial({color: 0xc9d2dc, metalness: 0.92, roughness: 0.28});
		const edge = new THREE.MeshStandardMaterial({color: 0xffc23d, emissive: 0xffa000, emissiveIntensity: 0.6, metalness: 0.4, roughness: 0.4});
		this.plates = [-1, 1].map((sgn) => {
			const g = new THREE.Group();
			const p = new THREE.Mesh(new RoundedBoxGeometry(0.14, H, 5, 3, 0.04), metal);
			p.castShadow = p.receiveShadow = true;
			const trim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 5.02), edge);
			trim.position.y = H / 2 + 0.03;
			g.add(p, trim); g.position.y = BASE + H / 2;
			// feet: two steel stands
			for (const z of [-2.1, 2.1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.5, BASE + 0.02, 0.24), new THREE.MeshStandardMaterial({color: 0x30343c, metalness: 0.6, roughness: 0.5})); f.position.set(0, -H / 2 - BASE / 2, z); g.add(f); }
			this.group.add(g);
			return g;
		});
		// Charges: glowing + on the right plate, − on the left, on the inner faces.
		const mk = (tex) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(80 * 3), 3)); const pts = new THREE.Points(geo, new THREE.PointsMaterial({map: tex, size: 0.42, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false})); pts.frustumCulled = false; this.group.add(pts); return pts; };
		this.plus = mk(plusTex); this.minus = mk(minusTex);
		this.slots = []; // a stable shuffled grid of positions (y, z in 0..1)
		for (let i = 0; i < 80; i++) this.slots.push([(i * 0.618 + 0.07) % 1, ((i * 7) % 80) / 80 + 0.006]);
		// Field lines: straight across the gap, drawn as moving glowing dashes (+ → −).
		this.fieldN = 36;
		const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(this.fieldN * 6 * 3), 3));
		this.fieldPts = new THREE.Points(fg, new THREE.PointsMaterial({map: dotTex, size: 0.16, color: 0xffe28a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false}));
		this.fieldPts.frustumCulled = false; this.group.add(this.fieldPts);
		const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(this.fieldN * 2 * 3), 3));
		this.fieldLines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({color: 0xffd36a, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false}));
		this.fieldLines.frustumCulled = false; this.group.add(this.fieldLines);
		// Battery tower at the end of the corridor, and the cables.
		this.battery = new THREE.Group(); this.battery.position.set(0, 0, -6.2); this.group.add(this.battery);
		const body = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.1, 4.6, 40), new THREE.MeshStandardMaterial({color: 0x1d2333, metalness: 0.5, roughness: 0.35}));
		body.position.y = 2.3; body.castShadow = true; this.battery.add(body);
		this.batRings = [];
		for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.035, 8, 48), new THREE.MeshBasicMaterial({color: 0x39d0ff, toneMapped: false})); r.rotation.x = Math.PI / 2; r.position.y = 0.7 + i * 0.8; this.battery.add(r); this.batRings.push(r); }
		const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 24), new THREE.MeshStandardMaterial({color: 0xd64545, metalness: 0.6, roughness: 0.3}));
		capTop.position.y = 4.75; this.battery.add(capTop);
		const cableMat = new THREE.MeshStandardMaterial({color: 0x15181f, roughness: 0.6});
		this.cableMat = cableMat;
		this.cables = [null, null];
		this.cableCurves = [null, null];
		this.flowN = 70;
		const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(this.flowN * 3), 3));
		this.electrons = new THREE.Points(eg, new THREE.PointsMaterial({map: dotTex, size: 0.22, color: 0x6fd3ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false}));
		this.electrons.frustumCulled = false; this.group.add(this.electrons);
		this.flowPhase = 0;
		// Glass slab with molecules (dipoles) that turn with the field.
		this.glass = new THREE.Mesh(new RoundedBoxGeometry(1, H * 0.94, 5, 2, 0.05), new THREE.MeshPhysicalMaterial({color: 0x9fe6ff, metalness: 0, roughness: 0.08, transparent: true, opacity: 0.28, clearcoat: 1, depthWrite: false}));
		this.group.add(this.glass);
		const mol = new THREE.CapsuleGeometry(0.06, 0.22, 4, 8);
		const cols = []; const pos = mol.attributes.position;
		for (let i = 0; i < pos.count; i++) { const c = pos.getY(i) > 0 ? [1, 0.45, 0.3] : [0.3, 0.6, 1]; cols.push(...c); }
		mol.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
		this.molN = 96;
		this.mols = new THREE.InstancedMesh(mol, new THREE.MeshBasicMaterial({vertexColors: true, toneMapped: false}), this.molN);
		this.mols.frustumCulled = false; this.group.add(this.mols);
		this.molRand = Array.from({length: this.molN}, (_, i) => [Math.sin(i * 12.9898) * 43758.5453 % 1, Math.sin(i * 78.233) * 12543.21 % 1, Math.sin(i * 3.1) * 9821.3 % 1]);
		this.dummy = new THREE.Object3D();
		this.align = 0;
		this.s = null;
	}
	cablePath(side, d, connected) {
		const x = side * (d / 2 + 0.08), bx = side * 0.75;
		const end = connected ? V3(x, BASE + 1.2, -2.5) : V3(x * 0.82, BASE + 2.6, -3.6);
		return new THREE.CatmullRomCurve3([V3(bx, side < 0 ? 3.6 : 4.6, -6.2 + 0.85), V3(bx * 1.6, 1.2, -5.0), V3(x, 0.55, -3.6), end]);
	}
	update(s, t, dt, glasses) {
		this.s = s;
		const d = s.d, depth = 5 * s.A / 20;
		this.plates[0].position.x = -d / 2; this.plates[1].position.x = d / 2;
		for (const p of this.plates) p.scale.z = depth / 5;
		// cables: rebuilt only when their shape changes
		const key = `${d.toFixed(3)}|${s.connected}|${depth.toFixed(2)}`;
		if (key !== this.cableKey) {
			this.cableKey = key;
			for (const side of [0, 1]) {
				const sg = side ? 1 : -1;
				const c = this.cablePath(sg, d, side === 0 ? true : s.connected);
				this.cableCurves[side] = c;
				if (this.cables[side]) { this.group.remove(this.cables[side]); this.cables[side].geometry.dispose(); }
				this.cables[side] = new THREE.Mesh(new THREE.TubeGeometry(c, 40, 0.07, 8), this.cableMat);
				this.cables[side].castShadow = true; this.group.add(this.cables[side]);
			}
		}
		// charges: one glowing sign per 0.03 μC (the hangar scale), on the inner faces
		const n = Math.min(80, Math.round(Math.abs(s.q) / 0.03e-6));
		for (const [pts, sgn] of [[this.plus, 1], [this.minus, -1]]) {
			const a = pts.geometry.attributes.position;
			for (let i = 0; i < n; i++) { const [u, v] = this.slots[i]; a.setXYZ(i, sgn * (d / 2 - 0.14), BASE + 0.3 + u * (H - 0.6), (v - 0.5) * (depth - 0.6)); }
			a.needsUpdate = true; pts.geometry.setDrawRange(0, n);
			pts.material.opacity = glasses ? 1 : 0;
		}
		// field: dashes move from + (right) to − (left); the number of lines follows E
		const Eref = 3000 / 1.77;
		const lines = glasses && s.showField !== false ? Math.min(this.fieldN, Math.round(10 * s.E / Eref)) : 0;
		const fa = this.fieldPts.geometry.attributes.position, la = this.fieldLines.geometry.attributes.position;
		for (let i = 0; i < lines; i++) {
			const [u, v] = this.slots[(i * 3) % 80];
			const y = BASE + 0.4 + u * (H - 0.8), z = (v - 0.5) * (depth - 0.8);
			la.setXYZ(i * 2, d / 2 - 0.1, y, z); la.setXYZ(i * 2 + 1, -d / 2 + 0.1, y, z);
			for (let k = 0; k < 6; k++) { const ph = ((t * 0.35 + k / 6 + u * 0.3) % 1); fa.setXYZ(i * 6 + k, lerp(d / 2 - 0.1, -d / 2 + 0.1, ph), y, z); }
		}
		fa.needsUpdate = la.needsUpdate = true;
		this.fieldPts.geometry.setDrawRange(0, lines * 6); this.fieldLines.geometry.setDrawRange(0, lines * 2);
		// electrons along the cables while charge moves (flow), or when asked to show it
		const flowing = s.flow || Math.abs(s.dq ?? 0) > 1e-12;
		this.flowPhase += dt * (flowing ? 0.5 : 0);
		const ea = this.electrons.geometry.attributes.position;
		const half = this.flowN / 2;
		for (let i = 0; i < this.flowN; i++) {
			const side = i < half ? 1 : 0, j = i % half;
			const dir = (s.dq ?? 1) >= 0 ? 1 : -1;
			// electrons leave the + plate (right) toward the battery, and come out to the − plate (left)
			let u = (j / half + this.flowPhase) % 1;
			if (side === 1) u = dir > 0 ? 1 - u : u; else u = dir > 0 ? u : 1 - u;
			const p = this.cableCurves[side].getPointAt(clamp(u, 0, 1));
			ea.setXYZ(i, p.x, p.y + 0.1, p.z);
		}
		ea.needsUpdate = true;
		this.electrons.material.opacity = flowing && glasses ? 1 : 0;
		// battery rings glow with its voltage
		for (const [i, r] of this.batRings.entries()) r.material.color.setHSL(0.55, 1, clamp(0.25 + 0.55 * (s.Vbat / 9000) * (0.6 + 0.4 * Math.sin(t * 3 + i))));
		// glass and molecules
		const g = clamp(s.glass ?? 0);
		this.glass.visible = g > 0.001;
		this.glass.scale.set(d * 0.86, 1, (depth / 5) * 0.96);
		this.glass.position.set(0, BASE + H / 2, (1 - g) * 7);
		this.align = lerp(this.align, g > 0.95 && s.E > 0 ? 1 : 0, clamp(dt * 1.2));
		this.mols.visible = this.glass.visible && glasses;
		if (this.mols.visible) {
			for (let i = 0; i < this.molN; i++) {
				const [a, b, c] = this.molRand[i].map((x) => Math.abs(x));
				this.dummy.position.set((a - 0.5) * d * 0.7, BASE + 0.3 + b * (H - 0.6), (1 - g) * 7 + (c - 0.5) * (depth - 0.6));
				// random tumble → aligned: the + end (red, +y of the capsule) points to the − plate (−x)
				const wob = Math.sin(t * 2 + i) * 0.3 * (1 - this.align);
				this.dummy.rotation.set(lerp(a * 6, 0, this.align) + wob, lerp(b * 6, 0, this.align), lerp(c * 6, Math.PI / 2, this.align));
				this.dummy.updateMatrix(); this.mols.setMatrixAt(i, this.dummy.matrix);
			}
			this.mols.instanceMatrix.needsUpdate = true;
		}
	}
	world(x, y, z) { return V3(x, y, z).add(this.group.position); }
}

// ---- The city: what a 1 F capacitor with a 1 mm gap would cover -------------------------------
function buildCity(scene) {
	const group = new THREE.Group(); group.visible = false; scene.add(group);
	const ground = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000), new THREE.MeshBasicMaterial({color: 0x05070d}));
	ground.rotation.x = -Math.PI / 2; ground.position.y = -0.5; group.add(ground);
	const win = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#0a0d16'; g.fillRect(0, 0, w, h); for (let y = 4; y < h; y += 10) for (let x = 4; x < w; x += 10) { if (Math.random() < 0.45) { g.fillStyle = `hsl(${35 + Math.random() * 20} 90% ${55 + Math.random() * 25}%)`; g.fillRect(x, y, 5, 6); } } });
	const N = 2600, box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
	const city = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({map: win, color: 0xffffff}), N);
	const m = new THREE.Object3D();
	for (let i = 0; i < N; i++) {
		const r = Math.sqrt(Math.random()) * 9000, a = Math.random() * Math.PI * 2;
		const near = Math.max(0.15, 1 - r / 9000);
		m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
		const w = 60 + Math.random() * 140;
		m.scale.set(w, 30 + Math.random() * 260 * near * near + 20, w * (0.6 + Math.random() * 0.8));
		m.updateMatrix(); city.setMatrixAt(i, m.matrix);
	}
	group.add(city);
	// The plate: 113 km² = a square of 10.6 km on a side, floating above the city.
	const side = Math.sqrt(113e6);
	const plate = new THREE.Mesh(new THREE.PlaneGeometry(side, side), new THREE.MeshBasicMaterial({color: 0xffc23d, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false, toneMapped: false}));
	plate.rotation.x = -Math.PI / 2; plate.position.y = 420; group.add(plate);
	const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(side, side)), new THREE.LineBasicMaterial({color: 0xffe08a, toneMapped: false}));
	frame.rotation.x = -Math.PI / 2; frame.position.y = 421; group.add(frame);
	return {group, plate, side};
}

// ---- The keyboard key (the mission) -----------------------------------------------------------
function buildKey(scene, logoImg) {
	const g = new THREE.Group(); g.position.set(15, 0, 3); g.rotation.y = -0.5; scene.add(g);
	const ped = new THREE.Mesh(new RoundedBoxGeometry(3.2, 1.0, 3.2, 3, 0.12), new THREE.MeshStandardMaterial({color: 0x232838, metalness: 0.4, roughness: 0.4}));
	ped.position.y = 0.5; g.add(ped);
	const capTex = canvasTex(512, 512, (c, w) => { c.fillStyle = '#f4f6fb'; c.fillRect(0, 0, w, w); c.font = '900 260px Heebo, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1b2a57'; c.fillText('A', w / 2, w / 2 + 10); c.fillStyle = '#ffb020'; c.font = '900 150px Heebo'; c.fillText('+', w * 0.78, w * 0.3); });
	const cap = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.9, 2.4, 4, 0.22), [0, 0, 1, 0, 0, 0].map((k) => k ? new THREE.MeshStandardMaterial({map: capTex, roughness: 0.35}) : new THREE.MeshStandardMaterial({color: 0xe8ebf2, roughness: 0.35})));
	cap.castShadow = true; g.add(cap);
	const plateMat = new THREE.MeshStandardMaterial({color: 0xffc23d, metalness: 0.9, roughness: 0.25, emissive: 0x332200});
	const top = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.04, 1.8), plateMat), bot = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.04, 1.8), plateMat);
	bot.position.y = 1.05; g.add(top, bot);
	const spring = new THREE.Mesh(new THREE.TorusKnotGeometry(0.18, 0.03, 80, 6, 2, 9), new THREE.MeshStandardMaterial({color: 0x9aa4b4, metalness: 0.8, roughness: 0.3}));
	g.add(spring);
	const press = (k) => {
		const gap = lerp(0.9, 0.3, clamp(k)); // 0.6 mm → 0.2 mm, at 1.5 m per mm
		top.position.y = 1.05 + gap; cap.position.y = top.position.y + 0.5; spring.position.y = 1.05 + gap / 2; spring.scale.y = gap / 0.9;
	};
	press(0);
	return {group: g, press, top, bot};
}

// ---- The stage ----------------------------------------------------------------------------------
export function createStage(canvas, Q) {
	const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
	renderer.setPixelRatio(Q.dpr);
	renderer.toneMapping = THREE.ACESFilmicToneMapping;
	renderer.toneMappingExposure = 1.0;
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = THREE.PCFSoftShadowMap;
	const scene = new THREE.Scene();
	scene.background = new THREE.Color(0x07090f);
	scene.fog = new THREE.FogExp2(0x0a0d16, 0.012);
	const pmrem = new THREE.PMREMGenerator(renderer);
	scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
	scene.environmentIntensity = 0.35;
	const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.05, 30000);

	// Light: cold moonlight from the gate, warm work lamps, the neon's glow.
	scene.add(new THREE.HemisphereLight(0x5a6fa8, 0x1a1410, 0.55));
	const key = new THREE.SpotLight(0xfff1d8, 380, 60, 0.62, 0.55, 1.6);
	key.position.set(4, 13, 8); key.target.position.set(0, 1, -1);
	key.castShadow = true; key.shadow.mapSize.set(Q.shadowSize, Q.shadowSize); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
	scene.add(key, key.target);
	for (const [x, z, c] of [[-14, 2, 0xff7ad1], [14, 2, 0x5ad1ff], [0, -12, 0xffc23d]]) { const p = new THREE.PointLight(c, 60, 26, 1.8); p.position.set(x, 6, z); scene.add(p); }
	const moon = new THREE.DirectionalLight(0x8fa8ff, 0.6); moon.position.set(-10, 20, 40); scene.add(moon);

	// Hangar shell.
	const floorMat = new THREE.MeshStandardMaterial({map: concrete(), roughness: 0.42, metalness: 0.05, envMapIntensity: 0.7});
	const floor = new THREE.Mesh(new THREE.PlaneGeometry(56, 40), floorMat);
	floor.rotation.x = -Math.PI / 2; floor.position.z = 2; floor.receiveShadow = true; scene.add(floor);
	// floor markings: a hazard stripe around the capacitor zone
	const stripe = canvasTex(512, 64, (g, w, h) => { for (let i = -2; i < 20; i++) { g.fillStyle = i % 2 ? '#111' : '#ffc23d'; g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 32, 0); g.lineTo(i * 32, h); g.lineTo(i * 32 - 32, h); g.fill(); } }, {repeat: [6, 1]});
	for (const [x, z, w, r] of [[0, 3.6, 9, 0], [0, -3.6, 9, 0], [-4.5, 0, 7.2, Math.PI / 2], [4.5, 0, 7.2, Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.3), new THREE.MeshStandardMaterial({map: stripe, roughness: 0.6})); m.rotation.set(-Math.PI / 2, 0, r); m.position.set(x, 0.01, z); scene.add(m); }
	const wallMat = new THREE.MeshStandardMaterial({map: corrugated(), roughness: 0.55, metalness: 0.5});
	const walls = new THREE.Group(); scene.add(walls);
	const wall = (w, h, x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat); m.position.set(x, h / 2, z); m.rotation.y = ry; m.receiveShadow = true; walls.add(m); return m; };
	wall(56, 15, 0, -18, 0); wall(40, 15, -28, 2, Math.PI / 2); wall(40, 15, 28, 2, -Math.PI / 2);
	// front wall with the big open gate (14 m wide, 10 m high)
	wall(21, 15, -17.5, 22, Math.PI); wall(21, 15, 17.5, 22, Math.PI); const lintel = wall(14, 5, 0, 22, Math.PI); lintel.position.y = 12.5;
	// roof trusses
	const steel = new THREE.MeshStandardMaterial({color: 0x2c313c, metalness: 0.7, roughness: 0.45});
	for (let z = -16; z <= 20; z += 6) {
		const beam = new THREE.Mesh(new THREE.BoxGeometry(56, 0.4, 0.3), steel); beam.position.set(0, 14.6, z); scene.add(beam);
		for (let x = -26; x <= 26; x += 4) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 0.12), steel); s.position.set(x, 13.4, z); s.rotation.z = (x / 4) % 2 ? 0.6 : -0.6; scene.add(s); }
		const low = new THREE.Mesh(new THREE.BoxGeometry(56, 0.2, 0.2), steel); low.position.set(0, 12.3, z); scene.add(low);
	}
	const roof = new THREE.Mesh(new THREE.PlaneGeometry(56, 40), new THREE.MeshStandardMaterial({color: 0x161a22, roughness: 0.9})); roof.rotation.x = Math.PI / 2; roof.position.set(0, 15, 2); scene.add(roof);
	// hanging lamps with soft light cones
	const coneTex = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,236,200,.55)'); gr.addColorStop(1, 'rgba(255,236,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
	for (const [x, z] of [[-10, -6], [10, -6], [-10, 8], [10, 8], [0, 13]]) {
		const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.7, 0.5, 20, 1, true), new THREE.MeshStandardMaterial({color: 0x222630, metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide}));
		lamp.position.set(x, 11.6, z); scene.add(lamp);
		const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshBasicMaterial({color: 0xfff0d0, toneMapped: false})); bulb.position.set(x, 11.35, z); scene.add(bulb);
		const cone = new THREE.Mesh(new THREE.ConeGeometry(3.2, 11, 24, 1, true), new THREE.MeshBasicMaterial({map: coneTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0.22}));
		cone.position.set(x, 5.85, z); scene.add(cone);
		const pl = new THREE.PointLight(0xffe2b8, 26, 16, 1.6); pl.position.set(x, 10.8, z); scene.add(pl);
	}
	// night outside the gate: stars and a far skyline
	const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.MeshBasicMaterial({side: THREE.BackSide, map: canvasTex(1024, 512, (g, w, h) => {
		const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#02030a'); gr.addColorStop(0.48, '#0b1430'); gr.addColorStop(0.52, '#1a1f3a'); gr.addColorStop(1, '#05060b'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
		for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.8})`; g.fillRect(Math.random() * w, Math.random() * h * 0.46, 1.2, 1.2); }
		for (let x = 0; x < w; x += 6) { const bh = 6 + Math.random() * 22; g.fillStyle = '#070912'; g.fillRect(x, h * 0.5 - bh, 6, bh + 2); if (Math.random() < 0.5) { g.fillStyle = 'rgba(255,200,120,.8)'; g.fillRect(x + 2, h * 0.5 - bh + 3, 1, 1); } }
	})}));
	scene.add(sky);

	// Graffiti: math and physics, and the A⁺ logo sprayed big, on the side walls.
	const graffiti = canvasTex(2048, 1024, () => {}, {});
	const gMesh = new THREE.Mesh(new THREE.PlaneGeometry(32, 16), new THREE.MeshStandardMaterial({map: graffiti, transparent: true, roughness: 0.7, metalness: 0.1, emissive: 0xffffff, emissiveMap: graffiti, emissiveIntensity: 0.25}));
	gMesh.position.set(27.9, 7, 2); gMesh.rotation.y = -Math.PI / 2; scene.add(gMesh);
	const back = canvasTex(2048, 1024, () => {});
	const bMesh = new THREE.Mesh(new THREE.PlaneGeometry(36, 18), new THREE.MeshStandardMaterial({map: back, transparent: true, roughness: 0.7, emissive: 0xffffff, emissiveMap: back, emissiveIntensity: 0.22}));
	bMesh.position.set(0, 7.5, -17.9); scene.add(bMesh);
	// the wire hangs in front of this wall: keep its graffiti faint so the wire reads clearly
	bMesh.material.opacity = 0.22; bMesh.material.emissiveIntensity = 0.08;
	// The rules wall (dictation) on the left: lines get sprayed here one by one.
	const rules = canvasTex(2048, 1280, () => {});
	const rMesh = new THREE.Mesh(new THREE.PlaneGeometry(30, 18.75), new THREE.MeshStandardMaterial({map: rules, transparent: true, roughness: 0.7, emissive: 0xffffff, emissiveMap: rules, emissiveIntensity: 0.35}));
	rMesh.position.set(-27.9, 7.6, 2); rMesh.rotation.y = Math.PI / 2; scene.add(rMesh);
	// Neon sign above the gate, inside.
	const neonTex = canvasTex(1024, 512, () => {});
	const neon = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), new THREE.MeshBasicMaterial({map: neonTex, transparent: true, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending}));
	neon.position.set(0, 12.2, 21.8); neon.rotation.y = Math.PI; scene.add(neon);
	const neonLight = new THREE.PointLight(0x3aa8ff, 40, 20, 1.6); neonLight.position.set(0, 11, 19); scene.add(neonLight);
	// Logo decals on the floor near the capacitor and on the battery.
	const decal = canvasTex(512, 256, () => {});
	const floorLogo = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({map: decal, transparent: true, opacity: 0.55, depthWrite: false}));
	floorLogo.rotation.x = -Math.PI / 2; floorLogo.position.set(0, 0.02, 7.2); scene.add(floorLogo);

	let logo = null;
	const fills = {
		async init() {
			logo = await loadImg('brand/logo-white.svg');
			await document.fonts?.ready;
			const g = graffiti.userData.canvas.getContext('2d'), w = 2048, h = 1024;
			sprayCloud(g, 560, 470, 520, 'rgba(255,60,170,.35)'); sprayCloud(g, 1500, 520, 480, 'rgba(40,200,255,.33)');
			if (logo) { g.save(); g.shadowColor = '#ff4fb7'; g.shadowBlur = 60; g.drawImage(logo, 160, 170, 820, 390); g.restore(); }
			spray(g, 'F = ma', 1470, 250, 190, '#ffe14d', '#ff7b1c', {rot: -0.08});
			spray(g, 'I = Δq/Δt', 1520, 560, 150, '#7dfcff', '#2b8cff', {rot: 0.05});
			spray(g, 'E = mc²', 560, 760, 150, '#b7ff6a', '#1fbf6a', {rot: 0.06});
			spray(g, 'a²+b²=c²', 1480, 860, 120, '#ff9ad5', '#d0338c', {rot: -0.05});
			spray(g, 'e^{iπ}+1=0', 1040, 950, 70, '#fff', '#9aa4ff', {rot: 0.02});
			for (let i = 0; i < 30; i++) { g.fillStyle = `hsla(${Math.random() * 360},90%,65%,.9)`; g.font = `900 ${30 + Math.random() * 30}px Heebo`; g.fillText(['★', '+', '∑', 'π', '∞', '√', 'Δ'][i % 7], Math.random() * w, Math.random() * h); }
			graffiti.needsUpdate = true;
			const b = back.userData.canvas.getContext('2d');
			sprayCloud(b, 1024, 520, 700, 'rgba(120,80,255,.28)');
			spray(b, '∇·E = ρ/ε₀', 640, 300, 150, '#ffd36a', '#ff8a1c', {rot: -0.04});
			spray(b, 'E = V/d', 1450, 330, 150, '#7dfcff', '#21a3ff', {rot: 0.05});
			spray(b, 'I = neAv', 1040, 640, 200, '#ff8ad8', '#c42d8f', {rot: -0.03});
			if (logo) { b.save(); b.globalAlpha = 0.95; b.shadowColor = '#3ad1ff'; b.shadowBlur = 50; b.drawImage(logo, 1530, 690, 420, 200); b.restore(); }
			spray(b, 'A⁺ LAB', 380, 860, 120, '#fff', '#ffc23d', {rot: 0.04});
			back.needsUpdate = true;
			const n = neonTex.userData.canvas.getContext('2d');
			if (logo) { for (const [blur, a] of [[60, 0.9], [25, 1], [0, 1]]) { n.save(); n.globalAlpha = a; n.shadowColor = '#46b8ff'; n.shadowBlur = blur; n.drawImage(logo, 112, 40, 800, 380); n.restore(); } }
			neonTex.needsUpdate = true;
			const dg = decal.userData.canvas.getContext('2d');
			if (logo) dg.drawImage(logo, 30, 10, 452, 215);
			decal.needsUpdate = true;
			drawRules(0, 0);
		},
	};
	// The rules wall: title + lines; line i is revealed by a spray sweep (k = 0..1).
	let rulesTitle = '', rulesLines = [];
	function drawRules(upto, k) {
		const g = rules.userData.canvas.getContext('2d'), w = 2048, h = 1280;
		g.clearRect(0, 0, w, h);
		sprayCloud(g, w / 2, h / 2, 900, 'rgba(255,190,60,.12)');
		if (logo) { g.save(); g.globalAlpha = 0.9; g.shadowColor = '#ffc23d'; g.shadowBlur = 30; g.drawImage(logo, 40, 40, 300, 143); g.restore(); }
		if (rulesTitle) spray(g, rulesTitle, w / 2 + 120, 120, 110, '#ffe14d', '#ff9a1c', {dir: 'rtl'});
		g.direction = 'rtl'; g.textAlign = 'right'; g.textBaseline = 'middle';
		rulesLines.forEach((t, i) => {
			if (i > upto) return;
			const y = 290 + i * 160, part = i < upto ? 1 : k;
			if (part <= 0) return;
			g.save();
			g.beginPath(); g.rect(w - 80 - (w - 160) * part, y - 80, (w - 160) * part + 2, 160); g.clip();
			g.font = '800 64px Heebo'; g.lineWidth = 12; g.strokeStyle = '#0b0f1a'; g.lineJoin = 'round';
			g.strokeText(`${i + 1}. ${t}`, w - 80, y, w - 160);
			g.shadowColor = ['#7dfcff', '#ffe14d', '#ff8ad8', '#b7ff6a', '#ffb36a', '#9ab0ff'][i % 6]; g.shadowBlur = 24;
			g.fillStyle = '#fff'; g.fillText(`${i + 1}. ${t}`, w - 80, y, w - 160);
			g.restore();
		});
		rules.needsUpdate = true;
	}
	const rulesWall = {
		set(title, lines) { rulesTitle = title; rulesLines = lines; drawRules(-1, 0); },
		show(i, k) { drawRules(i, k); },
	};

	// The giant wire, the battery, the bulb, the tank and the compass.
	const wire = new WireWorld(scene);

	// Mia and the kids.
	const mia = makePerson({H: 1.66, shirt: 0x14b8a6, pants: 0x1f2937, hair: 0x3b2314, skin: 0xe8b48f, shirtLogo: 0xffc23d});
	const pony = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), new THREE.MeshStandardMaterial({color: 0x3b2314, roughness: 0.9}));
	pony.position.set(0, 1.58, -0.14); pony.scale.set(1, 1.6, 1); mia.root.add(pony);
	// Mia stands beside the classroom whiteboard (to its left), facing the students.
	mia.root.position.set(-12.4, 0, 6.5); mia.root.rotation.y = 0.9; scene.add(mia.root);
	const kidLooks = [{shirt: 0xff7a2e, hair: 0x6a3d1e, skin: 0xf0c09a}, {shirt: 0x7c3aed, hair: 0x111111, skin: 0xa8714f}, {shirt: 0xe11d48, hair: 0xc8a165, skin: 0xf3cfb0}];
	const kids = kidLooks.map((l, i) => { const p = makePerson({H: 1.55 + i * 0.05, pants: 0x274060, ...l}); scene.add(p.root); return p; });
	kids[0].root.position.set(5.5, 0, 9); kids[0].root.rotation.y = -2.4;
	kids[1].root.position.set(-6, 0, -9); kids[1].root.rotation.y = 0.6;
	kids[2].root.position.set(12.5, 0, 6.5); kids[2].root.rotation.y = -1.2;
	// The holo board frame next to Mia (the text itself is crisp HTML over it).
	const holo = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.4), new THREE.MeshBasicMaterial({color: 0x3ad1ff, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false}));
	holo.position.set(-11, 2.4, 3.6); holo.rotation.y = 0.9; holo.visible = false; scene.add(holo);
	const holoEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(3.6, 2.4)), new THREE.LineBasicMaterial({color: 0x7de8ff, toneMapped: false}));
	holoEdge.position.copy(holo.position); holoEdge.rotation.copy(holo.rotation); holoEdge.visible = false; scene.add(holoEdge);

	// The classroom whiteboard (lesson version 2): a real board on a stand next to Mia. The clean
	// board on screen grows out of it and shrinks back into it, and its face keeps what was written
	// (whiteboard.draw), like a classroom board that stays up all lesson.
	const wb = {W: 5.2, H: 3.25, y: 2.6};
	const wbCanvas = document.createElement('canvas'); wbCanvas.width = 2048; wbCanvas.height = 1280;
	const wbTex = new THREE.CanvasTexture(wbCanvas); wbTex.colorSpace = THREE.SRGBColorSpace; wbTex.anisotropy = 8;
	const whiteboardGroup = new THREE.Group();
	whiteboardGroup.position.set(-11, 0, 3.6); whiteboardGroup.rotation.y = 0.9;
	const wbFace = new THREE.Mesh(new THREE.PlaneGeometry(wb.W, wb.H), new THREE.MeshBasicMaterial({map: wbTex, color: 0xe6e6e6}));
	wbFace.position.y = wb.y; whiteboardGroup.add(wbFace);
	const alu = new THREE.MeshStandardMaterial({color: 0xb8c0cc, metalness: 0.8, roughness: 0.35});
	for (const [w, h, x, y] of [[wb.W + 0.16, 0.08, 0, wb.y + wb.H / 2], [wb.W + 0.16, 0.08, 0, wb.y - wb.H / 2], [0.08, wb.H, -wb.W / 2, wb.y], [0.08, wb.H, wb.W / 2, wb.y]]) {
		const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), alu); bar.position.set(x, y, 0.01); whiteboardGroup.add(bar);
	}
	const tray = new THREE.Mesh(new THREE.BoxGeometry(wb.W * 0.7, 0.05, 0.16), alu); tray.position.set(0, wb.y - wb.H / 2 - 0.06, 0.08); whiteboardGroup.add(tray);
	[0x1d4ed8, 0xdc2626, 0x111827].forEach((c, i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 10), new THREE.MeshStandardMaterial({color: c, roughness: 0.5})); m.rotation.z = Math.PI / 2; m.position.set(-0.5 + i * 0.4, wb.y - wb.H / 2 - 0.01, 0.1); whiteboardGroup.add(m); });
	for (const x of [-wb.W / 2 + 0.3, wb.W / 2 - 0.3]) {
		const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, wb.y - wb.H / 2 + 0.05, 10), alu); leg.position.set(x, (wb.y - wb.H / 2) / 2, -0.05); whiteboardGroup.add(leg);
		const foot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 1.1), alu); foot.position.set(x, 0.05, -0.05); whiteboardGroup.add(foot);
	}
	const wbLamp = new THREE.SpotLight(0xfff4dd, 40, 14, 0.55, 0.6, 1.6);
	wbLamp.position.set(0, 7, 4); wbLamp.target = wbFace; whiteboardGroup.add(wbLamp);
	scene.add(whiteboardGroup);
	const isHeb = (t) => /[\u0590-\u05ff]/.test(t);
	const whiteboard = {
		group: whiteboardGroup,
		// The four corners of the writing surface in world space (for the grow/shrink animation).
		corners() { whiteboardGroup.updateMatrixWorld(); return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, y]) => wbFace.localToWorld(new THREE.Vector3(x * wb.W / 2, y * wb.H / 2, 0))); },
		// Title + plain lines, in marker. Older lines scroll off the top, as on a full board.
		draw(title, lines) {
			const g = wbCanvas.getContext('2d'), w = wbCanvas.width, h = wbCanvas.height;
			g.fillStyle = '#fbfbf7'; g.fillRect(0, 0, w, h);
			g.strokeStyle = 'rgba(40,80,160,.07)'; g.lineWidth = 2;
			for (let y = 158; y < h; y += 96) { g.beginPath(); g.moveTo(60, y); g.lineTo(w - 60, y); g.stroke(); }
			g.textBaseline = 'middle';
			if (title) { g.direction = 'rtl'; g.textAlign = 'right'; g.font = '800 92px Heebo'; g.fillStyle = '#1d4ed8'; g.fillText(title, w - 90, 90, w - 180); }
			const rows = [];
			g.font = '600 66px Heebo';
			for (const raw of lines) {
				const t = String(raw.t ?? raw);
				const words = t.split(' '); let cur = '';
				for (const wd of words) { const next = cur ? `${cur} ${wd}` : wd; if (g.measureText(next).width > w - 200 && cur) { rows.push({t: cur, k: raw.k}); cur = wd; } else cur = next; }
				if (cur) rows.push({t: cur, k: raw.k});
			}
			const fit = Math.floor((h - 190) / 96);
			rows.slice(-fit).forEach((r, i) => {
				const y = 206 + i * 96, heb = isHeb(r.t);
				g.direction = heb ? 'rtl' : 'ltr'; g.textAlign = heb ? 'right' : 'center';
				g.font = r.k === 'ans' || r.k === 'f' ? '800 70px Heebo' : '600 66px Heebo';
				g.fillStyle = r.k === 'note' ? '#b91c1c' : r.k === 'ans' ? '#047857' : r.k === 'sec' ? '#1d4ed8' : '#141414';
				g.fillText(r.t, heb ? w - 100 : w / 2, y, w - 200);
				if (r.k === 'f' || r.k === 'ans') { const tw = Math.min(w - 200, g.measureText(r.t).width) + 60; g.strokeStyle = g.fillStyle; g.lineWidth = 5; g.strokeRect(heb ? w - 100 - tw + 30 : w / 2 - tw / 2, y - 48, tw, 94); }
			});
			wbTex.needsUpdate = true;
		},
	};
	whiteboard.draw('', []);

	// Dust in the light.
	const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({length: Q.motes * 3}, (_, i) => i % 3 === 1 ? Math.random() * 12 : (Math.random() - 0.5) * 40), 3)), new THREE.PointsMaterial({map: dotTex, size: 0.06, color: 0xfff1d0, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending}));
	scene.add(motes);

	// Camera shots: [position, look-at].
	const SHOTS = {
		gate: [V3(0, 3.6, 19), V3(1, 3.4, -3)],
		wire: [V3(0, 3.8, 8.2), V3(0, 3.4, -3)],
		arrows: [V3(0, 3.4, 11), V3(0, 3.1, -3)],
		inside: [V3(-6.3, 3.35, -3.25), V3(5, 3.0, -3)],
		section: [V3(3.4, 4.3, 3.2), V3(0, 3.0, -3)],
		battery: [V3(6.8, 4.6, 4.8), V3(9.4, 3.4, -3)],
		bulb: [V3(0.2, 6.4, 4.2), V3(1.4, 6.6, -3)],
		chase: [V3(2.5, 3.6, 1.4), V3(2.5, 3.2, -3)],
		tank: [V3(15.0, 2.9, 7.6), V3(17, 1.2, 3)],
		compass: [V3(-1.2, 2.9, 3.4), V3(-3.2, 1.6, -1.2)],
		holo: [V3(-7.4, 2.3, 9.6), V3(-10.6, 2.2, 4.2)],
		// in front of the whiteboard (its centre is (-11, 2.6, 3.6), facing (sin 0.9, 0, cos 0.9))
		board: [V3(-6.95, 2.75, 6.82), V3(-11, 2.6, 3.6)],
		boardWide: [V3(-3.2, 3.2, 11.2), V3(-11.2, 2.2, 4.2)],
		wall: [V3(-13, 4.6, 2), V3(-27, 6.6, 2)],
		lobby: [V3(-3, 1.7, 15), V3(0, 2.0, 0)],
	};
	return {renderer, scene, camera, wire, mia, kids, motes, holo, rulesWall, whiteboard, fills, SHOTS, key, sky, floor};
}
