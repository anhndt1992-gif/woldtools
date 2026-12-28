import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Crumb } from '@/components/Rows';
import Feedback from '@/components/tai-khoan/Feedback';
import { hasCloud } from '@/lib/supabase';
export const metadata: Metadata = { title: 'Góp ý, báo lỗi', description: 'Báo lỗi hoặc xin thêm công cụ cho WoldTools.', alternates: { canonical: '/gop-y' } };
export default function Page() { if (!hasCloud) notFound(); return <div className="wrap"><Crumb items={[['Trang chủ', '/'], ['Góp ý, báo lỗi']]} /><div style={{ maxWidth: 640 }}><h1>Góp ý, báo lỗi</h1><p className="soft" style={{ margin: '6px 0 18px' }}>Gặp lỗi, thấy số liệu sai hay thiếu công cụ nào, bạn ghi ở đây.</p><Feedback /></div></div>; }
