import type { Metadata } from 'next';
import { Crumb } from '@/components/Rows';
import YeuThich from '@/components/YeuThich';
/** Danh sách riêng của từng người nên không đưa lên Google */
export const metadata: Metadata = { title: 'Công cụ yêu thích', description: 'Những công cụ bạn hay dùng, gom về một chỗ và xếp theo ý mình.', robots: { index: false, follow: true }, alternates: { canonical: '/yeu-thich' } };
export default function Page() {
  return <div className="wrap yt"><Crumb items={[['Trang chủ', '/'], ['Yêu thích']]} /><div className="dau"><h1>Yêu thích</h1><p>Những công cụ bạn hay dùng, gom về một chỗ. Ở đâu trên web thấy ngôi sao thì bấm để thêm vào đây.</p></div><YeuThich /></div>;
}
