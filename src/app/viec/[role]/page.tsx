import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Crumb, ToolRows } from '@/components/Rows';
import { MAU } from '@/templates/list';
import { ROLES } from '@/tools/registry';
export const dynamicParams = false;
export const generateStaticParams = () => ROLES.map((r) => ({ role: r.id }));
type P = { params: Promise<{ role: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const id = (await params).role, r = ROLES.find((x) => x.id === id); return r ? { title: `Công cụ cho ${r.name.toLowerCase()}`, description: r.desc, alternates: { canonical: `/viec/${r.id}` } } : {}; }
export default async function Page({ params }: P) {
  const id = (await params).role, r = ROLES.find((x) => x.id === id); if (!r) notFound(); const m = MAU.filter((x) => x.roles.includes(r.id));
  return <div className="wrap"><Crumb items={[['Trang chủ', '/'], [r.name]]} /><h1>{r.name}</h1><p className="soft" style={{ margin: '5px 0 20px' }}>{r.desc}</p><nav className="tabs" aria-label="Nghề khác">{ROLES.map((x) => <Link key={x.id} href={`/viec/${x.id}`} prefetch={false} aria-current={x.id === r.id ? 'page' : undefined}>{x.name}</Link>)}</nav><div className="sheet">{r.tasks.map(([n, l]) => <section key={n} style={{ marginBottom: 30 }}><h2 style={{ marginBottom: 6 }}>{n}</h2><ToolRows list={l} /></section>)}{!!m.length && <section><h2 style={{ marginBottom: 6 }}>Mẫu Word, Excel</h2><ul className="rows">{m.map((x) => <li key={x.slug}><Link href={`/mau/${x.slug}`} prefetch={false}><b>{x.name}</b><span>{x.desc}</span></Link></li>)}</ul></section>}</div></div>;
}
