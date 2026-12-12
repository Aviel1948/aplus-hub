// The one data layer of the app. Every screen calls only these functions.
// Two backends with the same answers: demo (app/js/demo.js) and Supabase (schema:
// supabase/migrations/20261212000000_app_init.sql). Which one: app/js/config.js.
import {SUPABASE_URL, SUPABASE_ANON_KEY, TEACHER_EMAIL_DOMAIN} from './config.js';
import {LESSONS} from './lessons-data.js';
import {rankOf, nextRank, WEEK, SAVED_MIN, LIVE} from './model.js';

export const DEMO = !SUPABASE_URL;
let sb = null;
async function client() {
	if (sb) return sb;
	const {createClient} = await import('https://esm.sh/@supabase/supabase-js@2');
	sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {auth: {persistSession: true}});
	return sb;
}
const demo = () => import('./demo.js');

// ── Local session (this device) ───────────────────────────────────────────
const ME = 'ahub:student', TEACH = 'ahub:teacher-session';
export const me = () => { try { return JSON.parse(localStorage.getItem(ME)); } catch { return null; } };
const setMe = (s) => { localStorage.setItem(ME, JSON.stringify(s)); localStorage.setItem('ahub:nick', s.name); };
export const teacherSession = () => { try { return JSON.parse(sessionStorage.getItem(TEACH) ?? localStorage.getItem(TEACH)); } catch { return null; } };
export function logout() { localStorage.removeItem(ME); localStorage.removeItem(TEACH); sessionStorage.removeItem(TEACH); sb?.auth.signOut(); }

// ── S2 · Student join ──────────────────────────────────────────────────────
// Errors: bad_code · name_taken_need_pin · bad_pin. Success → {student, pin|null}.
export async function joinClass(code, name, pin = null) {
	code = code.trim().toUpperCase(); name = name.trim().replace(/\s+/g, ' ');
	if (DEMO) {
		const {DB} = await demo();
		const cls = DB.classes.find((c) => c.code === code);
		if (!cls) throw new Error('bad_code');
		let s = DB.students.find((x) => x.classId === cls.id && x.name === name);
		if (s && pin === null) throw new Error('name_taken_need_pin');
		if (s && pin !== s.pin) throw new Error('bad_pin');
		const fresh = !s;
		if (!s) { s = {id: `new-${Date.now()}`, classId: cls.id, name, pin: String(1000 + Math.floor(Math.random() * 9000)), plus: 0, runs: {}, skills: {}, mis: {}, weeks: Array(DB.weeks).fill(0), avatar: null, collection: 0, badges: 0}; DB.students.push(s); }
		setMe({id: s.id, name, classId: cls.id, classTitle: cls.title, demoNew: fresh ? s : null});
		return {student: me(), pin: fresh ? s.pin : null};
	}
	const c = await client();
	if (!(await c.auth.getSession()).data.session) await c.auth.signInAnonymously();
	const {data, error} = await c.rpc('join_class', {p_code: code, p_name: name, p_pin: pin});
	if (error) throw new Error(/bad_code|name_taken_need_pin|bad_pin/.exec(error.message)?.[0] ?? 'server');
	setMe({id: data.student_id, name, classId: data.class_id, classTitle: data.class_title});
	return {student: me(), pin: data.pin};
}

export async function classTitleByCode(code) {
	if (DEMO) { const {DB} = await demo(); return DB.classes.find((c) => c.code === code)?.title ?? null; }
	const {data} = await (await client()).rpc('class_title_by_code', {p_code: code});
	return data ?? null;
}

// Demo only: enter as an example student, to see a full personal area.
export async function demoLoginAs() {
	const {DB} = await demo();
	const s = DB.students.find((x) => x.classId === 'h-mada' && Object.keys(x.runs).length >= 3 && x.avatar) ?? DB.students[0];
	setMe({id: s.id, name: s.name, classId: s.classId, classTitle: DB.classes.find((c) => c.id === s.classId).title});
}

