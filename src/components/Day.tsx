'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { DV } from '@/lib/dich-vu';
import { BT } from './BT';
/** Thanh dưới trên điện thoại. Trong trang công cụ thì ẩn, nhường chỗ cho việc đang làm. Tài khoản nằm ở góc trên bên phải nên không lặp lại ở đây. */
export default function Day() {
  const p = usePathname(), an = /^\/(cong-cu|mau)\/./.test(p) || p.startsWith('/quan-tri');
  useEffect(() => { document.body.classList.toggle('co-day', !an); }, [an]);
  if (an) return null;
  const M = (h: string, id: string, n: string, on = p === h) => <Link href={h} prefetch={false} className={h === DV.duong ? 'dv' : undefined} aria-current={on ? 'page' : undefined}><BT id={id} />{n}</Link>;
  return <nav className="day" aria-label="Lối tắt">{M('/', 'u-nha', 'Trang chủ')}{M('/cong-cu', 'u-luoi', 'Công cụ', p === '/cong-cu' || p.startsWith('/nhom/') || p.startsWith('/viec/'))}{M(DV.duong, 'pdf-sang-excel', 'Làm Excel')}{M('/mau', 'u-mau', 'Mẫu')}{M('/so-tay', 'u-so-tay', 'Sổ tay')}</nav>;
}
