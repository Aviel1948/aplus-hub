// The 3D stage of lesson 27. A road with a ruler in metres (cars, a scooter, a robot, a child, a bus), four floors with
// less and less friction, a ball on a string, and a bus that brakes. Every place on the screen is computed from the
// motion itself (js/motion.js); each second leaves a dot on the ground, and the graphs above grow from the same numbers.
import {makeStage} from './stage3d.js?v=3012-s1';
import {makeKit} from './kit3d.js?v=3012-s1';
import {at, dur, cuts, num} from './motion.js?v=3012-s1';
import {graph, follow, frameOf} from './graph.js?v=3012-s1';

let S, K, THREE, world, tagEl, cardEl, gEl, clockEl, gen = 0, abortRes, abortP = new Promise((r) => { abortRes = r; }), SC = {}, onTime = null;
const W = 15; // the ground shown is W units wide
export const setTime = (f) => { onTime = f; };
// [[…]] is maths: left to right.
export const rich = (t) => String(t).replace(/((?:^|(?<=[\s(]))[א-ת]{1,2}-)?\[\[(.+?)\]\]([.,:?!]?)/g, (_, b = '', m, p) => `<span class="nb0">${b}<span class="m">${m}</span>${p}</span>`);
const anim = (sec, fn, o) => Promise.race([S.anim(sec, fn, o), abortP.then(() => {})]);
const line = {easing: (t) => t};
const wait = (sec) => Promise.race([S.wait(sec), abortP]);
export function abort() { gen++; abortRes(); abortP = new Promise((r) => { abortRes = r; }); }
const div = (c, root) => { const d = document.createElement('div'); d.className = c; root.appendChild(d); return d; };
const M = (color, o = {}) => new THREE.MeshStandardMaterial({color: new THREE.Color(color), roughness: 0.6, ...o});
const flat = (color, o = {}) => new THREE.MeshBasicMaterial({color: new THREE.Color(color), toneMapped: false, ...o});
const put = (g, geo, m, x, y, z, rot) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (rot) o.rotation.set(...rot); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
const box = (g, w, h, d, m, x, y, z, r = 0.12) => put(g, K.roundGeo(w, h, d, Math.min(w, h, d) * r * 2), m, x, y, z);

export function init(root, {fast = false} = {}) {
	S = makeStage(root); THREE = S.THREE; S.fast = fast; K = makeKit(S); S.gradient('#6fb7ee', '#d9efff'); S.hemi.intensity = 0.9;
	Object.assign(S.sun.shadow.camera, {left: -14, right: 14, top: 12, bottom: -12}); S.sun.shadow.camera.updateProjectionMatrix();
	world = new THREE.Group(); S.scene.add(world);
	gEl = div('stage-graphs', root); clockEl = div('stage-clock', root); tagEl = div('stage-tag', root); cardEl = div('stage-card', root);
	let t = 0; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => SC.frame?.(0.3), 120); }).observe(root); window.__stage = S; window.__sc = () => SC;
}
// ---- Camera: `w` units of the ground fill the width; with graphs above, the ground sits low in the picture --------------
let camN = 0;
async function frame({w = W + 1.6, h = 3.4, x = 0, y = 0.9, z = 0, low = 0, dir = [0, 0.36, 0.93]}, sec = 0.9) {
	const t = Math.tan(20 * Math.PI / 180), asp = S.camera.aspect || 1.78, d = Math.max(w / 2 / (t * asp), h / t, 6), my = ++camN;
	const T1 = new THREE.Vector3(x, y + low * d * t, z), p1 = T1.clone().add(new THREE.Vector3(...dir).normalize().multiplyScalar(d)), p0 = S.camera.position.clone(), t0 = S.target.clone();
	await S.anim(S.fast || !sec ? 0.001 : sec, (k) => { if (my !== camN) return; S.camera.position.lerpVectors(p0, p1, k); S.target.lerpVectors(t0, T1, k); S.camera.lookAt(S.target); });
}
function reset(sky = ['#6fb7ee', '#d9efff']) { gen++; K.clear(); world.clear(); S.gradient(...sky); gEl.innerHTML = ''; gEl.className = 'stage-graphs'; clockEl.classList.remove('on'); tag(''); card(null); SC = {}; }

