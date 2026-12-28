'use client';
import { useEffect, useState } from 'react';
import { hasCloud, rest } from '@/lib/supabase';
type N = { id: number; noi_dung: string; lien_ket: string | null };
/** Thông báo của quản trị viên, hỏi máy chủ mỗi phiên một lần */
export default function Notice() {
  const [n, setN] = useState<N | null>(null);
  useEffect(() => { if (!hasCloud) return; const show = (x: N | null) => { try { if (x && localStorage.getItem('wt:tb') !== String(x.id)) setN(x); } catch { /* bỏ qua */ } }; try { const c = sessionStorage.getItem('wt:tb'); if (c) { show(JSON.parse(c)); return; } } catch { /* bỏ qua */ } rest('thong_bao?select=id,noi_dung,lien_ket&hien=is.true&order=id.desc&limit=1').then((r) => (r?.ok ? r.json() : [])).then((l: N[]) => { try { sessionStorage.setItem('wt:tb', JSON.stringify(l[0] ?? null)); } catch { /* bỏ qua */ } show(l[0] ?? null); }).catch(() => {}); }, []);
  if (!n) return null; const href = n.lien_ket && /^(https:\/\/|\/)/.test(n.lien_ket) ? n.lien_ket : null;
  return <div className="notice" role="status"><span>{n.noi_dung} {href && <a href={href}>Xem thêm</a>}</span><button type="button" className="icon" aria-label="Ẩn thông báo" onClick={() => { try { localStorage.setItem('wt:tb', String(n.id)); } catch { /* bỏ qua */ } setN(null); }}>×</button></div>;
}
