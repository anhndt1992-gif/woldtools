import type { Metadata } from 'next';
import Link from 'next/link';
import { HomeDrop, Mine } from '@/components/bits';
import { BT, O } from '@/components/BT';
import { NutCaiApp } from '@/components/CaiApp';
import NoiBat from '@/components/NoiBat';
import Notice from '@/components/Notice';
import { NhoLam } from '@/components/dich-vu/NhoLam';
import { MauCards, ToolCards } from '@/components/The';
import { DEADLINES, LAW_CHECKED } from '@/lib/law';
import { addDays, today, vn } from '@/lib/dates';
import { MAU } from '@/templates/list';
import { byGroup, GROUPS, HOT, ROLES, TOOLS } from '@/tools/registry';
export const revalidate = 43200;
export const metadata: Metadata = { alternates: { canonical: '/' } };
const MAU_HAY = ['hop-dong-lao-dong', 'bang-luong', 'cong-van', 'bang-cham-cong', 'de-nghi-thanh-toan', 'don-xin-nghi-phep', 'theo-doi-cong-no', 'hop-dong-mua-ban', 'nhap-xuat-ton'];
export default function Home() {
  const now = today(), next = DEADLINES.filter((d) => d.date >= now).slice(0, 3);
  return <div className="wrap nha"><Notice /><div className="chao"><h1>Bạn cần làm việc gì?</h1><p>{TOOLS.length} công cụ và {MAU.length} mẫu Word, Excel cho việc văn phòng. File được xử lý ngay trên máy bạn, không tải lên đâu cả.</p></div>
    {next[0] && next[0].date <= addDays(now, 45) && <a className="sap" href="#lich"><BT id="u-lich" /><b>{next[0].date.slice(8)}/{next[0].date.slice(5, 7)}</b><span>{next[0].title}</span></a>}
    <div className="ban"><div className="bia"><HomeDrop /></div>
      {!!next.length && <aside className="memo" id="lich"><h2><BT id="u-lich" />Lịch cần nhớ</h2><ul>{next.map((d) => <li key={d.date + d.title}><time dateTime={d.date}>{d.date.slice(8)}/{d.date.slice(5, 7)}<small>{d.date.slice(0, 4)}</small></time><div>{d.tool ? <Link href={`/cong-cu/${d.tool}`} prefetch={false}>{d.title}</Link> : d.title}<div className="soft">{d.who}. <span style={{ display: 'inline-block' }}>{d.src}</span></div></div></li>)}</ul><p className="soft">Số liệu kiểm ngày {vn(LAW_CHECKED)}</p></aside>}</div>
    <Mine />
    <section className="sec hay"><div className="head"><h2>Hay dùng</h2><Link href="/cong-cu" prefetch={false}>Xem cả {TOOLS.length} công cụ</Link></div><ToolCards list={HOT.slice(0, 12).map((t) => t.slug)} /></section>
    <NoiBat />
    <NhoLam />
    <section className="app"><O id="u-may" /><div><h2>Tải WoldTools về máy</h2><p>Mở như một ứng dụng trên điện thoại và máy tính, khỏi gõ lại địa chỉ. Mất mạng vẫn mở được công cụ đã dùng qua.</p></div><NutCaiApp className="btn" chu="Tải app về máy" /></section>
    <section className="sec sau" id="tat-ca"><div className="head"><h2>Tìm theo nhóm</h2></div><ul className="bo">{GROUPS.map((g) => { const l = byGroup(g.id), to = g.id === 'pdf'; return <li key={g.id} id={g.id} className={to ? 'to' : undefined}><Link href={`/nhom/${g.id}`} prefetch={false} className="ten"><BT id={`g-${g.id}`} /><span>{g.name}<small>{l.length} công cụ</small></span></Link><div className="ruot"><ul>{[...l].sort((a, b) => (a.hot ?? 99) - (b.hot ?? 99)).slice(0, to ? 15 : 5).map((t) => <li key={t.slug}><Link href={`/cong-cu/${t.slug}`} prefetch={false}><BT id={t.slug} />{t.name}</Link></li>)}</ul><Link href={`/nhom/${g.id}`} prefetch={false} className="het">Xem cả {l.length} công cụ<BT id="u-tiep" /></Link></div></li>; })}</ul></section>
    <section className="sec sau"><div className="head"><h2>Tìm theo nghề</h2></div><div className="jobs">{ROLES.map((r) => <Link key={r.id} href={`/viec/${r.id}`} prefetch={false}><O id={`r-${r.id}`} /><span><b>{r.name}</b><span>{r.desc}</span></span></Link>)}</div></section>
    <section className="sec sau"><div className="head"><h2>Mẫu hay dùng</h2><Link href="/mau" prefetch={false}>Xem cả {MAU.length} mẫu</Link></div><MauCards list={MAU_HAY} /></section>
  </div>;
}