// ── S3 · Student personal area ─────────────────────────────────────────────
// One call returns everything the screen shows.
export async function studentHome() {
	const m = me(); if (!m) return null;
	let s, mission, classLessons;
	if (DEMO) {
		const {DB} = await demo();
		s = DB.students.find((x) => x.id === m.id) ?? m.demoNew;
		if (!s) return null;
		mission = DB.missions[s.classId];
		classLessons = LESSONS.filter((l) => l.classes.includes(s.classId));
	} else {
		const c = await client();
		const [{data: row}, {data: best}, {data: cl}, {data: miss}, {data: coll}, {data: badges}, {data: days}] = await Promise.all([
			c.from('students').select('id,display_name,avatar,class_id').single(),
			c.from('student_lesson_best').select('*'),
			c.from('class_lessons').select('lesson_id,position').order('position'),
			c.from('class_missions').select('*').gte('ends_at', new Date().toISOString().slice(0, 10)).order('ends_at').limit(1),
			c.from('collection').select('pluson,count'),
			c.from('misconception_hits').select('mis,lesson_id').eq('beaten', true),
			c.from('events').select('t').gte('t', weekStart().toISOString()),
		]);
		const runs = Object.fromEntries((best ?? []).map((b) => [b.lesson_id, {done: b.done, stars: b.stars ?? 0, plus: b.plus ?? 0}]));
		s = {id: row.id, name: row.display_name, classId: row.class_id, avatar: row.avatar?.hero ? row.avatar : null, runs,
			plus: Object.values(runs).reduce((a, r) => a + r.plus, 0), collection: coll?.length ?? 0, badges: badges?.length ?? 0,
			weeks: [new Set((days ?? []).map((d) => d.t.slice(0, 10))).size]};
		mission = miss?.[0] ? {...miss[0], now: 0} : null; // gap G7: mission progress needs a server sum
		classLessons = LESSONS.filter((l) => (cl ?? []).some((x) => x.lesson_id === l.id));
	}
	const done = classLessons.filter((l) => s.runs[l.id]?.done);
	const best = Object.values(s.runs).reduce((b, r) => (r.plus > (b?.plus ?? -1) ? r : b), null);
	return {
		student: {id: s.id, name: s.name ?? m.name, classTitle: m.classTitle, avatar: s.avatar},
		plus: s.plus, rank: rankOf(s.plus), next: nextRank(s.plus),
		stars: Object.values(s.runs).reduce((a, r) => a + (r.stars ?? 0), 0),
		week: {days: s.weeks.at(-1) ?? 0, need: WEEK.need, of: WEEK.days, shield: !!s.shield, streakWeeks: countStreak(s.weeks)},
		mission,
		lessons: classLessons.map((l) => ({...l, done: !!s.runs[l.id]?.done, stars: s.runs[l.id]?.stars ?? 0, plus: s.runs[l.id]?.plus ?? 0})),
		nextLesson: classLessons.find((l) => !s.runs[l.id]?.done) ?? null,
		badges: s.badges ?? 0, collection: s.collection ?? 0, personalBest: best?.plus ?? 0,
	};
}
const countStreak = (w) => { let n = 0; for (let i = w.length - 1; i >= 0 && w[i] >= WEEK.need; i--) n++; return n; };
const weekStart = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - d.getDay()); return d; };

export async function saveAvatar(avatar) {
	const m = me();
	if (DEMO) { const {DB} = await demo(); const s = DB.students.find((x) => x.id === m.id) ?? m.demoNew; if (s) s.avatar = avatar; localStorage.setItem('ahub:avatar', JSON.stringify(avatar)); return; }
	const c = await client();
	const {error} = await c.from('students').update({avatar}).eq('id', m.id);
	if (error) throw error;
	localStorage.setItem('ahub:avatar', JSON.stringify(avatar));
}
export const localAvatar = () => { try { return JSON.parse(localStorage.getItem('ahub:avatar')); } catch { return null; } };

// ── S4 · Teacher login ─────────────────────────────────────────────────────
export async function teacherLogin(username, password, remember) {
	username = username.trim().toLowerCase();
	let t;
	if (DEMO) {
		const {DB} = await demo();
		if (password !== 'demo') throw new Error('bad_login'); // demo password: demo
		t = {id: DB.teacher.id, name: DB.teacher.name, school: DB.teacher.school, admin: true};
	} else {
		const c = await client();
		const {data, error} = await c.auth.signInWithPassword({email: `${username}@${TEACHER_EMAIL_DOMAIN}`, password});
		if (error) throw new Error('bad_login');
		const {data: row} = await c.from('teachers').select('display_name,is_admin').eq('id', data.user.id).single();
		if (!row) { await c.auth.signOut(); throw new Error('not_teacher'); }
		t = {id: data.user.id, name: row.display_name, admin: row.is_admin};
	}
	(remember ? localStorage : sessionStorage).setItem(TEACH, JSON.stringify(t));
	return t;
}

