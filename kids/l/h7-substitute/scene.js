// h7-substitute: a freight train at a country station. A wagon with its cover on = x; under every cover stands the same number of crates.
// 1 unit = 1 m, a crate is a cube of 1 m, three in a row. Loose crates stand on the platform; crates that are taken off turn grey and rise.
import {makeKit, C as COL} from '../../js/kit.js';
const COVER = 0x2f7fe0, CRATE = 0xe0a04a, LOOSE = 0x8a63d2, OFF = 0xb4bbc8, P = 3.75, BED = 1.15;
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K, S}; S.camera.near = 1; S.sun.castShadow = false;
	const geo = K.roundGeo(0.93, 0.93, 0.93, 0.05), slat = (c) => { const e = document.createElement('canvas'); e.width = e.height = 128; const g = e.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(70,40,15,.45)'; g.lineWidth = 7; g.strokeRect(8, 8, 112, 112); for (const y of [44, 84]) { g.beginPath(); g.moveTo(8, y); g.lineTo(120, y); g.stroke(); } const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; return t; };
	const wood = K.mat(0xffffff, {map: slat('#e3ab5c')}), loose = K.mat(0xffffff, {map: slat('#a98be0')}), off = K.mat(0xffffff, {map: slat('#c3c9d4')}); W.skin = {wood, loose, off};
	W.place = () => {
		K.start(); W.tok = (W.tok ?? 0) + 1; W.T = null; K.ground(0x9cc98a, 900, -0.5); K.box([400, 0.5, 5], 0xb7ada0, [0, -0.3, 0], {shadow: false}); for (let x = -40; x < 60; x += 0.9) K.box([0.3, 0.1, 3], 0x6f5138, [x, 0, 0], {shadow: false}); for (const z of [-0.75, 0.75]) K.box([400, 0.14, 0.1], 0x6a7080, [0, 0.1, z], {shadow: false});
		// Hills, a row of cypress trees and a small station far behind the train.
		for (const [x, z, r] of [[-30, -90, 26], [8, -120, 34], [48, -95, 27]]) { const h = K.ball(r, K.mat(0x86b97c, {roughness: 1}), [x, -r * 0.82, z], {shadow: false}); h.scale.y = 0.95; } for (const x of [-15, -12.5, -10, 24, 26.5, 29]) { const c = K.mesh(new THREE.ConeGeometry(0.75, 5, 9), K.mat(0x4f8f5f, {flatShading: true}), [x, 2.2, -14], {shadow: false}); c.scale.z = 0.8; }
	};
	W.seq = () => { const my = W.tok, on = () => my === W.tok, hold = () => (on() ? undefined : new Promise(() => {})); return {wait: (s) => S.wait(s).then(hold), anim: (s, f) => S.anim(s, (t) => { if (on()) f(t); }).then(hold)}; };
	W.crate = ([x, y, z], parent, m = wood) => { const c = new THREE.Mesh(geo, m); c.position.set(x, y + 0.5, z); c.castShadow = false; (parent ?? K.add(new THREE.Group())).add(c); return c; };
	const spot = (i) => [(i % 3) - 1, Math.floor(i / 3), 0];
	// k wagons with x crates in each, `extra` loose crates on the platform, `minus` crates that will be taken off.
	W.train = ({k, x, extra = 0, minus = 0}, {engine = false} = {}) => {
		const T = W.T = {k, x, extra, minus, cars: [], open: false, w: k * P - 0.45}; for (let i = 0; i < k; i++) { const g = K.group([i * P + 1.65, 0, 0]); K.box([3.3, 0.25, 1.6], 0x4b566e, [0, BED - 0.13, 0], {parent: g}); for (const d of [-1, 1]) { const w = K.cyl(0.42, 0.18, 0x2c3446, [d * 1.05, 0.56, 0.72], {parent: g}); w.rotation.x = Math.PI / 2; } if (i) K.box([0.5, 0.12, 0.2], 0x2c3446, [-1.87, 0.9, 0], {parent: g});
			g.crates = Array.from({length: x}, (_, j) => { const [a, b, c] = spot(j); return W.crate([a, BED + b, c], g); }); g.cover = K.mesh(K.roundGeo(3.24, 2.2, 1.4, 0.12), K.mat(COVER, {roughness: 0.6}), [0, BED + 1.1, 0], {parent: g}); g.tag = K.label(K.ltr('x'), [i * P + 1.65, BED + 1.1, 0.9], 'big'); T.cars.push(g); }
		T.loose = Array.from({length: extra}, (_, j) => W.crate([T.w + 1.6 + (j % 3), BED - 0.75 + Math.floor(j / 3), 0], K.group(), loose)); if (extra) { K.box([Math.min(3, extra) + 0.6, 0.5, 1.8], 0xd8d2c6, [T.w + 1.6 + (Math.min(3, extra) - 1) / 2, BED - 1, 0], {shadow: false}); T.w += 1.6 + Math.min(3, extra); }
		if (engine) { const e = K.group([-2.6, 0, 0]); K.mesh(K.roundGeo(3.6, 2.5, 1.5, 0.3), 0xd2553f, [0, 2.1, 0], {parent: e}); K.box([1.2, 0.8, 0.1], 0xcfe6f2, [-0.8, 2.6, 0.75], {parent: e}); K.box([3.64, 0.3, 1.54], 0xf3ead6, [0, 1.5, 0], {parent: e}); for (const d of [-1.1, 0, 1.1]) { const w = K.cyl(0.45, 0.2, 0x2c3446, [d, 0.58, 0.72], {parent: e}); w.rotation.x = Math.PI / 2; } }
		T.all = () => [...T.cars.flatMap((g) => g.crates), ...T.loose];
		T.show = async (q, sec = 0.9) => { if (T.open) return; T.open = true; T.cars.forEach((g) => g.tag.remove()); S.sfx('tok'); await q.anim(sec, (t) => T.cars.forEach((g) => { g.cover.position.y = BED + 1.1 + 2.6 * t; K.alpha(g.cover, 1 - t); })); T.cars.forEach((g) => { g.cover.visible = false; }); T.num = T.cars.map((g, i) => K.label(`${x}`, [i * P + 1.65, BED - 0.72, 0.95])); };
		// Taken from the last wagon, from the top down.
		T.take = async (q) => { if (T.out || !minus) return; T.out = T.cars.slice().reverse().flatMap((g) => g.crates.slice().reverse()).slice(0, minus); T.out.forEach((c) => { c.material = off; }); S.sfx('tok'); const y0 = T.out.map((c) => c.position.y); await q.anim(0.9, (t) => T.out.forEach((c, i) => { c.position.y = y0[i] + 2.9 * t; })); T.num?.forEach((l) => l.remove()); };
		return T; };
	W.cam = (x0, x1, y1, o = {}) => K.front([[x0, -0.6, 0], [x1, y1, 1]], {dir: [0, 0.07, 1], ...o});
	W.eq = (t, p, cls = 'big') => K.label(K.ltr(t), [p[0], p[1], 1], cls); return W;
}
export function cover(S, W) { W.place(); W.train({k: 3, x: 6}, {engine: true}); W.T.cars[2].cover.visible = false; W.T.cars[2].tag.remove(); W.K.fit([[-4.6, 0, -1], [11.2, 3.8, 1]], {dir: [0.4, 0.2, 1]}); }
async function multiply(S, W) {
	W.place(); const q = W.seq(), {K} = W, T = W.train({k: 3, x: 6, extra: 2}), m = T.w / 2; W.cam(-0.4, T.w + 0.4, 7); await q.wait(3); const l = W.eq('3 · x', [5.4, 5]); S.sfx('tok'); await q.wait(3.4); l.set(K.ltr('3x')); await q.wait(1.6); l.set(K.ltr('3x + 2')); S.sfx('tok'); await q.wait(2.4); await T.show(q); await q.wait(0.8); l.set(K.ltr('3 · 6 + 2')); S.sfx('tok'); await q.wait(2.6); l.set(K.ltr('18 + 2 = 20')); l.el.classList.add('y');
}
// 2x with x = 5 beside a pile of 25: the pile is counted out in rows of five.
async function glued(S, W) {
	W.place(); const q = W.seq(), {K} = W, T = W.train({k: 2, x: 5}); W.cam(-0.4, 15.2, 6.8); const l = W.eq('2x', [3.5, 4.6]); await q.wait(2.6); K.box([5.4, 0.4, 1.8], 0xd8d2c6, [12, -0.1, 0], {shadow: false}); W.pile = []; for (let r = 0; r < 5; r++) { for (let c = 0; c < 5; c++) W.pile.push(W.crate([10 + c, 0.12 + r, 0], K.group(), W.skin.off)); S.sfx('tok'); await q.wait(0.16); } W.eq('25', [12, 5.9], 'bad big'); await q.wait(1.8); await T.show(q); await q.wait(1.6); l.set(K.ltr('2 · 5 = 10')); l.el.classList.add('y'); S.sfx('good');
}
export const teach = [multiply, glued];
export function notes(S, W) { W.place(); W.train({k: 3, x: 6}); W.cam(-0.4, 11.2, 4.4); }
const pose = (W, it) => { W.place(); const T = W.train(it); W.cam(-0.5, T.w + 0.5, it.minus ? 7.2 : 5.6); return T; };
export function example(S, W) { pose(W, W.C.example.gap); }
export function view(S, W, ui, it) { pose(W, it); return true; }
// Help and mistakes lift the covers. After the answer the crates that leave are taken off.
export async function hint(S, W, ui, it) { if (it.flat) return; await W.T.show(W.seq()); }
export const wrong = hint;
export async function after(S, W, ui, it) { if (it.flat) return; const T = W.T, q = W.seq(); await T.show(q); await T.take(q); if (T.done) return; T.done = true; const n = T.all().filter((c) => !T.out?.includes(c)).length; if (it.minus) { const o = T.out.map((c) => c.getWorldPosition(new S.THREE.Vector3())), x = o.reduce((a, v) => a + v.x, 0) / o.length, y = Math.max(...o.map((v) => v.y)); W.eq(`− ${it.minus}`, [x, y + 1.3]); W.eq(`${it.k} · ${it.x} − ${it.minus} = ${n}`, [T.w * 0.36, 6.1], 'y big'); } else W.eq(`${it.k} · ${it.x} = ${n}`, [T.w / 2, 4.9], 'y big'); }
export function end(S, W) { cover(S, W); }
export async function probe(S, W) {
	const r = [], q = () => W.seq(), inside = (g) => g.crates.filter((c) => { const p = c.getWorldPosition(new S.THREE.Vector3()), b = new S.THREE.Box3().setFromObject(g.cover); return b.containsPoint(p); }).length;
	for (const it of [{k: 3, x: 6, extra: 2, left: 20}, {k: 4, x: 5, minus: 3, left: 17}, {k: 3, x: 4, left: 12}, {k: 5, x: 3, minus: 4, left: 11}]) { W.place(); const T = W.train(it), name = `${it.k} wagons of ${it.x}`; T.cars.forEach((g) => g.updateWorldMatrix(true, true)); r.push([`${name}: under each cover`, T.cars.map(inside).join(), Array(it.k).fill(it.x).join()]); await T.show(q()); await T.take(q()); r.push([`${name}: on the train and beside it`, T.all().filter((c) => c.getWorldPosition(new S.THREE.Vector3()).y < 3.6).length, it.left]); }
	const c = W.T.all()[0]; r.push(['crate', +W.K.size(c)[0].toFixed(2), 0.93]); await glued(S, W); r.push(['glued pile', new Set(W.pile.map((c) => c.position.toArray().join())).size, 25], ['two wagons', W.T.all().length, 10]); return r;
}
