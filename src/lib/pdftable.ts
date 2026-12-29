import type { Line } from './pdf';
import { typedRows } from './sheet';
/** Tìm ranh giới cột: các khoảng ngang có chữ ở phần lớn các dòng nhiều ô */
export function columns(lines: Line[]) {
  const multi = lines.filter((l) => l.cells.length > 1); if (!multi.length) return []; const W = Math.ceil(Math.max(...lines.map((l) => l.x2)) / 2) + 2, cov = new Uint16Array(W); for (const l of multi) for (const c of l.cells) for (let i = Math.floor(c.x / 2); i <= Math.floor(c.x2 / 2) && i < W; i++) cov[i]++;
  const th = Math.floor(multi.length * 0.04), out: { a: number; b: number }[] = []; for (let i = 0; i < W; i++) if (cov[i] > th) { const l = out.at(-1); if (l && i - l.b <= 2) l.b = i; else out.push({ a: i, b: i }); } return out.map((c) => ({ a: c.a * 2, b: c.b * 2 + 2 }));
}
export function toGrid(lines: Line[], cols = columns(lines)): string[][] {
  if (!cols.length) return lines.map((l) => [l.text]); return lines.map((l) => { const r = cols.map(() => ''); for (const c of l.cells) { let k = 0, best = -Infinity; cols.forEach((q, i) => { const o = Math.min(c.x2, q.b) - Math.max(c.x, q.a); if (o > best) { best = o; k = i; } }); const first = cols.findIndex((q) => c.x < q.b); if (c.x2 - c.x > (cols[k].b - cols[k].a) * 1.6 && first >= 0) k = first; r[k] = r[k] ? `${r[k]} ${c.t}` : c.t; } return r; });
}
/** Chữ trong bảng ra số, xét kiểu viết số theo cả cột */
export const typed = typedRows;
export type Block = { t: 'p'; text: string; size: number; bold: boolean; align: 'left' | 'center' | 'right'; indent: number } | { t: 'table'; rows: string[][]; border: boolean; widths: number[] };
/** Dựng lại đoạn văn và bảng từ các dòng chữ của một trang */
export function blocks(lines: Line[], pageW: number): Block[] {
  const out: Block[] = []; if (!lines.length) return out; const L = Math.min(...lines.map((l) => l.x)), R = Math.max(...lines.map((l) => l.x2)), sizes = lines.map((l) => l.size).sort((a, b) => a - b), body = sizes[sizes.length >> 1];
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].cells.length > 1) { let j = i; const near = (a: Line, b: Line) => b.y - a.y < Math.max(a.size, b.size) * 3.2; while (j + 1 < lines.length && near(lines[j], lines[j + 1]) && (lines[j + 1].cells.length > 1 || (j + 2 < lines.length && lines[j + 2].cells.length > 1 && near(lines[j + 1], lines[j + 2]) && lines[j + 1].x2 - lines[j + 1].x < (R - L) * 0.55))) j++; const seg = lines.slice(i, j + 1), cols = columns(seg); if (cols.length > 1) { const rows = toGrid(seg, cols); out.push({ t: 'table', rows, border: cols.length > 2 && rows.length > 2, widths: cols.map((c, k) => (cols[k + 1]?.a ?? R + 4) - (k ? c.a : L)) }); i = j; continue; } }
    const l = lines[i], mid = (l.x + l.x2) / 2, wide = l.x2 - l.x, centered = Math.abs(mid - pageW / 2) < pageW * 0.035 && l.x - L > (R - L) * 0.06 && wide < (R - L) * 0.86, right = !centered && l.x - L > (R - L) * 0.5 && R - l.x2 < 6, prev = out.at(-1), pl = lines[i - 1];
    const bullet = /^([-–•+*]|\d+[.)]|[a-zđ][.)]|[IVX]+\.|Điều \d|Chương |Căn cứ )/u.test(l.text);
    if (prev?.t === 'p' && pl && pl.cells.length === 1 && !centered && !right && prev.align === 'left' && !bullet && pl.x2 > R - (R - L) * 0.14 && l.y - pl.y < l.size * 2.1 && Math.abs(pl.size - l.size) < 1.2 && l.x - L < (R - L) * 0.03 + 3 && prev.bold === l.bold) prev.text += (prev.text.endsWith('-') ? '' : ' ') + l.text;
    else out.push({ t: 'p', text: l.text, size: l.size, bold: l.bold, align: centered ? 'center' : right ? 'right' : 'left', indent: centered || right ? 0 : Math.min(200, Math.max(0, l.x - L)) }); void body;
  }
  return out;
}
