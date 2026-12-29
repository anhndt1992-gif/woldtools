import type { Metadata } from 'next';
import { Crumb } from '@/components/Rows';
import { MauCards } from '@/components/The';
import { MAU, MAU_GROUPS } from '@/templates/list';
import { slug } from '@/lib/text';
export const metadata: Metadata = { title: 'Mẫu Word, Excel tiếng Việt', description: 'Công văn, quyết định, hợp đồng, đơn từ điền ngay trên web rồi tải Word. Bảng chấm công, bảng lương, công nợ, kho có sẵn công thức.', alternates: { canonical: '/mau' } };
export default function Page() {
  const n = (k: string) => MAU.filter((m) => m.kind === k).length;
  return <div className="wrap"><Crumb items={[['Trang chủ', '/'], ['Mẫu Word, Excel']]} /><div className="dau"><h1>Mẫu Word, Excel</h1><p>{n('word')} mẫu Word điền ngay trên web, xem trước rồi tải về. {n('excel')} bảng Excel có sẵn công thức, mở lên là nhập được.</p></div>
    <nav className="nhay" aria-label="Nhóm mẫu">{MAU_GROUPS.map((g) => <a key={g} href={`#${slug(g)}`}>{g}</a>)}</nav>
    {MAU_GROUPS.map((g) => <section key={g} id={slug(g)} className="cum"><h2>{g}</h2><MauCards list={MAU.filter((m) => m.group === g).map((m) => m.slug)} /></section>)}</div>;
}
