'use client';
import { khongDem } from './so-lieu';
import { coPhien, rest } from './supabase';
import { docThich, ghiThich } from './thich';
const RK = 'wt:vua-dung';
const read = (k: string): string[] => { try { const x = JSON.parse(localStorage.getItem(k) ?? '[]'); return Array.isArray(x) ? x.filter((s) => typeof s === 'string') : []; } catch { return []; } };
const write = (k: string, v: string[]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* máy chặn lưu */ } dispatchEvent(new Event('wt-doi')); };
export const recent = () => read(RK);
export const thich = () => docThich() ?? [];
/** Đặt lại cả danh sách theo đúng thứ tự. Có đăng nhập thì chép lên tài khoản */
export const datThich = (l: string[]) => { ghiThich(l); if (coPhien()) import('./notebook').then((m) => m.luuThich()); };
/** Thêm hoặc bỏ một công cụ, trả về danh sách trước khi đổi để còn hoàn tác */
export const doiThich = (s: string) => { const p = thich(); datThich(p.includes(s) ? p.filter((x) => x !== s) : [...p, s]); return p; };
/** Nhớ công cụ vừa dùng, và đếm một lượt (chỉ tên công cụ, không gửi gì về người dùng hay file). Không đếm khi nào thì xem khongDem. */
export function countUse(slug: string) { write(RK, [slug, ...recent().filter((x) => x !== slug)].slice(0, 8)); if (khongDem()) return; try { const k = `wt:dem:${slug}`; if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); rest('rpc/dem_luot', { p_cong_cu: slug })?.catch(() => {}); } catch { /* bỏ qua */ } }
