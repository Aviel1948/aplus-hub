// Board diagrams for the Coulomb's law lesson and its lesson-plan PDFs (docs/LESSON-PLAN.md): simple black line drawings that a
// teacher can copy onto the board in a minute. Every function returns an inline SVG string.
const S = (w, h, body, label = '') => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg" font-family="Heebo, sans-serif">${body}</svg>`;
const arrowDefs = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#111"/></marker><marker id="ahg" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#777"/></marker></defs>`;
const arr = (x1, y1, x2, y2, w = 2.5, grey = false) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${grey ? '#777' : '#111'}" stroke-width="${w}" marker-end="url(#${grey ? 'ahg' : 'ah'})"/>`;
const txt = (x, y, t, {size = 16, w = 700, anchor = 'middle', fill = '#111', ltr = false} = {}) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="${w}" text-anchor="${anchor}" fill="${fill}"${ltr ? ' direction="ltr" font-family="Times New Roman, serif" font-style="italic"' : ''}>${t}</text>`;

// A charge: a circle with + or − (white for +, black for −, so it prints in black and white).
const chg = (x, y, sign, r = 18) => sign === '−'
	? `<circle cx="${x}" cy="${y}" r="${r}" fill="#111"/><path d="M${x - r / 2.4} ${y}h${r / 1.2}" stroke="#fff" stroke-width="3"/>`
	: `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#111" stroke-width="2.5"/><path d="M${x - r / 2.4} ${y}h${r / 1.2}M${x} ${y - r / 2.4}v${r / 1.2}" stroke="#111" stroke-width="3"/>`;

export const FIG = {
	// Two charges and the force on each: outward when the signs are the same, inward when they differ.
	pair: (a = '+', b = '+') => {
		const same = a === b, L = 70, R = 250;
		const arrows = same ? arr(L - 22, 60, L - 82, 60) + arr(R + 22, 60, R + 82, 60) : arr(L + 22, 60, L + 72, 60) + arr(R - 22, 60, R - 72, 60);
		return S(320, 110, `${arrowDefs}${chg(L, 60, a)}${chg(R, 60, b)}${arrows}${txt(L, 102, 'q₁', {size: 18, ltr: true})}${txt(R, 102, 'q₂', {size: 18, ltr: true})}`, same ? 'שווי סימן נדחים' : 'שוני סימן נמשכים');
	},
	// The law: two charges at distance r, the force along the line between them, the formula.
	law: () => S(420, 150, `${arrowDefs}${chg(110, 55, '+')}${chg(310, 55, '+')}${arr(88, 55, 30, 55)}${arr(332, 55, 390, 55)}
		<line x1="110" y1="100" x2="310" y2="100" stroke="#111" stroke-width="1.6"/><path d="M110 92v16M310 92v16" stroke="#111" stroke-width="1.6"/>
		${txt(210, 125, 'r', {size: 20, ltr: true})}${txt(40, 40, 'F', {size: 20, ltr: true})}${txt(380, 40, 'F', {size: 20, ltr: true})}${txt(110, 25, 'q₁', {size: 18, ltr: true})}${txt(310, 25, 'q₂', {size: 18, ltr: true})}`, 'שני מטענים במרחק r, והכוח לאורך הקו שמחבר ביניהם'),
	// The distance rows from the book: the same charges at R, 4R and R/3.
	distance: () => {
		const row = (y, gap, lab, f) => `${chg(60, y, '+', 12)}${chg(60 + gap, y, '+', 12)}<line x1="60" y1="${y + 20}" x2="${60 + gap}" y2="${y + 20}" stroke="#777" stroke-width="1.4"/>${txt(60 + gap / 2, y + 36, lab, {size: 15, ltr: true})}${txt(400, y + 6, f, {size: 19, ltr: true})}`;
		return S(450, 190, row(25, 80, 'R', 'F') + row(80, 320, '4R', 'F/16') + row(140, 27, 'R/3', '9F'), 'אותם מטענים במרחקים R, 4R ו-R/3');
	},
	// The orbit: a fixed +Q, a −q going round, the pull towards the centre.
	orbit: () => S(300, 240, `${arrowDefs}<circle cx="150" cy="120" r="90" fill="none" stroke="#111" stroke-width="1.8" stroke-dasharray="6 5"/>${chg(150, 120, '+', 20)}${chg(240, 120, '−', 11)}${arr(226, 120, 180, 120)}${arr(240, 107, 240, 55, 2.5, true)}
		${txt(150, 162, '+Q', {size: 18, ltr: true})}${txt(268, 126, '−q', {size: 18, ltr: true})}${txt(203, 110, 'F', {size: 17, ltr: true})}${txt(258, 58, 'v', {size: 17, ltr: true, fill: '#777'})}`, 'מטען שלילי במסלול מעגלי סביב מטען חיובי קבוע'),
	// Two protons: a big electric push, a gravity pull too small to draw.
	protons: () => S(400, 120, `${arrowDefs}${chg(140, 55, '+', 14)}${chg(260, 55, '+', 14)}${arr(124, 55, 40, 55, 3.5)}${arr(276, 55, 360, 55, 3.5)}
		${txt(80, 40, 'F', {size: 19, ltr: true})}${txt(320, 40, 'F', {size: 19, ltr: true})}${txt(200, 105, 'F/F = 1.23·10³⁶', {size: 17, ltr: true})}`, 'שני פרוטונים: הכוח החשמלי גדול פי 10 בחזקת 36 מכוח הכבידה'),
};
