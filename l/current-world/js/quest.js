// משחק הקפסולות: the class game (modelled on Blooket's "Gold Quest"); lesson 12 themes it as energy for the class power station.
// The loop: a short physics question → a right answer opens a choice of three supply capsules →
// the capsule holds crystals, a multiplier, a dust storm, or a special move on a classmate
// (pump: take a share of their crystals; swap: trade totals). A wrong answer shows the right one
// and why, and gives no capsule. A shared timer; the class leaderboard and a feed of moves.
// Every crystal earned also goes to the class colony, which keeps growing all year.
// Online (signed in, in a class lesson): the server holds the answer keys, counts the right answers
// it has received, rolls the capsule and keeps every move (window.AHUB_QUEST, from feed-bridge).
// Offline / open access: the same game against practice bots, saved nowhere (said on screen).

const OUT = {
	gain: {icon: '⚡', t: (r) => `+${r.amount} ⚡ אנרגיה`, tone: 'good'},
	gain_pct: {icon: '⚡', t: (r) => `+${r.amount} ⚡ אנרגיה (25%)`, tone: 'good'},
	double: {icon: '🔥', t: () => 'כפול! האנרגיה שלכם הוכפלה', tone: 'great'},
	triple: {icon: '🚀', t: () => 'פי שלושה!', tone: 'great'},
	lose25: {icon: '💥', t: (r) => `קצר חשמלי! איבדתם ${r.amount} ⚡ אנרגיה`, tone: 'bad'},
	lose50: {icon: '💥', t: (r) => `קצר גדול! איבדתם ${r.amount} ⚡ אנרגיה`, tone: 'bad'},
	steal10: {icon: '🧲', t: () => 'משאבה! בחרו ממי לשאוב 10%', tone: 'special'},
	steal25: {icon: '🧲', t: () => 'משאבה גדולה! בחרו ממי לשאוב 25%', tone: 'special'},
	swap: {icon: '🔄', t: () => 'החלפה! בחרו עם מי להחליף ⚡ אנרגיה', tone: 'special'},
	nothing: {icon: '📦', t: () => 'הקפסולה ריקה. בפעם הבאה!', tone: 'meh'},
};
// The local roll (practice mode) uses the server's weights (migration 22, game.quest_open).
const WEIGHTS = [['gain', 38], ['gain_pct', 8], ['double', 7], ['triple', 3], ['lose25', 9], ['lose50', 4], ['steal10', 9], ['steal25', 4], ['swap', 6], ['nothing', 12]];

