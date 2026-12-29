'use client';
import type { PDFDict as PDict, PDFDocument, PDFFont, PDFNumber as PNum } from '@cantoo/pdf-lib';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import { stripMeta } from './exif';
import { toBlob } from './file';
export const MM = 72 / 25.4;
export const PAPER: Record<string, [number, number]> = { A4: [595.28, 841.89], A3: [841.89, 1190.55], A5: [419.53, 595.28], Letter: [612, 792] };
export const lib = () => import('@cantoo/pdf-lib');
export const bytes = async (f: Blob) => new Uint8Array(await f.arrayBuffer());

export async function loadDoc(f: Blob, password?: string): Promise<PDFDocument> {
  const { PDFDocument } = await lib(); return PDFDocument.load(await bytes(f), { password, updateMetadata: false });
}
let pdfjs: Promise<typeof import('pdfjs-dist')> | null = null;
/** Địa chỉ phần chạy nền, có số phiên bản (scripts/vendor.mjs chép ra đúng tên này lúc dựng web) */
const goc = (m: { version: string }) => `/vendor/pdfjs-${m.version}/`;
const js = () => (pdfjs ??= import('pdfjs-dist/legacy/build/pdf.mjs').then((m) => { m.GlobalWorkerOptions.workerSrc = `${goc(m)}pdf.worker.min.mjs`; return m as unknown as typeof import('pdfjs-dist'); }, (e) => { pdfjs = null; throw e; }));
export async function openDoc(f: Blob, password?: string): Promise<PDFDocumentProxy> {
  const m = await js(), v = goc(m);
  return m.getDocument({ data: await bytes(f), password, cMapUrl: `${v}cmaps/`, cMapPacked: true, standardFontDataUrl: `${v}standard_fonts/`, wasmUrl: `${v}wasm/`, iccUrl: `${v}iccs/`, isEvalSupported: false } as Parameters<typeof m.getDocument>[0]).promise;
}
const ios = () => typeof navigator !== 'undefined' && (/iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));
/** Số điểm ảnh lớn nhất một khung vẽ nên có. iPhone, iPad quá khoảng 16,7 triệu điểm là ra ảnh trắng mà không báo lỗi. */
export const maxArea = (pc = 50e6) => (ios() ? 16.7e6 : pc);
export async function renderPage(page: PDFPageProxy, o: { scale?: number; width?: number; dpi?: number; max?: number }): Promise<HTMLCanvasElement> {
  const base = page.getViewport({ scale: 1 }); let s = o.scale ?? (o.width ? o.width / base.width : (o.dpi ?? 150) / 72);
  const cap = o.max ?? 5000, big = Math.max(base.width, base.height) * s; if (big > cap) s *= cap / big; s = Math.min(s, Math.sqrt(maxArea() / (base.width * base.height)));
  const vp = page.getViewport({ scale: s }), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(vp.width)); c.height = Math.max(1, Math.round(vp.height));
  await page.render({ canvas: c, viewport: vp } as Parameters<PDFPageProxy['render']>[0]).promise; return c;
}
const fontCache = new Map<string, Promise<ArrayBuffer>>();
export async function vnFont(doc: PDFDocument, bold = false, serif = false): Promise<PDFFont> {
  const url = `/fonts/${serif ? 'Tinos' : 'BeVietnamPro'}-${bold ? 'Bold' : 'Regular'}.ttf`;
  if (!fontCache.has(url)) fontCache.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error('fetch font'); return r.arrayBuffer(); }));
  try { const buf = await fontCache.get(url)!; doc.registerFontkit((await import('@cantoo/fontkit')).default); return await doc.embedFont(buf, { subset: true }); } catch (e) { fontCache.delete(url); throw e; }
}
type Obj = import('@cantoo/pdf-lib').PDFObject; type Ref = import('@cantoo/pdf-lib').PDFRef; type PArr = import('@cantoo/pdf-lib').PDFArray; type Page = import('@cantoo/pdf-lib').PDFPage;
/** Những khoá của trang được mang sang file mới. Phần còn lại hoặc trỏ sang trang khác (luồng đọc, hành động, cây cấu trúc) hoặc là dữ liệu riêng của phần mềm soạn thảo. */
const PAGE_KEYS = ['Type', 'MediaBox', 'CropBox', 'BleedBox', 'TrimBox', 'ArtBox', 'Rotate', 'UserUnit', 'Group', 'Tabs', 'Dur', 'Trans', 'VP', 'Contents', 'Resources'], INHERIT = new Set(['Resources', 'MediaBox', 'CropBox', 'Rotate']);
const JUNK = new Set(['PieceInfo', 'StructParent', 'StructParents', 'Metadata', 'LastModified', 'AF']);
/** Các loại đối tượng dẫn ra ngoài trang đang chép. Gặp qua đường nào cũng dừng lại. */
const AWAY = new Set(['Page', 'Pages', 'Catalog', 'Outlines', 'StructTreeRoot', 'StructElem', 'Bead', 'Thread', 'DPart', 'DPartRoot', 'Annot']);
const NOTE_SKIP = new Set([...JUNK, 'P', 'Parent', 'Kids', 'A', 'AA', 'PA', 'Dest']), FIELD = ['FT', 'V', 'DV', 'Ff', 'DA', 'Q', 'MaxLen', 'Opt', 'TU', 'TM', 'DS', 'RV', 'I', 'TI'], ACTIONS = new Set(['URI', 'GoToR', 'Launch', 'Named', 'JavaScript', 'SetOCGState']);
type Goal = { page: number; view: Obj[] };
const latin = (b: Uint8Array) => { let s = ''; for (const c of b) s += String.fromCharCode(c); return s; };
/** Mọi tên dạng /Xyz trong một đoạn nội dung trang */
function namesIn(b: Uint8Array, out: Set<string>) { for (let i = 0; i < b.length; i++) if (b[i] === 47) { const a = i + 1; while (i + 1 < b.length && b[i + 1] > 32 && !'()<>[]{}/%'.includes(String.fromCharCode(b[i + 1]))) i++; out.add(latin(b.subarray(a, i + 1)).replace(/#([\da-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))); } }
const marks = new WeakMap<PDFDocument, { pages: Map<Obj, number>; named: Map<string, Obj> }>();

/**
 * Bộ chép từng phần của một file PDF. Hàm copyPages của pdf-lib đi theo mọi đường dẫn, kể cả liên kết và ô biểu mẫu trỏ sang trang khác,
 * nên trang đã che, đã bỏ vẫn nằm ngầm trong file ra. Bộ này dừng ở mọi đường dẫn sang trang khác.
 * lean: file ra không có đủ mọi trang, nên bỏ cả ảnh, font mà trang được chép không dùng tới (bản scan hay để ảnh của mọi trang trong một kho chung).
 */
async function copier(to: PDFDocument, from: PDFDocument, lean: boolean) {
  const { PDFName, PDFRef, PDFDict, PDFArray, PDFStream, PDFRawStream, PDFNull, PDFNumber, PDFString, PDFHexString, PDFPageLeaf, decodePDFRawStream } = await lib(); await from.flush();
  const N = PDFName.of, src = from.context, dst = to.context, done = new Map<Obj, Obj>(), dict = () => dst.obj({}) as PDict, list = () => dst.obj([]) as PArr;
  const word = (o: Obj | undefined) => (o instanceof PDFName ? o.decodeText() : o instanceof PDFString || o instanceof PDFHexString ? latin(o.asBytes()) : ''), kind = (d: PDict, k = 'Type') => word(d.lookup(N(k)));
  const away = (d: PDict) => d instanceof PDFPageLeaf || AWAY.has(kind(d)) || (d.has(N('Rect')) && d.has(N('Subtype'))) || d.has(N('FT')) || (d.has(N('Kids')) && (d.has(N('T')) || d.has(N('Parent'))));
  const plain = (s: Obj | undefined): Uint8Array | null => { try { if (!(s instanceof PDFRawStream)) return (s as unknown as { getUnencodedContents: () => Uint8Array }).getUnencodedContents(); return /\/Predictor (?!1\b)/.test(String(s.dict.lookup(N('DecodeParms')) ?? '')) ? null : decodePDFRawStream(s).decode(); } catch { return null; } };
  /** Nội dung của các mẫu vẽ, font vẽ tay. bare: chỉ lấy thứ không có kho riêng nên mượn kho của trang */
  const bodies = (x: Obj | undefined, bare = false): Obj[] => { const d = x instanceof PDFStream ? x.dict : x instanceof PDFDict ? x : null; if (!d || (bare && d.has(N('Resources')))) return []; if (x instanceof PDFStream) return kind(d, 'Subtype') === 'Form' || d.has(N('PatternType')) ? [x] : []; const cp = kind(d, 'Subtype') === 'Type3' ? d.lookup(N('CharProcs')) : null; return cp instanceof PDFDict ? cp.keys().map((k) => cp.lookup(k)!).filter((s) => s instanceof PDFStream) : []; };
  const copy = (o: Obj | undefined, m: Map<Obj, Obj> = done): Obj | undefined => {
    if (!o) return; const had = m.get(o) ?? done.get(o); if (had) return had;
    if (o instanceof PDFRef) { const v = src.lookup(o); if (!v) return PDFNull; if (v instanceof PDFDict && away(v)) return; const into = v instanceof PDFStream ? done : m, r = dst.nextRef(); into.set(o, r); dst.assign(r, copy(v, into) ?? PDFNull); return r; }
    if (o instanceof PDFArray) { const c = list(); m.set(o, c); for (const x of o.asArray()) { const y = copy(x, m); if (y) c.push(y); } return c; }
    if (o instanceof PDFStream) { const c = o instanceof PDFRawStream ? PDFRawStream.of(dict(), o.contents) : o.clone(dst); done.set(o, c); c.dict.keys().forEach((k) => c.dict.delete(k)); fill(c.dict, o.dict, done, bodies(o)); return c; }
    if (o instanceof PDFDict) { if (away(o)) return; const c = dict(); m.set(o, c); fill(c, o, m, bodies(o)); return c; }
    return o.clone();
  };
  const fill = (c: PDict, o: PDict, m: Map<Obj, Obj>, body: Obj[] = [], skip = JUNK) => { for (const [k, v] of o.entries()) { const n = k.decodeText(); if (skip.has(n)) continue; const x = n === 'Resources' && body.length ? slim(v, body) : copy(v, m); if (x && x !== PDFNull) c.set(k, x); } };
  /** Kho ảnh, font: chỉ lấy tên mà nội dung gọi tới. Nội dung không giải nén được thì giữ nguyên, thà thừa còn hơn mất hình. */
  const slim = (v: Obj | undefined, body: Obj[]): Obj | undefined => {
    const res = src.lookup(v); if (!lean || !(res instanceof PDFDict)) return copy(v); const used = new Set<string>(), q = [...body], seen = new Set<Obj>();
    for (let s: Obj | undefined; (s = q.pop());) { if (seen.has(s)) continue; seen.add(s); const b = plain(s); if (!b) return copy(v); namesIn(b, used); for (const t of ['XObject', 'Pattern', 'Font']) { const d = res.lookup(N(t)); if (d instanceof PDFDict) for (const k of d.keys()) if (used.has(k.decodeText())) q.push(...bodies(d.lookup(k), true)); } }
    const c = dict(); for (const [k, r] of res.entries()) { const d = src.lookup(r); let x: Obj | undefined; if (d instanceof PDFDict) { const e = dict(); for (const [n, y] of d.entries()) if (used.has(n.decodeText()) || /^Default/.test(n.decodeText())) { const z = copy(y); if (z) e.set(n, z); } x = e; } else x = copy(r); if (x) c.set(k, x); } return c;
  };
  let mk = marks.get(from); if (!mk) {
    const named = new Map<string, Obj>(), seen = new Set<Obj>(), old = src.lookup(from.catalog.get(N('Dests'))), nm = src.lookup(from.catalog.get(N('Names'))); if (old instanceof PDFDict) old.entries().forEach(([k, v]) => named.set(k.decodeText(), v));
    const walk = (t: Obj | undefined) => { if (!(t instanceof PDFDict) || seen.has(t)) return; seen.add(t); const a = t.lookup(N('Names')), k = t.lookup(N('Kids')); if (a instanceof PDFArray) for (let i = 0; i + 1 < a.size(); i += 2) named.set(word(a.lookup(i)), a.get(i + 1)); if (k instanceof PDFArray) k.asArray().forEach((x) => walk(src.lookup(x))); }; if (nm instanceof PDFDict) walk(nm.lookup(N('Dests')));
    marks.set(from, (mk = { named, pages: new Map(from.getPages().map((p, i) => [p.ref as Obj, i])) }));
  }
  const { named, pages } = mk;
  /** Trang đích của liên kết, mục lục. undefined: không dẫn tới trang trong file. null: có dẫn nhưng không tìm thấy trang. */
  const goal = (d: PDict): Goal | null | undefined => {
    const a = d.lookup(N('A')); let t = d.lookup(N('Dest')); if (!t) { if (!(a instanceof PDFDict) || kind(a, 'S') !== 'GoTo') return undefined; t = a.lookup(N('D')); }
    if (word(t)) t = src.lookup(named.get(word(t))); if (t instanceof PDFDict) t = t.lookup(N('D')); if (!(t instanceof PDFArray)) return null;
    const p = t.get(0), n = p instanceof PDFNumber ? p.asNumber() : pages.get(p); return n === undefined || n < 0 || n >= pages.size ? null : { page: n, view: t.asArray().slice(1).map((x) => copy(x) ?? PDFNull) };
  };
  const spotOf = (r: Ref, g: Goal) => { const a = list(); [r, ...g.view].forEach((x) => a.push(x)); return a; };
  /** Ghi chú, liên kết, ô biểu mẫu của trang */
  const notes = (raw: Obj | undefined, me: Ref, seat: (n: number) => Ref | undefined): PArr | undefined => {
    const l = src.lookup(raw); if (!(l instanceof PDFArray)) return; const all = l.asArray(), m = new Map<Obj, Obj>(), out = list(), todo: { d: PDict; c: PDict; g?: Goal | null; r?: Ref }[] = [];
    for (const a of all) { const d = src.lookup(a); if (!(d instanceof PDFDict) || m.has(a)) continue; const g = goal(d), r = g ? seat(g.page) : undefined, s = kind(d, 'Subtype'); if ((s === 'Link' && g !== undefined && !r) || (s === 'Popup' && !all.includes(d.get(N('Parent'))!))) continue; const c = dict(), ref = dst.register(c); m.set(a, ref); out.push(ref); todo.push({ d, c, g, r }); }
    for (const { d, c, g, r } of todo) {
      fill(c, d, m, [], NOTE_SKIP); c.set(N('P'), me); const a = d.lookup(N('A')), pa = d.get(N('Parent')), sub = kind(d, 'Subtype');
      if (g && r) { if (d.has(N('Dest'))) c.set(N('Dest'), spotOf(r, g)); else c.set(N('A'), dst.obj({ Type: 'Action', S: 'GoTo', D: spotOf(r, g) })); }
      else if (a instanceof PDFDict && ACTIONS.has(kind(a, 'S'))) { const x = dict(); fill(x, a, m, [], new Set(['Next'])); c.set(N('A'), x); }
      if (sub === 'Popup' && pa && m.get(pa)) c.set(N('Parent'), m.get(pa)!);
      if (sub !== 'Widget') continue;
      // Ô biểu mẫu: thuộc tính ghi ở cấp trên được chép xuống ô, vì cấp trên nối với ô của các trang khác
      const up: PDict[] = []; for (let x: Obj | undefined = d; x instanceof PDFDict && !up.includes(x); x = x.lookup(N('Parent'))) up.push(x);
      for (const k of FIELD) if (!c.has(N(k))) { const h = up.find((x) => x.has(N(k))), x = h && copy(h.get(N(k)), m); if (x) c.set(N(k), x); }
      const full = up.map((x) => x.lookup(N('T'))).flatMap((t) => (t instanceof PDFString || t instanceof PDFHexString ? [t.decodeText()] : [])).reverse().join('.'); if (full) c.set(N('T'), PDFHexString.fromText(full));
      if (kind(c, 'FT') === 'Sig') for (const k of ['V', 'Lock', 'SV']) c.delete(N(k));
    }
    return out;
  };
  const page = (pg: Page, me: Ref, seat?: (n: number) => Ref | undefined) => {
    const c = PDFPageLeaf.fromMapWithContext(new Map(), dst), ct = pg.node.Contents(), body = (ct instanceof PDFArray ? ct.asArray().map((x) => src.lookup(x)) : [ct]).filter((x) => x instanceof PDFStream) as Obj[];
    for (const k of PAGE_KEYS) { const v = INHERIT.has(k) ? pg.node.getInheritableAttribute(N(k)) : pg.node.get(N(k)), x = k === 'Resources' ? slim(v, body) : copy(v); if (x) c.set(N(k), x); }
    const an = seat && notes(pg.node.get(N('Annots')), me, seat); if (an?.size()) c.set(N('Annots'), an); return c;
  };
  /** Mục lục (bookmark): chỉ lấy mục trỏ tới trang có trong file mới, nối tiếp vào mục lục đã có. Mục của trang không lấy thì bỏ cả tên, mục con còn trang thì đưa lên thay. */
  const toc = (seat: (n: number) => Ref | undefined) => {
    type It = { d: PDict; g?: Goal | null; r?: Ref; kids: It[] }; const seen = new Set<Obj>(), root = src.lookup(from.catalog.get(N('Outlines'))); if (!(root instanceof PDFDict)) return;
    const read = (p: PDict, deep = 0): It[] => { const out: It[] = []; for (let d = p.lookup(N('First')); d instanceof PDFDict && !seen.has(d) && deep < 60; d = d.lookup(N('Next'))) { seen.add(d); const kids = read(d, deep + 1), g = goal(d), r = g ? seat(g.page) : undefined; if (r || (g === undefined && !d.has(N('A')) && kids.length)) out.push({ d, g, r, kids }); else out.push(...kids); } return out; };
    const items = read(root); if (!items.length) return; let top = to.catalog.lookup(N('Outlines')) as PDict | undefined; if (!top) { top = dst.obj({ Type: 'Outlines' }) as PDict; to.catalog.set(N('Outlines'), dst.register(top)); }
    const num = (d: PDict) => { const n = d.lookup(N('Count')); return n instanceof PDFNumber ? n.asNumber() : 0; };
    const hang = (l: It[], up: PDict, upRef: Obj): number => {
      let n = 0, last = up.get(N('Last')) as Ref | undefined;
      for (const { d, g, r, kids } of l) { const c = dict(), me = dst.register(c); for (const k of ['Title', 'C', 'F']) { const x = copy(d.get(N(k))); if (x) c.set(N(k), x); } if (g && r) c.set(N('Dest'), spotOf(r, g)); c.set(N('Parent'), upRef); if (last) { c.set(N('Prev'), last); (dst.lookup(last) as PDict).set(N('Next'), me); } else up.set(N('First'), me); up.set(N('Last'), me); last = me; n++; if (kids.length) { const s = hang(kids, c, me), open = num(d) > 0; c.set(N('Count'), PDFNumber.of(open ? s : -s)); if (open) n += s; } }
      return n;
    };
    top.set(N('Count'), PDFNumber.of(num(top) + hang(items, top, to.catalog.get(N('Outlines'))!)));
  };
  return { page, toc };
}
/**
 * Chép trang sang file khác, thay cho copyPages. Trang nào không có trong danh sách thì không còn dấu vết trong file ra.
 * Liên kết tới trang có trong file mới được nối lại, tới trang không có thì bỏ. Phải thêm hết các trang trả về vào file, trang nào không thêm sẽ nằm ngầm.
 * stand: trang đã được dựng lại bằng cách khác (trang bị che), để liên kết từ trang khác vẫn tới đúng chỗ. toc: mang theo mục lục.
 */
export async function takePages(to: PDFDocument, from: PDFDocument, idx: number[], o: { stand?: Map<number, Page>; toc?: boolean } = {}): Promise<Page[]> {
  const { PDFPage } = await lib(), k = await copier(to, from, new Set(idx).size < from.getPageCount()), refs = idx.map(() => to.context.nextRef()), at = new Map([...(o.stand ?? [])].map(([n, p]) => [n, p.ref] as const)); idx.forEach((n, i) => { if (!at.has(n)) at.set(n, refs[i]); });
  const out = idx.map((n, i) => { const leaf = k.page(from.getPage(n), refs[i], (g) => (g === n ? refs[i] : at.get(g))); to.context.assign(refs[i], leaf); return PDFPage.of(leaf, refs[i], to); }); if (o.toc) k.toc((n) => at.get(n)); return out;
}
/** Nhúng trang để ghép, chỉ lấy phần vẽ ra. Trang trắng không có nội dung thì thêm nội dung rỗng, nếu không pdf-lib báo lỗi. */
export async function embedAll(to: PDFDocument, pages: Page[]) {
  const { PDFPage } = await lib(), from = pages[0].doc; for (const q of pages) if (!q.node.Contents()) q.pushOperators(); const k = await copier(to, from, new Set(pages).size < from.getPageCount());
  return to.embedPages(pages.map((q) => PDFPage.of(k.page(q, q.ref), q.ref, to)));
}
export type Glyph = { c: string; x: number; w: number; y: number; s: number };
/** Vị trí từng ký tự trong mỗi dòng (điểm, gốc trên trái), lấy theo bề rộng thật của từng chữ trong font nên che, tô đúng chỗ */
export async function glyphRows(pg: PDFPageProxy): Promise<Glyph[][]> {
  const m = await js(), vp = pg.getViewport({ scale: 1 }), [tc, ol] = await Promise.all([pg.getTextContent(), pg.getOperatorList()]), W: Record<string, Record<string, number>> = {}; let f = '';
  ol.fnArray.forEach((fn, i) => { const a = ol.argsArray[i]; if (fn === m.OPS.setFont) f = a[0]; else if (fn === m.OPS.showText) for (const g of a[0] ?? []) if (g && typeof g === 'object') (W[f] ??= {})[g.unicode] = g.width; });
  const its = (tc.items as { str: string; transform: number[]; width: number; fontName: string }[]).filter((i) => i.str).map((i) => { const [x, y] = vp.convertToViewportPoint(i.transform[4], i.transform[5]); return { x, y, s: Math.hypot(i.transform[2], i.transform[3]) || 10, w: i.width, t: i.str, f: i.fontName }; }).sort((a, b) => a.y - b.y || a.x - b.x), rows: (typeof its)[] = [];
  for (const i of its) { const r = rows.at(-1); if (r && Math.abs(r[0].y - i.y) < Math.max(2, i.s * 0.4)) r.push(i); else rows.push([i]); }
  return rows.map((r) => { r.sort((a, b) => a.x - b.x); const ch: Glyph[] = []; for (const i of r) { const prev = ch.at(-1); if (prev && i.x - (prev.x + prev.w) > i.s * 0.2) ch.push({ c: ' ', x: prev.x + prev.w, w: i.x - prev.x - prev.w, y: i.y, s: i.s }); const cs = [...i.t], w = cs.map((c) => W[i.f]?.[c] ?? (/\p{M}/u.test(c) ? 0 : c === ' ' ? 250 : 500)), k = i.w / (w.reduce((a, b) => a + b, 0) || 1); let x = i.x; cs.forEach((c, j) => { const p = ch.at(-1); if (j && p && /\p{M}/u.test(c)) { p.c = (p.c + c).normalize('NFC'); p.w += w[j] * k; } else ch.push({ c: c.normalize('NFC'), x, w: w[j] * k, y: i.y, s: i.s }); x += w[j] * k; }); } return ch; });
}
/** Tìm chữ trong một trang, kể cả chỗ bị ngắt sang dòng dưới. Mỗi kết quả gồm một hoặc hai mảnh, mỗi mảnh nằm trên một dòng. */
export function findGlyphs(rows: Glyph[][], match: (line: string) => [number, number][]): Glyph[][][] {
  const str = (g: Glyph[]) => g.map((c) => c.c).join(''), out: Glyph[][][] = rows.flatMap((r) => match(str(r)).map(([a, b]) => [r.slice(a, b)]));
  // Tách dòng theo cột rồi nối đuôi dòng này với đầu dòng kế ngay dưới trong cùng cột
  const segs = rows.flatMap((r) => { const l: Glyph[][] = [[]]; for (const c of r) if (c.c === ' ' && c.w > c.s * 2.2) l.push([]); else l.at(-1)!.push(c); return l.filter((x) => x.length); });
  segs.forEach((s, i) => {
    const p = s[0], t = segs.slice(i + 1).find((q) => q[0].y - p.y > p.s * 0.6 && q[0].y - p.y < p.s * 2.6 && Math.abs(q[0].x - p.x) < p.s * 4); if (!t) return;
    const a = s.slice(-60), b = t.slice(0, 60); for (const [m, n] of match(`${str(a)} ${str(b)}`)) if (m < a.length && n > a.length + 1) out.push([a.slice(m), b.slice(0, n - a.length - 1)]);
  });
  return out.filter((h) => h.some((x) => x.length));
}
/** Nới hai mép ô che tới khe trắng gần nhất, để không chữ nào bị che một nửa */
export function snapGap(im: ImageData, k: number, x0: number, x1: number, y: number, s: number): [number, number] {
  const { width: W, height: H, data: a } = im, t = Math.max(0, Math.floor((y - s * 0.72) * k)), b = Math.min(H - 1, Math.ceil((y + s * 0.2) * k)), lim = Math.round(s * 0.6 * k), ink = (x: number) => { if (x < 0 || x >= W) return false; for (let r = t; r <= b; r++) { const o = (r * W + x) * 4; if (a[o] + a[o + 1] + a[o + 2] < 540) return true; } return false; };
  let l = Math.round(x0 * k), r = Math.round(x1 * k); for (let n = 0; n < lim && ink(l); n++) l--; for (let n = 0; n < lim && ink(r); n++) r++; return [l / k - 0.7, r / k + 0.7];
}
export const ALL_PAGES = /^\s*(tất cả|tat ca|all)?\s*$/i;
/** Gom mọi cách ghi về một kiểu: "1 - 3", "1–3", "trang 1 đến 3 và 7" thành "1-3,7" */
export const tidyPages = (s: string) => s.normalize('NFC').toLowerCase().replace(/từ|trang/g, ' ').replace(/đến|den|tới|toi|[\u2010-\u2015\u2212]/g, '-').replace(/và/g, ',').replace(/\s*-[\s-]*/g, '-').replace(/-(hết|cuối)/g, '-').split(/[,;\s]+/).filter(Boolean).join(',');
/** "1-3, 7, 10-" -> chỉ số trang bắt đầu từ 0 */
export function parsePages(s: string, total: number): number[] {
  const out: number[] = []; if (ALL_PAGES.test(s.normalize('NFC'))) return [...Array(total).keys()];
  for (const part of tidyPages(s).split(',')) {
    const m = part.match(/^(\d+)?(-)?(\d+)?$/); if (!m || (!m[1] && !m[3])) throw new Error(`Không hiểu "${part}". Ghi dạng 1-3, 7, 10-12.`);
    const a = m[1] ? +m[1] : 1, b = m[2] ? (m[3] ? +m[3] : total) : a; const x = [b, a].find((n) => n < 1 || n > total); if (x !== undefined) throw new Error(`File chỉ có ${total} trang, không có trang ${x}.`);
    if (a <= b) for (let i = a; i <= b; i++) out.push(i - 1); else for (let i = a; i >= b; i--) out.push(i - 1);
  }
  return out;
}
/** Độ phủ mực 0..1, dùng dò trang trắng và lề trắng */
export function inkBox(c: HTMLCanvasElement) {
  const { width: w, height: h } = c, d = c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1, n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (d[i + 3] > 20 && d[i] + d[i + 1] + d[i + 2] < 690) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  return { ink: n / (w * h), x0, y0, x1, y1 };
}
/** Dựng lại PDF từ ảnh từng trang, giữ khổ gốc */
export async function rasterDoc(src: PDFDocumentProxy, o: { dpi: number; quality: number; paint?: (c: HTMLCanvasElement, i: number) => void; onStep?: (i: number, n: number) => void }) {
  const { PDFDocument } = await lib(), out = await PDFDocument.create();
  for (let i = 1; i <= src.numPages; i++) {
    o.onStep?.(i - 1, src.numPages); const p = await src.getPage(i), vp = p.getViewport({ scale: 1 }), c = await renderPage(p, { dpi: o.dpi }); o.paint?.(c, i - 1);
    const img = await out.embedJpg(await bytes(await toBlob(c, 'image/jpeg', o.quality))); out.addPage([vp.width, vp.height]).drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height }); c.width = 0; p.cleanup();
  }
  return out.save();
}
/** Nén ảnh nằm trong PDF, giữ nguyên chữ và đường nét */
export async function shrinkImages(doc: PDFDocument, o: { maxPx: number; quality: number; onStep?: (i: number, n: number) => void }) {
  const { PDFName, PDFRawStream, PDFArray, decodePDFRawStream } = await lib(), ctx = doc.context, N = PDFName.of;
  const imgs = ctx.enumerateIndirectObjects().filter(([, ob]) => ob instanceof PDFRawStream && ob.dict.get(N('Subtype')) === N('Image')) as [import('@cantoo/pdf-lib').PDFRef, import('@cantoo/pdf-lib').PDFRawStream][];
  let k = 0;
  for (const [ref, st] of imgs) {
    o.onStep?.(k++, imgs.length);
    try {
      const d = st.dict, w = (d.lookup(N('Width')) as PNum).asNumber(), h = (d.lookup(N('Height')) as PNum).asNumber(); if (w * h < 20000 || d.get(N('ImageMask')) || d.get(N('Decode'))) continue;
      let filter = d.lookup(N('Filter')); if (filter instanceof PDFArray) { if (filter.size() !== 1) continue; filter = filter.lookup(0); }
      let cs = d.lookup(N('ColorSpace')), comps = 0; if (cs === N('DeviceRGB')) comps = 3; else if (cs === N('DeviceGray')) comps = 1; else if (cs instanceof PDFArray && cs.lookup(0) === N('ICCBased')) { const icc = cs.lookup(1) as unknown as { dict: PDict }; comps = (icc.dict.lookup(N('N')) as PNum).asNumber(); }
      if (comps !== 1 && comps !== 3) continue;
      let bmp: CanvasImageSource;
      if (filter === N('DCTDecode')) bmp = await createImageBitmap(new Blob([(stripMeta(st.contents, false) ?? st.contents) as BlobPart], { type: 'image/jpeg' })); // Trình đọc PDF không theo cờ xoay trong ảnh, nên phải bỏ cờ trước khi mở
      else if (filter === N('FlateDecode') && !d.get(N('DecodeParms')) && (d.lookup(N('BitsPerComponent')) as PNum)?.asNumber() === 8) {
        const raw = decodePDFRawStream(st).decode(); if (raw.length < w * h * comps) continue; const im = new ImageData(w, h); for (let i = 0, j = 0; i < w * h; i++, j += comps) { im.data[i * 4] = raw[j]; im.data[i * 4 + 1] = raw[comps === 3 ? j + 1 : j]; im.data[i * 4 + 2] = raw[comps === 3 ? j + 2 : j]; im.data[i * 4 + 3] = 255; }
        const t = document.createElement('canvas'); t.width = w; t.height = h; t.getContext('2d')!.putImageData(im, 0, 0); bmp = t;
      } else continue;
      const s = Math.min(1, o.maxPx / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s)); const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, c.width, c.height);
      const nb = await bytes(await toBlob(c, 'image/jpeg', o.quality)); if (nb.length >= st.contents.length * 0.95) continue;
      const nd = ctx.obj({ Type: 'XObject', Subtype: 'Image', Width: c.width, Height: c.height, ColorSpace: 'DeviceRGB', BitsPerComponent: 8, Filter: 'DCTDecode', Length: nb.length }); for (const m of ['SMask', 'Interpolate']) { const v = d.get(N(m)); if (v) nd.set(N(m), v); }
      ctx.assign(ref, PDFRawStream.of(nd, nb));
    } catch (e) { console.warn('Bo qua mot anh', e); }
  }
}
export type Line = { y: number; x: number; x2: number; size: number; bold: boolean; text: string; cells: { x: number; x2: number; t: string }[] };
/** Gom các mẩu chữ của trang thành từng dòng theo toạ độ */
export async function pageLines(page: PDFPageProxy): Promise<Line[]> {
  const tc = await page.getTextContent(), vp = page.getViewport({ scale: 1 }); type It = { x: number; y: number; w: number; s: number; t: string; f: string };
  const its: It[] = []; const fonts = tc.styles as Record<string, { fontFamily: string }>;
  for (const i of tc.items as { str: string; transform: number[]; width: number; height: number; fontName: string }[]) { if (!i.str || !i.str.trim()) continue; const [vx, vy] = vp.convertToViewportPoint(i.transform[4], i.transform[5]); const s = Math.hypot(i.transform[2], i.transform[3]) || i.height || 10; its.push({ x: vx, y: vy, w: i.width, s, t: i.str.normalize('NFC'), f: i.fontName }); }
  its.sort((a, b) => a.y - b.y || a.x - b.x); const rows: It[][] = [];
  for (const it of its) { const r = rows.at(-1); if (r && Math.abs(r[0].y - it.y) < Math.max(2, Math.min(r[0].s, it.s) * 0.45)) r.push(it); else rows.push([it]); }
  const bold = new Map<string, boolean>(); const isBold = (f: string) => { if (!bold.has(f)) { let b = /bold|black/i.test(fonts[f]?.fontFamily ?? ''); try { const o = (page.commonObjs as { has: (x: string) => boolean; get: (x: string) => { name?: string; bold?: boolean } }); if (o.has(f)) { const q = o.get(f); b = b || !!q.bold || /bold|black/i.test(q.name ?? ''); } } catch {} bold.set(f, b); } return bold.get(f)!; };
  return rows.map((r) => {
    r.sort((a, b) => a.x - b.x); const cells: Line['cells'] = []; const s = Math.max(...r.map((i) => i.s));
    for (const i of r) { const c = cells.at(-1), gap = c ? i.x - c.x2 : 0; if (c && gap < s * 1.1) { c.t += (gap > s * 0.18 && !c.t.endsWith(' ') && !i.t.startsWith(' ') ? ' ' : '') + i.t; c.x2 = Math.max(c.x2, i.x + i.w); } else cells.push({ x: i.x, x2: i.x + i.w, t: i.t }); }
    for (const c of cells) c.t = c.t.replace(/\s+/g, ' ').trim(); const good = cells.filter((c) => c.t);
    return { y: r[0].y, x: good[0]?.x ?? 0, x2: good.at(-1)?.x2 ?? 0, size: s, bold: r.filter((i) => isBold(i.f)).reduce((a, i) => a + i.t.length, 0) > r.reduce((a, i) => a + i.t.length, 0) * 0.6, text: good.map((c) => c.t).join(' '), cells: good };
  }).filter((l) => l.text);
}
export async function docText(d: PDFDocumentProxy, step?: (i: number, n: number) => void) { const out: string[] = []; for (let i = 1; i <= d.numPages; i++) { step?.(i, d.numPages); out.push((await pageLines(await d.getPage(i))).map((l) => l.text).join('\n')); } return out; }
export async function imageForPdf(doc: PDFDocument, f: Blob, max = 2600, q = 0.85) { const c = await loadCanvas(f, max); return doc.embedJpg(await bytes(await toBlob(flat(c), 'image/jpeg', q))); }
const small = new WeakMap<HTMLCanvasElement, [number, number]>(), px = (w: number, h: number) => `${w} × ${h}`;
/** Câu báo khi ảnh gốc quá lớn nên phải thu nhỏ lúc mở. Không phải thu thì trả chuỗi rỗng. */
export const shrunk = (c: HTMLCanvasElement) => { const o = small.get(c); return o ? `Ảnh gốc ${px(...o)} quá lớn với máy này, đã thu còn ${px(c.width, c.height)}` : ''; };
/** Mở ảnh bất kỳ (kể cả HEIC của iPhone) ra canvas, đã xoay đúng chiều. max là cạnh dài người gọi cần, ngoài ra còn chặn theo sức của máy. */
export async function loadCanvas(f: Blob & { name?: string }, max = 16000): Promise<HTMLCanvasElement> {
  let b: Blob = f; if (/heic|heif/i.test(f.type) || /\.(heic|heif)$/i.test(f.name ?? '')) { try { await createImageBitmap(f).then((x) => x.close()); } catch { const { heicTo } = await import('heic-to/csp'); b = await heicTo({ blob: f, type: 'image/jpeg', quality: 0.95 }); } }
  let src: ImageBitmap | HTMLImageElement; try { src = await createImageBitmap(b, { imageOrientation: 'from-image' }); } catch { const u = URL.createObjectURL(b), im = new Image(); im.src = u; try { await im.decode(); } catch { throw new Error('Không mở được ảnh này. Ảnh có thể bị hỏng hoặc định dạng lạ.'); } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); } src = im; }
  const w = 'naturalWidth' in src ? src.naturalWidth || 1000 : src.width, h = 'naturalHeight' in src ? src.naturalHeight || 1000 : src.height, side = Math.min(1, max / Math.max(w, h)), s = Math.min(side, Math.sqrt(maxArea() / (w * h))), c = document.createElement('canvas'); c.width = Math.max(1, Math.floor(w * s + 1e-6)); c.height = Math.max(1, Math.floor(h * s + 1e-6)); if (s < side || (side < 1 && max >= 16000)) small.set(c, [w, h]); const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, c.width, c.height); if ('close' in src) src.close(); return c;
}
export function flat(c: HTMLCanvasElement, color = '#fff') { const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const g = o.getContext('2d')!; g.fillStyle = color; g.fillRect(0, 0, o.width, o.height); g.drawImage(c, 0, 0); return o; }
