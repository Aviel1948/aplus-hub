// The 3D force stage of lesson 13: an ice rink, a crate (or a bag held up), children pulling ropes,
// and force arrows to scale (U scene units per newton, the same for every arrow in a scene).
// Moves the lesson shows: chain (same side, head to tail), cancel (opposite sides overlap and cancel),
// net (green), move (the body moves as the net force says). Built on stage3d.js / kit3d.js (the
// center lessons' engine). The API is what main.js and content.js call.
import {makeStage} from './stage3d.js?v=2612-1826';
import {makeKit} from './kit3d.js?v=2612-1826';

export const COL = {'+': 0xFFB547, '-': 0xB06CFF, net: 0x3DDC97};
const CLS = {'+': 'pl', '-': 'mi', net: 'nt'};
export const sum = (a) => a.reduce((x, y) => x + y, 0);
export function netOf(p, m) { const d = sum(p) - sum(m); return {N: Math.abs(d), side: d > 0 ? '+' : d < 0 ? '-' : '0'}; }
export const sideWord = (side, axis = 'x') => side === '0' ? 'אין כיוון' : axis === 'y' ? (side === '+' ? 'למעלה' : 'למטה') : (side === '+' ? 'ימינה' : 'שמאלה');
const round = (x) => Math.round(x * 10) / 10;
const nN = (x) => `<span class="num">${round(x)} N</span>`;

let S, K, THREE, tagEl, cardEl, stepEl, world, fixed;
let gen = 0, abortRes = null, abortP = new Promise((r) => { abortRes = r; });
let SC = null; // the scene now: {axis, U, arrows, net, body, extras}
const KIDS = [['#FF8A5B', '#5b3a22'], ['#4FB6FF', '#2a1a0e'], ['#FFD54A', '#7a4a1e'], ['#9BE07A', '#1d1d1d'], ['#F49AC1', '#4a2a10']];

export function init(root, {fast = false} = {}) {
	S = makeStage(root);
	THREE = S.THREE; S.fast = fast;
	K = makeKit(S);
	S.gradient('#5d86c4', '#1a2f6e');
	buildRink();
	fixed = new THREE.Group(); S.scene.add(fixed);
	world = new THREE.Group(); S.scene.add(world);
	tagEl = div('stage-tag', root);
	stepEl = div('stage-steps', root);
	stepEl.innerHTML = ['מחברים כל צד לבד', 'חזק פחות חלש', 'הכיוון: לצד החזק'].map((t, i) => `<span data-i="${i + 1}"><b>${i + 1}</b>${t}</span>`).join('');
	cardEl = div('stage-card', root);
	S.setView([0, 3.2, 11], [0, 0.8, 0]);
	window.__stage = S;
}
const div = (c, root) => { const d = document.createElement('div'); d.className = c; root.appendChild(d); return d; };
// The pieces the 3D station (js/station.js) builds its films from.
export const parts = () => ({S, K, THREE, world, fixed, crate, kid, KIDS, ice: S.scene.getObjectByName('ice')});
export function abort() { gen++; abortRes(); abortP = new Promise((r) => { abortRes = r; }); }
const anim = (sec, fn, opts) => Promise.race([S.anim(sec, fn, opts), abortP.then(() => fn(1))]);
const wait = (sec) => Promise.race([S.wait(sec), abortP]);
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

