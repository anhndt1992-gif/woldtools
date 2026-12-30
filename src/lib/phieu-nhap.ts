import type { PhieuExcel } from './dich-vu-qt';
import { parseNum } from './number';
/* Phần đang sửa dở của phiếu Excel ở trang quản trị. Mỗi ô nhớ cả chữ đang gõ (nay) lẫn chữ lúc bắt đầu sửa (goc),
   nhờ vậy biết ô nào có sửa thật, và biết khi máy khác vừa đổi đúng ô đó. Giữ trên máy này tới khi lưu, bỏ hoặc đăng xuất. */
export const O_SUA = ['gia', 'hen_giao', 'loi_nhan', 'ghi_chu'] as const;
export type OSua = (typeof O_SUA)[number];
type Chu = Record<OSua, string>;
export type SuaDo = { goc: Chu; nay: Chu };
type P = Pick<PhieuExcel, OSua>;
export const TEN_O: Record<OSua, string> = { gia: 'giá báo', hen_giao: 'ngày hẹn', loi_nhan: 'lời nhắn cho khách', ghi_chu: 'ghi chú riêng' };
export const soGia = (s: string) => (s.trim() ? Math.round(parseNum(s)) : null);
export const chuTuPhieu = (y: P): Chu => ({ gia: y.gia === null ? '' : y.gia.toLocaleString('vi-VN'), hen_giao: y.hen_giao ?? '', loi_nhan: y.loi_nhan, ghi_chu: y.ghi_chu });
export const moiSua = (y: P): SuaDo => ({ goc: chuTuPhieu(y), nay: chuTuPhieu(y) });
const giong = (k: OSua, a: string, b: string) => (k === 'gia' ? Object.is(soGia(a), soGia(b)) : a.trim() === b.trim());
export const oDaSua = (d: SuaDo) => O_SUA.filter((k) => !giong(k, d.goc[k], d.nay[k]));
/** Ghép với phiếu vừa lấy từ máy chủ: ô chưa đụng tới thì theo máy chủ, ô đang sửa thì giữ nguyên */
export function ghepSua(d: SuaDo, y: P): SuaDo {
  const m = chuTuPhieu(y), r: SuaDo = { goc: { ...d.goc }, nay: { ...d.nay } };
  for (const k of O_SUA) { if (giong(k, d.goc[k], d.nay[k])) { r.goc[k] = m[k]; r.nay[k] = m[k]; } else if (giong(k, d.nay[k], m[k])) r.goc[k] = m[k]; }
  return r;
}
/** Ô đang sửa ở đây mà máy khác cũng vừa đổi */
export const oTrung = (d: SuaDo, y: P) => { const m = chuTuPhieu(y); return oDaSua(d).filter((k) => !giong(k, d.goc[k], m[k])); };
/** Giải quyết các ô trùng: giữ phần đang sửa, hoặc lấy bản của máy khác */
export function chonTrung(d: SuaDo, y: P, giu: boolean): SuaDo { const m = chuTuPhieu(y), r: SuaDo = { goc: { ...d.goc }, nay: { ...d.nay } }; for (const k of oTrung(d, y)) { r.goc[k] = m[k]; if (!giu) r.nay[k] = m[k]; } return r; }
/** Phần gửi lên máy chủ: chỉ những ô có sửa */
export function phanGui(d: SuaDo): Partial<P> { const n = d.nay, co: P = { gia: soGia(n.gia), hen_giao: n.hen_giao || null, loi_nhan: n.loi_nhan.trim(), ghi_chu: n.ghi_chu.trim() }; return Object.fromEntries(oDaSua(d).map((k) => [k, co[k]])) as Partial<P>; }

const DAU = 'wt:px-nhap-', kho = <T,>(f: () => T, hong: T): T => { try { return f(); } catch { return hong; } };
export const docSua = (id: number): SuaDo | null => kho(() => { const d = JSON.parse(localStorage.getItem(DAU + id) ?? 'null'); return d?.goc && d?.nay && O_SUA.every((k) => typeof d.goc[k] === 'string' && typeof d.nay[k] === 'string') ? d : null; }, null);
export const ghiSua = (id: number, d: SuaDo | null) => kho(() => (d && oDaSua(d).length ? localStorage.setItem(DAU + id, JSON.stringify(d)) : localStorage.removeItem(DAU + id)), undefined);
/** Xoá phần sửa dở của những phiếu không còn. Không đưa danh sách thì xoá hết, dùng khi đăng xuất */
export const donSua = (con: number[] = []) => kho(() => { for (const k of Object.keys(localStorage)) if (k.startsWith(DAU) && !con.includes(+k.slice(DAU.length))) localStorage.removeItem(k); }, undefined);
