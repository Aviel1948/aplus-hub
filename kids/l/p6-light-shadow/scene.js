// p6-light-shadow — a dark room. x runs from the lamp (0) to the screen (200 cm); 1 unit = 20 cm.
// The shadow is the puppet outline projected from a point lamp: exact at every place, for every lamp.
import {makeKit} from '../../js/kit3d.js';
import {shadow} from './content.js';
const U = 1 / 20, SX = 200 * U, Y0 = 2.6, X0 = -SX / 2, YEL = 0xFFD75E;
const LC = [0xFFD75E, 0x9BF0B0, 0xC9A8FF];

export async function setup(S, C) {
	const {THREE, scene} = S, K = makeKit(S), W = {K, C: C.experiment};
	S.gradient('#141a44', '#2a2458'); S.hemi.intensity = 0.7; S.sun.intensity = 0.35; scene.environmentIntensity = 0.22; S.renderer.toneMappingExposure = 1.15;
	const M = (color, o = {}) => new THREE.MeshStandardMaterial({color, roughness: 0.8, ...o}), B = (color, o = {}) => new THREE.MeshBasicMaterial({color, ...o});
	const mesh = (g, m, p, parent = scene) => { const o = new THREE.Mesh(g, m); o.position.set(...p); parent.add(o); return o; };
	const fl = mesh(new THREE.PlaneGeometry(60, 40), M(0x5b4a8f, {roughness: 1}), [0, 0, 0]); fl.rotation.x = -Math.PI / 2;
	mesh(new THREE.BoxGeometry(SX + 1.4, 0.16, 0.7), M(0xc98d4c), [0, 0.5, 0]); [-4.6, 4.6].forEach((x) => mesh(new THREE.BoxGeometry(0.3, 0.5, 0.6), M(0xa66f35), [x, 0.25, 0]));
	// The screen faces the lamp; a frame, and marks every 10 cm.
	W.scr = mesh(new THREE.BoxGeometry(0.08, 5, 6), B(0xfff3d2), [SX / 2 + 0.05, Y0, 0]); [[5.12, 0], [-0.12, 0]].forEach(([y]) => mesh(new THREE.BoxGeometry(0.2, 0.16, 6.3), M(0x8a3f63), [SX / 2 + 0.05, y, 0])); [-3.08, 3.08].forEach((z) => mesh(new THREE.BoxGeometry(0.2, 5.4, 0.16), M(0x8a3f63), [SX / 2 + 0.05, Y0, z]));
	for (let c = -100; c <= 100; c += 10) if (Math.abs(c) <= 45) mesh(new THREE.BoxGeometry(0.02, 0.025, c % 20 ? 0.18 : 0.32), B(0x5a4a70), [SX / 2 - 0.01, Y0 + c * U, -2.75]);
	// The cat: outline in cm around its centre, exactly 10 cm tall.
	const pts = [[-3.2, -5], [2.6, -5], [2.8, -2.2], [2.3, 0], [2.9, 1.4], [2.8, 3], [2.7, 5], [1.3, 3.9], [-0.2, 3.9], [-1.6, 5], [-1.7, 3], [-1.8, 1.4], [-1.1, 0.1], [-2, -1.4], [-2.6, -3.4], [-4.2, -3.6], [-5.2, -2], [-5, -0.2], [-5.7, -0.1], [-6, -2.2], [-4.9, -4.5]];
	const shape = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a * U, b * U))); W.pts = pts;
	const cat = W.cat = new THREE.Group(); scene.add(cat); const body = mesh(new THREE.ExtrudeGeometry(shape, {depth: 0.03, bevelEnabled: false}), M(0xff9d3c, {emissive: 0x7a3a08}), [0, 0, 0], cat); body.rotation.y = -Math.PI / 2; body.position.x = 0.015;
	mesh(new THREE.CylinderGeometry(0.025, 0.025, Y0 - 0.58 - 0.25, 10), M(0xffffff, {emissive: 0x333333}), [0, -(Y0 - 0.58 + 0.25) / 2, 0], cat);
	W.lamps = []; W.dyn = scene.add(new THREE.Group()) && new THREE.Group(); scene.add(W.dyn);
	W.lamp = (z, i) => { const g = new THREE.Group(); g.position.set(X0, Y0, z); mesh(new THREE.SphereGeometry(0.17, 24, 18), B(i ? LC[i] : 0xfff2c0), [0, 0, 0], g); mesh(new THREE.SphereGeometry(0.34, 24, 18), B(LC[i], {transparent: true, opacity: 0.25, depthWrite: false}), [0, 0, 0], g); mesh(new THREE.CylinderGeometry(0.05, 0.05, Y0 - 0.5, 12), M(0x3a3f66), [0, -(Y0 - 0.5) / 2 - 0.15, 0], g); const l = new THREE.PointLight(LC[i], 14, 30, 1.6); g.add(l); return g; };
	const line = (a, b, c, o = 0.9, r = 0.018) => { const m = K.bar(a, b, c, r); m.material.transparent = true; m.material.opacity = o; m.material.depthWrite = false; return m; };
	W.setLamps = (zs) => { W.lamps.forEach((l) => scene.remove(l.g)); W.lamps = zs.map((z, i) => { const g = W.lamp(z, i); scene.add(g); return {g, z}; }); W.place(W.d ?? 100, W.show); };
	W.place = (d, show = {}) => {
		W.d = d; W.show = show; const k = 200 / d, x = X0 + d * U; cat.position.set(Math.min(x, SX / 2 - 0.05), Y0, 0);
		W.dyn.children.slice().forEach((o) => { W.dyn.remove(o); o.geometry?.dispose(); });
		W.lamps.forEach(({z}, i) => {
			const cz = z * (1 - k), P = ([a, b], far) => (far ? [SX / 2 - 0.02, Y0 + b * U * k, cz + a * U * k] : [cat.position.x, Y0 + b * U, a * U]);
			// ground truth outline on the screen
			const sh = mesh(new THREE.ShapeGeometry(shape), B(0x1a1330, {transparent: true, opacity: W.lamps.length > 1 ? 0.55 : 0.88, depthWrite: false, side: THREE.DoubleSide}), [SX / 2 - 0.015 - i * 0.004, Y0, cz], W.dyn); sh.rotation.y = -Math.PI / 2; sh.scale.set(k, k, 1);
			if (show.volume !== false) { const v = [], n = pts.length; pts.forEach((p, j) => { const q = pts[(j + 1) % n], A = P(p), Bb = P(q), c = P(q, 1), e = P(p, 1); v.push(...A, ...Bb, ...c, ...A, ...c, ...e); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); mesh(g, B(0x0c0a20, {transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false}), [0, 0, 0], W.dyn); }
			if (show.rays !== false) [[1.3, 5], [0, -5]].forEach(([, b]) => { const a = b > 0 ? 2.7 : 0; W.dyn.add(line([X0, Y0, z], P([a, b], 1), LC[i])); });
		});
		if (show.size) { const h = shadow(d) * U / 2, z = 2.35; W.dyn.add(line([SX / 2 - 0.05, Y0 - h, z], [SX / 2 - 0.05, Y0 + h, z], 0xd6336c, 1, 0.035)); }
	};
	W.reset = () => { K.clear(); W.fan?.forEach((o) => scene.remove(o)); W.fan = []; cat.visible = true; };
	W.fanOut = (block) => { for (let i = 0; i < 17; i++) for (const zz of [-1, 0, 1]) { const b = (i - 8) * 0.28, z = zz * 1.3, hit = block && zz === 0 && Math.abs(b) * (W.d / 200) < 5 * U, end = hit ? [W.cat.position.x, Y0 + b * W.d / 200, 0] : [SX / 2 - 0.02, Y0 + b, z]; const o = line([X0, Y0, 0], end, hit ? 0xffa14a : YEL, hit ? 0.95 : 0.38, 0.013); W.fan.push(o); scene.add(o); } };
	W.setLamps([0]); W.home = {pos: [-4.8, 5.6, 13.4], at: [0.2, 2.5, 0]}; S.setView(W.home.pos, W.home.at); return W;
}
const names = (S, d = 100) => { S.label('מנורה', [X0, Y0 + 0.75, 0], {cls: 'y'}); S.label('מסך', [SX / 2, 5.5, 0], {cls: 'y'}); void d; };
const home = (S, W) => S.setView(W.home.pos, W.home.at);
export async function hook(S, W) { W.reset(); W.setLamps([0]); W.place(40, {rays: false, volume: false}); S.setView([-6.5, 3.4, 3.2], [2, 2.6, 0]); await S.wait(1); S.anim(7, (t) => { W.place(40 + 12 * Math.sin(t * Math.PI * 2), {rays: false, volume: false}); }, {easing: (t) => t}); await S.look(W.home.pos, W.home.at, 6.5); }
async function straight(S, W) { W.reset(); W.setLamps([0]); W.place(100, {rays: false, volume: false}); W.cat.visible = false; W.dyn.visible = false; home(S, W); names(S); await S.wait(1); W.fanOut(false); const n = W.fan.length; W.fan.forEach((o) => { o.visible = false; }); for (let i = 0; i < n; i += 3) { W.fan.slice(i, i + 3).forEach((o) => { o.visible = true; }); await S.wait(0.12); } }
async function blocked(S, W) { W.reset(); W.dyn.visible = true; W.place(100, {rays: false}); W.fanOut(true); home(S, W); await S.wait(5.5); S.label('כאן אין אור: צל', [2.3, 3.1, 0], {cls: 'big'}); }
async function edges(S, W) { W.reset(); W.dyn.visible = true; W.place(100); home(S, W); names(S); await S.wait(6.5); W.place(100, {size: true}); S.label('20 ס"מ', [SX / 2, Y0, 3.4], {cls: 'y'}); }
export const teach = [straight, blocked, edges];
export async function predictView(S, W) { W.reset(); W.dyn.visible = true; W.setLamps([0]); W.place(100, {size: true}); S.setView([-6, 6.6, 20], [0, 2.3, 0]); names(S); S.label('20 ס"מ', [SX / 2, Y0, 3.4], {cls: 'y'}); }
export async function experiment(S, W, ui) {
	W.reset(); W.dyn.visible = true; W.setLamps([0]); home(S, W); names(S); const l = S.label('', [SX / 2, Y0, 3.5], {cls: 'y big'}), seen = new Set();
	ui.instr('מקרבים את החתול ל-50 ס"מ, ואז ל-25 ס"מ.', W.C.move);
	const draw = (d) => { W.place(d, {size: true}); l.set(`${+shadow(d).toFixed(1)} ס"מ`); ui.counter(`<span class="tbl"><span class="cell"><b>מהמנורה</b><em class="num">${d}</em> ס"מ</span><span class="cell"><b>הצל</b><em class="num">${+shadow(d).toFixed(1)}</em> ס"מ</span></span>`); };
	const sl = ui.slider({label: 'מרחק מהמנורה', min: 25, max: 200, step: 25, value: 100, fmt: (v) => `${v} ס"מ`, onInput: draw});
	if (S.fast) { sl.set(50); sl.set(25); } else await new Promise((r) => { sl.input.addEventListener('input', () => { const d = +sl.input.value; if (d === 50 || d === 25) { seen.add(d); S.sfx?.('tok'); } if (seen.size === 2) setTimeout(r, 1600); }); });
	S.sfx?.('good'); ui.instr('עכשיו מדליקים עוד מנורה.', W.C.two); await ui.button('מדליקים מנורה שנייה'); S.sfx?.('good');
	l.remove(); sl.remove(); ui.clear(); W.place(100); W.setLamps([-1.1, 1.1]); W.place(100, {}); await S.look([-5.5, 5.6, 9.5], [1.2, 2.4, 0], 1); ui.instr('שתי מנורות. סופרים צללים.'); await ui.say(W.C.done);
	await ui.button('למה הצל גדל? ←'); return {ok: true};
}
export function reveal(S, W) { W.reset(); W.dyn.visible = true; W.setLamps([0]); S.setView([-6, 6.6, 20], [0, 2.3, 0]); const l = S.label('20 ס"מ', [SX / 2, Y0, 3.4], {cls: 'y big'}); W.place(100, {size: true}); (async () => { await S.wait(2.5); await S.anim(7, (t) => { const d = 100 - 50 * t; W.place(d, {size: true}); l.set(`${Math.round(shadow(d))} ס"מ`); }); })(); }
export async function practiceView(S, W, ui, it) { W.reset(); W.dyn.visible = true; W.setLamps([0]); W.place(it.d === 25 ? 50 : it.d === 200 ? 150 : it.d, {}); S.setView([-6, 6.6, 20], [0, 2.3, 0]); return true; }
export async function practiceAfter(S, W, ui, it) { if (it.lamps) { W.setLamps([-1.4, 0, 1.4]); return; } W.place(it.d, {size: true}); if (it.d !== 100) S.label(`${shadow(it.d)} ס"מ`, [SX / 2, Y0, 3.4], {cls: 'y big'}); }
export async function end(S, W) { W.reset(); W.dyn.visible = true; W.setLamps([0]); W.place(30, {}); home(S, W); }
