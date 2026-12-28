'use client';
import { rest } from './supabase';
const RK = 'wt:vua-dung', PK = 'wt:ghim';
const read = (k: string): string[] => { try { const x = JSON.parse(localStorage.getItem(k) ?? '[]'); return Array.isArray(x) ? x.filter((s) => typeof s === 'string') : []; } catch { return []; } };
const write = (k: string, v: string[]) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* máy chặn lưu */ } dispatchEvent(new Event('wt-doi')); };
export const recent = () => read(RK);
export const pins = () => read(PK);
export const togglePin = (s: string) => { const p = pins(), n = p.includes(s) ? p.filter((x) => x !== s) : [...p, s]; write(PK, n); if (localStorage.getItem('wt-phien')) import('./notebook').then((m) => m.savePins(n)); };
/** Nhớ công cụ vừa dùng, và đếm một lượt (chỉ tên công cụ, không gửi gì về người dùng hay file). Chạy thử trên máy mình thì không đếm. */
export function countUse(slug: string) { write(RK, [slug, ...recent().filter((x) => x !== slug)].slice(0, 8)); if (/^(localhost|127\.|192\.168\.)/.test(location.hostname)) return; try { const k = `wt:dem:${slug}`; if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); rest('rpc/dem_luot', { p_cong_cu: slug })?.catch(() => {}); } catch { /* bỏ qua */ } }
