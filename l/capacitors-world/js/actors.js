// People, the student's own arms, and the force arrows with their labels.
import * as THREE from 'three';

const capsule = (r, len, mat) => {
	const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), mat);
	m.castShadow = true; m.receiveShadow = true;
	return m;
};

// A stylised person, about H metres tall, facing +z. Joints are groups, so poses are rotations.
export function makePerson({H = 1.75, skin = 0xe0ac86, shirt = 0x2b6cb0, pants = 0x2d3440, hair = 0x2a1a10, skates = false, shirtLogo = null} = {}) {
	const k = H / 1.75;
	const mSkin = new THREE.MeshStandardMaterial({color: skin, roughness: 0.55});
	const mShirt = new THREE.MeshStandardMaterial({color: shirt, roughness: 0.78});
	const mPants = new THREE.MeshStandardMaterial({color: pants, roughness: 0.85});
	const mHair = new THREE.MeshStandardMaterial({color: hair, roughness: 0.9});
	const mShoe = new THREE.MeshStandardMaterial({color: skates ? 0xf2f2f2 : 0x222222, roughness: 0.6});
	const root = new THREE.Group();
	const body = new THREE.Group(); // leans as a whole
	root.add(body);
	const legLen = 0.86 * k, wheelH = skates ? 0.09 : 0;
	const hips = new THREE.Group();
	hips.position.y = legLen + wheelH;
	body.add(hips);
	const legs = [];
	for (const s of [-1, 1]) {
		const hip = new THREE.Group(); hip.position.set(s * 0.1 * k, 0, 0); hips.add(hip);
		const thigh = capsule(0.075 * k, 0.32 * k, mPants); thigh.position.y = -0.22 * k; hip.add(thigh);
		const knee = new THREE.Group(); knee.position.y = -0.43 * k; hip.add(knee);
		const shin = capsule(0.062 * k, 0.32 * k, mPants); shin.position.y = -0.2 * k; knee.add(shin);
		const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11 * k, 0.09 * k, 0.26 * k), mShoe);
		foot.position.set(0, -0.4 * k, 0.04 * k); foot.castShadow = true; knee.add(foot);
		if (skates) {
			const plate = new THREE.Mesh(new THREE.BoxGeometry(0.06 * k, 0.025, 0.28 * k), new THREE.MeshStandardMaterial({color: 0x444a52, metalness: 0.7, roughness: 0.3}));
			plate.position.set(0, -0.46 * k, 0.04 * k); knee.add(plate);
			for (const z of [-0.09, 0.0, 0.09, 0.17]) {
				const w = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 14), new THREE.MeshStandardMaterial({color: 0xff4f9a, roughness: 0.4}));
				w.rotation.z = Math.PI / 2; w.position.set(0, -0.5 * k, z * k); knee.add(w); w.castShadow = true;
			}
		}
		legs.push({hip, knee});
	}
	const torso = new THREE.Group(); hips.add(torso);
	const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.15 * k, 14, 10), mPants); pelvis.scale.set(1.1, 0.7, 0.8); torso.add(pelvis);
	const chest = capsule(0.16 * k, 0.3 * k, mShirt); chest.scale.set(1.12, 1, 0.72); chest.position.y = 0.3 * k; torso.add(chest);
	if (shirtLogo) {
		const logo = new THREE.Mesh(new THREE.CircleGeometry(0.06 * k, 20), new THREE.MeshStandardMaterial({color: shirtLogo, roughness: 0.6}));
		logo.position.set(0, 0.36 * k, 0.12 * k); torso.add(logo);
	}
	const neck = capsule(0.05 * k, 0.06 * k, mSkin); neck.position.y = 0.58 * k; torso.add(neck);
	const head = new THREE.Group(); head.position.y = 0.72 * k; torso.add(head);
	const skull = new THREE.Mesh(new THREE.SphereGeometry(0.115 * k, 24, 18), mSkin); skull.scale.set(0.92, 1.08, 1); skull.castShadow = true; head.add(skull);
	const hairM = new THREE.Mesh(new THREE.SphereGeometry(0.122 * k, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.55), mHair);
	hairM.rotation.x = -0.35; hairM.position.y = 0.015 * k; hairM.scale.set(0.95, 1.05, 1.05); head.add(hairM);
	const eyeM = new THREE.MeshStandardMaterial({color: 0x1a1410, roughness: 0.3});
	for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.014 * k, 8, 6), eyeM); e.position.set(s * 0.038 * k, 0.015 * k, 0.103 * k); head.add(e); }
	const nose = new THREE.Mesh(new THREE.ConeGeometry(0.017 * k, 0.04 * k, 8), mSkin); nose.rotation.x = Math.PI / 2; nose.position.set(0, -0.01 * k, 0.118 * k); head.add(nose);
	for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.025 * k, 8, 6), mSkin); ear.scale.set(0.5, 1, 0.8); ear.position.set(s * 0.108 * k, 0, 0); head.add(ear); }
	const arms = [];
	for (const s of [-1, 1]) {
		const sh = new THREE.Group(); sh.position.set(s * 0.21 * k, 0.48 * k, 0); torso.add(sh);
		const up = capsule(0.055 * k, 0.22 * k, mShirt); up.position.y = -0.15 * k; sh.add(up);
		const el = new THREE.Group(); el.position.y = -0.3 * k; sh.add(el);
		const fore = capsule(0.045 * k, 0.2 * k, mSkin); fore.position.y = -0.13 * k; el.add(fore);
		const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05 * k, 12, 10), mSkin); hand.scale.set(0.8, 1.1, 0.5); hand.position.y = -0.29 * k; el.add(hand);
		arms.push({sh, el, hand, s});
	}
	const P = {root, body, hips, torso, head, arms, legs, H, k};
	// reach 0..1: arms from hanging to straight forward (palms out); crouch 0..1 bends the knees
	P.pose = ({reach = 0, crouch = 0, lean = 0, spread = 0, armsUp = 0} = {}) => {
		for (const a of arms) {
			a.sh.rotation.x = -reach * 1.45 - armsUp * 2.6;
			a.sh.rotation.z = a.s * (0.12 + spread * 0.5) * (1 - reach) ;
			a.el.rotation.x = -reach * 0.25 * (1 - reach) - 0.12;
			a.hand.rotation.x = reach * 0.6;
		}
		for (const l of legs) { l.hip.rotation.x = -crouch * 0.6; l.knee.rotation.x = crouch * 1.1; }
		hips.position.y = (legLen + wheelH) - crouch * 0.12 * k;
		body.rotation.x = lean;
		torso.rotation.x = crouch * 0.25;
	};
	P.pose();
	// world position of the hands' centre, for arrows
	P.handsPoint = (out = new THREE.Vector3()) => {
		const a = new THREE.Vector3(), b = new THREE.Vector3();
		arms[0].hand.getWorldPosition(a); arms[1].hand.getWorldPosition(b);
		return out.copy(a).add(b).multiplyScalar(0.5);
	};
	return P;
}

