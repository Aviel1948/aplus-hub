// Whole-class quiz: the teacher stops the lesson, every student answers the same question on their
// phone, the class sees the right answer and the top five, and after the last question the podium.
// The server holds the key and the score; this file only shows what it sends and posts one option.
// Payloads come from the broadcast 'quiz' on session:<id>:control and from rpc('quiz_state').
import {rpc} from './sb.js';

const COLORS = ['#ff6b8b', '#4aa8ff', '#ffc94a', '#5ee0c0'];
const SHAPES = ['▲', '◆', '●', '■'];
const CSS = `
.cq{position:fixed;inset:0;z-index:2147483600;display:grid;place-items:center;padding:16px;background:rgba(6,12,30,.96);color:#eef3ff;font-family:Heebo,system-ui,sans-serif;direction:rtl}
.cq-card{width:min(560px,100%);display:grid;gap:14px;text-align:center}
.cq-k{font-size:.9rem;opacity:.8;display:flex;justify-content:space-between;gap:8px}
.cq-q{font-size:1.35rem;font-weight:800;line-height:1.35;unicode-bidi:plaintext}
.cq-t{height:8px;border-radius:8px;background:rgba(255,255,255,.12);overflow:hidden}.cq-t i{display:block;height:100%;background:#5ee0c0;transition:width .25s linear}
.cq-o{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.cq-o button{font:inherit;font-size:1.05rem;font-weight:800;color:#0b1030;border:0;border-radius:16px;padding:18px 10px;min-height:76px;cursor:pointer;display:flex;gap:8px;align-items:center;justify-content:center;unicode-bidi:plaintext}
.cq-o button[disabled]{opacity:.35}.cq-o button.me{opacity:1;outline:4px solid #fff}
.cq-o button.ok{opacity:1;outline:4px solid #5ee0c0}.cq-o button .n{font-size:.85rem;opacity:.75}
.cq-big{font-size:2rem;font-weight:900}.cq-why{opacity:.9;unicode-bidi:plaintext}
.cq-list{display:grid;gap:6px;text-align:start}.cq-list div{display:flex;justify-content:space-between;padding:8px 12px;border-radius:12px;background:rgba(255,255,255,.08)}
.cq-pod{display:flex;gap:10px;justify-content:center;align-items:end}.cq-pod div{display:grid;gap:4px;padding:10px;border-radius:14px 14px 4px 4px;background:rgba(255,255,255,.1);min-width:88px}
.cq-pod div:nth-child(2){min-height:130px;background:rgba(255,201,74,.25)}.cq-pod div:nth-child(1){min-height:100px}.cq-pod div:nth-child(3){min-height:80px}`;

let ov = null, cur = null, chosen = null, timer = 0, skew = 0, endT = 0, done = null, poll = 0;
// Latin, numbers and formulas inside Hebrew are isolated left-to-right, so "30 C" and "0.5 A" never flip.
const rich = (s) => esc(s).replace(/([A-Za-z0-9ρ·⁻¹²³⁴⁵⁶⁷⁸⁹⁰][A-Za-z0-9ρ .,=+\-×·/()⁻¹²³⁴⁵⁶⁷⁸⁹⁰%]*[A-Za-z0-9ρ⁻¹²³⁴⁵⁶⁷⁸⁹⁰%)]|[0-9A-Za-z])/g, (m) => `<bdi dir="ltr">${m}</bdi>`);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[ch]));

function open() {
	if (ov) return ov;
	if (!document.getElementById('cq-css')) document.head.append(Object.assign(document.createElement('style'), {id: 'cq-css', textContent: CSS}));
	ov = Object.assign(document.createElement('div'), {className: 'cq'});
	ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'חידון כיתתי');
	document.body.append(ov);
	// a missed broadcast never strands anyone: while the quiz is open, ask the server every 4 seconds
	clearInterval(poll); poll = setInterval(() => sync(), 4000);
	// the lesson waits: media stops while the class plays together, and starts again after
	document.querySelectorAll('video,audio').forEach((m) => { if (!m.paused) { m.dataset.cqPaused = '1'; m.pause(); } });
	try { window.speechSynthesis?.cancel(); } catch {}
	window.dispatchEvent(new CustomEvent('ahub:quiz', {detail: {open: true}}));
	return ov;
}
function close() {
	clearInterval(timer); clearTimeout(endT); endT = 0; clearInterval(poll);
	if (!ov) return;
	ov.remove(); ov = null; cur = null; chosen = null;
	document.querySelectorAll('[data-cq-paused]').forEach((m) => { delete m.dataset.cqPaused; m.play?.().catch(() => {}); });
	window.dispatchEvent(new CustomEvent('ahub:quiz', {detail: {open: false}}));
}
const head = (p) => `<div class="cq-k"><span>🏆 חידון כיתתי</span><span>שאלה ${p.n + 1} מתוך ${p.total}</span></div>`;
const me = (p) => p.me ? `<p style="margin:0">הניקוד שלך: <b>${p.me.total}</b> · מקום <b>${p.me.rank}</b></p>` : '';
const list = (rows) => (rows || []).map((r, i) => `<div><span>${i + 1}. ${esc(r.label)}</span><b>${r.points}</b></div>`).join('');