// ── S5 · Teacher area ──────────────────────────────────────────────────────
async function classStudents(classId) {
	if (DEMO) { const {DB} = await demo(); return DB.students.filter((s) => s.classId === classId); }
	const c = await client(); // gap G6: one RPC "class_report" should return this shape in one call
	const [{data: st}, {data: runs}, {data: mastery}, {data: mis}] = await Promise.all([
		c.from('class_student_summary').select('*').eq('class_id', classId),
		c.from('lesson_runs').select('*').eq('class_id', classId),
		c.from('skill_mastery').select('student_id,skill,p'),
		c.from('misconception_hits').select('student_id,lesson_id,mis,hits,beaten'),
	]);
	return (st ?? []).map((s) => {
		const my = (runs ?? []).filter((r) => r.student_id === s.student_id);
		const byLesson = {};
		for (const r of my) if (!byLesson[r.lesson_id] || (r.plus ?? 0) > byLesson[r.lesson_id].plus) byLesson[r.lesson_id] = {done: !!r.finished_at, stars: r.stars ?? 0, plus: r.plus ?? 0, entry: r.entry_score, firstTry: r.asked ? r.first_try / r.asked : 0, asked: r.asked, help: r.help_count, rapid: r.rapid_guesses, track: r.track, copies: r.copies, final: r.final_submitted, self: r.final_self, minutes: Math.round(r.active_seconds / 60), date: Date.parse(r.started_at)};
		const entries = my.filter((r) => r.entry_score != null).sort((a, b) => Date.parse(a.started_at) - Date.parse(b.started_at));
		return {id: s.student_id, classId, name: s.display_name, avatar: s.avatar, plus: s.plus_total, runs: byLesson,
			skills: Object.fromEntries((mastery ?? []).filter((m) => m.student_id === s.student_id).map((m) => [m.skill, +m.p])),
			mis: Object.fromEntries((mis ?? []).filter((m) => m.student_id === s.student_id).map((m) => [`${m.lesson_id}:${m.mis}`, {hits: m.hits, beaten: m.beaten}])), // M1 of one lesson is not M1 of another
			lastSeen: Date.parse(s.last_seen_at) || 0, lastContact: Date.parse(s.last_contact) || null,
			baseline: entries[0]?.entry_score ?? null, now: entries.at(-1)?.entry_score ?? null, weeks: [], collection: 0, badges: 0};
	});
}

export async function teacherClasses() {
	let classes;
	if (DEMO) { const {DB} = await demo(); classes = DB.classes; }
	else { const c = await client(); const {data} = await c.from('classes').select('id,title,track,join_code,school_year').eq('active', true); classes = (data ?? []).map((x) => ({id: x.id, title: x.title, code: x.join_code, year: x.school_year})); }
	return Promise.all(classes.map(async (c) => {
		const ss = await classStudents(c.id);
		const active = ss.filter((s) => Date.now() - s.lastSeen < 7 * 864e5).length;
		return {...c, students: ss.length, activeWeek: active, attention: ss.filter((s) => flags(s).some((f) => !f.soft)).length};
	}));
}

// Why a student needs the teacher now. Each flag is one short reason the teacher can act on.
export function flags(s) {
	const f = [];
	const runs = Object.values(s.runs ?? {});
	const last = runs.sort((a, b) => (b.date ?? 0) - (a.date ?? 0))[0];
	if (Date.now() - (s.lastSeen ?? 0) > 10 * 864e5) f.push({k: 'inactive', t: 'לא נכנס/ה יותר מ־10 ימים'});
	if (last && last.firstTry < 0.45) f.push({k: 'low', t: 'הצלחה בניסיון ראשון מתחת ל־45% בלומדה האחרונה'});
	if (runs.some((r) => r.rapid >= 2)) f.push({k: 'guess', t: 'ניחושים מהירים חוזרים'});
	if (s.baseline != null && s.now != null && s.now < s.baseline - 0.05) f.push({k: 'drop', t: 'ירידה מאז תחילת השנה'});
	const weak = Object.values(s.mis ?? {}).filter((m) => m.hits >= 2 && !m.beaten).length;
	if (weak >= 2) f.push({k: 'mis', t: `${weak} טעויות נפוצות שחוזרות`});
	if (!s.lastContact || Date.now() - s.lastContact > 21 * 864e5) f.push({k: 'contact', t: 'אין שיחה אישית ב־3 השבועות האחרונים', soft: true});
	return f;
}