// ---- The travellers. Each is built facing +x; roll(dx) turns the wheels or moves the legs ------------------------------------
const wheel = (g, r, x, z, w = 0.16) => { const o = new THREE.Group(); put(o, new THREE.CylinderGeometry(r, r, w, 22), M('#20263c'), 0, 0, 0, [Math.PI / 2, 0, 0]); put(o, new THREE.CylinderGeometry(r * 0.55, r * 0.55, w + 0.02, 14), M('#dfe5f2'), 0, 0, 0, [Math.PI / 2, 0, 0]); box(o, r * 0.9, r * 0.16, w + 0.04, M('#6a7391'), 0, 0, 0); o.position.set(x, r, z); g.add(o); return o; };
const MAKE = {
	car(c = '#d2553a') {
		const g = new THREE.Group(), b = M(c, {roughness: 0.35, metalness: 0.15}), gl = M('#bfe3ff', {roughness: 0.1});
		box(g, 1.75, 0.38, 0.86, b, 0, 0.42, 0, 0.2); box(g, 0.95, 0.36, 0.74, gl, -0.1, 0.76, 0, 0.2); box(g, 0.8, 0.09, 0.76, b, -0.1, 0.96, 0);
		for (const z of [-0.28, 0.28]) { put(g, new THREE.SphereGeometry(0.08, 12, 10), M('#fff3b0', {emissive: 0xffe27a, emissiveIntensity: 0.6}), 0.86, 0.45, z); box(g, 0.05, 0.1, 0.16, M('#ff6b5e'), -0.88, 0.48, z); }
		const w = [[-0.52, 0.42], [0.52, 0.42], [-0.52, -0.42], [0.52, -0.42]].map(([x, z]) => wheel(g, 0.22, x, z)); return {g, h: 1.35, roll: (d) => w.forEach((o) => { o.rotation.z -= d / 0.22; })};
	},
	robot(c = '#FFC928') {
		const g = new THREE.Group(), b = M(c, {roughness: 0.4}); box(g, 0.8, 0.62, 0.7, b, 0, 0.6, 0, 0.18); box(g, 0.6, 0.44, 0.56, M('#eef2fb'), 0.02, 1.2, 0, 0.2); box(g, 0.04, 0.24, 0.42, M('#1b2a80'), 0.32, 1.2, 0);
		for (const z of [-0.1, 0.1]) put(g, new THREE.SphereGeometry(0.055, 12, 10), flat('#7df0bd'), 0.35, 1.22, z); put(g, new THREE.CylinderGeometry(0.02, 0.02, 0.28, 8), M('#6a7391'), 0, 1.55, 0); put(g, new THREE.SphereGeometry(0.07, 12, 10), M('#d2553a'), 0, 1.72, 0);
		const w = [[-0.25, 0.36], [0.25, 0.36], [-0.25, -0.36], [0.25, -0.36]].map(([x, z]) => wheel(g, 0.24, x, z, 0.12)); return {g, h: 2.05, roll: (d) => w.forEach((o) => { o.rotation.z -= d / 0.24; })};
	},
	kid(c = '#7a3fd0') {
		const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const limb = (x, y, z, len, r, m) => { const p = new THREE.Group(); p.position.set(x, y, z); put(p, new THREE.CapsuleGeometry(r, len, 4, 10), m, 0, -len / 2, 0); body.add(p); return p; };
		put(body, new THREE.CapsuleGeometry(0.2, 0.42, 6, 14), M(c), 0, 1.02, 0); put(body, new THREE.SphereGeometry(0.21, 20, 16), M('#f2c9a0'), 0.02, 1.58, 0); put(body, new THREE.SphereGeometry(0.225, 20, 12, 0, 6.3, 0, 1.7), M('#4a2d1a'), -0.02, 1.6, 0, [0, 0, 0.35]);
		const legs = [-0.1, 0.1].map((z) => limb(0, 0.76, z, 0.52, 0.085, M('#2b3a67'))), arms = [-0.25, 0.25].map((z) => limb(0, 1.25, z, 0.42, 0.06, M(c))); let ph = 0;
		return {g, body, legs, arms, h: 2, roll(d) { ph += d * 2.6; const a = Math.abs(d) > 1e-5 ? 0.55 * Math.sin(ph) : 0; legs[0].rotation.z = a; legs[1].rotation.z = -a; arms[0].rotation.z = -a; arms[1].rotation.z = a; }};
	},
	scooter(c) {
		const k = MAKE.kid(c ?? '#1f9e68'), g = new THREE.Group(); k.g.position.set(-0.1, 0.2, 0); g.add(k.g); k.arms.forEach((a) => { a.rotation.z = 1.25; }); box(g, 1.25, 0.09, 0.26, M('#2b3a67'), 0, 0.2, 0); put(g, new THREE.CylinderGeometry(0.035, 0.035, 1.2, 10), M('#8b95b5'), 0.6, 0.78, 0, [0, 0, 0.1]); put(g, new THREE.CylinderGeometry(0.035, 0.035, 0.55, 10), M('#20263c'), 0.54, 1.36, 0, [Math.PI / 2, 0, 0]);
		const w = [-0.55, 0.62].map((x) => wheel(g, 0.15, x, 0, 0.09)); return {g, h: 2.25, roll: (d) => w.forEach((o) => { o.rotation.z -= d / 0.15; })};
	},
	bus(c = '#FFB547') {
		const g = new THREE.Group(); box(g, 3, 1.15, 0.95, M(c, {roughness: 0.4}), 0, 0.9, 0, 0.1); for (let i = 0; i < 5; i++) box(g, 0.42, 0.42, 0.98, M('#bfe3ff', {roughness: 0.1}), -1.1 + i * 0.52, 1.08, 0); box(g, 0.05, 0.6, 0.8, M('#bfe3ff'), 1.49, 1.02, 0);
		const w = [[-0.9, 0.46], [0.95, 0.46], [-0.9, -0.46], [0.95, -0.46]].map(([x, z]) => wheel(g, 0.27, x, z)); return {g, h: 1.9, roll: (d) => w.forEach((o) => { o.rotation.z -= d / 0.27; })};
	},
};
function tree(x, z, s = 1) { const g = new THREE.Group(); put(g, new THREE.CylinderGeometry(0.09, 0.13, 0.8, 8), M('#8a5a34'), 0, 0.4, 0); for (const [y, r] of [[1.15, 0.55], [1.65, 0.4]]) put(g, new THREE.IcosahedronGeometry(r, 1), M('#3f9a55', {flatShading: true}), 0, y, 0); g.position.set(x, 0, z); g.scale.setScalar(s); world.add(g); }
// The ruler: a white band with a mark at every `step` metres.
function ruler(L, step, z, wide = W) {
	const c = document.createElement('canvas'); c.width = 2048; c.height = 112; const g = c.getContext('2d'), P = 60, X = (m) => P + m / L * (2048 - 2 * P); g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 2048, 112); g.fillStyle = '#1c2140'; g.textAlign = 'center'; g.font = '900 52px Heebo, system-ui'; g.direction = 'ltr';
	const small = step >= 10 ? step / 2 : step > 2 ? 1 : step === 2 ? 1 : 0.5; for (let m = 0; m <= L + 1e-6; m += small) { const big = Math.abs(m / step - Math.round(m / step)) < 1e-6; g.fillRect(X(m) - (big ? 3 : 1.5), 0, big ? 6 : 3, big ? 40 : 22); if (big) g.fillText(m === 0 ? '0' : String(m), X(m), 94); }
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const k = 2048 / (2048 - 2 * P), m = new THREE.Mesh(new THREE.PlaneGeometry(wide * k, wide * k * 112 / 2048), flat('#ffffff', {map: t})); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.03, z); world.add(m); S.label('m', [wide / 2 + 0.75, 0.05, z], {cls: 'plain un'});
}
const niceStep = (L) => (L <= 12 ? 1 : L <= 26 ? 2 : L <= 50 ? 5 : 10);
function ground(color = '#8fcf7a') { const m = new THREE.Mesh(new THREE.PlaneGeometry(160, 90), M(color, {roughness: 1})); m.rotation.x = -Math.PI / 2; m.position.y = -0.02; m.receiveShadow = true; world.add(m); }

