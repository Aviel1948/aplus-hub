// The 3D force stage of lesson 26: an ice rink seen from above like a page of the notebook. A force
// v = [right, up] is an arrow on the ice; right is +x, up is −z. Every arrow in a scene has one scale (U units per newton).
// The parallelogram is drawn from the data: side(i) starts at the other arrow's tip, diag is the sum.
import {makeStage} from './stage3d.js?v=3012-p1';
import {makeKit} from './kit3d.js?v=3012-p1';
import {net as sum, len, one, steps} from './vec.js?v=3012-p1';

export const COL = [0xFFB547, 0xB06CFF, 0x4FB6FF], NET = 0x3DDC97;
const CLS = ['pl', 'mi', 'bl'], KIDS = [['#FF8A5B', '#5b3a22'], ['#4FB6FF', '#2a1a0e'], ['#FFD54A', '#7a4a1e']];
const H = 0.62; // the height of the arrows above the ice
let S, K, THREE, tagEl, stepEl, cardEl, world, fixed, gen = 0, abortRes, abortP = new Promise((r) => { abortRes = r; }), SC = null;

// [[…]] is maths: left to right, with indices.
export const rich = (t) => String(t).replace(/\[\[(.+?)\]\]([.,:?!]?)/g, (_, m, p) => `<span class="nb0"><span class="m">${m.replace(/F(\d)/g, 'F<sub>$1</sub>')}</span>${p}</span>`);
const nm = (i) => `F<sub>${i + 1}</sub>`;
const V = (p, h = H) => new THREE.Vector3(p[0] * SC.U, h, -p[1] * SC.U);
const add = (a, b) => [a[0] + b[0], a[1] + b[1]], mul = (a, k) => [a[0] * k, a[1] * k];
const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const anim = (sec, fn, o) => Promise.race([S.anim(sec, fn, o), abortP.then(() => fn(1))]);
const wait = (sec) => Promise.race([S.wait(sec), abortP]);
export function abort() { gen++; abortRes(); abortP = new Promise((r) => { abortRes = r; }); }

