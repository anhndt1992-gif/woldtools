'use client';
import { tcvnToUni, vniToUni, guessEncoding } from './text';
export const zipOf = async (f: Blob) => { const Z = (await import('jszip')).default; return Z.loadAsync(await f.arrayBuffer()); };
const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const PARTS = /^word\/(document|header\d*|footer\d*|footnotes|endnotes|comments)\.xml$/;
const xml = (s: string) => new DOMParser().parseFromString(s, 'application/xml'), str = (d: Document) => { const s = new XMLSerializer().serializeToString(d); return s.startsWith('<?xml') ? s : `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n${s}`; };
const own = (p: Element) => [...p.getElementsByTagNameNS(W, 't')].filter((t) => { let e = t.parentElement; while (e && !(e.namespaceURI === W && e.localName === 'p')) e = e.parentElement; return e === p; });
const setT = (t: Element, s: string) => { t.textContent = s; if (/^\s|\s$/.test(s)) t.setAttribute('xml:space', 'preserve'); };
export const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
export const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export type Pair = { from: string; to: string };
/** Thay chữ trong Word, kể cả khi Word cắt một từ thành nhiều đoạn định dạng */
export async function replaceDocx(f: Blob, pairs: Pair[], o: { word: boolean; exact: boolean }) {
  const z = await zipOf(f); if (!z.file('word/document.xml')) throw new Error('Đây không phải file Word .docx.'); let n = 0; const res = pairs.filter((p) => p.from).map((p) => [new RegExp(o.word ? `(?<![\\p{L}\\p{N}])${escRe(p.from.normalize('NFC'))}(?![\\p{L}\\p{N}])` : escRe(p.from.normalize('NFC')), o.exact ? 'gu' : 'giu'), p.to.normalize('NFC')] as const);
  for (const name of Object.keys(z.files).filter((x) => PARTS.test(x))) { const d = xml(await z.file(name)!.async('string')); let touched = false; for (const p of [...d.getElementsByTagNameNS(W, 'p')]) { const ts = own(p); if (!ts.length) continue; let v = ts.map((t) => (t.textContent ?? '').normalize('NFC')), hit = false;
        for (const [re, to] of res) { const full = v.join(''), ms = [...full.matchAll(re)]; if (!ms.length) continue; hit = true; n += ms.length; const at: number[] = []; let s = 0; for (const x of v) { at.push(s); s += x.length; } for (const m of ms.reverse()) { const a = m.index, b = a + m[0].length; let first = true; v = v.map((x, i) => { const S = at[i], E = S + x.length; if (E <= a || S >= b) return x; const l = x.slice(0, Math.max(0, a - S)), r = x.slice(Math.max(0, Math.min(x.length, b - S))); const y = l + (first ? to : '') + r; first = false; return y; }); let q = 0; v.forEach((x, i) => { at[i] = q; q += x.length; }); } }
        if (hit) { ts.forEach((t, i) => setT(t, v[i])); touched = true; } } if (touched) z.file(name, str(d)); }
  return { blob: await z.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: DOCX }), n };
}
const enc = (f?: string | null) => (!f ? null : /^\.vn/i.test(f) ? 'tcvn3' : /^vni[- ]/i.test(f) ? 'vni' : 'unicode');
export const convert = (s: string, e: string) => (e === 'tcvn3' ? tcvnToUni(s) : e === 'vni' ? vniToUni(s) : s);
const newFont = (s: string) => s.replace(/(["'>])(\.Vn[^"'<]*|VNI[- ][^"'<]*)(["'<])/gi, (_, a, f, b) => `${a}${/arial|helve|avant/i.test(f) ? 'Arial' : 'Times New Roman'}${b}`);
export async function fixDocx(f: Blob) {
  const z = await zipOf(f); if (!z.file('word/document.xml')) throw new Error('Đây không phải file Word .docx.'); const sty = z.file('word/styles.xml') ? xml(await z.file('word/styles.xml')!.async('string')) : null, fonts = new Map<string, string>(), base = new Map<string, string>(); const rf = (e?: Element | null) => { const r = e?.getElementsByTagNameNS(W, 'rFonts')[0]; return r ? r.getAttributeNS(W, 'ascii') || r.getAttributeNS(W, 'hAnsi') : null; };
  const def = rf(sty?.getElementsByTagNameNS(W, 'rPrDefault')[0]); let norm = ''; for (const s of sty ? [...sty.getElementsByTagNameNS(W, 'style')] : []) { const id = s.getAttributeNS(W, 'styleId') ?? '', fo = rf(s), b = s.getElementsByTagNameNS(W, 'basedOn')[0]?.getAttributeNS(W, 'val'); if (fo) fonts.set(id, fo); if (b) base.set(id, b); if (s.getAttributeNS(W, 'default') === '1' && s.getAttributeNS(W, 'type') === 'paragraph') norm = id; }
  const styleFont = (id?: string | null) => { let k = id || norm; for (let i = 0; i < 12 && k; i++) { if (fonts.has(k)) return fonts.get(k)!; k = base.get(k) ?? ''; } return def; }; let n = 0;
  for (const name of Object.keys(z.files).filter((x) => PARTS.test(x))) { const d = xml(await z.file(name)!.async('string')); for (const p of [...d.getElementsByTagNameNS(W, 'p')]) { const ps = p.getElementsByTagNameNS(W, 'pStyle')[0]?.getAttributeNS(W, 'val'), ts = own(p), guess = guessEncoding(ts.map((t) => t.textContent).join('')); for (const t of ts) { const r = t.parentElement!, rs = r.getElementsByTagNameNS(W, 'rStyle')[0]?.getAttributeNS(W, 'val'), fo = rf(r) ?? (rs && fonts.get(rs)) ?? styleFont(ps), e = enc(fo), s = t.textContent ?? '', use = e === 'tcvn3' || e === 'vni' ? e : guess; if (use === 'unicode' || !s) continue; let c = convert(s, use); if (use === 'tcvn3' && /^\.vn.*h$/i.test(fo ?? '')) c = c.toLocaleUpperCase('vi'); if (c !== s) { n++; setT(t, c); } } } z.file(name, newFont(str(d))); }
  for (const s of ['word/styles.xml', 'word/fontTable.xml', 'word/numbering.xml', 'word/theme/theme1.xml']) if (z.file(s)) z.file(s, newFont(await z.file(s)!.async('string'))); return { blob: await z.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: DOCX }), n };
}
export async function fixXlsx(f: Blob) {
  const z = await zipOf(f); if (!z.file('xl/workbook.xml')) throw new Error('Đây không phải file Excel .xlsx.'); const st = (await z.file('xl/styles.xml')?.async('string')) ?? '', main = /val="\.Vn/i.test(st) ? 'tcvn3' : /val="VNI/i.test(st) ? 'vni' : ''; let n = 0;
  for (const name of Object.keys(z.files).filter((x) => /^xl\/(sharedStrings|worksheets\/sheet\d+)\.xml$/.test(x))) { const d = xml(await z.file(name)!.async('string')); let ch = false; for (const t of [...d.getElementsByTagName('t')]) { const s = t.textContent ?? '', g = guessEncoding(s), e = g === 'unicode' ? '' : main || g; if (!e) continue; const c = convert(s, e); if (c !== s) { setT(t, c); n++; ch = true; } } if (ch) z.file(name, str(d)); }
  if (st) z.file('xl/styles.xml', newFont(st)); if (z.file('xl/sharedStrings.xml')) z.file('xl/sharedStrings.xml', newFont(await z.file('xl/sharedStrings.xml')!.async('string'))); return { blob: await z.generateAsync({ type: 'blob', compression: 'DEFLATE' }), n };
}
/** Nối nhiều bản Word cùng mẫu thành một file, mỗi bản sang trang mới */
export async function joinSame(parts: Uint8Array[]) {
  const Z = (await import('jszip')).default, z = await Z.loadAsync(parts[0]), cut = (s: string) => { const a = s.indexOf('<w:body>') + 8, sec = s.lastIndexOf('<w:sectPr'), b = s.lastIndexOf('</w:body>'), e = sec > a && !s.slice(sec, b).includes('</w:p>') ? sec : b; return [s.slice(0, a), s.slice(a, e), s.slice(e)]; }; const [h, first, tail] = cut(await z.file('word/document.xml')!.async('string')), all = [first]; for (const p of parts.slice(1)) all.push(cut(await (await Z.loadAsync(p)).file('word/document.xml')!.async('string'))[1]);
  z.file('word/document.xml', h + all.join('<w:p><w:r><w:br w:type="page"/></w:r></w:p>') + tail); return z.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: DOCX });
}
export async function docxText(f: Blob) { const m = await import('mammoth'); try { return (await m.extractRawText({ arrayBuffer: await f.arrayBuffer() })).value.replace(/\n{2,}/g, '\n').normalize('NFC').trim(); } catch { throw new Error('Không đọc được file Word này. File .doc đời cũ cần mở bằng Word rồi lưu thành .docx.'); } }
