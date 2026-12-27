// Shared by the lesson player (units/mission/mission.js) and the class board (board/): the
// Plusons (our collectible creatures), their rarity, and the achievement code with its check.
// ---- Plusons: the collection (our own creatures; one card per finished section).
const RARITY = [{name: 'נפוץ', cls: 'r0'}, {name: 'נדיר', cls: 'r1'}, {name: 'אפי', cls: 'r2'}, {name: 'אגדי', cls: 'r3'}];
const PLUSONS = [
	{id: 'pushi', name: 'פושי', r: 0, hue: 48, shape: 'round'},
	{id: 'pulli', name: 'פולי', r: 0, hue: 195, shape: 'round'},
	{id: 'kubi', name: 'קובי', r: 0, hue: 225, shape: 'square'},
	{id: 'tipi', name: 'טיפי', r: 0, hue: 160, shape: 'drop'},
	{id: 'tsamdi', name: 'צמדי', r: 1, hue: 150, shape: 'twin'},
	{id: 'gravi', name: 'גרביטון', r: 1, hue: 265, shape: 'drop'},
	{id: 'hikuhi', name: 'חיכוכי', r: 1, hue: 18, shape: 'square'},
	{id: 'magneta', name: 'מגנטה', r: 1, hue: 325, shape: 'round'},
	{id: 'kvarki', name: 'קוורקי', r: 2, hue: 285, shape: 'star'},
	{id: 'fotoni', name: 'פוטוני', r: 2, hue: 52, shape: 'star'},
	{id: 'neutrina', name: 'נייטרינה', r: 2, hue: 178, shape: 'drop'},
	{id: 'newton', name: 'ניוטון הזהב', r: 3, hue: 44, shape: 'crown'},
	{id: 'kosmo', name: 'קוסמו', r: 3, hue: 255, shape: 'crown'},
];
let plusonSeq = 0;
function plusonSvg(p) {
	const id = `pg${++plusonSeq}`, h = p.hue;
	const body = {
		round: '<circle cx="50" cy="58" r="30"/>',
		square: '<rect x="20" y="28" width="60" height="58" rx="18"/>',
		drop: '<path d="M50 20 C68 42 80 54 80 66 a30 30 0 0 1 -60 0 C20 54 32 42 50 20z"/>',
		star: '<path d="M50 22 l9 18 20 3 -14 14 3 20 -18 -9 -18 9 3 -20 -14 -14 20 -3z" transform="translate(0 6) scale(1)"/>',
		crown: '<path d="M20 44 l12 10 18 -22 18 22 12 -10 -4 42 H24z"/>',
		twin: '<circle cx="34" cy="60" r="20"/><circle cx="66" cy="60" r="20"/>',
	}[p.shape];
	const eyes = p.shape === 'twin'
		? '<g fill="#fff"><circle cx="29" cy="56" r="5"/><circle cx="40" cy="56" r="5"/><circle cx="61" cy="56" r="5"/><circle cx="72" cy="56" r="5"/></g><g fill="#141a3a"><circle cx="30" cy="57" r="2.4"/><circle cx="41" cy="57" r="2.4"/><circle cx="62" cy="57" r="2.4"/><circle cx="73" cy="57" r="2.4"/></g><path d="M48 66 h4" stroke="#141a3a" stroke-width="3" stroke-linecap="round"/>'
		: '<g fill="#fff"><ellipse cx="40" cy="56" rx="7" ry="8"/><ellipse cx="60" cy="56" rx="7" ry="8"/></g><g fill="#141a3a"><circle cx="41" cy="58" r="3.6"/><circle cx="61" cy="58" r="3.6"/></g><g fill="#fff"><circle cx="42.5" cy="55.5" r="1.3"/><circle cx="62.5" cy="55.5" r="1.3"/></g><path d="M44 70 q6 6 12 0" fill="none" stroke="#141a3a" stroke-width="3" stroke-linecap="round"/><g fill="hsl(350 90% 72% / .55)"><ellipse cx="31" cy="67" rx="5" ry="3"/><ellipse cx="69" cy="67" rx="5" ry="3"/></g>';
	return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="${id}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="hsl(${h} 95% 78%)"/><stop offset=".6" stop-color="hsl(${h} 85% 58%)"/><stop offset="1" stop-color="hsl(${h} 75% 38%)"/></radialGradient></defs>`
		+ `<path d="M50 6 v14 M43 13 h14" stroke="#FFC928" stroke-width="5" stroke-linecap="round"/>`
		+ `<g fill="url(#${id})" stroke="hsl(${h} 70% 25%)" stroke-width="2.5">${body}</g>${eyes}</svg>`;
}
// ---- The achievement code: the result in 7 letters, with a check digit, for the class board.
const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function achCode({num, plus, rank, secs, rare, gift}) {
	const v = ((num & 63) * 2 ** 23) + (Math.min(plus, 2047) * 2 ** 12) + ((rank & 3) * 2 ** 10) + ((secs & 7) * 2 ** 7) + (((rare + 1) & 3) * 2 ** 5) + (Math.min(31, Math.round(gift / 10)) & 31);
	const sum = (v % 61 + Math.floor(v / 61) % 3) & 31;
	let n = v * 32 + sum, out = '';
	for (let i = 0; i < 7; i++) { out = CODE_ABC[n % 32] + out; n = Math.floor(n / 32); }
	return `${out.slice(0, 3)}-${out.slice(3)}`;
}

function decodeCode(text) {
	const s = String(text).toUpperCase().replace(/[^A-Z0-9]/g, '');
	if (s.length !== 7) return null;
	let n = 0;
	for (const ch of s) { const i = CODE_ABC.indexOf(ch); if (i < 0) return null; n = n * 32 + i; }
	const sum = n % 32, v = Math.floor(n / 32);
	if (((v % 61 + Math.floor(v / 61) % 3) & 31) !== sum) return null;
	return {num: Math.floor(v / 2 ** 23) & 63, plus: Math.floor(v / 2 ** 12) & 2047, rank: (Math.floor(v / 2 ** 10) & 3) + 1, secs: Math.floor(v / 2 ** 7) & 7, rare: (Math.floor(v / 2 ** 5) & 3) - 1, gift: (v & 31) * 10};
}

const COLL_KEY = 'ahub:collection';
const loadColl = () => { try { return JSON.parse(localStorage.getItem(COLL_KEY) ?? '{}'); } catch { return {}; } };
const saveColl = (c) => { try { localStorage.setItem(COLL_KEY, JSON.stringify(c)); } catch {} };
export {RARITY, PLUSONS, plusonSvg, achCode, decodeCode, loadColl, saveColl};
