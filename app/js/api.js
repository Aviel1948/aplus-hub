// The one data layer of the app. Every screen calls only these functions.
// Two backends with the same answers: demo (app/js/demo.js) and Supabase. The server side is the
// A-Hub database: only api.* functions are exposed, and the server computes every number (pluses,
// stars, first try, guesses, minutes). Which backend: app/js/config.js.
import {SUPABASE_URL, TEACHER_EMAIL_DOMAIN} from './config.js';
import {LESSONS, CLASSES as CLASS_LIST} from './lessons-data.js';
import {rankOf, nextRank, WEEK, SAVED_MIN, LIVE, PHASES, placeName} from './model.js';
import {supa, rpc, ensureSignedIn, ensureStudent, deviceId} from './sb.js';
import {demoStore} from './demo-store.js';
import {randomSecret, kindOf} from './secret.js';

export const DEMO = !SUPABASE_URL;
const client = supa;
const demo = () => import('./demo.js');

// The screens name classes by their short id (h-mada); the database by a uuid. The two meet on the
// class title (lessons-data.js CLASSES = the classes table of the school).
const normTitle = (t) => String(t ?? '').replace(/[׳']/g, '׳').replace(/[״"]/g, '״').replace(/\s+/g, ' ').trim();
const slugOf = (title, uuid) => CLASS_LIST.find((c) => normTitle(c.title) === normTitle(title))?.id ?? uuid;
let CLASS_ROWS = null; // slug → {uuid, title, code, session}
async function classRows(fresh = false) {
	if (CLASS_ROWS && !fresh) return CLASS_ROWS;
	const rows = await rpc('class_codes');
	CLASS_ROWS = new Map((rows ?? []).map((r) => [slugOf(r.name, r.class_id), {uuid: r.class_id, title: r.name, grade: r.grade, code: r.join_code, session: r.open_session}]));
	return CLASS_ROWS;
}
const classUuid = async (id) => (await classRows()).get(id)?.uuid ?? id;

// ── Local session (this device) ───────────────────────────────────────────
const ME = 'ahub:student', TEACH = 'ahub:teacher-session';
export const me = () => { try { return JSON.parse(localStorage.getItem(ME)); } catch { return null; } };
const setMe = (s) => { localStorage.setItem(ME, JSON.stringify(s)); localStorage.setItem('ahub:nick', s.name); };
export const teacherSession = () => { try { return JSON.parse(sessionStorage.getItem(TEACH) ?? localStorage.getItem(TEACH)); } catch { return null; } };
// Signing out forgets everything of this pupil on the device (the next one on a shared tablet starts clean), and the device's sign-in to the server.
export async function logout() {
	if (!DEMO && me()?.key) { await (await import('./open.js')).leave(); return; } // open entry: the device stays signed in, so many pupils on one tablet do not use up the sign-in limit
	for (const k of [ME, TEACH, 'ahub:nick', 'ahub:avatar', 'hero-drawn', 'ahub:feed']) localStorage.removeItem(k);
	sessionStorage.removeItem(TEACH);
	if (!DEMO) try { await (await client()).auth.signOut({scope: 'local'}); } catch {}
}
// The secret of a demo pupil (pictures up to grade 7, digits from grade 8), kept in this browser.
const demoSecret = (s) => { const pin = randomSecret(s.classId.startsWith('z-') ? 'pics' : 'digits'); demoStore((d) => { (d.pins ??= {})[s.id] = pin; }); s.pin = pin; return pin; };
const need = (kind) => Object.assign(new Error('need_pin'), {kind: kind === 'pics' ? 'pics' : 'digits'});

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
	await ensureSignedIn();
	let row;
	try { row = (await rpc('join_by_name', {p_code: code, p_name: name, p_pin: pin || null, p_device_id: deviceId()}))?.[0]; }
	catch { throw new Error('server'); }
	if (row?.status !== 'ok') throw new Error(row?.status ?? 'server');
	// fullName and code stay on this device only, to sign in again to the class's next lesson.
	setMe({id: row.student_id, name: row.display_label, fullName: name, code, classId: slugOf(row.class_title, row.class_id), classUuid: row.class_id, classTitle: row.class_title});
	return {student: me(), pin: row.pin};
}

// The roster sign-in (S2): the class code gives the class's names; the student picks theirs.
// Errors: bad_code · locked · server. Success → {title, names: [{id, label}]} (names may be empty).
export async function rosterByCode(code) {
	code = code.trim().toUpperCase();
	if (DEMO) {
		const {DB} = await demo();
		const cls = DB.classes.find((c) => c.code === code);
		if (!cls) throw new Error('bad_code');
		return {title: cls.title, names: DB.students.filter((s) => s.classId === cls.id).map((s) => ({id: s.id, label: s.name})).sort((a, b) => a.label.localeCompare(b.label, 'he'))};
	}
	await ensureSignedIn();
	let rows, title;
	try { [rows, title] = await Promise.all([rpc('join_roster', {p_code: code}), rpc('class_title_by_code', {p_code: code}).catch(() => null)]); }
	catch (e) { throw new Error(e.code === 'P0001' ? 'locked' : 'server'); }
	if (!title && !rows?.length) throw new Error('bad_code');
	return {title, names: (rows ?? []).map((r) => ({id: r.student_id, label: r.label}))};
}

// Sign in as the picked name. Errors: need_pin · bad_pin · locked · not_enrolled · bad_code · server.
// Success → {student, pin|null}: pin is the new personal code, only on the first sign-in.
export async function joinStudent(code, studentId, pin = null) {
	code = code.trim().toUpperCase();
	if (DEMO) {
		const {DB} = await demo();
		const cls = DB.classes.find((c) => c.code === code);
		const s = DB.students.find((x) => x.id === studentId && x.classId === cls?.id);
		if (!s) throw new Error('not_enrolled');
		const seen = me()?.id === s.id;
		if (!seen && s.pin && pin === null) throw need(kindOf(s.pin));
		if (!seen && s.pin && pin !== s.pin) throw new Error('bad_pin');
		const fresh = !s.pin; if (fresh) demoSecret(s);
		setMe({id: s.id, name: s.name, code, classId: cls.id, classTitle: cls.title});
		return {student: me(), pin: fresh ? s.pin : null};
	}
	await ensureSignedIn();
	let row;
	try { row = (await rpc('join_student', {p_code: code, p_student_id: studentId, p_pin: pin || 'new', p_device_id: deviceId()}))?.[0]; }
	catch { throw new Error('server'); }
	if (row?.status === 'need_pin') throw need(row.pin); // the server says which kind: pictures or digits
	if (row?.status !== 'ok') throw new Error(row?.status ?? 'server');
	// The class code stays on this device only, to sign in again to the class's next lesson.
	setMe({id: row.student_id, name: row.display_label, code, classId: slugOf(row.class_title, row.class_id), classUuid: row.class_id, classTitle: row.class_title});
	return {student: me(), pin: row.pin};
}

// A student whose name is not on the class list adds it (first and last name) and signs in with it.
// Errors: bad_code · bad_name · too_many · locked · server. A name already on the list signs in as that student.
export async function joinNewStudent(code, first, last) {
	code = code.trim().toUpperCase();
	if (DEMO) {
		const {DB} = await demo();
		const cls = DB.classes.find((c) => c.code === code);
		if (!cls) throw new Error('bad_code');
		const name = `${first.trim()} ${last.trim()}`;
		let s = DB.students.find((x) => x.classId === cls.id && x.name === name);
		if (!s) { s = {id: 'new-' + Date.now(), name, classId: cls.id}; demoStore((d) => { (d.added ??= []).push({...s}); }); DB.students.push(s); }
		return joinStudent(code, s.id);
	}
	await ensureSignedIn();
	let row;
	try { row = (await rpc('join_new_student', {p_code: code, p_first: first, p_last: last, p_device_id: deviceId()}))?.[0]; }
	catch { throw new Error('server'); }
	if (row?.status === 'exists' || row?.status === 'need_pin') return joinStudent(code, row.student_id).catch((e) => { throw Object.assign(e, {id: row.student_id}); });
	if (row?.status !== 'ok') throw new Error(row?.status ?? 'server');
	setMe({id: row.student_id, name: row.display_label, code, classId: slugOf(row.class_title, row.class_id), classUuid: row.class_id, classTitle: row.class_title});
	return {student: me(), pin: row.pin};
}

// ── The class roster (teacher) ─────────────────────────────────────────────
// Lines "first last" or "first last (nickname)" → students. Returns {added, skipped}.
export function parseRoster(text) {
	const out = [], bad = [];
	for (const raw of String(text ?? '').split(/\r?\n|,|;|\t/)) {
		const line = raw.replace(/^\s*\d+[.)]?\s*/, '').replace(/\s+/g, ' ').trim();
		if (!line) continue;
		const m = /^(.*?)\s*\(([^)]{1,20})\)\s*$/.exec(line);
		const name = (m ? m[1] : line).trim(), nick = m ? m[2].trim() : '';
		const sp = name.indexOf(' ');
		if (sp < 1 || name.length > 80) { bad.push(line); continue; }
		out.push({first: name.slice(0, sp), last: name.slice(sp + 1), ...(nick ? {nick} : {})});
	}
	return {students: out, bad};
}
export async function classRoster(classId) {
	if (DEMO) { const {DB} = await demo(); return DB.students.filter((s) => s.classId === classId).map((s) => ({id: s.id, first: s.name.split(' ')[0], last: s.name.split(' ').slice(1).join(' '), nick: null, label: s.name, hasPin: !!s.pin})); }
	const rows = await rpc('class_roster', {p_class_id: await classUuid(classId)});
	return (rows ?? []).map((r) => ({id: r.student_id, first: r.first_name, last: r.last_name === '-' ? '' : r.last_name, nick: r.nickname, label: r.display_label, hasPin: r.has_pin, selfAdded: !!r.self_added}));
}
export async function addStudents(classId, students) {
	if (DEMO) return {added: students.length};
	const p_class_id = await classUuid(classId);
	let added = 0;
	for (let i = 0; i < students.length; i += 60) added += ((await rpc('add_students', {p_class_id, p_students: students.slice(i, i + 60)})) ?? []).length;
	return {added};
}
export async function removeStudent(classId, studentId) {
	if (DEMO) return true;
	await rpc('enroll_student', {p_class_id: await classUuid(classId), p_student_id: studentId, p_active: false});
	return true;
}

