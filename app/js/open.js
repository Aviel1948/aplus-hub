// Open entry: a name and a grade, no code. The device makes a random key for each pupil (the server keeps only its hash);
// with the key the pupil comes back as the same person. If the server does not answer, the pupil is let in at once and is
// registered later: nothing here may ever stop a pupil from learning. Server: supabase/proposals/open-entry.sql.
import {rpc, ensureSignedIn, ensureStudent, deviceId} from './sb.js';
const ME = 'ahub:student', PPL = 'ahub:people', get = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
export const NAME = /^[A-Za-z\u00C0-\u024F\u0400-\u04FF\u05D0-\u05EA\u0600-\u06FF][A-Za-z\u00C0-\u024F\u0400-\u04FF\u05D0-\u05EA\u0600-\u06FF '\u2019\u05F3"\u05F4.\u05BE-]*$/;
export const tidy = (t) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, 30);
export const people = () => get(PPL) ?? []; // everyone who entered on this device
const keep = (m) => { set(ME, m); set(PPL, [m, ...people().filter((x) => x.key !== m.key)].slice(0, 60)); return m; };
export const device = () => (!matchMedia('(pointer:coarse)').matches ? 'computer' : Math.min(screen.width, screen.height) < 600 ? 'phone' : 'tablet');
export async function enter(m, mode = 'ask', pin = null) {
	await ensureSignedIn();
	return rpc('open_enter', {p_grade: m.grade, p_first: m.first, p_last: m.last, p_key: m.key, p_school: m.school || null, p_device_id: deviceId(), p_device: device(), p_mode: mode, p_pin: pin});
}
const soon = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms))]);
// A new pupil on this device. → {ok} or {ask: 'pics'|'digits'} (this name already has a secret) or {bad}
export async function register(m, mode = 'ask', pin = null) {
	m = {open: true, key: [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join(''), ...m};
	let r = null; try { r = await soon(enter(m, mode, pin), 7000); } catch {}
	if (r?.status === 'same_name') return {ask: r.kind, m}; if (r?.status === 'bad_pin' || r?.status === 'locked') return {bad: r.status, ask: r.kind, m}; if (r?.status === 'bad_name') return {bad: 'bad_name', m};
	if (r?.status === 'ok') { keep({...m, first: r.first, last: r.last, name: r.first, id: r.student_id, classTitle: r.class_title, pending: false}); return {ok: true}; }
	keep({...m, name: m.first, id: null, classTitle: '', pending: true}); return {ok: true, later: true};
}
// The same pupil again: on a new day, after the class session changed, or the first time the server answers.
export async function back(m) {
	const r = await enter(m, m.pending ? 'new' : 'ask');
	if (r?.status === 'ok') { const n = {...m, id: r.student_id, classTitle: r.class_title, pending: false}; if (get(ME)?.key === m.key) set(ME, n); set(PPL, people().map((x) => (x.key === m.key ? n : x))); Object.assign(m, n); }
	return r?.status ?? 'server';
}
export const choose = (m) => { keep(m); return m; };
export async function leave() { try { localStorage.removeItem(ME); localStorage.removeItem('hero-drawn'); } catch {} await soon(rpc('open_leave'), 3000).catch(() => {}); }
export const secretForMe = async (m) => { if (!(await ensureStudent(m))) throw new Error('server'); return rpc('my_secret'); };

// Work that did not leave the device (no connection, or the page was closed): sent when the pupil is back on the student screen.
const PEND = /^ahub:feed-pending:([a-z0-9-]+):([0-9a-f]{32})$/;
export async function sendLeft() {
	const W = Object.keys(localStorage).map((k) => PEND.exec(k)).filter((x) => x && get(x[0])?.length), now = get(ME); let moved = false;
	for (const [k, lesson, key] of W) {
		const m = people().find((x) => x.key === key); if (!m) continue;
		try {
			if (!(await ensureStudent(m))) continue; if (key !== now?.key) moved = true;
			const id = await rpc('start_attempt', {p_lesson_id: lesson}); let q = get(k) ?? [];
			while (q.length) { await rpc('emit_events', {p_attempt_id: id, p_events: q.slice(0, 50)}); q = q.slice(50); set(k, q); }
			localStorage.removeItem(k);
		} catch {}
	}
	if (moved && now?.open && get(ME)?.key === now.key) await ensureStudent(now);
}
