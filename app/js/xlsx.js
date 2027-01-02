// A real Excel file (.xlsx), made in the browser: nothing is sent anywhere. No library.
//   await xlsx([{name: 'תלמידים', head: ['שם', ...], width: [20, ...], rows: [[...]]}]) → Blob
// A cell is a text, a number, a Date, true/false, or null.
const X = (s) => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const day = (d) => (d.getTime() - d.getTimezoneOffset() * 60000) / 864e5 + 25569; // Excel counts days, in local time
const col = (i) => (i >= 26 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + (i % 26));
const cell = (v, r, c) => { const at = `r="${col(c)}${r}"`; if (v == null || v === '') return ''; if (v instanceof Date) return isNaN(v) ? '' : `<c ${at} s="2"><v>${day(v)}</v></c>`; if (typeof v === 'number') return Number.isFinite(v) ? `<c ${at}><v>${v}</v></c>` : ''; if (typeof v === 'boolean') v = v ? 'כן' : 'לא'; return `<c ${at} t="inlineStr"><is><t xml:space="preserve">${X(v)}</t></is></c>`; };
const MAX = 1000000; // rows on one sheet (Excel stops at 1,048,576)
const enc = new TextEncoder();

function* sheet(s) {
	const end = `${col(s.head.length - 1)}${s.rows.length + 1}`;
	yield `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${s.head.map((_, i) => `<col min="${i + 1}" max="${i + 1}" width="${s.width?.[i] ?? 14}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1">${s.head.map((h, i) => `<c r="${col(i)}1" s="1" t="inlineStr"><is><t>${X(h)}</t></is></c>`).join('')}</row>`;
	for (let i = 0; i < s.rows.length; i += 2000) yield s.rows.slice(i, i + 2000).map((r, k) => `<row r="${i + k + 2}">${r.map((v, c) => cell(v, i + k + 2, c)).join('')}</row>`).join('');
	yield `</sheetData><autoFilter ref="A1:${end}"/></worksheet>`;
}

const T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
async function pack(name, parts) { // one file of the zip: its bytes, sum and sizes
	let crc = 0xFFFFFFFF, size = 0; const bytes = [];
	for (const p of parts) { const b = enc.encode(p); for (let i = 0; i < b.length; i++) crc = T[(crc ^ b[i]) & 255] ^ (crc >>> 8); size += b.length; bytes.push(b); await 0; }
	let blob = new Blob(bytes), method = 0;
	if ('CompressionStream' in window) try { blob = await new Response(blob.stream().pipeThrough(new CompressionStream('deflate-raw'))).blob(); method = 8; } catch { blob = new Blob(bytes); }
	return {name: enc.encode(name), blob, method, crc: (crc ^ 0xFFFFFFFF) >>> 0, size, zip: blob.size};
}
function head(f, at) { // at = null: before the file; a number: in the list at the end
	const end = at !== null, b = new DataView(new ArrayBuffer(end ? 46 : 30)); let o = 0; const w2 = (v) => { b.setUint16(o, v, true); o += 2; }, w4 = (v) => { b.setUint32(o, v, true); o += 4; };
	w4(end ? 0x02014b50 : 0x04034b50); if (end) w2(20); w2(20); w2(0x0800); w2(f.method); w2(0); w2(0x21); w4(f.crc); w4(f.zip); w4(f.size); w2(f.name.length); w2(0); if (end) { w2(0); w2(0); w2(0); w4(0); w4(at); }
	return new Blob([b.buffer, f.name]);
}

export async function xlsx(sheets) {
	const S = sheets.flatMap((s) => (s.rows.length <= MAX ? [s] : Array.from({length: Math.ceil(s.rows.length / MAX)}, (_, i) => ({...s, name: `${s.name} ${i + 1}`, rows: s.rows.slice(i * MAX, (i + 1) * MAX)}))));
	const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', P = 'http://schemas.openxmlformats.org/package/2006', M = 'application/vnd.openxmlformats-officedocument.spreadsheetml', H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
	const files = [
		['[Content_Types].xml', [`${H}<Types xmlns="${P}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${M}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${M}.styles+xml"/>${S.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${M}.worksheet+xml"/>`).join('')}</Types>`]],
		['_rels/.rels', [`${H}<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`]],
		['xl/workbook.xml', [`${H}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${S.map((s, i) => `<sheet name="${X(s.name).slice(0, 31)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`]],
		['xl/_rels/workbook.xml.rels', [`${H}<Relationships xmlns="${P}/relationships">${S.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${S.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`]],
		['xl/styles.xml', [`${H}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy hh:mm"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE3EEFD"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="164" applyNumberFormat="1"/></cellXfs></styleSheet>`]],
		...S.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheet(s)]),
	];
	const out = [], list = []; let at = 0;
	for (const [n, parts] of files) { const f = await pack(n, parts), h = head(f, null); out.push(h, f.blob); list.push(head(f, at)); at += h.size + f.zip; }
	const size = list.reduce((a, b) => a + b.size, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, list.length, true); e.setUint16(10, list.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
	return new Blob([...out, ...list, e.buffer], {type: `${M}.sheet`});
}