export async function classTitleByCode(code) {
	if (DEMO) { const {DB} = await demo(); return DB.classes.find((c) => c.code === code)?.title ?? null; }
	await ensureSignedIn();
	return (await rpc('class_title_by_code', {p_code: code})) ?? null;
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
		if (!(await ensureStudent(m))) return null; // the class has no open lesson now: sign in again
		const H = await rpc('student_home');
		const runs = Object.fromEntries((H.lessons ?? []).map((l) => [l.lesson_id, {done: l.done, stars: l.stars ?? 0, plus: l.plus ?? 0}]));
		s = {id: H.student.id, name: H.student.label, classId: m.classId, avatar: H.student.avatar?.hero ? H.student.avatar : null, runs,
			plus: H.plus ?? 0, collection: H.collection ?? 0, badges: H.badges ?? 0, weeks: [H.week_days ?? 0]};
		mission = H.mission ? {...H.mission, now: H.mission.now ?? 0} : null;
		const ids = new Set((H.lessons ?? []).map((l) => l.lesson_id));
		classLessons = LESSONS.filter((l) => ids.has(l.id));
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
	await rpc('set_avatar', {p_hero: avatar.hero, p_frame: avatar.frame ?? 'night'});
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
		const email = username.includes('@') ? username : `${username}@${TEACHER_EMAIL_DOMAIN}`;
		const {data, error} = await c.auth.signInWithPassword({email, password});
		if (error) throw new Error('bad_login');
		const row = (await rpc('my_staff').catch(() => []))?.[0];
		if (!row) { await c.auth.signOut(); throw new Error('not_teacher'); }
		t = {id: data.user.id, name: row.display_name, school: row.school_name, schoolId: row.school_id, admin: !!row.can_manage};
		localStorage.removeItem(ME); // a teacher's browser is not a student's
	}
	(remember ? localStorage : sessionStorage).setItem(TEACH, JSON.stringify(t));
	return t;
}

