// The deepening station of lesson 27 (RayNeo glasses mirror this screen, large; an ordinary film, not stereo).
// Deep space on black (black is see-through in the glasses). A ship is pushed, drifts, turns, drifts and stops. Nothing
// is staged: the ship's velocity changes only by the force that is shown, and it leaves a dot of light every second.
// Tests: ?fast (no waiting), ?auto (starts by itself), ?from=n (jumps to beat n).
import {makeStage} from './stage3d.js?v=3012-s1';
import {makeKit} from './kit3d.js?v=3012-s1';
import {STATION} from './content.js?v=3012-s1';

const Q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s), FROM = Number(Q.get('from') ?? 0);
let FAST = Q.has('fast');
const hashText = (s) => { let h = 5381; for (const ch of s) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0; return h.toString(16); };
const EP = STATION.episodes[0], AU = new Audio(); let VOICE = {};
const voiceReady = fetch('../voice/index.json').then((r) => (r.ok ? r.json() : {})).then((v) => { VOICE = v; }).catch(() => {});
const wait = (sec) => new Promise((r) => setTimeout(r, FAST ? 0 : sec * 1000));
async function speak(s) {
	$('#cap').textContent = s; $('#cap').classList.toggle('on', !!s); if (FAST) return;
	const f = VOICE[hashText(s)];
	if (f) { AU.src = `../voice/${f}`; if (await AU.play().then(() => true).catch(() => false)) { await new Promise((r) => { AU.onended = r; AU.onerror = r; }); return; } }
	await new Promise((r) => setTimeout(r, 900 + s.split(/\s+/).length * 420));
}
let S, K, THREE; const O = {};
// ---- The motion: position p, speed v, heading th (0 is +x), and the engine: push (along the heading) and side (across it) ----
const P = {x: 0, z: 0, v: 0, th: 0, push: 0, side: 0, t: 0, next: 0, on: true};
const V = 2.6; // units a second after the engine is turned off
function sim(dt) {
	if (!P.on) return; if (dt > 0.05) { for (let i = 0, n = Math.ceil(dt / 0.05); i < n; i++) sim(dt / n - 1e-9); return; } const h = dt;
	P.v = Math.max(0, P.v + P.push * h); if (P.push > 0 && P.v > V) P.v = V; if (P.v > 1e-4) P.th += P.side / P.v * h; // a push across the motion turns it and keeps its speed
	P.x += P.v * Math.cos(P.th) * h; P.z -= P.v * Math.sin(P.th) * h; P.t += h;
	if (P.t >= P.next) { P.next += 1; if (P.v > 0.05) dot(); }
}
function dot() { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), glow(0x7DF0BD)), new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), glow(0x3DDC97, 0.25))); g.position.set(P.x, 0, P.z); S.scene.add(g); O.dots.push(g); if (O.dots.length > 60) S.scene.remove(O.dots.shift()); }
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({color, roughness: 0.5, metalness: 0.25, ...o});
const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({color, transparent: true, opacity, toneMapped: false, depthWrite: opacity > 0.9});
const put = (g, geo, m, x, y, z, rot) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (rot) o.rotation.set(...rot); g.add(o); return o; };
const flame = (g, x, z, ry, s) => { const f = new THREE.Group(); put(f, new THREE.ConeGeometry(0.2, 1.3, 18), glow(0xFFB547, 0.9), -0.65, 0, 0, [0, 0, Math.PI / 2]); put(f, new THREE.ConeGeometry(0.34, 1.9, 18), glow(0xFF7A3D, 0.35), -0.95, 0, 0, [0, 0, Math.PI / 2]); f.position.set(x, 0, z); f.rotation.y = ry; f.scale.setScalar(s); f.visible = false; f.userData.s = s; g.add(f); return f; };
function ship() {
	const g = new THREE.Group(), w = mat(0xEEF2FB), b = mat(0x2f5fd0), y = mat(0xFFC928);
	put(g, new THREE.CapsuleGeometry(0.42, 1.7, 10, 28), w, 0, 0, 0, [0, 0, Math.PI / 2]); put(g, new THREE.SphereGeometry(0.3, 24, 18), mat(0x7fd0ff, {emissive: 0x2a7fd0, emissiveIntensity: 0.6, roughness: 0.1}), 0.78, 0.24, 0); put(g, new THREE.TorusGeometry(0.43, 0.05, 12, 36), y, 0.25, 0, 0, [0, Math.PI / 2, 0]); put(g, new THREE.TorusGeometry(0.43, 0.05, 12, 36), b, -0.45, 0, 0, [0, Math.PI / 2, 0]);
	for (const s of [-1, 1]) { put(g, K.roundGeo(0.8, 0.07, 0.9, 0.03), b, -0.7, 0, s * 0.72, [0, s * 0.35, 0]); for (let i = 0; i < 3; i++) put(g, new THREE.SphereGeometry(0.06, 10, 8), glow(0xFFE9A8), 0.35 - i * 0.28, 0.2, s * 0.37); }
	put(g, new THREE.CylinderGeometry(0.2, 0.32, 0.34, 24, 1, true), mat(0x8b95b5, {side: THREE.DoubleSide}), -1.38, 0, 0, [0, 0, -Math.PI / 2]);
	O.main = flame(g, -1.5, 0, 0, 1); O.sideF = flame(g, 0.55, 0.42, Math.PI / 2, 0.45); O.r1 = flame(g, 0.95, 0.34, Math.PI * 0.95, 0.5); O.r2 = flame(g, 0.95, -0.34, -Math.PI * 0.95, 0.5); return g;
}
function voyager() {
	const g = new THREE.Group(), w = mat(0xF3F5FB, {side: THREE.DoubleSide}), k = mat(0x8b95b5), d = put(g, new THREE.SphereGeometry(1.35, 36, 14, 0, 6.3, 0, 0.85), w, 0, 0.35, 0, [Math.PI, 0, 0]); d.position.y = 2.25; put(g, new THREE.CylinderGeometry(0.05, 0.05, 0.9, 8), k, 0, 1.4, 0); put(g, new THREE.CylinderGeometry(0.2, 0.3, 0.35, 12), k, 0, 0.75, 0); put(g, new THREE.CylinderGeometry(0.55, 0.55, 0.36, 10), mat(0x4a5270), 0, 0.42, 0); put(g, new THREE.CylinderGeometry(0.24, 0.24, 0.05, 28), mat(0xFFC928, {emissive: 0x6b4a00, metalness: 0.7, roughness: 0.25}), 0.3, 0.42, 0.5, [Math.PI / 2, 0, 0]);
	for (const [a, b, r] of [[[0.5, 0.4, 0], [3.6, 0.5, 0], 0.035], [[-0.5, 0.4, 0], [-2.2, 0.1, 0], 0.05], [[0, 0.3, -0.4], [-1.6, -0.9, -2.4], 0.022], [[0, 0.3, -0.4], [1.6, -0.9, -2.4], 0.022]]) { const m = K.bar(a, b, 0xaab4d0, r); g.add(m); } put(g, new THREE.CylinderGeometry(0.17, 0.17, 1, 14), mat(0x2b3350), -2.4, 0.08, 0, [0, 0, Math.PI / 2]); put(g, K.roundGeo(0.4, 0.4, 0.4, 0.05), k, 2.1, 0.45, 0); return g;
}
function build() {
	O.dots = []; const N = 900, a = new Float32Array(N * 3), c = new Float32Array(N * 3), C = [[1, 1, 1], [0.7, 0.82, 1], [1, 0.88, 0.65]]; let sd = 9; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
	for (let i = 0; i < N; i++) { const u = rnd() * 2 - 1, th = rnd() * 6.283, r = 90, q = Math.sqrt(1 - u * u); a.set([r * q * Math.cos(th), r * u, r * q * Math.sin(th)], i * 3); const b = 0.35 + rnd() * 0.65; c.set(C[i % 3].map((x) => x * b), i * 3); }
	const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(a, 3)); geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); O.sky = new THREE.Points(geo, new THREE.PointsMaterial({size: 0.42, vertexColors: true, transparent: true, toneMapped: false})); S.scene.add(O.sky);
	// small rocks that stay in place, so the eye sees the ship move past them
	for (let i = 0; i < 70; i++) { const m = put(S.scene, new THREE.IcosahedronGeometry(0.12 + rnd() * 0.3, 0), mat(0x7f8bb0, {flatShading: true, roughness: 0.9}), -10 + rnd() * 150, -1.6 - rnd() * 5, -14 - rnd() * 60 + (i % 3) * 26); m.rotation.set(rnd() * 6, rnd() * 6, 0); }
	O.ship = ship(); S.scene.add(O.ship); O.force = new THREE.Group(); O.force.add(K.arrow([0, 0, 0], [1.9, 0, 0], 0xFF7A5C, 0.09)); O.force.visible = false; S.scene.add(O.force); O.fl = S.label('כוח', [1, 0.55, 0], {cls: 'fc', anchor: O.force}); O.fl.hide();
	const cam = O.cam = {off: new THREE.Vector3(-3, 3.4, 9), at: new THREE.Vector3(0, 0, 0)}; let t = 0;
	let last = performance.now(); S.tick(() => { const now = performance.now(), dt = Math.min(1, (now - last) / 1000); last = now; sim(dt); t += dt; // the real time, also on a slow tablet
		 const k = O.big ?? O.ship; if (P.on) { O.ship.position.set(P.x, 0.04 * Math.sin(t), P.z); O.ship.rotation.y = P.th; }
		for (const [f, on] of [[O.main, P.push > 0], [O.sideF, P.side !== 0], [O.r1, P.push < 0], [O.r2, P.push < 0]]) { f.visible = on; if (on) f.scale.setScalar(f.userData.s * (0.9 + 0.16 * Math.sin(t * 37) + 0.08 * Math.sin(t * 61))); }
		const F = P.push || P.side; O.force.visible = !!F && P.on; O.fl.hide(!F || !P.on); if (F) { const an = P.th + (P.side ? Math.PI / 2 : P.push < 0 ? Math.PI : 0); O.force.rotation.y = an; O.force.position.set(P.x + 1.7 * Math.cos(an) * (P.side ? 0.6 : 1), 0.9, P.z - 1.7 * Math.sin(an) * (P.side ? 0.6 : 1)); }
		S.camera.position.copy(k.position).add(cam.off); S.target.copy(k.position).add(cam.at); S.camera.lookAt(S.target); O.sky.position.copy(k.position); });
}
const move = async (off, look, sec) => { const a = O.cam.off.clone(), b = O.cam.at.clone(), A = new THREE.Vector3(...off), B = new THREE.Vector3(...look); await S.anim(FAST ? 0.01 : sec, (k) => { O.cam.off.lerpVectors(a, A, k); O.cam.at.lerpVectors(b, B, k); }); };
const status = (t) => { $('#hud').textContent = t; $('#hud').classList.toggle('on', !!t); };
// In a test run the time of a beat passes at once, in the same small steps.
const run = async (sec) => { if (FAST) { for (let i = 0; i < sec * 30; i++) sim(1 / 30); } else await wait(sec); };
const DO = {
	async rest() { status(''); await move([-4.5, 2.6, 7], [0.4, 0, 0], 7); },
	async burn() { P.next = P.t; dot(); P.push = V / 8; status('המהירות גדלה'); move([-2.5, 7.5, 12], [-2.4, 0, 0], 5); await run(8.2); },
	async off() { P.push = 0; P.v = V; status('המנוע כבוי'); const q = S.label('?', [0, 2.6, 0], {cls: 'think', anchor: O.ship}); await run(6); q.remove(); },
	async drift() { status('המהירות קבועה'); move([-4.4, 10, 11], [-4.4, 0, 0], 3); await run(4); for (let i = O.dots.length - 4; i < O.dots.length; i++) { const a = O.dots[i - 1]?.position, b = O.dots[i]?.position; if (a && b) S.label('אותו רווח', [(a.x + b.x) / 2, 0, (a.z + b.z) / 2 + 0.8], {cls: 'eq'}); await wait(0.5); } await run(1.5); },
	async drift2() { status('אותה מהירות, אותו כיוון'); await move([-9, 2.8, 3.2], [4, 0, 0], 6); await run(1); },
	async turn() { status('הכיוון משתנה'); move([-3, 13, 9], [0, 0, -1], 2.5); P.side = V * (Math.PI / 3) / 5; await run(5); P.side = 0; P.th = Math.PI / 3; },
	async drift3() { status('שוב ישר, בכיוון החדש'); await run(5); },
	async brake() { status('המהירות קטנה'); move([-2.5, 10, 9], [-0.8, 0, 0.8], 3); P.push = -V / 7; await run(7.1); P.push = 0; P.v = 0; status('עצרה'); await wait(1); },
	async voyager() { P.on = false; status(''); O.force.visible = false; O.fl.hide(); const g = O.big = voyager(); g.position.set(400, 0, 0); g.rotation.set(0.25, 0.5, -0.35); S.scene.add(g); O.ship.visible = false; const sun = put(S.scene, new THREE.SphereGeometry(0.35, 18, 12), glow(0xFFE9A8), 340, 9, -60); put(sun, new THREE.SphereGeometry(1, 18, 12), glow(0xFFC928, 0.25), 0, 0, 0); S.label('השמש', [0, 2, 0], {cls: 'kn', anchor: sun}); S.label('וויאג׳ר 1', [0, 3, 0], {cls: 'st', anchor: g}); let on = true; S.tick((dt) => { if (on) g.position.x += 0.9 * dt; }); O.cam.off.set(3, 1.5, 9); O.cam.at.set(0, 0.4, 0); await move([5, 2.6, 7.4], [-0.6, 0.7, 0], 11); },
	async end() { $('#sent').classList.add('on'); $('#cap').classList.add('hid'); await wait(4); },
};
export async function film() {
	const f0 = FAST; window.__station = {beat: -1};
	for (const [i, b] of EP.beats.entries()) { window.__station.beat = i; FAST = S.fast = f0 || i < FROM; await Promise.all([speak(b.s), (async () => { for (const d of b.do) await DO[d](); })()]); await wait(0.5); }
	$('#cap').classList.remove('on'); window.__station.done = true;
}
export async function boot() {
	await voiceReady; $('#eptitle').textContent = EP.title;
	S = makeStage($('#stage')); K = makeKit(S); THREE = S.THREE; S.fast = FAST; S.scene.background = new THREE.Color(0x000000); S.hemi.intensity = 0.5; S.sun.intensity = 1.5; S.sun.color.set(0xbfd2ff); S.renderer.shadowMap.enabled = false;
	build();  window.__S = S; window.__O = O;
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
