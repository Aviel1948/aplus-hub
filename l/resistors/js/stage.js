// The 3D bench of lesson 23: any network of resistors, built from the tree in net.js. The dots move in the
// conventional direction of the current (from + to −), at a speed proportional to the current in that
// branch, so at a junction you see the current split. Groups can be marked and replaced by one gold
// resistor. In "build" mode the student connects the parts with wires, terminal to terminal.
import {makeStage} from './stage3d.js?v=2612-1815';
import {makeKit} from './kit3d.js?v=2612-1815';
import * as N from './net.js?v=2612-1815';

let S, K, THREE, root, tagEl, cardEl, boardEl, G, dots, DN = 420;
let abortRes = null, abortP = new Promise((r) => { abortRes = r; });
const Y = 0.42;
const C = {net: null, V: 12, L: null, sol: null, flow: true, meters: '', group: 99, view: 'all', parts: new Map(), chains: [], wires: [], labels: [], marks: [], fit: 0};
export const state = C;
export const fmt = N.fmt;

export function init(host, {fast = false} = {}) {
	root = host; S = makeStage(host); THREE = S.THREE; S.fast = fast; K = makeKit(S);
	S.gradient('#2a3f8f', '#0b1240');
	K.table({w: 22, d: 14, color: '#7a5634'});
	G = new THREE.Group(); S.scene.add(G);
	dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({color: 0xFFD21F, toneMapped: false, transparent: true}), DN);
	dots.renderOrder = 3;
	dots.frustumCulled = false; S.scene.add(dots);
	tagEl = div('stage-tag'); cardEl = div('stage-card'); boardEl = div('stage-board');
	const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
	S.tick((dt) => {
		let k = 0;
		if (C.sol && C.flow) for (const c of C.chains) {
			const I = C.sol.get(c.cur).I; if (I <= 0) continue;
			c.ph = (c.ph + Math.min(3.4, 0.35 + 0.75 * I) * dt) % 0.5;
			for (let d = c.ph; d < c.len && k < DN; d += 0.5) {
				let e = d, i = 0; while (i < c.ls.length - 1 && e > c.ls[i]) e -= c.ls[i++];
				const a = c.pts[i], b = c.pts[i + 1], t = c.ls[i] ? e / c.ls[i] : 0;
				v.set(a[0] + (b[0] - a[0]) * t, Y, a[1] + (b[1] - a[1]) * t); sc.setScalar(1);
				m4.compose(v, q, sc); dots.setMatrixAt(k++, m4);
			}
		}
		dots.count = k; dots.instanceMatrix.needsUpdate = true;
		for (const p of C.parts.values()) if (p.glow) { const I = C.sol?.get(p.n)?.I ?? 0, g = Math.min(1, I / 1.2); p.glow.emissiveIntensity += (g * 2.4 - p.glow.emissiveIntensity) * Math.min(1, dt * 8); p.light.intensity = p.glow.emissiveIntensity * 5; }
		const a = S.camera.aspect; if (C.L && Math.abs(a - C.fit) > 0.02) { C.fit = a; S.setView(...where(C.view)); }
	});
	window.__stage = S; window.__C = C;
}
const div = (c) => { const d = document.createElement('div'); d.className = c; root.appendChild(d); return d; };
export function abort() { abortRes(); abortP = new Promise((r) => { abortRes = r; }); }
const anim = (sec, fn) => Promise.race([S.anim(sec, fn), abortP.then(() => fn(1))]);
const wait = (sec) => Promise.race([S.wait(sec), abortP]);

// ---- Text: [[math]] is a left-to-right island; {a|b} is a fraction; R1, RT, I2 get a subscript. ----------
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
export const sub = (t) => t.replace(/\b([RIV])(\d+|T)\b/g, '$1<sub>$2</sub>');
const math = (t) => sub(esc(t)).replace(/\{([^|{}]+)\|([^|{}]+)\}/g, '<span class="fr"><i>$1</i><i>$2</i></span>');
const run_ = /\d+(?:\.\d+)? ?(?:Ω|A|V)(?![A-Za-z])|\b[RIV](?:\d+|T)?\b/g;
export const rich = (t) => String(t).split(/(\[\[.+?\]\])/).map((part) => {
	const m = part.match(/^\[\[(.+)\]\]$/);
	return m ? `<span class="m">${math(m[1])}</span>` : esc(part).replace(run_, (u) => `<span class="m">${sub(u)}</span>`);
}).join('');

