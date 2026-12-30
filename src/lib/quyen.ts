'use client';
import { cloud } from './supabase';

/* Công cụ có hạn dùng thử: hỏi máy chủ xem người này còn dùng được không. Máy chủ giữ ngày giờ, đồng hồ trên máy chỉ để hiện. */
export type Quyen = { con: boolean; quanTri: boolean; /** đã bấm bắt đầu chưa */ batDau: boolean; /** giờ hết hạn theo đồng hồ máy này; null là không giới hạn */ den: number | null };
type Tra = { con: boolean; quan_tri: boolean; bat_dau: string | null; den: string | null; luc: string };
const khoa = (slug: string) => `wt:quyen:${slug}`;
const doi = (x: Tra): Quyen => ({ con: x.con, quanTri: x.quan_tri, batDau: !!x.bat_dau, den: x.den ? Date.now() + Date.parse(x.den) - Date.parse(x.luc) : null });
async function goi(ham: 'quyen_dung' | 'bat_dau_dung_thu', slug: string, chu: string): Promise<Quyen> {
  const { data, error } = await (await cloud()).rpc(ham, { p_cong_cu: slug }); if (error) throw error; const q = doi(data as Tra);
  try { localStorage.setItem(khoa(slug), JSON.stringify({ chu, ...q })); } catch { /* máy chặn lưu: lần sau hỏi lại */ } return q;
}
export const hoiQuyen = (slug: string, chu: string) => goi('quyen_dung', slug, chu);
export const batDauThu = (slug: string, chu: string) => goi('bat_dau_dung_thu', slug, chu);
/** Câu trả lời lần trước, dùng khi mất mạng. Hết giờ thì coi như hết hạn */
export function quyenNho(slug: string, chu: string): Quyen | null { try { const x = JSON.parse(localStorage.getItem(khoa(slug)) ?? 'null'); return x && x.chu === chu ? { con: !!x.con && (x.den === null || x.den > Date.now()), quanTri: !!x.quanTri, batDau: !!x.batDau, den: x.den } : null; } catch { return null; } }
/** "2 ngày 5 giờ", "3 giờ 20 phút", "12 phút" */
export function conLai(ms: number) { const p = Math.max(1, Math.ceil(ms / 6e4)), n = Math.floor(p / 1440), g = Math.floor((p % 1440) / 60); return n ? `${n} ngày${g ? ` ${g} giờ` : ''}` : g ? `${g} giờ${p % 60 ? ` ${p % 60} phút` : ''}` : `${p} phút`; }