const CSS = `
#quest{position:fixed;inset:0;z-index:60;display:none;direction:rtl;font-family:Heebo,system-ui,sans-serif;color:#fff;
 background:radial-gradient(ellipse at 50% 0%,rgba(20,40,80,.88),rgba(5,8,18,.95) 70%);backdrop-filter:blur(6px)}
#quest.on{display:grid;grid-template-columns:1fr minmax(220px,300px);grid-template-rows:auto 1fr;gap:12px;padding:12px}
#quest .qbar{grid-column:1/-1;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
#quest .chip{background:rgba(15,23,42,.85);border:2px solid #334155;border-radius:999px;padding:6px 14px;font-weight:800;font-size:18px}
#quest .chip.me{border-color:#7dfcff;color:#7dfcff}#quest .chip.time{border-color:#ffd166;color:#ffd166;font-variant-numeric:tabular-nums}
#quest .chip.col{border-color:#b7ff6a;color:#b7ff6a}#quest .chip.mode{font-size:13px;font-weight:600;color:#cbd5e1}
#quest .main{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;min-height:0;overflow:auto}
#quest .qc{background:#fff;color:#0f172a;border-radius:22px;padding:18px 20px;max-width:680px;width:100%;box-shadow:0 12px 40px rgba(0,0,0,.45)}
#quest .qc .q{font-size:clamp(19px,2.6vw,25px);font-weight:800;line-height:1.35}
#quest .opts{display:grid;grid-template-columns:1fr 1fr;gap:10px;max-width:680px;width:100%}
#quest .opt{border:0;border-radius:16px;padding:16px 12px;font:800 clamp(16px,2.2vw,20px) Heebo,sans-serif;color:#fff;cursor:pointer;min-height:64px;
 box-shadow:0 5px 0 rgba(0,0,0,.35);transition:transform .08s}
#quest .opt:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.35)}
#quest .opt:nth-child(1){background:#e11d48}#quest .opt:nth-child(2){background:#2563eb}#quest .opt:nth-child(3){background:#d97706}#quest .opt:nth-child(4){background:#059669}
#quest .opt.dim{opacity:.35}#quest .opt.ok{outline:5px solid #b7ff6a}#quest .opt.no{outline:5px solid #fff}
#quest .fb{max-width:680px;width:100%;border-radius:16px;padding:12px 16px;font-size:18px;font-weight:600;line-height:1.4}
#quest .fb.good{background:#065f46}#quest .fb.bad{background:#7f1d1d}
#quest .caps{display:flex;gap:16px;justify-content:center;flex-wrap:wrap}
#quest .cap{width:clamp(96px,20vw,150px);height:clamp(130px,26vw,190px);border:0;border-radius:22px;cursor:pointer;font-size:54px;color:#fff;
 background:linear-gradient(160deg,#38bdf8,#1e3a8a);box-shadow:0 0 0 4px #7dfcff,0 10px 30px rgba(56,189,248,.45);animation:qbob 1.6s ease-in-out infinite}
#quest .cap:nth-child(2){animation-delay:.25s;background:linear-gradient(160deg,#f472b6,#7e22ce)}
#quest .cap:nth-child(3){animation-delay:.5s;background:linear-gradient(160deg,#facc15,#c2410c)}
#quest .cap:disabled{opacity:.3;animation:none}#quest .cap.pick{transform:scale(1.12);opacity:1}
@keyframes qbob{50%{transform:translateY(-8px)}}
#quest .res{text-align:center;max-width:620px}#quest .res .ic{font-size:76px;line-height:1.1;animation:qpop .45s ease-out}
#quest .res .t{font-size:clamp(22px,3.4vw,32px);font-weight:900;margin:6px 0}
#quest .res.good .t{color:#b7ff6a}#quest .res.great .t{color:#ffd166}#quest .res.bad .t{color:#fb7185}#quest .res.special .t{color:#7dfcff}
@keyframes qpop{0%{transform:scale(.2)}70%{transform:scale(1.15)}100%{transform:scale(1)}}
#quest .who{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;width:100%;max-width:620px}
#quest .who button{border:2px solid #7dfcff;background:rgba(15,23,42,.9);color:#fff;border-radius:14px;padding:10px;font:700 17px Heebo,sans-serif;cursor:pointer}
#quest .who button small{display:block;color:#7dfcff;font-size:15px}
#quest .go{border:0;border-radius:16px;padding:14px 26px;font:900 20px Heebo,sans-serif;background:#ffd166;color:#111;cursor:pointer;box-shadow:0 5px 0 #b45309}
#quest .go.alt{background:#334155;color:#fff;box-shadow:0 5px 0 #0f172a}
#quest .side{display:flex;flex-direction:column;gap:10px;min-height:0}
#quest .board,#quest .feed{background:rgba(15,23,42,.88);border:2px solid #334155;border-radius:18px;padding:10px 12px}
#quest .board h4,#quest .feed h4{margin:0 0 6px;font-size:15px;color:#94a3b8}
#quest .row{display:flex;justify-content:space-between;gap:8px;padding:4px 6px;border-radius:10px;font-weight:700;font-size:16px}
#quest .row.me{background:rgba(125,252,255,.16);color:#7dfcff}#quest .row b{font-variant-numeric:tabular-nums}
#quest .feed{flex:1;overflow:auto;min-height:80px}#quest .feed div{font-size:14px;padding:3px 0;border-bottom:1px solid #1e293b;animation:qpop .3s}
#quest .toast{position:absolute;top:70px;left:50%;transform:translateX(-50%);background:#be123c;padding:10px 18px;border-radius:14px;font-weight:800;font-size:18px;
 box-shadow:0 8px 24px rgba(0,0,0,.5);display:none;z-index:2}
#quest .toast.on{display:block;animation:qpop .3s}
#quest .m{direction:ltr;unicode-bidi:isolate;display:inline-block}
@media (max-width:760px){#quest.on{grid-template-columns:1fr;grid-template-rows:auto 1fr auto}#quest .side{flex-direction:row;max-height:150px}
 #quest .board,#quest .feed{flex:1;overflow:auto}#quest .opts{grid-template-columns:1fr}}
`;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
// Latin / formula runs inside Hebrew are isolated so "ρ = m / V" and units never flip.
const rich = (s) => esc(s).replace(/([A-Za-zρ0-9][A-Za-zρ0-9 .,=+\-×·/³²%()]*[A-Za-zρ0-9³²%)])/g, (m) => (/[A-Za-zρ=/]/.test(m) ? `<span class="m">${m}</span>` : m));
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const fmt = (n) => Math.round(n).toLocaleString('he-IL');

