// The lesson rules, without any drawing: knowledge per skill (BKT), the track (level), points,
// the cards, and the events for the teacher. Same numbers as units/player.html and
// units/mission/mission.js, so a world lesson behaves exactly like every A⁺-Hub lesson.
import {PLUSONS, achCode, loadColl, saveColl} from './plusons.js?v=1314-0010';

export const BKT = {start: 0.35, learn: 0.15, slip: 0.1};
export function makeState(lessonId) {
	return {lesson: lessonId, level: 1, know: {}, plus: 0, streak: 0, bestStreak: 0, shield: false, double: false,
		cards: [], gift: 0, firstTry: 0, asked: 0, badges: {}, misHits: {}, path: [], started: Date.now(), rank: 1,
		section: {clean: 0}, sections: 0, helped: 0, bonus: false, photos: 0};
}
export const know = (st, skill) => st.know[skill] ?? BKT.start;
// One first answer updates the estimate (guess = 1 / number of options).
export function learn(st, skill, ok, n) {
	if (!skill) return;
	const p = know(st, skill), guess = 1 / Math.max(2, n);
	const post = ok ? p * (1 - BKT.slip) / (p * (1 - BKT.slip) + (1 - p) * guess) : p * BKT.slip / (p * BKT.slip + (1 - p) * (1 - guess));
	st.know[skill] = post + (1 - post) * BKT.learn;
}
// Points: 10 a right first answer, 15 at a streak of 3, 20 at 5; 5 on a second try. Never lost.
export function scoreAnswer(st, {ok, second, mis}) {
	st.asked++;
	let pts = 0;
	if (ok && !second) {
		st.firstTry++; st.streak++; st.bestStreak = Math.max(st.bestStreak, st.streak);
		pts = st.streak >= 5 ? 20 : st.streak >= 3 ? 15 : 10;
	} else if (ok) { pts = 5; if (!st.shield) st.streak = 0; else st.shield = false; }
	else if (!st.shield) st.streak = 0;
	if (mis) st.misHits[mis] = (st.misHits[mis] ?? 0) + (ok ? 1 : 0);
	if (st.double && pts) { pts *= 2; }
	st.plus += pts;
	return pts;
}
// The mission track (1 step by step, 2 regular, 3 advanced): two clean sections in a row go up;
// a final miss, or a first miss after asking for help, goes down.
export function moveTrack(st, {clean, failed, helpedThenWrong}) {
	const before = st.level;
	if (failed || helpedThenWrong) { st.section.clean = 0; st.level = Math.max(1, st.level - 1); }
	else if (clean) { st.section.clean++; if (st.section.clean >= 2 && st.level < 3) { st.level++; st.section.clean = 0; } }
	else st.section.clean = 0;
	st.path.push(st.level);
	return st.level - before;
}
// Cards: three face down after every section; knowledge raises the chance of a rare one.
const BONUS = [
	{k: 'plus', v: 20, t: '+20 פלוסים', w: 34}, {k: 'plus', v: 40, t: '+40 פלוסים', w: 14},
	{k: 'double', t: '×2 על הסעיף הבא', w: 20}, {k: 'shield', t: '🛡️ מגן רצף', w: 14}, {k: 'gift', v: 30, t: '🎁 +30 לכיתה', w: 18},
];
const roll = (w) => { let x = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) { x -= w[i]; if (x < 0) return i; } return w.length - 1; };
export function dealCard(boost) {
	const r = roll(boost >= 2 ? [30, 36, 24, 10] : boost ? [46, 33, 16, 5] : [58, 28, 11, 3]);
	const pool = PLUSONS.filter((p) => p.r === r);
	return {p: pool[Math.floor(Math.random() * pool.length)], b: BONUS[roll(BONUS.map((b) => b.w))]};
}
export function applyCard(st, c) {
	const coll = loadColl(); const isNew = !coll[c.p.id];
	coll[c.p.id] = (coll[c.p.id] ?? 0) + 1; saveColl(coll);
	st.cards.push(c.p.id);
	if (c.b.k === 'plus') st.plus += c.b.v;
	if (c.b.k === 'double') st.double = true;
	if (c.b.k === 'shield') st.shield = true;
	if (c.b.k === 'gift') st.gift += c.b.v;
	return isNew;
}
export function stars(st) {
	const r = st.asked ? st.firstTry / st.asked : 0;
	return r >= 0.8 ? 3 : r >= 0.55 ? 2 : 1;
}
export function achievement(st, num) {
	const rare = st.cards.reduce((m, id) => Math.max(m, PLUSONS.find((p) => p.id === id)?.r ?? -1), -1);
	const secs = Math.min(7, st.sections);
	return achCode({num, plus: st.plus, rank: st.rank, secs, rare, gift: st.gift});
}

// Events for the teacher (the same shape as the mission lessons). Today: this device and the
// class board in the same browser; with a database only send() changes.
export const FEED = (() => {
	const KEY = 'ahub:feed';
	const ch = 'BroadcastChannel' in window ? new BroadcastChannel('ahub-class') : null;
	let who = '';
	try { who = localStorage.getItem('ahub:nick') ?? ''; } catch {}
	return {
		lesson: '', num: 0,
		emit(type, payload = {}) {
			const e = {type, lesson: this.lesson, num: this.num, who, t: Date.now(), ...payload};
			try { const a = JSON.parse(localStorage.getItem(KEY) ?? '[]'); a.push(e); localStorage.setItem(KEY, JSON.stringify(a.slice(-300))); } catch {}
			ch?.postMessage(e);
			this.send(e);
		},
		send() {},
		nick(n) { who = n; try { localStorage.setItem('ahub:nick', n); } catch {} },
	};
})();
// On the site, app/js/feed-bridge.js fills in send() and the events reach the teacher's screens.
window.AHUB_FEED = FEED;
