import type { Metadata } from 'next';
import Link from 'next/link';
import { Crumb } from '@/components/Rows';
import { MAU, MAU_GROUPS } from '@/templates/list';
import { slug } from '@/lib/text';
export const metadata: Metadata = { title: 'Mẫu Word, Excel tiếng Việt', description: 'Công văn, quyết định, hợp đồng, đơn từ điền ngay trên web rồi tải Word. Bảng chấm công, bảng lương, công nợ, kho có sẵn công thức.', alternates: { canonical: '/mau' } };
export default function Page() {
  return <div className="wrap"><Crumb items={[['Trang chủ', '/'], ['Mẫu Word, Excel']]} /><h1>Mẫu Word, Excel</h1><p className="soft" style={{ margin: '5px 0 18px', maxWidth: '70ch' }}>Mẫu Word điền ngay trên web, xem trước rồi tải về. Bảng Excel có sẵn công thức, mở lên là nhập được.</p><nav className="tabs" aria-label="Nhóm mẫu">{MAU_GROUPS.map((g) => <a key={g} href={`#${slug(g)}`}>{g}</a>)}</nav><div className="sheet">{MAU_GROUPS.map((g) => <section key={g} id={slug(g)} style={{ marginBottom: 30 }}><h2 style={{ marginBottom: 6 }}>{g}</h2><ul className="rows">{MAU.filter((m) => m.group === g).map((m) => <li key={m.slug}><Link href={`/mau/${m.slug}`} prefetch={false}><b>{m.name}</b><span>{m.desc}</span></Link></li>)}</ul></section>)}</div></div>;
}
