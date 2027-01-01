// h6-my-share: rolls on a baker's tray. Tray (n, r): n columns = the equal parts, r rolls in each. 1 unit = 10 cm.
import {makeKit, C as COL} from '../../js/kit.js';
const BUN = 0xd9964a, TAKE = 0x7440bb;
export async function setup(S) {
	const K = makeKit(S), W = {K};
	W.room = () => { K.start(); K.box([60, 0.5, 30], K.mat(0xffffff, {map: S.woodTexture('#cfae80', 4)}), [0, -0.45, -4]); K.box([160, 50, 0.5], 0xefe6dc, [0, 12, -18], {shadow: false});
		K.box([13, 9, 2.4], 0x9c5b44, [-13, 4.3, -15]); K.box([8, 3.6, 0.3], 0x3a2a2a, [-13, 3.6, -13.7]); K.box([6.6, 2, 0.2], K.mat(0xff9a3c, {emissive: 0xff7a1c, emissiveIntensity: 0.7}), [-13, 3.2, -13.5]);
		for (const y of [2, 5, 8]) { K.box([15, 0.3, 3], COL.wood, [9, y, -15]); for (let i = 0; i < 6; i++) { const b = K.ball(0.85, [0xc98644, 0xb8753a, 0xd9a05c][(i + y) % 3], [3 + i * 2.4, y + 0.7, -15]); b.scale.set(1.15, 0.7, 0.8); } } };
	W.bun = (p, parent) => { const g = new S.THREE.Group(); g.position.set(...p); parent.add(g); const m = K.ball(0.44, BUN, [0, 0.3, 0], {parent: g}); m.scale.y = 0.72; g.skin = m; return g; };
	// gap moves the columns apart; raise lifts the taken ones.
	W.tray = (n, r) => { const g = K.group(), w = n, d = r, plate = K.box([w + 0.6, 0.12, d + 0.6], K.mat(0x8f9bb0, {metalness: 0.3}), [0, -0.1, 0], {parent: g}); g.cols = Array.from({length: n}, (_, i) => { const c = new S.THREE.Group(); g.add(c); c.buns = Array.from({length: r}, (_, j) => W.bun([0, 0, j - (r - 1) / 2], c)); return c; });
		g.spread = (gap) => { g.gap = gap; g.cols.forEach((c, i) => { c.position.x = (i - (n - 1) / 2) * (1 + gap); }); plate.scale.x = (w + 0.6 + gap * (n - 1)) / (w + 0.6); }; g.take = (k, y = 0) => g.cols.forEach((c, i) => { c.position.y = i < k ? y : 0; c.buns.forEach((b) => b.skin.material.color.set(i < k ? TAKE : BUN)); }); g.spread(0); return g; };
	W.cam = (n, r, o = {}) => { const a = (n * (1 + (o.gap ?? 0))) / 2 + 0.3; return K.fit([[-a, 0, -r / 2 - 0.3], [a, o.top ?? 1, r / 2 + (o.front ?? 0.4)]], {dir: [0.12, 1, 0.9], ...o}); };
	return W;
}
export function cover(S, W) { W.room(); const g = W.tray(8, 7); g.spread(0.25); g.take(3, 0.5); W.cam(8, 7, {gap: 0.25, top: 1.4}); }
async function parts(S, W) {
	const {K} = W; W.room(); const g = W.tray(8, 7); W.g = g; W.cam(8, 7, {gap: 0.45, top: 2, front: 1.4}); let l = K.label('56 לחמניות', [0, 1.4, -3.6], 'y big'); await S.wait(2.6);
	await S.anim(1.3, (t) => g.spread(0.45 * t)); S.sfx('tok'); l.remove(); const xs = g.cols.map((c) => c.position.x); const L = xs.map((x) => K.label(K.fr(1, 8), [x, 0.2, 4.5])); await S.wait(2.2); L.forEach((x) => x.set('7')); S.sfx('tok'); await S.wait(2.4);
	for (let k = 1; k <= 3; k++) { g.take(k - 1, 0.9); g.cols[k - 1].buns.forEach((b) => b.skin.material.color.set(TAKE)); await S.anim(0.5, (t) => { g.cols[k - 1].position.y = 0.9 * t; }); L[k - 1].el.classList.add('g'); S.sfx('tok'); await S.wait(0.4); } await S.wait(0.6); K.label(K.ltr('7 × 3 = 21'), [(xs[0] + xs[2]) / 2, 2.1, -3.6], 'y big');
}
async function byThree(S, W) {
	const {K} = W; W.room(); const g = K.group(), B = []; W.bins = B; for (let i = 0; i < 56; i++) { const b = W.bun([(i % 8) - 3.5, 0, Math.floor(i / 8) - 3], g); b.a = b.position.clone(); const out = i >= 54; b.out = out; b.b = new S.THREE.Vector3(out ? 10.6 : (Math.floor(i / 3) - 8.5) * 1.02, 0, out ? (i - 54.5) * 1.1 : (i % 3 - 1) * 1.7); B.push(b); }
	K.fit([[-9.6, 0, -3.6], [11.4, 1, 3.6]], {dir: [0.05, 1, 0.9]}); await S.wait(2.6); await S.anim(1.8, (t) => B.forEach((b) => b.position.lerpVectors(b.a, b.b, t))); S.sfx('tok'); for (const z of [-1, 0, 1]) K.label('18', [-9.7, 0.3, z * 1.7]); await S.wait(1.6); B.filter((b) => b.out).forEach((b) => b.skin.material.color.set(COL.red)); K.label('נשארו 2', [10.3, 1.4, -1.6], 'bad');
}
export const teach = [parts, byThree];
export function notes(S, W) { W.room(); const g = W.tray(8, 7); g.spread(0.35); g.take(3, 0.5); W.cam(8, 7, {gap: 0.35, top: 1.6}); }
export function example(S, W) { W.room(); const g = W.g = W.tray(5, 9); g.spread(0.5); W.cam(5, 9, {gap: 0.5, front: 1.3}); g.cols.forEach((c) => W.K.label('9', [c.position.x, 0.2, 5.3])); }
export function view(S, W, ui, it, key) { if (key === 'example') { example(S, W); W.take = 2; return true; } const [n, r] = it.tray; W.room(); W.g = W.tray(n, r); W.take = it.take ?? 3; W.cam(n, r, {gap: 0.5, front: 1.3}); return true; }
// The equal parts come apart, with the number in each. Before the answer nothing more is shown.
const split = async (S, W, ui, it) => { if (it.flat) return; const g = W.g; if (g.gap < 0.4) await S.anim(0.8, (t) => g.spread(0.5 * t)); };
export const hint = split;
export const wrong = split;
export async function after(S, W, ui, it) { if (it.flat) return; await split(S, W, ui, it); const g = W.g; await S.anim(0.6, (t) => g.take(W.take, 0.7 * t)); }
export function end(S, W) { cover(S, W); }
export function probe(S, W) {
	const r = [], T = (n, k, c) => { W.room(); const g = W.tray(n, k); g.take(c, 1); g.updateWorldMatrix(true, true); const up = g.cols.filter((x) => x.position.y > 0.5).flatMap((x) => x.buns).length, all = g.cols.flatMap((x) => x.buns).length; return [all, up]; };
	for (const [name, n, k, c, all, up] of [['lesson', 8, 7, 3, 56, 21], ['example', 5, 9, 2, 45, 18], ['pick', 4, 5, 3, 20, 15], ['sold', 6, 7, 5, 42, 35], ['twin', 7, 5, 4, 35, 20]]) { const [a, b] = T(n, k, c); r.push([`${name} all`, a, all], [`${name} taken`, b, up]); }
	byThree(S, W); r.push(['left out', W.bins.filter((b) => b.out).length, 2], ['in rows', W.bins.filter((b) => !b.out).length, 54]); return r;
}
