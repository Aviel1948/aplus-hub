// The lesson's side of the 3D station (js/rotation.js says how the turns work).
// - The student the turn picks gets a card: "your turn at the 3D station". The lesson waits for them;
//   when they come back they answer the question of what they saw (one tap), and are asked to tell the
//   class in one sentence.
// - Everyone else gets a small strip at the top (never over their work): "<name> is at the 3D station
//   now. What will they see?" with the same question; when the turn is over they see the answer.
// It needs the live class session (sign-in through the site); with none, nothing here shows.
// Test: ?rot=me | ?rot=other (a made-up class of five, this device picked / not picked).
import {STATION} from './content.js?v=3012-s1';
import {PERIOD, turnAt, episodeOf, pickOf} from './rotation.js?v=3012-s1';

const q = new URLSearchParams(location.search);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const rich = (t) => esc(t).replace(/(\d+(?:\.\d+)? ?(?:N|m)\b|\d+-?)/g, '<bdi dir="ltr">$1</bdi>');
const get = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

const CSS = `
.stc-strip{position:fixed;top:10px;left:50%;transform:translate(-50%,-140%);z-index:60;width:min(560px,94vw);background:#0f1d3d;color:#eef3ff;border:2px solid #FFC928;border-radius:18px;padding:10px 14px;display:flex;gap:10px;align-items:center;box-shadow:0 12px 30px rgba(0,0,0,.4);transition:transform .35s;font-family:Heebo,system-ui;direction:rtl}
.stc-strip.on{transform:translate(-50%,0)}
.stc-strip p{margin:0;flex:1;font-weight:700;line-height:1.4}
.stc-strip button,.stc-card button{font:inherit;font-weight:800;border:0;border-radius:12px;padding:10px 14px;background:#FFC928;color:#141a3a;cursor:pointer}
.stc-strip button.x,.stc-card button.alt{background:transparent;color:#eef3ff;border:1.5px solid rgba(238,243,255,.4)}
.stc-ov{position:fixed;inset:0;z-index:61;display:grid;place-items:center;background:rgba(6,12,30,.78);backdrop-filter:blur(3px);padding:16px;font-family:Heebo,system-ui;direction:rtl}
.stc-card{width:min(480px,100%);background:#0f1d3d;color:#eef3ff;border:2px solid #FFC928;border-radius:22px;padding:22px;display:grid;gap:12px;text-align:center}
.stc-card h3{margin:0;font-size:1.45rem}.stc-card p{margin:0;font-size:1.08rem;line-height:1.55}
.stc-card .k{font-size:.9rem;opacity:.8}
.stc-card .opts{display:grid;gap:8px}
.stc-card .opts button{background:rgba(255,255,255,.08);color:#eef3ff;border:1.5px solid rgba(238,243,255,.3);text-align:start}
.stc-card .opts button.ok{background:#3DDC97;color:#0c2a1c;border-color:#3DDC97}
.stc-card .opts button.no{opacity:.45}
.stc-glasses{display:flex;justify-content:center;gap:8px;direction:ltr}.stc-glasses i{width:46px;height:28px;border-radius:12px;border:4px solid #fff}
.stc-glasses i{background:rgba(40,50,90,.85)}`;

let box = null;
function ensureCss() { if (!document.getElementById('stc-css')) document.head.append(Object.assign(document.createElement('style'), {id: 'stc-css', textContent: CSS})); }
function strip(html, buttons) {
	ensureCss();
	box?.remove();
	box = Object.assign(document.createElement('div'), {className: 'stc-strip'});
	box.innerHTML = `<p>${html}</p>${buttons}`;
	document.body.append(box);
	requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('on')));
	return box;
}
const closeStrip = () => { const b = box; box = null; if (!b) return; b.classList.remove('on'); setTimeout(() => b.remove(), 400); };
function card(html) {
	ensureCss();
	const ov = Object.assign(document.createElement('div'), {className: 'stc-ov'});
	ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
	ov.innerHTML = `<div class="stc-card">${html}</div>`;
	document.body.append(ov);
	return ov;
}
// A question with one tap: marks the right option, says why, resolves with the option chosen.
function ask(root, Q, {onDone} = {}) {
	const opts = root.querySelector('.opts');
	opts.innerHTML = Q.opts.map((o, i) => `<button type="button" data-i="${i}">${rich(o)}</button>`).join('');
	return new Promise((res) => {
		opts.onclick = (e) => {
			const b = e.target.closest('button'); if (!b) return;
			const i = Number(b.dataset.i);
			opts.onclick = null;
			for (const x of opts.children) x.classList.add(Number(x.dataset.i) === Q.answer ? 'ok' : 'no');
			onDone?.(i);
			res(i);
		};
	});
}

