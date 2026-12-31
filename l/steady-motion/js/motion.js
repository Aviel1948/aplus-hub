// Motion along a line. m = [[seconds, speed at the start, speed at the end], …]; the speed changes evenly inside
// a part, so the place is exact: x = x0 + v0·t + (v1 − v0)·t²/2T. Metres, seconds, m/s.
export const dur = (m) => m.reduce((a, p) => a + p[0], 0);
export function at(m, t, x0 = 0) {
	let x = x0, v = m[0][1];
	for (const [T, v0, v1] of m) {
		const u = Math.min(Math.max(t, 0), T); x += v0 * u + (v1 - v0) * u * u / (2 * T); v = v0 + (v1 - v0) * u / T;
		if (t <= T) return {x, v}; t -= T;
	}
	return {x, v};
}
export const pos = (m, t, x0) => at(m, t, x0).x;
export const vel = (m, t) => at(m, t).v;
export const cuts = (m) => m.reduce((a, p) => [...a, a.at(-1) + p[0]], [0]);
export const secs = (m) => Array.from({length: Math.floor(dur(m) + 1e-9) + 1}, (_, i) => i);
export const kindOf = ([, a, b]) => (a === b ? (a ? 'קצוב' : 'עומד') : b > a ? 'מאיץ' : 'מאט');
export const num = (x) => String(Math.round(x * 100) / 100);