// The student's own arms, fixed to the camera (first person).
export function makeFPArms(camera, {sleeve = 0x2b6cb0, skin = 0xd9a07a} = {}) {
	const g = new THREE.Group();
	const mS = new THREE.MeshStandardMaterial({color: sleeve, roughness: 0.75});
	const mK = new THREE.MeshStandardMaterial({color: skin, roughness: 0.5});
	const arms = [];
	for (const s of [-1, 1]) {
		const a = new THREE.Group();
		const sl = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.42, 6, 12), mS); sl.rotation.x = Math.PI / 2; sl.position.z = 0.0;
		const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.04, 14), new THREE.MeshStandardMaterial({color: 0xf2f2f2, roughness: 0.8}));
		cuff.rotation.x = Math.PI / 2; cuff.position.z = -0.26;
		const wrist = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.06, 4, 10), mK); wrist.rotation.x = Math.PI / 2; wrist.position.z = -0.31;
		// palm facing forward, fingers up
		const palm = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.1, 0.03), mK); palm.position.set(0, 0.03, -0.37);
		const fingers = new THREE.Group();
		for (let i = 0; i < 4; i++) {
			const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0115, 0.055, 3, 6), mK);
			f.position.set((i - 1.5) * 0.021, 0.12 - Math.abs(i - 1.5) * 0.008, -0.37); fingers.add(f);
		}
		const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.045, 3, 6), mK);
		thumb.position.set(-s * 0.05, 0.02, -0.36); thumb.rotation.z = s * 0.9;
		a.add(sl, cuff, wrist, palm, fingers, thumb);
		a.userData.s = s;
		g.add(a); arms.push(a);
	}
	g.traverse((m) => { if (m.isMesh) { m.renderOrder = 5; } });
	camera.add(g);
	const A = {group: g, arms, visible: false};
	// reach 0..1: from below the view to stretched forward against something
	A.set = (reach, t = 0, push = 0) => {
		g.visible = reach > 0.001;
		for (const a of arms) {
			const s = a.userData.s;
			const e = 1 - Math.pow(1 - reach, 3);
			a.position.set(s * (0.2 - 0.04 * e), -0.55 + e * 0.32 + Math.sin(t * 1.6 + s) * 0.006, -0.25 - e * 0.18 - push * 0.08);
			a.rotation.set(-0.25 + e * 0.32, s * 0.05 * (1 - e), 0);
		}
	};
	A.set(0);
	return A;
}

