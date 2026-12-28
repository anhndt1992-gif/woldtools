'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { hasCloud } from '@/lib/supabase';
import Find from './Find';
export const Logo = () => <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M2 5.500h10.500l3.500 4.500h14v18H2z" fill="#1f3fae" /><path d="M6.700 14.500l3 9 3.700-8.500 3.700 8.500 3-9" fill="none" stroke="#fff" strokeWidth="2.600" strokeLinejoin="round" strokeLinecap="round" /><circle cx="24.700" cy="22.200" r="2" fill="#ffe45c" /></svg>;
function Account() { const [n, setN] = useState(''); useEffect(() => { const f = () => { try { const s = JSON.parse(localStorage.getItem('wt-phien') ?? 'null'); setN(s?.user ? s.user.user_metadata?.ten || s.user.email.split('@')[0] : ''); } catch { setN(''); } }; f(); addEventListener('wt-phien', f); addEventListener('storage', f); return () => { removeEventListener('wt-phien', f); removeEventListener('storage', f); }; }, []); return n ? <Link href="/tai-khoan" prefetch={false} className="acc">{n}</Link> : <Link href="/dang-nhap" prefetch={false}>Đăng nhập</Link>; }
export default function Head() {
  const p = usePathname(), cur = (h: string) => (p === h || p.startsWith(`${h}/`) ? 'page' as const : undefined);
  return <header className="top"><div className="wrap"><Link href="/" className="brand" prefetch={false} aria-label="WoldTools, về trang chủ"><Logo />WoldTools</Link>{p !== '/' && <Find />}<nav className="nav" aria-label="Chính"><Link href="/#tat-ca" prefetch={false}>Công cụ</Link><Link href="/mau" prefetch={false} aria-current={cur('/mau')}>Mẫu Word, Excel</Link><Link href="/so-tay" prefetch={false} aria-current={cur('/so-tay')}>Sổ tay</Link>{hasCloud && <Account />}</nav></div></header>;
}
