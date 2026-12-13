// "The charge lab": two big charged spheres float in the hangar above a glass rail. The beats only set
// numbers in the scene state (BASE below) and the picture follows: the distance r (in units of R), the
// charges q1 and q2 (in units of q; the sign gives the colour), the force arrows, the ruler, a third
// charge between them, the circular orbit and the proton pair for the gravity comparison.
//
// The arrows follow Coulomb's law: |F| ∝ |q1·q2| / r², with F = 1 at r = 1 and q1 = q2 = 1.
import * as THREE from 'three';

export const BASE = {r: 1, q1: 1, q2: 1, arrows: 0, ruler: 0, q3: 0, orbit: 0, grav: 0, pair: 1, chase: 0};
export const nextState = (prev, set = {}) => ({...prev, ...set});
export function blendState(a, b, k) {
	const s = {};
	for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
		const x = a[key], y = b[key];
		s[key] = typeof x === 'number' && typeof y === 'number' ? x + (y - x) * k : (k < 0.5 ? x : y) ?? y ?? x;
	}
	return s;
}

const Y = 3.1, Z = -3, UNIT = 2.2; // world units for one R
export const LAB = {Y, Z, UNIT};
// F / F₀ for the state's numbers (Coulomb's law).
export const forceOf = (s) => Math.abs(s.q1 * s.q2) / Math.max(0.05, s.r) ** 2;
const clamp01 = (x) => Math.min(1, Math.max(0, x));

function glowTex() {
	const c = document.createElement('canvas'); c.width = c.height = 64;
	const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
	gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
	g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function signTex(sign) {
	const c = document.createElement('canvas'); c.width = c.height = 128;
	const g = c.getContext('2d');
	g.strokeStyle = '#fff'; g.lineWidth = 16; g.lineCap = 'round';
	g.beginPath(); g.moveTo(30, 64); g.lineTo(98, 64); if (sign > 0) { g.moveTo(64, 30); g.lineTo(64, 98); } g.stroke();
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// An arrow along +x from its origin; setLen(L) sets the shaft, the head stays the same size.
function arrowMesh(color) {
	const m = new THREE.MeshStandardMaterial({color, emissive: color, emissiveIntensity: 0.8, transparent: true, roughness: 0.4, metalness: 0.2});
	const g = new THREE.Group();
	const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 14), m); shaft.rotation.z = -Math.PI / 2;
	const head = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 18), m); head.rotation.z = -Math.PI / 2;
	g.add(shaft, head); g.userData = {mat: m};
	g.setLen = (len) => { const L = Math.max(0.02, len); shaft.scale.y = L; shaft.position.x = L / 2; head.position.x = L + 0.18; };
	g.setLen(1);
	return g;
}
const RED = new THREE.Color(0xff5a3c), BLUE = new THREE.Color(0x3aa8ff), GREY = new THREE.Color(0x9aa3b2);
const GLOW = glowTex(), PLUS = signTex(1), MINUS = signTex(-1);

class Ball {
	constructor(parent, r0 = 0.42) {
		this.mat = new THREE.MeshStandardMaterial({color: RED, emissive: RED, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.15});
		this.mesh = new THREE.Mesh(new THREE.SphereGeometry(r0, 36, 24), this.mat);
		this.glow = new THREE.Sprite(new THREE.SpriteMaterial({map: GLOW, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5}));
		this.glow.scale.setScalar(r0 * 4.2); this.mesh.add(this.glow);
		this.sign = new THREE.Sprite(new THREE.SpriteMaterial({map: PLUS, transparent: true, depthTest: false}));
		this.sign.scale.setScalar(r0 * 1.3); this.sign.renderOrder = 5; this.mesh.add(this.sign);
		parent.add(this.mesh);
	}
	set(q, sized = true) {
		const c = q > 0.02 ? RED : q < -0.02 ? BLUE : GREY;
		this.mat.color.copy(c); this.mat.emissive.copy(c); this.glow.material.color.copy(c);
		this.sign.material.map = q < 0 ? MINUS : PLUS; this.sign.visible = Math.abs(q) > 0.02;
		// a bigger charge looks bigger (the book's 4q₂), but never vanishes
		if (sized) this.mesh.scale.setScalar(Math.max(0.6, Math.min(1.9, Math.sqrt(Math.abs(q)))));
	}
}