// ---- Drawing the circuit -------------------------------------------------------------------------------
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({color, roughness: 0.5, ...o});
const BAND = [0x111111, 0x7a4a22, 0xc0392b, 0xe67e22, 0xf1c40f, 0x2e8b57, 0x2f5fd0, 0x8e44ad, 0x888888, 0xffffff];
function resistor(n) {
	const g = new THREE.Group();
	for (const x of [-0.78, 0.78]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.36, 10), mat(0xc9ced8, {metalness: 0.8, roughness: 0.25})); l.rotation.z = Math.PI / 2; l.position.x = x; g.add(l); }
	if (n.lamp) {
		const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.35, 28), mat(0x9aa3b8, {metalness: 0.6})); g.add(base);
		const bm = new THREE.MeshStandardMaterial({color: 0xfff6d8, emissive: 0xffd27a, emissiveIntensity: 0, transparent: true, opacity: 0.92, roughness: 0.2});
		const b = new THREE.Mesh(new THREE.SphereGeometry(0.48, 28, 20), bm); b.position.y = 0.62; g.add(b);
		const light = new THREE.PointLight(0xffd27a, 0, 6); light.position.y = 0.9; g.add(light);
		if (n.open) { bm.color.set(0x55586a); bm.opacity = 0.75; }
		g.userData = {glow: bm, light};
	} else {
		const body = new THREE.Mesh(K.roundGeo(1.3, 0.62, 0.62, 0.2), mat(n.eq ? 0xFFC928 : 0xead9b0, n.eq ? {emissive: 0x7a5200, emissiveIntensity: 0.5} : {})); g.add(body);
		if (!n.eq) { // the real colour code: two digits, the multiplier, gold (5%)
			let a = n.r, mul = 0; while (a >= 100) { a /= 10; mul++; } while (a < 10) { a *= 10; mul--; }
			const d = Math.round(a), cols = [BAND[Math.floor(d / 10)], BAND[d % 10], mul < 0 ? 0xC9A227 : BAND[mul], 0xC9A227];
			cols.forEach((c, i) => { const r = new THREE.Mesh(K.roundGeo(0.11, 0.66, 0.66, 0.05), mat(c)); r.position.x = [-0.38, -0.16, 0.06, 0.4][i]; g.add(r); });
		}
	}
	g.traverse((m) => { m.castShadow = true; });
	return g;
}
function tube(a, b, color = 0x7f9cff, opacity = 0.5) {
	const A = new THREE.Vector3(a[0], Y, a[1]), B = new THREE.Vector3(b[0], Y, b[1]), len = A.distanceTo(B);
	const m = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1, 12, 1, true), new THREE.MeshStandardMaterial({color, transparent: true, opacity, roughness: 0.2, depthWrite: false}));
	m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
	m.userData = {A, B, len, set(t) { m.visible = t > 0.001; m.scale.set(1, Math.max(0.001, len * t), 1); m.position.lerpVectors(A, B, t / 2); }};
	m.userData.set(1);
	return m;
}
function battery(zb) {
	const g = new THREE.Group(); g.position.set(0, Y, zb);
	const cyl = (r, l, x, c, o) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 28), mat(c, o)); m.rotation.z = Math.PI / 2; m.position.x = x; m.castShadow = true; g.add(m); };
	cyl(0.38, 1.0, 0.16, 0x141a3a); cyl(0.385, 0.42, -0.52, 0xd98a2b, {metalness: 0.5}); cyl(0.14, 0.14, -0.78, 0xd9dde6, {metalness: 0.8});
	G.add(g);
	label('<b>+</b>', [-1.15, Y + 0.45, zb], 'kn'); label('<b>−</b>', [1.0, Y + 0.45, zb], 'kn');
	if (C.V != null) label(`<span class="num">V = ${fmt(C.V)} V</span>`, [0, 0.2, zb + 0.95], 'cx');
}
const label = (html, pos, cls) => { const l = S.label(html, pos, {cls}); C.labels.push(l); return l; };
const nm = (n) => `R<sub>${n.id}</sub>`;
function clear() {
	C.labels.forEach((l) => l.remove()); C.labels = [];
	G.traverse((m) => { if (m.isMesh && m.geometry.type !== 'RoundedBoxGeometry') m.geometry.dispose(); }); G.clear();
	C.parts.clear(); C.chains = []; C.wires = []; C.marks = [];
}
function labels() {
	C.labels = C.labels.filter((l) => { if (l.meter) { l.remove(); return false; } return true; });
	const m = (h, p, cls = 'cx') => { label(h, p, cls).meter = true; };
	for (const {n, x, z} of C.parts.values()) {
		if (n.quiet) continue;
		m(`<span class="num">${nm(n)}${n.hide ? '' : ` = ${fmt(n.r)} Ω`}</span>`, [x, Y + 0.6, z - 0.5], n.eq ? 'eqv' : 'kn');
		const q = C.sol.get(n);
		if (C.meters.includes('I')) m(`<span class="num">I${C.L.parts.length > 1 ? `<sub>${n.id}</sub>` : ''} = ${fmt(q.I)} A</span>`, [x + (C.meters.includes('V') ? -0.62 : 0), 0.1, z + 0.62], 'cur');
		if (C.meters.includes('V')) m(`<span class="num">V<sub>${n.id}</sub> = ${fmt(q.V)} V</span>`, [x + (C.meters.includes('I') ? 0.75 : 0), 0.1, z + 0.62], 'vol');
	}
	if (C.meters.includes('T')) m(`<span class="num">I = ${fmt(C.sol.get(C.net).I)} A</span>`, [-C.L.X + 0.1, Y + 0.4, C.L.zb * 0.62], 'cur');
}
function draw() {
	clear();
	C.L = N.layout(C.net, 3); C.sol = N.solve(C.net, C.V ?? 12);
	for (const q of C.L.parts) { const g = resistor(q.n); g.position.set(q.x, Y, q.z); G.add(g); C.parts.set(q.n.id, {...q, g, ...g.userData}); }
	for (const q of C.L.segs) { const t = tube(q.a, q.b); t.userData.g = q.g; t.userData.set(q.g < C.group ? 1 : 0); G.add(t); C.wires.push(t); }
	if (C.group >= C.L.groups) for (const [x, z] of C.L.nodes) joint(x, z);
	C.chains = C.L.chains.map((c) => { const ls = c.pts.slice(1).map((b, i) => Math.hypot(b[0] - c.pts[i][0], b[1] - c.pts[i][1])); return {...c, ls, len: ls.reduce((a, b) => a + b, 0), ph: 0}; });
	battery(C.L.zb); labels();
}
function joint(x, z) { const j = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 14), mat(0x3DDC97, {emissive: 0x0c5a38})); j.position.set(x, Y, z); G.add(j); return j; }
// The camera frames the whole circuit, whatever the shape of the stage.
function where(name) {
	const L = C.L, a = S.camera.aspect || 1.7, tan = Math.tan(S.camera.fov * Math.PI / 360);
	const depth = L.h / 2 + L.zb + 1.4, cz = (L.zb + 0.6 - L.h / 2) / 2;
	let halfW = L.X + 0.9, halfH = depth * 0.45 + 0.6, at = [0, 0.2, cz + 0.15];
	if (name !== 'all') { const ps = String(name).split(',').map((i) => C.parts.get(i)).filter(Boolean); if (ps.length) { const xs = ps.map((p) => p.x), zs = ps.map((p) => p.z); at = [(Math.min(...xs) + Math.max(...xs)) / 2, 0.3, (Math.min(...zs) + Math.max(...zs)) / 2 + 0.2]; halfW = (Math.max(...xs) - Math.min(...xs)) / 2 + 2.3; halfH = (Math.max(...zs) - Math.min(...zs)) / 2 + 1.5; } }
	const d = Math.max(halfW / (tan * a), halfH / tan) + 0.8;
	return [[at[0], at[1] + d * 0.83, at[2] + d * 0.56], at];
}

