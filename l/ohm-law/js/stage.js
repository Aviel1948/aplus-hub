// The 3D lab of lesson 21: the book's circuit on a table. Three cells (1.5 V each), a switch, a
// variable resistor (18 Ω over its full length; the slider picks how much of the coil is in the
// circuit), and an ammeter with a needle. Electrons move along the loop at a speed proportional to the
// current I = V / R (their spacing stays the same: more current = more electrons per second through a
// point). Built on stage3d.js / kit3d.js. The API is what main.js and content.js call.
import {makeStage} from './stage3d.js?v=2612-1826';
import {makeKit} from './kit3d.js?v=2612-1826';

export const PH = {cell: 1.5, Rfull: 18, Imax: 1};
let S, K, THREE, root, tagEl, cardEl, boardEl;
let gen = 0, abortRes = null, abortP = new Promise((r) => { abortRes = r; });
const C = {cells: 3, f: 0.5, closed: false, lamp: false, at: 'A', flow: false, electrons: false, atoms: false, push: false, gate: false, names: false, lab: false};
export const state = C;
export const R = () => PH.Rfull * C.f;
export const V = () => PH.cell * C.cells;
export const I = () => (C.closed ? V() / R() : 0);

export function init(host, {fast = false} = {}) {
	root = host;
	S = makeStage(host);
	THREE = S.THREE; S.fast = fast;
	K = makeKit(S);
	S.gradient('#2a3f8f', '#0b1240');
	build();
	tagEl = div('stage-tag'); cardEl = div('stage-card'); boardEl = div('stage-board');
	S.setView(VIEWS.all[0], VIEWS.all[1]);
	window.__stage = S;
}
const div = (c) => { const d = document.createElement('div'); d.className = c; root.appendChild(d); return d; };
export function abort() { gen++; abortRes(); abortP = new Promise((r) => { abortRes = r; }); }
const anim = (sec, fn) => Promise.race([S.anim(sec, fn), abortP.then(() => fn(1))]);
const wait = (sec) => Promise.race([S.wait(sec), abortP]);

// [[math]] → a left-to-right island inside the Hebrew line.
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
// Outside [[ ]], a number with its unit ("4.5 Ω", "0.5 A", "1.5 V") is kept together too.
const unitRun = /\d+(?:\.\d+)?(?: [×+−] \d+(?:\.\d+)?)*(?: = \d+(?:\.\d+)?)? ?(?:Ω|A|V)(?![A-Za-z])/g;
export const rich = (t) => String(t).split(/(\[\[.+?\]\])/).map((part) => {
	const m = part.match(/^\[\[(.+)\]\]$/);
	if (m) return `<span class="m">${esc(m[1])}</span>`;
	return esc(part).replace(unitRun, (u) => `<span class="m">${u}</span>`);
}).join('');