// ── S5 · Teacher area ──────────────────────────────────────────────────────
async function classStudents(classId) {
	if (DEMO) { const {DB} = await demo(); return DB.students.filter((s) => s.classId === classId); }
	const R = await rpc('class_report', {p_class_id: await classUuid(classId)});
	return (R.students ?? []).map((s) => {
		const byLesson = {};
		for (const r of s.runs ?? []) {
			const x = {done: !!r.finished_at, stars: r.stars ?? 0, plus: r.plus ?? 0, entry: r.entry, firstTry: r.asked ? r.first_try / r.asked : 0, asked: r.asked ?? 0,
				help: r.help ?? 0, rapid: r.rapid ?? 0, track: r.track, copies: r.copies ?? 0, final: !!r.final, self: r.self, minutes: r.minutes ?? 0,
				date: Date.parse(r.started_at), survey: r.pmf == null ? undefined : [r.pmf]};
			if (!byLesson[r.lesson] || x.plus > byLesson[r.lesson].plus || (x.done && !byLesson[r.lesson].done)) byLesson[r.lesson] = x;
		}
		const entries = (s.runs ?? []).filter((r) => r.entry != null).sort((a, b) => Date.parse(a.started_at) - Date.parse(b.started_at));
		return {id: s.id, classId, name: s.label, avatar: s.avatar, plus: s.plus ?? 0, runs: byLesson,
			skills: Object.fromEntries((s.skills ?? []).map((k) => [k.skill, +k.p])),
			mis: Object.fromEntries((s.mis ?? []).map((m) => [`${m.lesson}:${m.mis}`, {hits: m.hits, beaten: m.beaten}])), // M1 of one lesson is not M1 of another
			lastSeen: Date.parse(s.last_seen) || 0, lastContact: Date.parse(s.last_contact) || null, hasPin: s.has_pin,
			baseline: entries[0]?.entry ?? null, now: entries.at(-1)?.entry ?? null, weeks: [], collection: 0, badges: 0};
	});
}

