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
const roman = (n: number) => { let o = ''; for (const [v, c] of [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']] as const) while (n >= v) { o += c; n -= v; } return o; };
/** Số thứ tự theo kiểu của Word: 1, 01, a, A, i, I. Chữ cái quá 26 thì Word lặp lại: aa, bb. */
export const listNo = (n: number, f: string) => { const a = n > 0 ? String.fromCharCode(97 + ((n - 1) % 26)).repeat(Math.ceil(n / 26)) : ''; return f === 'none' ? '' : f === 'decimalZero' ? String(n).padStart(2, '0') : f === 'lowerLetter' ? a : f === 'upperLetter' ? a.toUpperCase() : f === 'lowerRoman' ? roman(n) : f === 'upperRoman' ? roman(n).toUpperCase() : String(n); };
type Lvl = { start: number; fmt: string; text: string; lgl: boolean; reset: number };
/** Word không ghi số "1.", "a)", "Điều 1." vào chữ mà tự đánh lúc mở file. Viết hẳn các số đó vào đầu đoạn để lấy chữ ra không bị mất. */
export async function writeNumbers(f: Blob): Promise<ArrayBuffer> {
  const z = await zipOf(f), nx = z.file('word/numbering.xml'), dx = z.file('word/document.xml'); if (!nx || !dx) return f.arrayBuffer();
  const kid = (e: Element | null | undefined, n: string) => (e ? Array.from(e.childNodes).find((c): c is Element => c.nodeType === 1 && (c as Element).namespaceURI === W && (c as Element).localName === n) : undefined), all = (e: Document | Element, n: string) => Array.from(e.getElementsByTagNameNS(W, n)), val = (e: Element | null | undefined, n = 'val') => e?.getAttributeNS(W, n) || '', on = (e?: Element) => !!e && !/^(0|false|off)$/.test(val(e));
  const nd = xml(await nx.async('string')), sd = z.file('word/styles.xml') ? xml(await z.file('word/styles.xml')!.async('string')) : null, d = xml(await dx.async('string'));
  const level = (l: Element): Lvl => ({ start: +(val(kid(l, 'start')) || 1), fmt: val(kid(l, 'numFmt')) || 'decimal', text: val(kid(l, 'lvlText')), lgl: on(kid(l, 'isLgl')), reset: kid(l, 'lvlRestart') ? +val(kid(l, 'lvlRestart')) : -1 });
  const styles = new Map<string, { num?: string; lvl?: number; base: string }>(); let norm = ''; for (const s of sd ? all(sd, 'style') : []) { const id = val(s, 'styleId'), n = kid(kid(s, 'pPr'), 'numPr'), l = val(kid(n, 'ilvl')); styles.set(id, { num: val(kid(n, 'numId')) || undefined, lvl: l ? +l : undefined, base: val(kid(s, 'basedOn')) }); if (val(s, 'default') === '1' && val(s, 'type') === 'paragraph') norm = id; }
  const abs = new Map<string, { lv: Map<number, Lvl>; by: Map<string, number>; link: string }>(); for (const a of all(nd, 'abstractNum')) { const lv = new Map<number, Lvl>(), by = new Map<string, number>(); for (const l of all(a, 'lvl')) { const n = +val(l, 'ilvl'); lv.set(n, level(l)); if (kid(l, 'pStyle')) by.set(val(kid(l, 'pStyle')), n); } abs.set(val(a, 'abstractNumId'), { lv, by, link: val(kid(a, 'numStyleLink')) }); }
  const nums = new Map<string, { abs: string; over: Map<number, { start?: number; lvl?: Lvl }> }>(); for (const n of all(nd, 'num')) { const over = new Map<number, { start?: number; lvl?: Lvl }>(); for (const o of all(n, 'lvlOverride')) { const l = kid(o, 'lvl'), st = kid(o, 'startOverride'); over.set(+val(o, 'ilvl'), { start: st ? +val(st) : undefined, lvl: l && level(l) }); } nums.set(val(n, 'numId'), { abs: val(kid(n, 'abstractNumId')), over }); }
  const count = new Map<string, number[]>(), used = new Set<string>(); let hit = false;
  for (const p of all(d, 'p')) {
    // Khung chữ được ghi hai bản cho Word mới và Word cũ, chỉ đếm bản mà mammoth đọc
    let up: Element | null = p.parentElement ?? (p.parentNode as Element | null); while (up && up.localName !== 'Choice') up = up.parentNode as Element | null; if (up) continue;
    const pr = kid(p, 'pPr'), np = kid(pr, 'numPr'); let id = val(kid(np, 'numId')), il = val(kid(np, 'ilvl')) ? +val(kid(np, 'ilvl')) : undefined; const sid = val(kid(pr, 'pStyle')) || norm;
    for (let k = sid, i = 0; k && i < 12 && (!id || il === undefined); i++) { const s = styles.get(k); if (!s) break; if (!id && s.num) { id = s.num; il ??= s.lvl ?? abs.get(nums.get(id)?.abs ?? '')?.by.get(k); } k = s.base; }
    const num = nums.get(id); if (!num || id === '0') continue; let key = num.abs, a = abs.get(key); if (a && !a.lv.size && a.link) { key = nums.get(styles.get(a.link)?.num ?? '')?.abs ?? key; a = abs.get(key); } if (!a) continue;
    const n = il ?? 0, at = (i: number) => num.over.get(i)?.lvl ?? a.lv.get(i), l = at(n); if (!l) continue; const c = count.get(key) ?? []; count.set(key, c);
    if (!used.has(id)) { used.add(id); num.over.forEach((o, i) => { if (o.start !== undefined) c[i] = o.start - 1; }); }
    c[n] = (c[n] ?? l.start - 1) + 1; for (let i = n + 1; i < 9; i++) { const q = at(i); if (c[i] !== undefined && q && q.reset !== 0 && (q.reset < 0 || n < q.reset)) c[i] = q.start - 1; }
    const mark = l.fmt === 'bullet' ? '-' : l.text.replace(/%(\d)/g, (_, x) => { const i = +x - 1, q = at(i); if (!q) return ''; c[i] ??= q.start; return listNo(c[i], l.lgl && q.fmt !== 'none' ? 'decimal' : q.fmt); }).trim(); if (!mark) continue;
    const r = d.createElementNS(W, 'w:r'), t = d.createElementNS(W, 'w:t'); t.setAttribute('xml:space', 'preserve'); t.appendChild(d.createTextNode(`${mark} `)); r.appendChild(t); p.insertBefore(r, pr ? pr.nextSibling : p.firstChild); hit = true;
  }
  if (!hit) return f.arrayBuffer(); z.file('word/document.xml', str(d)); return z.generateAsync({ type: 'arraybuffer' });
}
/** num: kèm số thứ tự Word tự đánh. So hai bản thì để tắt, vì thêm một mục là mọi số phía sau đổi theo. */
export async function docxText(f: Blob, num = false) { const m = await import('mammoth'); try { const b = num ? await writeNumbers(f).catch(() => f.arrayBuffer()) : await f.arrayBuffer(); return (await m.extractRawText({ arrayBuffer: b })).value.replace(/\n{2,}/g, '\n').normalize('NFC').trim(); } catch { throw new Error('Không đọc được file Word này. File .doc đời cũ cần mở bằng Word rồi lưu thành .docx.'); } }