// ---- The rink (built once) -------------------------------------------------------------------------
function buildRink() {
	const {scene} = S;
	// ice: a cool gradient with skate scratches, drawn on a canvas
	const c = document.createElement('canvas'); c.width = c.height = 1024;
	const g = c.getContext('2d');
	const gr = g.createRadialGradient(512, 512, 60, 512, 512, 720); gr.addColorStop(0, '#f4fbff'); gr.addColorStop(1, '#c9e2f5');
	g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
	let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
	for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(150,185,215,${0.08 + rnd() * 0.15})`; g.lineWidth = 0.6 + rnd() * 1.4; g.beginPath(); const x = rnd() * 1024, y = rnd() * 1024, a = rnd() * Math.PI; g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 60, y + Math.sin(a) * 30, x + Math.cos(a) * 140, y + Math.sin(a) * 50); g.stroke(); }
	// the rink's lines: a blue centre line and a circle
	g.strokeStyle = 'rgba(70,120,220,.55)'; g.lineWidth = 10; g.beginPath(); g.moveTo(512, 0); g.lineTo(512, 1024); g.stroke();
	g.strokeStyle = 'rgba(70,120,220,.35)'; g.lineWidth = 6; g.beginPath(); g.arc(512, 512, 150, 0, Math.PI * 2); g.stroke();
	const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
	const ice = new THREE.Mesh(new THREE.PlaneGeometry(48, 30), new THREE.MeshStandardMaterial({map: tex, roughness: 0.12, metalness: 0.05}));
	ice.rotation.x = -Math.PI / 2; ice.receiveShadow = true; ice.name = 'ice'; scene.add(ice);
	// boards around the rink, with the A⁺-Hub sign and a "physics" graffiti
	const boardMat = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.5});
	const back = new THREE.Mesh(K.roundGeo(48, 1.1, 0.3, 0.1), boardMat); back.position.set(0, 0.55, -9); back.castShadow = true; scene.add(back);
	const stripe = new THREE.Mesh(new THREE.BoxGeometry(48, 0.14, 0.32), new THREE.MeshStandardMaterial({color: 0x2f5fd0})); stripe.position.set(0, 1.0, -9); scene.add(stripe);
	const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshStandardMaterial({map: S.textTexture([['A⁺-Hub', 150, 120, 900, '#FFC928'], ['מרכז למתמטיקה ופיזיקה', 44, 214, 700, '#ffffff']], {w: 1024, h: 256, bg: '#1b2a80', fg: '#fff'}), roughness: 0.6}));
	sign.position.set(-5.5, 2.4, -9.2); scene.add(sign);
	const graf = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshStandardMaterial({map: S.textTexture([['F = F₁ − F₂', 120, 128, 900, '#3DDC97']], {w: 1024, h: 256, bg: '#141a3a', fg: '#fff'}), roughness: 0.6}));
	graf.position.set(5.5, 2.4, -9.2); scene.add(graf);
	for (const x of [-11, -3, 3, 11]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 8), new THREE.MeshStandardMaterial({color: 0x8a96b8})); p.position.set(x, 1.6, -9.2); scene.add(p); }
	// soft snow flakes drifting (decor)
	const n = 160, pos = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) { pos[i * 3] = (rnd() - 0.5) * 40; pos[i * 3 + 1] = rnd() * 12; pos[i * 3 + 2] = -10 + rnd() * 14; }
	const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	const snow = new THREE.Points(pg, new THREE.PointsMaterial({color: 0xffffff, size: 0.07, transparent: true, opacity: 0.8}));
	scene.add(snow);
	S.tick((dt) => { const a = pg.attributes.position.array; for (let i = 1; i < a.length; i += 3) { a[i] -= dt * 0.35; if (a[i] < 0) a[i] = 12; } pg.attributes.position.needsUpdate = true; });
}

// ---- Bodies and people -----------------------------------------------------------------------------
function crate() {
	const m = new THREE.Mesh(K.roundGeo(1.4, 1.4, 1.4, 0.08), new THREE.MeshStandardMaterial({map: S.woodTexture('#9a6a3a', 1), roughness: 0.7}));
	m.position.y = 0.7; m.castShadow = true; m.receiveShadow = true;
	const g = new THREE.Group(); g.add(m);
	for (const s of [-1, 1]) { const band = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.14, 1.44), new THREE.MeshStandardMaterial({color: 0x5a3a1c, roughness: 0.6})); band.position.y = 0.7 + s * 0.48; g.add(band); }
	return g;
}
function bag() {
	const g = new THREE.Group();
	const b = new THREE.Mesh(K.roundGeo(1.3, 1.1, 0.7, 0.22), new THREE.MeshStandardMaterial({color: 0x2f6f9e, roughness: 0.55}));
	b.castShadow = true; g.add(b);
	const pocket = new THREE.Mesh(K.roundGeo(0.8, 0.45, 0.1, 0.08), new THREE.MeshStandardMaterial({color: 0x3f86bd, roughness: 0.6})); pocket.position.set(0, -0.15, 0.36); g.add(pocket);
	const handle = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 10, 24, Math.PI), new THREE.MeshStandardMaterial({color: 0x6b4423, roughness: 0.5})); handle.position.y = 0.55; g.add(handle);
	return g;
}
// A child: legs, body, head, hair; leaning back away from the crate, hands on the rope at y≈0.75.
function kid(dir, colors) {
	const [shirt, hair] = colors;
	const g = new THREE.Group();
	const skin = new THREE.MeshStandardMaterial({color: 0xf2c9a0, roughness: 0.7});
	const cloth = new THREE.MeshStandardMaterial({color: new THREE.Color(shirt), roughness: 0.65});
	const pants = new THREE.MeshStandardMaterial({color: 0x2b3a67, roughness: 0.7});
	const lean = new THREE.Group(); g.add(lean);
	for (const z of [-0.16, 0.16]) { const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.6, 4, 10), pants); leg.position.set(dir * 0.12, 0.4, z); leg.rotation.z = dir * 0.25; leg.castShadow = true; g.add(leg); }
	const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.55, 6, 14), cloth); body.position.y = 1.15; body.castShadow = true; lean.add(body);
	const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 16), skin); head.position.y = 1.78; head.castShadow = true; lean.add(head);
	const hr = new THREE.Mesh(new THREE.SphereGeometry(0.265, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({color: new THREE.Color(hair), roughness: 0.8})); hr.position.y = 1.8; hr.rotation.z = dir * 0.3; lean.add(hr);
	for (const z of [-0.2, 0.2]) { const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.5, 4, 8), cloth); arm.position.set(-dir * 0.3, 1.05, z * 0.7); arm.rotation.z = dir * 1.25; arm.castShadow = true; lean.add(arm); }
	lean.rotation.z = dir * 0.32; lean.position.x = dir * 0.15;
	return g;
}

// ---- Arrows --------------------------------------------------------------------------------------
// An arrow: tail at t newtons along the axis from the body's centre, F newtons long toward side,
// offset o units across the axis. Bar and head are rescaled, never rebuilt.
function makeArrow(a) {
	const col = a.color ?? COL[a.side];
	const mat = new THREE.MeshStandardMaterial({color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.4, transparent: true});
	const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1, 14), mat);
	const head = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.42, 20), mat);
	bar.castShadow = head.castShadow = true;
	a.g = new THREE.Group(); a.g.add(bar, head); a.bar = bar; a.head = head; a.mat = mat;
	(a.parent ?? world).add(a.g);
	a.L = a.label === '' ? null : S.label('', [0, 0, 0], {cls: `plain al ${CLS[a.color ? 'net' : a.side]}`});
	drawArrow(a);
	return a;
}
function along(v) { return SC.axis === 'y' ? new THREE.Vector3(0, v, 0) : new THREE.Vector3(v, 0, 0); }
function across(o) { return SC.axis === 'y' ? new THREE.Vector3(o, 0, 0) : new THREE.Vector3(0, o, 0); }
function drawArrow(a) {
	const dir = a.side === '-' ? -1 : 1, U = SC.U;
	const base = SC.c.clone().add(across(a.o));
	const p1 = base.clone().add(along(a.t * U)), len = Math.max(0.0001, a.F * U);
	const p2 = p1.clone().add(along(dir * len));
	const ax = along(dir).normalize(), hl = Math.min(0.42, len * 0.6);
	a.head.scale.setScalar(hl / 0.42);
	a.bar.scale.set(1, Math.max(0.0001, len - hl), 1);
	a.bar.position.copy(p1).addScaledVector(ax, (len - hl) / 2);
	a.bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ax);
	a.head.position.copy(p2).addScaledVector(ax, -hl / 2);
	a.head.quaternion.copy(a.bar.quaternion);
	a.g.visible = a.F > 0.01;
	a.mat.opacity = a.op ?? 1;
	if (a.L) {
		const mid = p1.clone().add(p2).multiplyScalar(0.5);
		if (SC.axis === 'x') {
			// the label sits just past the arrow's tip, on the arrow's own line: never on the crate
			mid.copy(p2).addScaledVector(ax, 0.55); mid.y += 0.02;
		} else mid.x += a.o < 0 ? -0.75 : 0.75;
		a.L.pos.copy(mid);
		a.L.set(a.label ?? (a.unknown ? '<span class="num">F = ?</span>' : nN(a.F)));
		a.L.el.style.opacity = a.F > 0.01 ? (a.op ?? 1) : 0;
	}
}
function removeArrow(a) { a.g.parent?.remove(a.g); a.L?.remove(); }

// ---- Scene ---------------------------------------------------------------------------------------
// opts: {axis, forces: [{side, F, who?, unknown?}], net?: {side, F}, grid?, hidden?, kids?}
export async function scene(opts) {
	gen++;
	const axis = opts.axis ?? 'x';
	K.clear();
	for (const o of [...world.children]) world.remove(o);
	for (const o of [...fixed.children]) fixed.remove(o);
	world.position.set(0, 0, 0);
	const side = (s) => opts.forces.filter((f) => f.side === s);
	const maxSide = Math.max(1, sum(side('+').map((f) => f.F)), sum(side('-').map((f) => f.F)), opts.net?.F ?? 0);
	const kids = opts.kids ?? axis === 'x';
	const U = axis === 'y' ? Math.min(0.3, 2.6 / maxSide) : Math.min(kids ? 0.42 : 0.55, 3.8 / maxSide);
	SC = {axis, U, arrows: [], net: null, c: axis === 'y' ? new THREE.Vector3(0, 2.9, 0.75) : new THREE.Vector3(0, 0.75, 0.98)};
	if (axis === 'y') {
		const b = bag(); b.position.set(0, 2.9, 0); world.add(b);
		const hand = side('+').find((f) => f.who && /יד/.test(f.who));
		if (hand) { const fist = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), new THREE.MeshStandardMaterial({color: 0xf2c9a0, roughness: 0.7})); fist.position.set(0, 3.78, 0); world.add(fist); const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 1.6, 4, 10), new THREE.MeshStandardMaterial({color: 0xf2c9a0, roughness: 0.7})); arm.position.set(0.18, 4.6, 0); arm.rotation.z = -0.2; world.add(arm); }
	} else {
		world.add(crate());
		if (opts.grid) {
			const n = Math.ceil(5.4 / U);
			const gr = K.flatGrid(2 * n, 1, U, [-n * U, 1.5], {fill: 0x6f8fd8, line: 0xffffff, opacity: 0.25, y: 0.012});
			fixed.add(gr);
			fixed.add(K.bar([0, 0.02, 1.45], [0, 0.02, 1.55 + U], 0xffffff, 0.035));
		}
	}
	// children and ropes
	let far = {'+': 0, '-': 0};
	if (kids) for (const s of ['+', '-']) {
		const fs = side(s), dir = s === '+' ? 1 : -1;
		fs.forEach((f, k) => {
			if (!f.who) return;
			const x = dir * (Math.max(maxSide * U, 1.2) + 1.3 + k * 1.15);
			const kd = kid(dir, KIDS[(s === '+' ? 0 : 2) + k]); kd.position.set(x, 0, 0); world.add(kd);
			K.kept.push(S.label(`<b>${f.who}</b>`, [x, 2.45, 0], {cls: 'plain kn'}));
			far[s] = Math.max(far[s], Math.abs(x));
		});
		if (far[s]) world.add(K.bar([dir * 0.7, 0.85, 0], [dir * (far[s] + 0.2), 0.95, 0], 0xd9c7a0, 0.045));
	}
	// every arrow has its own lane when there are more than two (they never cross or hide)
	const all = opts.forces.length, lanes = axis === 'x' && all > 2;
	let lane = 0;
	for (const s of ['+', '-']) {
		const fs = side(s);
		fs.forEach((f, k) => {
			const o = lanes ? ((all - 1) / 2 - lane++) * 0.4 : (k - (fs.length - 1) / 2) * (axis === 'y' ? 0.55 : 0.36);
			SC.arrows.push(makeArrow({side: s, F: f.F, t: 0, o, unknown: f.unknown, op: opts.hidden ? 0 : 1, label: axis === 'y' && f.who ? `${f.unknown ? '<span class="num">F</span>' : nN(f.F)} <small>${f.who}</small>` : undefined}));
		});
	}
	if (opts.net) setNet(opts.net.side, opts.net.F);
	// camera: everything that matters fits, seen a little from above
	const half = axis === 'y' ? 3.2 : Math.max(far['+'], far['-'], maxSide * U + 0.6, 2.2) + 0.9;
	const aspect = S.camera.aspect || 1.78;
	const d = axis === 'y' ? 10.5 : Math.max(7, half / (Math.tan(20 * Math.PI / 180) * Math.min(aspect, 2)) * 1.05);
	const to = axis === 'y' ? [[1.2, 3.4, d], [0, 2.9, 0]] : [[d * 0.08, d * 0.33, d], [0, 0.9, 0]];
	if (opts.cam === 'sweep' && !S.fast) { S.setView([-d * 0.7, d * 0.55, d * 0.55], to[1]); await S.look(...to, 2.6); }
	else await S.look(...to, SC.first ? 0.9 : 0.01);
	SC.first = true;
}
function setNet(side, F) {
	const a = makeArrow({side, F, t: 0, o: 0, color: COL.net});
	SC.net = a; return a;
}
async function pulse(a) {
	const e0 = a.mat.emissiveIntensity;
	await anim(0.7, (k) => { a.mat.emissiveIntensity = e0 + Math.sin(k * Math.PI) * 0.9; });
	a.mat.emissiveIntensity = e0;
}
export async function show() {
	for (const a of SC.arrows) { await anim(0.5, (k) => { a.op = k; drawArrow(a); }); await wait(0.25); }
}
export async function chain(side) {
	const as = SC.arrows.filter((a) => a.side === side);
	if (as.length < 2) return;
	let t = 0;
	for (const a of as) {
		const t0 = a.t, o0 = a.o, t1 = t;
		await anim(0.7, (k) => { const e = ease(k); a.t = t0 + (t1 - t0) * e; a.o = o0 * (1 - e); drawArrow(a); });
		t += a.F;
	}
	await wait(0.3);
	const F = sum(as.map((a) => a.F));
	as.slice(1).forEach(removeArrow);
	SC.arrows = SC.arrows.filter((a) => !as.slice(1).includes(a));
	const a0 = as[0]; Object.assign(a0, {F, t: 0, label: undefined, unknown: false}); drawArrow(a0);
	pulse(a0);
}
export function reveal() { for (const a of SC.arrows) if (a.unknown) { a.unknown = false; a.label = undefined; drawArrow(a); pulse(a); } }
let cancelState = null;
export async function cancel(phase) {
	if (phase === 1) {
		for (const s of ['+', '-']) if (SC.arrows.filter((a) => a.side === s).length > 1) await chain(s);
		const P = SC.arrows.find((a) => a.side === '+'), M = SC.arrows.find((a) => a.side === '-');
		if (!P || !M) return;
		const big = P.F >= M.F ? P : M, small = big === P ? M : P, dirBig = big.side === '+' ? 1 : -1;
		cancelState = {big, small, dirBig};
		if (SC.axis === 'y') S.clearLabels(), [big, small].forEach((a) => { a.L = S.label('', [0, 0, 0], {cls: `plain al ${CLS[a.side]}`}); a.label = undefined; drawArrow(a); });
		await anim(0.9, (k) => { const e = ease(k); small.t = dirBig * big.F * e; small.o = 0.2 * e; big.o = -0.2 * e; drawArrow(small); drawArrow(big); });
		return;
	}
	if (!cancelState) return;
	const {big, small, dirBig} = cancelState;
	if (phase === 2) {
		const a0 = dirBig * big.F, a1 = dirBig * (big.F - small.F), U = SC.U;
		const lo = Math.min(a0, a1) * U, hi = Math.max(a0, a1) * U, len = Math.max(0.05, hi - lo);
		const geo = SC.axis === 'y' ? new THREE.BoxGeometry(1.0, len, 0.5) : new THREE.BoxGeometry(len, 1.0, 0.5);
		const box = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({color: 0x1b2a80, transparent: true, opacity: 0, depthWrite: false}));
		const edge = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({color: 0xffffff, transparent: true, opacity: 0})); box.add(edge);
		box.position.copy(SC.c).add(along((lo + hi) / 2));
		world.add(box);
		const pos = box.position.clone().add(SC.axis === 'y' ? new THREE.Vector3(1.25, 0, 0) : new THREE.Vector3(0, 0.95, 0));
		const L = S.label('מתבטלים', pos, {cls: 'cx'});
		small.label = ''; small.L?.remove(); small.L = null;
		cancelState.mark = [box, L];
		await anim(0.5, (k) => { box.material.opacity = 0.4 * k; edge.material.opacity = k; L.el.style.opacity = k; });
		await wait(0.5);
		return;
	}
	if (phase === 3) {
		const left = big.F - small.F, F0 = big.F;
		const [box, L] = cancelState.mark;
		await anim(0.9, (k) => { const e = ease(k); small.op = 1 - e; big.F = F0 - (F0 - left) * e; big.o = -0.2 * (1 - e); box.material.opacity = 0.4 * (1 - e); box.children[0].material.opacity = 1 - e; L.el.style.opacity = 1 - e; drawArrow(small); drawArrow(big); });
		removeArrow(small); removeArrow(big); world.remove(box); L.remove();
		SC.arrows = SC.arrows.filter((a) => a !== small && a !== big);
		if (left > 0) {
			const n = setNet(big.side, left);
			// a short net arrow: the camera comes close, so it reads clearly
			if (left * SC.U < 1.6) { const c = SC.c; await S.look(SC.axis === 'y' ? [c.x + 0.8, c.y + 0.6, c.z + 5.2] : [c.x + (big.side === '+' ? 0.8 : -0.8), c.y + 1.6, c.z + 5.6], [c.x + (SC.axis === 'y' ? 0 : (big.side === '+' ? 0.6 : -0.6)), c.y + (SC.axis === 'y' ? 0.3 : 0), c.z], 1.1); }
			pulse(n);
		}
		else K.kept.push(S.label('השקול: <span class="num">0</span>', SC.c.clone().add(SC.axis === 'y' ? new THREE.Vector3(0, 1.3, 0) : new THREE.Vector3(0, 1.4, 0)), {cls: 'zero'}));
		cancelState = null;
	}
}
export async function net() {
	const ps = SC.arrows.filter((a) => a.side === '+'), ms = SC.arrows.filter((a) => a.side === '-');
	if (ps.length && ms.length) { await cancel(1); await cancel(2); return cancel(3); }
	const one = ps[0] ?? ms[0];
	if (!one) return;
	const a = setNet(one.side, one.F); removeArrow(one); SC.arrows = SC.arrows.filter((x) => x !== one);
	await pulse(a);
}
function currentNet() {
	if (SC.net) return {side: SC.net.side, F: SC.net.F};
	const p = sum(SC.arrows.filter((a) => a.side === '+').map((a) => a.F)), m = sum(SC.arrows.filter((a) => a.side === '-').map((a) => a.F));
	const d = p - m; return {side: d > 0 ? '+' : d < 0 ? '-' : '0', F: Math.abs(d)};
}
// The body, its children and its arrows move the way the net force says (accelerating: k²), the
// camera follows, then all is set back.
export async function move() {
	const n = currentNet();
	if (n.side === '0' || n.F === 0) {
		tag(SC.axis === 'y' ? 'השקול 0: התיק לא משנה את התנועה שלו' : 'השקול 0: הארגז נשאר במקום');
		const g = world.children[0], y0 = g.position.y;
		await anim(0.8, (k) => { g.position.y = y0 + Math.sin(k * Math.PI * 4) * 0.02; });
		await wait(0.8); return;
	}
	const dir = n.side === '+' ? 1 : -1, dist = Math.min(3.2, 0.8 + n.F * SC.U * 0.6);
	const cam0 = S.camera.position.clone(), tg0 = S.target.clone();
	const set = (d) => {
		if (SC.axis === 'y') world.position.y = d; else world.position.x = d;
		const off = SC.axis === 'y' ? new THREE.Vector3(0, d * 0.5, 0) : new THREE.Vector3(d * 0.5, 0, 0);
		S.camera.position.copy(cam0).add(off); S.target.copy(tg0).add(off); S.camera.lookAt(S.target);
	};
	await anim(1.8, (k) => set(dir * dist * k * k), {easing: (t) => t});
	await wait(0.6);
	await anim(0.9, (k) => set(dir * dist * (1 - ease(k))), {easing: (t) => t});
}
export function tag(text) { tagEl.textContent = text; tagEl.classList.toggle('on', !!text); }
export function step(i) {
	stepEl.classList.toggle('on', i > 0);
	for (const s of stepEl.children) { const k = +s.dataset.i; s.classList.toggle('now', k === i); s.classList.toggle('done', k < i); }
}
export function card(c) {
	cardEl.innerHTML = c ? `<div class="kick">${c.kick ?? ''}</div>${c.pre ? `<div class="pre">${c.pre}</div>` : ''}<div class="main">${c.main}</div>${c.post ? `<div class="post">${c.post}</div>` : ''}` : '';
	cardEl.classList.toggle('on', !!c);
}
export function clearAll() { tag(''); step(0); card(null); }
export async function run(cmd) {
	const [name, arg] = cmd;
	switch (name) {
		case 'scene': return scene(arg);
		case 'show': return show();
		case 'chain': return chain(arg);
		case 'cancel': return cancel(arg);
		case 'net': return net();
		case 'move': return move();
		case 'reveal': return reveal();
		case 'tag': return tag(arg);
		case 'step': return step(arg);
		case 'card': return card(arg);
		case 'uncard': return card(null);
	}
}
// A practice figure: the body and its forces, no children (the numbers are the data).
export function figure(item) {
	const forces = [...item.p.map((F) => ({side: '+', F})), ...item.m.map((F) => ({side: '-', F}))];
	// an unknown force is drawn at a neutral length, so its size cannot be measured
	for (const f of forces) if (f.F === null) { f.unknown = true; f.F = 6; }
	if (item.names) { forces.filter((f) => f.side === '+').forEach((f, i) => { f.who = item.names.p[i]; }); forces.filter((f) => f.side === '-').forEach((f, i) => { f.who = item.names.m[i]; }); }
	clearAll();
	return scene({axis: item.axis ?? 'x', forces, kids: false});
}
export async function solve() {
	for (const s of ['+', '-']) await chain(s);
	const ps = SC.arrows.filter((a) => a.side === '+'), ms = SC.arrows.filter((a) => a.side === '-');
	if (ps.length && ms.length) { await cancel(1); await cancel(2); await cancel(3); } else await net();
}
export async function stepShow(i) { if (i === 1) { await chain('+'); await chain('-'); } else if (i === 2) await solve(); }
