// Resistor networks: the one source for the physics, the 3D circuit and the drawing in the notebook.
// A network is a tree: R('1', 4) a resistor of 4 Ω; s(a, b) in series; p(a, b) in parallel.
export const R = (id, r, o = {}) => ({k: 'r', id: String(id), r, ...o});
export const s = (...c) => ({k: 's', c});
export const p = (...c) => ({k: 'p', c});
export const leaves = (n) => (n.k === 'r' ? [n] : n.c.flatMap(leaves));

export function req(n) {
	if (n.k === 'r') return n.open ? Infinity : n.r;
	if (n.k === 's') return n.c.reduce((a, c) => a + req(c), 0);
	const g = n.c.reduce((a, c) => a + 1 / req(c), 0);
	return g ? 1 / g : Infinity;
}
// Voltage and current of every node: a Map node → {R, V, I}.
export function solve(net, V) {
	const m = new Map();
	const go = (n, v) => {
		const r = req(n), i = r === Infinity ? 0 : v / r;
		m.set(n, {R: r, V: v, I: i});
		if (n.k === 'p') n.c.forEach((c) => go(c, v));
		if (n.k === 's') n.c.forEach((c) => go(c, r === Infinity ? 0 : i * req(c)));
	};
	go(net, V);
	return m;
}

// Where everything sits (x to the right, z towards the viewer). The battery is in front, + on the left;
// the current leaves +, crosses the network from left to right, and comes back to −.
const W = 2.5, PAD = 0.6, HALF = 0.95;
export function size(n, H = 1.6) {
	if (n.k === 'r') return {w: W, h: H};
	const z = n.c.map((c) => size(c, H));
	if (n.k === 's') return {w: z.reduce((a, b) => a + b.w, 0), h: Math.max(...z.map((b) => b.h))};
	return {w: Math.max(...z.map((b) => b.w)) + 2 * PAD, h: z.reduce((a, b) => a + b.h, 0)};
}
export function layout(net, H = 1.6) {
	const {w, h} = size(net, H), X = w / 2 + 0.75, zb = h / 2 + 1.35;
	const parts = [], chains = [], segs = [], nodes = [];
	const pure = net.k === 's' && net.c.every((c) => c.k === 'r');
	let g = 0; // drawing groups: which wires appear together when the circuit is connected step by step
	const chain = (cur, at) => { const c = {cur, pts: [at]}; chains.push(c); return c; };
	const seg = (a, b) => { if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.01) segs.push({a, b, g}); };
	const line = (ch, b) => { seg(ch.pts.at(-1), b); ch.pts.push(b); };
	const place = (n, x0, x1, z, ch, top = false) => {
		if (n.k === 'r') {
			const x = (x0 + x1) / 2;
			parts.push({n, x, z});
			line(ch, [x - HALF, z]); ch.pts.push([x + HALF, z]);
			if (pure) g++;
			line(ch, [x1, z]);
			return ch;
		}
		if (n.k === 's') {
			const z0 = n.c.map((c) => size(c, H)), tot = z0.reduce((a, b) => a + b.w, 0); let x = x0;
			n.c.forEach((c, i) => { const e = x + (x1 - x0) * z0[i].w / tot; ch = place(c, x, e, z, ch); x = e; });
			return ch;
		}
		const a = [x0 + PAD / 2, z], b = [x1 - PAD / 2, z];
		line(ch, a); nodes.push(a, b);
		const hs = n.c.map((c) => size(c, H).h), tot = hs.reduce((q, r) => q + r, 0); let zz = z - tot / 2;
		n.c.forEach((c, i) => {
			const zi = zz + hs[i] / 2; zz += hs[i];
			if (top) g = i;
			let k = chain(c, a);
			line(k, [a[0], zi]); k = place(c, a[0], b[0], zi, k); line(k, b);
		});
		if (top) g = 0;
		const out = chain(ch.cur, b); line(out, [x1, z]);
		return out;
	};
	const first = chain(net, [-0.8, zb]);
	line(first, [-X, zb]); line(first, [-X, 0]); line(first, [-w / 2, 0]);
	const last = place(net, -w / 2, w / 2, 0, first, true);
	line(last, [X, 0]); line(last, [X, zb]); line(last, [0.8, zb]);
	return {w, h, X, zb, parts, chains, segs, nodes, groups: Math.max(...segs.map((q) => q.g)) + 1};
}

