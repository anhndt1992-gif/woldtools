'use client';
import type { PDFDict as PDict, PDFDocument, PDFFont, PDFNumber as PNum } from '@cantoo/pdf-lib';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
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
export async function renderPage(page: PDFPageProxy, o: { scale?: number; width?: number; dpi?: number; max?: number }): Promise<HTMLCanvasElement> {
  const base = page.getViewport({ scale: 1 }); let s = o.scale ?? (o.width ? o.width / base.width : (o.dpi ?? 150) / 72);
  const cap = o.max ?? 5000, big = Math.max(base.width, base.height) * s; if (big > cap) s *= cap / big;
  const vp = page.getViewport({ scale: s }), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(vp.width)); c.height = Math.max(1, Math.round(vp.height));
  await page.render({ canvas: c, viewport: vp } as Parameters<PDFPageProxy['render']>[0]).promise; return c;
}
const fontCache = new Map<string, Promise<ArrayBuffer>>();
export async function vnFont(doc: PDFDocument, bold = false, serif = false): Promise<PDFFont> {
  const url = `/fonts/${serif ? 'Tinos' : 'BeVietnamPro'}-${bold ? 'Bold' : 'Regular'}.ttf`;
  if (!fontCache.has(url)) fontCache.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error('fetch font'); return r.arrayBuffer(); }));
  try { const buf = await fontCache.get(url)!; doc.registerFontkit((await import('@cantoo/fontkit')).default); return await doc.embedFont(buf, { subset: true }); } catch (e) { fontCache.delete(url); throw e; }
}
/** Nhúng trang để ghép. Trang trắng không có nội dung thì thêm nội dung rỗng, nếu không pdf-lib báo lỗi. */
export const embedAll = (to: PDFDocument, pages: import('@cantoo/pdf-lib').PDFPage[]) => { for (const q of pages) if (!q.node.Contents()) q.pushOperators(); return to.embedPages(pages); };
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
/** "1-3, 7, 10-" -> chỉ số trang bắt đầu từ 0 */
export function parsePages(s: string, total: number): number[] {
  const out: number[] = []; const t = s.trim(); if (!t || /^(tất cả|tat ca|all)$/i.test(t)) return [...Array(total).keys()];
  for (const part of t.split(/[,;\s]+(?!-)/).filter(Boolean)) {
    const m = part.replace(/\s/g, '').match(/^(\d+)?(-)?(\d+)?$/); if (!m || (!m[1] && !m[3])) throw new Error(`Không hiểu "${part}". Ghi dạng 1-3, 7, 10-12.`);
    const a = m[1] ? +m[1] : 1, b = m[2] ? (m[3] ? +m[3] : total) : a; if (a < 1 || b < 1 || a > total || b > total) throw new Error(`File chỉ có ${total} trang, không có trang ${Math.max(a, b)}.`);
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
      if (filter === N('DCTDecode')) bmp = await createImageBitmap(new Blob([st.contents as BlobPart], { type: 'image/jpeg' }));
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
/** Mở ảnh bất kỳ (kể cả HEIC của iPhone) ra canvas, đã xoay đúng chiều */
export async function loadCanvas(f: Blob & { name?: string }, max = 8000): Promise<HTMLCanvasElement> {
  let b: Blob = f; if (/heic|heif/i.test(f.type) || /\.(heic|heif)$/i.test(f.name ?? '')) { try { await createImageBitmap(f).then((x) => x.close()); } catch { const { heicTo } = await import('heic-to/csp'); b = await heicTo({ blob: f, type: 'image/jpeg', quality: 0.95 }); } }
  let src: ImageBitmap | HTMLImageElement; try { src = await createImageBitmap(b, { imageOrientation: 'from-image' }); } catch { const u = URL.createObjectURL(b), im = new Image(); im.src = u; try { await im.decode(); } catch { throw new Error('Không mở được ảnh này. Ảnh có thể bị hỏng hoặc định dạng lạ.'); } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); } src = im; }
  const w = 'naturalWidth' in src ? src.naturalWidth || 1000 : src.width, h = 'naturalHeight' in src ? src.naturalHeight || 1000 : src.height, s = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s)); const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, c.width, c.height); if ('close' in src) src.close(); return c;
}
export function flat(c: HTMLCanvasElement, color = '#fff') { const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const g = o.getContext('2d')!; g.fillStyle = color; g.fillRect(0, 0, o.width, o.height); g.drawImage(c, 0, 0); return o; }