export async function classReport(classId) {
	const ss = await classStudents(classId);
	const lessons = LESSONS.filter((l) => l.classes.includes(classId));
	const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
	const runs = ss.flatMap((s) => Object.entries(s.runs).map(([lesson, r]) => ({...r, lesson, student: s.id})));
	// Skills: share of the class below 0.6 (what to teach tomorrow).
	const skillNames = {};
	for (const s of ss) for (const [k, p] of Object.entries(s.skills ?? {})) (skillNames[k] ??= []).push(p);
	const skills = Object.entries(skillNames).map(([k, ps]) => ({skill: k, avg: avg(ps), weak: ps.filter((p) => p < 0.6).length / ps.length})).sort((a, b) => b.weak - a.weak);
	const misCount = {};
	for (const s of ss) for (const [m, v] of Object.entries(s.mis ?? {})) if (!v.beaten) misCount[m] = (misCount[m] ?? 0) + 1;
	const perLesson = lessons.map((l) => {
		const rs = runs.filter((r) => r.lesson === l.id);
		return {lesson: l, done: rs.filter((r) => r.done).length, of: ss.length, stars: avg(rs.map((r) => r.stars)), firstTry: avg(rs.map((r) => r.firstTry)), entry: avg(rs.map((r) => r.entry ?? 0)), minutes: avg(rs.map((r) => r.minutes ?? 0)), final: rs.filter((r) => r.final).length, survey: avg(rs.map((r) => r.survey?.[0] ?? 0))};
	});
	const autoChecked = runs.reduce((a, r) => a + (r.asked ?? 0), 0);
	const copies = runs.reduce((a, r) => a + (r.copies ?? 0), 0);
	const notebooks = runs.filter((r) => r.final).length;
	const savedMin = autoChecked * SAVED_MIN.autoChecked + copies * SAVED_MIN.dictationLine + notebooks * SAVED_MIN.notebookTask + lessons.length * SAVED_MIN.report;
	const withBase = ss.filter((s) => s.baseline != null && s.now != null);
	const contacted = ss.filter((s) => s.lastContact && Date.now() - s.lastContact < 14 * 864e5).length;
	return {
		students: ss.map((s) => ({...s, rank: rankOf(s.plus ?? 0), flags: flags(s),
			lessonsDone: Object.values(s.runs).filter((r) => r.done).length, lessonsOf: lessons.length,
			stars: Object.values(s.runs).reduce((a, r) => a + (r.stars ?? 0), 0),
			firstTry: avg(Object.values(s.runs).map((r) => r.firstTry ?? 0)),
			minutes: Object.values(s.runs).reduce((a, r) => a + (r.minutes ?? 0), 0),
			help: Object.values(s.runs).reduce((a, r) => a + (r.help ?? 0), 0),
			rapid: Object.values(s.runs).reduce((a, r) => a + (r.rapid ?? 0), 0),
			growth: s.baseline != null && s.now != null ? s.now - s.baseline : null})),
		lessons: perLesson, skills, misconceptions: Object.entries(misCount).sort((a, b) => b[1] - a[1]),
		kpi: {
			students: ss.length,
			activeWeek: ss.filter((s) => Date.now() - (s.lastSeen ?? 0) < 7 * 864e5).length,
			completion: avg(perLesson.map((p) => p.done / Math.max(1, p.of))),
			firstTry: avg(runs.map((r) => r.firstTry ?? 0)),
			baseline: avg(withBase.map((s) => s.baseline)), now: avg(withBase.map((s) => s.now)),
			minutesPerStudent: avg(ss.map((s) => Object.values(s.runs).reduce((a, r) => a + (r.minutes ?? 0), 0))),
			savedHours: savedMin / 60, autoChecked, copies, notebooks,
			contactCoverage: ss.length ? contacted / ss.length : 0,
			needAttention: ss.filter((s) => flags(s).some((f) => !f.soft)).length,
			survey: avg(runs.map((r) => r.survey?.[0] ?? 0).filter(Boolean)),
			outOfSchool: ss.filter((s) => s.outOfSchool).length / Math.max(1, ss.length),
		},
	};
}

// Display names of skills and misconception tags: {skill: {id: name}, mis: {key: name}}. In the
// database they come from public.skills / public.misconceptions (scripts/build-db-seed.mjs); a
// misconception key there is "<lesson>:<tag>", since M1 of one lesson is not M1 of another.
let NAMES = null;
export async function names() {
	if (NAMES) return NAMES;
	if (DEMO) {
		const {SKILLS, MIS} = await demo();
		NAMES = {skill: Object.fromEntries(Object.values(SKILLS).flat()), mis: {...MIS}};
	} else {
		const c = await client();
		const [{data: sk}, {data: mi}] = await Promise.all([c.from('skills').select('lesson_id,id,name'), c.from('misconceptions').select('lesson_id,id,name')]);
		NAMES = {skill: Object.fromEntries((sk ?? []).map((x) => [x.id, x.name])), mis: Object.fromEntries((mi ?? []).map((x) => [`${x.lesson_id}:${x.id}`, x.name]))};
	}
	return NAMES;
}
export const misTag = (key) => String(key).split(':').pop();

