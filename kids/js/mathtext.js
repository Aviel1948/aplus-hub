// Text with math, safe in Hebrew. Author's marks:
//   `3 + 4 = 7`  a left-to-right run (every sign, equation, negative number or point goes in backticks)
//   {3/4}        a stacked fraction (inside or outside backticks)     **word**  bold
// Also: the answer parser for typed numbers. Exact fractions, so 1/2, 0.5 and 2/4 are the same number.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const frac = (s) => s.replace(/\{([^{}/]+)\/([^{}/]+)\}/g, '<span class="fr"><b>$1</b><b>$2</b></span>');
export const math = (t) => esc(t).replace(/`([^`]+)`/g, (_, m) => `<bdi dir="ltr" class="m">${m}</bdi>`).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\{([^{}/]+)\/([^{}/]+)\}/g, (m) => frac(m));
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
// '−3.5', '2/4', '1 1/2', '1,200' → {n, d} in lowest terms, or null.
export function parseNum(s) {
	s = String(s ?? '').trim().replace(/[−–]/g, '-').replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.');
	let m = s.match(/^(-?)(\d+)\s+(\d+)\/(\d+)$/), n, d;
	if (m) { n = +m[2] * +m[4] + +m[3]; d = +m[4]; if (m[1]) n = -n; }
	else if ((m = s.match(/^(-?\d+)\/(\d+)$/))) { n = +m[1]; d = +m[2]; }
	else if ((m = s.match(/^(-?)(\d*)(?:\.(\d*))?$/)) && (m[2] || m[3])) { d = 10 ** (m[3] ?? '').length; n = +`${m[2]}${m[3] ?? ''}`; if (m[1]) n = -n; }
	else return null;
	if (!d) return null; const g = gcd(n, d) || 1; return {n: n / g, d: d / g};
}
export const val = (s) => { const p = typeof s === 'number' ? null : parseNum(s); return typeof s === 'number' ? s : p ? p.n / p.d : NaN; };
// Is the typed text equal to the answer? f: {a, tol}. Strings like '5/6' are compared exactly.
export function sameNum(typed, f) {
	const p = parseNum(typed); if (!p) return false;
	if (f.tol) return Math.abs(p.n / p.d - val(f.a)) <= f.tol + 1e-9;
	const q = parseNum(String(f.a)); return !!q && p.n === q.n && p.d === q.d;
}
export const isLowest = (typed) => { const m = String(typed).match(/(\d+)\/(\d+)$/); return !m || gcd(+m[1], +m[2]) === 1; };
