import type { Metadata } from 'next';
import { Crumb } from '@/components/Rows';
import Notebook from '@/components/so-tay/Notebook';
export const metadata: Metadata = { title: 'Sổ tay: việc cần làm, ghi chú, danh bạ, thu chi', description: 'Ghi việc cần làm có hẹn ngày, ghi chú, danh bạ khách hàng và thu chi hằng tháng. Tải ra Excel, không cần tài khoản.', alternates: { canonical: '/so-tay' } };
export default function Page() { return <div className="wrap"><Crumb items={[['Trang chủ', '/'], ['Sổ tay']]} /><h1 style={{ marginBottom: 14 }}>Sổ tay</h1><Notebook /></div>; }