export async function teacherClasses() {
	let classes;
	if (DEMO) { const {DB} = await demo(); classes = DB.classes; }
	else classes = [...(await classRows(true)).entries()].map(([id, x]) => ({id, title: x.title, code: x.code, year: 'תשפ״ז', live: x.session}));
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
	const lessons = await classLessons(classId);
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
		const N = await rpc('lesson_names', {p_lessons: null}).catch(() => null);
		NAMES = {skill: N?.skill ?? {}, mis: N?.mis ?? {}};
	}
	return NAMES;
}
export const misTag = (key) => String(key).split(':').pop();

export async function logContact(studentId, kind = 'talk', note = '') {
	if (DEMO) { const {DB} = await demo(); const s = DB.students.find((x) => x.id === studentId); if (s) s.lastContact = Date.now(); return; }
	await rpc('log_contact', {p_student_id: studentId, p_kind: ['talk', 'message', 'call', 'meeting'].includes(kind) ? kind : 'talk', p_note: note || null});
}

// The lessons opened to a class: in the demo from lessons-data.js, with the server from its assignments.
export async function classLessons(classId) {
	if (DEMO) return LESSONS.filter((l) => l.classes.includes(classId));
	const R = await rpc('class_report', {p_class_id: await classUuid(classId)}).catch(() => null);
	const ids = new Set((R?.lessons ?? []).map((l) => l.lesson_id));
	return LESSONS.filter((l) => ids.has(l.id));
}