// ---- Commands -------------------------------------------------------------------------------------------
export function circuit({net, V = 12, flow = true, meters = '', wires = true, view = 'all'}) {
	endBuild(); Object.assign(C, {net, V, flow: flow && wires, meters, group: wires ? 99 : 0, view});
	draw(); C.fit = S.camera.aspect; S.setView(...where(view));
}
export function view(name, sec = 1.2) { C.view = name; return S.look(...where(name), sec); }
// Connect the next wires: group by group, the wire grows from one part to the next.
async function connect(g) {
	const ws = C.wires.filter((w) => w.userData.g === g), tot = ws.reduce((a, w) => a + w.userData.len, 0);
	await anim(Math.min(3, 0.6 + tot * 0.14), (t) => { let s = t * tot; for (const w of ws) { w.userData.set(Math.min(1, Math.max(0, s / w.userData.len))); s -= w.userData.len; } });
	C.group = Math.max(C.group, g + 1);
	if (C.group >= C.L.groups) { for (const [x, z] of C.L.nodes) joint(x, z); C.flow = true; }
}
export function mark(ids, text = '') {
	C.marks.forEach((m) => m.l ? m.l.remove() : G.remove(m)); C.marks = [];
	if (!ids?.length) return;
	const ps = ids.map((i) => C.parts.get(String(i))).filter(Boolean), xs = ps.map((p) => p.x), zs = ps.map((p) => p.z);
	const x0 = Math.min(...xs) - 1.1, x1 = Math.max(...xs) + 1.1, z0 = Math.min(...zs) - 0.72, z1 = Math.max(...zs) + 0.62;
	const pl = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshBasicMaterial({color: 0xFFC928, transparent: true, opacity: 0.38, depthWrite: false}));
	pl.rotation.x = -Math.PI / 2; pl.position.set((x0 + x1) / 2, 0.03, (z0 + z1) / 2); G.add(pl); C.marks.push(pl);
	for (const [a, b] of [[[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]]]) { const b3 = K.bar([a[0], 0.05, a[1]], [b[0], 0.05, b[1]], 0xFFC928, 0.05); G.add(b3); C.marks.push(b3); }
	if (text) { const l = S.label(rich(text), [(x0 + x1) / 2, Y + 0.6, z0 - 0.95], {cls: 'gold'}); C.labels.push(l); C.marks.push({l}); }
}
// Replace a group by its one equivalent resistor: the parts slide together, and a gold one appears.
export async function merge(ids, {hide = false} = {}) {
	ids = ids.map(String);
	const r = N.reduce(C.net, ids); if (!r) return null;
	const ps = ids.map((i) => C.parts.get(i)), cx = ps.reduce((a, p) => a + p.x, 0) / ps.length, cz = ps.reduce((a, p) => a + p.z, 0) / ps.length;
	mark(null);
	const from = ps.map((p) => [p.x, p.z]);
	await anim(0.8, (t) => ps.forEach((p, i) => { p.g.position.set(from[i][0] + (cx - from[i][0]) * t, Y + Math.sin(t * Math.PI) * 0.5, from[i][1] + (cz - from[i][1]) * t); p.g.scale.setScalar(1 - 0.5 * t); }));
	if (hide) r.one.hide = true;
	C.net = r.net; C.group = 99; draw();
	const n = C.parts.get(r.one.id);
	S.look(...where(C.view = 'all'), 0.8);
	await anim(0.6, (t) => n.g.scale.setScalar(0.4 + 0.6 * t + Math.sin(t * Math.PI) * 0.25));
	return r;
}
export function show(m) { C.meters = m ?? ''; labels(); }
// A lamp burns out (its branch is open), or comes back.
function burn(id, open = true) { const n = N.leaves(C.net).find((x) => x.id === String(id)); n.open = open; draw(); }

