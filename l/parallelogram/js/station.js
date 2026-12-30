// The deepening station of lesson 26 (RayNeo glasses mirror this screen, large; an ordinary film, not stereo).
// Night harbour on black (black is see-through in the glasses). Two tugs pull a ship: each pull is an arrow of
// light on the water, the parallelogram is built from them, and the ship sails along its diagonal.
// Everything is computed from F (newtons are relative) and the angles: the diagonal is the sum, always.
// Tests: ?fast (no waiting), ?auto (starts by itself), ?from=n (jumps to beat n).
import {makeStage} from './stage3d.js?v=3012-p1';
import {makeKit} from './kit3d.js?v=3012-p1';
import {STATION} from './content.js?v=3012-p1';

const Q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s), FROM = Number(Q.get('from') ?? 0);
let FAST = Q.has('fast');
const hashText = (s) => { let h = 5381; for (const ch of s) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0; return h.toString(16); };
const EP = STATION.episodes[0], C1 = 0xFFB547, C2 = 0xB06CFF, NET = 0x3DDC97, RAD = Math.PI / 180;
const AU = new Audio(); let VOICE = {};
const voiceReady = fetch('../voice/index.json').then((r) => (r.ok ? r.json() : {})).then((v) => { VOICE = v; }).catch(() => {});
const wait = (sec) => new Promise((r) => setTimeout(r, FAST ? 0 : sec * 1000));
async function speak(s) {
	$('#cap').textContent = s; $('#cap').classList.toggle('on', !!s); if (FAST) return;
	const f = VOICE[hashText(s)];
	if (f) { AU.src = `../voice/${f}`; if (await AU.play().then(() => true).catch(() => false)) { await new Promise((r) => { AU.onended = r; AU.onerror = r; }); return; } }
	await new Promise((r) => setTimeout(r, 900 + s.split(/\s+/).length * 420));
}
let S, K, THREE, W; const anim = (sec, fn, o) => S.anim(sec, fn, o);
// ---- State: two pulls (size, angle from the ship's bow line), and where the ship is.
const P = {F1: 5, a1: 42, F2: 3.2, a2: -30, U: 1.25, x: 0, z: 0, spd: 0};
const v1 = () => [P.F1 * Math.cos(P.a1 * RAD), P.F1 * Math.sin(P.a1 * RAD)], v2 = () => [P.F2 * Math.cos(P.a2 * RAD), P.F2 * Math.sin(P.a2 * RAD)];
const total = () => { const a = v1(), b = v2(); return [a[0] + b[0], a[1] + b[1]]; };
const at = (v, y = 0.3) => new THREE.Vector3(v[0] * P.U, y, -v[1] * P.U);
const O = {}; // the objects

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({color, roughness: 0.55, metalness: 0.15, ...o});
const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({color, transparent: true, opacity, toneMapped: false, depthWrite: opacity > 0.9});
const box = (g, w, h, d, m, x, y, z) => { const o = new THREE.Mesh(K.roundGeo(w, h, d, Math.min(w, h, d) * 0.18), m); o.position.set(x, y, z); g.add(o); return o; };
function hull(len, wid, h, m) { // a pointed bow toward +x
	const s = new THREE.Shape(); s.moveTo(-len / 2, -wid / 2); s.lineTo(len * 0.22, -wid / 2); s.quadraticCurveTo(len * 0.42, -wid * 0.42, len / 2, 0); s.quadraticCurveTo(len * 0.42, wid * 0.42, len * 0.22, wid / 2); s.lineTo(-len / 2, wid / 2); s.closePath();
	const o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, {depth: h, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2}), m); o.rotation.x = -Math.PI / 2; return o;
}
function ship() {
	const g = new THREE.Group(); g.add(hull(6.4, 1.9, 0.75, mat(0x8a2f2a))); const d = hull(6.3, 1.8, 0.18, mat(0xe8ecf5)); d.position.y = 0.78; g.add(d);
	const cs = [0xd98a2b, 0x2f7fb8, 0x3f9a6a, 0xc9c4b2, 0x9a4b8f, 0x2f5fd0];
	for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < (i % 2 ? 2 : 1); k++) box(g, 0.86, 0.42, 0.74, mat(cs[(i * 3 + j + k * 2) % 6]), -0.75 + i * 0.92, 1.2 + k * 0.43, -0.4 + j * 0.8);
	box(g, 0.95, 1.5, 1.5, mat(0xf3f5fb), -2.35, 1.7, 0); box(g, 0.7, 0.5, 1.7, mat(0xf3f5fb), -2.25, 2.55, 0);
	for (let i = 0; i < 5; i++) { box(g, 0.05, 0.22, 0.2, glow(0xFFE9A8), -1.88, 2.55, -0.6 + i * 0.3); if (i % 2 === 0) box(g, 0.05, 0.16, 0.16, glow(0xFFD98A), -1.86, 1.75, -0.6 + i * 0.3); }
	const f = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.8, 18), mat(0xFFC928)); f.position.set(-2.7, 3.05, 0); g.add(f); return g;
}
function tug(color) {
	const g = new THREE.Group(); g.add(hull(1.7, 0.85, 0.34, mat(color))); box(g, 0.62, 0.5, 0.55, mat(0xffffff), 0.05, 0.66, 0); box(g, 0.04, 0.2, 0.42, glow(0xFFE9A8), 0.37, 0.72, 0);
	const f = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.42, 12), mat(0x222a44)); f.position.set(-0.2, 1.05, 0); g.add(f);
	const lamp = new THREE.PointLight(0xFFE0A0, 5, 5); lamp.position.set(0.5, 1.3, 0); g.add(lamp); return g;
}
// An arrow of light lying on the water.
function beam(color, r) {
	const g = new THREE.Group(), m = glow(color), h = glow(color, 0.2), bar = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 14), m), halo = new THREE.Mesh(new THREE.CylinderGeometry(r * 2.6, r * 2.6, 1, 14), h), head = new THREE.Mesh(new THREE.ConeGeometry(r * 2.8, r * 6, 20), m);
	g.add(bar, halo, head); W.add(g); const b = {g, k: 0, op: 1, L: null, v: [1, 0], draw(v = b.v) {
		b.v = v; const p = at(v, 0.35).multiplyScalar(1), L = Math.max(1e-3, Math.hypot(p.x, p.z) * b.k), hl = Math.min(r * 6, L * 0.5), u = new THREE.Vector3(p.x, 0, p.z).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), u), y = new THREE.Vector3(0, 0.35, 0);
		for (const o of [bar, halo]) { o.scale.y = Math.max(1e-3, L - hl); o.position.copy(y).addScaledVector(u, (L - hl) / 2); o.quaternion.copy(q); } head.position.copy(y).addScaledVector(u, L - hl / 2); head.quaternion.copy(q); head.scale.setScalar(hl / (r * 6));
		g.visible = b.k > 0.01 && b.op > 0.01; m.opacity = b.op; h.opacity = 0.2 * b.op; if (b.L) { b.L.pos.copy(y).addScaledVector(u, L * b.f).add(b.off); b.L.el.style.opacity = b.k > 0.6 ? b.op : 0; }
	}}; return b;
}
function lineOf(color) { const g = new THREE.Group(), m = glow(color, 0.95); W.add(g); return {g, k: 0, m, draw(p, q) { g.clear(); g.visible = m.opacity > 0.02; if (!g.visible) return; const L = p.distanceTo(q), n = Math.max(1, Math.round(L / 0.42)), u = q.clone().sub(p).normalize(); for (let i = 0; i < Math.ceil(n * this.k); i++) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, L / n * 0.6, 8), m); o.position.copy(p).addScaledVector(u, (i + 0.4) * L / n); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), u); g.add(o); } }}; }
const rope = () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 8), mat(0xE8D6A8, {emissive: 0x6b5a34})); W.add(m); return m; };
function stretch(m, a, b) { const L = a.distanceTo(b); m.scale.y = L; m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); }