export class CoulombWorld {
	constructor(scene) {
		const g = this.group = new THREE.Group(); scene.add(g);
		this.t = 0; this.F = 1; this.drive = 0;

		// the rail: a glass track with a tick every R, on two posts
		this.railG = new THREE.Group(); g.add(this.railG);
		this.railG.add(new THREE.Mesh(new THREE.BoxGeometry(22, 0.08, 0.6), new THREE.MeshStandardMaterial({color: 0x8fb3d9, transparent: true, opacity: 0.28, roughness: 0.1, metalness: 0.4, depthWrite: false})));
		const tickMat = new THREE.MeshBasicMaterial({color: 0x9eeaff, toneMapped: false});
		for (let k = -5; k <= 5; k++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 0.62), tickMat); t.position.x = k * UNIT; this.railG.add(t); }
		const postMat = new THREE.MeshStandardMaterial({color: 0x6b7280, metalness: 0.6, roughness: 0.4});
		for (const x of [-11, 11]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, Y - 1.2, 12), postMat); p.position.set(x, -(Y - 1.2) / 2, 0); this.railG.add(p); }
		this.railG.position.set(0, Y - 1.2, Z);

		// the two charges and the force on each (yellow arrows)
		this.b1 = new Ball(g); this.b2 = new Ball(g);
		this.a1 = arrowMesh(0xffc23d); this.a2 = arrowMesh(0xffc23d); g.add(this.a1, this.a2);

		// the ruler between the centres
		this.rulerMat = new THREE.MeshBasicMaterial({color: 0xe6f4ff, transparent: true, toneMapped: false});
		this.rulerBar = new THREE.Mesh(new THREE.BoxGeometry(1, 0.035, 0.035), this.rulerMat);
		this.rulerL = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.5, 0.035), this.rulerMat); this.rulerR = this.rulerL.clone();
		g.add(this.rulerBar, this.rulerL, this.rulerR);

		// a third charge, between them
		this.b3 = new Ball(g, 0.3);

		// the orbit: a fixed +Q in the middle, a −q going round, the pull towards the centre
		this.orbitG = new THREE.Group(); this.orbitG.position.set(0, Y + 0.4, Z); g.add(this.orbitG);
		this.bigQ = new Ball(this.orbitG, 0.6); this.bigQ.set(1, false);
		this.smallQ = new Ball(this.orbitG, 0.28); this.smallQ.set(-1, false);
		const pts = []; for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * 3.2, 0, Math.sin(a) * 3.2)); }
		this.ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({color: 0x9eeaff, dashSize: 0.25, gapSize: 0.18}));
		this.ring.computeLineDistances(); this.orbitG.add(this.ring);
		this.pull = arrowMesh(0xffc23d); this.orbitG.add(this.pull); this.pull.setLen(1.1);
		this.vel = arrowMesh(0x7dffb2); this.orbitG.add(this.vel); this.vel.setLen(0.9);
		this.orbitG.rotation.x = 0.35; this.orbitA = 0;
		this.star = this.smallQ.mesh; // the chase camera follows the orbiting charge

		// the gravity comparison: two protons, a huge electric push, a gravity pull too small to see
		this.gravG = new THREE.Group(); this.gravG.position.set(0, Y, Z); g.add(this.gravG);
		this.p1 = new Ball(this.gravG, 0.32); this.p2 = new Ball(this.gravG, 0.32); this.p1.set(1, false); this.p2.set(1, false);
		this.p1.mesh.position.x = -2.2; this.p2.mesh.position.x = 2.2;
		this.e1 = arrowMesh(0xffc23d); this.e2 = arrowMesh(0xffc23d); this.gravG.add(this.e1, this.e2);
		this.e1.position.set(-2.6, 0, 0); this.e1.rotation.z = Math.PI; this.e2.position.set(2.6, 0, 0);
		this.e1.setLen(2.4); this.e2.setLen(2.4);
		this.g1 = arrowMesh(0xa78bfa); this.g2 = arrowMesh(0xa78bfa); this.gravG.add(this.g1, this.g2);
		this.g1.position.set(-1.88, -0.55, 0); this.g2.position.set(1.88, -0.55, 0); this.g2.rotation.z = Math.PI;
		this.g1.setLen(0.02); this.g2.setLen(0.02);

		this.half = UNIT / 2;
	}

	// anchor points for the screen labels
	at(name) {
		const h = this.half, s1 = this.b1.mesh.scale.x * 0.42, s2 = this.b2.mesh.scale.x * 0.42;
		switch (name) {
			case 'q1': return new THREE.Vector3(-h, Y + s1 + 0.55, Z);
			case 'q2': return new THREE.Vector3(h, Y + s2 + 0.55, Z);
			case 'f': return new THREE.Vector3(0, Y + 2.0, Z);
			case 'r': return new THREE.Vector3(0, Y - 0.6, Z);
			case 'q3': return new THREE.Vector3(-h * 0.25, Y + 0.85, Z);
			case 'bigQ': return this.orbitG.localToWorld(new THREE.Vector3(0, 1.1, 0));
			case 'smallQ': return this.orbitG.localToWorld(this.smallQ.mesh.position.clone().add(new THREE.Vector3(0, 0.75, 0)));
			case 'fe': return this.gravG.localToWorld(new THREE.Vector3(0, 1.3, 0));
			case 'fg': return this.gravG.localToWorld(new THREE.Vector3(0, -1.2, 0));
		}
		return new THREE.Vector3(0, Y, Z);
	}

	update(s, t, dt) {
		this.t = t;
		const orbit = clamp01(s.orbit), grav = clamp01(s.grav);
		const pair = clamp01(s.pair) * (1 - orbit) * (1 - grav);
		const F = this.F = forceOf(s); this.drive = F;
		const half = this.half = Math.max(0.3, s.r) * UNIT / 2;
		const on = pair > 0.02;

		this.b1.set(s.q1); this.b2.set(s.q2);
		this.b1.mesh.position.set(-half, Y + Math.sin(t * 2.1) * 0.05, Z);
		this.b2.mesh.position.set(half, Y + Math.sin(t * 2.1 + 1.7) * 0.05, Z);
		this.b1.mesh.visible = this.b2.mesh.visible = this.railG.visible = on;

		// arrows: same signs push apart (outward), opposite signs pull together (inward).
		// Length grows with F; the map is squeezed so both F/16 and 9F fit on screen, but a bigger F is always longer.
		const repel = s.q1 * s.q2 > 0, av = clamp01(s.arrows) * pair;
		const len = F >= 1 ? 1.6 + 1.25 * Math.log2(F) : 1.6 * Math.sqrt(F);
		this.a1.visible = this.a2.visible = av > 0.02 && F > 0.001;
		this.a1.userData.mat.opacity = this.a2.userData.mat.opacity = av;
		const r1 = this.b1.mesh.scale.x * 0.42 + 0.05, r2 = this.b2.mesh.scale.x * 0.42 + 0.05;
		// pulling inward, the two arrows must not cross in the middle
		const room = repel ? len : Math.max(0.05, Math.min(len, half - Math.max(r1, r2) - 0.45));
		this.a1.setLen(room); this.a2.setLen(room);
		if (repel) { this.a1.position.set(-half - r1, Y, Z); this.a1.rotation.z = Math.PI; this.a2.position.set(half + r2, Y, Z); this.a2.rotation.z = 0; }
		else { this.a1.position.set(-half + r1, Y, Z); this.a1.rotation.z = 0; this.a2.position.set(half - r2, Y, Z); this.a2.rotation.z = Math.PI; }

		// ruler, just below the centres
		const rv = clamp01(s.ruler) * pair;
		this.rulerBar.visible = this.rulerL.visible = this.rulerR.visible = rv > 0.02;
		this.rulerMat.opacity = rv;
		this.rulerBar.scale.x = 2 * half; this.rulerBar.position.set(0, Y - 0.85, Z);
		this.rulerL.position.set(-half, Y - 0.85, Z); this.rulerR.position.set(half, Y - 0.85, Z);

		// the third charge: there, and the arrows don't change
		this.b3.mesh.visible = s.q3 > 0.02 && on;
		if (this.b3.mesh.visible) {
			this.b3.set(-1, false); this.b3.mesh.scale.setScalar(clamp01(s.q3));
			this.b3.mesh.position.set(-half * 0.25, Y + 0.05 + Math.sin(t * 1.6) * 0.08, Z);
		}

		// the orbit
		this.orbitG.visible = orbit > 0.02;
		if (this.orbitG.visible) {
			this.orbitA += dt * 0.9 * (1 - 0.6 * clamp01(s.chase));
			const R = 3.2, a = this.orbitA, c = Math.cos(a), sn = Math.sin(a);
			this.orbitG.scale.setScalar(orbit);
			this.smallQ.mesh.position.set(c * R, 0, sn * R);
			// pull: from the charge towards the centre; velocity: along the tangent
			this.pull.position.set(c * (R - 0.32), 0, sn * (R - 0.32)); this.pull.rotation.set(0, Math.PI - a, 0);
			this.vel.position.set(c * R - sn * 0.32, 0, sn * R + c * 0.32); this.vel.rotation.set(0, -a - Math.PI / 2, 0);
		}

		// the gravity comparison
		this.gravG.visible = grav > 0.02;
		if (this.gravG.visible) this.gravG.scale.setScalar(grav);
	}
}
