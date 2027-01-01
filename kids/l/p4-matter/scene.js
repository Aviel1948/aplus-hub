// p4-matter — a street puddle that dries, ice/water/air on a table, a thermometer, and two real syringes
// (60 ml, 26 mm). Volumes come from content.js (Boyle for air, bulk modulus for water).
import {makeKit} from '../../js/kit3d.js';
import {air, water} from './content.js';
const WAT = 0x3fa9e8, YEL = 0xFFC928;

export async function setup(S, C) {
	const {THREE, scene} = S, K = makeKit(S), W = {K, C: C.experiment};
	W.table = K.table(); 
	const M = (o) => new THREE.MeshStandardMaterial(o);
	W.glass = () => new THREE.MeshPhysicalMaterial({color: 0xeaf6ff, transparent: true, opacity: 0.28, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false});
	W.waterM = () => M({color: WAT, transparent: true, opacity: 0.78, roughness: 0.12, depthWrite: false});
	const mesh = (g, m, p = [0, 0, 0], parent) => { const o = new THREE.Mesh(g, m); o.position.set(...p); o.castShadow = !m.transparent; o.receiveShadow = true; if (parent) parent.add(o); else K.add(o); return o; };
	W.mesh = mesh; W.M = M;
	W.ice = (p, s = 1.5) => mesh(K.roundGeo(s, s, s, 0.16), M({color: 0xcfeeff, transparent: true, opacity: 0.85, roughness: 0.12}), [p[0], p[1] + s / 2, p[2]]);
	// An open round vessel with water to height h.
	W.vessel = (p, r, H, h) => { const g = K.add(new THREE.Group()); g.position.set(...p); mesh(new THREE.CylinderGeometry(r, r, H, 48, 1, true), W.glass(), [0, H / 2, 0], g); mesh(new THREE.CylinderGeometry(r, r, 0.06, 48), W.glass(), [0, 0.03, 0], g); mesh(new THREE.TorusGeometry(r, 0.035, 10, 48), M({color: 0xffffff, roughness: 0.2}), [0, H, 0], g).rotation.x = Math.PI / 2;
		const w = mesh(new THREE.CylinderGeometry(r * 0.96, r * 0.96, 1, 48), W.waterM(), [0, 0, 0], g); g.level = (v) => { w.visible = v > 0.005; w.scale.y = Math.max(0.001, v); w.position.y = 0.05 + v / 2; }; g.level(h); return g; };
	W.balloon = (p) => { const g = K.add(new THREE.Group()); g.position.set(...p); const b = mesh(new THREE.SphereGeometry(1, 32, 24), M({color: 0xffa62b, transparent: true, opacity: 0.82, roughness: 0.25}), [0, 1.5, 0], g); b.scale.y = 1.15; mesh(new THREE.ConeGeometry(0.16, 0.25, 16), M({color: 0xffa62b}), [0, 0.32, 0], g); return g; };
	// Dots = water particles we cannot really see.
	W.dots = (n, box, color = 0x2f86c9, r = 0.05) => { const g = K.add(new THREE.Group()), geo = new THREE.SphereGeometry(r, 10, 8), m = new THREE.MeshBasicMaterial({color, transparent: true, opacity: 0.9}); for (let i = 0; i < n; i++) { const d = new THREE.Mesh(geo, m); d.userData = {x: box[0] * (Math.random() - 0.5), z: box[2] * (Math.random() - 0.5), y: Math.random() * box[1], v: 0.35 + Math.random() * 0.5}; g.add(d); } const off = S.tick((dt) => { if (!g.parent) return off(); g.children.forEach((d) => { const u = d.userData; u.y = (u.y + u.v * dt) % box[1]; d.position.set(u.x + Math.sin(u.y * 2 + u.x * 5) * 0.2, u.y, u.z); }); }); return g; };
	// The street: asphalt, a curb and grass, a puddle and a sun that crosses the sky.
	W.street = () => { W.table.visible = false; const g = K.add(new THREE.Group());
		mesh(new THREE.BoxGeometry(60, 0.4, 14), M({color: 0x8f98a8, roughness: 1}), [0, -0.2, 1], g); mesh(new THREE.BoxGeometry(60, 0.6, 0.7), M({color: 0xf0f2f5, roughness: 0.9}), [0, 0.1, -6.2], g); mesh(new THREE.BoxGeometry(60, 0.5, 14), M({color: 0x86cd63, roughness: 1}), [0, 0.05, -13.5], g);
		[[-9, -9], [-3.5, -10.5], [5, -9.5], [11, -10]].forEach(([x, z]) => { mesh(new THREE.CylinderGeometry(0.25, 0.35, 2.4, 10), M({color: 0x94653a}), [x, 1.4, z], g); mesh(new THREE.IcosahedronGeometry(1.7, 2), M({color: 0x4fae52, roughness: 1}), [x, 3.6, z], g); });
		const sh = new THREE.Shape(); for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, r = 2.3 + 0.35 * Math.sin(a * 3 + 1) + 0.2 * Math.sin(a * 5); i ? sh.lineTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 0.8) : sh.moveTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 0.8); }
		const p = mesh(new THREE.ShapeGeometry(sh), M({color: 0x4fb3ec, roughness: 0.05, metalness: 0.25}), [0, 0.03, 1.5], g); p.rotation.x = -Math.PI / 2;
		const sun = mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshBasicMaterial({color: 0xffd84a}), [0, 0, 0], g); sun.castShadow = false;
		g.time = (t) => { const a = Math.PI * (0.86 - 0.5 * t); sun.position.set(Math.cos(a) * 11, 3.2 + Math.sin(a) * 4, -15); }; g.puddle = p; g.time(0); return g; };
	// A syringe standing on its closed tip. ml → plunger height: 60 ml = 3.6 units.
	const U = 3.6 / 60;
	W.syringe = (x, kind) => { const g = K.add(new THREE.Group()); g.position.set(x, 0, 0);
		mesh(new THREE.CylinderGeometry(0.5, 0.62, 0.3, 32), M({color: 0x25325f}), [0, 0.15, 0], g); mesh(new THREE.CylinderGeometry(0.78, 0.78, 4.3, 48, 1, true), W.glass(), [0, 2.45, 0], g); mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.08, 48), M({color: 0x25325f}), [0, 0.32, 0], g);
		const fill = mesh(new THREE.CylinderGeometry(0.74, 0.74, 1, 48), kind === 'water' ? W.waterM() : M({color: 0xbfd3e6, transparent: true, opacity: 0.35, depthWrite: false}), [0, 0, 0], g);
		const pl = new THREE.Group(); g.add(pl); mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.26, 40), M({color: 0x2b2f3d}), [0, 0.13, 0], pl); mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.6, 20), M({color: 0xffffff}), [0, 1.5, 0], pl); mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.14, 40), M({color: 0xffffff}), [0, 2.85, 0], pl);
		for (let v = 0; v <= 60; v += 10) { mesh(new THREE.BoxGeometry(v % 20 ? 0.22 : 0.36, 0.035, 0.03), M({color: 0x17245c}), [0.3, 0.37 + v * U, 0.76], g); if (v % 20 === 0) S.label(`${v}`, [x + 1.15, 0.37 + v * U, 0.4], {cls: 'plain num'}); }
		g.set = (ml, F = 0) => { fill.scale.y = ml * U; fill.position.y = 0.37 + ml * U / 2; pl.position.y = 0.37 + ml * U; if (g.arrow) { g.arrow.parent?.remove(g.arrow); g.arrow = null; } if (F > 1) { const L = 0.5 + F / 50 * 1.1, y = pl.position.y + 3; g.arrow = K.arrow([0, y + L, 0], [0, y, 0], YEL, 0.1); g.add(g.arrow); } }; g.set(60); return g; };
	W.home = {pos: [5, 5, 10], at: [0, 1.4, 0]}; S.setView(W.home.pos, W.home.at);
	W.clear = () => { W.table.visible = true; K.clear(); };
	return W;
}
export async function hook(S, W) {
	W.clear(); const st = W.street(); S.setView([0, 5.5, 12.5], [0, 1.2, -2]);
	const clock = S.label('08:00', [-3.6, 1.6, 3], {cls: 'y big num'}); await S.wait(2.5);
	await S.anim(8, (t) => { st.time(t); const k = Math.max(0.001, 1 - t); st.puddle.scale.set(Math.sqrt(k), Math.sqrt(k), 1); const h = 8 + Math.round(t * 14) / 2; clock.set(`${String(Math.floor(h)).padStart(2, '0')}:${h % 1 ? '30' : '00'}`); }, {easing: (t) => t});
	st.puddle.visible = false; S.label('?', [0, 0.8, 1.5], {cls: 'big y'});
}
function three(S, W, names = true) { W.clear(); S.setView([0, 4.6, 10.5], [0, 1.2, 0]); W.ice([-3.6, 0, 0]); W.vessel([0, 0, 0], 0.95, 2.4, 1.6); W.balloon([3.6, 0, 0]); return names; }
async function states(S, W) { three(S, W); await S.wait(1); S.label('מוצק', [-3.6, 2.2, 0], {cls: 'y'}); await S.wait(3.4); S.label('נוזל', [0, 2.95, 0], {cls: 'y'}); await S.wait(3.8); S.label('גז', [3.6, 3.2, 0], {cls: 'y'}); }
// Same volume: r² h is equal in both vessels (0.7² × 2.6 = 1.7² × 0.441).
function pourSet(S, W) { W.clear(); S.setView([0, 4.8, 10], [0, 1.3, 0]); return [W.vessel([-2.3, 0, 0], 0.7, 3.2, 2.6), W.vessel([1.8, 0, 0], 1.7, 1.5, 0)]; }
const pourGo = (S, W, [a, b]) => { const jet = W.mesh(new S.THREE.CylinderGeometry(0.09, 0.09, 1, 12), W.waterM(), [0.95, 1.8, 0]); jet.scale.y = 2.6; a.position.set(-0.3, 3, 0); a.rotation.z = -0.5; return S.anim(4, (t) => { a.level(2.6 * (1 - t)); b.level(2.6 * 0.49 / (1.7 * 1.7) * t); a.rotation.z = -0.5 - 0.9 * t; }, {easing: (t) => t}).then(() => { jet.visible = false; a.rotation.z = 0; a.position.set(-2.3, 0, 0); }); };
async function pour(S, W) { const v = pourSet(S, W); await S.wait(1.4); await pourGo(S, W, v); S.label('אותה כמות', [1.8, 2.1, 0], {cls: 'g'}); }
function thermo(S, W) { const {THREE} = S; W.clear(); S.setView([0, 3.2, 9.5], [0, 2.3, 0]); const g = W.K.add(new THREE.Group()); W.mesh(W.K.roundGeo(1.5, 5, 0.3, 0.14), W.M({color: 0xffffff, roughness: 0.5}), [0, 2.6, -0.25], g); W.mesh(new THREE.SphereGeometry(0.36, 24, 18), W.M({color: 0xf0632e, roughness: 0.3}), [0, 0.6, 0.05], g); W.mesh(new THREE.CylinderGeometry(0.17, 0.17, 4, 20), W.glass(), [0, 2.7, 0.05], g); const c = W.mesh(new THREE.CylinderGeometry(0.13, 0.13, 1, 20), W.M({color: 0xf0632e, roughness: 0.3}), [0, 0, 0.05], g); const Y = (T) => 1.5 + T / 100 * 2.6; g.set = (T) => { const h = Y(T) - 0.7; c.scale.y = h; c.position.y = 0.7 + h / 2; }; for (let T = -20; T <= 110; T += 10) W.mesh(new THREE.BoxGeometry(T % 50 ? 0.16 : 0.32, 0.03, 0.02), W.M({color: 0x17245c}), [0.42, Y(T), -0.08], g); S.label('0°', [1.15, Y(0), 0], {cls: 'num'}); S.label('100°', [1.25, Y(100), 0], {cls: 'num'}); g.set(20); g.Y = Y; return g; }
async function heat(S, W) { const t = thermo(S, W); await S.wait(3); await S.anim(1.6, (k) => t.set(20 - 20 * k)); W.ice([-2.6, 1.2, 0], 1.1); S.label('קופאים', [-2.6, 2.75, 0], {cls: 'y'}); await S.wait(2.6); await S.anim(2.4, (k) => t.set(100 * k)); const d = W.dots(26, [1.6, 2, 0.8]); d.position.set(2.9, 2.4, 0); W.vessel([2.9, 1.2, 0], 0.7, 1.2, 0.9); S.label('רותחים', [2.9, 0.9, 0], {cls: 'y'}); }
async function change(S, W) { const {THREE} = S; W.clear(); S.setView([0, 4.4, 9.5], [0, 1.5, 0]); const pan = W.vessel([0, 0, 0], 1.8, 0.9, 0), ice = W.ice([0, 0.06, 0], 1.5), l = S.label('מוצק', [0, 3.1, 0], {cls: 'y'}); void THREE; await S.wait(1.6); await S.anim(3.4, (t) => { const k = Math.cbrt(Math.max(0.0001, 1 - t)); ice.scale.setScalar(k); ice.position.y = 0.06 + 0.75 * k; pan.level(0.33 * t); }, {easing: (t) => t}); ice.visible = false; l.set('נוזל'); await S.wait(1.5); const d = W.dots(60, [3, 3.4, 2.4]); d.position.y = 0.4; await S.anim(4.5, (t) => { pan.level(0.33 * (1 - t)); d.children.forEach((c, i) => { c.visible = i / 60 < t; }); }, {easing: (t) => t}); l.set('גז: אדי מים'); }
export const teach = [states, pour, heat, change];