// A force arrow in 3D: shaft and head, drawn on top of everything, with a dark outline.
export class Arrow3D {
	constructor(color) {
		this.group = new THREE.Group();
		const mat = new THREE.MeshBasicMaterial({color, depthTest: false, transparent: true, opacity: 1, toneMapped: false});
		const dark = new THREE.MeshBasicMaterial({color: 0x0b0f1a, depthTest: false, transparent: true, opacity: 0.85, side: THREE.BackSide});
		this.shaft = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 14), mat);
		this.head = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 18), mat);
		this.shaftO = new THREE.Mesh(this.shaft.geometry, dark);
		this.headO = new THREE.Mesh(this.head.geometry, dark);
		this.shaft.renderOrder = this.head.renderOrder = 21;
		this.shaftO.renderOrder = this.headO.renderOrder = 20;
		this.group.add(this.shaftO, this.headO, this.shaft, this.head);
		this.mats = [mat, dark];
		this.group.visible = false;
		this.tip = new THREE.Vector3();
		this.mid = new THREE.Vector3();
	}
	// from: tail point; dir: unit vector; len: metres; w: thickness scale
	set(from, dir, len, w = 1) {
		const r = 0.035 * w, hl = Math.min(len * 0.45, 0.22 * w), hr = 0.09 * w;
		const sl = Math.max(0.001, len - hl);
		const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
		for (const [m, o] of [[this.shaft, 0], [this.shaftO, 1]]) {
			m.quaternion.copy(q);
			m.scale.set(r + o * 0.012, sl, r + o * 0.012);
			m.position.copy(from).addScaledVector(dir, sl / 2);
		}
		for (const [m, o] of [[this.head, 0], [this.headO, 1]]) {
			m.quaternion.copy(q);
			m.scale.set(hr + o * 0.018, hl + o * 0.03, hr + o * 0.018);
			m.position.copy(from).addScaledVector(dir, sl + hl / 2);
		}
		this.tip.copy(from).addScaledVector(dir, len);
		this.mid.copy(from).addScaledVector(dir, len * 0.5);
		return this;
	}
	opacity(a) { this.mats[0].opacity = a; this.mats[1].opacity = 0.85 * a; this.group.visible = a > 0.01; }
}

// A label that follows a point in the world (HTML, so Hebrew and numbers stay crisp).
export class Label {
	constructor(layer, html, cls = '') {
		this.el = document.createElement('div');
		this.el.className = 'wlabel ' + cls;
		this.el.innerHTML = html;
		layer.appendChild(this.el);
		this.pos = new THREE.Vector3();
		this.shown = false;
		this.offset = [0, 0];
	}
	html(h) { this.el.innerHTML = h; return this; }
	// align: 'center' (on the point), 'right' (to the right of it) or 'left'
	at(v, dx = 0, dy = 0, align = 'center') { this.pos.copy(v); this.offset = [dx, dy]; this.ax = align === 'right' ? '0%' : align === 'left' ? '-100%' : '-50%'; return this; }
	show(on = true) { this.shown = on; this.el.classList.toggle('on', on); return this; }
	place(camera, w, h, viewShift = 0) {
		if (!this.shown) return;
		const p = this.pos.clone().project(camera);
		const behind = p.z > 1;
		const x = (p.x * 0.5 + 0.5) * w + this.offset[0], y = (-p.y * 0.5 + 0.5) * h + this.offset[1] - viewShift;
		this.el.style.transform = `translate(${x}px, ${y}px) translate(${this.ax ?? '-50%'}, -50%)`;
		this.el.style.visibility = behind ? 'hidden' : 'visible';
		this.sx = x; this.sy = y; this.vis = !behind; // screen point, for layouts that keep labels apart
	}
	remove() { this.el.remove(); }
}
