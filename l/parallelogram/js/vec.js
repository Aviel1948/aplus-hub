// The maths of the lesson: sums of forces, their words, and the full written solution of each exercise.
export const net = (f) => f.reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]);
export const len = ([x, y]) => Math.hypot(x, y);
export const one = (x) => String(Math.round(x * 10) / 10);
export const dirWord = ([x, y]) => (x || y ? [x > 0 ? 'ימינה' : x < 0 ? 'שמאלה' : '', y > 0 ? 'למעלה' : y < 0 ? 'למטה' : ''].filter(Boolean).join(' ולמ').replace(' ולמלמ', ' ולמ') : 'אין כיוון');
export const DIRS = [['ימינה', [1, 0]], ['שמאלה', [-1, 0]], ['למעלה', [0, 1]], ['למטה', [0, -1]]];
const part = ([x, y]) => [x ? `${Math.abs(x)} ${x > 0 ? 'ימינה' : 'שמאלה'}` : '', y ? `${Math.abs(y)} ${y > 0 ? 'למעלה' : 'למטה'}` : ''].filter(Boolean).join(' ו-');
export const steps = part;
// Forces along one line, summed: "7 − 3 = 4 N" (or "4 + 2 − 7", written as big minus small).
function lineSum(list, plus, minus) {
	const p = list.filter((v) => v > 0), m = list.filter((v) => v < 0).map((v) => -v), s = (a) => a.reduce((x, y) => x + y, 0), P = s(p), M = s(m), out = [];
	if (p.length > 1) out.push(`${plus}: [[${p.join(' + ')} = ${P} N]]`);
	if (m.length > 1) out.push(`${minus}: [[${m.join(' + ')} = ${M} N]]`);
	if (P && M) out.push(`כיוונים הפוכים: [[${Math.max(P, M)} − ${Math.min(P, M)} = ${Math.abs(P - M)} N]]`);
	return out;
}
// The solution as it should look in the notebook (lines for the paper).
export function solution(it) {
	const n = net(it.f), t = (x) => ({kind: 't', t: x}), draw = {kind: 'draw', f: it.f, net: n, para: it.kind !== 'line'};
	if (it.kind === 'mc') return (it.solve ?? []).map(t);
	const lines = [...lineSum(it.f.map((v) => v[0]), 'ימינה', 'שמאלה'), ...lineSum(it.f.map((v) => v[1]), 'למעלה', 'למטה')];
	if (it.kind === 'line') return [draw, ...lines.map(t), t(`תשובה: [[ΣF = ${one(len(n))} N]] ${dirWord(n)}`)];
	if (it.kind === 'tap') return [draw, t(`השקול מגיע לפינה: ${part(n)}.`)];
	const [x, y] = n.map(Math.abs), sq = x * x + y * y, r = Math.sqrt(sq), whole = Number.isInteger(r);
	return [draw, ...lines.map(t), t(`[[ΣF² = ${x}² + ${y}² = ${x * x} + ${y * y} = ${sq}]]`), t(`[[ΣF = √${sq} ${whole ? '=' : '≈'} ${one(r)} N]]`), t(`תשובה: [[${one(r)} N]], באלכסון ${dirWord(n)}`)];
}