// ---- The table and the parts ------------------------------------------------------------------------
const Y = 0.3; // the wires' height above the table
let elec, elecN = 0, path = null, sPos = [], atomsG, gateRing, pushG, coilHot, slider, sliderX = 0, ammeter, needle, needleA = -50, lampG, lampLight, bulb, cellsM = [], switchLever, switchClosedA = 0, labels = {}, wiresG, insetCam = null;
const VIEWS = {
	all: [[0, 8.4, 10.6], [0, 0.2, 0.7]],
	wire: [[-2.4, 2.0, 2.4], [-4, 0.3, 0.2]],
	gate: [[6.2, 2.2, 0.6], [4, 0.3, -1.2]],
	ammeter: [[4.9, 1.4, 3.4], [4.8, 0.9, 0]],
	battery: [[0.2, 2.8, 1.6], [0, 0.4, -2]],
	rheo: [[0, 3.4, 7.8], [0, 0.7, 2.6]],
	coil: [[-1.6, 1.5, 4.6], [-1.6, 0.6, 2.6]],
};
function build() {
	const {scene} = S;
	K.table({w: 16, d: 11, color: '#7a5634'});
	// battery holder and three cells (− on the left, + on the right)
	const holder = new THREE.Mesh(K.roundGeo(3.9, 0.3, 0.9, 0.06), new THREE.MeshStandardMaterial({color: 0x2f5fd0, roughness: 0.6}));
	holder.position.set(0, 0.15, -2); holder.castShadow = true; scene.add(holder);
	for (let i = 0; i < 3; i++) {
		const g = new THREE.Group();
		const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.1, 28), new THREE.MeshStandardMaterial({color: 0xd9dde6, metalness: 0.6, roughness: 0.3}));
		body.rotation.z = Math.PI / 2; g.add(body);
		const band = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.5, 28), new THREE.MeshStandardMaterial({color: 0x141a3a, roughness: 0.5}));
		band.rotation.z = Math.PI / 2; band.position.x = -0.15; g.add(band);
		const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 16), new THREE.MeshStandardMaterial({color: 0xc0c4cc, metalness: 0.8}));
		tip.rotation.z = Math.PI / 2; tip.position.x = 0.6; g.add(tip);
		const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3), new THREE.MeshBasicMaterial({map: S.textTexture([['\u202A1.5 V\u202C', 110, 64, 900, '#FFC928']], {w: 256, h: 128, bg: '#141a3a', fg: '#fff'})}));
		lbl.position.set(-0.15, 0, 0.306); g.add(lbl);
		g.position.set(-1.2 + i * 1.2, 0.6, -2); g.traverse((m) => { m.castShadow = true; });
		scene.add(g); cellsM.push(g);
	}
	for (const [x, t, col] of [[-1.95, '−', '#B06CFF'], [1.95, '+', '#FFB547']]) {
		const term = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 16), new THREE.MeshStandardMaterial({color: col === '#FFB547' ? 0xd2553a : 0x222633, roughness: 0.4}));
		term.position.set(x, 0.35, -2); scene.add(term);
		S.label(`<b>${t}</b>`, [x, 1.05, -2], {cls: 'kn'});
	}
	// the switch (a knife switch on the left side)
	const base = new THREE.Mesh(K.roundGeo(0.9, 0.12, 1.2, 0.04), new THREE.MeshStandardMaterial({color: 0x2f5fd0, roughness: 0.6}));
	base.position.set(-4, 0.06, -0.8); scene.add(base);
	switchLever = new THREE.Group();
	const lev = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 1.0), new THREE.MeshStandardMaterial({color: 0xc9ced8, metalness: 0.8, roughness: 0.25}));
	lev.position.z = 0.5; switchLever.add(lev);
	const knob = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshStandardMaterial({color: 0x141a3a}));
	knob.position.set(0, 0.06, 1.0); switchLever.add(knob);
	switchLever.position.set(-4, 0.3, -1.3); scene.add(switchLever);
	// the variable resistor: blue base, yellow end blocks, a ceramic tube with a copper coil, a rail and a slider
	const rb = new THREE.Mesh(K.roundGeo(6.4, 0.16, 1.0, 0.05), new THREE.MeshStandardMaterial({color: 0x2f5fd0, roughness: 0.6}));
	rb.position.set(0, 0.08, 2.6); scene.add(rb);
	for (const x of [-3.0, 3.0]) { const e = new THREE.Mesh(K.roundGeo(0.36, 1.3, 0.9, 0.05), new THREE.MeshStandardMaterial({color: 0xFFC928, roughness: 0.5})); e.position.set(x, 0.65, 2.6); e.castShadow = true; scene.add(e); }
	const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 5.6, 28), new THREE.MeshStandardMaterial({color: 0xf2e6c8, roughness: 0.8}));
	tube.rotation.z = Math.PI / 2; tube.position.set(0, 0.6, 2.6); scene.add(tube);
	const turns = 64, L = 5.0;
	class Helix extends THREE.Curve { getPoint(t) { const a = t * turns * Math.PI * 2; return new THREE.Vector3(-L / 2 + t * L, 0.6 + 0.31 * Math.cos(a), 2.6 + 0.31 * Math.sin(a)); } }
	const coil = new THREE.Mesh(new THREE.TubeGeometry(new Helix(), turns * 24, 0.028, 6, false), new THREE.MeshStandardMaterial({color: 0xb87333, metalness: 0.7, roughness: 0.35}));
	scene.add(coil);
	coilHot = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 1, 28, 1, true), new THREE.MeshBasicMaterial({color: 0xFFC928, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide}));
	coilHot.rotation.z = Math.PI / 2; scene.add(coilHot);
	scene.add(K.bar([-2.9, 1.2, 2.6], [2.9, 1.2, 2.6], 0xc9ced8, 0.05));
	slider = new THREE.Group();
	const sb = new THREE.Mesh(K.roundGeo(0.36, 0.26, 0.5, 0.05), new THREE.MeshStandardMaterial({color: 0x141a3a, roughness: 0.4}));
	sb.position.y = 1.2; slider.add(sb);
	slider.add(K.bar([0, 1.1, 0], [0, 0.88, 0], 0xc9ced8, 0.035));
	slider.position.z = 2.6; scene.add(slider);
	// the ammeter: a box with a printed scale (0–1 A, a tick every 0.05 A) and a needle
	ammeter = new THREE.Group();
	const box = new THREE.Mesh(K.roundGeo(1.6, 1.3, 0.5, 0.08), new THREE.MeshStandardMaterial({color: 0x1b1f2e, roughness: 0.5}));
	ammeter.add(box);
	const face = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 1.07), new THREE.MeshBasicMaterial({map: scaleTexture()}));
	face.position.z = 0.256; ammeter.add(face);
	needle = new THREE.Group();
	const nd = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.62, 0.01), new THREE.MeshBasicMaterial({color: 0xd2553a}));
	nd.position.y = 0.31; needle.add(nd);
	const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 16), new THREE.MeshBasicMaterial({color: 0x141a3a})); hub.rotation.x = Math.PI / 2; needle.add(hub);
	needle.position.set(0, -0.35, 0.27); ammeter.add(needle);
	for (const x of [-0.45, 0.45]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 12), new THREE.MeshStandardMaterial({color: x < 0 ? 0x222633 : 0xd2553a})); t.position.set(x, -0.85, 0); ammeter.add(t); }
	scene.add(ammeter);
	// the lamp (only in the opening and the ending: the dimmer at home)
	lampG = new THREE.Group();
	const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.5, 20), new THREE.MeshStandardMaterial({color: 0x9aa3b8, metalness: 0.6, roughness: 0.3}));
	sock.position.y = 0.45; lampG.add(sock);
	bulb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 28, 20), new THREE.MeshStandardMaterial({color: 0xfff6d8, emissive: 0xffd27a, emissiveIntensity: 0, transparent: true, opacity: 0.9, roughness: 0.2}));
	bulb.position.y = 1.05; lampG.add(bulb);
	lampLight = new THREE.PointLight(0xffd27a, 0, 9); lampLight.position.y = 1.1; lampG.add(lampLight);
	lampG.position.set(4.6, 0, 0); scene.add(lampG);
	// the gate (a ring around the wire: "one point in the wire")
	gateRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 10, 40), new THREE.MeshBasicMaterial({color: 0x3DDC97, transparent: true, opacity: 0.9}));
	gateRing.position.set(4, Y, -1.2); gateRing.visible = false; scene.add(gateRing);
	// push arrows by the battery (the voltage pushes the electrons around)
	pushG = new THREE.Group(); scene.add(pushG);
	atomsG = new THREE.Group(); scene.add(atomsG);
	wiresG = new THREE.Group(); scene.add(wiresG);
	// electrons: one instanced mesh, placed along the loop every frame
	elecN = 150;
	elec = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshBasicMaterial({color: 0xFFE066}), elecN);
	elec.visible = false; scene.add(elec);
	for (let i = 0; i < elecN; i++) sPos.push(i / elecN);
	const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
	let gateT = 0;
	S.tick((dt) => {
		// the slider and the needle glide to where they should be (an ammeter needle has a little lag)
		sliderX += (xOf(C.f) - sliderX) * Math.min(1, dt * 8);
		slider.position.x = sliderX;
		const len = sliderX + 2.5; coilHot.scale.set(1, Math.max(0.01, len), 1); coilHot.position.set(-2.5 + len / 2, 0.6, 2.6);
		const target = -50 + 100 * Math.min(1.05, I() / PH.Imax);
		needleA += (target - needleA) * Math.min(1, dt * 5);
		needle.rotation.z = -needleA * Math.PI / 180;
		switchLever.rotation.x += ((C.closed ? 0 : -0.9) - switchLever.rotation.x) * Math.min(1, dt * 10);
		const glow = C.lamp ? Math.min(1, I() / PH.Imax) : 0;
		bulb.material.emissiveIntensity = glow * 2.2; lampLight.intensity = glow * 14;
		if (!path || !elec.visible) return;
		const v = C.flow ? 1.5 * I() : 0;
		let passed = false;
		for (let i = 0; i < elecN; i++) {
			const s0 = sPos[i];
			sPos[i] = (s0 + (v * dt) / path.L) % 1;
			if (gateRing.visible && crossed(s0, sPos[i], path.gateS)) passed = true;
			const at = path.at(sPos[i]);
			p.copy(at.p);
			if (C.atoms && at.coil) { p.y += Math.sin(performance.now() / 90 + i * 1.7) * 0.07; p.z += Math.cos(performance.now() / 110 + i) * 0.07; }
			sc.setScalar(at.hide ? 0 : 1);
			m4.compose(p, q, sc); elec.setMatrixAt(i, m4);
		}
		elec.instanceMatrix.needsUpdate = true;
		gateT = passed ? 1 : Math.max(0, gateT - dt * 4);
		gateRing.scale.setScalar(1 + gateT * 0.4); gateRing.material.color.set(gateT > 0.3 ? 0xFFE066 : 0x3DDC97);
		pushG.children.forEach((a, k) => { a.position.x = a.userData.x0 - ((performance.now() / 600 + k * 0.33) % 1) * 0.5; });
	});
	rebuild();
}
const crossed = (a, b, g) => (a <= b ? a < g && b >= g : a < g || b >= g);
const xOf = (f) => -2.5 + 5 * f;