// ---- The student connects the wires ----------------------------------------------------------------------
let B = null;
function endBuild() { if (!B) return; B.terms.forEach((t) => t.l.remove()); B = null; }
export function build(net, V, {onChange} = {}) {
	circuit({net, V, flow: false, wires: false});
	const pts = {'+': [-0.98, C.L.zb], '-': [0.98, C.L.zb]};
	for (const q of C.L.parts) { pts[q.n.id + 'a'] = [q.x - 1.0, q.z]; pts[q.n.id + 'b'] = [q.x + 1.0, q.z]; }
	B = {pts, wires: [], sel: null, terms: [], undo() { const w = B.wires.pop(); if (w) { G.remove(w.m); onChange?.(B.wires); } }, reset() { B.wires.forEach((w) => G.remove(w.m)); B.wires = []; B.sel = null; paint(); }};
	const paint = () => B.terms.forEach((t) => t.l.el.classList.toggle('sel', t.id === B.sel));
	B.tap = (id) => {
		if (!B.sel) B.sel = id; else if (B.sel === id) B.sel = null; else {
			const a = B.sel; B.sel = null;
			const k = B.wires.findIndex((w) => (w.a === a && w.b === id) || (w.a === id && w.b === a));
			if (k >= 0) G.remove(B.wires.splice(k, 1)[0].m);
			else { const m = arc(pts[a], pts[id], B.wires.length); G.add(m); B.wires.push({a, b: id, m}); }
			onChange?.(B.wires);
		}
		paint();
	};
	for (const [id, [x, z]] of Object.entries(pts)) {
		const l = S.label('', [x, Y + 0.1, z], {cls: 'term'}); l.el.setAttribute('role', 'button'); l.el.dataset.t = id; l.el.onclick = () => B?.tap(id);
		B.terms.push({id, l}); C.labels.push(l);
	}
	return B;
}
function arc(a, b, i) {
	const d = Math.hypot(a[0] - b[0], a[1] - b[1]), h = Y + 0.25 + Math.min(0.9, d * 0.13) + i * 0.03;
	const cv = new THREE.CatmullRomCurve3([new THREE.Vector3(a[0], Y, a[1]), new THREE.Vector3(a[0] * 0.75 + b[0] * 0.25, h, a[1] * 0.75 + b[1] * 0.25), new THREE.Vector3(a[0] * 0.25 + b[0] * 0.75, h, a[1] * 0.25 + b[1] * 0.75), new THREE.Vector3(b[0], Y, b[1])]);
	const m = new THREE.Mesh(new THREE.TubeGeometry(cv, 28, 0.065, 8), mat([0xe8590c, 0x3b82f6, 0x3DDC97, 0xb06cff, 0xFFC928, 0xf4f4f4, 0xff8fab][i % 7])); m.castShadow = true;
	return m;
}

