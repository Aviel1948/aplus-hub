// h6-plan: the box office of a puppet theatre. A ticket is as long as its price: 1 unit = 10 shekels, so equal lengths are equal money.
// Yellow = the first kind (children), blue = the second kind (adults), green = money that is paid or comes back.
import {makeKit, C as COL} from '../../js/kit.js';
const U = 0.1, D = 1.15, KID = '#f6b93b', ADULT = '#5a9be8', CASH = 0x8fc79a, Z1 = -0.95, Z2 = 0.95;
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K};
	Object.assign(S.sun.shadow.camera, {left: -20, right: 20, top: 20, bottom: -20, far: 80}); S.sun.shadow.camera.updateProjectionMatrix();
	const curtain = (x, y, z, w, h, n, c) => { for (let i = 0; i < n; i++) K.cyl(w / n * 0.62, h, i % 2 ? c : K.mat(c).color.clone().multiplyScalar(0.86).getHex(), [x - w / 2 + (i + 0.5) * w / n, y + h / 2, z]); };
	// The little stage far behind the counter.
	W.theatre = (z = -13) => { K.box([120, 60, 0.5], 0xe9ddf0, [0, 20, z - 6], {shadow: false}); K.box([15, 1, 4], 0x8a5a3a, [0, 0.5, z]); K.box([13, 9, 0.3], 0x33406e, [0, 5, z - 1.6]); curtain(-5.1, 1, z - 0.6, 4, 8, 7, 0xb8324a); curtain(5.1, 1, z - 0.6, 4, 8, 7, 0xb8324a); curtain(0, 7.6, z - 0.3, 14, 2, 20, 0xc9405a); K.box([16, 1.1, 1.6], 0xf2c14e, [0, 9.9, z]); for (const x of [-7.6, 7.6]) K.box([1, 9.6, 1.6], 0xf2c14e, [x, 5, z]);
		for (const [x, c, hat] of [[-1.3, 0xf6b93b, 0x2f9e6b], [1.3, 0x5a9be8, 0xdb5585]]) { const g = K.group([x, 1, z + 0.4]); K.cyl(0.75, 1.9, c, [0, 0.95, 0], {parent: g, r2: 0.35}); K.ball(0.62, 0xf0c8a0, [0, 2.35, 0], {parent: g}); K.cyl(0.6, 0.9, hat, [0, 3.15, 0], {parent: g, r2: 0.05}); for (const d of [-0.22, 0.22]) K.ball(0.08, 0x17223f, [d, 2.42, 0.57], {parent: g}); } };
	W.room = () => { K.start(); K.box([60, 0.5, 15], 0x3d6b5c, [0, -0.26, -2.5]); K.box([60, 0.7, 0.5], 0xb98250, [0, -0.2, 5.1]); K.box([60, 14, 0.3], 0x8a5a3a, [0, -7.3, 5]); W.theatre(); };
	// The face of a ticket is drawn in the ticket's own proportions, so the number is never stretched.
	const face = (len, p, c) => { const k = 110, cv = document.createElement('canvas'); cv.width = Math.round(len * k); cv.height = Math.round(D * k); const g = cv.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, cv.width, cv.height); g.strokeStyle = '#ffffffcc'; g.lineWidth = 5; g.strokeRect(9, 9, cv.width - 18, cv.height - 18); g.fillStyle = '#17223f'; g.font = '900 66px Heebo, system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(p), cv.width / 2, cv.height / 2 + 4); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
	// Origin = the left end of the ticket.
	W.ticket = (p, c) => { const len = p * U, g = K.group(), b = K.box([len - 0.03, 0.07, D], K.mat(new THREE.Color(c).getHex()), [len / 2, 0.035, 0], {parent: g}), f = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.03, D), new THREE.MeshStandardMaterial({map: face(len, p, c), roughness: 0.8})); f.rotation.x = -Math.PI / 2; f.position.set(len / 2, 0.075, 0); f.receiveShadow = true; g.add(f); g.body = b; g.p = p; g.len = len; return g; };
	// Two kinds of tickets, one kind in a row. All rows start at the same left end.
	W.strips = (items, {gap = 0.22} = {}) => {
		const total = items.reduce((s, i) => s + i.n * i.p, 0), x0 = -total * U / 2, T = {items, total, x0, gap}; W.T = T; T.rows = items.map((it, r) => { const z = r ? Z2 : Z1, L = Array.from({length: it.n}, () => W.ticket(it.p, it.c === 'kid' ? KID : ADULT)); return {it, z, L, sum: it.n * it.p}; });
		T.lay = (g) => { T.gap = g; T.rows.forEach((R) => R.L.forEach((t, i) => t.position.set(x0 + i * (t.len + g), 0, R.z))); }; T.lay(gap); return T; };
	W.sum = (x, n, z, text, color = COL.ink) => K.dim([x, 0.1, z], [x + n * U, 0.1, z], text, {color, side: [0, 0, 1], tick: 0.14, off: [0, 0, 0.5]});
	W.cam = (total, o = {}) => { const a = Math.max(total * U / 2, 3.6) + 0.35; return K.fit([[-a, 0, o.back ?? -2.3], [a, o.top ?? 0.3, o.front ?? 2.7]], {dir: [0, 1, 0.8], ...o}); };
	// The hall: r rows of c seats. The first `taken` seats have people on them.
	W.hall = (r, c, taken) => { K.start(); K.box([160, 0.4, 60], 0x6b4a63, [0, -0.2, 10], {shadow: false}); K.box([200, 60, 0.5], 0xe9ddf0, [0, 20, -16], {shadow: false}); K.box([15.5, 0.5, 2.4], 0x8a5a3a, [0, 0.25, 7.6]);
		const g = K.group(); g.seats = []; for (let i = 0; i < r; i++) { const z = 5 - i * 1.5, y = i * 0.35; K.box([c * 1.1 + 0.8, y + 0.1, 1.5], i % 2 ? 0x80597a : 0x8d6687, [0, y / 2, z], {parent: g}); for (let j = 0; j < c; j++) { const s = new THREE.Group(), x = (j - (c - 1) / 2) * 1.1; s.position.set(x, y + 0.05, z); g.add(s); s.skin = [K.mesh(K.roundGeo(0.86, 0.28, 0.72, 0.1), 0xc9405a, [0, 0.3, 0.1], {parent: s}), K.mesh(K.roundGeo(0.86, 0.95, 0.2, 0.09), 0xc9405a, [0, 0.72, -0.32], {parent: s})]; s.rc = [i, j]; if (i * c + j < taken) { const q = (i * 5 + j * 3) % 4; K.mesh(K.roundGeo(0.56, 0.62, 0.34, 0.14), [0x3f6fb5, 0xe7a13c, 0x3c8f74, 0x7d6bb8][q], [0, 0.74, 0.06], {parent: s}); K.ball(0.25, [0xd9a07a, 0xb97c54, 0xe8bd96][(i + j) % 3], [0, 1.24, 0.06], {parent: s}); K.ball(0.26, [0x3a2a20, 0x6b4326, 0x201a18][(i * 2 + j) % 3], [0, 1.31, -0.02], {parent: s}); s.taken = true; } g.seats.push(s); } } W.g = g; return g; };
	return W;
}
const kinds = [{n: 3, p: 18, c: 'kid', name: 'ילדים'}, {n: 2, p: 25, c: 'adult', name: 'מבוגרים'}];
const lin = {easing: (t) => t};
// The second row slides behind the first: one long line, as long as the whole price.
const join = async (S, W, sec = 1) => { const T = W.T, [A, B] = T.rows, a = B.L.map((t) => t.position.clone()), x1 = T.x0 + A.sum * U; await S.anim(sec, (t) => B.L.forEach((m, i) => m.position.set(a[i].x + (x1 + i * m.len - a[i].x) * t, Math.sin(Math.PI * t) * 0.6, B.z + (A.z - B.z) * t))); S.sfx('tok'); };
const close = (S, W, sec = 0.7) => { const g = W.T.gap; return S.anim(sec, (t) => W.T.lay(g * (1 - t))); };
export function cover(S, W) { W.room(); W.strips(kinds, {gap: 0.12}); W.K.fit([[-5.4, 0, -2.2], [0.7, 0.6, 1.9]], {dir: [0.05, 0.6, 1]}); }
async function planFirst(S, W) {
	const {K} = W; W.room(); const T = W.strips(kinds), all = T.rows.flatMap((R) => R.L), end = all.map((t) => t.position.clone()), mess = [[-4.6, -0.9, 0.3], [-1.2, 0.9, -0.25], [2.4, -0.7, 0.35], [-3.6, 1.1, 0.2], [0.9, 0.2, -0.3]]; W.cam(104, {back: -2.6, top: 0.8, front: 2.6}); all.forEach((t, i) => { t.position.set(mess[i][0], i * 0.09, mess[i][1]); t.rotation.y = mess[i][2]; });
	await S.wait(2.8); await S.anim(1.5, (t) => all.forEach((m, i) => { m.position.set(mess[i][0] + (end[i].x - mess[i][0]) * t, i * 0.09 * (1 - t) + 0.5 * Math.sin(Math.PI * t), mess[i][1] + (end[i].z - mess[i][1]) * t); m.rotation.y = mess[i][2] * (1 - t); })); S.sfx('tok'); await S.wait(3); const q = K.label('כמה משלמים ביחד?', [0, 0.6, -2.5], 'y'); await S.wait(3.3); q.remove();
	const x = T.x0 + 7.6, one = K.label('שלב 1: כל הילדים', [x, 0.1, Z1]); S.sfx('tok'); await S.wait(1.8); const two = K.label('שלב 2: כל המבוגרים', [x, 0.1, Z2]); S.sfx('tok'); await S.wait(1.9); const three = K.label('שלב 3: מחברים', [0, 0.1, -2.5]); S.sfx('tok'); await S.wait(1.9);
	await close(S, W, 0.6); one.set(K.ltr('3 × 18 = 54')); S.sfx('tok'); await S.wait(1.4); two.set(K.ltr('2 × 25 = 50')); S.sfx('tok'); await S.wait(1.1); one.remove(); two.remove(); await join(S, W, 1); W.sum(T.x0, 54, 0, '54'); W.sum(T.x0 + 5.4, 50, 0, '50'); three.set(K.ltr('54 + 50 = 104')); three.el.classList.add('y', 'big'); S.sfx('good');
}
async function whatIsIt(S, W) {
	const {K} = W; W.room(); const T = W.strips(kinds), tile = (n, x) => { const g = K.group([x, 0, 3.4]); K.mesh(K.roundGeo(1.15, 0.3, 1.15, 0.1), 0xffffff, [0, 0.15, 0], {parent: g}); const s = K.sign(String(n), [0, 0.31, 0], {w: 0.95, hh: 0.95, size: 130}); g.add(s); s.rotation.x = -Math.PI / 2; g.n = n; return g; };
	W.cam(104, {back: -2.9, front: 4.1, top: 0.8}); const N = [[3, -4.2], [18, -2.5], [2, -0.3], [25, 1.4], [90, 4.1]].map((a) => tile(...a)); W.N = N; const go = async (g, x, z) => { const a = g.position.clone(); await S.anim(0.8, (t) => g.position.set(a.x + (x - a.x) * t, 0.9 * Math.sin(Math.PI * t), a.z + (z - a.z) * t)); S.sfx('tok'); };
	await S.wait(5.6); const x = T.x0 + 7.1; await Promise.all([go(N[0], x, Z1), go(N[1], x + 1.9, Z1)]); K.label('×', [x + 0.95, 0.3, Z1], 'plain big'); await S.wait(2.2); await Promise.all([go(N[2], x, Z2), go(N[3], x + 1.9, Z2)]); K.label('×', [x + 0.95, 0.3, Z2], 'plain big'); await S.wait(2.4);
	N[4].children[0].material.color.set(0xf3b3ab); const l = K.label('דקות', [4.1, 0.5, 2.5], 'bad'); S.sfx('bad'); await S.wait(3.6); l.remove(); await S.anim(0.9, (t) => { N[4].position.x = 4.1 + 9 * t; }, lin); K.drop(N[4]); await S.wait(1); K.label(K.ltr('3 + 18 + 2 + 25 + 90 = 138'), [0, 0.3, 3.4], 'bad');
}
export const teach = [planFirst, whatIsIt];
export function notes(S, W) { W.room(); const T = W.strips(kinds, {gap: 0}); W.K.fit([[-5.5, 0, -2.2], [2.6, 0.3, 2.2]], {dir: [0, 1, 0.8]}); W.K.label(W.K.ltr('3 × 18'), [T.x0 + 6.7, 0.1, Z1]); W.K.label(W.K.ltr('2 × 25'), [T.x0 + 6.7, 0.1, Z2]); }
// The note of 100 lies behind, and the things that were bought lie on it: what stays green is the change.
const shop = [{n: 4, p: 7, c: 'kid', name: 'מיצים'}, {n: 3, p: 16, c: 'adult', name: 'כריכים'}];
export function example(S, W) { const {K} = W; W.room(); const T = W.strips(shop, {gap: 0}); T.rows.forEach((R, r) => R.L.forEach((t, i) => t.position.set(-5 + (r ? 2.8 : 0) + i * t.len, 0.06, 0))); W.note = K.box([10, 0.05, 2], CASH, [0, 0.025, 0]); W.sum(-5, 100, -1.5, '100', COL.ink).label.pos.z = -2.05; W.sum(-5, 28, 1.3, '28'); W.sum(-2.2, 48, 1.3, '48'); W.q = W.sum(2.6, 24, 1.3, '?'); W.q.label.el.classList.add('y'); W.cam(100, {back: -2.5, front: 2.3}); W.k = 'example'; }
export function view(S, W, ui, it, key) {
	if (key === 'example') { example(S, W); return true; } if (it.see === 'hall') { W.hall(8, 12, 70); W.K.fit([[-7, 0, -6], [7, 5.6, 6]], {dir: [0.1, 0.9, 1]}); return true; }
	if (it.see !== 'strips') return false; W.room(); const T = W.strips(it.items); W.K.box([5.4, 1.5, 0.2], 0xfff6dd, [0, 0.9, -3.4]); W.K.label(it.sign, [0, 0.95, -3.25], 'plain'); T.step = 0; W.cam(T.total, {back: -3.5, top: 1.5, front: 2.6}); return true;
}
// Help: tickets of one kind close up into one length, still without its sum. In the hall one row lights up.
const help = async (S, W, it, key) => { if (it.flat || key === 'example') return; const {K} = W; if (it.see === 'hall') { if (!W.hl) { W.g.seats.filter((s) => s.rc[0] === 7).forEach((s) => s.skin.forEach((m) => m.material.color.set(COL.yellow))); K.label('12 בכל שורה', [0, 5.3, -5.8], 'y'); W.hl = W.g; } return; } const T = W.T; if (T.step) return; T.step = 1; await close(S, W); T.rows.forEach((R) => { R.d = K.label('?', [T.x0 + R.sum * U + 0.6, 0.1, R.z], 'y'); }); S.sfx('tok'); };
export const hint = (S, W, ui, it, key) => help(S, W, it, key), wrong = (S, W, ui, it, v, key) => help(S, W, it, key);
export async function after(S, W, ui, it, ok, key) {
	if (it.flat && key !== 'example') return; const {K} = W; if (key === 'example') { W.q.label.set('24'); return; }
	if (it.see === 'hall') { S.clearLabels(); W.g.seats.forEach((s) => s.skin.forEach((m) => m.material.color.set(s.taken ? 0xc9405a : COL.yellow))); K.label(K.ltr('96 − 70 = 26'), [0, 5.3, -5.8], 'y big'); return; }
	await help(S, W, it, key); const T = W.T; T.rows.forEach((R) => R.d?.remove()); await join(S, W, 0.9); let x = T.x0; T.rows.forEach((R) => { W.sum(x, R.sum, 0, `${R.sum}`); x += R.sum * U; }); W.sum(T.x0, T.total, 1.55, `${T.total}`).label.el.classList.add('y', 'big');
}
export function end(S, W) { cover(S, W); }
// Measured from the meshes: lengths of tickets and rows, seats and people counted one by one.
export function probe(S, W) {
	const {K} = W, r = [], wide = (L) => { let a = 1e9, b = -1e9; for (const t of L) { t.updateWorldMatrix(true, true); const x = new S.THREE.Box3().setFromObject(t.body); a = Math.min(a, x.min.x); b = Math.max(b, x.max.x); } return (b - a + 0.03) / U; };
	for (const [name, items, sums, total] of [['teach', kinds, [54, 50], 104], ['family', W.C.practice[1].items, [70, 66], 136], ['twin', W.C.practice[1].twin.items, [70, 90], 160]]) { W.room(); const T = W.strips(items, {gap: 0}); T.rows.forEach((R, i) => { r.push([`${name}: length of row ${i + 1}`, wide(R.L), sums[i], 1e-3], [`${name}: one ticket ${i + 1}`, wide([R.L[0]]), items[i].p, 1e-3]); }); let x = T.x0 + T.rows[0].sum * U; T.rows[1].L.forEach((t) => { t.position.set(x, 0, Z1); x += t.len; }); r.push([`${name}: one line`, wide(T.rows.flatMap((R) => R.L)), total, 1e-3]); }
	example(S, W); const note = new S.THREE.Box3().setFromObject(W.note), last = (W.T.rows[1].L.at(-1).updateWorldMatrix(true, true), new S.THREE.Box3().setFromObject(W.T.rows[1].L.at(-1).body)); r.push(['note', K.size(W.note)[0] / U, 100, 1e-6], ['change', (note.max.x - last.max.x - 0.015) / U, 24, 1e-3]);
	const g = W.hall(8, 12, 70); r.push(['seats', g.seats.length, 96], ['people', g.seats.filter((s) => s.taken).length, 70], ['free', g.seats.filter((s) => s.children.length === 2).length, 26]); return r;
}