// The scale on the ammeter face, drawn on a canvas.
function scaleTexture() {
	const c = document.createElement('canvas'); c.width = 768; c.height = 580;
	const g = c.getContext('2d');
	g.fillStyle = '#fbf8ef'; g.fillRect(0, 0, 768, 580);
	const px = 384, py = 516, r = 400; // pivot (matches the needle's position on the 1.42 × 1.07 face)
	g.strokeStyle = '#141a3a'; g.fillStyle = '#141a3a'; g.textAlign = 'center'; g.textBaseline = 'middle';
	for (let k = 0; k <= 20; k++) {
		const a = (-50 + 5 * k) * Math.PI / 180, major = k % 2 === 0, len = k % 4 === 0 ? 46 : major ? 32 : 20;
		g.lineWidth = major ? 5 : 3;
		g.beginPath(); g.moveTo(px + r * Math.sin(a), py - r * Math.cos(a)); g.lineTo(px + (r - len) * Math.sin(a), py - (r - len) * Math.cos(a)); g.stroke();
		if (major) { g.font = `900 ${k % 4 === 0 ? 40 : 30}px Heebo, Arial`; g.fillText(String(k / 20).replace(/^0(?=\.)/, '0'), px + (r + 34) * Math.sin(a), py - (r + 34) * Math.cos(a)); }
	}
	g.lineWidth = 4; g.beginPath(); g.arc(px, py, r, (-90 - 50) * Math.PI / 180, (-90 + 50) * Math.PI / 180); g.stroke();
	g.font = '900 110px Heebo, Arial'; g.fillText('A', px, 330);
	g.font = '700 30px Heebo, Arial'; g.fillStyle = '#5b5f8a'; g.fillText('אמפר', px, 410);
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// The loop, as a list of points the electrons travel (from the − terminal around to +, then through the cells).
function loopPoints() {
	const xs = xOf(C.f), amAt = C.lamp ? 'A' : C.at;
	const P = [
		[-1.95, Y, -2, 'w'], [-4, Y, -2, 'w'],
		[-4, Y, amAt === 'B' ? 0.6 : 0.8, 'w'], [-4, Y, 2.6, 'w'], [-3.0, Y, 2.6, 'w'],
		[-2.5, 0.6, 2.6, 'coil'], [xs, 0.6, 2.6, 'up'], [xs, 1.2, 2.6, 'rail'], [2.9, 1.2, 2.6, 'w'], [3.0, Y, 2.6, 'w'],
		[4, Y, 2.6, 'w'], [4, Y, -2, 'w'], [1.95, Y, -2, 'w'], [-1.95, Y, -2, 'cell'],
	];
	return P;
}
function rebuild() {
	const P = loopPoints().map(([x, y, z, k]) => ({v: new THREE.Vector3(x, y, z), k}));
	const segs = []; let L = 0;
	for (let i = 0; i < P.length - 1; i++) { const d = P[i].v.distanceTo(P[i + 1].v); segs.push({a: P[i].v, b: P[i + 1].v, k: P[i + 1].k, s0: L, d}); L += d; }
	const at = (u) => {
		const s = u * L; let g = segs[segs.length - 1];
		for (const x of segs) if (s <= x.s0 + x.d) { g = x; break; }
		const k = g.d ? (s - g.s0) / g.d : 0;
		return {p: new THREE.Vector3().lerpVectors(g.a, g.b, k), coil: g.k === 'up' || g.k === 'coil', hide: g.k === 'cell'};
	};
	// the gate on the right side, at z = −1.2
	let gateS = 0; for (const x of segs) if (x.a.x === 4 && x.b.x === 4 && x.a.z > x.b.z) gateS = (x.s0 + (x.a.z - -1.2)) / L;
	path = {L, at, gateS};
	// wires: translucent tubes on the wire segments
	wiresG.clear();
	const mat = new THREE.MeshStandardMaterial({color: 0x7f9cff, transparent: true, opacity: 0.55, roughness: 0.2, depthWrite: false});
	for (const x of segs) if (x.k === 'w' && x.d > 0.01) {
		const m = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, x.d, 12, 1, true), mat);
		m.position.copy(x.a).add(x.b).multiplyScalar(0.5);
		m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), x.b.clone().sub(x.a).normalize());
		wiresG.add(m);
	}
	// the ammeter (or the lamp) where the circuit puts it
	const amB = !C.lamp && C.at === 'B';
	ammeter.visible = !C.lamp; lampG.visible = C.lamp;
	ammeter.position.set(amB ? -4.85 : 4.85, 0.95, amB ? 1.5 : 0);
	ammeter.rotation.y = amB ? 0.35 : -0.35;
	VIEWS.ammeter = amB ? [[-4.3, 1.4, 4.6], [-4.7, 0.9, 1.5]] : [[4.9, 1.4, 3.4], [4.8, 0.9, 0]];
	cellsM.forEach((c, i) => { c.visible = i >= 3 - C.cells; });
	placeLabels();
	if (insetCam) aimInset();
}
function placeLabels() {
	Object.values(labels).forEach((l) => l.remove()); labels = {};
	if (C.names) {
		labels.bat = S.label(`${C.cells === 1 ? 'סוללה' : `${C.cells} סוללות`} · <span class="num">${V()} V</span>`, [0, 1.35, -2], {cls: 'cx'});
		labels.sw = S.label('מתג', [-4, 0.9, -0.8], {cls: 'cx'});
		labels.rh = S.label('נגד משתנה', [0, 2.05, 2.6], {cls: 'cx'});
		if (!C.lamp) labels.am = S.label('מד זרם', [ammeter.position.x, 1.95, ammeter.position.z], {cls: 'cx'});
	}
	if (C.lab || C.names) labels.R = S.label(`<span class="num">R = ${fmt(R())} Ω</span>`, [xOf(C.f), 1.7, 2.6], {cls: 'kn'});
	if (C.lab) [0.25, 0.5, 0.75, 1].forEach((f) => { labels['t' + f] = S.label({0.25: '¼', 0.5: '½', 0.75: '¾', 1: '1'}[f], [xOf(f), 0.25, 3.25], {cls: 'kn'}); });
	if (C.gate) labels.gate = S.label('נקודה אחת בתיל', [4, 1.0, -1.2], {cls: 'cx'});
}
export const fmt = (x) => (Math.round(x * 100) / 100).toString();

