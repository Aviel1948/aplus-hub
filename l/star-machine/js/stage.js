import * as THREE from 'three';
import {RING, U, TAU, place, laps} from './math.js';
let R, S, cam, host, ring, gear, pen, disc, ghost, marks, layers = [], line = null, ortho;
export const M = {r: 15, hole: 0.9, a: 0, dir: 1, drag: false, end: TAU, color: '#fff', pal: null, onTurn: null, onCorner: null};
const toothed = (n, rad, inward, out) => { // tooth profile; the gear has a tooth at angle 0, the ring a gap there
	const p = out ? new THREE.Shape() : new THREE.Path(), h = 0.085, st = TAU / n;
	const prof = [[-0.32, -h], [-0.16, h], [0.16, h], [0.32, -h]];
	for (let i = 0; i < n; i++) for (const [t, dh] of prof) { const a = (i + t) * st, q = rad + dh + (inward ? 0.03 : -0.02); p[i || t !== -0.32 ? 'lineTo' : 'moveTo'](q * Math.cos(a), q * Math.sin(a)); }
	p.closePath(); return p;
};
const ex = (s, d) => new THREE.ExtrudeGeometry(s, {depth: d, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 72});
export function init(el) {
	host = el; R = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: false}); R.setPixelRatio(Math.min(2, devicePixelRatio)); el.appendChild(R.domElement);
	S = new THREE.Scene(); cam = new THREE.PerspectiveCamera(34, 1, 0.1, 60); ortho = new THREE.OrthographicCamera(-3.3, 3.3, 3.3, -3.3, 0.1, 40); ortho.position.set(0, 0, 12);
	S.add(new THREE.HemisphereLight(0xffffff, 0x667788, 1.9)); const k = new THREE.DirectionalLight(0xffffff, 1.6); k.position.set(-3, 4, 7); S.add(k);
	disc = new THREE.Mesh(new THREE.CircleGeometry(3.05, 96), new THREE.MeshBasicMaterial()); disc.position.z = -0.02; S.add(disc);
	const s = new THREE.Shape(); s.absarc(0, 0, 3.55, 0, TAU); s.holes.push(toothed(RING, RING * U, true, false));
	ring = new THREE.Mesh(ex(s, 0.22), new THREE.MeshStandardMaterial({roughness: 0.55})); S.add(ring);
	marks = new THREE.Group(); S.add(marks); gear = new THREE.Group(); S.add(gear);
	new ResizeObserver(fit).observe(el); fit(); drag();
	R.setAnimationLoop(() => R.render(S, cam));
}
function fit() {
	const w = host.clientWidth || 1, h = host.clientHeight || 1; R.setSize(w, h); cam.aspect = w / h;
	const t = Math.tan(17 * Math.PI / 180), d = Math.max(3.75 / t, 3.75 / (t * cam.aspect));
	cam.position.set(0, -d * 0.3, d * 0.97); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
}
export function palette(p) { M.pal = p; S.background = new THREE.Color(p.bg); disc.material.color.set(p.disc); ring.material.color.set(p.ring); M.color = p.pens[0]; setGear(M.r); }
export function setGear(r, hole = M.hole) {
	M.r = r; M.hole = hole; M.a = 0; M.dir = 1; M.end = laps(r) * TAU;
	gear.traverse((m) => { m.geometry?.dispose(); m.material?.dispose(); }); gear.clear();
	const rad = r * U, s = toothed(r, rad, false, true);
	if (rad > 0.6) { const c = new THREE.Path(); c.absarc(0, 0, rad * 0.16, 0, TAU); s.holes.push(c); }
	gear.add(new THREE.Mesh(ex(s, 0.16), new THREE.MeshStandardMaterial({color: M.pal.gear, transparent: true, opacity: 0.72, roughness: 0.3, depthWrite: false})));
	pen = new THREE.Group(); pen.position.set(hole * rad, 0, 0.1);
	const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.3, 24), new THREE.MeshStandardMaterial({color: M.color, emissive: M.color, emissiveIntensity: 0.5})); tip.rotation.x = Math.PI / 2; tip.position.z = 0.1; pen.add(tip); gear.add(pen);
	gear.visible = true; put();
}
function put() { const p = place(M.r, M.a, M.hole, M.dir); gear.position.set(p.cx, p.cy, 0.03); gear.rotation.z = p.spin; }
// The line is a flat ribbon, computed for the whole star and revealed as far as the gear has travelled.
function ribbon(r, hole, dir, color, z, width = 0.055, opacity = 1) {
	const N = laps(r) * 480, pos = new Float32Array((N + 1) * 6), idx = [], at = (i) => place(r, i / 480 * TAU, hole, dir);
	let nx = 1, ny = 0;
	for (let i = 0; i <= N; i++) {
		const p = at(i), a = at(i - 0.5), b = at(i + 0.5), dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy); if (l > 1e-6) { nx = -dy / l; ny = dx / l; }
		pos.set([p.x + nx * width / 2, p.y + ny * width / 2, z, p.x - nx * width / 2, p.y - ny * width / 2, z], i * 6);
		if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
	}
	const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
	const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color, side: THREE.DoubleSide, transparent: opacity < 1, opacity})); m.frustumCulled = false; return m;
}
const kill = (m) => { if (m) { S.remove(m); m.geometry.dispose(); m.material.dispose(); } };
export function start() { line = ribbon(M.r, M.hole, M.dir, M.color, 0.002 + layers.length * 0.002); line.geometry.setDrawRange(0, 0); line.userData.far = 0; S.add(line); layers.push(line); marks.clear(); put(); }
export function clear() { layers.forEach(kill); layers = []; line = null; marks.clear(); target(null); }
export function undo() { kill(layers.pop()); line = null; marks.clear(); }
export const count = () => layers.length;
export function target(n, r) { kill(ghost); ghost = null; if (n) { ghost = ribbon(r, 0.9, 1, '#ffffff', 0.001, 0.13, 0.24); S.add(ghost); } }
export function showGear(on) { gear.visible = on; }
export const teeth = () => M.a / TAU * RING;
let last = 0;
export function turn(a) {
	a = Math.max(0, Math.min(M.end, a)); M.a = a; put();
	if (line) { line.userData.far = Math.max(line.userData.far, a); line.geometry.setDrawRange(0, Math.floor(line.userData.far / TAU * 480 + 1e-6) * 6); }
	const now = Math.floor(teeth() / M.r + 1e-6);
	for (let c = marks.children.length + 1; c <= now; c++) { const p = place(M.r, c * M.r / RING * TAU, M.hole, M.dir), m = new THREE.Mesh(new THREE.CircleGeometry(0.12, 28), new THREE.MeshBasicMaterial({color: '#ffffff'})); m.position.set(p.x, p.y, 0.03); marks.add(m); if (c === now) M.onCorner?.(c); }
	M.onTurn?.();
}
function drag() {
	const c = R.domElement, ray = new THREE.Raycaster(), pl = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), v = new THREE.Vector3(); let prev = null;
	const ang = (e) => { const b = c.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); ray.ray.intersectPlane(pl, v); return Math.hypot(v.x, v.y) < 0.35 ? null : Math.atan2(v.y, v.x); };
	c.style.touchAction = 'none';
	c.addEventListener('pointerdown', (e) => { if (M.drag) { prev = ang(e); c.setPointerCapture(e.pointerId); } });
	c.addEventListener('pointermove', (e) => {
		if (prev == null || !M.drag) return; const n = ang(e); if (n == null) return; let d = n - prev; prev = n; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
		if (M.a === 0 && Math.abs(d) > 1e-4 && line && line.userData.far === 0) { const s = Math.sign(d); if (s !== M.dir) { M.dir = s; undo(); start(); } } // she may go either way round
		turn(M.a + d * M.dir);
	});
	for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, () => { prev = null; });
}
// The machine draws by itself, at an exact speed in teeth per second. alive() stops it when she leaves the screen.
export function run(speed, upTo, alive, paused, tick) {
	return new Promise((res) => { let t0 = performance.now(), el = 0; const from = M.a;
		const f = (now) => { if (!alive()) return; const dt = Math.min(0.1, Math.max(0, now - t0) / 1000); t0 = now; if (!paused()) el += dt * (window.__fast || 1); const a = Math.min(upTo, from + el * speed / RING * TAU); turn(a); tick?.((a - from) / TAU * RING / speed); a >= upTo ? res() : requestAnimationFrame(f); };
		requestAnimationFrame(f); });
}
export function picture(size = 1000) { // her drawing alone, from straight above
	const ratio = R.getPixelRatio(), vis = [gear.visible, ring.visible, marks.visible, ghost?.visible]; gear.visible = ring.visible = marks.visible = false; if (ghost) ghost.visible = false; const bg = S.background; S.background = new THREE.Color(M.pal.disc);
	R.setPixelRatio(1); R.setSize(size, size, false); R.render(S, ortho); const url = R.domElement.toDataURL('image/png');
	S.background = bg; [gear.visible, ring.visible, marks.visible] = vis; if (ghost) ghost.visible = vis[3]; R.setPixelRatio(ratio); fit(); R.render(S, cam); return url;
}
