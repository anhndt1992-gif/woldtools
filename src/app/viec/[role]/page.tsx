import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BT, O } from '@/components/BT';
import { Crumb } from '@/components/Rows';
import { MauCards, ToolCards } from '@/components/The';
import { MAU } from '@/templates/list';
import { ROLES } from '@/tools/registry';
export const dynamicParams = false;
export const generateStaticParams = () => ROLES.map((r) => ({ role: r.id }));
type P = { params: Promise<{ role: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const id = (await params).role, r = ROLES.find((x) => x.id === id); return r ? { title: `Công cụ cho ${r.name.toLowerCase()}`, description: r.desc, alternates: { canonical: `/viec/${r.id}` } } : {}; }
export default async function Page({ params }: P) {
  const id = (await params).role, r = ROLES.find((x) => x.id === id); if (!r) notFound(); const m = MAU.filter((x) => x.roles.includes(r.id));
  return <div className="wrap"><Crumb items={[['Trang chủ', '/'], [r.name]]} /><div className="toolhead"><O id={`r-${r.id}`} dac /><div><h1>{r.name}</h1><p>{r.desc}</p></div></div>
    {r.tasks.map(([n, l]) => <section key={n} className="cum"><h2>{n}</h2><ToolCards list={l} /></section>)}{!!m.length && <section className="cum"><h2>Mẫu Word, Excel</h2><MauCards list={m.map((x) => x.slug)} /></section>}
    <section className="cum khac"><h2>Nghề khác</h2><nav className="nhay" aria-label="Nghề khác">{ROLES.filter((x) => x.id !== r.id).map((x) => <Link key={x.id} href={`/viec/${x.id}`} prefetch={false}><BT id={`r-${x.id}`} />{x.name}</Link>)}</nav></section></div>;
}