// ---- The road ------------------------------------------------------------------------------------------------------------
export async function road(o) {
	reset(); ground(); const U = W / o.L, two = o.cars.length > 1, wd = two ? 3.2 : 2.1; SC = {kind: 'road', o, U, X: (x) => (x - o.L / 2) * U, dots: [], t: 0};
	const r = new THREE.Mesh(new THREE.PlaneGeometry(80, wd), M('#59617c', {roughness: 0.95})); r.rotation.x = -Math.PI / 2; r.position.z = two ? -0.1 : 0; r.receiveShadow = true; world.add(r);
	if (two) for (let i = -20; i < 20; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.07), flat('#ffffff')); s.rotation.x = -Math.PI / 2; s.position.set(i * 1.5, 0.01, -0.1); world.add(s); }
	const front = two ? 1.5 : 1.05; ruler(o.L, o.step ?? niceStep(o.L), front + 0.62);
	const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.1, wd), flat('#ffffff')); flag.rotation.x = -Math.PI / 2; flag.position.set(SC.X(0), 0.012, two ? -0.1 : 0); world.add(flag);
	for (const [x, z, s] of [[-10.5, -4, 1.2], [-6.4, -6, 1.5], [-2, -4.6, 1], [2.6, -6.4, 1.6], [6.6, -4.4, 1.1], [10.4, -5.6, 1.4], [14, -5, 1.2], [-14, -5.5, 1.3]]) tree(x, z, s);
	for (const [x, r2, c] of [[-14, 7, '#7dbb74'], [0, 9, '#8ac780'], [15, 8, '#78b56f']]) { const h = new THREE.Mesh(new THREE.SphereGeometry(r2, 28, 16), M(c, {roughness: 1})); h.scale.y = 0.3; h.position.set(x, -0.6, -18); world.add(h); }
	SC.cars = o.cars.map((c, i) => {
		const a = MAKE[c.who ?? 'car'](c.color), z = two ? (i ? 0.75 : -0.85) : 0; a.g.position.z = z; world.add(a.g); const col = c.color ?? '#FFC928';
		const pin = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.32, 16), flat(col)); pin.rotation.x = Math.PI; world.add(pin);
		return {...a, c, z, col, pin, px: null, dots: [], L: !two && o.v !== false ? S.label('', [0, a.h + 0.35, 0], {cls: 'sp', anchor: a.g}) : null};
	});
	SC.cars.forEach((a) => a.L?.hide());
	SC.T = Math.max(...o.cars.map((c) => dur(c.m)));
	if (o.g) { gEl.classList.add('on', `n${o.g.length}`); SC.g = o.g.map((g) => { const f = {...g, ms: o.cars.map((c) => ({m: c.m, x0: c.x0, c: c.color ?? '#1b2a80'}))}, d = document.createElement('div'); d.innerHTML = `<b>${g.k === 'vt' ? 'גרף מהירות-זמן' : 'גרף מקום-זמן'}</b>${graph({...f, w: 520, h: o.g.length > 1 ? 300 : 236})}`; gEl.append(d); return {o: {...f, w: 520, h: o.g.length > 1 ? 300 : 236}, svg: d.querySelector('svg')}; }); }
	place(0); if (o.still) { for (let t = 0; t <= SC.T; t++) dotsAt(t); place(SC.T); }
	SC.frame = (sec) => frame({low: o.g ? 0.5 : 0.12, h: o.g ? 3.9 : 3}, sec); await SC.frame(0.6);
}
function dotsAt(t) { SC.cars.forEach((a) => { if (t > dur(a.c.m) + 1e-6 || a.dots.some((d) => d.t === t)) return; const p = at(a.c.m, t, a.c.x0 ?? 0).x, m = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), flat(a.col)), rim = new THREE.Mesh(new THREE.CircleGeometry(0.21, 24), flat('#ffffff')); for (const [o, y] of [[rim, 0.02], [m, 0.028]]) { o.rotation.x = -Math.PI / 2; o.position.set(SC.X(p), y, a.z + (SC.cars.length > 1 ? 0.66 : 0.78)); world.add(o); } a.dots.push({t, x: p}); }); }
function place(t) {
	SC.t = t; for (const a of SC.cars) { const s = at(a.c.m, t, a.c.x0 ?? 0), x = SC.X(s.x); a.roll(a.px === null ? 0 : x - a.px); a.px = x; a.g.position.x = x; a.pin.position.set(x, 0.24, (SC.cars.length > 1 ? 1.5 : 1.05) + 0.12); a.L?.set(`<span class="m">${s.v.toFixed(s.v % 1 ? 1 : 0)} m/s</span>`); }
	SC.g?.forEach((g) => follow(g.svg, g.o, t, true)); clockEl.innerHTML = `<span class="m">t = ${Math.floor(t + 1e-6)} s</span>`; onTime?.(t);
}
async function go({from = 0, to} = {}) {
	const g = gen, end = to ?? SC.T, rate = Math.max(1, SC.T / 6.5); clockEl.classList.add('on'); SC.cars.forEach((a) => a.L?.hide(false)); if (!from) place(0);
	await anim((end - from) / rate, (k) => { if (g !== gen) return; const t = from + (end - from) * k; for (let i = 0; i <= t + 1e-6; i++) dotsAt(i); place(t); }, line);
	if (g === gen) SC.cars.forEach((a) => a.roll(0));
}
// The distance between each two dots.
async function gaps() {
	const g = gen; for (const a of SC.cars) for (let i = 1; i < a.dots.length; i++) { if (g !== gen) return; const p = a.dots[i - 1].x, q = a.dots[i].x; if (q - p < 1e-6) continue; const z = a.z + (SC.cars.length > 1 ? 0.66 : 0.78); world.add(K.bar([SC.X(p) + 0.2, 0.06, z], [SC.X(q) - 0.2, 0.06, z], 0xffffff, 0.035)); S.label(`<span class="m">${num(q - p)}${(q - p) * SC.U > 1.3 ? ' m' : ''}</span>`, [SC.X((p + q) / 2), 0.32, z], {cls: 'gap'}); await wait(0.22); }
}
function seg(i) { for (const {o, svg} of SC.g ?? []) { const F = frameOf(o), C = cuts(o.ms[0].m), r = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); Object.entries({x: F.X(C[i]), y: F.t, width: F.X(C[i + 1]) - F.X(C[i]), height: F.Y(0) - F.t, class: 'hi'}).forEach(([k, v]) => r.setAttribute(k, v)); svg.prepend(r); } return wait(1); }
// Steady motion on a real road: the engine's force and the resistance are equal.
async function balance() {
	const a = SC.cars[0], x = a.g.position.x - (a.g.position.x > 4 ? 5 : 0); a.g.position.x = x; a.pin.position.x = x; frame({w: 9, h: 2.6, x, y: 1}, 1);
	const f = K.arrow([x + 0.95, 0.6, 0.55], [x + 2.75, 0.6, 0.55], 0x1f9e68, 0.08), b = K.arrow([x - 0.95, 0.6, 0.55], [x - 2.75, 0.6, 0.55], 0xd2553a, 0.08); world.add(f); S.label('כוח המנוע', [x + 1.95, 1.15, 0.55], {cls: 'fo g'}); await wait(0.8); world.add(b); S.label('חיכוך ואוויר', [x - 1.95, 1.15, 0.55], {cls: 'fo r'}); await wait(0.8); S.label('הכוח השקול: 0', [x, 2.2, 0], {cls: 'zero'});
}
// ---- Four floors: the same push, less and less friction ------------------------------------------------------------------------
const V0 = 6, FLOOR = [['שטיח', 6, '#b0584f'], ['רצפת עץ', 2, '#c08a52'], ['קרח', 0.75, '#a9d4ee'], ['בלי חיכוך', 0, '#e6f6ff']], IL = 32;
async function ice({show = 1, only}) {
	reset(['#33498f', '#9db6e8']); ground('#4a5b8e'); SC = {kind: 'ice', U: W / IL, X: (x) => (x - IL / 2) * W / IL, lanes: []}; const ids = only === undefined ? [0, 1, 2, 3] : [only];
	ids.forEach((id, k) => {
		const [name, a, c] = FLOOR[id], z = only === undefined ? -3.3 + k * 1.55 : 0, g = new THREE.Group(); world.add(g); const s = new THREE.Mesh(new THREE.PlaneGeometry(40, 1.3), M(c, {roughness: id > 1 ? 0.12 : 0.95})); s.rotation.x = -Math.PI / 2; s.position.set(0, 0.005, z); s.receiveShadow = true; g.add(s);
		if (id === 0) for (let i = 0; i < 60; i++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 1.3), M('#8f3f38')); b.rotation.x = -Math.PI / 2; b.position.set(-15 + i * 0.5, 0.008, z); g.add(b); }
		if (id === 1) for (let i = 0; i < 20; i++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 1.3), M('#8a5a2c')); b.rotation.x = -Math.PI / 2; b.position.set(-15 + i * 1.5 + 0.4, 0.008, z); g.add(b); }
		const puck = new THREE.Group(); put(puck, new THREE.CylinderGeometry(0.36, 0.36, 0.2, 32), M('#20263c', {roughness: 0.4}), 0, 0.11, 0); put(puck, new THREE.CylinderGeometry(0.24, 0.24, 0.02, 32), M('#FFC928'), 0, 0.22, 0); puck.position.set(SC.X(0), 0, z); if (only !== undefined) puck.scale.setScalar(1.6); g.add(puck);
		const L = S.label(name, only === undefined ? [SC.X(IL) - 0.5, 0.1, z] : [SC.X(0) + 1, 2.3, z], {cls: 'fl'}); SC.lanes[id] = {g, z, a, puck, L}; const on = only !== undefined || k < show; g.visible = on; L.hide(!on);
	});
	if (only !== undefined) ruler(IL, 2, 1.15); SC.frame = (sec) => (only === undefined ? frame({w: 18.5, h: 3.9, y: 0, z: -1, dir: [0, 0.9, 0.5]}, sec) : frame({w: 17.4, h: 3, y: 0.5, dir: [0, 0.4, 0.85]}, sec)); await SC.frame(0.6);
}
async function lane(i) { const l = SC.lanes[i]; l.g.visible = true; l.L.hide(false); await wait(0.4); }
async function slide(i, arrow) {
	const l = SC.lanes[i], g = gen, m = l.a ? [[V0 / l.a, V0, 0]] : [[6.4, V0, V0]], T = dur(m), rate = Math.max(1, T / 5); clockEl.classList.add('on'); let last = -1; l.done?.forEach((x) => (x.remove ? x.remove() : l.g.remove(x))); l.done = [];
	const sp = S.label('', [0, 0.75, 0], {cls: 'sp', anchor: l.puck}); l.done.push(sp); l.L.hide(i !== 3 ? false : false);
	await anim(T / rate, (k) => { if (g !== gen) return; const t = T * k, s = at(m, t); l.puck.position.x = SC.X(s.x); sp.set(`<span class="m">${s.v.toFixed(l.a ? 1 : 0)} m/s</span>`); l.puck.scale.x > 1 ? (sp.pos.y = 1.25) : sp.pos.set(1.35, 0.1, 0); clockEl.innerHTML = `<span class="m">t = ${Math.floor(t + 1e-6)} s</span>`; if (Math.floor(t + 1e-6) > last && s.x < IL + 1) { last = Math.floor(t + 1e-6); const p = at(m, last).x, d = new THREE.Mesh(new THREE.CircleGeometry(0.12, 20), flat(l.a ? '#FFC928' : '#1f9e68')); d.rotation.x = -Math.PI / 2; d.position.set(SC.X(p), 0.02, l.z + 0.48); l.g.add(d); l.done.push(d); } if (arrow) { arrow.position.x = l.puck.position.x; arrow.visible = s.v > 0.05; } }, line);
	if (g === gen && l.a) { const x = at(m, T).x; sp.set(`נעצרה אחרי <span class="m">${num(x)} m</span>`); if (l.puck.scale.x === 1) sp.pos.x = 2.1; }
}
async function rub(i) { const l = SC.lanes[i], a = new THREE.Group(); a.add(K.arrow([-0.4, 0.3, 0], [-1.7, 0.3, 0], 0xff6b5e, 0.07)); a.position.set(l.puck.position.x, 0, l.z); l.g.add(a); const L = S.label('חיכוך', [-1.1, 0.75, 0], {cls: 'fo r', anchor: a}); l.puck.position.x = SC.X(0); l.L.hide(); await slide(i, a); a.visible = true; await wait(0.6); void L; }

