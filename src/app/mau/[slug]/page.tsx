import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { O } from '@/components/BT';
import { MoiCaPhe } from '@/components/CaPhe';
import { Crumb } from '@/components/Rows';
import { NhoLam } from '@/components/dich-vu/NhoLam';
import { MauCards } from '@/components/The';
import { LOAI_VIEC } from '@/lib/dich-vu';
import { MAU, MAU_MAP } from '@/templates/list';
import { EXCEL } from '@/templates/excel';
import { WORD } from '@/templates/word';
import Filler from '@/templates/Filler';
import { slug as sl } from '@/lib/text';
export const dynamicParams = false;
export const generateStaticParams = () => MAU.map((m) => ({ slug: m.slug }));
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const m = MAU_MAP[(await params).slug]; if (!m) return {}; const t = `Mẫu ${m.name.charAt(0).toLowerCase()}${m.name.slice(1)} ${m.kind === 'word' ? 'Word' : 'Excel'}`; return { title: t, description: `${m.desc} Tải miễn phí.`, alternates: { canonical: `/mau/${m.slug}` }, openGraph: { title: t, description: m.desc, url: `/mau/${m.slug}` } }; }
export default async function Page({ params }: P) {
  const m = MAU_MAP[(await params).slug]; if (!m) notFound(); const x = EXCEL[m.slug], rel = MAU.filter((q) => q.slug !== m.slug && (q.group === m.group || q.roles.some((r) => m.roles.includes(r)))).sort((a, b) => +(b.group === m.group) - +(a.group === m.group)).slice(0, 6);
  return <div className="wrap"><Crumb items={[['Trang chủ', '/'], ['Mẫu Word, Excel', '/mau'], [m.name]]} /><div className={`toolhead mau-${m.kind}`}><O id={`m-${m.kind}`} dac /><div><h1>{m.name}</h1><p>{m.desc}</p></div></div><div className="tool">{m.kind === 'word' ? <Filler word={WORD[m.slug]} name={m.name} slug={m.slug} /> : <div className="stack"><div className="bar"><a className="btn" href={`/mau/${m.slug}.xlsx`} download>Tải Excel</a><span className="soft small">Mở bằng Excel, WPS hoặc Google Trang tính.</span></div><img className="shot" src={`/mau/xem/${m.slug}.webp`} alt={`Hình bảng ${m.name}`} width={x.w} height={x.h} /><p className="note">Hình dựng từ đúng file tải về, số liệu bên trong là ví dụ. Ô nền vàng nhạt là chỗ bạn nhập, ô còn lại tự tính.</p></div>}</div>
    <div className="after">{m.kind === 'excel' && <section><h2>Cách dùng</h2><ol className="how">{x.how.map((h) => <li key={h}>{h}</li>)}</ol></section>}<section><div className="head"><h2>Mẫu cùng loại</h2><Link href={`/mau#${sl(m.group)}`} prefetch={false}>Xem cả nhóm</Link></div><MauCards list={rel.map((q) => q.slug)} /></section>{m.kind === 'excel' && <NhoLam ten="Mẫu này chưa khớp cách làm của bạn?" loai={LOAI_VIEC.find((v) => v.san?.includes(`/mau/${m.slug}`))?.id} />}<section className="camon"><p><b>Mẫu nào cũng tải miễn phí, không giới hạn.</b> <span className="soft">Mẫu này giúp được bạn thì mời mình một ly cà phê nhé.</span></p><MoiCaPhe /></section></div></div>;
}
