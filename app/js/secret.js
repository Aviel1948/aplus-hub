// The pupil's secret: three pictures in order (grades 4-7), or four digits (grades 8 and up). The system
// gives it, once, so a friend cannot guess a favourite animal. On the server it is one short text:
// letters A-L for pictures ("CFA"), digits for a number ("4071"). Our own drawings, each with its name.
const Y = '#FFC928', R = '#F0567A', B = '#4B9BFF', G = '#39B98A', W = '#FFFFFF', O = '#FF9142', V = '#A67BF0', N = '#C98B55';
const p = (f, d) => `<path fill="${f}" d="${d}"/>`, l = (c, d, w = 3) => `<path fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`, c = (f, x, y, r) => `<circle fill="${f}" cx="${x}" cy="${y}" r="${r}"/>`;
export const PICS = [
	['שמש', c(Y, 24, 24, 10) + l(Y, 'M24 4v5M24 39v5M4 24h5M39 24h5M9.900 9.900l3.500 3.500M34.600 34.600l3.500 3.500M9.900 38.100l3.500-3.500M34.600 13.400l3.500-3.500', 4)],
	['ירח', p('#DCE6FF', 'M31 6a19 19 0 1 0 11 27A16 16 0 0 1 31 6z')],
	['כוכב', p(O, 'M24 4l6 13 14 1.700-10.400 9.600 2.800 14L24 35.300 11.600 42.300l2.800-14L4 18.700 18 17z')],
	['דג', p(B, 'M4 24c6-10 20-14 30-3l9-8v22l-9-8C24 38 10 34 4 24z') + c(W, 14, 21, 3) + c('#0A1356', 14, 21, 1.500)],
	['עץ', p(N, 'M21 28h6v16h-6z') + c(G, 24, 15, 11) + c(G, 15, 23, 8) + c(G, 33, 23, 8)],
	['מפתח', `<circle cx="14" cy="17" r="8" fill="none" stroke="${Y}" stroke-width="5"/>` + l(Y, 'M20 23l20 19M31 33.500l5-5M36.500 38.500l4-4', 5)],
	['סירה', p(R, 'M5 31h38l-6 11H12z') + l(N, 'M23 30V5', 3) + p(W, 'M26 7l14 20H26z') + p('#C9D9FF', 'M20 12v15H9z')],
	['בית', p(W, 'M10 22h28v21H10z') + p(R, 'M24 5L4 23h40z') + p(N, 'M20 30h8v13h-8z')],
	['פעמון', p(Y, 'M24 6c8 0 12 6 12 14 0 9 3 11 5 14H7c2-3 5-5 5-14 0-8 4-14 12-14z') + c(O, 24, 39, 4)],
	['מטרייה', p(V, 'M4 24a20 18 0 0 1 40 0c-4-4-9-4-13 0-4-4-10-4-14 0-4-4-9-4-13 0z') + l(W, 'M24 24v14a5 5 0 0 1-9 2', 3)],
	['כדור', c(W, 24, 24, 19) + p(R, 'M24 5a19 19 0 0 1 19 19H24z') + p(B, 'M24 43A19 19 0 0 1 5 24h19z')],
	['פרח', c(R, 24, 11, 7) + c(R, 36, 20, 7) + c(R, 31.500, 34, 7) + c(R, 16.500, 34, 7) + c(R, 12, 20, 7) + c(Y, 24, 23.500, 7)],
];
export const isPics = (secret) => /^[A-L]{3}$/.test(secret);
export const kindOf = (secret) => (isPics(secret) ? 'pics' : 'digits');
export const randomSecret = (kind) => { const r = crypto.getRandomValues(new Uint32Array(4)); return kind === 'pics' ? [...r].slice(0, 3).map((v) => String.fromCharCode(65 + (v % 12))).join('') : [...r].map((v) => v % 10).join(''); };
const svg = (k) => `<svg viewBox="0 0 48 48" aria-hidden="true">${PICS[k][1]}</svg>`, at = (ch) => ch.charCodeAt(0) - 65;
const CSS = `.sec{display:grid;gap:14px;justify-items:center}.sec .slots{display:flex;gap:10px}.sec .slot{width:72px;height:72px;border-radius:16px;border:2.500px dashed var(--line);background:var(--edge);display:grid;place-items:center;font-size:36px;font-weight:900;color:var(--ink)}.sec .slot.on{border-style:solid;border-color:var(--ok)}.sec .slot svg{width:52px;height:52px}
.sec .keys{display:grid;gap:8px;width:100%;grid-template-columns:repeat(4,1fr)}.sec .keys.num{grid-template-columns:repeat(3,1fr);max-width:300px;direction:ltr}.sec .keys button{font:inherit;color:var(--ink);background:var(--surface);border:2px solid transparent;border-radius:16px;min-height:64px;padding:8px 4px;display:grid;justify-items:center;gap:2px;font-weight:700;font-size:15px;cursor:pointer;touch-action:manipulation}.sec .keys.num button{font-size:28px;font-weight:900;place-items:center}.sec .keys svg{width:44px;height:44px}.sec .keys button:active{border-color:var(--ok);scale:.96}.sec .keys button:focus-visible{outline:3px solid var(--info)}
.sec .show{display:flex;gap:14px;flex-wrap:wrap;justify-content:center}.sec .show div{display:grid;justify-items:center;gap:4px;font-weight:800;font-size:18px}.sec .show svg{width:84px;height:84px}.sec .show.num{direction:ltr}.sec .show.num div{font-size:54px;font-weight:900;color:var(--plus)}@media(max-width:380px){.sec .slot{width:62px;height:62px}.sec .keys svg{width:36px;height:36px}}`;
const style = () => { if (!document.getElementById('sec-css')) document.head.append(Object.assign(document.createElement('style'), {id: 'sec-css', textContent: CSS})); };
// The secret itself, to remember or to hand over.
export const secretHtml = (s) => { style(); return `<div class="sec"><div class="show ${isPics(s) ? '' : 'num'}">${[...s].map((ch) => `<div>${isPics(s) ? svg(at(ch)) + PICS[at(ch)][0] : ch}</div>`).join('')}</div></div>`; };
export const secretWords = (s) => (isPics(s) ? [...s].map((ch) => PICS[at(ch)][0]).join(', ') : s);
// The keys. done(secret) is called when the last place is filled; clear() empties it for another try.
export function secretPad(root, kind, done) {
	style(); const n = kind === 'pics' ? 3 : 4; let v = '', off = false;
	root.innerHTML = `<div class="sec"><div class="slots" ${kind === 'pics' ? '' : 'dir="ltr"'} role="status"></div><div class="keys ${kind === 'pics' ? '' : 'num'}">${kind === 'pics' ? PICS.map(([t], k) => `<button type="button" data-v="${String.fromCharCode(65 + k)}">${svg(k)}${t}</button>`).join('') : [...'1234567890'].map((d, i) => `<button type="button" data-v="${d}" ${i === 9 ? 'style="grid-column:2"' : ''}>${d}</button>`).join('')}</div><button type="button" class="btn ghost small" data-del>מחיקה</button></div>`;
	const paint = () => { root.querySelector('.slots').innerHTML = Array.from({length: n}, (_, i) => `<span class="slot ${v[i] ? 'on' : ''}" aria-label="${v[i] ? (kind === 'pics' ? PICS[at(v[i])][0] : 'ספרה') : 'ריק'}">${v[i] ? (kind === 'pics' ? svg(at(v[i])) : '•') : ''}</span>`).join(''); };
	root.onclick = async (e) => { const b = e.target.closest('button'); if (!b || off) return; if ('del' in b.dataset) v = v.slice(0, -1); else if (v.length < n) v += b.dataset.v; paint(); if (v.length === n && !('del' in b.dataset)) { off = true; try { await done(v); } finally { off = false; } } };
	paint(); return {clear: () => { v = ''; paint(); }};
}
