import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BT, O } from '@/components/BT';
import { Crumb } from '@/components/Rows';
import NoiBat from '@/components/NoiBat';
import { NhoLam } from '@/components/dich-vu/NhoLam';
import { ToolCards } from '@/components/The';
import { cumOf } from '@/tools/nhom';
import { GROUPS } from '@/tools/registry';
export const dynamicParams = false;
export const generateStaticParams = () => GROUPS.map((g) => ({ id: g.id }));
type P = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const id = (await params).id, g = GROUPS.find((x) => x.id === id); return g ? { title: `Công cụ ${g.name}`, description: `${g.desc} Dùng ngay trên trình duyệt.`, alternates: { canonical: `/nhom/${g.id}` } } : {}; }
export default async function Page({ params }: P) {
  const id = (await params).id, g = GROUPS.find((x) => x.id === id); if (!g) notFound(); const c = cumOf(g.id);
  return <div className="wrap"><Crumb items={[['Trang chủ', '/'], ['Tất cả công cụ', '/cong-cu'], [g.name]]} /><div className="toolhead"><O id={`g-${g.id}`} dac /><div><h1>{g.name}</h1><p>{g.desc}</p></div></div>
    {g.id === 'excel' && <NoiBat />}
    {(g.id === 'excel' ? c.filter(([, l]) => !l.includes('tien-do-du-an')) : c).map(([n, l]) => <section key={n} className="cum">{n && <h2>{n}</h2>}<ToolCards list={l} /></section>)}
    {g.id === 'excel' && <NhoLam ten="Việc của bạn không khớp công cụ nào?" />}
    <section className="cum khac"><h2>Nhóm khác</h2><nav className="nhay" aria-label="Nhóm khác">{GROUPS.filter((x) => x.id !== g.id).map((x) => <Link key={x.id} href={`/nhom/${x.id}`} prefetch={false}><BT id={`g-${x.id}`} />{x.name}</Link>)}</nav></section></div>;
}