const pair = (S, W) => { W.clear(); S.setView([0, 5, 14], [0.2, 3.2, 0]); return [W.syringe(-2.2, 'air'), W.syringe(2.2, 'water')]; };
const names = (S) => { S.label('אוויר', [-2.2, -0.15, 1.6], {cls: 'y'}); S.label('מים', [2.2, -0.15, 1.6], {cls: 'y'}); };
export async function predictView(S, W) { pair(S, W); names(S); }
export async function experiment(S, W, ui) {
	const s = pair(S, W); names(S); const kg = (F) => (F < 1 ? 'לא לוחצים' : `כמו ${Math.round(F / 10)} ק"ג`);
	const run = async (i, f, name, instr, say) => { ui.instr(instr, say); let F = 0; const cnt = () => ui.counter(`${name}: <span class="num">${f(F).toFixed(0)}</span> מיליליטר`);
		const sl = ui.slider({label: 'כמה חזק לוחצים', min: 0, max: 50, value: 0, fmt: kg, onInput: (v) => { F = v; s[i].set(f(F), F); cnt(); }});
		if (S.fast) sl.set(50); else await new Promise((r) => { sl.input.addEventListener('input', () => { if (F >= 50) r(); }); }); S.sfx?.('good'); await S.wait(1.4); sl.remove(); };
	await run(0, air, 'אוויר', 'לוחצים על האוויר, עד הסוף.', W.C.air); await ui.button('עכשיו המים ←'); ui.clear();
	await run(1, water, 'מים', 'לוחצים על המים, עד הסוף.', W.C.water); ui.instr('המים כמעט לא זזו.'); await Promise.race([ui.say(W.C.done), S.wait(6)]); await ui.button('למה? ←'); ui.clear();
	return {air: 31, water: 60};
}
export function reveal(S, W) {
	const {THREE} = S, s = pair(S, W); s[0].set(air(50), 50); s[1].set(water(50), 50); S.clearLabels(); names(S); S.setView([0, 4.6, 16], [0, 3, 0]);
	// Two magnifier windows: far particles in air, touching ones in water.
	const lens = (x, n, r, col) => { const g = W.K.add(new THREE.Group()); g.position.set(x, 3, 2); W.mesh(new THREE.CircleGeometry(1.3, 48), new THREE.MeshBasicMaterial({color: 0xffffff}), [0, 0, 0], g); W.mesh(new THREE.TorusGeometry(1.3, 0.09, 12, 60), W.M({color: 0x25325f}), [0, 0, 0], g); const m = new THREE.MeshBasicMaterial({color: col}), geo = new THREE.CircleGeometry(r, 20), P = []; if (n) for (let i = 0; i < n; i++) P.push([Math.cos(i * 2.4) * Math.sqrt((i + 0.5) / n) * 1.1, Math.sin(i * 2.4) * Math.sqrt((i + 0.5) / n) * 1.1]); else for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const a = (i + (j & 1) / 2) * r * 2.04, b = j * r * 1.78; if (Math.hypot(a, b) < 1.2 - r) P.push([a, b]); } P.forEach(([a, b]) => { const o = W.mesh(geo, m, [a, b, 0.02], g); o.castShadow = false; o.userData = [a, b, Math.random() * 6]; }); const off = S.tick(() => { if (!g.parent) return off(); const t = performance.now() / 1000; g.children.forEach((o) => { if (Array.isArray(o.userData)) { const [a, b, f] = o.userData, k = n ? 0.1 : 0.012; o.position.x = a + Math.sin(t * 2 + f) * k; o.position.y = b + Math.cos(t * 1.7 + f) * k; } }); }); S.label(n ? 'הרבה מקום ריק' : 'צמודים', [x, 1.3, 2.2], {cls: 'g'}); };
	setTimeout(() => { if (s[0].parent) { lens(-2.2, 9, 0.11, 0x6f8fb0); lens(2.2, 0, 0.11, 0x2f86c9); } }, S.fast ? 0 : 3500);
}
export async function practiceView(S, W, ui, it) {
	const v = it.view;
	if (v === 'three') three(S, W); else if (v === 'pour') W.v = pourSet(S, W); else if (v === 'thermo') W.t = thermo(S, W);
	else if (v === 'puddle') { W.clear(); const s = W.street(); s.time(0.8); s.puddle.scale.set(0.5, 0.5, 1); S.setView([0, 5.5, 12.5], [0, 1.2, -2]); }
	else { W.clear(); S.setView([0, 3.6, 8], [0, 1.5, 0]); const can = W.mesh(new S.THREE.CylinderGeometry(0.85, 0.85, 2.9, 48), W.M({color: 0xff9a2e, roughness: 0.25, metalness: 0.35}), [0, 1.5, 0]); void can; W.mesh(new S.THREE.CylinderGeometry(0.78, 0.85, 0.16, 48), W.M({color: 0xe3e8ee, metalness: 0.7, roughness: 0.3}), [0, 3.02, 0]); for (let i = 0; i < 70; i++) { const a = i * 2.4, y = 0.3 + ((i * 0.618) % 1) * 2.4, d = W.mesh(new S.THREE.SphereGeometry(0.035 + (i % 4) * 0.014, 10, 8), W.M({color: 0xe4f5ff, roughness: 0.05}), [Math.cos(a) * 0.86, y, Math.sin(a) * 0.86]); d.scale.y = 1.35; } }
	return true;
}
export async function practiceAfter(S, W, ui, it) {
	if (it.view === 'pour') { await pourGo(S, W, W.v); S.label('200 מיליליטר', [1.8, 2.1, 0], {cls: 'g'}); }
	if (it.view === 'thermo') { await S.anim(2, (k) => W.t.set(20 - 25 * k)); W.ice([-2.4, 1.2, 0], 1.1); }
	if (it.view === 'puddle' || it.view === 'cup') { const d = W.dots(70, it.view === 'cup' ? [5, 3.6, 2] : [6, 5, 3]); d.position.set(0, 0.2, it.view === 'cup' ? 0 : 1.5); }
}
export async function end(S, W) { three(S, W); }
