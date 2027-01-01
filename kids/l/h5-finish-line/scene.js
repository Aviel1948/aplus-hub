// h5-finish-line: two running lanes in a school gym. 1 unit = 1 m, a lane is exactly 12 m long: the start line is 0, the finish line is 1.
import {makeKit, C as COL} from '../../js/kit.js';
const LEN = 12, X = (f) => -LEN / 2 + LEN * f, WID = 2.3, ZA = -2.65, ZB = 2.65, YAEL = COL.orange, OMER = COL.blue, THIRD = COL.green;
const DIR = [0, 0.72, 1], ONE = [[-6.8, 0, -1.6], [6.8, 2.9, 1.9]], TWO = [[-6.8, 0, -3.9], [6.8, 2.9, 4.5]];
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K};
	Object.assign(S.sun.shadow.camera, {left: -14, right: 14, top: 14, bottom: -14, far: 60}); S.sun.shadow.camera.updateProjectionMatrix();
	const floor = S.woodTexture('#d9a765', 5);
	// Almost no perspective at all, so the same place on both lanes is the same place on the screen. A far camera needs a far near plane.
	W.front = (box) => { S.camera.fov = 2; S.camera.near = 60; K.fit(box, {dir: DIR}); S.camera.updateProjectionMatrix(); };
	W.room = () => { S.camera.near = 0.05; K.start(); K.box([90, 0.4, 70], K.mat(0xffffff, {map: floor}), [0, -0.21, 20]);
		// The gym: wall, windows, wall bars, mats and a basket, far behind the lanes.
		K.box([90, 24, 0.4], 0xe9eef2, [0, 12, -11], {shadow: false}); K.box([70, 1.5, 0.1], 0x7fb3a6, [0, 0.75, -10.7], {shadow: false});
		for (const x of [-15, -9, 9, 15]) K.box([4.4, 2.4, 0.1], 0xbfe2f5, [x, 6.4, -10.7], {shadow: false});
		for (const x of [-10.5, -8.2, 8.2, 10.5]) { for (const d of [-1, 1]) K.box([0.14, 4, 0.2], 0xb77b43, [x + d, 2, -10.4]); for (let i = 1; i < 10; i++) K.cyl(0.055, 2, 0xd49a5c, [x, i * 0.42, -10.35]).rotation.z = Math.PI / 2; }
		K.box([0.2, 5, 0.2], COL.grey, [0, 2.5, -10.3]); K.box([2.3, 1.5, 0.1], COL.white, [0, 4.6, -10]); K.box([0.8, 0.6, 0.12], COL.orange, [0, 4.4, -9.96]); const ring = K.mesh(new THREE.TorusGeometry(0.34, 0.04, 10, 30), COL.orange, [0, 3.95, -9.6]); ring.rotation.x = Math.PI / 2;
		for (const [x, c] of [[-4.5, 0x4f7fb5], [4.5, 0xc96a55]]) for (let i = 0; i < 3; i++) K.box([2.6, 0.24, 1.3], c, [x, 0.13 + i * 0.26, -9.4]);
		// Floor markings of a ball court.
		K.box([44, 0.005, 0.08], 0xffffff, [0, 0, -5.2], {shadow: false}); K.box([44, 0.005, 0.08], 0xffffff, [0, 0, 5.6], {shadow: false}); };
	// A lane of n equal parts. L.set(n), L.fill(k): the first k parts get the runner's colour. L.cutAt(f): one more line.
	W.lane = (z, n, color, {name = ''} = {}) => {
		const L = K.group([0, 0, z]); L.z = z; L.color = new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.12); L.tiles = []; L.lines = []; L.hue = color;
		const mk = (f, thick = 0.07) => { const b = K.box([thick, 0.03, WID], COL.ink, [X(f), 0.075, 0], {parent: L, shadow: false}); b.f = f; L.lines.push(b); return b; };
		L.cutAt = (f) => mk(f);
		L.set = (m) => { [...L.tiles, ...L.lines].forEach((o) => { L.remove(o); o.geometry.dispose(); }); L.tiles = []; L.lines = []; L.n = m; for (let i = 0; i < m; i++) { const t = K.box([LEN / m, 0.06, WID], i % 2 ? 0xe3e7ee : 0xf9fafc, [X((i + 0.5) / m), 0.03, 0], {parent: L}); t.base = t.material.color.clone(); L.tiles.push(t); } for (let i = 0; i <= m; i++) mk(i / m, i % m ? 0.07 : 0.16); L.fill(L.k ?? 0); return L; };
		L.fill = (k) => { L.k = k; L.tiles.forEach((t, i) => t.material.color.copy(i < k ? L.color : t.base)); return L; };
		// Finer parts: the new lines fall into place.
		L.split = async (m, sec = 0.8) => { const f = L.k / L.n, old = L.n; L.k = Math.round(f * m); L.set(m); const add = L.lines.filter((b) => Math.abs(b.f * old - Math.round(b.f * old)) > 1e-6); S.sfx('tok'); await S.anim(sec, (t) => add.forEach((b) => { b.position.y = 0.075 + 1.6 * (1 - t); })); };
		L.set(n); K.label('0', [X(0), 0, z + WID / 2 + 0.3], 'num'); K.label('1', [X(1), 0, z + WID / 2 + 0.3], 'num'); return L;
	};
	W.signs = (z = -1.6) => { K.sign('זינוק', [X(0), 1.15, z], {w: 1.9, hh: 0.8, size: 170, bg: '#17223f', fg: '#ffffff'}); K.sign('סיום', [X(1), 1.15, z], {w: 1.9, hh: 0.8, size: 170, bg: '#17223f', fg: '#ffffff'}); for (const x of [0, 1]) K.box([0.08, 0.9, 0.08], COL.grey, [X(x), 0.45, z - 0.04]); };
	// A child who runs to the right. The feet stand exactly on the point.
	W.runner = (f, z, shirt, hair = 0x3a2a20) => {
		const g = K.group([X(f), 0.06, z]), limb = (len, r, c, y, dz) => { const p = new THREE.Group(); p.position.set(0, y, dz); g.add(p); K.mesh(new THREE.CapsuleGeometry(r, len - 2 * r, 6, 14), c, [0, -len / 2, 0], {parent: p}); return p; };
		const A = limb(0.72, 0.085, 0x2b3a5e, 0.72, 0.11), B = limb(0.72, 0.085, 0x2b3a5e, 0.72, -0.11), P = limb(0.52, 0.06, 0xd9a07a, 1.2, 0.27), Q = limb(0.52, 0.06, 0xd9a07a, 1.2, -0.27); for (const l of [A, B]) K.mesh(K.roundGeo(0.24, 0.1, 0.13, 0.04), COL.white, [0.04, -0.69, 0], {parent: l});
		K.mesh(K.roundGeo(0.3, 0.6, 0.44, 0.12), shirt, [0, 0.96, 0], {parent: g}); K.ball(0.2, 0xd9a07a, [0.02, 1.46, 0], {parent: g}); K.ball(0.215, hair, [-0.05, 1.52, 0], {parent: g}); for (const d of [-0.08, 0.08]) K.ball(0.026, COL.ink, [0.205, 1.47, d], {parent: g, shadow: false});
		g.hit = K.mesh(new THREE.BoxGeometry(1.7, 2.3, 1.7), new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}), [0, 0.9, 0], {parent: g, shadow: false}); g.hit.receiveShadow = false;
		g.f = f; g.pose = (p, a = 0.75) => { const s = Math.sin(p) * a; A.rotation.z = s; B.rotation.z = -s; P.rotation.z = -s; Q.rotation.z = s; }; g.at = (v, a = 0.75) => { g.f = v; g.position.x = X(v); g.pose(v * LEN * 2.6, a); };
		g.run = async (to, sec) => { const a = g.f; await S.anim(sec, (t) => g.at(a + (to - a) * t, 0.75 * Math.min(1, 4 * t, 4 * (1 - t))), {easing: (t) => t}); g.at(to, 0); }; g.at(f, 0); return g; };
	W.tag = (t, f, z, cls = z ? 'y' : 'y big') => K.label(t, [X(f), 2.45, z], cls);
	// Counts the parts one by one.
	W.count = (L, k = L.n, dy = 0.1) => { (L.marks ?? []).forEach((m) => m.remove()); L.marks = Array.from({length: k}, (_, i) => K.label(`${i + 1}`, [X((i + 0.5) / L.n), dy, L.z + 0.5], 'num')); return L.marks; };
	// A thin line across both lanes at one place, to compare two runners fairly.
	W.across = (f, color = COL.ink, a = -3.8, b = 3.8) => K.add(K.bar([X(f), 0.12, a], [X(f), 0.12, b], color, 0.035));
	return W;
}
const F = (a, b) => `<bdi dir="ltr"><span class="fr"><b>${a}</b><b>${b}</b></span></bdi>`;
const pair = (W, [n1, k1], [n2, k2]) => { W.room(); W.signs(-4.3); const a = W.lane(ZA, n1, YAEL).fill(k1), b = W.lane(ZB, n2, OMER).fill(k2); W.a = a; W.b = b; W.ra = W.runner(k1 / n1, ZA, YAEL); W.rb = W.runner(k2 / n2, ZB, OMER, 0x1f1a18); W.front(TWO); };
const single = (W, n, k, color = THIRD) => { W.room(); W.signs(); W.a = W.lane(0, n, color).fill(k); W.ra = W.runner(k / n, 0, color); W.front(ONE); };
const mats = (W) => { const g = W.K.group(); for (let i = 0; i < 6; i++) { const m = W.K.mesh(W.K.roundGeo(1.94, 3, 0.3, 0.1), i % 2 ? 0x4f7fb5 : 0x5f91c8, [-4 + i * 2, 1.5, 4.3], {parent: g}); m.receiveShadow = true; } return g; };
export function cover(S, W) { W.room(); W.signs(-4.3); W.lane(ZA, 4, YAEL).fill(3); W.lane(ZB, 8, OMER).fill(3); W.runner(0.75, ZA, YAEL).pose(1.4); W.runner(3 / 8, ZB, OMER, 0x1f1a18).pose(-1.4); W.K.fit([[-3.5, 0, -2.6], [6.4, 1.9, 2.6]], {dir: [1, 0.5, 0.5], pad: 1}); }
export async function hook(S, W) {
	const {K} = W; W.room(); W.signs(-4.3); W.lane(ZA, 4, YAEL); W.lane(ZB, 8, OMER); const a = W.runner(0, ZA, YAEL), b = W.runner(0, ZB, OMER, 0x1f1a18); mats(W); S.clearLabels();
	K.fit([[-6.6, 0, -2.9], [6.8, 3.1, 4.5]], {dir: [-0.75, 0.12, 1]}); const la = K.label('יעל', [-6, 2.1, ZA]), lb = K.label('עומר', [-6, 2.1, ZB]); await S.wait(3.2);
	la.remove(); a.run(0.75, 2.4); await S.wait(1.4); K.label(`יעל עברה ${F(3, 4)}`, [1, 2.3, 4.5], 'y big'); await S.wait(2.2); lb.remove(); b.run(5 / 8, 2.2); await S.wait(1.3); K.label(`עומר עבר ${F(5, 8)}`, [1, 0.75, 4.5], 'y big'); await S.wait(1);
}
async function place(S, W) {
	const {K} = W; W.room(); W.signs(); const L = W.lane(0, 1, THIRD), r = W.runner(0, 0, THIRD); W.front(ONE); await S.wait(4); await L.split(4, 0.9); await S.wait(1.4); for (let i = 0; i < 4; i++) K.label(F(1, 4), [X((i + 0.5) / 4), 0.1, 0.25]); await S.wait(1.6);
	for (let k = 1; k <= 3; k++) { await r.run(k / 4, 0.75); L.fill(k); S.sfx('tok'); await S.wait(0.15); } await S.wait(0.3); W.tag(F(3, 4), 0.75, 0);
}
async function gaps(S, W) {
	const {K} = W; single(W, 4, 3); await S.wait(1.4); const red = []; for (let i = 0; i <= 4; i++) { L5(i); await S.wait(0.35); } function L5(i) { red.push(K.label(`${i + 1}`, [X(i / 4), 0.1, -0.35], 'bad num')); S.sfx('tok'); W.a.lines[i].material.color.set(COL.red); } const t = K.label('5 קווים', [X(0.3), 1.75, 0], 'bad big'); await S.wait(2.6); red.forEach((l) => l.remove()); t.remove(); W.a.lines.forEach((l) => l.material.color.set(COL.ink));
	for (let i = 0; i < 4; i++) { K.label(`${i + 1}`, [X((i + 0.5) / 4), 0.1, 0.2], i < 3 ? 'y num' : 'num'); S.sfx('tok'); await S.wait(0.35); } K.label('4 קטעים', [X(0.3), 1.75, 0], 'y big'); await S.wait(2.4); W.tag(F(3, 4), 0.75, 0);
}
async function compare(S, W) {
	pair(W, [2, 1], [8, 3]); W.a.fill(1); W.tag(F(1, 2), 0.5, ZA); W.tag(F(3, 8), 3 / 8, ZB); await S.wait(7.2); await W.a.split(8, 1.1); await S.wait(2); W.count(W.a, 4); W.count(W.b, 3); await S.wait(1.2); W.across(0.5, COL.green); W.across(3 / 8, COL.red); W.K.label(`${F(1, 2)} = ${F(4, 8)}`.replace(/^/, '<bdi dir="ltr" class="m">').concat('</bdi>'), [X(0.8), 1.6, ZA], 'big');
}
export const teach = [place, gaps, compare];
export function notes(S, W) { single(W, 4, 3); W.tag(F(3, 4), 0.75, 0); }
export async function lab(S, W, ui) {
	const {K, C} = W, T = C.lab; W.room(); W.signs(-4.3); const a = W.lane(ZA, 4, YAEL), b = W.lane(ZB, 4, OMER), ya = W.runner(0, ZA, YAEL), om = W.runner(0, ZB, OMER, 0x1f1a18); Object.assign(W, {a, b, ra: ya, rb: om}); W.front([[-8, 0, -3.9], [6.8, 2.9, 4.5]]);
	K.label('יעל', [-7.6, 0.1, ZA]); K.label('עומר', [-7.6, 0.1, ZB]); const show = () => ui.read([['יעל עברה', ya.k ? `${ya.k} מתוך ${a.n}` : '0', ya.k === 3], ['עומר עבר', om.k ? `${om.k} מתוך ${b.n}` : '0', om.k === 5 && b.n === 8]]); ya.k = om.k = 0; show();
	// Drag a runner; the colour on the floor and the count follow the last line that was crossed.
	const goal = async (r, L, want, no) => { let held = false, ok = false; const ar = K.add(K.arrow([X(0) + 1, 1, L.z + 0.5], [X(0) + 3, 1, L.z + 0.5], COL.ink, 0.06)), put = (k) => { if (k !== r.k) S.sfx('tok'); r.k = k; L.fill(k); show(); };
		const stop = ui.drag([r], {normal: [0, 1, 0], at: [0, 0.9, 0], start: () => { held = true; ar.visible = false; }, on: (p) => { const f = Math.max(0, Math.min(1, (p.x + LEN / 2) / LEN)); r.at(f); put(Math.round(f * L.n)); }, end: () => { held = false; r.at(r.k / L.n, 0); ok = r.k === want; if (!ok && r.k) ui.instr(no.t, no); }});
		await ui.until(() => ok && !held, () => { r.at(want / L.n, 0); put(want); ok = true; }); stop(); K.drop(ar); S.sfx('good'); };
	ui.instr(T.yael.t, T.yael); await goal(ya, a, 3, T.near); W.tag(F(3, 4), 0.75, ZA); await S.wait(0.7);
	// Every quarter of the second lane is cut in two by a tap.
	ui.instr(T.cut.t, T.cut); const cut = new Set(), zones = Array.from({length: 4}, (_, i) => { const m = K.mesh(new S.THREE.BoxGeometry(LEN / 4, 0.3, WID + 0.5), new S.THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}), [X((i + 0.5) / 4), 0.1, ZB], {shadow: false}); m.receiveShadow = false; m.i = i; m.tip = K.add(K.dash([X((i + 0.5) / 4), 0.1, ZB - WID / 2], [X((i + 0.5) / 4), 0.1, ZB + WID / 2], COL.red, 0.03, 6)); return m; });
	const slice = async (i) => { if (cut.has(i)) return; cut.add(i); K.drop(zones[i].tip); const l = b.cutAt((i + 0.5) / 4); S.sfx('tok'); await S.anim(0.3, (t) => { l.position.y = 0.075 + 1.2 * (1 - t); }); };
	let stop = ui.tap(zones, (o) => slice(o.i)); await ui.until(() => cut.size === 4, async () => { for (let i = 0; i < 4; i++) await slice(i); }); stop(); await S.wait(0.4); b.set(8); zones.forEach((z) => K.drop(z)); S.sfx('good'); show(); await S.wait(0.5);
	ui.instr(T.omer.t, T.omer); await goal(om, b, 5, T.near2); W.tag(F(5, 8), 5 / 8, ZB); await S.wait(0.7);
	// The rope starts at the finish line and is pulled back until it meets the first runner.
	ui.instr(T.rope.t, T.rope); const rope = K.group([X(1), 0, 0]); rope.add(K.bar([0, 1, -4], [0, 1, 4], COL.red, 0.07)); for (const z of [-4, 4]) { K.cyl(0.07, 1.15, COL.ink, [0, 0.57, z], {parent: rope}); K.cyl(0.28, 0.08, COL.ink, [0, 0.04, z], {parent: rope}); } const hit = K.mesh(new S.THREE.BoxGeometry(1.5, 1.8, 8.6), new S.THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}), [0, 0.9, 0], {parent: rope, shadow: false}); hit.receiveShadow = false; W.rope = rope;
	const ar = K.add(K.arrow([5.7, 1, 0], [4, 1, 0], COL.ink, 0.06)); let rf = 1; const move = (f) => { rf = Math.max(0.75, Math.min(1, f)); rope.position.x = X(rf); };
	stop = ui.drag([rope], {normal: [0, 1, 0], at: [0, 1, 0], start: () => { ar.visible = false; }, on: (p) => move((p.x + LEN / 2) / LEN)}); await ui.until(() => rf < 0.752, () => move(0.75)); stop(); move(0.75); K.drop(ar); S.sfx('good'); await S.wait(0.5);
	// Same-size parts show by how much: one eighth.
	await a.split(8, 0.9); W.count(a, 6); W.count(b, 5); W.across(5 / 8, COL.ink, ZB - WID / 2, ZA - WID / 2); b.tiles[5].material.color.set(COL.yellow); K.label(F(1, 8), [X(5.5 / 8), 0.1, ZB + 0.55], 'y'); await ui.button('מה גילינו?');
}
export function example(S, W) { pair(W, [3, 2], [9, 5]); W.tag(F(2, 3), 2 / 3, ZA); W.tag(F(5, 9), 5 / 9, ZB); }
// The engine's help text is almost white on pink (center.css .hint); make it readable here.
const dark = () => { const f = document.querySelector('#fb'); if (f) f.style.color = 'var(--in)'; };
const PAIRS = {ex: [[3, 2], [9, 5]], p1: [[5, 4], [10, 7]], p1b: [[3, 2], [12, 7]]};
export function view(S, W, ui, it) {
	const {K} = W, P = PAIRS[it.see]; W.a = W.b = null; if (P) { pair(W, ...P); W.tag(F(P[0][1], P[0][0]), P[0][1] / P[0][0], ZA); W.tag(F(P[1][1], P[1][0]), P[1][1] / P[1][0], ZB); return true; }
	if (it.see === 'p0') single(W, 5, 2); else if (it.see === 'p2') single(W, 4, 3, COL.violet); else if (it.see === 'p5') { single(W, 4, 3, COL.pink); K.dim([X(0.75), 0.2, 1.5], [X(1), 0.2, 1.5], '3 מ׳', {side: [0, 0, 1], tick: 0.25, off: [0, 0, 0.55]}); } else if (it.see === 'mid') { W.room(); W.signs(); W.a = W.lane(0, 4, THIRD); for (const [a, b] of [[1, 2], [3, 4]]) { K.cyl(0.05, 1.5, COL.ink, [X(a / b), 0.8, 0]); W.tag(F(a, b), a / b, 0, 'big'); } W.front(ONE); }
	return true;
}
// What the mistake missed: parts counted one by one, or both lanes cut to the same size.
const explain = async (S, W, it, full) => { const P = PAIRS[it.see], n = W.a?.n; if (P) { if (n !== P[1][0]) await W.a.split(P[1][0], 0.9); if (full) { W.count(W.a, W.a.k); W.count(W.b, W.b.k); W.across(W.ra.f, COL.green); W.across(W.rb.f, COL.red); } } else if (it.see === 'p0' || it.see === 'p2') W.count(W.a); else if (it.see === 'p5') { W.count(W.a); if (full) for (let i = 0; i < 3; i++) W.K.label('3 מ׳', [X((i + 0.5) / 4), 0.1, 2.0]); } else if (it.see === 'mid') { if (n === 4) await W.a.split(8, 0.9); if (full && !W.mid) { W.mid = W.runner(5 / 8, 0, THIRD); W.a.fill(5); W.count(W.a, 5); } } };
export function wrong(S, W, ui, it) { explain(S, W, it, false); } export function hint(S, W, ui, it) { dark(); explain(S, W, it, false); } export function after(S, W, ui, it) { if (it.see === 'mid') W.mid = null; explain(S, W, it, true); }
export function end(S, W) { cover(S, W); }
// Places and lengths, measured from the meshes.
export function probe(S, W) {
	const {K} = W, r = [], box = (o) => { o.updateWorldMatrix(true, true); return new S.THREE.Box3().setFromObject(o); }, place = (o) => { const p = new S.THREE.Vector3(); o.getWorldPosition(p); return (p.x - box(W.a.tiles[0]).min.x) / (box(W.a.tiles.at(-1)).max.x - box(W.a.tiles[0]).min.x); };
	pair(W, [4, 3], [8, 5]); r.push(['lane length', box(W.a.tiles.at(-1)).max.x - box(W.a.tiles[0]).min.x, 12, 1e-5], ['yael', place(W.ra), 0.75, 1e-5], ['omer', place(W.rb), 0.625, 1e-5], ['quarter', K.size(W.a.tiles[1])[0], 3, 1e-5], ['eighth', K.size(W.b.tiles[1])[0], 1.5, 1e-5], ['lines 8', W.b.lines.length, 9], ['yael stands on a line', W.a.lines.filter((l) => Math.abs(place(l) - place(W.ra)) < 1e-5).length, 1]);
	for (const [k, P] of Object.entries(PAIRS)) { view(S, W, null, {see: k}); r.push([`${k} first`, place(W.ra), P[0][1] / P[0][0], 1e-5], [`${k} second`, place(W.rb), P[1][1] / P[1][0], 1e-5], [`${k} painted`, W.a.tiles.filter((t) => !t.material.color.equals(t.base)).length, P[0][1]]); }
	single(W, 5, 2); r.push(['noa', place(W.ra), 0.4, 1e-5], ['noa parts', W.a.tiles.length, 5]); single(W, 4, 3); r.push(['rest of lane, m', box(W.a.tiles[3]).max.x - W.ra.position.x, 3, 1e-5], ['itay lines', W.a.lines.length, 5]); return r;
}