export const fmt = (x) => (Math.round(x * 100) / 100).toString();
// The drawing the student copies: rectangles for resistors, dots for junctions, a battery in front.
export function schematic(net, V = null, {values = true, cls = ''} = {}) {
	const L = layout(net), U = 46, top = L.h / 2 + 0.35, w = (2 * L.X + 1) * U, h = (top + L.zb + 0.85) * U;
	const x = (v) => ((v + L.X + 0.5) * U).toFixed(1), y = (v) => ((v + top) * U).toFixed(1);
	let o = `<svg class="schem ${cls}" viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}" style="direction:ltr;max-width:${Math.min(560, w * 1.15).toFixed(0)}px">`;
	for (const q of L.segs) o += `<line x1="${x(q.a[0])}" y1="${y(q.a[1])}" x2="${x(q.b[0])}" y2="${y(q.b[1])}"/>`;
	for (const [a, b] of L.nodes) o += `<circle cx="${x(a)}" cy="${y(b)}" r="5"/>`;
	for (const q of L.parts) {
		o += `<rect class="${q.n.eq ? 'eq' : ''}" x="${x(q.x - 0.95)}" y="${y(q.z - 0.2)}" width="${1.9 * U}" height="${0.4 * U}"/>`;
		o += `<text x="${x(q.x)}" y="${y(q.z - 0.36)}">R<tspan class="sb" dy="5">${q.n.id}</tspan>${values ? `<tspan dy="-5"> = ${fmt(q.n.r)} Ω</tspan>` : ''}</text>`;
	}
	// the battery: the long line is +
	o += `<line x1="${x(-0.8)}" y1="${y(L.zb)}" x2="${x(-0.1)}" y2="${y(L.zb)}"/><line x1="${x(0.1)}" y1="${y(L.zb)}" x2="${x(0.8)}" y2="${y(L.zb)}"/>`;
	o += `<line x1="${x(-0.1)}" y1="${y(L.zb - 0.4)}" x2="${x(-0.1)}" y2="${y(L.zb + 0.4)}"/><line class="th" x1="${x(0.1)}" y1="${y(L.zb - 0.2)}" x2="${x(0.1)}" y2="${y(L.zb + 0.2)}"/>`;
	o += `<text x="${x(-0.45)}" y="${y(L.zb - 0.15)}">+</text><text x="${x(0.45)}" y="${y(L.zb - 0.15)}">−</text>`;
	if (V != null) o += `<text x="${x(0)}" y="${y(L.zb + 0.75)}">V = ${fmt(V)} V</text>`;
	return o + '</svg>';
}

// ---- Reducing a network step by step ------------------------------------------------------------------
// The group a set of resistor ids makes: they must be direct children of the same node. null = not a group.
export function groupOf(net, ids) {
	let hit = null;
	const go = (n) => {
		if (n.k === 'r') return;
		const mine = n.c.filter((c) => c.k === 'r' && ids.includes(c.id));
		if (ids.length > 1 && mine.length === ids.length) hit = n;
		n.c.forEach(go);
	};
	go(net);
	return hit;
}
export function reduce(net, ids) {
	const g = groupOf(net, ids); if (!g) return null;
	const mine = g.c.filter((c) => c.k === 'r' && ids.includes(c.id));
	const one = R(mine.map((c) => c.id).join(''), req({k: g.k, c: mine}), {eq: true});
	const go = (n) => {
		if (n.k === 'r') return n;
		if (n !== g) return tidy({k: n.k, c: n.c.map(go)});
		const c = []; let put = false;
		for (const q of n.c) { if (!mine.includes(q)) c.push(go(q)); else if (!put) { put = true; c.push(one); } }
		return tidy({k: n.k, c});
	};
	const tidy = (n) => (n.c.length === 1 ? n.c[0] : {k: n.k, c: n.c.flatMap((c) => (c.k === n.k ? c.c : [c]))});
	return {net: go(net), one, type: g.k, parts: mine};
}

// ---- What did the student connect? --------------------------------------------------------------------
// A canonical text of a network, and the same text found from wires between terminals (a graph).
export const canon = (n) => (n.k === 'r' ? n.id : `${n.k}(${n.c.map(canon).sort().join(',')})`);
export function read(ids, wires) {
	const up = {}; const find = (a) => { while ((up[a] ?? a) !== a) a = up[a]; return a; };
	for (const [a, b] of wires) { const x = find(a), y = find(b); if (x !== y) up[x] = y; }
	const A = find('+'), B = find('-');
	if (A === B) return {short: true};
	let E = ids.map((i) => ({u: find(i + 'a'), v: find(i + 'b'), n: R(i, 1)}));
	if (E.some((e) => e.u === e.v)) return {bypass: E.find((e) => e.u === e.v).n.id};
	const join = (k, a, b) => ({k, c: [a, b].flatMap((n) => (n.k === k ? n.c : [n]))});
	for (let go = true; go;) {
		go = false;
		for (let i = 0; i < E.length && !go; i++) for (let j = i + 1; j < E.length && !go; j++) {
			const a = E[i], b = E[j];
			if ((a.u === b.u && a.v === b.v) || (a.u === b.v && a.v === b.u)) { E[i] = {u: a.u, v: a.v, n: join('p', a.n, b.n)}; E.splice(j, 1); go = true; break; }
			for (const m of [a.u, a.v]) if ((m === b.u || m === b.v) && m !== A && m !== B && E.filter((e) => e.u === m || e.v === m).length === 2) {
				E[i] = {u: a.u === m ? a.v : a.u, v: b.u === m ? b.v : b.u, n: join('s', a.n, b.n)}; E.splice(j, 1); go = true; break;
			}
		}
	}
	const main = E.find((e) => (e.u === A && e.v === B) || (e.u === B && e.v === A));
	return {canon: main ? canon(main.n) : null, whole: E.length === 1 && !!main};
}