function build() {
	W = new THREE.Group(); S.scene.add(W); // everything that travels with the ship
	const n = 70, geo = new THREE.PlaneGeometry(90, 90, n, n); geo.rotateX(-Math.PI / 2);
	const sea = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({color: 0x0a2a55, roughness: 0.28, metalness: 0.55, transparent: true, opacity: 0.85, flatShading: true})); S.scene.add(sea); sea.position.y = -0.12; const pos = geo.attributes.position; let t = 0;
	S.tick((dt) => { t += dt; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) + sea.position.x, z = pos.getZ(i) + sea.position.z; pos.setY(i, 0.09 * Math.sin(x * 0.7 + t * 1.1) + 0.07 * Math.sin(z * 0.9 - t * 0.8 + x * 0.3)); } pos.needsUpdate = true; for (const [i, o] of [O.ship, O.t1, O.t2, O.big].entries()) if (o) o.position.y = (i ? 0.02 : -0.05) + 0.035 * Math.sin(t * 1.3 + i * 2); });
	// lights of the quay, far away, and their stars
	const N = 260, a = new Float32Array(N * 3), c = new Float32Array(N * 3), col = [[1, 0.85, 0.5], [0.6, 0.8, 1], [1, 0.6, 0.4]]; let sd = 5; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
	for (let i = 0; i < N; i++) { const star = i > 110, th = rnd() * 6.283, r = star ? 60 : 38 + rnd() * 4; a.set([r * Math.cos(th), star ? 8 + rnd() * 34 : 0.4 + rnd() * rnd() * 5, r * Math.sin(th)], i * 3); c.set(star ? [0.8, 0.85, 1] : col[i % 3], i * 3); }
	const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(a, 3)); pg.setAttribute('color', new THREE.BufferAttribute(c, 3)); O.sky = new THREE.Points(pg, new THREE.PointsMaterial({size: 0.28, vertexColors: true, transparent: true, toneMapped: false})); S.scene.add(O.sky);
	O.ship = ship(); O.ship.position.x = -3.3; W.add(O.ship);
	O.t1 = tug(0xE07A1F); O.t2 = tug(0x7A3FD0); O.big = tug(0x1F9E68); O.big.scale.setScalar(1.35); O.r1 = rope(); O.r2 = rope(); O.r3 = rope(); W.add(O.t1, O.t2, O.big);
	O.b1 = beam(C1, 0.09); O.b2 = beam(C2, 0.09); O.b3 = beam(NET, 0.13); O.s1 = lineOf(C1); O.s2 = lineOf(C2);
	O.fill = new THREE.Mesh(new THREE.BufferGeometry(), glow(0xFFE27A, 0)); O.fill.material.side = THREE.DoubleSide; W.add(O.fill);
	O.trail = new THREE.Group(); S.scene.add(O.trail);
	// buoys stay in place, so the eye sees the ship move past them
	for (const [x, z] of [[1.5, -5.2], [6.5, 4.6], [9.5, -4.8], [13, 3.6], [-3, 4.8], [16, -5], [-6, -5]]) { const b = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.5, 14), mat(0xd8402f)); c.position.y = 0.2; const l = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), glow(0xFFD98A)); l.position.y = 0.58; b.add(c, l); b.position.set(x, 0, z); S.scene.add(b); }
	Object.assign(O, {show1: 0, show2: 0, big3: 0, fillK: 0}); place();
}
// Every object, from the state. The tugs wait beyond the arrows' tips.
function place() {
	const a = v1(), b = v2(), n = total(), A = at(a), B = at(b), N = at(n), hd = (o, v, d, k) => { const u = at(v, 0).normalize(); o.position.x = u.x * d; o.position.z = u.z * d; o.rotation.y = Math.atan2(v[1], v[0]); o.visible = k > 0.02; o.traverse((m) => { if (m.material) { m.material.transparent = true; m.material.opacity = k; } if (m.isPointLight) m.intensity = 5 * k; }); };
	O.ship.rotation.y = Math.atan2(n[1], n[0]); const back = at(n, 0).normalize().multiplyScalar(-3.35); O.ship.position.x = back.x; O.ship.position.z = back.z;
	hd(O.t1, a, P.F1 * P.U + 1.5, O.show1); hd(O.t2, b, P.F2 * P.U + 1.5, O.show2); hd(O.big, n, Math.hypot(...n) * P.U + 1.7, O.big3);
	const bow = new THREE.Vector3(0, 0.75, 0); for (const [r, t, k] of [[O.r1, O.t1, O.show1], [O.r2, O.t2, O.show2], [O.r3, O.big, O.big3]]) { r.visible = k > 0.5; stretch(r, bow, t.position.clone().setY(0.6)); }
	O.b1.draw(a); O.b2.draw(b); O.b3.draw(n); O.s1.draw(B, N); O.s2.draw(A, N);
	const y = 0.2, p = [[0, 0], a, n, b].map((v) => at(v, y)); O.fill.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 1, 2, 0, 2, 3].flatMap((i) => p[i].toArray())), 3)); O.fill.material.opacity = 0.2 * O.fillK; O.fill.visible = O.fillK > 0.01;
}
const go = (sec, fn, o) => anim(sec, (k) => { fn(k); place(); }, o);
const cam = (p, t, sec) => S.look([W.position.x + p[0], p[1], W.position.z + p[2]], [W.position.x + t[0], t[1], W.position.z + t[2]], FAST ? 0.01 : sec);
// The ship under way along the diagonal: speeds up with the net force, leaves a trail of light, the camera goes along.
async function sail(sec, dist) {
	const n = total(), L = Math.hypot(...n), u = [n[0] / L, -n[1] / L], x0 = W.position.x, z0 = W.position.z, c0 = S.camera.position.clone(), t0 = S.target.clone(); let last = 0;
	await anim(FAST ? 0.01 : sec, (k) => { const d = dist * k * k * (3 - 2 * k), dx = u[0] * d, dz = u[1] * d; W.position.set(x0 + dx, 0, z0 + dz); S.camera.position.set(c0.x + dx * 0.8, c0.y, c0.z + dz * 0.8); S.target.set(t0.x + dx * 0.8, t0.y, t0.z + dz * 0.8); S.camera.lookAt(S.target); O.sky.position.set(W.position.x, 0, W.position.z); while (d - last > 0.45) { last += 0.45; const o = new THREE.Mesh(new THREE.CircleGeometry(0.11, 16), glow(NET, 0.9)); o.rotation.x = -Math.PI / 2; o.position.set(x0 + u[0] * last, 0.22, z0 + u[1] * last); O.trail.add(o); } }, {easing: (t) => t});
}
const TOP = [[4.2, 13.5, 7.5], [2.6, 0, 0]], LOW = [[-7.5, 4.2, 9.5], [1.2, 0.6, 0]];
const DO = {
	async harbor() { S.setView([-13, 3, 13], [-3, 1, 0]); await cam([-6, 3.4, 11.5], [-2, 1, 0], 6); },
	async tugs() { cam(...LOW, 5); for (const k of ['show1', 'show2']) await go(1.6, (t) => { O[k] = t; }); },
	async think() { await cam([1, 9, 10], [2.2, 0.3, 0], 4); const L = S.label('?', [3.6, 2.6, 0], {cls: 'think', anchor: W}); await wait(4); L.remove(); },
	async arrows() { cam(...TOP, 3); O.b1.L = S.label('כוח 1', [0, 0, 0], {cls: 'f1', anchor: W}); O.b2.L = S.label('כוח 2', [0, 0, 0], {cls: 'f2', anchor: W}); Object.assign(O.b1, {f: 0.6, off: new THREE.Vector3(-0.9, 0, -0.7)}); Object.assign(O.b2, {f: 0.6, off: new THREE.Vector3(-0.6, 0, 0.9)}); await go(1.5, (t) => { O.b1.k = t; }); await go(1.5, (t) => { O.b2.k = t; }); },
	async sides() { await go(1.7, (t) => { O.s1.k = t; }); await go(1.7, (t) => { O.s2.k = t; }); await go(0.8, (t) => { O.fillK = t; }); },
	async diag() { O.b3.L = S.label('הכוח השקול', [0, 0, 0], {cls: 'nt', anchor: W}); Object.assign(O.b3, {f: 0.62, off: new THREE.Vector3(0, 0.9, 0)}); await go(2.2, (t) => { O.b3.k = t; }); },
	async sail() { await sail(6.5, 5); },
	async near() { const [a, b] = [P.a1, P.a2]; await go(4, (t) => { P.a1 = a + (17 - a) * t; P.a2 = b + (-15 - b) * t; }); },
	async far() { const [a, b] = [P.a1, P.a2]; cam([3.2, 18, 9], [1.4, 0, 0], 4); await go(5, (t) => { P.a1 = a + (80 - a) * t; P.a2 = b + (-68 - b) * t; }); },
	async swap() { const [a, b] = [P.a1, P.a2]; cam(...TOP, 2.5); await go(1.8, (t) => { P.a1 = a + (42 - a) * t; P.a2 = b + (-30 - b) * t; }); await go(2.2, (t) => { O.show1 = O.show2 = 1 - t; O.b1.op = O.b2.op = 1 - t; O.s1.m.opacity = O.s2.m.opacity = 0.95 * (1 - t); O.fillK = 1 - t; }); await go(1.6, (t) => { O.big3 = t; }); },
	async sail2() { cam([-6, 6.5, 11], [2.4, 0.4, 0], 2.4); await wait(2.5); await sail(6, 5); },
};
export async function film() {
	const f0 = FAST; window.__station = {beat: -1};
	for (const [i, b] of EP.beats.entries()) { window.__station.beat = i; FAST = S.fast = f0 || i < FROM; await Promise.all([speak(b.s), (async () => { for (const d of b.do) await DO[d](); })()]); await wait(0.5); }
	$('#cap').classList.remove('on'); window.__station.done = true;
}
export async function boot() {
	await voiceReady; $('#eptitle').textContent = EP.title;
	S = makeStage($('#stage')); K = makeKit(S); THREE = S.THREE; S.fast = FAST; S.scene.background = new THREE.Color(0x000000); S.hemi.intensity = 0.5; S.sun.intensity = 1.5; S.sun.color.set(0xbfd2ff); S.renderer.shadowMap.enabled = false;
	build(); S.setView([-13, 3, 13], [-3, 1, 0]); window.__S = S; window.__O = O;
	const start = async () => {
		$('#start').hidden = true;
		try { document.documentElement.requestFullscreen?.()?.catch?.(() => {}); } catch {}
		try { navigator.wakeLock?.request('screen')?.catch?.(() => {}); } catch {}
		const first = VOICE[hashText(EP.beats[0].s)]; // sound is unlocked by this tap
		if (first) { AU.src = `../voice/${first}`; AU.muted = true; AU.play().then(() => { AU.pause(); AU.muted = false; }).catch(() => { AU.muted = false; }); }
		const cd = $('#count'); cd.hidden = false; for (let n = FAST || FROM ? 0 : 5; n > 0; n--) { cd.querySelector('b').textContent = n; await wait(1); } cd.hidden = true; AU.muted = false;
		await film(); $('#done').hidden = false; setTimeout(() => { if (!Q.has('fast')) location.reload(); }, 12000); // ready for the next student
	};
	$('#go').onclick = start; $('#go').disabled = false; $('#go').textContent = 'התחל'; if (Q.has('auto')) start();
}
