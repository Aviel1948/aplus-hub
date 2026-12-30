import * as G from './stage.js';
import {MAP, PAL, L, PREDICT, FIND, SPEED, LAPS, STUDIO} from './content.js';
import {RING, TAU, points, laps, lapTime} from './math.js';
const $ = (s) => document.querySelector(s), KEY = 'star-machine', M = G.M;
const st = Object.assign({pal: 0, sound: 0, at: 0, max: 0, gal: []}, JSON.parse(localStorage.getItem(KEY) || '{}'));
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { st.gal.shift(); } };
let epoch = 0, paused = false, ac = null, voice = new Audio();
const never = () => new Promise(() => {});
// ---- Sound: off by default. One soft note per corner; no "wrong" sound exists.
const SC = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7];
function note(i, len = 1.1) { if (!st.sound) return; ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.frequency.value = SC[i % SC.length]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0005, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len); }
let queue = [];
const speak = () => { const id = queue.shift(); if (!id || st.sound !== 2) return; voice.src = `voice/${id}.m4a`; voice.play().catch(() => {}); };
voice.onended = speak;
function say(ids) { voice.pause(); queue = [].concat(ids); speak(); }
// ---- Panel
const num = (s) => `<span class="n">${s}</span>`;
const P = $('#panel');
function show(title, ids, extra = '') {
	ids = [].concat(ids || []); say(ids);
	P.classList.remove('busy'); P.innerHTML = `<h2>${title}</h2>${ids.map((i) => `<p class="say">${L[i].t}</p>${L[i].f ? `<p class="f">${num(L[i].f)}</p>` : ''}`).join('')}<div id="x">${extra}</div><div id="b"></div>`; P.scrollTop = 0;
}
const x = (h) => { $('#x').innerHTML = h; };
function btns(list) { // [{t, v, cls, off}] → the value tapped
	const e = epoch, box = $('#b'); box.innerHTML = '';
	return new Promise((res) => list.forEach((q) => { const b = document.createElement('button'); b.className = 'btn ' + (q.cls || ''); b.innerHTML = q.t; b.disabled = !!q.off; b.onclick = () => { if (e !== epoch || paused) return; box.innerHTML = ''; res(q.v); }; box.append(b); }));
}
const next = (t = 'ממשיכים') => btns([{t, v: 1, cls: 'main'}]);
const nums = (o, off = []) => btns(o.map((n) => ({t: num(n), v: n, cls: 'num', off: off.includes(n)})));
const auto = (speed, upTo = M.end, tick) => { const e = epoch; return G.run(speed, upTo, () => e === epoch, () => paused, tick); };
const count = (r) => { M.onTurn = () => { const t = Math.round(G.teeth()), c = $('#cnt'); if (c) c.innerHTML = `<span>שיניים שעברו: <b>${num(t)}</b></span><span>קודקודים: <b>${num(Math.floor(t / r + 1e-6))}</b></span>`; }; };
const keep = () => $('#x .big')?.outerHTML || ''; // the question stays on screen while the machine draws
const COUNT = '<div id="cnt" class="cnt"></div>';
function fresh(r, hole = 0.9) { G.clear(); M.color = PAL[st.pal].pens[Math.max(0, [15, 20, 12, 10].indexOf(r))]; G.setGear(r, hole); G.start(); }
// She rolls the gear herself; the button is there for whenever dragging is not comfortable.
function byHand(tick) {
	const e = epoch; M.drag = true;
	return new Promise((res) => {
		let done = false; const old = M.onTurn, fin = () => { if (done || e !== epoch) return; done = true; M.drag = false; M.onTurn = old; $('#b').innerHTML = ''; res(); };
		M.onTurn = () => { old?.(); tick?.(); if (e === epoch && M.a >= M.end - 1e-3) fin(); };
		btns([{t: 'שהמכונה תצייר לבד', v: 1}]).then(async () => { M.drag = false; await auto(14); fin(); });
	});
}
const keepPic = () => { const u = G.picture(420); if (u !== st.gal.at(-1)) st.gal = [...st.gal, u].slice(-8); };
const end = () => { G.showGear(false); };
// ---- Stations
const T = [
	async () => { // 0 choices
		G.clear(); M.color = PAL[st.pal].pens[0]; G.setGear(24); G.start(); G.turn(M.end); end();
		show(MAP[0], ['set1', 'set2'], `<h3>צבעים</h3><div class="row" id="pal">${PAL.map((p, i) => `<button class="sw" data-i="${i}" style="background:${p.bg}"><i style="background:${p.pens[0]}"></i><i style="background:${p.pens[1]}"></i><i style="background:${p.pens[2]}"></i><span>${p.name}</span></button>`).join('')}</div><h3>קול</h3><div class="row" id="snd">${['שקט', 'צלילים עדינים', 'צלילים והקראה'].map((t, i) => `<button class="sw s" data-i="${i}">${t}</button>`).join('')}</div>`);
		const mark = () => { P.querySelectorAll('#pal .sw').forEach((b, i) => b.classList.toggle('on', i === st.pal)); P.querySelectorAll('#snd .sw').forEach((b, i) => b.classList.toggle('on', i === st.sound)); };
		P.querySelectorAll('#pal .sw').forEach((b) => { b.onclick = () => { st.pal = +b.dataset.i; look(); G.clear(); G.setGear(24); G.start(); const c = M.onCorner; M.onCorner = null; G.turn(M.end); M.onCorner = c; end(); mark(); save(); }; });
		P.querySelectorAll('#snd .sw').forEach((b) => { b.onclick = () => { st.sound = +b.dataset.i; sndBtn(); mark(); save(); st.sound === 2 ? say(['set1', 'set2']) : voice.pause(); note(2); }; });
		mark(); await next('מתחילים');
	},
	async () => { // 1 draw
		fresh(15); show(MAP[1], 'd1'); await next();
		show(MAP[1], 'd2'); await byHand(); end(); show(MAP[1], 'd3'); await next();
		fresh(20); show(MAP[1], 'd4'); await byHand(); end(); show(MAP[1], 'd5'); await next();
	},
	async () => { // 2 count, then predict
		fresh(15); show(MAP[2], ['c1', 'c2']); await next();
		show(MAP[2], 'c3', COUNT); count(15); M.onTurn();
		for (let i = 1; i <= 4; i++) { await btns([{t: `עוד ${num(15)} שיניים`, v: 1, cls: 'main'}]); await auto(10, i * TAU / 4); }
		await next(); end(); show(MAP[2], 'c4'); await next();
		show(MAP[2], 'c5'); await next();
		for (const [i, q] of PREDICT.entries()) {
			fresh(q.r); show(`${MAP[2]} · ${num(i + 1)} מתוך ${num(PREDICT.length)}`, null, `<p class="big">בגלגל יש ${num(q.r)} שיניים. כמה קודקודים יהיו לכוכב?</p>`);
			const g = await nums(q.o); x(keep() + COUNT); count(q.r); await auto(14); end(); const n = points(q.r);
			x(`<p class="big">${g === n ? `כן. ${num(n)} קודקודים.` : `שיערת ${num(g)}. יצאו ${num(n)}.`}</p><p class="f">${num(`60 : ${q.r} = ${n}`)}</p>`); await next();
		}
	},
	async () => { // 3 find the gear
		fresh(12); end(); G.target(5, 12); show(MAP[3], ['f1', 'f2']); await next();
		for (const [i, q] of FIND.entries()) {
			const off = []; for (;;) {
				G.clear(); G.target(q.n, RING / q.n); G.showGear(false);
				show(`${MAP[3]} · ${num(i + 1)} מתוך ${num(FIND.length)}`, null, `<p class="big">לכוכב האפור יש ${num(q.n)} קודקודים. כמה שיניים יש בגלגל שמצייר אותו?</p><p class="f">${num(`60 : ? = ${q.n}`)}</p>`);
				const g = await nums(q.o, off); M.color = PAL[st.pal].pens[i % 4]; G.setGear(g); G.start(); x(keep() + COUNT); count(g); await auto(14); end();
				if (points(g) === q.n) { x(`<p class="big">זה הגלגל. הכוכבים זהים.</p><p class="f">${num(`60 : ${g} = ${q.n}`)}</p>`); await next(); break; }
				off.push(g); x(`<p class="big">הגלגל הזה מצייר ${num(points(g))} קודקודים. צריך ${num(q.n)}.</p><p class="f">${num(`60 : ${g} = ${points(g)}`)}</p>`); await next('בוחרת גלגל אחר');
			}
		}
	},
	async () => { // 4 speed and time
		const clock = (s) => { const c = $('#clk'); if (c) c.innerHTML = `${num(s.toFixed(1))} שניות`; }, CLK = '<div class="cnt"><b id="clk"></b></div>';
		fresh(15); show(MAP[4], 's1'); await next(); show(MAP[4], 's2', CLK); clock(0); await btns([{t: 'להפעיל', v: 1, cls: 'main'}]); await auto(10, TAU, clock); await next(); end(); show(MAP[4], 's3'); await next();
		fresh(10); show(MAP[4], 's2', `<p class="big">הגלגל קטן יותר: ${num(10)} שיניים. המהירות אותה מהירות. מה יקרה לזמן של סיבוב?</p>`);
		const a = await btns([{t: 'יהיה קצר יותר', v: 0}, {t: 'יישאר אותו זמן', v: 1}, {t: 'יהיה ארוך יותר', v: 2}]); x(keep() + CLK); await auto(10, TAU, clock); end(); show(MAP[4], 's4', `<p class="big">${a === 1 ? 'כן. ' : ''}שוב ${num(6)} שניות.</p>`); await next();
		for (const [i, q] of SPEED.entries()) {
			fresh(q.r); show(`${MAP[4]} · ${num(i + 1)} מתוך ${num(SPEED.length)}`, null, `<p class="big">המהירות: ${num(q.v)} שיניים בכל שנייה. הדרך: ${num(60)} שיניים. כמה שניות ייקח סיבוב?</p>`);
			const g = await nums(q.o); x(keep() + CLK); await auto(q.v, TAU, clock); end(); const t = lapTime(q.v);
			x(`<p class="big">${g === t ? `כן. ${num(t)} שניות.` : `שיערת ${num(g)}. הסיבוב לקח ${num(t)} שניות.`}</p><p class="f">${num(`60 : ${q.v} = ${t}`)}</p>`); await next();
		}
	},
	async () => { // 5 optional challenge
		fresh(24); show(MAP[5], 'h0'); if (!await btns([{t: 'אני רוצה את האתגר', v: 1}, {t: 'ישר לסטודיו', v: 0}])) return;
		show(MAP[5], 'h1', COUNT); count(24); M.onTurn(); await btns([{t: 'סיבוב אחד', v: 1, cls: 'main'}]); await auto(12, TAU); show(MAP[5], 'h2'); await next();
		show(MAP[5], 'h3', COUNT); count(24); M.onTurn(); await btns([{t: 'סיבוב שני', v: 1, cls: 'main'}]); await auto(12); end(); show(MAP[5], 'h4'); await next();
		for (const q of LAPS) {
			fresh(q.r); show(MAP[5], 'h5', `<p class="big">בגלגל יש ${num(q.r)} שיניים.</p><div class="cnt col">${[1, 2, 3].map((k) => `<span>${num(`${60 * k} : ${q.r} = ?`)}</span>`).join('')}</div>`);
			const g = await nums(q.o), n = laps(q.r); x(keep() + COUNT); count(q.r); await auto(24); end();
			x(`<p class="big">${g === n ? 'כן. ' : `שיערת ${num(g)}. `}הכוכב נסגר אחרי ${num(n)} סיבובים, עם ${num(points(q.r))} קודקודים.</p><p class="f">${num(`${60 * n} : ${q.r} = ${points(q.r)}`)}</p>`); await next();
		}
	},
	async () => { // 6 studio
		let r = 24, hole = 0.9, c = 0; const e = epoch; G.clear();
		show(MAP[6], 'w1', `<h3>גלגל</h3><div class="row" id="gr">${STUDIO.map((n) => `<button class="sw s" data-r="${n}">${num(n)}</button>`).join('')}</div><h3>צבע</h3><div class="row" id="cl">${PAL[st.pal].pens.map((p, i) => `<button class="sw dot" data-c="${i}" aria-label="צבע ${i + 1}"><i style="background:${p}"></i></button>`).join('')}</div><h3>מקום העט בגלגל</h3><div class="row" id="ho">${[[0.9, 'בקצה'], [0.65, 'באמצע'], [0.4, 'קרוב למרכז']].map(([h, t]) => `<button class="sw s" data-h="${h}">${t}</button>`).join('')}</div><div id="tools" class="row"></div>`);
		$('#b').innerHTML = ''; let busy = false, drawn = false;
		const lock = (v) => { busy = v; P.classList.toggle('busy', v); }; // while the machine draws, the choices are visibly resting
		const ready = () => { M.color = PAL[st.pal].pens[c]; if (G.count() && !drawn) G.undo(); drawn = false; G.setGear(r, hole); G.start(); M.drag = true;
			P.querySelectorAll('#gr .sw').forEach((b) => b.classList.toggle('on', +b.dataset.r === r)); P.querySelectorAll('#cl .sw').forEach((b) => b.classList.toggle('on', +b.dataset.c === c)); P.querySelectorAll('#ho .sw').forEach((b) => b.classList.toggle('on', +b.dataset.h === hole)); };
		M.onTurn = () => { if (!drawn && M.a >= M.end - 1e-3 && e === epoch) { drawn = true; lock(false); M.drag = false; end(); } };
		const pick = (s, f) => P.querySelectorAll(s + ' .sw').forEach((b) => { b.onclick = () => { if (busy || paused) return; f(b.dataset); ready(); }; });
		pick('#gr', (d) => { r = +d.r; }); pick('#cl', (d) => { c = +d.c; }); pick('#ho', (d) => { hole = +d.h; });
		const tool = (t, f, cls = '') => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = t; b.onclick = () => { if (!paused && e === epoch) f(b); }; $('#tools').append(b); };
		tool('לצייר', async () => { if (busy) return; if (drawn) ready(); lock(true); M.drag = false; await auto(24); }, 'main');
		tool('לבטל אחרון', () => { if (busy) return; if (!drawn) { G.undo(); } G.undo(); drawn = true; ready(); });
		tool('דף חדש', () => { if (busy) return; G.clear(); drawn = true; ready(); });
		tool('לשמור לגלריה', (b) => { if (busy) return; if (!drawn) G.undo(); if (G.count()) { keepPic(); save(); gal(); b.textContent = 'נשמר'; setTimeout(() => { b.textContent = 'לשמור לגלריה'; }, 2500); } drawn = true; ready(); });
		P.insertAdjacentHTML('beforeend', '<div id="gal" class="gal"></div>'); const gal = () => { $('#gal').innerHTML = st.gal.map((u, i) => `<img src="${u}" alt="ציור ${i + 1}">`).join(''); }; gal();
		ready(); await next('סיימתי לצייר');
		if (!drawn) G.undo(); drawn = true; if (G.count()) { keepPic(); save(); }
		const big = G.count() ? G.picture(1400) : null; M.drag = false; end();
		show('סיימנו', 'e1', `<p>אם החילוק לא יוצא מספר שלם, הכוכב נסגר רק אחרי עוד סיבובים.</p><p class="big">הציורים שלך:</p>${big ? `<a class="btn main" download="star.png" href="${big}">לשמור את הציור האחרון בטאבלט</a>` : ''}<div class="gal">${st.gal.map((u, i) => `<img src="${u}" alt="ציור ${i + 1}">`).join('')}</div>`);
		await btns([{t: 'לצייר עוד', v: 1}]); go(6); return never();
	},
];
// ---- Frame: the same map is always on screen; finished stations can be opened again.
function map() { $('#map').innerHTML = MAP.map((t, i) => `<button class="${i === st.at ? 'now' : i <= st.max ? 'open' : ''}" ${i <= st.max ? '' : 'disabled'} ${i === st.at ? 'aria-current="step"' : ''}><b>${i + 1}</b><span>${t}</span></button>`).join(''); [...$('#map').children].forEach((b, i) => { b.onclick = () => { if (!paused) go(i); }; }); }
async function go(i) {
	epoch++; const e = epoch; st.at = i; st.max = Math.max(st.max, i); save(); voice.pause(); M.drag = false; M.onTurn = null; map(); window.__at = i;
	await T[i](); if (e === epoch && i < T.length - 1) go(i + 1);
}
function look() { const p = PAL[st.pal], s = document.documentElement.style; s.setProperty('--bg', p.bg); s.setProperty('--card', p.disc); s.setProperty('--ac', p.pens[0]); s.setProperty('--ln', p.ring); G.palette(p); }
const sndBtn = () => { $('#snd-b').textContent = ['קול: שקט', 'קול: צלילים', 'קול: צלילים והקראה'][st.sound]; };
$('#snd-b').onclick = () => { st.sound = (st.sound + 1) % 3; if (st.sound !== 2) voice.pause(); sndBtn(); save(); note(2); if (st.at === 0) P.querySelectorAll('#snd .sw').forEach((b, i) => b.classList.toggle('on', i === st.sound)); };
$('#pause-b').onclick = () => { paused = true; voice.pause(); $('#rest').hidden = false; };
$('#back-b').onclick = () => { paused = false; $('#rest').hidden = true; };
G.init($('#stage')); look(); sndBtn(); M.onCorner = (n) => note(n - 1);
$('#rest').hidden = true; go(st.at); window.__G = G; window.__st = st;
