// "Inside the wire": a giant see-through copper wire in the hangar, a battery with a charge
// elevator, a bulb on the cable, a cross-section gate that counts charge, an electrolyte tank and a
// compass. Everything is drawn from the scene state (see BASE below) so the lesson beats only set
// numbers: on, amp, ac, plastic, gate, arrows, field, chase, slow, tank, compass.
//
// The circuit: battery (+, top) → top cable → bulb → left end of the wire (high potential) →
// through the wire, left to right (current +x, electrons drift −x) → right end (low) → battery (−).
import * as THREE from 'three';

export const BASE = {on: 0, amp: 1, ac: 0, plastic: 0, gate: 0, arrows: 0, field: 0, chase: 0, slow: 0, tank: 0, compass: 0};
export const nextState = (prev, set = {}) => ({...prev, ...set});
export function blendState(a, b, k) {
	const s = {};
	for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
		const x = a[key], y = b[key];
		s[key] = typeof x === 'number' && typeof y === 'number' ? x + (y - x) * k : (k < 0.5 ? x : y) ?? y ?? x;
	}
	return s;
}

const X0 = -7, X1 = 7, LEN = X1 - X0, Y = 3, Z = -3, R = 1.5, RIN = 1.32;
export const WIRE = {X0, X1, Y, Z, R};
const AC_F = 0.35; // Hz: slow enough to see the electrons swing

function glowTex(color) {
	const c = document.createElement('canvas'); c.width = c.height = 64;
	const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
	gr.addColorStop(0, color); gr.addColorStop(0.35, color.replace(/[\d.]+\)$/, '.45)')); gr.addColorStop(1, 'rgba(0,0,0,0)');
	g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function arrowMesh(len, rad, color, opts = {}) {
	const m = new THREE.MeshStandardMaterial({color, emissive: color, emissiveIntensity: opts.glow ?? 0.6, transparent: true, opacity: 1, roughness: 0.4, metalness: 0.2});
	const g = new THREE.Group();
	const shaft = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, len * 0.75, 16), m); shaft.rotation.z = -Math.PI / 2; shaft.position.x = -len * 0.125;
	const head = new THREE.Mesh(new THREE.ConeGeometry(rad * 2.6, len * 0.25, 20), m); head.rotation.z = -Math.PI / 2; head.position.x = len * 0.375;
	g.add(shaft, head); g.userData.mat = m; return g;
}
function cable(points, scene, mat) {
	const path = new THREE.CurvePath();
	for (let i = 1; i < points.length; i++) path.add(new THREE.LineCurve3(new THREE.Vector3(...points[i - 1]), new THREE.Vector3(...points[i])));
	const m = new THREE.Mesh(new THREE.TubeGeometry(path, points.length * 24, 0.13, 10, false), mat);
	scene.add(m); return m;
}

