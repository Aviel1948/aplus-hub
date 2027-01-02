// The pupil's hero (who, what it wears, its colour) follows the pupil to every device. The game pages keep a
// working copy on the device (key hero-drawn); this file brings it from the server at sign-in and sends every change.
import {DEMO, me} from './api.js';
import {demoStore} from './demo-store.js';
import {rpc} from './sb.js';
const KEY = 'hero-drawn', HEROES = ['icemage', 'knight', 'archer', 'pirate'];
const ok = (k) => k && typeof k === 'object' && HEROES.includes(k.hero);
export async function pullLook() {
	const m = me(); if (!m) return null; let k = null;
	try { k = DEMO ? demoStore().looks?.[m.id] : await rpc('my_look'); } catch { return null; } // offline, or the server does not know looks yet
	try { ok(k) ? localStorage.setItem(KEY, JSON.stringify(k)) : localStorage.removeItem(KEY); } catch {}
	return ok(k) ? k : null;
}
let t = 0;
export function pushLook(k) {
	const m = me(); if (!m || !ok(k)) return; clearTimeout(t);
	const go = () => (DEMO ? demoStore((d) => { (d.looks ??= {})[m.id] = k; }) : rpc('set_look', {p_look: k}).catch(() => {}));
	if (DEMO) go(); else t = setTimeout(go, 500);
}
