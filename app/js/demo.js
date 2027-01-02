// Demo data: what every screen shows until Supabase is connected (app/js/config.js).
// Made-up students (no real names). Same seed → same numbers on every load.
import {LESSONS, CLASSES} from './lessons-data.js';
import {rankOf, HEROES, LIVE} from './model.js';
import {demoStore} from './demo-store.js';

let seed = 4242;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = (a) => a[Math.floor(rnd() * a.length)];
const between = (a, b) => a + rnd() * (b - a);

const BOYS = ['נועם', 'איתי', 'יונתן', 'עומר', 'אריאל', 'דניאל', 'אורי', 'רועי', 'איתן', 'עידו', 'יהונתן', 'אלון', 'עמית', 'נדב', 'תומר'];
const GIRLS = ['נועה', 'מאיה', 'תמר', 'שירה', 'יעל', 'אביגיל', 'הילה', 'רוני', 'ליה', 'עדי', 'מיכל', 'אגם', 'שקד', 'טליה', 'אלה'];
const LAST = ['כ.', 'ל.', 'מ.', 'ש.', 'ב.', 'ג.', 'ד.', 'ר.', 'א.', 'ח.'];
export const SKILLS = {
	'current-world': [['charge-flow', 'זרם כמטען לשנייה'], ['units', 'המרת יחידות'], ['direction', 'כיוון הזרם'], ['drift', 'מהירות הסחיפה'], ['electrons', 'מספר אלקטרונים']],
	default: [['concept', 'הבנת המושג'], ['formula', 'בחירת נוסחה'], ['units', 'יחידות'], ['draw', 'שרטוט וחצים'], ['explain', 'הסבר במילים']],
};
export const MIS = {
	T1: 'הנורה הקרובה למתג נדלקת ראשונה', T2: 'הזרם "נגמר" בנורה', T3: 'האלקטרונים נעים כמעט במהירות האור',
	T4: 'הזרם זורם מ־מינוס לפלוס (בכיוון המוסכם)', T5: 'תיל עבה מתנגד יותר', M1: 'הכוחות מתבטלים',
};

const TEACHER = {id: 'demo-teacher', name: 'המורה לדוגמה', username: 'demo', school: 'בית הספר לדוגמה'};
const CODES = {'z-mada': 'DEMOZ7', 'h-mada': 'DEMOH8', 't-mada': 'DEMOT9', 't-mofet': 'DEMOM9', 'yb-mofet': 'DEMOY2', 'z-mashulav': 'DEMZM7', 'h-mashulav': 'DEMHM8'};
const WEEKS = 14; // weeks since school started

