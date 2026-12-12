// A+-Hub icons: one hand-drawn set in the language of the logo (flat, chunky, rounded shapes;
// the yellow plus as the accent; a dark offset shadow like the logo's plus). It replaces system
// emoji everywhere: every lesson and the portal load this one file, so a page never shows a
// phone's emoji (they differ per phone and look generic).
// How it works: a watcher swaps each known emoji in the page's text for our drawing as the page
// changes. The emoji stays inside, invisible, so code that reads textContent still works.
// Source: units/icons.js. Copies: lessons/*-world/js/icons.js (build-site refreshes them on the
// site); unit players inline it (units/build-player.mjs).
(() => {
	const Y = '#FFC928', I = '#8FD3FF', S = '#5EE0C0', A = '#FF8FA3', K = '#0A1356', B = '#24369F', C = 'currentColor';
	// [color, path, strokeWidth?]: with a stroke width the path is a line, otherwise a filled shape.
	const ring = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
	const rr = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
	const PLUS = 'M9.6 2.5h4.8c.9 0 1.6.7 1.6 1.6V8h3.9c.9 0 1.6.7 1.6 1.6v4.8c0 .9-.7 1.6-1.6 1.6H16v3.9c0 .9-.7 1.6-1.6 1.6H9.6c-.9 0-1.6-.7-1.6-1.6V16H4.1c-.9 0-1.6-.7-1.6-1.6V9.6c0-.9.7-1.6 1.6-1.6H8V4.1c0-.9.7-1.6 1.6-1.6z';
	const BUBBLE = 'M4.5 3.5h15c1.4 0 2.5 1.1 2.5 2.5v9c0 1.4-1.1 2.5-2.5 2.5H13l-5 4v-4H4.5C3.1 17.5 2 16.4 2 15V6c0-1.4 1.1-2.5 2.5-2.5z';
	const Q = [[K, 'M9.6 8.2a2.4 2.4 0 1 1 3.3 2.3c-.6.3-.9.7-.9 1.3v.4', 2], [K, ring(12, 14.4, 1.1)]];
	const face = (fill, eyes, mouth) => [[fill, ring(12, 12, 10)], ...eyes, ...mouth];
	const DOT_EYES = [[K, ring(8.7, 9.8, 1.35)], [K, ring(15.3, 9.8, 1.35)]];
	const TRAY = 'M2.5 13.5h5l1.6 3h5.8l1.6-3h5v5.5c0 1.4-1.1 2.5-2.5 2.5H5c-1.4 0-2.5-1.1-2.5-2.5z';
	const SPEAKER = [C, 'M3 9.2c0-.7.5-1.2 1.2-1.2h2.6L11 4.3c.7-.6 1.7-.1 1.7.8v13.8c0 .9-1 1.4-1.7.8L6.8 16H4.2c-.7 0-1.2-.5-1.2-1.2z'];
	const ICONS = {
		turtle: [[C, rr(3, 13.6, 18.4, 2.8, 1.4)], [C, rr(5.2, 14.5, 3.4, 4.6, 1.5)], [C, rr(14.6, 14.5, 3.4, 4.6, 1.5)],
			[C, ring(20.6, 12.6, 2.3)], [C, 'M3.6 14.2L1.2 15.6l2.6.8z'],
			[Y, 'M3.8 14.2c0-4.9 3.6-8.2 8-8.2s8 3.3 8 8.2z'], [K, 'M11 8h1.6v1.9h1.9v1.6h-1.9v1.9H11v-1.9H9.1V9.9H11z'], [K, ring(21.3, 12.1, .55)]],
		rocket: [[Y, 'M7.6 11.2L4 15v3.8l3.6-2.1zM16.4 11.2L20 15v3.8l-3.6-2.1z'], [A, 'M9.3 17.2h5.4c0 2.4-1.2 4-2.7 5-1.5-1-2.7-2.6-2.7-5z'], [Y, 'M10.8 17.2h2.4c0 1.3-.5 2.2-1.2 2.8-.7-.6-1.2-1.5-1.2-2.8z'],
			[C, 'M12 1.6c3.1 2.3 4.7 6 4.7 10.1v5.1c0 .5-.4.9-.9.9H8.2c-.5 0-.9-.4-.9-.9v-5.1c0-4.1 1.6-7.8 4.7-10.1z'], [I, ring(12, 9.2, 2)], [K, ring(12, 9.2, .8)], [Y, rr(9.6, 13.6, 4.8, 1.5, .7)]],
		book: [[C, 'M2.5 5.4c3.1-1 6.1-.7 8.6 1v13.2c-2.5-1.6-5.5-2-8.6-1z'], [C, 'M21.5 5.4c-3.1-1-6.1-.7-8.6 1v13.2c2.5-1.6 5.5-2 8.6-1z'],
			[B, 'M5 9.6c1.6-.3 3-.1 4 .5M5 12.6c1.6-.3 3-.1 4 .5M15 10.1c1-.6 2.4-.8 4-.5', 1.2], [Y, 'M15.6 4.6v5.9l1.6-1.2 1.6 1.2V4.4z']],
		sound: [SPEAKER, [Y, 'M15.6 9a4.1 4.1 0 0 1 0 6M18.6 6.3a8 8 0 0 1 0 11.4', 2.2]],
		soundLow: [SPEAKER, [Y, 'M15.6 9a4.1 4.1 0 0 1 0 6', 2.2]],
		mute: [SPEAKER, [A, 'M15.4 9.4l5.2 5.2M20.6 9.4l-5.2 5.2', 2.3]],
		lock: [[C, 'M7.6 10.8V8.2a4.4 4.4 0 0 1 8.8 0v2.6', 2.6], [Y, rr(4.6, 10.4, 14.8, 11.1, 2.6)], [K, ring(12, 15, 1.6)], [K, rr(11.2, 15.2, 1.6, 3.6, .8)]],
		point: [[Y, 'M21.5 10.2v3.6c0 .7-.5 1.2-1.2 1.2H12v3.4c0 1-1.2 1.6-2 .9L2.9 13a1.3 1.3 0 0 1 0-2l7.1-6.3c.8-.7 2-.1 2 .9V9h8.3c.7 0 1.2.5 1.2 1.2z']],
		drag: [[Y, 'M1.8 12l5.1-5.1v3.3h10.2V6.9l5.1 5.1-5.1 5.1v-3.3H6.9v3.3z']],
		bulb: [[C, rr(9, 17.6, 6, 4, 1.4)], [Y, 'M12 2.2a6.8 6.8 0 0 0-4.1 12.3c.6.5 1 1.2 1 1.9v.6h6.2v-.6c0-.7.4-1.4 1-1.9A6.8 6.8 0 0 0 12 2.2z'], [C, 'M9.4 7.6a3.4 3.4 0 0 1 2.4-1.9', 1.4]],
		target: [[C, ring(12, 12, 9.8)], [B, ring(12, 12, 6.6)], [C, ring(12, 12, 3.6)], [Y, ring(12, 12, 2)]],
		cursor: [[C, 'M4.6 2.9l15 7.1c.8.4.7 1.5-.1 1.8l-6 1.9-2.1 5.8c-.3.8-1.4.8-1.8.1L3.2 4.3c-.4-.8.5-1.7 1.4-1.4z'], [Y, ring(17.8, 18.4, 3.4)]],
		battery: [[C, rr(2.2, 6.6, 17.6, 10.8, 2.6)], [C, rr(19, 9.8, 2.8, 4.4, 1)], [K, rr(4.2, 8.6, 13.6, 6.8, 1.4)], [S, rr(5.4, 9.8, 8.6, 4.4, .9)]],
		camera: [[C, 'M8.2 7.2l1.5-2.4c.3-.4.7-.6 1.2-.6h2.2c.5 0 .9.2 1.2.6l1.5 2.4z'], [C, rr(2.4, 6.8, 19.2, 13.6, 3)], [K, ring(12, 13.6, 4.4)], [I, ring(12, 13.6, 2.5)], [Y, ring(18.1, 10.1, 1.1)]],
		plus: [[Y, PLUS]],
		plusEmpty: [[Y, PLUS, 1.6]],
		rise: [[C, rr(3, 13.5, 4.6, 7.5, 1.3)], [C, rr(9.7, 9.5, 4.6, 11.5, 1.3)], [Y, rr(16.4, 4.5, 4.6, 16.5, 1.3)]],
		warn: [[Y, 'M12 2.9c.7 0 1.4.4 1.8 1l7.6 13.5c.8 1.4-.2 3.1-1.8 3.1H4.4c-1.6 0-2.6-1.7-1.8-3.1L10.2 3.9c.4-.6 1.1-1 1.8-1z'], [K, rr(10.9, 8.2, 2.2, 6.4, 1.1)], [K, ring(12, 17.2, 1.25)]],
		hourglass: [[C, rr(4.8, 2.2, 14.4, 2.7, 1.3)], [C, rr(4.8, 19.1, 14.4, 2.7, 1.3)],
			[I, 'M6.8 4.9h10.4c0 3.6-2.6 5.4-3.7 7.1 1.1 1.7 3.7 3.5 3.7 7.1H6.8c0-3.6 2.6-5.4 3.7-7.1C9.4 10.3 6.8 8.5 6.8 4.9z'], [Y, 'M9.2 18.8c.6-1.9 1.9-2.9 2.8-3.5.9.6 2.2 1.6 2.8 3.5z']],
		skip: [[C, 'M13.2 5.6v12.8c0 .8-.9 1.2-1.5.7L4.6 12.8c-.5-.4-.5-1.2 0-1.6l7.1-6.3c.6-.5 1.5-.1 1.5.7z'], [C, 'M21.4 5.6v12.8c0 .8-.9 1.2-1.5.7l-7-6.3'], [Y, rr(1.6, 5.2, 2.6, 13.6, 1.3)]],
		flame: [[Y, 'M12 2.2c1.1 3.3 5.8 5.4 5.8 11.3a5.8 5.8 0 0 1-11.6 0c0-2.7 1.4-4.5 2.6-5.8.2 1.7 1 2.8 2.1 3.3C10.5 8.2 10.9 5.1 12 2.2z'], [C, 'M12 12.2c1.4 1.5 2.8 2.7 2.8 4.7a2.8 2.8 0 0 1-5.6 0c0-1.8 1.4-3.1 2.8-4.7z']],
		medal: [[I, 'M6.5 2.2h4.2l2.1 6.4H8.6z'], [A, 'M17.5 2.2h-4.2l-2.1 6.4h4.2z'], [Y, ring(12, 15.2, 6.4)], [K, 'M11 12h2v2.2h2.2v2H13v2.2h-2v-2.2H8.8v-2H11z']],
		trophy: [[Y, 'M7 9.8a4.8 4.8 0 0 1-3-4.4V4.6h3M17 9.8a4.8 4.8 0 0 0 3-4.4V4.6h-3', 1.9], [Y, 'M6.8 2.6h10.4v5.6a5.2 5.2 0 0 1-10.4 0z'], [Y, rr(10.9, 12.6, 2.2, 4.2, .5)], [C, rr(7.2, 16.4, 9.6, 4.8, 1.4)]],
		crown: [[Y, 'M2.8 7.6l4.8 4.2L12 4.6l4.4 7.2 4.8-4.2-1.7 10.9c-.1.6-.6 1.1-1.2 1.1H5.7c-.6 0-1.1-.5-1.2-1.1z'], [K, ring(12, 15, 1.4)]],
		heart: [[A, 'M12 20.6S2.8 15.2 2.8 8.9a4.6 4.6 0 0 1 9.2-1 4.6 4.6 0 0 1 9.2 1c0 6.3-9.2 11.7-9.2 11.7z']],
		gift: [[I, rr(3.8, 10.8, 16.4, 10.2, 1.8)], [C, rr(2.4, 7, 19.2, 4.6, 1.5)], [Y, rr(10.6, 7, 2.8, 14, .6)], [Y, 'M12 7c-1-3.1-5.2-3.6-5.2-1.4S10 7 12 7c1-3.1 5.2-3.6 5.2-1.4S14 7 12 7z', 1.6]],
		note: [[C, rr(3.4, 2.4, 13.6, 18, 2.2)], [B, 'M6.4 7h7.6M6.4 10.6h7.6M6.4 14.2h4.4', 1.5], [Y, 'M20.4 10.2l2 2-8.1 8.1-3.1.9.9-3.1z']],
		send: [[C, TRAY], [Y, 'M12 2.2l5.2 5.2H14v5.4h-4V7.4H6.8z']],
		download: [[C, TRAY], [Y, 'M12 14.2l5.2-5.2H14V2.6h-4V9H6.8z']],
		phone: [[C, rr(6.4, 1.8, 11.2, 20.4, 2.6)], [K, rr(8, 4.4, 8, 13.6, 1)], [Y, rr(10.4, 19.2, 3.2, 1.4, .7)]],
		telescope: [[C, 'M10.4 15.2l-3 6.2M10.4 15.2l3 6.2', 1.9], [C, 'M2.6 14.4l13.2-6.1 1.8 4-13.2 6.1z'], [Y, 'M15.8 8.3l3.6-1.7 1.8 4-3.6 1.7z']],
		// App screens (2026-12-12): who am I, the teacher's tools, the live class.
		student: [[I, 'M5 10.5c0-3.9 3.1-7 7-7s7 3.1 7 7v8.2c0 1.5-1.2 2.8-2.8 2.8H7.8C6.2 21.5 5 20.3 5 18.7z'], [B, rr(8, 12.6, 8, 5.4, 1.6)], [Y, 'M11.2 13.4h1.6v1.4h1.4v1.6h-1.4v1.4h-1.6v-1.4H9.8v-1.6h1.4z'], [C, 'M9 3.9c0-1.2 1.3-1.9 3-1.9s3 .7 3 1.9', 1.8]],
		teacher: [[C, rr(2.5, 3, 19, 13, 2)], [K, rr(4.3, 4.8, 15.4, 9.4, 1.2)], [Y, 'M7 11.6l3-3 2.4 2.2 4-4.2', 2], [C, 'M8 20.8l4-4.6 4 4.6', 2]],
		parent: [[I, 'M12 2.8l9.2 7.6c.6.5.3 1.4-.5 1.4H19v8.1c0 .9-.7 1.6-1.6 1.6H6.6c-.9 0-1.6-.7-1.6-1.6v-8.1H3.3c-.8 0-1.1-.9-.5-1.4z'], [Y, 'M12 19.6c-3.4-2.3-5.2-4.2-5.2-6.2 0-1.6 1.2-2.7 2.6-2.7 1.1 0 2 .6 2.6 1.5.6-.9 1.5-1.5 2.6-1.5 1.4 0 2.6 1.1 2.6 2.7 0 2-1.8 3.9-5.2 6.2z']],
		gear: [[C, 'M10.3 2.2h3.4l.5 2.6 1.9.8 2.2-1.5 2.4 2.4-1.5 2.2.8 1.9 2.6.5v3.4l-2.6.5-.8 1.9 1.5 2.2-2.4 2.4-2.2-1.5-1.9.8-.5 2.6h-3.4l-.5-2.6-1.9-.8-2.2 1.5-2.4-2.4 1.5-2.2-.8-1.9-2.6-.5v-3.4l2.6-.5.8-1.9-1.5-2.2 2.4-2.4 2.2 1.5 1.9-.8z'], [K, ring(12, 12, 3.6)], [Y, ring(12, 12, 1.7)]],
		live: [[A, ring(12, 12, 3.4)], [C, 'M7.4 7.4a6.5 6.5 0 0 0 0 9.2M16.6 7.4a6.5 6.5 0 0 1 0 9.2', 2.1], [C, 'M4.4 4.4a10.7 10.7 0 0 0 0 15.2M19.6 4.4a10.7 10.7 0 0 1 0 15.2', 2.1]],
		users: [[I, ring(8.5, 7.6, 3.4)], [I, 'M2 19.4c0-3.8 2.9-6.4 6.5-6.4s6.5 2.6 6.5 6.4c0 .6-.5 1.1-1.1 1.1H3.1c-.6 0-1.1-.5-1.1-1.1z'], [Y, ring(16.6, 8.6, 2.8)], [Y, 'M15.8 13.1c3.6-.4 6.2 2 6.2 5.4 0 .5-.4.9-.9.9h-4.3c0-2.4-.4-4.6-1-6.3z']],
		chart: [[C, 'M3 3.5v17h17.5', 2], [I, rr(6, 12, 3.2, 6.5, 1)], [S, rr(11, 8.5, 3.2, 10, 1)], [Y, rr(16, 5, 3.2, 13.5, 1)]],
		clock: [[C, ring(12, 12.8, 8.6)], [K, ring(12, 12.8, 6.6)], [Y, 'M12 8.6v4.4l3 2', 2.1], [C, rr(9.6, 1.8, 4.8, 2.2, 1)]],
		message: [[I, BUBBLE], [K, ring(7.6, 10.4, 1.2)], [K, ring(12, 10.4, 1.2)], [K, ring(16.4, 10.4, 1.2)]],
		map: [[C, 'M2.5 5.6l6-2.4 7 2.6 6-2.4v15l-6 2.4-7-2.6-6 2.4z'], [K, 'M8.5 3.2v15M15.5 5.8v15', 1.2], [Y, PLUS.replace(/[\d.]+/g, (n) => (+n * .42).toFixed(2)).replace(/^M[\d.]+ [\d.]+/, 'M10.2 7.3')]],
		sword: [[I, 'M19.8 2.2l2 2-10.2 10.2-2-2z'], [Y, 'M6.2 12.2l5.6 5.6-1.4 1.4-1.9-1.2-3.5 3.5-1.6-1.6 3.5-3.5-1.2-1.9z']],
		shield: [[I,'M12 2.2l8.3 3.1v6.1c0 5.2-3.6 8.9-8.3 10.4-4.7-1.5-8.3-5.2-8.3-10.4V5.3z'], [Y, 'M10.9 7.6h2.2v3.2h3.2V13h-3.2v3.2h-2.2V13H7.7v-2.2h3.2z']],
		compass: [[C, ring(12, 12, 9.8)], [K, ring(12, 12, 7.6)], [A, 'M12 4.9l2.4 7.1H9.6z'], [C, 'M12 19.1l2.4-7.1H9.6z']],
		bolt: [[Y, 'M13.6 1.8L4.8 13.6h6.4L9.6 22.2l9.6-12.6h-6.4z']],
		face1: face(A, [[K, 'M7.3 8.4l2.7 1.6-2.7 1.6M16.7 8.4L14 10l2.7 1.6', 1.6]], [[K, 'M8.4 17.2c2.1-2.2 5.1-2.2 7.2 0', 1.8]]),
		face2: face(A, DOT_EYES, [[K, 'M8.4 16.8c2.1-1.9 5.1-1.9 7.2 0', 1.8]]),
		face3: face(I, DOT_EYES, [[K, 'M8.4 15.4h7.2', 1.8]]),
		face4: face(S, DOT_EYES, [[K, 'M8.4 14.2c2.1 2.2 5.1 2.2 7.2 0', 1.8]]),
		face5: face(S, DOT_EYES, [[K, 'M7.3 13.2h9.4a4.7 4.7 0 0 1-9.4 0z']]),
		ask: [[I, BUBBLE], ...Q],
		predict: [[Y, BUBBLE], ...Q],
		think: [[A, BUBBLE], ...Q],
		eyes: [[C, 'M8 7.2c2 0 3.4 2.1 3.4 4.8s-1.4 4.8-3.4 4.8-3.4-2.1-3.4-4.8S6 7.2 8 7.2zM16 7.2c2 0 3.4 2.1 3.4 4.8s-1.4 4.8-3.4 4.8-3.4-2.1-3.4-4.8S14 7.2 16 7.2z'], [K, ring(9, 13, 1.6)], [K, ring(17, 13, 1.6)]],
		check: [[S, rr(2.6, 2.6, 18.8, 18.8, 4.6)], [K, 'M7.4 12.4l3.2 3.2 6-6.6', 2.4]],
		push: [[C, rr(17.4, 2.6, 4.2, 18.8, 1.3)], [Y, 'M1.8 9.6h8V6.4c0-.8.9-1.2 1.5-.7l5.6 5.4c.5.5.5 1.2 0 1.7l-5.6 5.4c-.6.5-1.5.1-1.5-.7v-3.1h-8z']],
		apart: [[Y, 'M1.6 12l5.3-5.1v3.1h3.6v4H6.9v3.1zM22.4 12l-5.3-5.1v3.1h-3.6v4h3.6v3.1z']],
		jump: [[C, rr(2.2, 19.6, 8.6, 2.2, 1.1)], [Y, 'M4.6 18.6c1.9-8.4 8.4-12.4 14-11.6', 2.6], [Y, 'M15.4 3.2l5.6 3.7-4.8 4.2z']],
		printer: [[I, rr(6.4, 2.6, 11.2, 6, 1)], [C, rr(2.4, 7.8, 19.2, 9.6, 2.2)], [K, rr(5.4, 13.6, 13.2, 1.7, .8)], [Y, rr(6.4, 14.4, 11.2, 7, 1)], [S, ring(18.4, 10.6, .9)]],
	};
	// Each emoji the pages use, and the drawing that stands for it.
	const MAP = {
		'🐢': 'turtle', '🚀': 'rocket', '📖': 'book', '📘': 'book', '🔊': 'sound', '🔈': 'soundLow', '🔇': 'mute', '🔒': 'lock',
		'👉': 'point', '👆': 'drag', '💡': 'bulb', '🎯': 'target', '✋': 'cursor', '🔋': 'battery', '📷': 'camera',
		'★': 'plus', '⭐': 'plus', '🌟': 'plus', '✨': 'plus', '☆': 'plusEmpty', '💪': 'rise', '⚠': 'warn', '⏳': 'hourglass', '⏭': 'skip',
		'🔥': 'flame', '🏅': 'medal', '🏆': 'trophy', '👑': 'crown', '💜': 'heart', '🎁': 'gift', '📝': 'note', '📤': 'send', '📱': 'phone',
		'🔭': 'telescope', '🛡': 'shield', '🧭': 'compass', '⚡': 'bolt', '😣': 'face1', '🙁': 'face2', '😐': 'face3', '🙂': 'face4', '😄': 'face5',
		'❓': 'ask', '🔮': 'predict', '🤔': 'think', '👀': 'eyes', '✅': 'check', '👐': 'push', '🛼': 'apart', '🦘': 'jump', '🖨': 'printer', '⬇': 'download',
		'🎒': 'student', '🏫': 'teacher', '🏠': 'parent', '⚙': 'gear', '📡': 'live', '👥': 'users', '📊': 'chart', '⏱': 'clock', '💬': 'message', '🗺': 'map', '⚔': 'sword',
	};
	const paint = (parts) => parts.map(([c, d, w]) => (w ? `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="${d}" fill="${c}"/>`)).join('');
	// The logo's shadow: the same shapes in dark ink, nudged down and to the side.
	const shade = (parts) => parts.filter(([c]) => c !== K && c !== B).map(([, d, w]) => (w ? `<path d="${d}" fill="none" stroke="#000" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="${d}" fill="#000"/>`)).join('');
	const svg = (name) => { const p = ICONS[name]; const flat = name === 'plusEmpty'; return `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${flat ? '' : `<g opacity=".38" transform="translate(1.1 1.3)">${shade(p)}</g>`}${paint(p)}</svg>`; };
	const css = document.createElement('style');
	css.textContent = '.ahi{display:inline-block;position:relative;width:1.2em;height:1.2em;vertical-align:-.24em;line-height:1}.ahi svg{width:100%;height:100%;display:block;overflow:visible}.ahi .ahi-t{position:absolute;inset:0;font-size:0;opacity:0;overflow:hidden}'
		+ `.badge-chip::before{content:""!important;display:inline-block;width:1.2em;height:1.2em;vertical-align:-.24em;background:url("data:image/svg+xml,${encodeURIComponent(svg('medal').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))}") center/contain no-repeat}`;
	(document.head || document.documentElement).appendChild(css);
	const keys = Object.keys(MAP).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
	const RE = new RegExp(`(${keys.join('|')})\\uFE0F?`, 'g');
	const SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|OPTION|TITLE|SVG|CANVAS|CODE|PRE)$/i;
	const make = (e) => { const s = document.createElement('span'); s.className = 'ahi'; s.setAttribute('aria-hidden', 'true'); s.innerHTML = svg(MAP[e]); const t = document.createElement('span'); t.className = 'ahi-t'; t.textContent = e; s.appendChild(t); return s; };
	const swapText = (n) => {
		const v = n.nodeValue; RE.lastIndex = 0; if (!RE.test(v)) return;
		const p = n.parentNode; if (!p || p.closest?.('.ahi') || SKIP.test(p.nodeName) || p.isContentEditable) return;
		const f = document.createDocumentFragment(); let last = 0; RE.lastIndex = 0;
		for (let m; (m = RE.exec(v));) { if (m.index > last) f.appendChild(document.createTextNode(v.slice(last, m.index))); f.appendChild(make(m[1])); last = m.index + m[0].length; }
		if (last < v.length) f.appendChild(document.createTextNode(v.slice(last)));
		p.replaceChild(f, n);
	};
	const sweep = (root) => {
		if (root.nodeType === 3) return swapText(root);
		if (root.nodeType !== 1 || SKIP.test(root.nodeName) || root.classList?.contains('ahi')) return;
		const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const list = [];
		for (let n; (n = w.nextNode());) list.push(n);
		list.forEach(swapText);
	};
	new MutationObserver((ms) => { for (const m of ms) { if (m.type === 'characterData') swapText(m.target); else m.addedNodes.forEach(sweep); } })
		.observe(document.documentElement, {childList: true, subtree: true, characterData: true});
	if (document.body) sweep(document.body); else document.addEventListener('DOMContentLoaded', () => sweep(document.body));
	// For pages that build markup themselves: AHI.svg('turtle').
	window.AHI = {svg, names: Object.keys(ICONS), map: MAP};
})();