function roll() { let r = Math.random() * 100; for (const [k, w] of WEIGHTS) { if ((r -= w) < 0) return k; } return 'nothing'; }
// The local amounts follow the server's rules (migration 22): gain 10–50, gain_pct max(20, 25%),
// double max(15, +balance), triple max(25, +2·balance), losses 25% / 50% of the balance.
function localAmount(kind, bal) {
	switch (kind) {
		case 'gain': return 10 + Math.floor(Math.random() * 41);
		case 'gain_pct': return Math.max(20, Math.floor(bal * 0.25));
		case 'double': return Math.max(15, bal);
		case 'triple': return Math.max(25, 2 * bal);
		case 'lose25': return Math.floor(bal * 0.25);
		case 'lose50': return Math.floor(bal * 0.5);
	}
	return 0;
}

export function runQuest({C, L, sfx, minutes = 8, FAST = false, BOT = null, onColony = () => {}, seen = new Set()}) {
	if (!document.getElementById('quest-css')) { const st = document.createElement('style'); st.id = 'quest-css'; st.textContent = CSS; document.head.appendChild(st); }
	const root = document.createElement('div'); root.id = 'quest';
	root.innerHTML = `<div class="qbar"><span class="chip time">⏱ <span class="tm"></span></span><span class="chip me">⚡ <span class="mine">0</span></span>
		<span class="chip col">🏭 תחנת הכוח של הכיתה: <span class="colv">0</span></span><span class="chip mode"></span></div>
		<div class="main"></div><div class="side"><div class="board"><h4>🏆 טבלת הכיתה</h4><div class="rows"></div></div><div class="feed"><h4>📡 מה קורה בכיתה</h4></div></div><div class="toast"></div>`;
	document.body.appendChild(root);
	requestAnimationFrame(() => root.classList.add('on'));
	const $ = (s) => root.querySelector(s), main = $('.main');
	const API = window.AHUB_QUEST ?? null;
	let online = !!API;
	let me = (online ? (() => { try { return JSON.parse(localStorage.getItem('ahub:student'))?.name; } catch { return null; } })() : null) ?? 'אני';
	const S = {crystals: 0, earned: 0, colony: 0, year: 0, asked: 0, right: 0, capsules: 0, players: [], moves: []};
	const bots = online ? [] : C.NAMES.slice(0, 5).map((n) => ({label: n, crystals: 0}));
	$('.mode').textContent = online ? 'משחק כיתתי · נשמר' : 'מצב תרגול עם שחקני דמו · לא נשמר';

	const paint = () => {
		$('.mine').textContent = fmt(S.crystals);
		$('.colv').textContent = fmt(S.colony);
		const list = online ? S.players : [...bots, {label: me, crystals: S.crystals}];
		const sorted = [...list].sort((a, b) => b.crystals - a.crystals);
		const myRank = sorted.findIndex((p) => p.label === me) + 1;
		const top = sorted.slice(0, 6);
		if (myRank > 6) top.push(sorted[myRank - 1]);
		$('.rows').innerHTML = top.map((p) => `<div class="row${p.label === me ? ' me' : ''}"><span>${sorted.indexOf(p) + 1}. ${esc(p.label)}</span><b>⚡ ${fmt(p.crystals)}</b></div>`).join('');
		S.rank = myRank; S.of = sorted.length;
		onColony(S.colony);
	};
	const feed = (html) => { const d = document.createElement('div'); d.innerHTML = html; $('.feed h4').after(d); while ($('.feed').children.length > 30) $('.feed').lastChild.remove(); };
	const toast = (t) => { const el = $('.toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600); };
	const describe = (ev, by = ev.by) => {
		const k = ev.kind, o = OUT[k] ?? OUT.nothing;
		if (k === 'steal10' || k === 'steal25') return `${o.icon} <b>${esc(by)}</b> שאב/ה ${fmt(ev.amount)} מ-<b>${esc(ev.to)}</b>`;
		if (k === 'swap') return `${o.icon} <b>${esc(by)}</b> החליף/ה ⚡ אנרגיה עם <b>${esc(ev.to)}</b>`;
		if (k === 'lose25' || k === 'lose50') return `${o.icon} <b>${esc(by)}</b> חטף/ה קצר חשמלי`;
		if (k === 'double' || k === 'triple') return `${o.icon} <b>${esc(by)}</b> קיבל/ה ${k === 'double' ? 'כפול' : 'פי 3'}!`;
		if (k === 'gain' || k === 'gain_pct') return `⚡ <b>${esc(by)}</b> +${fmt(ev.amount)}`;
		return null;
	};

	// Live: every move in the class arrives on the league channel.
	const onQuest = (e) => {
		const p = e.detail; if (!p?.ev) return;
		const pl = S.players.find((x) => x.label === p.label);
		if (pl) pl.crystals = p.crystals; else S.players.push({label: p.label, crystals: p.crystals});
		if (p.label === me && (p.ev.to === me) && p.ev.by !== me) { S.crystals = p.crystals; toast(p.ev.kind === 'swap' ? `🔄 ${p.ev.by} החליף/ה איתכם ⚡ אנרגיה!` : `🧲 ${p.ev.by} שאב/ה מכם ${fmt(p.ev.amount)} ⚡ אנרגיה!`); sfx?.soft?.(); }
		if (p.ev.amount > 0 && ['gain', 'gain_pct', 'double', 'triple'].includes(p.ev.kind) && p.label !== me) S.colony += p.ev.amount;
		if (p.label === p.ev.by) { const d = describe(p.ev); if (d) feed(d); }
		paint();
	};
	addEventListener('ahub:quest', onQuest);
	const refresh = async () => {
		if (!online) return;
		try { const b = await API.board(); if (b) { S.players = (b.players ?? []).map((p) => ({label: p.label, crystals: p.crystals})); S.crystals = b.crystals ?? S.crystals; S.colony = b.colony ?? S.colony; S.year = b.year ?? 0; if (b.me) me = b.me; paint(); } } catch {}
	};

	// Practice bots: they answer and open capsules at a classroom pace (gains only, and a rare pump).
	let botT = 0;
	if (!online) botT = setInterval(() => {
		const b = bots[Math.floor(Math.random() * bots.length)];
		const k = roll();
		if (k === 'steal10' && S.crystals > 40 && Math.random() < 0.35) {
			const amt = Math.floor(S.crystals * 0.1); S.crystals -= amt; b.crystals += amt;
			toast(`🧲 ${b.label} שאב/ה מכם ${amt} ⚡ אנרגיה!`); feed(describe({kind: 'steal10', amount: amt, to: me}, b.label));
		} else { const amt = ['double', 'triple'].includes(k) ? Math.max(15, b.crystals) : 10 + Math.floor(Math.random() * 41); b.crystals += amt; S.colony += amt; feed(describe({kind: k === 'triple' || k === 'double' ? k : 'gain', amount: amt}, b.label)); }
		paint();
	}, FAST ? 200 : 4200 + Math.random() * 2000);

	// The questions: shuffled, a wrong one comes back later in the round.
	let deck = shuffle(C.QUEST);
	const next = () => { if (!deck.length) deck = shuffle(C.QUEST); return deck.shift(); };
	const askQ = (q) => new Promise((resolve) => {
		const order = shuffle(q.opts.map((t, i) => ({t, i})));
		main.innerHTML = `<div class="qc"><div class="q">${rich(q.q)}</div></div><div class="opts">${order.map((o) => `<button class="opt" data-i="${o.i}">${rich(o.t)}</button>`).join('')}</div>`;
		const t0 = Date.now();
		const pick = (btn) => {
			main.querySelectorAll('.opt').forEach((b) => { b.disabled = true; const i = +b.dataset.i; if (i === q.a) b.classList.add('ok'); else if (b !== btn) b.classList.add('dim'); });
			const i = +btn.dataset.i, right = i === q.a, first = !seen.has(q.id);
			seen.add(q.id);
			if (!right) btn.classList.add('no');
			const mis = q.mis?.[i];
			L.FEED.emit('practice', {id: q.id, option: i, right, first, skill: q.skill, level: 1, ms: Date.now() - t0, ...(mis ? {mis} : {})});
			S.asked++; if (right) S.right++;
			resolve({right, mis});
		};
		main.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => pick(b)));
		if (BOT) setTimeout(() => { const want = BOT === 'right' || (BOT === 'mixed' && Math.random() < 0.7) ? q.a : (q.a + 1) % q.opts.length; pick(main.querySelector(`.opt[data-i="${want}"]`)); }, FAST ? 30 : 600);
	});
	const capsules = () => new Promise((resolve) => {
		main.insertAdjacentHTML('beforeend', `<div class="fb good">✅ נכון! בחרו קפסולת אספקה</div><div class="caps">${[0, 1, 2].map((i) => `<button class="cap" data-i="${i}" aria-label="קפסולה ${i + 1}">🎁</button>`).join('')}</div>`);
		main.querySelectorAll('.cap').forEach((b) => b.addEventListener('click', () => { main.querySelectorAll('.cap').forEach((x) => { x.disabled = true; }); b.classList.add('pick'); resolve(+b.dataset.i); }));
		if (BOT) setTimeout(() => main.querySelector('.cap').click(), FAST ? 30 : 500);
	});
	const chooseTarget = (targets, kind) => new Promise((resolve) => {
		const o = OUT[kind];
		main.innerHTML = `<div class="res special"><div class="ic">${o.icon}</div><div class="t">${o.t({})}</div></div><div class="who">${targets.map((t, i) => `<button data-i="${i}">${esc(t.label)}<small>⚡ ${fmt(t.crystals)}</small></button>`).join('')}</div>`;
		main.querySelectorAll('.who button').forEach((b) => b.addEventListener('click', () => resolve(targets[+b.dataset.i])));
		if (BOT) setTimeout(() => main.querySelector('.who button')?.click(), FAST ? 30 : 500);
	});
	const showResult = async (kind, amount, extra = '') => {
		const o = OUT[kind] ?? OUT.nothing;
		main.innerHTML = `<div class="res ${o.tone}"><div class="ic">${o.icon}</div><div class="t">${esc(o.t({amount: fmt(amount)}))}</div>${extra}</div>`;
		if (o.tone === 'good' || o.tone === 'great') sfx?.good?.(); else if (o.tone === 'bad') sfx?.soft?.();
		paint();
		await new Promise((r) => setTimeout(r, FAST ? 30 : 1500));
	};

	// One capsule, online: the server decides. A refused call (offline for a moment) shows a note
	// and the game goes on; nothing is invented.
	async function capsuleOnline(pick) {
		let r;
		try { r = await API.open(pick); } catch (e) { toast('הקפסולה לא נפתחה (אין חיבור). ממשיכים לשאלה הבאה'); return; }
		if (r.pending) {
			const targets = r.targets ?? [];
			const t = targets.length ? await chooseTarget(targets, r.outcome) : null;
			if (!t) return;
			try { r = await API.target(r.log_id, t.label); } catch { toast('המהלך לא הושלם. ממשיכים'); return; }
			S.crystals = r.crystals;
			const line = r.outcome === 'swap' ? `עכשיו יש לכם ${fmt(r.crystals)}, ול-${esc(r.to)} יש ${fmt(r.their_crystals)}` : `לקחתם ${fmt(r.amount)} ⚡ אנרגיה מ-${esc(r.to)}`;
			S.capsules++;
			return showResult(r.outcome, r.amount, `<p style="font-size:19px">${line}</p>`);
		}
		S.crystals = r.crystals;
		if (r.amount > 0 && ['gain', 'gain_pct', 'double', 'triple'].includes(r.outcome)) { S.earned += r.amount; S.colony = r.colony ?? S.colony + r.amount; }
		S.capsules++;
		const mine = S.players.find((p) => p.label === me); if (mine) mine.crystals = S.crystals; else S.players.push({label: me, crystals: S.crystals});
		feed(describe({kind: r.outcome, amount: r.amount}, me) ?? '📦');
		return showResult(r.outcome, r.amount);
	}
	async function capsuleLocal() {
		let k = roll();
		const rich2 = bots.filter((b) => b.crystals > 0);
		if ((k.startsWith('steal') || k === 'swap') && !rich2.length) k = 'gain';
		if (k.startsWith('steal') || k === 'swap') {
			const t = await chooseTarget(rich2.map((b) => ({label: b.label, crystals: b.crystals})), k);
			const b = bots.find((x) => x.label === t.label);
			if (k === 'swap') { [S.crystals, b.crystals] = [b.crystals, S.crystals]; S.capsules++; return showResult(k, 0, `<p style="font-size:19px">עכשיו יש לכם ${fmt(S.crystals)}</p>`); }
			const amt = Math.floor(b.crystals * (k === 'steal25' ? 0.25 : 0.1)); b.crystals -= amt; S.crystals += amt; S.capsules++;
			feed(describe({kind: k, amount: amt, to: b.label}, me));
			return showResult(k, amt, `<p style="font-size:19px">לקחתם ${fmt(amt)} ⚡ אנרגיה מ-${esc(b.label)}</p>`);
		}
		const amt = localAmount(k, S.crystals);
		if (k.startsWith('lose')) S.crystals -= amt; else if (amt) { S.crystals += amt; S.earned += amt; S.colony += amt; }
		S.capsules++;
		feed(describe({kind: k, amount: amt}, me) ?? '📦');
		return showResult(k, amt);
	}

	return (async () => {
		await refresh();
		paint();
		const end = Date.now() + (FAST ? 4000 : minutes * 60000);
		const tick = setInterval(() => { const s = Math.max(0, Math.ceil((end - Date.now()) / 1000)); $('.tm').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, 250);
		const sync = online ? setInterval(refresh, 15000) : 0;
		while (Date.now() < end) {
			const q = next();
			const {right, mis} = await askQ(q);
			if (!right) {
				deck.splice(Math.min(deck.length, 3), 0, q);
				main.insertAdjacentHTML('beforeend', `<div class="fb bad">❌ התשובה הנכונה: <b>${rich(q.opts[q.a])}</b>${mis && C.MIS[mis] ? `<br>💡 זו טעות נפוצה: «${esc(C.MIS[mis])}». ${esc(C.SKILLS[q.skill]?.hint?.[0]?.c?.replace(/\[\[|\]\]/g, '') ?? '')}` : ''}</div>`);
				sfx?.soft?.();
				await new Promise((r) => setTimeout(r, FAST ? 30 : 2600));
				continue;
			}
			sfx?.good?.();
			const pick = await capsules();
			await new Promise((r) => setTimeout(r, FAST ? 10 : 450));
			if (online) await capsuleOnline(pick); else await capsuleLocal();
		}
		clearInterval(tick); clearInterval(sync); clearInterval(botT);
		await refresh();
		paint();
		const res = {crystals: S.crystals, earned: S.earned, colony: S.colony, asked: S.asked, right: S.right, capsules: S.capsules, rank: S.rank, of: S.of, online};
		main.innerHTML = `<div class="res great"><div class="ic">🏁</div><div class="t">הזמן נגמר!</div>
			<p style="font-size:20px">ענית נכון על ${S.right} מתוך ${S.asked} · ⚡ ${fmt(S.crystals)} · מקום ${S.rank} מתוך ${S.of}</p>
			<p style="font-size:20px;color:#b7ff6a">הוספתם לתחנת הכוח של הכיתה ${fmt(S.earned)} ⚡ אנרגיה. סך הכול בתחנה: ${fmt(S.colony)}</p></div>
			<div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center"><button class="go" data-v="go">ממשיכים לסיפור ←</button><button class="go alt" data-v="more">⏱ עוד סיבוב</button></div>`;
		const v = await new Promise((r) => { main.querySelectorAll('.go').forEach((b) => b.addEventListener('click', () => r(b.dataset.v))); if (BOT) setTimeout(() => r('go'), 30); });
		removeEventListener('ahub:quest', onQuest);
		root.classList.remove('on'); setTimeout(() => root.remove(), 300);
		return {...res, more: v === 'more'};
	})();
}