// ---- Tag, card, board -------------------------------------------------------------------------------------
export function tag(t) { tagEl.innerHTML = t ? rich(t) : ''; tagEl.classList.toggle('on', !!t); }
export function card(c) {
	if (c) cardEl.innerHTML = `<div class="kick">${esc(c.kick ?? '')}</div>${c.pre ? `<div class="pre">${rich(c.pre)}</div>` : ''}${c.main ? `<div class="main">${rich(c.main)}</div>` : ''}${c.list ? `<ol>${c.list.map((x) => `<li>${rich(x)}</li>`).join('')}</ol>` : ''}${c.post ? `<div class="post">${rich(c.post)}</div>` : ''}`;
	cardEl.classList.toggle('on', !!c);
}
export function board(b) {
	if (!b) { boardEl.classList.remove('on'); return; }
	boardEl.innerHTML = `<h3>${rich(b.title)}</h3><div class="bb ${b.net ? 'two' : ''}"><div class="ls">${(b.lines ?? []).map((l) => `<p>${rich(l)}</p>`).join('')}</div>${b.net ? N.schematic(b.net, b.V) : ''}</div>`;
	boardEl.classList.add('on');
}
export function line(t) { const p = document.createElement('p'); p.innerHTML = rich(t); p.className = 'new'; const ls = boardEl.querySelector('.ls'); ls?.append(p); requestAnimationFrame(() => p.classList.remove('new')); boardEl.scrollTop = 1e5; }
export function clearAll() { tag(''); card(null); board(null); mark(null); }
export async function run([name, a, b]) {
	switch (name) {
		case 'circuit': return circuit(a);
		case 'connect': return connect(a);
		case 'view': return view(a);
		case 'show': return show(a);
		case 'mark': return mark(a, b);
		case 'merge': return merge(a, b);
		case 'burn': burn(a, b ?? true); return wait(0.4);
		case 'wait': return wait(a);
		case 'tag': return tag(a);
		case 'card': return card(a);
		case 'uncard': return card(null);
		case 'board': return board(a);
		case 'line': line(a); return wait(0.3);
		case 'unboard': return board(null);
	}
}
