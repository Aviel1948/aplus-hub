// The tablet's memory (docs/center/PROGRAM.md §5): names and progress, kept only on this device.
// Stored per student: first name, last-name initial, grade, avatar, colour, stars per lesson. Nothing else.
// A name not used for 12 months is removed by itself.
const KEY = 'ahub:center:v1';
const YEAR = 365 * 24 * 3600 * 1000;

const blank = () => ({kids: [], progress: {}, today: {}, pin: null});

export function load() {
	let d;
	try { d = JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { d = null; }
	if (!d || !Array.isArray(d.kids)) d = blank();
	d.progress ??= {}; d.today ??= {};
	// Retention: drop names unused for a year, and their progress.
	const now = Date.now();
	const old = d.kids.filter((k) => now - (k.lastAt ?? k.createdAt ?? now) > YEAR).map((k) => k.id);
	if (old.length) { d.kids = d.kids.filter((k) => !old.includes(k.id)); old.forEach((id) => delete d.progress[id]); save(d); }
	return d;
}

export function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} }

const clean = (s) => String(s ?? '').replace(/[<>"'&]/g, '').replace(/\s+/g, ' ').trim();

// "גאיה ל." — what the kiosk shows. The initial may be one or two letters when names clash.
export const label = (k) => `${k.first}${k.last ? ` ${k.last}.` : ''}`;

export function kidsOf(d, grade) {
	return d.kids.filter((k) => k.grade === grade).sort((a, b) => a.first.localeCompare(b.first, 'he') || a.last.localeCompare(b.last, 'he'));
}

// Returns {kid} or {clash: existingKid} when the same first name + initial already exists in the grade.
export function addKid(d, {first, last, grade, avatar, hue}) {
	first = clean(first).slice(0, 14); last = clean(last).replace(/\./g, '').slice(0, 2);
	if (!first) return {error: 'empty'};
	const clash = d.kids.find((k) => k.grade === grade && k.first === first && k.last === last);
	if (clash) return {clash};
	const kid = {id: `k${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, first, last, grade, avatar, hue, createdAt: Date.now(), lastAt: Date.now()};
	d.kids.push(kid); save(d);
	return {kid};
}

export function touch(d, id) { const k = d.kids.find((x) => x.id === id); if (k) { k.lastAt = Date.now(); save(d); } return k; }

export function removeKid(d, id) { d.kids = d.kids.filter((k) => k.id !== id); delete d.progress[id]; save(d); }

export function renameKid(d, id, first, last) {
	const k = d.kids.find((x) => x.id === id); if (!k) return;
	k.first = clean(first).slice(0, 14) || k.first; k.last = clean(last).replace(/\./g, '').slice(0, 2); save(d);
}

// Progress of one lesson for one kid: {stars 0..3, best %, runs, lastAt}. Stars never go down.
export const prog = (d, kidId, lessonId) => d.progress[kidId]?.[lessonId] ?? {stars: 0, best: 0, runs: 0};

export function record(d, kidId, lessonId, {stars, pct}) {
	const p = (d.progress[kidId] ??= {});
	const o = p[lessonId] ?? {stars: 0, best: 0, runs: 0};
	p[lessonId] = {stars: Math.max(o.stars, stars), best: Math.max(o.best, pct), runs: o.runs + 1, lastAt: Date.now()};
	touch(d, kidId); save(d);
	return p[lessonId];
}

// The teacher's "today's mission" per grade (a lesson id), set in teacher mode.
export function setToday(d, grade, lessonId) { if (lessonId) d.today[grade] = lessonId; else delete d.today[grade]; save(d); }

// Teacher PIN: kept as a hash, never as the digits.
async function hash(s) {
	const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`ahub-center:${s}`));
	return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
export async function setPin(d, pin) { d.pin = await hash(pin); save(d); }
export async function checkPin(d, pin) { return !!d.pin && d.pin === await hash(pin); }

export function exportAll(d) {
	const rows = [['כיתה', 'שם', 'לומדה', 'כוכבים', 'אחוז הכי טוב', 'פעמים']];
	for (const k of d.kids) for (const [lid, p] of Object.entries(d.progress[k.id] ?? {})) rows.push([k.grade, label(k), lid, p.stars, p.best, p.runs]);
	return rows.map((r) => r.join(',')).join('\n');
}

export function resetAll() { try { localStorage.removeItem(KEY); } catch {} }
