import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import View from '@/components/tai-khoan/Admin';
import { hasCloud } from '@/lib/supabase';
export const metadata: Metadata = { title: 'Quản trị', description: 'Trang dành cho quản trị viên.', robots: { index: false } };
export default function Page() { if (!hasCloud) notFound(); return <div className="wrap" style={{ paddingTop: 28, paddingBottom: 20 }}><View /></div>; }