// Every lesson the teacher can give this class, with whether the class has it (the lesson library order).
export async function lessonChoices(classId) {
	if (DEMO) return LESSONS.map((l) => ({...l, assigned: l.classes.includes(classId)}));
	const rows = await rpc('class_lessons', {p_class_id: await classUuid(classId)});
	const on = new Map((rows ?? []).map((r) => [r.lesson_id, r.assigned]));
	return LESSONS.filter((l) => on.has(l.id)).map((l) => ({...l, assigned: on.get(l.id)}));
}
export async function setLessonAssigned(classId, lessonId, on) {
	if (DEMO) { const l = LESSONS.find((x) => x.id === lessonId); l.classes = on ? [...new Set([...l.classes, classId])] : l.classes.filter((c) => c !== classId); return true; }
	const p_class_id = await classUuid(classId);
	if (on) await rpc('assign_lesson', {p_class_id, p_lesson_id: lessonId, p_due_at: null});
	else await rpc('unassign_lesson', {p_class_id, p_lesson_id: lessonId});
	return true;
}
// Who submitted a lesson: the teacher's mark at the end of the lesson (a submission is worth 100).
const MARKS_DEMO = new Map();
export async function lessonMarks(classId, lessonId) {
	if (DEMO) return new Map([...MARKS_DEMO].filter(([k]) => k.startsWith(`${classId}|${lessonId}|`)).map(([k, v]) => [k.split('|')[2], v]));
	const rows = await rpc('class_marks', {p_class_id: await classUuid(classId), p_lesson_id: lessonId});
	return new Map((rows ?? []).map((r) => [r.student_id, !!r.submitted]));
}
export async function setLessonMark(classId, studentId, lessonId, submitted) {
	if (DEMO) { MARKS_DEMO.set(`${classId}|${lessonId}|${studentId}`, submitted); return true; }
	await rpc('set_mark', {p_class_id: await classUuid(classId), p_student_id: studentId, p_lesson_id: lessonId, p_submitted: !!submitted});
	return true;
}
// The school's name (school admin). The stored teacher session shows the new name too.
export async function renameSchool(name) {
	const t = teacherSession();
	if (DEMO || !t) return name;
	t.schoolId ??= (await rpc('my_staff'))?.[0]?.school_id; // sessions saved before this version
	await rpc('rename_school', {p_school_id: t.schoolId, p_name: name});
	t.school = name.trim().replace(/\s+/g, ' ');
	for (const st of [localStorage, sessionStorage]) if (st.getItem(TEACH)) st.setItem(TEACH, JSON.stringify(t));
	return t.school;
}

// A shared class goal for the coming week (no names, no ranking).
export async function setMission(classId, metric, target) {
	if (DEMO) return {ok: true};
	const ends = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
	const title = {stars: `${target} כוכבים השבוע`, plus: `${target} פלוסים השבוע`, lessons: `${target} לומדות השבוע`}[metric] ?? `${target}`;
	await rpc('set_class_mission', {p_class_id: await classUuid(classId), p_title: title, p_metric: metric, p_target: +target, p_ends_on: ends});
	return {ok: true};
}

