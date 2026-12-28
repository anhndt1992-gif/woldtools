import type { Metadata } from 'next';
import Link from 'next/link';
import Find from '@/components/Find';
import { HomeDrop, Mine } from '@/components/bits';
import Notice from '@/components/Notice';
import { DEADLINES, LAW_CHECKED } from '@/lib/law';
import { today, vn } from '@/lib/dates';
import { MAU, MAU_GROUPS } from '@/templates/list';
import { byGroup, GROUPS, HOT, ROLES } from '@/tools/registry';
export const revalidate = 43200;
export const metadata: Metadata = { alternates: { canonical: '/' } };
export default function Home() {
  const now = today(), next = DEADLINES.filter((d) => d.date >= now).slice(0, 5);
  return <div className="wrap"><Notice /><div className="desk"><div><h1>Bạn cần làm việc gì?</h1><Find big /><HomeDrop /><h2 className="hoth">Hay dùng</h2><ul className="hot">{HOT.slice(0, 18).map((t) => <li key={t.slug}><Link href={`/cong-cu/${t.slug}`} prefetch={false}>{t.name}</Link></li>)}</ul></div>
    {!!next.length && <aside className="memo"><h2>Lịch cần nhớ</h2><ul>{next.map((d) => <li key={d.date + d.title}><time dateTime={d.date}>{d.date.slice(8)}/{d.date.slice(5, 7)}<small>{d.date.slice(0, 4)}</small></time><div>{d.tool ? <Link href={`/cong-cu/${d.tool}`} prefetch={false}>{d.title}</Link> : d.title}<div className="soft">{d.who}. {d.src}</div></div></li>)}</ul><p className="soft" style={{ padding: '8px 0' }}>Số liệu kiểm ngày {vn(LAW_CHECKED)}</p></aside>}</div>
    <Mine />
    <section className="sec"><div className="head"><h2>Theo nghề</h2></div><div className="jobs">{ROLES.map((r) => <Link key={r.id} href={`/viec/${r.id}`} prefetch={false}><b>{r.name}</b><span>{r.desc}</span></Link>)}</div></section>
    <section className="sec" id="tat-ca"><div className="head"><h2>Tất cả công cụ</h2></div><div className="panel"><div className="index">{GROUPS.map((g) => <section key={g.id} id={g.id}><h3>{g.name}</h3><ul>{byGroup(g.id).map((t) => <li key={t.slug}><Link href={`/cong-cu/${t.slug}`} prefetch={false}>{t.name}</Link></li>)}</ul></section>)}</div></div></section>
    <section className="sec"><div className="head"><h2>Mẫu Word, Excel</h2><Link href="/mau" prefetch={false}>Xem tất cả mẫu</Link></div><div className="panel"><div className="index">{MAU_GROUPS.map((g) => <section key={g}><h3>{g}</h3><ul>{MAU.filter((m) => m.group === g).map((m) => <li key={m.slug}><Link href={`/mau/${m.slug}`} prefetch={false}>{m.name}</Link></li>)}</ul></section>)}</div></div></section>
  </div>;
}
