'use client';
import { extOf, save } from './file';
import { key } from './text';
export type Cell = string | number | boolean | Date | null | undefined;
export type Sheet = { name: string; rows: Cell[][] };
export const xlsx = () => import('xlsx');
const isBlank = (r: Cell[]) => r.every((c) => c === null || c === undefined || String(c).trim() === '');
/** Đọc CSV mọi bảng mã hay gặp ở Việt Nam */
function decode(b: Uint8Array) { if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b); if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b); try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1258').decode(b).normalize('NFC'); } }
export function parseCSV(t: string, sep?: string): string[][] {
  t = t.replace(/^\ufeff/, ''); const m = t.match(/^sep=(.)\r?\n/i); if (m) { sep = m[1]; t = t.slice(m[0].length); }
  if (!sep) { const head = t.split(/\r?\n/).slice(0, 5).join('\n').replace(/"[^"]*"/g, ''); sep = [';', '\t', ',', '|'].map((s) => [s, head.split(s).length] as const).sort((a, b) => b[1] - a[1])[0][0]; }
  const rows: string[][] = []; let r: string[] = [], c = '', q = false; for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"' && !c) q = true; else if (x === sep) { r.push(c); c = ''; } else if (x === '\n' || x === '\r') { if (x === '\r' && t[i + 1] === '\n') i++; r.push(c); rows.push(r); r = []; c = ''; } else c += x; } if (c || r.length) { r.push(c); rows.push(r); } return rows;
}
/** Chuỗi trông như số thì đổi ra số; mã có số 0 đầu, số quá dài (tài khoản, căn cước) giữ nguyên chữ */
export function smart(s: string): string | number {
  const t = s.trim(), neg = /^\(.*\)$/.test(t) || /^-/.test(t), u = t.replace(/^[-(]+|\)$/g, '').replace(/\s?(đ|₫|vnd|vnđ)$/i, '');
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(u)) return (neg ? -1 : 1) * parseFloat(u.replace(/\./g, '').replace(',', '.')); if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(u)) return (neg ? -1 : 1) * parseFloat(u.replace(/,/g, '')); if (/^(0|[1-9]\d{0,14})([.,]\d+)?$/.test(u)) return (neg ? -1 : 1) * parseFloat(u.replace(',', '.')); return s;
}
/** File Excel thật, không phải bảng web hay CSV mang đuôi .xls */
export const realXls = (b: Uint8Array) => (b[0] === 0x50 && b[1] === 0x4b) || (b[0] === 0xd0 && b[1] === 0xcf) || (b[0] === 9 && b[1] < 9);
/** keep: giữ nguyên chữ như trong file, dùng khi in ra giấy */
export async function readBook(f: File, keep = false): Promise<Sheet[]> {
  const conv = keep ? (c: string): Cell => c : smart, b = new Uint8Array(await f.arrayBuffer()), e = extOf(f.name); if (['csv', 'txt', 'tsv'].includes(e)) return [{ name: f.name.replace(/\.[^.]+$/, ''), rows: parseCSV(decode(b)).filter((r) => !isBlank(r)).map((r) => r.map((c) => conv(c))) }];
  // Nhiều phần mềm, trang ngân hàng xuất "file Excel" mà bên trong là bảng web hoặc CSV
  const real = realXls(b), raw = real ? '' : decode(b), web = /^\ufeff?\s*<(?!\?xml)/.test(raw) && /<table/i.test(raw);
  if (!real && !web && !/^\ufeff?\s*<\?xml/.test(raw)) { if (/[\u0000-\u0008\u000e-\u001f\ufffd]/.test(raw.slice(0, 4000)) || !/[;,\t|]/.test(raw.split('\n')[0])) throw new Error(`${f.name} không phải file Excel thật, hoặc đã bị hỏng.`); return [{ name: 'Sheet1', rows: parseCSV(raw).filter((r) => !isBlank(r)).map((r) => r.map((c) => conv(c))) }]; }
  const X = await xlsx(); let wb; try { wb = web ? X.read(raw, { type: 'string', raw: true, dense: true }) : X.read(b, { cellDates: true, dense: true }); } catch (err) { throw /password|encrypt/i.test(String(err)) ? new Error(`File ${f.name} có mật khẩu. Mở bằng Excel, bỏ mật khẩu rồi thử lại.`) : new Error(`Không đọc được ${f.name}. File có thể bị hỏng.`); }
  const out = wb.SheetNames.map((name) => ({ name, rows: (X.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: true, defval: '', blankrows: false }) as Cell[][]).map((r) => r.map((c) => (typeof c === 'string' ? (web ? conv(c.normalize('NFC').trim()) : c.normalize('NFC')) : c))) })).filter((s) => s.rows.length); if (!out.length) throw new Error(`File ${f.name} không có dữ liệu.`); return out;
}
/** Dòng tiêu đề: dòng đầu tiên có nhiều ô chữ nhất trong 15 dòng đầu */
export function headerAt(rows: Cell[][]) { let best = 0, score = -1; rows.slice(0, 15).forEach((r, i) => { const t = r.filter((c) => typeof c === 'string' && c.trim() && !/^\d/.test(c)), s = new Set(t.map(String)).size - i * 0.6; if (t.length > 1 && s > score) { score = s; best = i; } }); return best; }
export type Tbl = { head: string[]; rows: Cell[][] };
export function toTable(rows: Cell[][], at = headerAt(rows)): Tbl {
  const n = rows.slice(at).reduce((m, r) => Math.max(m, r.length), 0), seen = new Map<string, number>(), h = [...Array(n).keys()].map((i) => { const s = String(rows[at]?.[i] ?? '').replace(/\s+/g, ' ').trim() || `Cột ${i + 1}`, k = (seen.get(s) ?? 0) + 1; seen.set(s, k); return k > 1 ? `${s} (${k})` : s; });
  const body = rows.slice(at + 1).filter((r) => !isBlank(r)), used = h.map((x, i) => !/^Cột \d+$/.test(x) || body.some((r) => String(r[i] ?? '').trim())); return { head: h.filter((_, i) => used[i]), rows: body.map((r) => h.map((_, i) => r[i] ?? '').filter((_, i) => used[i])) };
}
export const fromPaste = (t: string): Cell[][] => parseCSV(t.replace(/\r/g, '').replace(/\n+$/, ''), '\t').map((r) => r.map((c) => smart(c)));
export const text = (c: Cell): string => (c === null || c === undefined ? '' : c instanceof Date ? dateVN(c) : typeof c === 'number' ? String(c).replace('.', ',') : typeof c === 'boolean' ? (c ? 'Có' : 'Không') : String(c));
const p2 = (n: number) => String(n).padStart(2, '0');
export const dateVN = (d: Date) => { const x = new Date(d.getTime() + 1000); const s = `${p2(x.getDate())}/${p2(x.getMonth() + 1)}/${x.getFullYear()}`; return x.getHours() || x.getMinutes() ? `${s} ${p2(x.getHours())}:${p2(x.getMinutes())}` : s; };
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
    s.rows.forEach((r, i) => { const x = ws.addRow(r.map((c) => (isDate(c) ? new Date(Date.UTC(c.getFullYear(), c.getMonth(), c.getDate(), c.getHours(), c.getMinutes(), c.getSeconds() + (c.getSeconds() % 2 ? 1 : 0))) : typeof c === 'string' && c.length > 32000 ? c.slice(0, 32000) : c ?? ''))), m = s.mark?.(r, i); r.forEach((c, j) => { const q = x.getCell(j + 1); if (isDate(c)) q.numFmt = c.getHours() || c.getMinutes() ? 'dd/mm/yyyy hh:mm' : 'dd/mm/yyyy'; else if (typeof c === 'number') q.numFmt = Number.isInteger(c) ? '#,##0' : '#,##0.####'; if (typeof c === 'number' && Number.isInteger(c) && c >= 1900 && c <= 2100) q.numFmt = '0'; if (m) q.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: m } }; }); });
    s.head.forEach((h, j) => { let w = h.length; for (const r of s.rows.slice(0, 300)) { const c = r[j]; w = Math.max(w, typeof c === 'number' ? c.toLocaleString('vi-VN').length + 1 : text(c).length); } ws.getColumn(j + 1).width = Math.min(48, Math.max(8, w + 2)); }); if (s.head.length) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: s.head.length } };
  }
  return new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
export const saveSheet = async (s: OutSheet[], name: string) => save(await book(s), name);
export const csv = (t: Tbl, sep = ',') => '\ufeff' + [t.head, ...t.rows].map((r) => r.map((c) => { let s = text(c); if (typeof c === 'number') s = sep === ';' ? s : String(c); if (typeof c === 'string' && /^[=+@\t]/.test(s)) s = `'${s}`; return new RegExp(`["\\n\\r${sep}]`).test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(sep)).join('\r\n');
