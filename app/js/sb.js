// The one Supabase client of the site (screens and the lesson bridge share it, and its sign-in).
// The library is served from this site (vendor/), not from a CDN at run time.
import {SUPABASE_URL, SUPABASE_ANON_KEY} from './config.js';

let ready = null;
export function supa() {
	ready ??= (async () => {
		if (!window.supabase?.createClient) {
			await new Promise((res, rej) => {
				const s = document.createElement('script');
				s.src = new URL('./vendor/supabase-js-2.118.0.js', import.meta.url).href;
				s.onload = res; s.onerror = () => rej(new Error('server'));
				document.head.append(s);
			});
		}
		return window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
			db: {schema: 'api'},
			// What is sent while the page closes still arrives (up to the browser's limit for such calls).
			global: {fetch: (u, o = {}) => fetch(u, document.visibilityState === 'hidden' && String(o.body ?? '').length < 50000 ? {...o, keepalive: true} : o)},
			auth: {persistSession: true, autoRefreshToken: true, storageKey: 'ahub-auth'},
		});
	})();
	return ready;
}

// Call one api.* function. Throws the Postgres error (with .code) on failure.
export async function rpc(fn, args = {}) {
	const c = await supa();
	const {data, error} = await c.rpc(fn, args);
	if (error) throw Object.assign(new Error(error.message), {code: error.code});
	return data;
}

// A student device signs in anonymously once; the sign-in stays on the device.
// One sign-in at a time: two calls at once (class name + join) must not create two anonymous users.
let signing = null;
export function ensureSignedIn() {
	signing ??= (async () => {
		const c = await supa();
		const {data: {session}} = await c.auth.getSession();
		if (session) return session;
		const {data, error} = await c.auth.signInAnonymously();
		if (error) throw Object.assign(new Error('server'), {code: error.code});
		return data.session;
	})().finally(() => { signing = null; });
	return signing;
}

// A stable random id for this device (hashed on the server; never a fingerprint).
export function deviceId() {
	try {
		let d = localStorage.getItem('ahub:device');
		if (!d) { d = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem('ahub:device', d); }
		return d;
	} catch { return null; }
}

// The signed-in student of this device is still inside the class's open session (a live lesson, or
// the class's self-paced session). If it changed since, sign in to it again as the same student
// (no personal code on the same device). Returns the api.me() row, or null; ensureStudent.why says
// why not (need_pin, not_enrolled, bad_code...).
export async function ensureStudent(local) {
	ensureStudent.why = null;
	try {
		const now = (await rpc('me'))?.[0];
		if (now && (!local?.id || now.student_id === local.id)) return now;
		if (local?.key) { // open entry: the device's own key
			ensureStudent.why = await (await import('./open.js')).back(local);
			return ensureStudent.why === 'ok' ? (await rpc('me'))?.[0] ?? null : null;
		}
		if (!local?.code || !local?.id) { ensureStudent.why = 'no_code'; return null; }
		const r = (await rpc('join_student', {p_code: local.code, p_student_id: local.id, p_pin: null, p_device_id: deviceId()}))?.[0];
		if (r?.status !== 'ok') { ensureStudent.why = r?.status ?? 'server'; return null; }
		return (await rpc('me'))?.[0] ?? null;
	} catch { ensureStudent.why = 'server'; return null; }
}