function makeStudent(cls, i) {
	const f = rnd() < 0.5;
	const name = `${pick(f ? GIRLS : BOYS)} ${pick(LAST)}`;
	const ability = between(0.25, 0.95);
	const effort = between(0.3, 1);
	const lessons = LESSONS.filter((l) => l.classes.includes(cls.id));
	const runs = {};
	let plus = 0;
	lessons.forEach((l, k) => {
		if (rnd() > 0.35 + effort * 0.6 && k > 0) return;
		const growth = k / Math.max(1, lessons.length - 1);
		const first = Math.min(0.98, ability * 0.8 + growth * 0.15 + between(-0.1, 0.1));
		const entry = Math.max(0, Math.min(1, ability * 0.7 + between(-0.2, 0.15)));
		const stars = first >= 0.8 ? 3 : first >= 0.55 ? 2 : 1;
		const p = Math.round(between(180, 420) * (0.6 + first * 0.6));
		plus += p;
		runs[l.id] = {done: true, stars, plus: p, entry, firstTry: first, asked: 18 + Math.floor(rnd() * 10),
			help: Math.round((1 - ability) * 6 * rnd()), rapid: rnd() < 0.04 ? 2 + Math.floor(rnd() * 3) : 0,
			track: first > 0.8 ? 3 : first > 0.55 ? 2 : 1, copies: Math.round(4 + effort * 2), final: rnd() < 0.55 + effort * 0.4,
			self: 1 + Math.floor(rnd() * 3), minutes: Math.round(between(22, 34)), turtle: rnd() < 0.3 ? Math.round(between(1, 4)) : 0, rocket: rnd() < 0.3 ? Math.round(between(1, 3)) : 0,
			survey: [Math.min(4, Math.round(2 + ability * 2 + between(-0.6, 0.6))), Math.round(between(2, 4))], date: Date.now() - (lessons.length - k) * 6 * 864e5};
	});
	const skills = Object.fromEntries((SKILLS[lessons.at(-1)?.id] ?? SKILLS.default).map(([k]) => [k, Math.max(0.05, Math.min(0.98, ability + between(-0.25, 0.15)))]));
	const mis = {};
	for (const m of Object.keys(MIS)) if (rnd() > ability) mis[m] = {hits: 1 + Math.floor(rnd() * 3), beaten: rnd() < ability};
	const hero = f ? pick(['archer', 'icemage']) : pick(['knight', 'pirate']);
	const weeks = Array.from({length: WEEKS}, (_, w) => Math.min(5, Math.round(effort * 4 * between(0.5, 1.3) - (w > WEEKS - 3 && effort < 0.45 ? 2 : 0))));
	return {
		id: `${cls.id}-${i}`, classId: cls.id, name, pin: (rnd(), demoStore().pins?.[`${cls.id}-${i}`] ?? null), // no secret until the first sign-in
		avatar: rnd() < 0.85 ? {gender: f ? 'f' : 'm', hero, frame: 'night'} : null,
		plus, runs, skills, mis, weeks, shield: rnd() < 0.5,
		lastSeen: Date.now() - Math.floor(rnd() * (effort > 0.5 ? 3 : 12)) * 864e5,
		lastContact: rnd() < 0.55 ? Date.now() - Math.floor(rnd() * 20) * 864e5 : null,
		baseline: Math.max(0.1, ability * 0.65 + between(-0.1, 0.1)), now: Math.min(0.98, ability * 0.9 + 0.08),
		collection: Math.floor(rnd() * 11), badges: Object.values(mis).filter((m) => m.beaten).length,
		outOfSchool: rnd() < effort * 0.5,
	};
}

export const DB = (() => {
	const classes = CLASSES.map((c) => ({...c, code: CODES[c.id], teacherId: TEACHER.id, year: 'תשפ״ז'}));
	const students = [];
	classes.forEach((c) => { const n = 22 + Math.floor(rnd() * 12); for (let i = 0; i < n; i++) students.push(makeStudent(c, i)); });
	for (const a of demoStore().added ?? []) students.push({...a, pin: demoStore().pins?.[a.id] ?? null, plus: 0, runs: {}, skills: {}, mis: {}, weeks: Array(WEEKS).fill(0), avatar: null, collection: 0, badges: 0});
	const missions = Object.fromEntries(classes.map((c) => [c.id, {title: 'הכיתה צריכה 300 כוכבים השבוע', metric: 'stars', target: 300, now: 120 + Math.floor(rnd() * 170)}]));
	return {teacher: TEACHER, classes, students, missions, weeks: WEEKS};
})();

export const studentRank = (s) => rankOf(s.plus);

// ── Live class simulator: what a running lesson streams to the teacher ──────
export function simulateLive(classId, lessonId, onEvent) {
	const kids = DB.students.filter((s) => s.classId === classId);
	const steps = ['פתיחה', 'בדיקת כניסה', 'מושג 1', 'מושג 2', 'הכתבה', 'תרגול 1', 'תרגול 2', 'תרגול 3', 'משימת מחברת', 'סיום'];
	const state = new Map(kids.map((s) => [s.id, {step: 0, ability: Math.min(0.9, s.now + 0.1)}]));
	const tick = () => {
		for (const s of kids) {
			const st = state.get(s.id);
			if (st.step >= steps.length - 1 || rnd() < 0.35 || (s.now < 0.45 && rnd() < 0.3)) continue;
			const hard = st.step === 6 ? 0.35 : 0; // a built-in jam on practice 2
			const right = rnd() < st.ability - hard;
			const fast = rnd() < 0.07;
			const e = {type: st.step === 4 ? 'copy' : 'practice', student: s.id, step: st.step, stepName: steps[st.step], right, ms: fast ? 900 : 4000 + rnd() * 20000,
				mis: !right && rnd() < 0.6 ? pick(Object.keys(MIS)) : null, t: Date.now()};
			if (!right && rnd() < 0.05) e.type = 'help';
			if (right) st.step++;
			onEvent(e);
		}
	};
	const id = setInterval(tick, 2500);
	tick();
	return {stop: () => clearInterval(id), steps, kids};
}
export {LIVE};
export const heroOk = (h) => !!HEROES[h];
