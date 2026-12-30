// Small helpers shared by the app screens.
import {DEMO} from './api.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
export const pct = (x) => `${Math.round((x ?? 0) * 100)}%`;
export const n1 = (x) => (x ?? 0).toFixed(1);
export const ago = (t) => {
	if (!t) return 'אף פעם';
	const d = Math.floor((Date.now() - t) / 864e5);
	return d <= 0 ? 'היום' : d === 1 ? 'אתמול' : `לפני ${d} ימים`;
};
// base = the path from this page to app/ ('' | '../' | '../../').
export function header(base, right = '') {
	const h = document.createElement('header');
	h.className = 'top';
	const light = document.documentElement.classList.contains('light'); // the light screens carry the dark logo
	h.innerHTML = `<a href="${base}"><img class="logo" src="${base}img/logo-${light ? 'print' : 'white'}.svg" alt="A⁺-Hub"><img class="logo-print" src="${base}img/logo-print.svg" alt=""></a><div class="who">${right}</div>`;
	document.body.prepend(h);
	brandFooter();
	if (DEMO) { const d = document.createElement('div'); d.className = 'demo'; d.textContent = 'נתוני הדגמה · עוד לא מחובר לשרת'; document.body.append(d); }
	return h;
}
// Every page carries the copyright line (on paper too: app.css repeats it at the foot of each printed page).
export function brandFooter() {
	if (document.querySelector('.site-foot')) return;
	const f = document.createElement('footer'); f.className = 'site-foot';
	f.textContent = `© ${new Date().getFullYear()} A⁺-Hub – המרכז למתמטיקה ופיזיקה · כל הזכויות שמורות`;
	document.body.append(f);
}
export const bar = (x, cls = '') => `<div class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, (x ?? 0) * 100))}%"></i></div>`;
