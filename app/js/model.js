// The product rules every screen shares. Source: the spec doc ("מסע הפלוס", section 3) and docs/UX.md.
// Change a rule here, and every screen (and Roi's server code) follows.

// Ranks across all lessons, by total pluses (spec: מתחיל ← חוקר ← מומחה ← אלוף A⁺).
export const RANKS = [
	{n: 1, name: 'מתחיל/ה', from: 0},
	{n: 2, name: 'חוקר/ת', from: 300},
	{n: 3, name: 'מומחה/ית', from: 1000},
	{n: 4, name: 'אלוף/ת A⁺', from: 2500},
];
export const rankOf = (plus) => [...RANKS].reverse().find((r) => plus >= r.from);
export const nextRank = (plus) => RANKS.find((r) => r.from > plus) ?? null;

// Pluses (spec): right at once 10, right after an explanation 5, a right guess in a simulation 15,
// x1.5 inside a streak of 3. Stars per lesson: 1 finished, 2 level 2 without a mistake, 3 the challenge.
export const PLUS = {first: 10, afterHelp: 5, simGuess: 15, streakMul: 1.5, dictation: 20, submit: 50};

// The learning week (spec): 3 of 5 school days, one shield a week. Never burns, never punishes.
export const WEEK = {need: 3, days: 5, shieldsPerWeek: 1};

// The character. Realistic heroes (owner, 2026-12-12): boys a knight or a pirate, girls an archer
// or an ice mage. The gear unlocks by rank (spec: "the character you earn": nothing is bought).
// Each badge ("ניצחתי טעות") unlocks a frame color.
export const HEROES = {
	knight: {name: 'אביר', gender: 'm', img: 'knight.jpg', blurb: 'שריון פלדה, חרב ומגן האריה',
		gear: [{rank: 1, name: 'שריון פלדה'}, {rank: 2, name: 'גלימה כחולה'}, {rank: 3, name: 'מגן האריה'}, {rank: 4, name: 'חרב הזהב'}]},
	pirate: {name: 'שודד ים', gender: 'm', img: 'pirate.jpg', blurb: 'מעיל קפטן, חרב מעוקלת ומצפן',
		gear: [{rank: 1, name: 'מעיל הקפטן'}, {rank: 2, name: 'משקפת נחושת'}, {rank: 3, name: 'מצפן הכוכבים'}, {rank: 4, name: 'חרב מעוקלת מוזהבת'}]},
	archer: {name: 'קשתית', gender: 'f', img: 'archer.jpg', blurb: 'גלימת יער, קשת מגולפת ואשפת חצים',
		gear: [{rank: 1, name: 'גלימת היער'}, {rank: 2, name: 'אשפת חצים'}, {rank: 3, name: 'קשת מגולפת'}, {rank: 4, name: 'חץ הזהב'}]},
	icemage: {name: 'קוסמת קרח', gender: 'f', img: 'icemage.jpg', blurb: 'גלימת כפור, כתר קרח ומטה בדולח',
		gear: [{rank: 1, name: 'גלימת הכפור'}, {rank: 2, name: 'כתר הקרח'}, {rank: 3, name: 'מטה הבדולח'}, {rank: 4, name: 'פתית הנצח'}]},
};
export const FRAMES = [
	{id: 'night', name: 'לילה', color: '#26348A', need: 0},
	{id: 'sky', name: 'תכלת', color: '#8FD3FF', need: 1},
	{id: 'mint', name: 'נענע', color: '#5EE0C0', need: 3},
	{id: 'gold', name: 'זהב', color: '#FFC928', need: 6},
];
// One picture per rank: the hero gains the gear of each rank (img/avatars/<hero>-<rank>.jpg; rank 3
// is the hero's main picture, the one shown when choosing). No rank → the main picture.
export const avatarImg = (hero, base = '', rank = 0) => {
	const h = HEROES[hero] ? hero : 'knight';
	return `${base}img/avatars/${rank && rank !== 3 ? `${h}-${Math.min(4, Math.max(1, rank))}.jpg` : HEROES[h].img}`;
};

// Student status in the live class (teacher screen), from the event stream.
// The stages of every lesson, in order. Each event carries step (an index here) and stepName; the
// live class screen (S6) draws one column per stage. Lessons set the stage with FEED.phase, and
// feed-bridge.js infers it from the event type when a lesson does not.
export const PHASES = ['פתיחה', 'בדיקת כניסה', 'הקנייה', 'הכתבה', 'תרגול', 'משימת מחברת', 'סיום'];
export const PHASE_OF = {start: 0, onboard: 0, pace: 0, entry: 1, concept: 2, copy: 3, guided: 4, practice: 4, paceSuggest: 4, bonus: 4, section: 5, submit: 5, final: 5, photo: 5, achievement: 6, survey: 6};
// The product-market-fit question (Sean Ellis), asked once per lesson at its end (event "survey", q "pmf").
export const PMF = {q: 'איך תרגישו אם לא תוכלו להשתמש יותר ב-A⁺-Hub?', a: ['מאוד מאוכזבים', 'קצת מאוכזבים', 'לא מאוכזבים']};

export const LIVE = {
	stuckSec: 180,      // a wrong answer and then 3 minutes in the same place with no right answer → "stuck"
	stuckWrong: 3,      // or 3 wrong answers in a row (time alone, like a long explanation, is never "stuck")
	idleSec: 60,        // no sign of life for 60 s (the lesson pings every 15 s while on screen) → "idle"
	jamMin: 3,          // 3 or more students stuck on the same step → a jam ("פקק")
	rapidMs: 1500,      // an answer under 1.5 s is a guess (docs/ADAPTIVE.md)
};
export const STATUS = {
	ok: {name: 'מתקדם/ת', cls: 'ok'},
	stuck: {name: 'תקוע/ה', cls: 'warn'},
	guess: {name: 'מנחש/ת', cls: 'warn'},
	help: {name: 'ביקש/ה עזרה', cls: 'plus'},
	idle: {name: 'לא פעיל/ה', cls: ''},
	done: {name: 'סיים/ה', cls: 'info'},
};

// Teacher time saved, per action the system does instead of the teacher (minutes, conservative).
export const SAVED_MIN = {autoChecked: 0.5, dictationLine: 0.3, notebookTask: 2, report: 15, liveAlert: 1};

// Where a student is in a lesson, from the place the lesson reports (window.AHUB_PLACE → api.ping).
export function placeName(p) {
	if (!p) return null;
	const [part, sub] = String(p).split('·');
	const m = part.match(/^([a-z]+)(\d*)$/);
	if (!m) return null;
	const [, k, n] = m;
	const base = {open: 'פתיחה', entry: 'שאלות כניסה', c: `מושג ${n}`, ex: `דוגמה ${n}`, guided: 'תרגול מודרך', practice: 'תרגול', final: 'משימת מחברת', end: 'סיום', s: `תחנה ${n}`, game: 'משחק הקפסולות', storm: 'הלילה הראשון', race: 'המרוץ הגדול'}[k];
	if (!base) return null;
	return k === 'c' && sub ? `${base} · ${sub === '1' ? 'לוח וכתיבה' : 'שאלה'}` : k === 'c' ? `${base} · הדגמה` : base;
}
