// h7-painted-cube: a plain workshop table. 1 unit = 1 small cube = 1 cm. Blue = painted outside, wood = the cut.
import {makeKit, C as COL} from '../../js/kit.js';
const PAINT = 0x1f74c9, WOOD = 0xf3dfb6, CORE = 0xFFC928, OPEN = [0x2f7fe0, 0xef7d22, 0x2f9e6b];
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K}; const paint = K.mat(PAINT), wood = K.mat(WOOD), core = K.mat(CORE);
	// Faces of a BoxGeometry: +x −x +y −y +z −z. A face is painted only where the big body ends.
	W.block = ([l, w, h], {at = [0, h / 2, 0], parent = null} = {}) => { const g = K.group(at); g.dim = [l, h, w]; g.cubes = [];
		for (let x = 0; x < l; x++) for (let y = 0; y < h; y++) for (let z = 0; z < w; z++) { const f = [x === l - 1, x === 0, y === h - 1, y === 0, z === w - 1, z === 0], n = f.filter(Boolean).length, c = new THREE.Mesh(new THREE.BoxGeometry(0.985, 0.985, 0.985), f.map((p) => (p ? paint : n ? wood : core).clone())); c.castShadow = c.receiveShadow = true; c.n = n; c.home = new THREE.Vector3(x - (l - 1) / 2, y - (h - 1) / 2, z - (w - 1) / 2); c.position.copy(c.home); g.add(c); g.cubes.push(c); }
		g.spread = (k) => g.cubes.forEach((c) => { if (!c.away) c.position.copy(c.home).multiplyScalar(1 + k); }); g.lift = (k) => { g.position.y = (h * (1 + k)) / 2; }; g.open = (k) => { g.spread(k); g.lift(k); }; return g; };
	W.room = () => { K.start(); K.box([60, 0.8, 34], K.mat(0xffffff, {map: S.woodTexture('#b9875a', 4)}), [0, -0.4, -4]); K.box([260, 60, 0.5], 0xcfe3df, [0, 13, -26], {shadow: false}); K.box([26, 0.5, 4], 0x8f6a46, [-9, 9.5, -23.5]); [[-19, 3, 0xe9b44c], [-15, 2.2, 0xd2694a], [-11, 3.4, 0x3d8f86], [-6, 2.6, 0xe9b44c], [-1.500, 3, 0x54749c]].forEach(([x, h, c]) => K.cyl(1.2, h, c, [x, 9.75 + h / 2, -23.5])); };
	W.cam = ([l, w, h], {k = 0, side = 0.4, top = 0.2, ...o} = {}) => { const m = 1 + k; return K.fit([[-l * m / 2 - side, 0, -w * m / 2], [l * m / 2 + side, h * m + top, w * m / 2 + 0.3]], {dir: [0.75, 0.62, 1], ...o}); };
	W.dims = ([l, w, h]) => { const a = l / 2, b = w / 2; K.dim([-a, 0.03, b + 0.5], [a, 0.03, b + 0.5], `${l} ס״מ`, {side: [0, 0, 1], off: [0, 0, 0.6]}); K.dim([a + 0.5, 0.03, b], [a + 0.5, 0.03, -b], `${w} ס״מ`, {side: [1, 0, 0], off: [0.9, 0, 0]}); K.dim([-a - 0.45, 0, b + 0.1], [-a - 0.45, h, b + 0.1], `${h} ס״מ`, {side: [1, 0, 0], off: [-0.9, 0, 0]}); };
	return W;
}
const C3 = [3, 3, 3];
export function cover(S, W) { W.room(); const g = W.block(C3); g.open(0.55); W.cam(C3, {k: 0.55}); }
export async function hook(S, W) {
	const {K} = W; W.room(); W.cam(C3, {k: 0.6}); const raw = K.box([3, 3, 3], WOOD, [0, 1.5, 0]), coat = K.box([3.02, 0.001, 3.02], PAINT, [0, 0, 0]); await S.wait(1);
	// Paint rises from the table up, over every side.
	coat.geometry.dispose(); coat.geometry = new S.THREE.BoxGeometry(3.02, 1, 3.02); await S.anim(1.8, (t) => { const h = Math.max(0.01, 3.02 * t); coat.scale.y = h; coat.position.y = h / 2; }); await S.wait(0.5); K.drop(raw); K.drop(coat); const g = W.block(C3); S.sfx('tok'); await S.anim(1.4, (t) => g.open(0.5 * t)); await S.wait(1.4); await S.anim(1, (t) => g.open(0.5 * (1 - t) + 0.02));
}
const KINDS = [[3, 'שלוש פאות'], [2, 'שתי פאות'], [1, 'פאה אחת'], [0, 'בלי צבע']];
export async function lab(S, W, ui) {
	const {K, C} = W; W.room(); const g = W.block(C3), cnt = {}; W.g = g; W.cam([3, 3, 3], {k: 0.9}); ui.instr(C.lab.pull.t, C.lab.pull); let k = 0;
	const sl = ui.slider({label: 'מרחק בין הקוביות', min: 0, max: 100, value: 0, fmt: (v) => `${v}%`, onInput: (v) => { k = v / 100 * 0.9; g.open(k); }}); await ui.until(() => k > 0.72, () => sl.set(100)); sl.lock(); S.sfx('good'); await S.wait(0.6); sl.remove(); const k0 = k; await S.anim(0.4, (t) => g.open(k0 + (0.9 - k0) * t));
	// Four kinds fly to four rows on the right, in a counted order.
	const rows = {3: [4, 4.6], 2: [4, 3], 1: [4, 1.4], 0: [4, 0.2]}; const show = () => ui.read([...KINDS.map(([n, t]) => [t, cnt[n] ? `${cnt[n]}` : '?', n === 0 && !!cnt[0]]), ['ביחד', `${Object.values(cnt).reduce((a, b) => a + b, 0)}`]]); show(); ui.instr(C.lab.tap.t, C.lab.tap);
	await K.fit([[-3.2, 0, -3], [10, 5.9, 3]], {dir: [0.28, 0.42, 1], sec: 0.8});
	const send = async (n) => { if (cnt[n]) return; const L = g.cubes.filter((c) => c.n === n); cnt[n] = L.length; L.forEach((c) => { c.away = true; }); S.sfx('tok'); const from = L.map((c) => c.position.clone()), y0 = g.position.y, to = L.map((c, i) => new S.THREE.Vector3(4.2 + (i % 6) * 0.72, rows[n][1] - Math.floor(i / 6) * 0.72 + 0.35 - y0, 1.5)); await S.anim(0.9, (t) => L.forEach((c, i) => { c.position.lerpVectors(from[i], to[i], t); c.scale.setScalar(1 - 0.36 * t); })); K.label(`${L.length}`, [9.1, rows[n][1] + 0.35, 1.5], n ? 'plain big' : 'y big'); show(); S.sfx('good'); };
	const stop = ui.tap(() => g.cubes.filter((c) => !c.away), (c) => send(c.n)); await ui.until(() => Object.keys(cnt).length === 4, async () => { for (const [n] of KINDS) await send(n); }); stop(); await S.wait(1); await ui.button('מה גילינו?');
}
async function inOut(S, W) {
	W.room(); const g = W.block(C3); W.cam(C3, {k: 0.35, top: 0.7}); await S.wait(0.5); await S.anim(1, (t) => g.open(0.35 * t)); const l = W.K.label('בפנים: 27 קוביות', [0, 4.8, 0], 'y big'); await S.wait(2.6); await S.anim(0.8, (t) => g.open(0.35 * (1 - t))); l.set('על כל פאה: 9 ריבועים'); const f = g.cubes.filter((c) => c.home.z === 1); f.forEach((c) => c.material[4].color.set(CORE)); await S.wait(2.4); l.set('6 פאות: 54 ריבועים');
}
// A 4×3×2 box unfolds into its net; equal faces share a colour.
function net(W) { const {K, S} = W, [l, w, h] = [4, 3, 2], T = 0.04, hinge = (p, parent) => { const g = new W.THREE.Group(); g.position.set(...p); (parent ?? K.add(new W.THREE.Group())).add(g); return g; }, face = (s, c, p, parent) => K.box(s, c, p, {parent});
	const root = K.group(); face([l, T, w], OPEN[0], [0, 0.05, 0], root); const fr = hinge([0, 0.05, w / 2], root), bk = hinge([0, 0.05, -w / 2], root), le = hinge([-l / 2, 0.05, 0], root), ri = hinge([l / 2, 0.05, 0], root); face([l, T, h], OPEN[1], [0, 0, h / 2], fr); face([l, T, h], OPEN[1], [0, 0, -h / 2], bk); face([h, T, w], OPEN[2], [-h / 2, 0, 0], le); face([h, T, w], OPEN[2], [h / 2, 0, 0], ri); const top = hinge([0, 0, -h], bk); face([l, T, w], OPEN[0], [0, 0, -w / 2], top);
	root.fold = (t) => { const a = Math.PI / 2 * t; fr.rotation.x = -a; bk.rotation.x = a; le.rotation.z = -a; ri.rotation.z = a; top.rotation.x = a; }; return root; }