function question(p) {
	const key = `${p.quiz}:${p.n}`;
	if (cur !== key) { cur = key; chosen = p.mine ?? null; }
	if (p.mine != null) chosen = p.mine;
	skew = p.now ? Date.parse(p.now) - Date.now() : 0;
	const o = open();
	o.innerHTML = `<div class="cq-card">${head(p)}<div class="cq-q">${rich(p.q)}</div><div class="cq-t"><i></i></div>
		<div class="cq-o">${p.options.map((t, i) => `<button type="button" data-i="${i}" style="background:${COLORS[i]}"><span>${SHAPES[i]}</span><span>${rich(t)}</span></button>`).join('')}</div>
		<p class="cq-s" style="margin:0;opacity:.85">${chosen == null ? 'בחרו תשובה. מהר יותר = יותר נקודות.' : 'התשובה נשלחה. מחכים לכל הכיתה…'}</p></div>`;
	const btns = [...o.querySelectorAll('.cq-o button')];
	const mark = () => btns.forEach((b, i) => { b.disabled = chosen != null && i !== chosen; b.classList.toggle('me', i === chosen); });
	mark();
	o.querySelector('.cq-o').onclick = async (ev) => {
		const b = ev.target.closest('button');
		if (!b || chosen != null) return;
		chosen = +b.dataset.i; mark();
		o.querySelector('.cq-s').textContent = 'שולחים…';
		try { await rpc('quiz_answer', {p_quiz_id: p.quiz, p_n: p.n, p_option: chosen}); o.querySelector('.cq-s').textContent = 'התשובה נשלחה. מחכים לכל הכיתה…'; }
		catch { chosen = null; mark(); o.querySelector('.cq-s').textContent = 'הזמן נגמר או שהחיבור נפל. נסו שוב.'; }
		try { navigator.vibrate?.(30); } catch {}
	};
	clearInterval(timer);
	const bar = o.querySelector('.cq-t i'), end = Date.parse(p.closes_at), len = (p.seconds || 20) * 1000;
	const tick = () => {
		const left = Math.max(0, end - (Date.now() + skew));
		bar.style.width = `${(left / len) * 100}%`;
		if (!left) { clearInterval(timer); if (chosen == null) { btns.forEach((b) => (b.disabled = true)); o.querySelector('.cq-s').textContent = 'הזמן נגמר. מחכים לתשובה…'; } }
	};
	tick(); timer = setInterval(tick, 250);
}
function reveal(p) {
	clearInterval(timer);
	const o = open(), mine = p.mine ?? (cur === `${p.quiz}:${p.n}` ? chosen : null);
	const right = mine === p.answer;
	o.innerHTML = `<div class="cq-card">${head(p)}<div class="cq-big">${mine == null ? '⏱ לא נענתה' : right ? '✅ נכון!' : '❌ לא הפעם'}</div>
		<div class="cq-o">${(p.options || []).map((t, i) => `<button type="button" disabled class="${i === p.answer ? 'ok' : ''}" style="background:${COLORS[i]}"><span>${SHAPES[i]} ${rich(t)}</span>${p.counts ? `<span class="n">${p.counts[i]}</span>` : ''}</button>`).join('')}</div>
		${p.why ? `<p class="cq-why" style="margin:0">${rich(p.why)}</p>` : ''}${me(p)}<div class="cq-list">${list(p.standings)}</div></div>`;
}
function end(p) {
	clearInterval(timer);
	const o = open(), pod = p.podium || [], prizes = p.prizes || [150, 100, 50];
	const order = [pod[1], pod[0], pod[2]].map((r, i) => r ? `<div><span>${['🥈', '🥇', '🥉'][i]}</span><b>${esc(r.label)}</b><span>${r.points}</span><span>+${prizes[[1, 0, 2][i]]} 💎</span></div>` : '<div style="visibility:hidden"></div>');
	o.innerHTML = `<div class="cq-card"><div class="cq-k"><span>🏆 חידון כיתתי</span><span>סיום</span></div><div class="cq-big">כל הכבוד לכיתה!</div>
		<div class="cq-pod">${order.join('')}</div>${me(p)}<p style="margin:0;opacity:.85">חוזרים ללומדה בעוד רגע…</p></div>`;
	clearTimeout(endT); endT = setTimeout(() => { done = p.quiz; close(); }, 9000);
}
// One payload from either source: show it. Reveal and end come again from quiz_state so "me" is filled.
export function handle(p, fromState = false) {
	if (!p) { if (fromState && ov && !endT) close(); return; }
	if (p.kind === 'question' && !p.ended) return question(p);
	if (p.kind === 'reveal') { reveal(p); if (!fromState) sync(); return; }
	if (p.kind === 'end' && p.quiz !== done) { end(p); if (!fromState) sync(); }
}
let busy = false;
export async function sync() {
	if (busy) return; busy = true;
	try { handle(await rpc('quiz_state'), true); } catch {} finally { busy = false; }
}
