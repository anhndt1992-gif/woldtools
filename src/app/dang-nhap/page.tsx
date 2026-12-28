import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import View from '@/components/tai-khoan/Login';
import { hasCloud } from '@/lib/supabase';
export const metadata: Metadata = { title: 'Đăng nhập', description: 'Đăng nhập WoldTools để mở sổ tay trên nhiều máy.', robots: { index: false } };
export default function Page() { if (!hasCloud) notFound(); return <div className="wrap" style={{ paddingTop: 28, paddingBottom: 20 }}><View /></div>; }
