// The notebook: a sheet of squared paper beside the 3D world. Each line appears, is read aloud, and
// waits for "כתבתי". Used for dictation after the teaching, for results after the experiment, and for the
// closing sentence. A line: {t, s, big?, head?, fig?, table?}. t = what is copied, s = what is read.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
export const LEVELS = {
	little: {n: 1, name: 'קצת כתיבה', about: 'כותבים רק משפט אחד בסוף.'},
	mid: {n: 2, name: 'כתיבה בינונית', about: 'כותבים כמה שורות ופותרים שאלה אחת או שתיים במחברת.'},
	lots: {n: 3, name: 'הרבה כתיבה', about: 'מחברת מלאה: הגדרות, טבלה ופתרונות.'},
};
export const pencils = (n) => `<span class="pens" aria-hidden="true">${[1, 2, 3].map((i) => `<svg viewBox="0 0 24 24" class="${i <= n ? 'on' : ''}"><path d="M4 20l1.2-5L16 4.2a2 2 0 0 1 2.8 0l1 1a2 2 0 0 1 0 2.8L9 18.8z" fill="currentColor"/><path d="M14.2 6l3.8 3.8" stroke="#fff" stroke-width="1.6"/></svg>`).join('')}</span>`;

const cell = (v) => `<td><span class="num">${esc(v)}</span></td>`;
export const lineHtml = (l) => `<div class="nl ${l.head ? 'head' : ''} ${l.big ? 'big' : ''}">${l.t ? `<p>${esc(l.t)}</p>` : ''}${l.fig ? `<div class="nfig">${l.fig}</div>` : ''}${l.table ? `<table><tr>${l.table.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>${l.table.rows.map((r) => `<tr>${r.map(cell).join('')}</tr>`).join('')}</table>` : ''}</div>`;
// Seconds before "כתבתי" opens: long enough to copy at a grade-4 pace, never a trap.
export const copyTime = (l) => Math.min(30, Math.max(4, Math.round((l.t?.length ?? 0) * 0.32 + (l.fig ? 9 : 0) + (l.table ? 5 + l.table.rows.length * 4 : 0))));

export async function notebook({card, acts, instr, say, quiet, sfx, fast, setPanel, setBar}, {title, lines, page = []}) {
	setPanel(0.46);
	acts.innerHTML = ''; card.className = 'show note';
	const draw = (n) => {
		card.innerHTML = `<div class="paper"><h3>${esc(title)}</h3>${[...page, ...lines.slice(0, n)].map(lineHtml).join('')}</div>`;
		const last = card.querySelector('.nl:last-child'); last?.classList.add('now'); last?.scrollIntoView({block: 'nearest'});
	};
	for (let i = 0; i < lines.length; i++) {
		const l = lines[i];
		draw(i + 1); setBar();
		instr(l.table ? 'מעתיקים את הטבלה למחברת.' : l.fig && !l.t ? 'מעתיקים את הציור למחברת.' : 'מעתיקים את השורה המסומנת למחברת.');
		say(l.s ?? l.t, {nocap: true});
		await new Promise((res) => {
			const b = document.createElement('button');
			b.className = 'btn small wait'; b.disabled = true;
			const wait = fast() ? 0 : copyTime(l);
			b.style.setProperty('--w', `${wait}s`); b.textContent = 'כתבתי ✓'.replace(' ✓', '');
			b.onclick = () => { sfx('tok'); b.remove(); res(); };
			acts.append(b);
			setTimeout(() => { b.disabled = false; b.classList.remove('wait'); if (fast()) b.click(); }, wait * 1000);
		});
		quiet();
	}
	card.className = ''; setPanel(0);
}