export async function logContact(studentId, kind = 'talk', note = '') {
	if (DEMO) { const {DB} = await demo(); const s = DB.students.find((x) => x.id === studentId); if (s) s.lastContact = Date.now(); return; }
	const c = await client(); const t = teacherSession();
	await c.from('teacher_contacts').insert({teacher_id: t.id, student_id: studentId, kind, note});
}

// ── Investors / admin: one set of numbers for the whole system ─────────────
export async function impact() {
	const classes = await teacherClasses();
	const reps = await Promise.all(classes.map((c) => classReport(c.id)));
	const all = reps.flatMap((r) => r.students);
	const sum = (f) => reps.reduce((a, r) => a + f(r.kpi), 0);
	const avgW = (f) => sum((k) => f(k) * k.students) / Math.max(1, sum((k) => k.students));
	let weeks = [];
	if (DEMO) { const {DB} = await demo(); weeks = Array.from({length: DB.weeks}, (_, w) => DB.students.filter((s) => s.weeks[w] > 0).length / DB.students.length); }
	// "Very disappointed without it" (Sean Ellis): the share of "survey" pmf answers that are 0. Before
	// enough answers come in, the pilot's number (2026-11-30, Newton class).
	let pmf = 0.52, pmfN = 0;
	if (!DEMO) {
		const c = await client();
		const {data} = await c.from('events').select('payload').eq('type', 'survey').eq('payload->>q', 'pmf').limit(5000);
		pmfN = data?.length ?? 0;
		if (pmfN >= 10) pmf = data.filter((e) => +e.payload.a === 0).length / pmfN;
	}
	return {
		schools: 1, teachers: 1, classes: classes.length, students: all.length, lessons: LESSONS.length,
		wau: all.filter((s) => Date.now() - (s.lastSeen ?? 0) < 7 * 864e5).length,
		weeklyActive: weeks,
		retention4w: weeks.length >= 4 ? weeks.at(-1) / Math.max(0.01, weeks[0]) : null,
		completion: avgW((k) => k.completion), firstTry: avgW((k) => k.firstTry),
		baseline: avgW((k) => k.baseline), now: avgW((k) => k.now),
		minutesPerStudent: avgW((k) => k.minutesPerStudent), savedHours: sum((k) => k.savedHours),
		autoChecked: sum((k) => k.autoChecked), contactCoverage: avgW((k) => k.contactCoverage),
		survey: avgW((k) => k.survey), outOfSchool: avgW((k) => k.outOfSchool),
		pmf, pmfN,
	};
}

// ── S6 · Live class ────────────────────────────────────────────────────────
// startLive → {session, stop}; events arrive through onEvent({type, student, step, right, ms, mis, t}).
export async function startLive(classId, lessonId, onEvent) {
	if (DEMO) {
		const {simulateLive} = await demo();
		const sim = simulateLive(classId, lessonId, onEvent);
		return {session: {id: 'demo-live', classId, lessonId, startedAt: Date.now()}, steps: sim.steps, students: await classStudents(classId), stop: sim.stop};
	}
	const c = await client(); const t = teacherSession();
	const {data: session, error} = await c.from('live_sessions').insert({class_id: classId, lesson_id: lessonId, teacher_id: t.id}).select().single();
	if (error) throw error;
	const ch = c.channel(`live:${session.id}`)
		.on('postgres_changes', {event: 'INSERT', schema: 'public', table: 'events', filter: `class_id=eq.${classId}`}, ({new: e}) => onEvent({
			type: e.type, student: e.student_id, step: e.payload.step ?? 0, stepName: e.payload.stepName ?? e.type, right: e.payload.first ?? e.payload.right,
			ms: e.payload.ms, mis: e.payload.mis, t: Date.parse(e.t)}))
		.subscribe();
	// Every event carries step + stepName (feed-bridge.js); the columns are the shared PHASES.
	return {session, steps: null, students: await classStudents(classId), stop: async () => { await c.removeChannel(ch); await c.from('live_sessions').update({ended_at: new Date().toISOString()}).eq('id', session.id); }};
}
export async function intervene(sessionId, studentId, kind, body) {
	if (DEMO) return {ok: true};
	const c = await client(); const t = teacherSession();
	const {error} = await c.from('interventions').insert({session_id: sessionId, teacher_id: t.id, student_id: studentId, kind, body});
	if (error) throw error;
	if (kind === 'pause' || kind === 'resume') await c.from('live_sessions').update({paused: kind === 'pause'}).eq('id', sessionId);
	return {ok: true};
}
export {LIVE};