export class WireWorld {
	constructor(scene) {
		this.scene = scene;
		const g = this.group = new THREE.Group(); scene.add(g);
		this.cross = 0; this.flash = 0; this.phase = 0; this.t = 0; this.drive = 0;

		// The wire: a copper-tinted glass tube with end rings; it turns into white plastic.
		this.tubeMat = new THREE.MeshStandardMaterial({color: 0xd9824a, transparent: true, opacity: 0.16, roughness: 0.15, metalness: 0.3, side: THREE.DoubleSide, depthWrite: false});
		const tube = new THREE.Mesh(new THREE.CylinderGeometry(R, R, LEN, 48, 1, true), this.tubeMat);
		tube.rotation.z = Math.PI / 2; tube.position.set(0, Y, Z); g.add(tube);
		this.rimMat = new THREE.MeshStandardMaterial({color: 0xe0915a, metalness: 0.8, roughness: 0.3, emissive: 0x3a1a08});
		for (const x of [X0, X1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(R, 0.08, 10, 48), this.rimMat); r.rotation.y = Math.PI / 2; r.position.set(x, Y, Z); g.add(r); }
		// stripes on the glass so it reads as a solid wire from afar
		for (let x = X0 + 1; x < X1; x += 2) { const r = new THREE.Mesh(new THREE.TorusGeometry(R, 0.015, 6, 48), this.rimMat); r.rotation.y = Math.PI / 2; r.position.set(x, Y, Z); g.add(r); }

		// Ions: a fixed lattice (7 per slice: centre + ring of 6), copper-orange, slightly trembling.
		this.ionPos = [];
		for (let x = X0 + 0.45; x < X1; x += 0.9) {
			this.ionPos.push(new THREE.Vector3(x, Y, Z));
			for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + (Math.round((x - X0) / 0.9) % 2) * Math.PI / 6; this.ionPos.push(new THREE.Vector3(x, Y + 0.78 * Math.cos(a), Z + 0.78 * Math.sin(a))); }
		}
		this.ionMat = new THREE.MeshStandardMaterial({color: 0xe0612a, emissive: 0x8a2c00, emissiveIntensity: 0.7, roughness: 0.35, metalness: 0.4});
		this.ions = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 16, 12), this.ionMat, this.ionPos.length);
		g.add(this.ions);
		// a small "+" on each ion as a sprite would be heavy; one shared glow keeps them readable
		this.m4 = new THREE.Matrix4();

		// Free electrons: blue glowing points with thermal motion + drift.
		const N = this.N = 220;
		this.ep = []; this.ev = []; this.home = [];
		for (let i = 0; i < N; i++) {
			const r = Math.sqrt(Math.random()) * RIN, a = Math.random() * Math.PI * 2;
			this.ep.push(new THREE.Vector3(X0 + Math.random() * LEN, Y + r * Math.cos(a), Z + r * Math.sin(a)));
			this.ev.push(new THREE.Vector3().randomDirection().multiplyScalar(1.4 + Math.random() * 0.8));
			this.home.push({ion: i % this.ionPos.length, a: Math.random() * 6.28, w: 2 + Math.random() * 2, tilt: Math.random() * 6.28});
		}
		this.elMat = new THREE.MeshBasicMaterial({color: 0x46c8ff, toneMapped: false});
		this.els = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 10, 8), this.elMat, N);
		g.add(this.els);
		// the chased electron: bigger, yellow, with a halo
		this.star = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshBasicMaterial({color: 0xffe14d, toneMapped: false}));
		this.halo = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex('rgba(255,225,77,1)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
		this.halo.scale.setScalar(1.5); this.star.add(this.halo); g.add(this.star);
		this.starPos = new THREE.Vector3(2.5, Y + 0.3, Z + 0.2);

		// Field arrows along the axis (E), cyan.
		this.fieldArrows = [];
		for (let x = X0 + 1.2; x < X1 - 0.5; x += 2.2) { const a = arrowMesh(1.2, 0.05, 0x7dfcff, {glow: 1}); a.position.set(x, Y - 1.05, Z + 0.55); g.add(a); this.fieldArrows.push(a); }
		// Big direction arrows: gold = current (above), blue = electrons (below).
		this.iArrow = arrowMesh(6, 0.16, 0xffc23d, {glow: 0.9}); this.iArrow.position.set(0, Y + 2.25, Z); g.add(this.iArrow);
		this.eArrow = arrowMesh(6, 0.16, 0x3aa8ff, {glow: 0.9}); this.eArrow.position.set(0, Y - 2.25, Z); g.add(this.eArrow);

		// The cross-section gate at x = 0: a glowing ring and a faint disk.
		this.gateMat = new THREE.MeshBasicMaterial({color: 0xffc23d, transparent: true, toneMapped: false});
		this.gateRing = new THREE.Mesh(new THREE.TorusGeometry(R + 0.12, 0.07, 10, 64), this.gateMat);
		this.gateRing.rotation.y = Math.PI / 2; this.gateRing.position.set(0, Y, Z); g.add(this.gateRing);
		this.diskMat = new THREE.MeshBasicMaterial({color: 0xffc23d, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, toneMapped: false});
		this.gateDisk = new THREE.Mesh(new THREE.CircleGeometry(R, 48), this.diskMat);
		this.gateDisk.rotation.y = Math.PI / 2; this.gateDisk.position.set(0, Y, Z); g.add(this.gateDisk);

		// Battery: a big cell at the right, with a window and a charge elevator inside.
		const BX = 10, BY0 = 0.3, BH = 5.4;
		this.bat = {x: BX, y0: BY0, h: BH};
		const body = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, BH, 40, 1, true), new THREE.MeshStandardMaterial({color: 0x1f2937, metalness: 0.5, roughness: 0.4, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false}));
		body.position.set(BX, BY0 + BH / 2, Z); g.add(body);
		const band = new THREE.Mesh(new THREE.CylinderGeometry(1.17, 1.17, BH * 0.32, 40, 1, true), new THREE.MeshStandardMaterial({color: 0xffc23d, metalness: 0.3, roughness: 0.4, emissive: 0x3a2a00}));
		band.position.set(BX, BY0 + BH * 0.84, Z); g.add(band);
		const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.35, 24), this.rimMat); cap.position.set(BX, BY0 + BH + 0.17, Z); g.add(cap);
		const foot = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.1, 40), new THREE.MeshStandardMaterial({color: 0x9aa3b2, metalness: 0.8, roughness: 0.3})); foot.position.set(BX, BY0, Z); g.add(foot);
		const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.06, BH - 0.6, 0.06), new THREE.MeshStandardMaterial({color: 0x9aa3b2})); shaft.position.set(BX - 0.45, BY0 + BH / 2, Z); g.add(shaft);
		this.lift = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.9), new THREE.MeshStandardMaterial({color: 0x9aa3b2, metalness: 0.7, roughness: 0.3}));
		g.add(this.lift);
		this.liftQ = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshBasicMaterial({color: 0xffc23d, toneMapped: false}));
		this.lift.add(this.liftQ); this.liftQ.position.y = 0.26;

		// Cables and the bulb.
		const cu = new THREE.MeshStandardMaterial({color: 0xd9824a, metalness: 0.8, roughness: 0.35});
		cable([[BX, BY0 + BH + 0.3, Z], [BX, 7.6, Z], [X0 - 1.6, 7.6, Z], [X0 - 1.6, Y, Z], [X0, Y, Z]], scene, cu);
		cable([[X1, Y, Z], [X1 + 1.2, Y, Z], [X1 + 1.2, BY0 + 0.25, Z], [BX - 1.2, BY0 + 0.25, Z]], scene, cu);
		this.bulbMat = new THREE.MeshStandardMaterial({color: 0xfff6d8, emissive: 0xffd27a, emissiveIntensity: 0, transparent: true, opacity: 0.9, roughness: 0.1});
		this.bulb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 18), this.bulbMat); this.bulb.position.set(1.5, 7.0, Z); g.add(this.bulb);
		const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.4, 16), new THREE.MeshStandardMaterial({color: 0x9aa3b2, metalness: 0.8, roughness: 0.3})); socket.position.set(1.5, 7.5, Z); g.add(socket);
		this.bulbLight = new THREE.PointLight(0xffd9a0, 0, 18, 1.6); this.bulbLight.position.copy(this.bulb.position); g.add(this.bulbLight);
		this.bulbGlow = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex('rgba(255,220,150,1)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0}));
		this.bulbGlow.scale.setScalar(3.2); this.bulbGlow.position.copy(this.bulb.position); g.add(this.bulbGlow);

		// The electrolyte tank, on the right side of the hangar.
		const T = this.tankPos = new THREE.Vector3(17, 0, 3);
		this.tank = new THREE.Group(); this.tank.position.copy(T); scene.add(this.tank);
		const glass = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.4, 2.2), new THREE.MeshStandardMaterial({color: 0xbfe8ff, transparent: true, opacity: 0.14, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false}));
		glass.position.y = 1.3; this.tank.add(glass);
		const liquid = new THREE.Mesh(new THREE.BoxGeometry(4.3, 1.9, 2.1), new THREE.MeshStandardMaterial({color: 0x2aa6c8, transparent: true, opacity: 0.22, roughness: 0.1, depthWrite: false}));
		liquid.position.y = 1.1; this.tank.add(liquid);
		const table = new THREE.Mesh(new THREE.BoxGeometry(5, 0.1, 2.8), new THREE.MeshStandardMaterial({color: 0x3a3f4b, roughness: 0.6})); table.position.y = 0.05; this.tank.add(table);
		for (const [x, c] of [[-1.7, 0xff5a5a], [1.7, 0x3aa8ff]]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.6, 1.4), new THREE.MeshStandardMaterial({color: 0x9aa3b2, metalness: 0.8, roughness: 0.3, emissive: c, emissiveIntensity: 0.25})); e.position.set(x, 1.5, 0); this.tank.add(e); }
		this.tIons = [];
		const plus = new THREE.MeshStandardMaterial({color: 0xff9a52, emissive: 0x7a2a00, emissiveIntensity: 0.6}), minus = new THREE.MeshBasicMaterial({color: 0x7dff9a, toneMapped: false});
		for (let i = 0; i < 28; i++) { const pos = i % 2 === 0; const m = new THREE.Mesh(new THREE.SphereGeometry(pos ? 0.17 : 0.15, 12, 10), pos ? plus : minus); m.position.set(-1.4 + Math.random() * 2.8, 0.4 + Math.random() * 1.4, -0.8 + Math.random() * 1.6); m.userData.s = pos ? 1 : -1; this.tank.add(m); this.tIons.push(m); }

		// The compass, on a small stand in front of the wire.
		this.compass = new THREE.Group(); this.compass.position.set(-3, 0, Z + 2.3); scene.add(this.compass);
		const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.1, 12), new THREE.MeshStandardMaterial({color: 0x6b7280, metalness: 0.6})); stand.position.y = 0.55; this.compass.add(stand);
		const face = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 40), new THREE.MeshStandardMaterial({color: 0xf8fafc, roughness: 0.5})); face.position.y = 1.15; this.compass.add(face);
		const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 40), new THREE.MeshStandardMaterial({color: 0xb08d57, metalness: 0.8})); ring.rotation.x = Math.PI / 2; ring.position.y = 1.2; this.compass.add(ring);
		this.needle = new THREE.Group(); this.needle.position.y = 1.23; this.compass.add(this.needle);
		const n1 = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.5, 4), new THREE.MeshBasicMaterial({color: 0xe11d48})); n1.rotation.x = Math.PI / 2; n1.position.z = -0.25; this.needle.add(n1);
		const n2 = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.5, 4), new THREE.MeshBasicMaterial({color: 0x334155})); n2.rotation.x = -Math.PI / 2; n2.position.z = 0.25; this.needle.add(n2);
		this.needleA = 0;

		this.v = new THREE.Vector3();
	}

	// Positions for labels.
	at(name) {
		return {high: new THREE.Vector3(X0 - 0.2, Y + 2.0, Z), low: new THREE.Vector3(X1 + 0.2, Y + 2.0, Z), gate: new THREE.Vector3(0, Y + R + 0.75, Z),
			iArrow: new THREE.Vector3(0, Y + 2.85, Z), eArrow: new THREE.Vector3(0, Y - 2.85, Z), bat: new THREE.Vector3(this.bat.x, this.bat.y0 + this.bat.h + 1.1, Z),
			bulb: new THREE.Vector3(1.5, 8.2, Z), star: this.starPos.clone().add(new THREE.Vector3(0, 0.55, 0)), tank: this.tankPos.clone().add(new THREE.Vector3(0, 3.0, 0)),
			compass: this.compass.position.clone().add(new THREE.Vector3(0, 1.9, 0)), plus: this.tankPos.clone().add(new THREE.Vector3(-1.7, 2.95, 0)), minus: this.tankPos.clone().add(new THREE.Vector3(1.7, 2.95, 0))}[name];
	}

	update(s, t, dt) {
		this.t = t;
		// The drive: on × current (A) × sign (AC swings). Drift speed in the picture is ∝ I.
		const sign = s.ac > 0.5 ? Math.sin(2 * Math.PI * AC_F * t) : 1;
		const I = s.on * s.amp * sign;
		this.drive = I;
		const vd = 0.55 * I * (1 - 0.93 * s.slow); // picture speed (m/s) of the electrons' drift, −x
		const free = 1 - s.plastic;

		// the wire's material: copper → plastic
		this.tubeMat.color.setRGB(0.85 + 0.15 * s.plastic, 0.51 + 0.45 * s.plastic, 0.29 + 0.66 * s.plastic);
		this.tubeMat.opacity = 0.16 + 0.12 * s.plastic;
		this.ionMat.color.setRGB(0.88 - 0.23 * s.plastic, 0.38 + 0.27 * s.plastic, 0.16 + 0.49 * s.plastic); this.ionMat.emissiveIntensity = 0.7 * (1 - s.plastic);

		// ions tremble a little
		for (let i = 0; i < this.ionPos.length; i++) {
			const p = this.ionPos[i];
			this.m4.makeTranslation(p.x + Math.sin(t * 7 + i) * 0.025, p.y + Math.cos(t * 6 + i * 1.7) * 0.025, p.z + Math.sin(t * 5 + i * 2.3) * 0.025);
			this.ions.setMatrixAt(i, this.m4);
		}
		this.ions.instanceMatrix.needsUpdate = true;

		// electrons
		let crossed = 0;
		for (let i = 0; i < this.N; i++) {
			const p = this.ep[i], v = this.ev[i];
			if (Math.random() < dt * 2.2) v.randomDirection().multiplyScalar(1.4 + Math.random() * 0.8); // a collision with an ion
			const x0 = p.x;
			p.x += (v.x - vd) * dt; p.y += v.y * dt; p.z += v.z * dt;
			const dy = p.y - Y, dz = p.z - Z, r = Math.hypot(dy, dz);
			if (r > RIN) { const k = RIN / r; p.y = Y + dy * k; p.z = Z + dz * k; const nx = dy / r, nz = dz / r, dot = v.y * nx + v.z * nz; v.y -= 2 * dot * nx; v.z -= 2 * dot * nz; }
			if (p.x < X0) p.x += LEN; else if (p.x > X1) p.x -= LEN;
			else if (x0 > 0 && p.x <= 0) crossed++; else if (x0 <= 0 && p.x > 0) crossed--;
			// displayed position: free (metal) or bound to an ion (plastic)
			let x = p.x, y = p.y, z = p.z;
			if (s.plastic > 0.001) {
				const h = this.home[i], ion = this.ionPos[h.ion], a = h.a + t * h.w;
				const bx = ion.x + 0.3 * Math.cos(a) * Math.cos(h.tilt), by = ion.y + 0.3 * Math.sin(a), bz = ion.z + 0.3 * Math.cos(a) * Math.sin(h.tilt);
				x = x * free + bx * s.plastic; y = y * free + by * s.plastic; z = z * free + bz * s.plastic;
			}
			this.m4.makeTranslation(x, y, z); this.els.setMatrixAt(i, this.m4);
		}
		this.els.instanceMatrix.needsUpdate = true;
		if (s.gate > 0.5 && crossed > 0) this.flash = 1;
		this.cross += crossed;

		// the chased electron: jitters fast, but its net motion is the slow drift
		this.star.visible = s.chase > 0.02;
		if (this.star.visible) {
			this.starPos.x -= vd * dt * 0.6;
			if (this.starPos.x < X0 + 0.5) this.starPos.x = 2.5;
			this.star.position.set(this.starPos.x + Math.sin(t * 23) * 0.18 + Math.sin(t * 37) * 0.1, this.starPos.y + Math.cos(t * 29) * 0.16, this.starPos.z + Math.sin(t * 31) * 0.14);
			this.star.scale.setScalar(s.chase);
		}

		// field arrows and the direction arrows
		const fa = clamp01(s.field) * Math.min(1, Math.abs(I) * 1.5) * free;
		for (const a of this.fieldArrows) { a.visible = fa > 0.02; a.userData.mat.opacity = fa; a.scale.x = I < 0 ? -1 : 1; }
		const aa = clamp01(s.arrows) * Math.min(1, Math.abs(I) * 1.5);
		this.iArrow.visible = this.eArrow.visible = aa > 0.02;
		this.iArrow.userData.mat.opacity = this.eArrow.userData.mat.opacity = aa;
		this.iArrow.scale.x = I < 0 ? -1 : 1; this.eArrow.scale.x = I < 0 ? 1 : -1;

		// the gate
		this.flash = Math.max(0, this.flash - dt * 4);
		this.gateRing.visible = this.gateDisk.visible = s.gate > 0.02;
		this.gateMat.opacity = s.gate; this.diskMat.opacity = s.gate * (0.08 + 0.3 * this.flash);
		this.gateRing.scale.setScalar(1 + 0.04 * this.flash);

		// the bulb lights at once with the current (the field, not the electrons, carries the news)
		const glow = Math.min(1, Math.abs(I) * 0.8) * free;
		this.bulbMat.emissiveIntensity = 3 * glow; this.bulbLight.intensity = 30 * glow; this.bulbGlow.material.opacity = glow;

		// the battery's elevator lifts the charge from (−) back to (+)
		this.phase = (this.phase + dt * Math.abs(I) * 0.35 * (s.ac > 0.5 ? 0 : 1)) % 1;
		const b = this.bat;
		this.lift.position.set(b.x + 0.1, b.y0 + 0.5 + this.phase * (b.h - 1.2), Z + 0.1);
		this.liftQ.visible = s.on > 0.5 && s.ac < 0.5;

		// the tank: + ions toward (−) on the right, − ions toward (+) on the left
		this.tank.visible = s.tank > 0.02;
		if (this.tank.visible) for (const m of this.tIons) {
			m.position.x += m.userData.s * 0.35 * s.tank * s.on * dt + (Math.random() - 0.5) * dt * 0.6;
			m.position.y += (Math.random() - 0.5) * dt * 0.5; m.position.z += (Math.random() - 0.5) * dt * 0.5;
			if (m.position.x > 1.45) m.position.x = -1.4; if (m.position.x < -1.45) m.position.x = 1.4;
			m.position.y = Math.min(1.9, Math.max(0.3, m.position.y)); m.position.z = Math.min(0.9, Math.max(-0.9, m.position.z));
		}

		// the compass turns more as the current grows
		this.compass.visible = s.compass > 0.02;
		const target = Math.atan(I * 1.2) * 0.9;
		this.needleA += (target - this.needleA) * Math.min(1, dt * 4);
		this.needle.rotation.y = this.needleA;
	}
}
const clamp01 = (x) => Math.min(1, Math.max(0, x));