const div = (c, root) => { const d = document.createElement('div'); d.className = c; root.appendChild(d); return d; };
export function init(root, {fast = false} = {}) {
	S = makeStage(root); THREE = S.THREE; S.fast = fast; K = makeKit(S); S.gradient('#5d86c4', '#1a2f6e');
	rink();
	fixed = new THREE.Group(); world = new THREE.Group(); S.scene.add(fixed, world);
	tagEl = div('stage-tag', root); stepEl = div('stage-steps', root); cardEl = div('stage-card', root);
	stepEl.innerHTML = ['מאותה נקודה', 'משלימים למקבילית', 'חץ באלכסון'].map((t, i) => `<span data-i="${i + 1}"><b>${i + 1}</b>${t}</span>`).join('');
	SC = {U: 1, a: [], sides: [], net: null};
	S.setView([1, 10, 9], [0, 0, 0]); window.__stage = S;
	// the picture fits again whenever the stage changes its shape
	let t = 0; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => SC.view && frame(...SC.view, 0.35), 120); }).observe(root);
}
function rink() {
	const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
	const gr = g.createRadialGradient(512, 512, 60, 512, 512, 720); gr.addColorStop(0, '#dcebf7'); gr.addColorStop(1, '#9fbfdf'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
	let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
	for (let i = 0; i < 240; i++) { g.strokeStyle = `rgba(110,150,195,${0.06 + rnd() * 0.12})`; g.lineWidth = 0.5 + rnd(); g.beginPath(); const x = rnd() * 1024, y = rnd() * 1024, a = rnd() * 6.3; g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 60, y + Math.sin(a) * 60, x + Math.cos(a + 0.5) * 120, y + Math.sin(a + 0.5) * 120); g.stroke(); }
	const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
	const ice = new THREE.Mesh(new THREE.PlaneGeometry(70, 50), new THREE.MeshStandardMaterial({map: tex, color: 0x7f9ec8, roughness: 0.35})); ice.rotation.x = -Math.PI / 2; ice.receiveShadow = true; S.scene.add(ice);
	const wall = new THREE.Mesh(K.roundGeo(70, 1.1, 0.3, 0.1), new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.5})); wall.position.set(0, 0.55, -14); S.scene.add(wall);
}
// The inner tube: a striped ring.
function tube(r = 0.62) {
	const g = new THREE.Group();
	for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.36, 14, 12, Math.PI / 4), new THREE.MeshStandardMaterial({color: i % 2 ? 0xffffff : 0xE8503A, roughness: 0.4})); m.rotation.set(-Math.PI / 2, 0, i * Math.PI / 4); m.castShadow = true; g.add(m); }
	g.position.y = r * 0.36; return g;
}
// A child pulling along +x (leaning back), turned by the caller.
function kid([shirt, hair]) {
	const g = new THREE.Group(), M = (color) => new THREE.MeshStandardMaterial({color: new THREE.Color(color), roughness: 0.7}), put = (geo, m, x, y, z, rz = 0, to = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.z = rz; o.castShadow = true; to.add(o); return o; };
	const cloth = M(shirt), lean = new THREE.Group(); g.add(lean);
	for (const z of [-0.16, 0.16]) put(new THREE.CapsuleGeometry(0.11, 0.6, 4, 10), M('#2b3a67'), 0.12, 0.4, z, 0.25);
	put(new THREE.CapsuleGeometry(0.26, 0.55, 6, 14), cloth, 0, 1.15, 0, 0, lean); put(new THREE.SphereGeometry(0.25, 20, 16), M('#f2c9a0'), 0, 1.78, 0, 0, lean);
	put(new THREE.SphereGeometry(0.265, 20, 12, 0, 6.3, 0, 1.73), M(hair), 0, 1.8, 0, -0.3, lean);
	for (const z of [-0.2, 0.2]) put(new THREE.CapsuleGeometry(0.08, 0.5, 4, 8), cloth, -0.3, 1.05, z * 0.7, 1.25, lean);
	lean.rotation.z = -0.32; lean.position.x = 0.15; return g;
}
// ---- Arrows: from `from` along v (newtons), k of it drawn, moved sideways by o units.
function arrow({v, from = [0, 0], color, cls, label, k = 1, o = 0, r = 0.09, parent = world}) {
	const mat = new THREE.MeshStandardMaterial({color, emissive: color, emissiveIntensity: 0.25, roughness: 0.5, transparent: true, toneMapped: false});
	const bar = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 14), mat), head = new THREE.Mesh(new THREE.ConeGeometry(r * 2.7, 0.5, 20), mat), g = new THREE.Group();
	g.add(bar, head); parent.add(g);
	const a = {v, from, k, o, op: 1, mat, g, label, L: label ? S.label('', [0, 0, 0], {cls: `plain al ${cls}`, anchor: parent}) : null};
	a.draw = () => {
		const n = len(a.v) || 1e-6, u = mul(a.v, 1 / n), side = [-u[1], u[0]], b = V(a.from), L = Math.max(1e-3, n * SC.U * a.k), hl = Math.min(0.5, L * 0.5), dir = new THREE.Vector3(u[0], 0, -u[1]);
		b.add(new THREE.Vector3(side[0], 0, -side[1]).multiplyScalar(a.o));
		bar.scale.set(1, Math.max(1e-3, L - hl), 1); bar.position.copy(b).addScaledVector(dir, (L - hl) / 2); head.position.copy(b).addScaledVector(dir, L - hl / 2); head.scale.setScalar(hl / 0.5);
		bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); head.quaternion.copy(bar.quaternion);
		g.visible = a.k > 0.01; mat.opacity = a.op;
		if (a.L) { const s = a.lab ?? 1, q = b.clone().addScaledVector(dir, L * (a.at ?? 0.62)); q.add(new THREE.Vector3(side[0], 0, -side[1]).multiplyScalar(s * 0.62)); a.L.pos.copy(q); a.L.set(typeof a.label === 'function' ? a.label(a) : a.label); a.L.el.style.opacity = a.k > 0.5 ? a.op : 0; }
	};
	a.remove = () => { parent.remove(g); a.L?.remove(); };
	a.draw(); return a;
}
// A dashed line on the ice between two points (newtons).
function dash(p, q, color = 0xffffff, r = 0.05) {
	const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({color, transparent: true}); world.add(g);
	const d = {p, q, k: 0, g, draw() {
		g.clear(); const A = V(d.p, H - 0.04), B = V(d.q, H - 0.04), L = A.distanceTo(B), n = Math.max(1, Math.round(L / 0.36)); if (L < 0.02) return; const u = B.clone().sub(A).normalize();
		for (let i = 0; i < Math.ceil(n * d.k); i++) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L / n * 0.6, 8), m); o.position.copy(A).addScaledVector(u, (i + 0.4) * L / n); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), u); g.add(o); }
	}, remove() { world.remove(g); }};
	return d;
}
// ---- A scene -------------------------------------------------------------------------------------------
const size = (a) => (a.v[0] && a.v[1] ? '' : ` = ${one(len(a.v))} N`);
const forceLabel = (i) => (a) => `<span class="num">${nm(i)}${size(a)}</span>`;
export async function scene(o) {
	gen++; K.clear(); world.clear(); fixed.clear(); world.position.set(0, 0, 0);
	const f = o.f.map((x) => x.v), n = sum(f);
	const pts = [[0, 0], n, ...f, ...(o.kids ? f.map((v) => mul(v, 1 + 2.1 / len(v))) : [])], ext = Math.max(...pts.flat().map(Math.abs));
	SC = {U: Math.min(1, 6.5 / ext), a: [], sides: [], net: null, f, o};
	if (o.grid) grid(Math.max(5, Math.ceil(ext) + 1));
	const body = tube(o.kids ? 0.62 : 0.4); world.add(body); SC.body = body;
	f.forEach((v, i) => {
		const same = f.map((w, j) => [w, j]).filter(([w]) => Math.abs(w[0] * v[1] - w[1] * v[0]) < 1e-6 && w[0] * v[0] + w[1] * v[1] > 0).map(([, j]) => j), lane = same.indexOf(i) - (same.length - 1) / 2;
		const s = Math.sign(v[0] * n[1] - v[1] * n[0]) || 1; // the label goes to the side away from the diagonal
		const a = arrow({v, color: COL[i], cls: CLS[i], label: o.kids ? `<span class="num">${nm(i)}</span>` : forceLabel(i), k: o.hide ? 0 : 1, o: lane * 0.55});
		a.lab = same.length > 1 ? (lane > 0 ? 1 : -1) : -s; a.draw(); SC.a.push(a);
		if (o.kids && o.f[i].who) {
			const p = V(mul(v, 1 + 1.5 / len(v)), 0), kd = kid(KIDS[i]); kd.position.copy(p); kd.rotation.y = Math.atan2(v[1], v[0]); world.add(kd);
			world.add(K.bar(V(mul(v, 0.6 / len(v)), 0.4).toArray(), V(mul(v, 1 + 1.2 / len(v)), 0.95).toArray(), 0xd9c7a0, 0.045));
			S.label(`<b>${o.f[i].who}</b>`, [p.x, 2.5, p.z], {cls: 'plain kn', anchor: world});
		}
	});
	if (o.para && !o.grid2) { for (const i of [0, 1]) await side(i, 0.01); await fill({}, 0.01); if (!o.noNet && !o.kids) await diag({}, 0.01); }
	await frame(pts, o.cam, 0.9);
}
function grid(n) {
	const U = SC.U, g = new THREE.Group(), m = new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.42});
	for (let i = -n; i <= n; i++) for (const t of [0, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(t ? 0.03 : 2 * n * U, 0.01, t ? 2 * n * U : 0.03), m); b.position.set(t ? i * U : 0, 0.03, t ? 0 : i * U); g.add(b); }
	fixed.add(g); SC.gridN = n;
}
let camN = 0; // only the newest camera move counts
async function frame(pts, cam = 'top', sec = 0.9) {
	const xs = pts.map((p) => p[0] * SC.U), ys = pts.map((p) => p[1] * SC.U), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
	const hw = (Math.max(...xs) - Math.min(...xs)) / 2 + 1.7, hh = (Math.max(...ys) - Math.min(...ys)) / 2 + 1.5, t = Math.tan(20 * Math.PI / 180), d = Math.max(hh / t, hw / (t * (S.camera.aspect || 1.7)), 7) * (cam === 'story' ? 1.02 : 1);
	const dir = cam === 'story' ? [0, 0.72, 0.69] : [0, 0.976, 0.218];
	SC.first = true; SC.view = [pts, cam]; 
	const my = ++camN, p0 = S.camera.position.clone(), t0 = S.target.clone(), p1 = new THREE.Vector3(cx + dir[0] * d, dir[1] * d, -cy + dir[2] * d), t1 = new THREE.Vector3(cx, 0.3, -cy);
	await S.anim(S.fast ? 0.01 : sec, (k) => { if (my !== camN) return; S.camera.position.lerpVectors(p0, p1, k); S.target.lerpVectors(t0, t1, k); S.camera.lookAt(S.target); });
}
// ---- Moves ------------------------------------------------------------------------------------------------
async function showOne(i) { const a = SC.a[i]; await anim(1, (k) => { a.k = k; a.draw(); }); }
async function side(i, sec = 1.2) { // parallel to force i, from the tip of the other force
	const j = 1 - i, d = dash(SC.a[j].v, add(SC.a[j].v, SC.a[i].v), COL[i]); SC.sides[i] = d;
	await anim(sec, (k) => { d.k = k; d.draw(); });
}
async function fill(_, sec = 0.6) {
	const geo = new THREE.BufferGeometry(), m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({color: 0xFFE27A, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false})); world.add(m);
	SC.fill = {m, draw() { const [a, b] = [SC.a[0].v, SC.a[1].v], p = [[0, 0], a, add(a, b), b].map((q) => V(q, H - 0.12)); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 1, 2, 0, 2, 3].flatMap((i) => p[i].toArray())), 3)); }};
	SC.fill.draw(); await anim(sec, (k) => { m.material.opacity = 0.3 * k; });
}
const netLabel = (mode) => (a) => `<span class="num">ΣF${mode === 'ask' ? ' = ?' : mode === 'size' ? ` = ${one(len(a.v))} N` : ''}</span>`;
async function diag({ask, size: sz} = {}, sec = 1.4) {
	SC.net?.remove(); const a = SC.net = arrow({v: sum(SC.a.map((x) => x.v)), color: NET, cls: 'nt', label: netLabel(ask ? 'ask' : sz ? 'size' : ''), k: 0, r: 0.12}); a.at = 0.5; a.lab = 0.9; if (SC.a.length === 1) { a.o = 0.55; a.lab = 2; }
	await anim(sec, (k) => { a.k = k; a.draw(); });
}
async function wrongDiag() { const d = dash(SC.a[0].v, SC.a[1].v, 0xFF6B6B, 0.07); await anim(1, (k) => { d.k = k; d.draw(); }); const p = V(mul(add(SC.a[0].v, SC.a[1].v), 0.5)); S.label('לא זה', [p.x + 0.9, H, p.z + 0.5], {cls: 'cx', anchor: world}); }
// The way of a force in squares: right/left, then up/down.
async function legs(i) {
	const v = i === 'net' ? sum(SC.a.map((a) => a.v)) : SC.a[i].v, c = i === 'net' ? NET : COL[i], corner = [v[0], 0];
	if (i === 'net') { SC.legs?.forEach((d) => d.remove()); SC.legL?.forEach((l) => l.remove()); }
	SC.legs ??= []; SC.legL ??= [];
	for (const [p, q, w] of [[[0, 0], corner, [v[0], 0]], [corner, v, [0, v[1]]]]) {
		if (!len(w)) continue; const d = dash(p, q, c, 0.075); SC.legs.push(d); await anim(0.9, (k) => { d.k = k; d.draw(); });
		const m = V(mul(add(p, q), 0.5)); SC.legL.push(S.label(steps(w), w[0] ? [m.x, H, m.z + 0.5] : [m.x + 0.95, H, m.z], {cls: `cx`, anchor: world}));
	}
}
function redraw() { SC.a.forEach((a) => a.draw()); SC.sides.forEach((d, i) => { d.p = SC.a[1 - i].v; d.q = add(SC.a[1 - i].v, SC.a[i].v); d.draw(); }); SC.fill?.draw(); if (SC.net) { SC.net.v = sum(SC.a.map((a) => a.v)); SC.net.draw(); } }
async function turn(deg) {
	const [a, b] = SC.a, L = len(b.v), a0 = Math.atan2(b.v[1], b.v[0]), base = Math.atan2(a.v[1], a.v[0]), a1 = base + deg * Math.PI / 180;
	if (!SC.wide) { SC.wide = true; frame([[len(a.v) + L, 0], [-L, 0], [0, L]], 'top', 1.2); }
	if (SC.chained) { SC.chained = false; b.from = [0, 0]; a.o = b.o = 0; SC.net.o = 0; }
	b.label = `<span class="num">${nm(1)} = ${one(L)} N</span>`; SC.net.label = netLabel('size');
	await anim(2.4, (k) => { const t = a0 + (a1 - a0) * k; b.v = [L * Math.cos(t), L * Math.sin(t)]; redraw(); });
	if (deg === 0 || deg === 180) await chain();
}
// Forces on one line, head to tail, and what is left (green) beside them.
async function chain() {
	const s = SC.a.map((a) => ({a, f0: a.from, o0: a.o})), base = Math.atan2(SC.a[0].v[1], SC.a[0].v[0]), sgn = (v) => (v[0] * Math.cos(base) + v[1] * Math.sin(base) >= 0 ? 1 : -1); let t = [0, 0]; SC.chained = true;
	for (const x of s) { x.f1 = t; t = add(t, x.a.v); }
	const lane = SC.a.some((a) => sgn(a.v) < 0) ? 0.3 : 0;
	frame([[0, 0], t, ...s.flatMap((x) => [x.f1, x.a.v])], 'top', 1.2);
	await anim(1.3, (k) => s.forEach((x) => { x.a.from = lerp(x.f0, x.f1, k); x.a.o = x.o0 + ((sgn(x.a.v) > 0 ? lane : lane) - x.o0) * k; if (sgn(x.a.v) < 0) x.a.o = x.o0 + (lane + 0.0 - x.o0) * k; x.a.lab = 1; x.a.draw(); }));
	const n = sum(SC.a.map((a) => a.v)); SC.net?.remove(); SC.net = null;
	if (len(n) < 1e-6) { S.label('<span class="num">ΣF = 0</span>', [0, H, 1.6], {cls: 'zero', anchor: world}); return; }
	const a = SC.net = arrow({v: n, color: NET, cls: 'nt', label: netLabel('size'), k: 0, r: 0.12, o: -0.55}); a.lab = -1.5; a.at = 0.5; if (Math.abs(n[1]) > 0.01) a.lab = -2;
	await anim(0.9, (k) => { a.k = k; a.draw(); });
}
// Several forces on the same line become one, before the parallelogram.
async function reduce() {
	const xs = SC.a.filter((a) => a.v[0]), ys = SC.a.filter((a) => a.v[1]);
	const g0 = gen;
	for (const g of [xs, ys]) {
		if (g.length < 2) continue; if (g0 !== gen) return; const n = sum(g.map((a) => a.v)), [first, ...rest] = g, v0 = first.v;
		await anim(1.3, (k) => { first.v = len(lerp(v0, n, k)) < 1e-3 ? [1e-3, 0] : lerp(v0, n, k); first.o *= 1 - k; first.op = len(n) ? 1 : 1 - k; first.draw(); rest.forEach((r) => { r.op = 1 - k; r.draw(); }); });
		rest.forEach((r) => r.remove()); SC.a = SC.a.filter((a) => !rest.includes(a)); if (!len(n)) { first.remove(); SC.a = SC.a.filter((a) => a !== first); } else first.label = `<span class="num">${one(len(n))} N</span>`, first.draw();
	}
}
async function tri() {
	const n = SC.net.v, c = SC.a[0].v, g = new THREE.Group(), u = 0.42; world.add(g);
	for (const [p, q] of [[[0, 0], c], [c, n], [n, [0, 0]]]) g.add(K.bar(V(p, H + 0.05).toArray(), V(q, H + 0.05).toArray(), 0xFFFFFF, 0.05));
	const sx = -Math.sign(c[0]) * u, sy = Math.sign(n[1]) * u, C = V(c, H + 0.05); g.add(K.bar([C.x + sx, C.y, C.z], [C.x + sx, C.y, C.z - sy], 0xFFFFFF, 0.04), K.bar([C.x, C.y, C.z - sy], [C.x + sx, C.y, C.z - sy], 0xFFFFFF, 0.04)); SC.tri = g;
}
// The squares on the two sides (the Pythagorean theorem, as in the lesson they had).
async function squares() {
	const [x, y] = SC.net.v, sq = (cx, cy, s, c, t) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s * SC.U, s * SC.U), new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false})); m.rotation.x = -Math.PI / 2; m.position.copy(V([cx, cy], 0.1)); world.add(m); const L = S.label(t, V([cx, cy], 0.2), {cls: 'cx'}); L.el.style.opacity = 0; return [m, L]; };
	const all = [sq(x / 2, -x / 2, x, COL[0], `<span class="num">${x}²</span>`), sq(x + y / 2, y / 2, y, COL[1], `<span class="num">${y}²</span>`)];
	SC.a[0].lab = 1; SC.a[0].draw();
	frame([[0, y], [x + y, -x]], 'top', 1.2);
	await anim(1.4, (k) => all.forEach(([m, L]) => { m.material.opacity = 0.55 * k; L.el.style.opacity = k; }));
}
async function reveal() { SC.net.label = netLabel('size'); SC.net.draw(); await pulse('net'); }
async function pulse(i) { const a = i === 'net' ? SC.net : SC.a[i]; if (!a) return; await anim(0.9, (k) => { a.mat.emissiveIntensity = 0.25 + Math.sin(k * Math.PI) * 1.1; }); }
// The body goes the way the net force points (faster and faster), leaves a trail, and comes back.
async function move() {
	const n = sum(SC.a.map((a) => a.v)); if (len(n) < 1e-6) return; const u = mul(n, 1 / len(n)), D = 2.6, g = gen, trail = new THREE.Group(); fixed.add(trail);
	let last = 0; await anim(2.2, (k) => { const d = D * k * k; world.position.set(u[0] * d, 0, -u[1] * d); while (d - last > 0.3) { last += 0.3; const o = new THREE.Mesh(new THREE.CircleGeometry(0.08, 14), new THREE.MeshBasicMaterial({color: NET})); o.rotation.x = -Math.PI / 2; o.position.set(u[0] * last, 0.05, -u[1] * last); trail.add(o); } }, {easing: (t) => t});
	await wait(0.9); if (g !== gen) return; await anim(0.9, (k) => world.position.set(u[0] * D * (1 - k), 0, -u[1] * D * (1 - k)));
}
export const step = (i) => { stepEl.classList.toggle('on', i > 0); for (const s of stepEl.children) { const k = +s.dataset.i; s.classList.toggle('now', k === i); s.classList.toggle('done', k < i); } };
export const tag = (t) => { tagEl.innerHTML = t ? rich(t) : ''; tagEl.classList.toggle('on', !!t); };
export function card(c) { cardEl.innerHTML = c ? `<div class="kick">${c.kick ?? ''}</div><div class="pre">${c.pre ?? ''}</div><div class="main">${c.main}</div><div class="post">${c.post ?? ''}</div>` : ''; cardEl.classList.toggle('on', !!c); }
export function clearAll() { tag(''); step(0); card(null); }
const MOVES = {scene, showOne, side, fill: () => fill(), diag, legs, turn, chain, tri, squares, reveal, pulse, move, wrongDiag, step, tag, card, net: () => diag({}), think: (s) => { tag('חושבים רגע...'); return wait(s).then(() => tag('')); }};
export const run = ([c, a]) => MOVES[c](a);
// ---- Exercises ----------------------------------------------------------------------------------------------
let CUR = null; // the exercise on the stage: a late solution of the one before is dropped
export function figure(it) { CUR = it.id ?? null; abort(); clearAll(); return scene({f: it.f.map((v) => (v.v ? v : {v})), grid: true, cam: 'top', para: it.para, noNet: it.noNet}); }
export async function solve(it) { // stops by itself when another figure comes
	if ((it.id ?? null) !== CUR) return; tapOff?.(); const g = gen, on = () => g === gen, f = SC.a.map((a) => a.v), onLine = f.every((v) => Math.abs(v[0] * f[0][1] - v[1] * f[0][0]) < 1e-6);
	if (onLine) return chain();
	if (SC.a.length > 2) await reduce();
	if (!on()) return;
	if (SC.a.length === 1) { await diag({size: true}); return; }
	if (!SC.fill) for (const m of [() => side(0, 0.8), () => side(1, 0.8), () => fill()]) { await m(); if (!on()) return; }
	await diag({size: it.kind !== 'tap'});
}
// Touch a corner of the grid: resolves with [right, up], and marks it.
let tapOff = null;
export function tapCorner(onPick) {
	tapOff?.(); let mark = null; const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.03), hit = new THREE.Vector3();
	const down = (e) => {
		if (!S.ray(e).intersectPlane(pl, hit)) return; const p = [Math.round(hit.x / SC.U), Math.round(-hit.z / SC.U)]; if (Math.max(...p.map(Math.abs)) > SC.gridN) return;
		mark ??= (() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 16), new THREE.MeshStandardMaterial({color: NET, emissive: NET, emissiveIntensity: 0.6})); world.add(m); return m; })(); mark.position.copy(V(p, 0.12)); onPick(p);
	};
	S.canvas.addEventListener('pointerdown', down); S.canvas.style.cursor = 'pointer';
	tapOff = () => { S.canvas.removeEventListener('pointerdown', down); S.canvas.style.cursor = ''; if (mark) world.remove(mark); tapOff = null; };
	return tapOff;
}
// Where a grid point is on the screen (tests).
export function screenOf(p) { const v = V(p, 0.03).project(S.camera), r = S.canvas.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }
// The sketch as it looks in the notebook, on squared paper.
export function sketch(f, n, {para = true} = {}) {
	const pts = [[0, 0], n, ...f], x0 = Math.min(...pts.map((p) => p[0])) - 1, x1 = Math.max(...pts.map((p) => p[0])) + 1, y0 = Math.min(...pts.map((p) => p[1])) - 1, y1 = Math.max(...pts.map((p) => p[1])) + 1, c = Math.min(30, 420 / (x1 - x0), 260 / (y1 - y0)), X = (x) => (x - x0) * c, Y = (y) => (y1 - y) * c, col = ['#c26a00', '#7a2fd0', '#1f78c8'];
	let s = ''; for (let x = x0; x <= x1; x++) s += `<path d="M${X(x)} 0V${Y(y0)}" class="gl"/>`; for (let y = y0; y <= y1; y++) s += `<path d="M0 ${Y(y)}H${X(x1)}" class="gl"/>`;
	const ar = (a, b, cl, w) => { const [ax, ay, bx, by] = [X(a[0]), Y(a[1]), X(b[0]), Y(b[1])], L = Math.hypot(bx - ax, by - ay); if (L < 1) return ''; const ux = (bx - ax) / L, uy = (by - ay) / L, h = Math.min(11, L * 0.5); return `<path d="M${ax} ${ay}L${bx - ux * h} ${by - uy * h}" stroke="${cl}" stroke-width="${w}"/><path d="M${bx} ${by}L${bx - ux * h - uy * h * 0.5} ${by - uy * h + ux * h * 0.5}L${bx - ux * h + uy * h * 0.5} ${by - uy * h - ux * h * 0.5}Z" fill="${cl}"/>`; };
	const g = [f.filter((v) => v[0] && !v[1]), f.filter((v) => v[1] && !v[0])], two = f.length === 2 ? f : g.map((k) => k.reduce(add, [0, 0]));
	if (para && len(two[0]) && len(two[1])) s += two.map((v, i) => `<path d="M${X(two[1 - i][0])} ${Y(two[1 - i][1])}L${X(n[0])} ${Y(n[1])}" class="ds"/>`).join('');
	const same = (v, i) => f.slice(0, i).filter((w) => w[0] * v[1] === w[1] * v[0] && w[0] * v[0] + w[1] * v[1] > 0).length * 0.28;
	s += f.map((v, i) => { const o = same(v, i), d = v[0] && !v[1] ? [0, o] : [o, 0]; return ar(d, add(v, d), col[i], 3); }).join('');
	const off = !para && len(n) ? (n[0] ? [0, -0.35] : [-0.35, 0]) : [0, 0];
	return `<svg class="sk" viewBox="-2 -2 ${X(x1) + 4} ${Y(y0) + 4}" style="max-width:${Math.round(X(x1) + 4)}px" direction="ltr">${s}${ar(off, add(n, off), '#0c8a55', 4)}<circle cx="${X(0)}" cy="${Y(0)}" r="4"/></svg>`;
}

export const isOn = (it) => (it.id ?? null) === CUR;