// ---- Commands -------------------------------------------------------------------------------------
export async function circuit(o = {}) {
	Object.assign(C, {cells: 3, f: 0.5, closed: false, lamp: false, at: 'A', flow: false, atoms: false, push: false, gate: false, names: false}, o);
	elec.visible = C.electrons || C.lamp || C.lab || C.flow;
	gateRing.visible = false; atomsG.clear(); pushG.clear();
	rebuild();
}
export function setSlider(f) { C.f = f; rebuild(); }
export function setClosed(on) { C.closed = on; }
export function setAmmeter(at) { C.at = at; rebuild(); }
export function lab(on) { C.lab = on; C.electrons = on; elec.visible = on || C.flow; C.flow = on; placeLabels(); }
export function view(name, sec = 1.4) { const v = VIEWS[name]; return S.look(v[0], v[1], sec); }
function atoms(on) {
	C.atoms = on; atomsG.clear();
	if (!on) return;
	const m = new THREE.MeshStandardMaterial({color: 0x9aa3b8, roughness: 0.4, metalness: 0.3});
	const g = new THREE.SphereGeometry(0.07, 10, 8);
	for (let x = -2.4; x < xOf(C.f); x += 0.22) for (const [dy, dz] of [[0.12, 0], [-0.12, 0], [0, 0.12], [0, -0.12]]) { const a = new THREE.Mesh(g, m); a.position.set(x + (dz ? 0.11 : 0), 0.6 + dy, 2.6 + dz); atomsG.add(a); }
}
function push(on) {
	C.push = on; pushG.clear();
	if (!on) return;
	for (let k = 0; k < C.cells; k++) { const a = K.arrow([0, 0, 0], [-0.7, 0, 0], 0xFFC928, 0.05); a.userData.x0 = -2.2 - k * 0.15; a.position.set(a.userData.x0, 0.95 + k * 0.22, -2); pushG.add(a); }
}
export function tag(text) { tagEl.textContent = text; tagEl.classList.toggle('on', !!text); }
export function card(c) {
	if (c) cardEl.innerHTML = `<div class="kick">${esc(c.kick ?? '')}</div>${c.pre ? `<div class="pre">${rich(c.pre)}</div>` : ''}${c.main ? `<div class="main">${rich(c.main)}</div>` : ''}${c.list ? `<ol>${c.list.map((x) => `<li>${rich(x)}</li>`).join('')}</ol>` : ''}${c.post ? `<div class="post">${rich(c.post)}</div>` : ''}`;
	cardEl.classList.toggle('on', !!c);
}
// The clean board: black on white, a title and lines that appear one by one.
export function board(b) {
	if (!b) { boardEl.classList.remove('on'); return; }
	boardEl.innerHTML = `<h3>${rich(b.title)}</h3><div class="ls">${(b.lines ?? []).map((l) => `<p>${rich(l)}</p>`).join('')}</div>`;
	boardEl.classList.add('on');
}
export function line(t) { const p = document.createElement('p'); p.innerHTML = rich(t); p.className = 'new'; boardEl.querySelector('.ls')?.append(p); requestAnimationFrame(() => p.classList.remove('new')); }
// A close-up window on the ammeter's face (during the experiment, the needle must be easy to read).
function aimInset() {
	const f = new THREE.Vector3(0, 0, 2.5).applyAxisAngle(new THREE.Vector3(0, 1, 0), ammeter.rotation.y).add(ammeter.position);
	insetCam.position.copy(f); insetCam.lookAt(ammeter.position.x, ammeter.position.y + 0.02, ammeter.position.z);
}
export function inset(on) {
	if (!on) { S.insetOff(); insetCam = null; return; }
	insetCam = new THREE.PerspectiveCamera(34, 1, 0.05, 50);
	aimInset();
	S.inset(insetCam, {title: 'מד הזרם מקרוב', size: 0.5, top: 8});
}
export function clearAll() { tag(''); card(null); board(null); }
export async function run(cmd) {
	const [name, arg] = cmd;
	switch (name) {
		case 'circuit': return circuit(arg);
		case 'view': return view(arg);
		case 'flow': C.flow = arg; elec.visible = arg || C.electrons; return;
		case 'electrons': C.electrons = arg; elec.visible = arg || C.flow; return;
		case 'close': C.closed = true; return wait(0.4);
		case 'open': C.closed = false; return;
		case 'slider': C.f = arg; rebuild(); return wait(1.6);
		case 'cells': C.cells = arg; rebuild(); if (C.push) push(true); return wait(1.2);
		case 'gate': C.gate = arg; gateRing.visible = arg; placeLabels(); return;
		case 'atoms': return atoms(arg);
		case 'push': return push(arg);
		case 'names': C.names = arg; placeLabels(); return;
		case 'tag': return tag(arg);
		case 'card': return card(arg);
		case 'uncard': return card(null);
		case 'board': return board(arg);
		case 'line': line(arg); return wait(0.3);
		case 'unboard': return board(null);
	}
}
