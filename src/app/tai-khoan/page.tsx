import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import View from '@/components/tai-khoan/Account';
import { hasCloud } from '@/lib/supabase';
export const metadata: Metadata = { title: 'Tài khoản', description: 'Tên, mật khẩu và dữ liệu của bạn.', robots: { index: false } };
export default function Page() { if (!hasCloud) notFound(); return <div className="wrap" style={{ paddingTop: 28, paddingBottom: 20 }}><View /></div>; }