// A new personal code for a student who forgot theirs (the old one stops working).
export async function resetPin(studentId) {
	if (DEMO) { const {DB} = await demo(); return demoSecret(DB.students.find((x) => x.id === studentId)); }
	return rpc('reset_student_pin', {p_student_id: studentId});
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
		const answers = all.flatMap((s) => Object.values(s.runs ?? {}).map((r) => r.survey?.[0]).filter((a) => a != null));
		pmfN = answers.length;
		if (pmfN >= 10) pmf = answers.filter((a) => +a === 0).length / pmfN;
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
	const c = await client();
	const row = (await classRows(true)).get(classId);
	if (!row) throw new Error('no class');
	// One open lesson per class: join the open one (students stay signed in), or open a new one.
	let sid = row.session;
	if (!sid) sid = (await rpc('start_class_session', {p_class_id: row.uuid, p_minutes: 120}))?.[0]?.class_session_id;
	// A lesson picked for a live class is assigned to it, so the students' work is saved.
	await rpc('assign_lesson', {p_class_id: row.uuid, p_lesson_id: lessonId, p_due_at: null}).catch(() => {});
	await rpc('set_session_lesson', {p_class_session_id: sid, p_lesson_id: lessonId});
	await c.realtime.setAuth();
	// The server sends one state per student after every event (live.send_state); the screen wants
	// events, so each change of the counters becomes one event. A student in another lesson is shown
	// as such (their counters on the server are for the lesson they are in now).
	const prev = new Map();
	const emitFrom = (x) => {
		const other = x.lesson && x.lesson !== lessonId;
		const p0 = prev.get(x.student_id);
		if (p0 && Date.parse(p0.at) > Date.parse(x.at)) return; // an older state (the snapshot after a newer broadcast)
		const p = p0 && p0.lesson === x.lesson ? p0 : {correct: 0, wrong: 0, helps: 0};
		prev.set(x.student_id, x);
		const step = x.status === 'done' ? PHASES.length - 1 : x.phase ?? 0;
		const base = {student: x.student_id, name: x.label, avatar: x.avatar, lesson: x.lesson ?? null, other: !!other, step, place: x.place ?? null,
			stepName: placeName(x.place) ?? PHASES[step], t: Date.parse(x.at) || Date.now()};
		if (other) return onEvent({...base, type: 'progress'});
		let n = 0;
		for (let i = p.correct; i < x.correct; i++, n++) onEvent({...base, type: 'practice', right: true});
		for (let i = p.wrong; i < x.wrong; i++, n++) onEvent({...base, type: 'practice', right: false, ms: x.status === 'guess' ? 0 : undefined});
		if (x.helps > p.helps) { onEvent({...base, type: 'help'}); n++; }
		if (!n) onEvent({...base, type: 'progress'});
	};
	const ch = c.channel(`session:${sid}:teacher`, {config: {private: true}})
		.on('broadcast', {event: 'state'}, ({payload}) => emitFrom(payload))
		.on('broadcast', {event: 'alert'}, ({payload: a}) => { if (a.kind === 'misconception') onEvent({type: 'mis', student: a.student_id, mis: a.detail, t: Date.now()}); })
		.subscribe();
	// What is already there: students who were working before the screen opened (or before a reload).
	const snap = await rpc('live_snapshot', {p_class_session_id: sid}).catch(() => null);
	const students = await classStudents(classId);
	const replay = () => { for (const x of snap?.students ?? []) emitFrom(x); };
	return {session: {id: sid, classId, lessonId, startedAt: Date.now()}, steps: null, students, paused: !!snap?.paused, replay,
		// Switching to another lesson keeps the same session (the students stay signed in).
		switchLesson: async (id) => { await rpc('assign_lesson', {p_class_id: row.uuid, p_lesson_id: id, p_due_at: null}).catch(() => {}); await rpc('set_session_lesson', {p_class_session_id: sid, p_lesson_id: id}); },
		stop: async () => { await c.removeChannel(ch); await rpc('end_class_session', {p_class_session_id: sid}).catch(() => {}); }};
}
// The class game (lessons with a quest): the session's crystals, players and recent moves, and every
// move as it happens (the league channel, which staff may listen on).
export async function questWatch(sessionId, onMove) {
	if (DEMO || !sessionId) return null;
	const c = await client();
	const ch = c.channel(`session:${sessionId}:league`, {config: {private: true}}).on('broadcast', {event: 'quest'}, ({payload}) => onMove(payload)).subscribe();
	return {load: () => rpc('quest_session', {p_class_session_id: sessionId}).catch(() => null), stop: () => c.removeChannel(ch)};
}
export async function intervene(sessionId, studentId, kind, body) {
	if (DEMO) return {ok: true};
	await rpc('teacher_action', {p_class_session_id: sessionId, p_kind: kind, p_message: body ? String(body).slice(0, 200) : null, p_student_id: studentId ?? null});
	return {ok: true};
}
export {LIVE};
// Whole-class quiz (live session): the teacher starts it, reveals each answer, moves on, and ends it.
// The server keeps the key, the timer and the score; quizStatus is polled by the teacher's screen.
export const quiz = {
	start: (sessionId, lessonId, seconds = 20) => rpc('quiz_start', {p_class_session_id: sessionId, p_lesson_id: lessonId ?? null, p_seconds: seconds}),
	status: (quizId) => rpc('quiz_status', {p_quiz_id: quizId}),
	reveal: (quizId) => rpc('quiz_reveal', {p_quiz_id: quizId}),
	next: (quizId) => rpc('quiz_next', {p_quiz_id: quizId}),
	end: (quizId) => rpc('quiz_end', {p_quiz_id: quizId}),
	openFor: (sessionId) => rpc('quiz_open_for', {p_class_session_id: sessionId}),
};

// ── The data area (app/admin/data/) ────────────────────────────────────────
export const usageReport = () => rpc('usage_report');
export const usageEvents = (after) => rpc('usage_events', {p_after: after});
export const hidePupil = (classUuid, id) => rpc('enroll_student', {p_class_id: classUuid, p_student_id: id, p_active: false});
