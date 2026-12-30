'use client';
import { extOf, save } from './file';
import { parseNum } from './number';
import { key } from './text';
export type Cell = string | number | boolean | Date | null | undefined;
/** nos: số dòng thật trong file; w: chữ Excel đang hiện ở ô số có định dạng riêng, chỉ có khi trộn thư cần */
export type Sheet = { name: string; rows: Cell[][]; nos?: number[]; w?: (string | undefined)[][]; /** ô nào là công thức, chỉ có khi hỏi */ f?: boolean[][] };
export const xlsx = () => import('xlsx');
const isBlank = (r: Cell[]) => r.every((c) => c === null || c === undefined || String(c).trim() === '');
/** Đọc CSV mọi bảng mã hay gặp ở Việt Nam */
function decode(b: Uint8Array) { if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b); if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b); try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1258').decode(b).normalize('NFC'); } }
export function parseCSV(t: string, sep?: string): string[][] {
  t = t.replace(/^\ufeff/, ''); const m = t.match(/^sep=(.)\r?\n/i); if (m) { sep = m[1]; t = t.slice(m[0].length); }
  if (!sep) { const head = t.split(/\r?\n/).slice(0, 5).join('\n').replace(/"[^"]*"/g, ''); sep = [';', '\t', ',', '|'].map((s) => [s, head.split(s).length] as const).sort((a, b) => b[1] - a[1])[0][0]; }
  const rows: string[][] = []; let r: string[] = [], c = '', q = false; for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"' && !c) q = true; else if (x === sep) { r.push(c); c = ''; } else if (x === '\n' || x === '\r') { if (x === '\r' && t[i + 1] === '\n') i++; r.push(c); rows.push(r); r = []; c = ''; } else c += x; } if (c || r.length) { r.push(c); rows.push(r); } return rows;
}
const bare = (s: string) => s.trim().replace(/^[-(]+|\)$/g, '').replace(/\s?(đ|₫|vnd|vnđ)$/i, '');
const le = (d: string, g: string) => new RegExp(`^(\\d{1,3}(${g}\\d{3})+${d}\\d+|0${d}\\d+|\\d+${d}(\\d\\d?|\\d{4,})|\\d{4,}${d}\\d{3})$`), VN = le(',', '\\.'), US = le('\\.', ',');
/** Kiểu viết số của một cột, đoán từ những ô chỉ hiểu được một cách. ',' hoặc '.': chắc chắn đó là dấu thập phân; 'v' hoặc 'u': mới thấy 1.200.000 (kiểu Việt) hay 1,200,000 (kiểu Mỹ); chưa rõ thì '' */
export const decOf = (l: Cell[]): string => { let v = 0, u = 0; for (const c of l) if (typeof c === 'string') { const b = bare(c); if (VN.test(b)) v = 2; else if (US.test(b)) u = 2; else if (/^\d{1,3}(\.\d{3}){2,}$/.test(b)) v ||= 1; else if (/^\d{1,3}(,\d{3}){2,}$/.test(b)) u ||= 1; } return v && u ? '' : v ? (v > 1 ? ',' : 'v') : u ? (u > 1 ? '.' : 'u') : ''; };
/** Chuỗi trông như số thì đổi ra số; mã có số 0 đầu, số quá dài (tài khoản, căn cước) giữ nguyên chữ. 1.234 và 1,234 hiểu là nghìn, trừ khi cột (dec, xem decOf) cho thấy đó là dấu thập phân; 250,000 lẫn giữa các số 1.200.000 vẫn là nghìn */
export function smart(s: string, dec = ''): string | number {
  const t = s.trim(), neg = /^\(.*\)$/.test(t) || /^-/.test(t) ? -1 : 1, u = bare(s), m = /^([1-9]\d{0,2})([.,])(\d{3})$/.exec(u), le = m && (m[2] === dec || (m[3] !== '000' && m[2] === { v: ',', u: '.' }[dec]));
  if (m) return neg * +(m[1] + (le ? '.' : '') + m[3]); if (/^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(u)) return neg * parseFloat(u.replace(/\./g, '').replace(',', '.')); if (/^[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(u)) return neg * parseFloat(u.replace(/,/g, '')); if (/^(0|[1-9]\d{0,14})([.,]\d+)?$/.test(u)) return neg * parseFloat(u.replace(',', '.')); return s;
}
/** Đổi cả bảng chữ ra số, xét kiểu viết số theo từng cột */
export function typedRows(g: string[][]): Cell[][] { const n = g.reduce((m, r) => Math.max(m, r.length), 0), col = [...Array(n).keys()].map((j) => decOf(g.map((r) => r[j]))), all = col.some((k) => k === ',' || k === 'v') && !col.some((k) => k === '.' || k === 'u') ? 'v' : ''; return g.map((r) => r.map((c, j) => smart(c, col[j] || all))); }
/** Ô số hoặc chữ ghi số; "9,5 triệu" cũng đọc được */
export const toNum = (c: Cell, dec = ''): number => { if (typeof c === 'number') return c; if (typeof c !== 'string') return NaN; const n = smart(c, dec); return typeof n === 'number' ? n : parseNum(c); };
/** Cột là mã, số thứ tự, năm, điện thoại (giữ nguyên dãy số) hay là tiền, số lượng (chấm phân cách), đoán theo tên cột */
const ID = /^(ma|stt|tt|thu tu|id|code|sku|barcode|mst|cccd|cmnd|cmtnd|cmt|can cuoc|chung minh|ho chieu|sdt|dt|dtdd|di dong|dien thoai|phone|mobile|tel|fax|hotline|zalo|stk|tk|tai khoan|nam|bien so|serial|seri|imei|so|so (thu tu|tt|hd|hdld|hop dong|hoa don|phieu|chung tu|ct|qd|quyet dinh|cv|cong van|dien thoai|dt|di dong|may|fax|tai khoan|tk|the|cccd|cmnd|cmt|can cuoc|chung minh|ho chieu|bhxh|bhyt|bao hiem|so|serial|seri|hieu|nha|phong|lo|van don|to khai|ho so|dang ky|giay)( .*)?)$|^(ma|stt|id|mst|cccd|cmnd|can cuoc|sdt|dien thoai|stk|tk|tai khoan|nam|bien so) /, TIEN = /^so |\b(tien|luong|thuong|gia|phi|phu cap|tro cap|ho tro|khau tru|giam tru|thuc (linh|lanh|nhan|thu|chi|te|tra)|thue|bhxh|bhyt|bhtn|bao hiem|doanh|cong no|no|thu|chi(?! nhanh)|tong|du (dau|cuoi|co)|phat sinh|von|lai|tam ung|ung|coc|hoan|phat|quy|ngan sach|chiet khau|hoa hong|sl|khoi|dien tich|ton|nhap|xuat|vnd|usd|cuoc)\b/;
export const kindOf = (h: string): 'id' | 'num' | '' => { const k = key(h).replace(/[^a-z0-9]+/g, ' ').trim(); return ID.test(k) ? 'id' : TIEN.test(k) ? 'num' : /\b(ma|stt|mst|cccd|cmnd|dien thoai|sdt|tai khoan|hop dong|hoa don|nam|id|code)\b/.test(k) ? 'id' : ''; };
/** Ngày có thật thì ra ngày; 31/02/1990, 12/25/1995, ô chỉ có giờ thì null */
export function toD(c: Cell): Date | null {
  if (c instanceof Date) return c.getFullYear() < 1900 ? null : c; const s = typeof c === 'string' ? c.trim() : '', a = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?!\d)(.*)$/.exec(s), b = a ? null : /^(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)(.*)$/.exec(s), m = a ? [a[3], a[2], a[1], a[4]] : b?.slice(1); if (!m) return null;
  const h = /^(?:[T\s]+(\d{1,2}):(\d\d)(?::(\d\d)(?:\.\d+)?)?\s*(?:(AM|SA)|(PM|CH))?)?$/i.exec(m[3]); if (!h || +m[0] < 1900) return null; const g = +(h[1] ?? 0), x = new Date(+m[0], +m[1] - 1, +m[2], h[4] ? g % 12 : h[5] ? (g % 12) + 12 : g, +(h[2] ?? 0), +(h[3] ?? 0)); return x.getMonth() === +m[1] - 1 && x.getDate() === +m[2] ? x : null;
}
/** Số ngày của Excel ra ngày theo giờ máy, đúng tới giây; dưới 1 là ô chỉ có giờ, mang năm 1899 */
const serial = (v: number) => { const s = Math.round(v * 86400), d = Math.floor(s / 86400); return new Date(1899, 11, (d > 0 && d < 60 ? 31 : 30) + d, 0, 0, s - d * 86400); };
/** File Excel thật, không phải bảng web hay CSV mang đuôi .xls */
export const realXls = (b: Uint8Array) => (b[0] === 0x50 && b[1] === 0x4b) || (b[0] === 0xd0 && b[1] === 0xcf) || (b[0] === 9 && b[1] < 9);
const grid = (name: string, all: string[][], keep: boolean, fmt: boolean): Sheet => { const on = all.map((_, i) => i).filter((i) => !isBlank(all[i])), g = on.map((i) => all[i]), rows = keep ? g : typedRows(g); return { name, rows, nos: on.map((i) => i + 1), w: fmt ? rows.map((r, i) => r.map((c, j) => (typeof c === 'number' && /\d[.,]\d/.test(g[i][j]) ? c.toLocaleString('vi-VN', { maximumFractionDigits: 10 }) : undefined))) : undefined }; };
const DONG = /\s*(đ|₫|vnd|vnđ|\$)$|^\$\s*/i;
/** keep: giữ nguyên chữ như trong file, dùng khi in ra giấy; fmt: kèm chữ Excel đang hiện ở các ô số; ct: kèm ô nào là công thức */
export async function readBook(f: File, keep = false, fmt = false, ct = false): Promise<Sheet[]> {
  const b = new Uint8Array(await f.arrayBuffer()), e = extOf(f.name); if (['csv', 'txt', 'tsv'].includes(e)) return [grid(f.name.replace(/\.[^.]+$/, ''), parseCSV(decode(b)), keep, fmt)];
  // Nhiều phần mềm, trang ngân hàng xuất "file Excel" mà bên trong là bảng web hoặc CSV
  const real = realXls(b), raw = real ? '' : decode(b), web = /^\ufeff?\s*<(?!\?xml)/.test(raw) && /<table/i.test(raw);
  if (!real && !web && !/^\ufeff?\s*<\?xml/.test(raw)) { if (/[\u0000-\u0008\u000e-\u001f\ufffd]/.test(raw.slice(0, 4000)) || !/[;,\t|]/.test(raw.split('\n')[0])) throw new Error(`${f.name} không phải file Excel thật, hoặc đã bị hỏng.`); return [grid('Sheet1', parseCSV(raw), keep, fmt)]; }
  const X = await xlsx(); let wb; try { wb = web ? X.read(raw, { type: 'string', raw: true, dense: true }) : X.read(b, { cellNF: true, dense: true }); } catch (err) { throw /password|encrypt/i.test(String(err)) ? new Error(`File ${f.name} có mật khẩu. Mở bằng Excel, bỏ mật khẩu rồi thử lại.`) : new Error(`Không đọc được ${f.name}. File có thể bị hỏng.`); }
  const isT = new Map<string, boolean>(), time = (z: string) => { let t = isT.get(z); if (t === undefined) isT.set(z, (t = X.SSF.is_date(z))); return t; }, d04 = wb.Workbook?.WBProps?.date1904 ? 1462 : 0;
  const get = (c?: import('xlsx').CellObject): Cell => { const v = c?.t === 'e' ? null : c?.v; if (v === undefined || v === null) return ''; if (typeof v === 'string') return web ? v.normalize('NFC').trim() : v.normalize('NFC'); if (v instanceof Date) return serial(+v / 864e5 + 25569); const z = String(c!.z ?? ''); if (typeof v !== 'number' || v < 0 || !z || !time(z)) return v; if (!/\[h/i.test(z) || v < 1) return serial(v + (v < 1 ? 0 : d04)); const s = Math.round(v * 86400); return `${Math.floor(s / 3600)}:${p2(Math.floor(s / 60) % 60)}${s % 60 ? `:${p2(s % 60)}` : ''}`; };
  const out = wb.SheetNames.map((name): Sheet => {
    const ws = wb.Sheets[name], d = ws['!data'] ?? [], nos: number[] = [], w: (string | undefined)[][] = [], fs: boolean[][] = []; let rows: Cell[][] = []; if (!ws['!ref']) return { name, rows }; const { s, e: z } = X.utils.decode_range(ws['!ref']);
    for (let r = s.r; r <= z.r && r < d.length; r++) { const q = d[r]?.slice(s.c, z.c + 1) ?? []; if (!q.some((c) => c && c.v !== undefined && c.v !== null)) continue; const o = Array.from(q, (c) => get(c)); nos.push(r + 1); rows.push(o); if (ct) fs.push(Array.from(q, (c) => !!c?.f)); if (fmt) w.push(o.map((c, j) => { const t = q[j]?.z, x = typeof c === 'number' && t && t !== 'General' ? String(q[j].w ?? '').replace(/[.,]/g, (y) => (y === ',' ? '.' : ',')).trim().replace(DONG, '') : ''; return /\d/.test(x) ? x : undefined; })); }
    const n = rows.reduce((m, r) => Math.max(m, r.length), 0); for (const r of rows) while (r.length < n) r.push(''); if (web && !keep) rows = typedRows(rows.map((r) => r.map(text)));
    // Ô gộp dọc: dòng nào cũng mang giá trị ô đầu. Số tiền gộp thì để trống, chép xuống là cộng thành mấy lần
    const at = new Map(nos.map((x, i) => [x - 1, i])), blank = rows.map(isBlank); if (!keep) for (const so of [false, true]) { const h = so && rows.length ? rows[headerAt(rows)] : []; for (const m of ws['!merges'] ?? []) { const i = at.get(m.s.r), j = m.s.c - s.c, v = i === undefined ? '' : rows[i][j]; if (i === undefined || v === '' || v === undefined || (typeof v === 'number') !== so || (so && kindOf(text(h[j])) !== 'id')) continue; for (let r = m.s.r + 1; r <= Math.min(m.e.r, z.r); r++) { const k = at.get(r); if (k !== undefined && !blank[k]) { rows[k][j] = v; if (fmt) w[k][j] = w[i][j]; } } } }
    return { name, rows, nos, w: fmt ? w : undefined, ...(ct && { f: fs }) };
  }).filter((s) => s.rows.length); if (!out.length) throw new Error(`File ${f.name} không có dữ liệu.`); return out;
}
/** Các đoạn trong dòng là dãy 1, 2, 3… (qua tháng thì 31 rồi 1), dãy năm hoặc dãy ngày: [ô đầu, số ô, loại] */
function runs(r: Cell[]): [number, number, string][] {
  const v = r.map((c): [string, number] | null => { const s = c instanceof Date ? '' : String(c ?? '').trim(), d = toD(c), m = /^(\d{1,2})[/-](\d{1,2})$/.exec(s); return d ? ['d', +d / 864e5] : m ? ['d', +m[2] * 31 + +m[1]] : /^\d{1,4}$/.test(s) ? [+s >= 1900 ? 'y' : 'n', +s] : null; }), out: [number, number, string][] = [];
  for (let i = 1, f = 0; i <= v.length; i++) { const a = v[i - 1], b = v[i]; if (a && b && a[0] === b[0] && (a[0] === 'd' ? b[1] > a[1] : b[1] === a[1] + 1 || (b[1] === 1 && a[1] >= 28 && a[1] <= 31))) continue; if (a && i - f >= (a[0] === 'n' ? 3 : 2)) out.push([f, i - f, a[0]]); f = i; } return out;
}
/** Dòng tiêu đề: dòng có nhiều tên cột khác nhau nhất trong 15 dòng đầu. Dãy 1 đến 31, dãy ngày cũng là tên cột nếu dòng trên, dòng dưới không có dãy như vậy (bảng chấm công) */
export function headerAt(rows: Cell[][]) { let best = 0, score = -1; const top = rows.slice(0, 16), rs = top.map(runs); top.slice(0, 15).forEach((r, i) => { const t = r.filter((c) => typeof c === 'string' && c.trim() && !/^\d/.test(c)).map(String), u = new Set(t).size, k = u + (i + 1 < top.length ? rs[i] : []).filter(([f, , l]) => ![rs[i - 1], rs[i + 1]].some((x) => x?.some((y) => y[0] === f && y[2] === l))).reduce((a, [, n]) => a + (n > 2 ? n : 1), 0), s = k - (t.length - u) * 0.25 - i * 0.6; if (t.length && k > 1 && s > score) { score = s; best = i; } }); return best; }
export type Tbl = { head: string[]; rows: Cell[][]; nos?: number[]; w?: (string | undefined)[][] };
/** at = -1: bảng không có dòng tiêu đề */
export function toTable(rows: Cell[][], at = headerAt(rows), s?: Pick<Sheet, 'nos' | 'w'>): Tbl {
  const n = rows.slice(Math.max(0, at)).reduce((m, r) => Math.max(m, r.length), 0), seen = new Map<string, number>(), h = [...Array(n).keys()].map((i) => { const s = text(rows[at]?.[i]).replace(/\s+/g, ' ').trim() || `Cột ${i + 1}`, k = (seen.get(s) ?? 0) + 1; seen.set(s, k); return k > 1 ? `${s} (${k})` : s; });
  const ix = rows.map((_, i) => i).filter((i) => i > at && !isBlank(rows[i])), used = h.map((x, i) => !/^Cột \d+$/.test(x) || ix.some((k) => String(rows[k][i] ?? '').trim())), cut = <T,>(l: T[]) => l.filter((_, i) => used[i]); return { head: cut(h), rows: ix.map((k) => cut(h.map((_, i) => rows[k][i] ?? ''))), ...(s && { nos: ix.map((k) => s.nos?.[k] ?? k + 1), ...(s.w && { w: ix.map((k) => cut(h.map((_, i) => s.w![k][i]))) }) }) };
}
export const tableOf = (s: Sheet, at?: number) => toTable(s.rows, at ?? headerAt(s.rows), s);
/** Danh sách cho ô chọn "Dòng tiêu đề" */
export const headRows = (s: Sheet): [string, string][] => [...s.rows.slice(0, 15).map((r, i): [string, string] => [String(i), `${s.nos?.[i] ?? i + 1}: ${r.map(text).filter((x) => x.trim()).slice(0, 4).join(', ').slice(0, 50) || '(trống)'}`]), ['-1', 'Không có, tự đặt Cột 1, 2, 3']];
export const fromPaste = (t: string): Cell[][] => typedRows(parseCSV(t.replace(/\r/g, '').replace(/\n+$/, ''), '\t'));
export const text = (c: Cell): string => (c === null || c === undefined ? '' : c instanceof Date ? dateVN(c) : typeof c === 'number' ? String(c).replace('.', ',') : typeof c === 'boolean' ? (c ? 'Có' : 'Không') : String(c));
const p2 = (n: number) => String(n).padStart(2, '0');
const gio = (x: Date, giay = x.getSeconds()) => `${p2(x.getHours())}:${p2(x.getMinutes())}${giay ? `:${p2(giay)}` : ''}`, coGio = (x: Date) => x.getHours() || x.getMinutes() || x.getSeconds();
export const dateVN = (d: Date) => { const x = new Date(Math.round(+d / 1000) * 1000); if (x.getFullYear() < 1900) return gio(x); const s = `${p2(x.getDate())}/${p2(x.getMonth() + 1)}/${x.getFullYear()}`; return coGio(x) ? `${s} ${gio(x)}` : s; };
export const same = (c: Cell) => key(text(c));
/** Ô dùng hiện trong bảng xem trước */
export const show = (c: Cell): string | number => (typeof c === 'number' ? c : text(c));
const isDate = (c: Cell): c is Date => c instanceof Date;
export type OutSheet = { name: string; head: string[]; rows: Cell[][]; mark?: (r: Cell[], i: number) => string | undefined };
export const sheetName = (s: string, used: Set<string>) => { const b = (s.normalize('NFC').replace(/[\\/?*[\]:']/g, ' ').replace(/\s+/g, ' ').trim() || 'Trống').slice(0, 31); let n = b, i = 2; while (used.has(n.toLowerCase())) { const t = ` (${i++})`; n = b.slice(0, 31 - t.length) + t; } used.add(n.toLowerCase()); return n; };
/** Ghi Excel có dòng tiêu đề đậm, lọc sẵn, cố định dòng đầu, cột vừa chữ */
export async function book(sheets: OutSheet[]): Promise<Blob> {
  const E = (await import('exceljs')).default, wb = new E.Workbook(), used = new Set<string>(); wb.creator = 'WoldTools';
  for (const s of sheets) {
    const ws = wb.addWorksheet(sheetName(s.name, used), { views: [{ state: 'frozen', ySplit: 1 }] }); ws.addRow(s.head); const hr = ws.getRow(1); hr.font = { bold: true, name: 'Calibri', size: 11 }; hr.alignment = { vertical: 'middle', wrapText: true }; hr.eachCell((c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE9EEFB' } }; c.border = { bottom: { style: 'medium', color: { argb: 'FF1F3FAE' } } }; });
    const ma = s.head.map((h) => kindOf(h) === 'id'), chi = (c: Date) => c.getFullYear() < 1900; // chi: ô chỉ có giờ, Excel lưu là phần lẻ của một ngày
    s.rows.forEach((r, i) => { const x = ws.addRow(r.map((c) => (isDate(c) ? (chi(c) ? (c.getHours() * 3600 + c.getMinutes() * 60 + c.getSeconds()) / 86400 : new Date(Date.UTC(c.getFullYear(), c.getMonth(), c.getDate(), c.getHours(), c.getMinutes(), c.getSeconds()))) : typeof c === 'string' && c.length > 32000 ? c.slice(0, 32000) : c === '' ? null : c ?? null))), m = s.mark?.(r, i); r.forEach((c, j) => { const q = x.getCell(j + 1); if (isDate(c)) q.numFmt = chi(c) ? (c.getSeconds() ? 'hh:mm:ss' : 'hh:mm') : coGio(c) ? 'dd/mm/yyyy hh:mm' : 'dd/mm/yyyy'; else if (typeof c === 'number') q.numFmt = !Number.isInteger(c) ? '#,##0.####' : ma[j] || (c >= 1900 && c <= 2100) ? '0' : '#,##0'; if (m) q.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: m } }; }); });
    s.head.forEach((h, j) => { let w = h.length; for (const r of s.rows.slice(0, 300)) { const c = r[j]; w = Math.max(w, typeof c === 'number' ? c.toLocaleString('vi-VN').length + 1 : text(c).length); } ws.getColumn(j + 1).width = Math.min(48, Math.max(8, w + 2)); }); if (s.head.length) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: s.head.length } };
  }
  return new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
export const saveSheet = async (s: OutSheet[], name: string) => save(await book(s), name);
export const csv = (t: Tbl, sep = ',') => '\ufeff' + [t.head, ...t.rows].map((r) => r.map((c) => { let s = text(c); if (typeof c === 'number') s = sep === ';' ? s : String(c); if (typeof c === 'string' && /^[=+\-@\t\r]/.test(s) && !/^[+-]?[\d\s.,]*%?$/.test(s)) s = `'${s}`; return new RegExp(`["\\n\\r${sep}]`).test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(sep)).join('\r\n');
