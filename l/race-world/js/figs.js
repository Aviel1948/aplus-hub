// Board diagrams for the motion lesson and its lesson-plan PDFs: simple black line drawings that a teacher
// can copy onto the board in a minute. Every function returns an inline SVG string.
const S = (w, h, body, label = '') => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg" font-family="Heebo, sans-serif">${body}</svg>`;
const defs = `<defs><marker id="mh" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#111"/></marker><marker id="mhg" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#777"/></marker></defs>`;
const arr = (x1, y1, x2, y2, w = 2.5, grey = false) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${grey ? '#777' : '#111'}" stroke-width="${w}" marker-end="url(#${grey ? 'mhg' : 'mh'})"/>`;
const txt = (x, y, t, {size = 16, w = 700, anchor = 'middle', fill = '#111', ltr = false} = {}) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="${w}" text-anchor="${anchor}" fill="${fill}"${ltr ? ' direction="ltr"' : ''}>${t}</text>`;
const line = (x1, y1, x2, y2, w = 2, dash = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#111" stroke-width="${w}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
// A small car seen from the side (prints in black and white).
const car = (x, y) => `<rect x="${x - 22}" y="${y - 16}" width="44" height="12" rx="3" fill="#fff" stroke="#111" stroke-width="2"/><rect x="${x - 12}" y="${y - 25}" width="18" height="10" rx="2" fill="#fff" stroke="#111" stroke-width="2"/><circle cx="${x - 12}" cy="${y - 3}" r="4.5" fill="#111"/><circle cx="${x + 12}" cy="${y - 3}" r="4.5" fill="#111"/>`;
const tree = (x, y) => `<rect x="${x - 3}" y="${y - 22}" width="6" height="22" fill="#111"/><circle cx="${x}" cy="${y - 34}" r="15" fill="#fff" stroke="#111" stroke-width="2"/>`;

export const FIG = {
	// The track as a number line: the start line (0), the car at 6 m, the tree at 20 m.
	ref: () => {
		const X = (m) => 40 + m * 17;
		let ticks = '';
		for (let m = 0; m <= 22; m += 2) ticks += line(X(m), 96, X(m), 104, 1.5) + (m % 4 === 0 ? txt(X(m), 122, m, {size: 13, ltr: true, w: 500}) : '');
		return S(460, 175, `${defs}${line(30, 100, 430, 100, 2)}${ticks}${txt(445, 122, 'm', {size: 13, ltr: true})}
			${line(X(0), 60, X(0), 112, 3)}${txt(X(0), 54, 'קו הזינוק', {size: 13})}${car(X(6) - 22, 98)}${tree(X(20), 98)}
			${arr(X(0), 140, X(6), 140, 1.8)}${txt((X(0) + X(6)) / 2, 160, '6 m', {size: 14, ltr: true})}
			${arr(X(20), 140, X(6), 140, 1.8, true)}${txt((X(6) + X(20)) / 2, 160, '14 m לפני העץ', {size: 14, fill: '#555'})}`, 'המכונית 6 מטרים אחרי קו הזינוק ו-14 מטרים לפני העץ');
	},
	// 8 m forward, then 3 m back: the position is 5 m, the path is 11 m.
	path: () => {
		const X = (m) => 40 + m * 40;
		let ticks = '';
		for (let m = 0; m <= 9; m++) ticks += line(X(m), 116, X(m), 124, 1.5) + txt(X(m), 142, m, {size: 13, ltr: true, w: 500});
		return S(440, 160, `${defs}${line(30, 120, 420, 120, 2)}${ticks}${arr(X(0), 50, X(8), 50, 2.5)}${txt(X(4), 40, '8 m קדימה', {size: 14})}
			${arr(X(8), 85, X(5), 85, 2.5, true)}${txt(X(6.5), 104, '3 m אחורה', {size: 14, fill: '#555'})}${car(X(5), 120)}`, 'שמונה מטרים קדימה ושלושה אחורה');
	},
	// Dots every second: equal gaps (steady motion) and growing gaps (not steady).
	dots: () => {
		const row = (y, xs, lab) => `${txt(210, y - 16, lab, {size: 14})}${line(20, y, 400, y, 1.2, '4 4')}${xs.map((x) => `<circle cx="${x}" cy="${y}" r="6" fill="#111"/>`).join('')}`;
		return S(420, 130, row(45, [30, 90, 150, 210, 270, 330, 390], 'מרחקים שווים: תנועה קצובה') + row(110, [30, 42, 66, 102, 150, 222, 318], 'מרחקים משתנים: לא קצובה'), 'נקודות בכל שנייה: מרחקים שווים בתנועה קצובה');
	},
	// A position-time graph: steep (fast), flat (standing), gentle (slow).
	xt: () => S(380, 230, `${defs}${arr(50, 200, 360, 200, 2)}${arr(50, 200, 50, 20, 2)}${txt(366, 218, 't', {size: 18, ltr: true})}${txt(36, 26, 'x', {size: 18, ltr: true})}
		<polyline points="50,200 140,90 220,90 340,50" fill="none" stroke="#111" stroke-width="3.5"/>
		${txt(80, 130, 'מהר', {size: 14, anchor: 'end'})}${txt(180, 80, 'עומד', {size: 14})}${txt(285, 58, 'לאט', {size: 14})}`, 'גרף מקום-זמן: קו תלול מהיר, קו אופקי עומד, קו מתון איטי'),
	// The final task: the runner, 0 → 120 m by 20 s, standing until 30 s, 200 m at 50 s.
	runner: () => {
		const X = (t) => 60 + t * 6, Y = (x) => 210 - x * 0.9;
		let grid = '';
		for (const t of [10, 20, 30, 40, 50]) grid += line(X(t), 210, X(t), Y(220), 0.6, '3 4') + txt(X(t), 228, t, {size: 13, ltr: true, w: 500});
		for (const x of [40, 80, 120, 160, 200]) grid += line(X(0), Y(x), X(55), Y(x), 0.6, '3 4') + txt(48, Y(x) + 5, x, {size: 13, ltr: true, w: 500, anchor: 'end'});
		return S(420, 250, `${defs}${grid}${arr(X(0), 210, X(58), 210, 2)}${arr(X(0), 210, X(0), Y(225), 2)}${txt(X(58) + 6, 228, 't (s)', {size: 14, ltr: true})}${txt(X(0) + 4, Y(225) - 6, 'x (m)', {size: 14, ltr: true, anchor: 'start'})}
			<polyline points="${X(0)},${Y(0)} ${X(20)},${Y(120)} ${X(30)},${Y(120)} ${X(50)},${Y(200)}" fill="none" stroke="#111" stroke-width="3.5"/>`, 'גרף המקום של הרצה לפי הזמן');
	},
};
