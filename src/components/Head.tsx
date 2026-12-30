'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { DV } from '@/lib/dv';
import { hasCloud } from '@/lib/supabase';
import { BT } from './BT';
import { NutCaiApp } from './CaiApp';
import Find from './Find';
import { NutMau } from './NenMau';
export const Logo = () => <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M2 5.500h10.500l3.500 4.500h14v18H2z" fill="#1f3fae" /><path d="M6.700 14.500l3 9 3.700-8.500 3.700 8.500 3-9" fill="none" stroke="#fff" strokeWidth="2.600" strokeLinejoin="round" strokeLinecap="round" /><circle cx="24.700" cy="22.200" r="2" fill="#ffe45c" /></svg>;
export const Brand = () => <Link href="/" className="brand" prefetch={false} aria-label="WoldTools, về trang chủ"><Logo /><span><b>WoldTools</b><span>Miễn phí - không giới hạn lượt dùng</span></span></Link>;
function Account() { const [n, setN] = useState(''); useEffect(() => { const f = () => { try { const s = JSON.parse(localStorage.getItem('wt-phien') ?? 'null'); setN(s?.user ? s.user.user_metadata?.ten || s.user.email.split('@')[0] : ''); } catch { setN(''); } }; f(); addEventListener('wt-phien', f); addEventListener('storage', f); return () => { removeEventListener('wt-phien', f); removeEventListener('storage', f); }; }, []); return <Link href={n ? '/tai-khoan' : '/dang-nhap'} prefetch={false} className={n ? 'vao acc' : 'vao'} aria-label={n ? `Tài khoản ${n}` : 'Đăng nhập'}><BT id="u-nguoi" /><span>{n || 'Đăng nhập'}</span></Link>; }
export default function Head() {
  const p = usePathname(), khung = useRef<HTMLElement>(null);
  // Máy đặt chữ to thì đầu trang cao hơn mức định sẵn: báo chiều cao thật để menu trái, khung kết quả, chỗ neo không bị che
  useEffect(() => { const h = khung.current, r = document.documentElement; if (!h) return; const f = () => { r.style.removeProperty('--top'); if (h.offsetHeight > parseFloat(getComputedStyle(r).getPropertyValue('--top')) + 1) r.style.setProperty('--top', `${h.offsetHeight}px`); }, o = new ResizeObserver(f); o.observe(h); return () => o.disconnect(); }, []);
  return <header className="top" ref={khung}><div><Brand /><Find /><nav className="nav" aria-label="Chính"><Link href={DV.duong} className="dv" prefetch={false} aria-current={p === DV.duong ? 'page' : undefined}><BT id="u-dich-vu" /><span>{DV.ten}</span></Link><NutCaiApp className="tai" chu="Tải app" />{hasCloud && <Account />}</nav><NutMau /></div></header>;
}