// ---- A ball on a string, seen from above: up on the page is −z -----------------------------------------------------------------------
const R = 2.3, OM = 1.4;
async function spin() {
	reset(['#2a3b78', '#6f86c4']); ground('#dfe8f7'); SC = {kind: 'spin', a: 0}; const ring = new THREE.Mesh(new THREE.RingGeometry(R - 0.03, R + 0.03, 80), flat('#9aa6c8')); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; world.add(ring);
	for (let i = -12; i <= 12; i++) for (const t of [0, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(t ? 0.02 : 24, t ? 24 : 0.02), flat('#c3d0ea')); b.rotation.x = -Math.PI / 2; b.position.set(t ? i : 0, 0.004, t ? 0 : i); world.add(b); }
	put(world, new THREE.CylinderGeometry(0.1, 0.14, 0.5, 16), M('#1b2a80'), 0, 0.25, 0); SC.ball = put(world, new THREE.SphereGeometry(0.32, 28, 20), M('#E8891C', {roughness: 0.35}), R, 0.32, 0); SC.str = K.bar([0, 0.34, 0], [1, 0.34, 0], 0x1c2140, 0.035); SC.str.material = flat('#1c2140'); world.add(SC.str);
	spot(0); SC.frame = (sec) => frame({w: 10, h: 4.3, x: 0.5, y: 0, z: -1.2, dir: [0, 0.97, 0.24]}, sec); await SC.frame(0.6);
}
function spot(a) { SC.a = a; const x = R * Math.cos(a), z = -R * Math.sin(a); SC.ball.position.set(x, 0.32, z); SC.str.position.set(x / 2, 0.34, z / 2); SC.str.scale.y = R; SC.str.rotation.set(0, 0, 0); SC.str.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, 0, z).normalize()); if (SC.pull) SC.pull.rotation.y = a; }
async function turns(n) {
	const g = gen, a0 = -2 * Math.PI * n; SC.pull = new THREE.Group(); SC.pull.add(K.arrow([R - 0.4, 0.42, 0], [R - 1.5, 0.42, 0], 0xd2553a, 0.075)); world.add(SC.pull); S.label('כוח החוט', [R - 1.1, 0.5, 0.55], {cls: 'fo r', anchor: SC.pull});
	await anim(2 * Math.PI * n / OM, (k) => { if (g === gen) spot(a0 * (1 - k)); }, line);
}
async function stopAt() { SC.str.material.color.set('#ff3b2e'); S.label('החוט נקרע!', [0.6, 0.6, 1], {cls: 'gap'}); await wait(0.6); }
async function cut() {
	const g = gen, v = OM * R; if (SC.pull) world.remove(SC.pull); S.clearLabels(); SC.str.scale.y = R * 0.55; SC.str.position.x = R * 0.28; let last = -1;
	S.label('בלי חוט: ישר קדימה', [R + 1.9, 0.4, -2], {cls: 'gap'}); await anim(1.5, (k) => { if (g !== gen) return; const t = 1.5 * k; SC.ball.position.z = -v * t; if (Math.floor(t * 4) > last) { last = Math.floor(t * 4); const d = new THREE.Mesh(new THREE.CircleGeometry(0.11, 20), flat('#1f9e68')); d.rotation.x = -Math.PI / 2; d.position.set(R, 0.02, SC.ball.position.z); world.add(d); } }, line);
}
// ---- A bus that brakes: what stands on its floor keeps its speed ---------------------------------------------------------------------------
const BV = 6, BA = 3.2;
async function bus({who} = {}) {
	reset(); ground(); const rd = new THREE.Mesh(new THREE.PlaneGeometry(160, 4.2), M('#59617c', {roughness: 0.95})); rd.rotation.x = -Math.PI / 2; rd.position.y = -0.01; rd.receiveShadow = true; world.add(rd);
	for (let i = -26; i < 26; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.09), flat('#ffffff')); s.rotation.x = -Math.PI / 2; s.position.set(i * 2.6, 0.005, 1.6); world.add(s); if (i % 2) tree(i * 2.6, -4.4 - (i % 3), 1.2); }
	const g = new THREE.Group(), c = M('#FFB547', {roughness: 0.4}), gl = new THREE.MeshStandardMaterial({color: 0xbfe3ff, transparent: true, opacity: 0.22, roughness: 0.1, depthWrite: false}); world.add(g);
	box(g, 8.4, 0.35, 2.2, c, 0, 0.72, 0); box(g, 8.4, 0.16, 2.2, c, 0, 3.4, 0); box(g, 0.14, 2.6, 2.2, c, -4.13, 2.05, 0); box(g, 0.14, 0.9, 2.2, c, 4.13, 1.3, 0); const back = box(g, 8.2, 2.5, 0.06, M('#ffe3b3'), 0, 2.1, -1.05); back.castShadow = false; for (let i = 0; i < 4; i++) box(g, 1.5, 0.95, 0.08, M('#a9d8f7', {roughness: 0.1}), -3 + i * 1.95, 2.45, -1.03);
	const ws = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.6, 2.1), gl); ws.position.set(4.13, 2.55, 0); g.add(ws); for (const x of [-4, 4]) put(g, new THREE.CylinderGeometry(0.06, 0.06, 2.6, 10), M('#8b95b5'), x, 2.05, 1.02);
	const w = [[-2.6, 1.05], [2.6, 1.05], [-2.6, -1.05], [2.6, -1.05]].map(([x, z]) => wheel(g, 0.48, x, z, 0.24));
	const t = new THREE.Group(); let kid = null; g.add(t); if (who) { kid = MAKE.kid('#7a3fd0'); kid.g.scale.setScalar(1.12); t.add(kid.g); } else { box(t, 1, 0.72, 0.5, M('#1b2a80', {roughness: 0.5}), 0, 0.36, 0, 0.16); box(t, 0.36, 0.1, 0.08, M('#FFC928'), 0, 0.8, 0); for (const x of [-0.28, 0.28]) box(t, 0.08, 0.74, 0.52, M('#FFC928'), x, 0.36, 0); }
	t.position.set(-1.7, 0.9, 0.25); SC = {kind: 'bus', g, w, t, kid, x: 0, rel: 0};
	const arr = (y, col) => { const a = new THREE.Group(), b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 12), flat(col)), h = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 18), flat(col)); b.rotation.z = h.rotation.z = -Math.PI / 2; a.add(b, h); world.add(a); return {set(x, v, z = 1.5) { const L = Math.max(0.001, v * 0.42); a.visible = v > 0.5; a.position.set(x, y, z); b.scale.y = Math.max(0.001, L - 0.4); b.position.x = b.scale.y / 2; h.position.x = Math.max(0.2, L - 0.2); }}; };
	SC.av = arr(4.05, '#d2553a'); SC.ai = arr(who ? 2.35 : 2.05, '#1f9e68'); SC.lv = S.label('', [0, 0, 0], {cls: 'fo r'}); SC.li = S.label('', [0, 0, 0], {cls: 'fo g'}); drive(-9, 0, 0, 0);
	SC.frame = (sec) => frame({w: 13.5, h: 3.1, x: SC.x + 0.6, y: 2.1, dir: [0, 0.16, 0.98]}, sec); await SC.frame(0.5);
}
function drive(x, rel, v, vi) {
	const d = x - SC.x; SC.x = x; SC.g.position.x = x; SC.w.forEach((o) => { o.rotation.z -= d / 0.48; }); SC.t.position.x = -1.7 + rel; if (SC.kid) { SC.kid.g.rotation.z = -Math.min(0.55, rel * 0.32); }
	SC.av.set(x - 1, v); SC.ai.set(x - 1.7 + rel + (SC.kid ? 0.35 : 0.6), vi, 0.9); SC.lv.pos.set(x - 1 + v * 0.21, 4.5, 1.5); SC.lv.set(v > 0.12 ? `האוטובוס: <span class="m">${v.toFixed(v % 1 > 0.05 ? 1 : 0)} m/s</span>` : 'האוטובוס עצר'); SC.li.pos.set(x - 1.7 + rel + 1.2, SC.kid ? 2.85 : 2.5, 0.9); SC.li.set(vi > 0.12 ? `${SC.kid ? 'הנוסע' : 'המזוודה'}: <span class="m">${vi.toFixed(vi % 1 > 0.05 ? 1 : 0)} m/s</span>` : '');
	S.camera.position.x += d; S.target.x += d; S.camera.lookAt(S.target); S.sun.position.x = x + 6; S.sun.target.position.x = x; S.sun.target.updateMatrixWorld();
}
async function ride() { const g = gen, x0 = SC.x; await anim(3.4, (k) => { if (g === gen) drive(x0 + BV * 3.4 * k * 0.8, 0, BV, BV); }, line); }
async function brake() {
	const g = gen, x0 = SC.x, stop = BV / BA, room = SC.kid ? 1.5 : 5.2, slow = 2, a2 = 0.35; let hit = null;
	await anim((stop + 0.5) * slow, (k) => { if (g !== gen) return; const t = (stop + 0.5) * k, u = Math.min(t, stop), xb = BV * u - BA * u * u / 2, v = BV - BA * u; let rel = BV * t - a2 * t * t / 2 - xb, vi = BV - a2 * t; if (rel >= room) { rel = room; hit ??= t; vi = v; } drive(x0 + xb, rel, v, vi); }, line);
}
// ---- Text over the stage --------------------------------------------------------------------------------------------------------------------------
export function tag(t) { tagEl.innerHTML = t ? rich(t) : ''; tagEl.classList.toggle('on', !!t); }
export function card(c) { cardEl.innerHTML = c ? `<div class="kick">${c.kick ?? ''}</div><div class="pre">${c.pre ?? ''}</div><div class="main">${c.main}</div><div class="post">${c.post ?? ''}</div>` : ''; cardEl.classList.toggle('on', !!c); }
export function clearAll() { tag(''); card(null); }
const MOVES = {road, go, gaps, seg, balance, ice, lane, slide, rub, spin, turns, stopAt, cut, bus, ride, brake, tag, card, think: (s) => { tag('חושבים רגע...'); return wait(s).then(() => tag('')); }};
export const run = ([c, a]) => MOVES[c](a);
// ---- Exercises: the scene of the exercise, and its motion once it was answered -------------------------------------------------------------------------
let CUR = null;
export const isOn = (it) => (it.id ?? null) === CUR;
export function figure(it) { CUR = it.id ?? null; abort(); return run(it.scene); }
export async function solve(it) { if (!isOn(it)) return; const g = gen; for (const m of it.after ?? [['go', {}]]) { if (g !== gen) return; await run(m); } if (g === gen && it.id !== 'c4' && SC.kind === 'road' && !it.after) await gaps(); }
