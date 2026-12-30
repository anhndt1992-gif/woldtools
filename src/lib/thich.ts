/**
 * Danh sách Yêu thích trên máy. 'wt:ghim' (tên cũ của tính năng, giữ để không ai mất danh sách) là danh sách đang dùng.
 * 'wt:ghim-goc' là bản gần nhất đã khớp với tài khoản, kèm tài khoản đó là của ai. Có bản gốc thì biết máy này
 * vừa thêm gì, bỏ gì, nên hai máy cùng đổi không đè nhau, và danh sách của người này không lẫn sang người kia.
 */
const KHOA = 'wt:ghim', GOC = 'wt:ghim-goc';
type Goc = { u: string; l: string[] };
const loc = (x: unknown): string[] | null => (Array.isArray(x) ? [...new Set(x.filter((s): s is string => typeof s === 'string'))] : null);
const doc = (k: string): unknown => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
/** null: máy này chưa có danh sách, hoặc danh sách hỏng. Khác với danh sách trống do người dùng tự bỏ hết */
export const docThich = () => loc(doc(KHOA));
export const ghiThich = (l: string[]) => { try { localStorage.setItem(KHOA, JSON.stringify(l)); } catch { /* máy chặn lưu */ } dispatchEvent(new Event('wt-doi')); };
const docGoc = (): Goc | null => { const g = doc(GOC) as Goc | null, l = loc(g?.l); return g && typeof g.u === 'string' && l ? { u: g.u, l } : null; };
export const ghiGoc = (u: string, l: string[]) => { try { localStorage.setItem(GOC, JSON.stringify({ u, l })); } catch { /* máy chặn lưu */ } };
export const xoaThich = () => { try { localStorage.removeItem(KHOA); localStorage.removeItem(GOC); } catch { /* máy chặn lưu */ } dispatchEvent(new Event('wt-doi')); };
export const giong = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** Ghép ba bản: gốc, trên máy, trên tài khoản. Một bên không đổi thì lấy bên kia; cả hai cùng đổi thì lấy tài khoản rồi thêm, bỏ theo máy này */
export function ghepThich(goc: string[], may: string[], tk: string[]): string[] {
  if (giong(may, goc)) return tk; if (giong(tk, goc)) return may;
  const bo = new Set(goc.filter((x) => !may.includes(x))), them = may.filter((x) => !goc.includes(x) && !tk.includes(x)); return [...tk.filter((x) => !bo.has(x)), ...them];
}
/** Danh sách đang có trên máy là của tài khoản khác */
export const cuaNguoiKhac = (u: string) => { const g = docGoc(); return !!g && g.u !== u; };
/** Ghi tên chủ cho danh sách chưa của ai: từ lúc u đăng nhập, những gì có trên máy là của u, người vào sau không bị lẫn */
export const nhanChu = (u: string) => { if (!docGoc()) ghiGoc(u, []); };
/** Còn thay đổi chưa đưa lên tài khoản u */
export function conThich(u: string): boolean { const g = docGoc(), m = docThich(); return !!m && (g ? g.u === u && !giong(g.l, m) : m.length > 0); }
/** Vừa có bản mới của tài khoản: ghép vào danh sách trên máy, trả về danh sách sau khi ghép */
export function khopThich(u: string, tk: string[]): string[] {
  if (cuaNguoiKhac(u)) xoaThich(); const g = docGoc()?.l ?? [], m = docThich(), moi = ghepThich(g, m ?? g, tk); if (!m || !giong(m, moi)) ghiThich(moi); ghiGoc(u, tk); return moi;
}
/** Trả một công cụ vừa bỏ về chỗ cũ: ngay sau công cụ từng đứng trước nó */
export function traVe(l: string[], s: string, cu: string[]): string[] { if (l.includes(s)) return l; let i = cu.indexOf(s) - 1; while (i >= 0 && !l.includes(cu[i])) i--; const x = [...l]; x.splice(i < 0 ? 0 : l.indexOf(cu[i]) + 1, 0, s); return x; }
/** Đổi thứ tự các công cụ đang hiện; tên mà bản web này chưa biết thì để yên tại chỗ */
export function xepLai(l: string[], hien: string[]): string[] { const c = new Set(hien), x = [...hien]; return l.map((s) => (c.has(s) ? x.shift()! : s)); }
