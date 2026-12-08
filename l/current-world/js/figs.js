// Board diagrams for the lesson-plan PDFs (docs/LESSON-PLAN.md): simple black line drawings that a
// teacher can copy onto the board in a minute. Every function returns an inline SVG string.
const S = (w, h, body, label = '') => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg" font-family="Heebo, sans-serif">${body}</svg>`;
const arrowDefs = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#111"/></marker><marker id="ahg" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#777"/></marker></defs>`;
const arr = (x1, y1, x2, y2, w = 2.5, grey = false) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${grey ? '#777' : '#111'}" stroke-width="${w}" marker-end="url(#${grey ? 'ahg' : 'ah'})"/>`;
const txt = (x, y, t, {size = 16, w = 700, anchor = 'middle', fill = '#111', ltr = false} = {}) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="${w}" text-anchor="${anchor}" fill="${fill}"${ltr ? ' direction="ltr" font-family="Times New Roman, serif" font-style="italic"' : ''}>${t}</text>`;
const ion = (x, y, r = 11) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#111" stroke-width="2"/><path d="M${x - 5} ${y}h10M${x} ${y - 5}v10" stroke="#111" stroke-width="2"/>`;
const elec = (x, y, r = 6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#111"/><path d="M${x - 3} ${y}h6" stroke="#fff" stroke-width="1.6"/>`;
const wireBox = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="none" stroke="#111" stroke-width="2.5"/>`;

// A battery symbol (long line +, short line −) at (x, y), vertical.
const battery = (x, y) => `<path d="M${x - 16} ${y - 6}h32M${x - 9} ${y + 6}h18" stroke="#111" stroke-width="3"/>${txt(x + 26, y - 2, '+', {size: 18})}${txt(x + 26, y + 16, '−', {size: 18})}`;

export const FIG = {
	// Board 1: the opening question. A battery, a switch, a long wire, a bulb.
	circuit: () => S(450, 190, `${arrowDefs}<path d="M60 40H360V150H60Z" fill="none" stroke="#111" stroke-width="2.5"/>
		<rect x="44" y="80" width="32" height="30" fill="#fff"/>${battery(60, 95)}
		<path d="M170 40h-30" stroke="#fff" stroke-width="5"/><circle cx="140" cy="40" r="4" fill="#111"/><circle cx="170" cy="40" r="4" fill="#111"/><path d="M140 40L166 24" stroke="#111" stroke-width="2.5"/>
		<circle cx="360" cy="95" r="20" fill="#fff" stroke="#111" stroke-width="2.5"/><path d="M346 81L374 109M374 81L346 109" stroke="#111" stroke-width="2"/>
		${txt(155, 18, 'מתג', {size: 15})}${txt(412, 100, 'נורה', {size: 15})}${txt(210, 178, 'תיל ארוך', {size: 15})}`, 'מעגל: סוללה, מתג, תיל ונורה'),

	// Board 2: a conductor (ions + free electrons) and an insulator (electrons bound to atoms).
	conductor: () => {
		let b = wireBox(10, 20, 380, 120);
		for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) b += ion(55 + i * 58, 55 + j * 50);
		[[30, 40], [85, 105], [110, 70], [140, 35], [175, 120], [200, 80], [240, 40], [265, 110], [300, 72], [330, 120], [355, 45], [75, 75]].forEach(([x, y]) => { b += elec(x, y); });
		b += `${txt(200, 168, 'מוליך (מתכת)', {size: 18, w: 900})}`;
		return S(400, 180, b, 'מוליך: יונים חיוביים ואלקטרונים חופשיים');
	},
	insulator: () => {
		let b = wireBox(10, 20, 380, 120);
		for (let i = 0; i < 4; i++) for (let j = 0; j < 1; j++) { const x = 60 + i * 93, y = 80; b += `<circle cx="${x}" cy="${y}" r="34" fill="none" stroke="#777" stroke-width="1.6" stroke-dasharray="4 3"/>${ion(x, y, 10)}${elec(x + 34, y)}${elec(x - 34, y)}${elec(x, y - 34)}`; }
		b += `${txt(200, 168, 'מבודד (פלסטיק)', {size: 18, w: 900})}`;
		return S(400, 180, b, 'מבודד: האלקטרונים קשורים לאטומים');
	},
	legend: () => S(360, 40, `${ion(20, 20)}${txt(110, 26, 'יון חיובי (קבוע במקום)', {size: 15, w: 500})}${elec(230, 20)}${txt(285, 26, 'אלקטרון', {size: 15, w: 500})}`, 'מקרא'),

	// Board 3: a wire between a high and a low potential: E and I one way, the electrons the other.
	directions: () => {
		let b = arrowDefs + wireBox(70, 60, 340, 90);
		for (let i = 0; i < 4; i++) { b += elec(150 + i * 70, 90); b += arr(140 + i * 70, 90, 112 + i * 70, 90, 2); b += elec(130 + i * 70, 124); b += arr(120 + i * 70, 124, 92 + i * 70, 124, 2); }
		b += txt(40, 100, 'V₁', {size: 22, ltr: true}) + txt(40, 124, 'גבוה', {size: 13, w: 500}) + txt(445, 100, 'V₂', {size: 22, ltr: true}) + txt(445, 124, 'נמוך', {size: 13, w: 500});
		b += arr(130, 30, 360, 30, 3.5) + txt(245, 22, 'כיוון השדה E וכיוון הזרם I', {size: 15});
		b += arr(360, 182, 130, 182, 2.5, true) + txt(245, 204, 'כיוון תנועת האלקטרונים', {size: 15, fill: '#555'});
		return S(480, 215, b, 'כיוון הזרם מול כיוון תנועת האלקטרונים');
	},
	// Board 3: in the circuit, outside the battery from + to −; inside the battery from − to +.
	loop: () => S(380, 200, `${arrowDefs}<path d="M70 40H330V160H70Z" fill="none" stroke="#111" stroke-width="2.5"/>
		<rect x="54" y="85" width="32" height="30" fill="#fff"/><path d="M54 94h32M61 106h18" stroke="#111" stroke-width="3"/>${txt(40, 99, '+', {size: 20})}${txt(40, 118, '−', {size: 20})}
		${arr(120, 40, 280, 40, 3)}${arr(330, 70, 330, 130, 3)}${arr(280, 160, 120, 160, 3)}
		${txt(200, 28, 'מחוץ לסוללה: מ-(+) ל-(−)', {size: 15})}${txt(200, 192, 'בתוך הסוללה: מ-(−) ל-(+)', {size: 14, w: 500, fill: '#555'})}`, 'זרם במעגל'),

	// Board 4: the cross-section S; the charge Δq crosses it during Δt.
	section: () => {
		let b = arrowDefs + `<path d="M60 40H380M60 140H380" stroke="#111" stroke-width="2.5"/><ellipse cx="60" cy="90" rx="22" ry="50" fill="none" stroke="#111" stroke-width="2.5"/><ellipse cx="380" cy="90" rx="22" ry="50" fill="none" stroke="#111" stroke-width="2" stroke-dasharray="5 4"/>
			<ellipse cx="220" cy="90" rx="22" ry="50" fill="#e5e5e5" stroke="#111" stroke-width="2.5"/>${txt(220, 97, 'A', {size: 22, ltr: true})}`;
		[[120, 72], [300, 72], [160, 112], [340, 112], [265, 95]].forEach(([x, y]) => { b += ion(x, y, 10); b += arr(x + 14, y, x + 38, y, 2); });
		b += txt(220, 172, 'סופרים את המטען Δq שעובר דרך החתך (שטח A) בזמן Δt', {size: 15});
		return S(440, 185, b, 'חתך המוליך');
	},
	// Board 5: a pipe full of marbles: push one in, one comes out at once.
	marbles: () => {
		let b = arrowDefs + `<path d="M40 50H400M40 100H400" stroke="#111" stroke-width="2.5"/>`;
		for (let i = 0; i < 15; i++) b += `<circle cx="${55 + i * 23.5}" cy="75" r="11" fill="#fff" stroke="#111" stroke-width="2"/>`;
		b += arr(0, 75, 34, 75, 3) + `<circle cx="425" cy="75" r="11" fill="#bbb" stroke="#111" stroke-width="2"/>` + arr(405, 75, 440, 75, 2, true);
		b += txt(40, 130, 'דוחפים', {size: 14, w: 500}) + txt(420, 130, 'יוצאת', {size: 14, w: 500});
		return S(450, 140, b, 'צינור מלא גולות');
	},
	// Board 6: current-time graphs.
	graph: (kind) => {
		const ty = kind === 'ac' ? 70 : 120; // the time axis; for alternating current it runs through the middle
		const ax = `${arrowDefs}${arr(30, ty, 190, ty, 2)}${arr(30, 130, 30, 10, 2)}${txt(196, ty + 5, 't', {size: 16, ltr: true, anchor: 'start'})}${txt(22, 16, kind === 'q' ? 'q' : 'I', {size: 16, ltr: true, anchor: 'end'})}`;
		const P = {
			const: '<path d="M30 60H175" stroke="#111" stroke-width="3.5" fill="none"/>',
			vary: '<path d="M30 100C70 100 80 30 110 40S160 80 175 55" stroke="#111" stroke-width="3.5" fill="none"/>',
			ac: '<path d="M30 70C50 20 70 20 90 70S130 120 150 70S170 30 175 40" stroke="#111" stroke-width="3.5" fill="none"/>',
			area: '<rect x="60" y="60" width="90" height="60" fill="#d4d4d4"/><path d="M30 60H175" stroke="#111" stroke-width="3.5"/><path d="M60 60V120M150 60V120" stroke="#111" stroke-dasharray="4 3"/>' + txt(105, 98, 'q', {size: 18, ltr: true}),
			q: '<path d="M30 115L175 30" stroke="#111" stroke-width="3.5"/><path d="M80 86H130V57" stroke="#111" stroke-width="1.6" stroke-dasharray="4 3" fill="none"/>' + txt(105, 102, 'Δt', {size: 14, ltr: true}) + txt(142, 76, 'Δq', {size: 14, ltr: true, anchor: 'start'}),
		};
		return S(210, 135, ax + P[kind], 'גרף');
	},
	// Closing board: a current-time graph with numbers. Constant I from 0 to t; the shaded area is q.
	graphNum: (I, t) => S(260, 170, `${arrowDefs}${arr(50, 140, 235, 140, 2)}${arr(50, 150, 50, 12, 2)}
		<rect x="50" y="60" width="150" height="80" fill="#d4d4d4"/><path d="M50 60H200" stroke="#111" stroke-width="3.5"/><path d="M200 60V140" stroke="#111" stroke-dasharray="4 3"/>
		${txt(44, 66, I, {size: 15, ltr: true, anchor: 'end'})}${txt(200, 160, t, {size: 15, ltr: true})}${txt(50, 160, '0', {size: 15, ltr: true})}
		${txt(238, 160, 't (s)', {size: 15, ltr: true, anchor: 'end'})}${txt(44, 20, 'I (A)', {size: 15, ltr: true, anchor: 'end'})}${txt(125, 108, 'q', {size: 20, ltr: true})}`, 'גרף זרם לפי זמן'),
	// Closing board: a wire between two potentials, with blank arrows for the class to complete.
	ends: (a, b) => S(420, 120, `${arrowDefs}${wireBox(70, 45, 280, 26)}<circle cx="70" cy="58" r="6" fill="#111"/><circle cx="350" cy="58" r="6" fill="#111"/>
		${txt(40, 64, a, {size: 18, ltr: true})}${txt(382, 64, b, {size: 18, ltr: true})}
		<path d="M150 25H270M150 100H270" stroke="#111" stroke-width="2" stroke-dasharray="6 5"/>${txt(210, 18, 'הזרם: ?', {size: 14})}${txt(210, 118, 'האלקטרונים: ?', {size: 14})}`, 'תיל בין שני פוטנציאלים'),
	// Board 7: the effects of the current.
	electrolysis: () => {
		let b = arrowDefs + `<path d="M30 50V170H330V50" fill="none" stroke="#111" stroke-width="2.5"/><path d="M30 85H330" stroke="#999" stroke-width="1.5" stroke-dasharray="6 4"/>
			<rect x="60" y="30" width="16" height="120" fill="#fff" stroke="#111" stroke-width="2"/><rect x="284" y="30" width="16" height="120" fill="#fff" stroke="#111" stroke-width="2"/>
			${txt(68, 22, '+', {size: 20})}${txt(292, 22, '−', {size: 20})}`;
		[[150, 105], [200, 140]].forEach(([x, y]) => { b += ion(x, y, 10); b += arr(x + 14, y, x + 44, y, 2); });
		[[210, 115], [150, 150]].forEach(([x, y]) => { b += `<circle cx="${x}" cy="${y}" r="10" fill="#fff" stroke="#111" stroke-width="2"/><path d="M${x - 5} ${y}h10" stroke="#111" stroke-width="2"/>`; b += arr(x - 14, y, x - 44, y, 2); });
		return S(360, 205, b, 'זרם בתמיסה');
	},
	compass: () => S(220, 150, `${arrowDefs}<path d="M110 10V140" stroke="#111" stroke-width="4"/>${arr(124, 120, 124, 30, 2)}${txt(140, 80, 'I', {size: 18, ltr: true, anchor: 'start'})}
		<circle cx="50" cy="75" r="34" fill="none" stroke="#111" stroke-width="2"/><path d="M50 75L72 50" stroke="#111" stroke-width="4"/><path d="M50 75L28 100" stroke="#999" stroke-width="4"/><circle cx="50" cy="75" r="3.5" fill="#111"/>`, 'מצפן ליד תיל'),
	heat: () => S(220, 150, `<path d="M20 100H200" stroke="#111" stroke-width="5"/>${[50, 90, 130, 170].map((x) => `<path d="M${x} 85c-8-10 8-18 0-28s8-18 0-28" fill="none" stroke="#777" stroke-width="2"/>`).join('')}`, 'חום'),
};
