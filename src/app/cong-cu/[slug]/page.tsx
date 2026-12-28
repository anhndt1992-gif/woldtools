import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PinBtn } from '@/components/bits';
import { Crumb } from '@/components/Rows';
import { SITE } from '@/lib/site';
import { MAU_MAP } from '@/templates/list';
import ToolHost from '@/tools/ToolHost';
import { byGroup, GROUPS, ROLES, TOOL_MAP, TOOLS } from '@/tools/registry';
export const dynamicParams = false;
export const generateStaticParams = () => TOOLS.map((t) => ({ slug: t.slug }));
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const t = TOOL_MAP[(await params).slug]; if (!t) return {}; return { title: t.name, description: `${t.desc} Miễn phí, không cần cài đặt.`, alternates: { canonical: `/cong-cu/${t.slug}` }, openGraph: { title: t.name, description: t.desc, url: `/cong-cu/${t.slug}` } }; }
/** Mẫu liên quan tới từng công cụ */
const TO_MAU: Record<string, string[]> = { 'luong-gross-net': ['bang-luong', 'hop-dong-lao-dong'], 'luong-ngay-cong': ['bang-cham-cong', 'bang-luong'], 'tien-tang-ca': ['bang-cham-cong', 'bang-luong'], 'nghi-phep-nam': ['don-xin-nghi-phep', 'bang-cham-cong'], 'tro-cap-thoi-viec': ['don-xin-nghi-viec', 'quyet-dinh-nghi-viec'], 'tro-cap-that-nghiep': ['don-xin-nghi-viec', 'quyet-dinh-nghi-viec'], 'thue-ho-kinh-doanh': ['so-doanh-thu', 'so-thu-chi'], 'phieu-thu-chi': ['so-thu-chi', 'de-nghi-thanh-toan'], 'bao-gia': ['hop-dong-mua-ban', 'theo-doi-cong-no'], 'khau-hao-tai-san': ['khau-hao-tai-san-co-dinh'], 'lai-cham-thanh-toan': ['theo-doi-cong-no', 'giay-vay-tien'], 'tron-thu': ['giay-moi-hop', 'thu-moi-nhan-viec'], 'in-tem-nhan': ['nhap-xuat-ton'], 'ngay-lam-viec': ['bang-cham-cong', 'don-xin-nghi-phep'], 'thuong-tet': ['quyet-dinh-khen-thuong', 'bang-luong'], 'tinh-tra-gop': ['giay-vay-tien'] };
export default async function Page({ params }: P) {
  const t = TOOL_MAP[(await params).slug]; if (!t) notFound(); const g = GROUPS.find((x) => x.id === t.group)!, near = new Set(ROLES.flatMap((r) => r.tasks).filter(([, l]) => l.includes(t.slug)).flatMap(([, l]) => l)), rel = [...new Set([...near, ...byGroup(t.group).map((x) => x.slug)])].filter((s) => s !== t.slug && TOOL_MAP[s]).slice(0, 8), mau = TO_MAU[t.slug] ?? [], file = t.ext !== undefined && !['tao-ma-qr'].includes(t.slug);
  const ld = { '@context': 'https://schema.org', '@type': 'WebApplication', name: t.name, description: t.desc, url: `${SITE.url}/cong-cu/${t.slug}`, applicationCategory: 'BusinessApplication', operatingSystem: 'Web', inLanguage: 'vi', offers: { '@type': 'Offer', price: '0', priceCurrency: 'VND' } };
  return <div className="wrap"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} /><Crumb items={[['Trang chủ', '/'], [g.name, `/#${g.id}`], [t.name]]} /><div className="toolhead"><div><h1>{t.name}</h1><p>{t.desc}</p></div><PinBtn slug={t.slug} /></div>
    <div className="tool"><ToolHost slug={t.slug} /></div>{file && <p className="private"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3" /></svg>File được xử lý ngay trên máy bạn, không tải lên đâu cả. Đóng trang là hết.</p>}
    <div className="after">{!!t.how.length && <section><h2>Cách dùng</h2><ol className="how">{t.how.map((h) => <li key={h}>{h}</li>)}</ol></section>}<section><h2>Việc liên quan</h2><ul className="links">{mau.map((s) => <li key={s}><Link href={`/mau/${s}`} prefetch={false}>Mẫu {MAU_MAP[s].name.charAt(0).toLowerCase() + MAU_MAP[s].name.slice(1)}</Link></li>)}{rel.map((s) => <li key={s}><Link href={`/cong-cu/${s}`} prefetch={false}>{TOOL_MAP[s].name}</Link></li>)}</ul></section></div></div>;
}
