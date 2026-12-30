'use client';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { useNotebook } from '@/lib/notebook';
import { hasCloud } from '@/lib/supabase';
import { BT } from './BT';
/** Cổng của công cụ phải có tài khoản: chưa đăng nhập thì mời đăng ký kèm bản xem thử, đăng nhập rồi thì vào thẳng */
export default function CanTaiKhoan({ slug, loi, xem, children }: { slug: string; /** các câu nói rõ được gì */ loi: string[]; /** bản xem thử đặt dưới lời mời */ xem: ReactNode; children: ReactNode }) {
  const { ready, who } = useNotebook(); if (hasCloud && !ready) return <p className="dang-mo">Đang mở công cụ…</p>; if (!hasCloud || who) return <>{children}</>;
  return <div className="cong-vao"><div className="moi-vao"><span className="o-khoa"><BT id="u-khoa" /></span><div><h2>Đăng ký để dùng miễn phí</h2><ul>{loi.map((s) => <li key={s}><BT id="u-xong" />{s}</li>)}</ul>
    <div className="bar"><Link className="btn vang" href={`/dang-nhap?moi=1&ve=/cong-cu/${slug}`} prefetch={false}><BT id="u-khoa" />Đăng ký, dùng miễn phí</Link><Link className="btn alt" href={`/dang-nhap?ve=/cong-cu/${slug}`} prefetch={false}>Đã có tài khoản, đăng nhập</Link></div></div></div>{xem}</div>;
}