async function unfold(S, W) {
	W.THREE = S.THREE; W.room(); const n = net(W); n.fold(1); W.K.fit([[-4, 0, -6.7], [4, 2.1, 3.7]], {dir: [0.25, 1.1, 1]}); await S.wait(1.6); await S.anim(2.4, (t) => n.fold(1 - t)); const L = (t, p) => W.K.label(`<bdi dir="ltr" class="m">${t}</bdi>`, p, 'big'); await S.wait(0.4); L('4·3 = 12', [0, 0.1, 0]); L('12', [0, 0.1, -5]); await S.wait(0.9); L('4·2 = 8', [0, 0.1, 2.5]); L('8', [0, 0.1, -2.5]); await S.wait(0.9); L('6', [-3, 0.1, 0]); L('6', [3, 0.1, 0]); await S.wait(1.2); W.K.label('<bdi dir="ltr" class="m">2 · (12 + 8 + 6) = 52</bdi>', [0, 0.1, 4.6], 'y big');
}
// Painted cubes fade; what stays has no paint.
const peel = (S, g, sec = 1) => { g.cubes.forEach((c) => { if (c.n) c.material.forEach((m) => { m.transparent = true; m.needsUpdate = true; }); }); return S.anim(sec, (t) => g.cubes.forEach((c) => { if (c.n) { c.castShadow = false; c.material.forEach((m) => { m.opacity = 1 - 0.9 * t; m.depthWrite = false; }); } })); };
async function peeled(S, W) { const d = [4, 4, 4]; W.room(); const g = W.block(d); W.cam(d, {k: 0.1, top: 0.6}); await S.wait(1.6); await peel(S, g, 1.4); W.K.dim([-2, 0.04, 2.5], [2, 0.04, 2.5], '4', {side: [0, 0, 1], off: [0, 0, 0.6]}); await S.wait(0.8); W.K.dim([-1, 3.25, 1], [1, 3.25, 1], '2', {cls: 'y', off: [0, 0.5, 0]}); await S.wait(1.5); W.K.label('<bdi dir="ltr" class="m">4 − 2 = 2</bdi>', [0, 4.7, 0], 'y big'); }
export const teach = [inOut, unfold, peeled];
export function notes(S, W) { W.room(); const d = [5, 3, 3]; W.block(d); W.cam(d); }
export function example(S, W) { const d = [5, 4, 3]; W.room(); W.block(d); W.cam(d, {side: 1}); W.dims(d); }
export function view(S, W, ui, it) { const d = {four: [4, 4, 4], wrap: [6, 3, 2], boxed: [5, 4, 3], pairs: [5, 4, 3]}[it.see]; if (!d) return false; W.room(); W.g = W.block(d); const num = it.see === 'wrap' || it.see === 'pairs'; W.cam(d, {side: num ? 1 : 0.4}); if (num) W.dims(d); return true; }
const glow = (g, n) => g.cubes.forEach((c) => { if (c.n === n) c.material.forEach((m) => { if (m.color.getHex() === PAINT) m.color.set(COL.orange); }); });
const explain = (S, W, it) => { if (!W.g || !it.see) return; if (it.skill === 'מה נמצא בפנים' || it.see === 'boxed') return peel(S, W.g); if (it.skill === 'פינות של קובייה') { glow(W.g, 3); return S.anim(0.8, (t) => W.g.open(0.3 * t)); } if (it.see === 'wrap' || it.see === 'pairs') { S.orbit(true); } };
export function wrong(S, W, ui, it) { explain(S, W, it); } export function after(S, W, ui, it) { explain(S, W, it); } export function hint(S, W, ui, it) { explain(S, W, it); }
export function end(S, W) { cover(S, W); }
export function probe(S, W) { W.room(); const n = (d, k) => W.block(d).cubes.filter((c) => c.n === k).length, s = W.K.size(W.block([5, 4, 3])); const sq = (d) => W.block(d).cubes.reduce((a, c) => a + c.n, 0); return [['3 faces', n(C3, 3), 8], ['2 faces', n(C3, 2), 12], ['1 face', n(C3, 1), 6], ['no paint', n(C3, 0), 1], ['4: corners', n([4, 4, 4], 3), 8], ['4: none', n([4, 4, 4], 0), 8], ['5: none', n([5, 5, 5], 0), 27], ['box none', n([5, 4, 3], 0), 6], ['surface 3', sq(C3), 54], ['surface 4', sq([4, 4, 4]), 96], ['surface 5,4,3', sq([5, 4, 3]), 94], ['surface 6,3,2', sq([6, 3, 2]), 72], ['surface 4,3,2', sq([4, 3, 2]), 52], ['width', +s[0].toFixed(1), 5], ['height', +s[1].toFixed(1), 3], ['depth', +s[2].toFixed(1), 4]]; }