export function startStation({isVideo = () => false, pause = () => {}, place = () => {}, ready = () => true} = {}) {
	const test = q.get('rot');
	let board = null, rpc = null;
	const fake = (me) => ({session: 'test-session', me, students: ['אורי', 'בר', 'גל', 'דנה', 'הדר'].map((label) => ({label}))});
	async function refresh() {
		if (test) {
			// the made-up class: the device is whoever this turn picks (me) or someone else (other)
			const t = turnAt(), b = fake('');
			const p = pickOf(b, t);
			board = fake(test === 'me' ? p : b.students.find((s) => s.label !== p).label);
			return;
		}
		if (rpc === false) return; // no server here (a copy of the lesson without the site's app)
		try {
			// this file is l/<lesson>/js/: the site's app is three folders up
			if (!rpc) rpc = (await import('../../../app/js/sb.js')).rpc;
		} catch { rpc = false; board = null; return; }
		try { board = await rpc('session_board'); } catch { board = null; }
	}
	let busy = false; // this student is on the way to, or at, the station
	async function tick() {
		if (busy || !ready() || document.visibilityState !== 'visible') return;
		await refresh();
		if (!board?.session || !board.me) return;
		const turn = turnAt(), ep = STATION.episodes[episodeOf(turn)], who = pickOf(board, turn);
		const key = `ahub:station:${board.session}`;
		const st = get(key) ?? {seen: {}, guess: {}, went: []};
		// the answer of a turn that is over, to those who guessed it
		for (const [t, g] of Object.entries(st.guess)) {
			if (Number(t) >= turn || g.shown) continue;
			g.shown = true; put(key, st);
			if (isVideo()) return;
			const E = STATION.episodes[g.ep];
			const right = g.i === E.q.answer;
			strip(`בעמדה של <b>${esc(g.who)}</b>: ${rich(E.q.opts[E.q.answer])}. ${right ? 'ניחשתם נכון!' : 'הפעם זה לא מה שניחשתם.'} <span style="opacity:.85">${rich(E.q.why)}</span>`, '<button type="button" class="x">סגירה</button>').querySelector('button').onclick = closeStrip;
			return;
		}
		if (!who || st.seen[turn]) return;
		if (who === board.me) {
			if (st.went.includes(turn)) return;
			if (!test && Date.now() % PERIOD > 0.6 * PERIOD) return; // too late in this turn: the next student is about to come
			st.seen[turn] = true; st.went.push(turn); put(key, st);
			busy = true;
			await myTurn(ep);
			busy = false;
			return;
		}
		// someone else's turn: the strip, a little after the turn began, never over the video
		if ((!test && Date.now() % PERIOD < 25e3) || isVideo()) return;
		// one film, one question: whoever already guessed it or watched it is not disturbed again
		if (Object.values(st.guess).some((g) => g.ep === episodeOf(turn)) || st.went.length) return;
		st.seen[turn] = true; put(key, st);
		const s = strip(`<b>${esc(who)}</b> בעמדת ההעמקה עכשיו. מה רואים שם?`, '<button type="button">לנחש</button><button type="button" class="x">אחר כך</button>');
		s.querySelector('.x').onclick = closeStrip;
		s.querySelector('button:not(.x)').onclick = async () => {
			closeStrip();
			const ov = card(`<div class="k">בעמדת ההעמקה: ${esc(who)}</div><h3>${rich(ep.q.text)}</h3><div class="opts"></div><p class="after" hidden>נשמר. כשהתור ייגמר, תראו מה ראו שם.</p>`);
			const i = await ask(ov, {...ep.q, answer: -1});
			st.guess[turn] = {i, ep: episodeOf(turn), who}; put(key, st);
			ov.querySelector('.opts').querySelectorAll('button').forEach((b) => { b.classList.remove('no'); b.style.opacity = Number(b.dataset.i) === i ? 1 : 0.4; });
			ov.querySelector('.after').hidden = false;
			setTimeout(() => ov.remove(), 1800);
		};
	}
	// This student's turn: go, come back, say what you saw (one tap), tell the class.
	async function myTurn(ep) {
		pause(true); place('station');
		const ov = card(`<div class="stc-glasses"><i></i><i></i></div><h3>תורך לעלות לעמדת ההעמקה!</h3><p>קומו עכשיו לעמדה. לוחצים שם פעם אחת על <b>התחל</b>, ושמים משקפיים. הסרט נמשך כדקה וחצי.</p><p class="k">הלומדה כאן מחכה לך בדיוק במקום שעצרת.</p><button type="button" class="go">אני בדרך לעמדה</button><button type="button" class="alt no">לא יכול/ה עכשיו</button>`);
		const went = await new Promise((r) => { ov.querySelector('.go').onclick = () => r(true); ov.querySelector('.no').onclick = () => r(false); });
		if (!went) { ov.remove(); pause(false); place(null); return; }
		ov.querySelector('.stc-card').innerHTML = `<h3>בעמדה</h3><p>${esc(ep.title)}</p><p class="k">כשתחזרו למקום, לחצו כאן.</p><button type="button" class="back">חזרתי</button>`;
		await new Promise((r) => { ov.querySelector('.back').onclick = r; });
		ov.querySelector('.stc-card').innerHTML = `<div class="k">מה ראיתם בעמדה?</div><h3>${rich(ep.q.text)}</h3><div class="opts"></div><p class="why" hidden></p><button type="button" class="done" hidden>חזרה ללומדה</button>`;
		await ask(ov, ep.q);
		const why = ov.querySelector('.why');
		why.innerHTML = `${rich(ep.q.why)}<br><b>עכשיו ספרו לכיתה במשפט אחד מה ראיתם.</b>`; why.hidden = false;
		const done = ov.querySelector('.done'); done.hidden = false;
		await new Promise((r) => { done.onclick = r; });
		ov.remove(); pause(false); place(null);
	}
	tick();
	setInterval(tick, test ? 3000 : 20000);
	document.addEventListener('visibilitychange', tick);
}
