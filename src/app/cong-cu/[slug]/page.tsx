import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NutThich } from '@/components/Sao';
import { BT, O } from '@/components/BT';
import { MoiCaPhe } from '@/components/CaPhe';
import { NhoLam } from '@/components/dich-vu/NhoLam';
import { MauCards, ToolCards } from '@/components/The';
import { LOAI_VIEC } from '@/lib/dich-vu';
import { Crumb } from '@/components/Rows';
import { SITE } from '@/lib/site';
import ToolHost from '@/tools/ToolHost';
import { lienQuan } from '@/tools/nhom';
import { GROUPS, TOOL_MAP, TOOLS } from '@/tools/registry';
export const dynamicParams = false;
export const generateStaticParams = () => TOOLS.map((t) => ({ slug: t.slug }));
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const t = TOOL_MAP[(await params).slug]; if (!t) return {}; return { title: t.name, description: `${t.desc} Miễn phí, ${t.dangKy ? 'đăng ký là dùng được' : 'không cần cài đặt'}.`, alternates: { canonical: `/cong-cu/${t.slug}` }, openGraph: { title: t.name, description: t.desc, url: `/cong-cu/${t.slug}` } }; }
/** Mẫu liên quan tới từng công cụ */
const TO_MAU: Record<string, string[]> = { 'luong-gross-net': ['bang-luong', 'hop-dong-lao-dong'], 'luong-ngay-cong': ['bang-cham-cong', 'bang-luong'], 'tien-tang-ca': ['bang-cham-cong', 'bang-luong'], 'nghi-phep-nam': ['don-xin-nghi-phep', 'bang-cham-cong'], 'tro-cap-thoi-viec': ['don-xin-nghi-viec', 'quyet-dinh-nghi-viec'], 'tro-cap-that-nghiep': ['don-xin-nghi-viec', 'quyet-dinh-nghi-viec'], 'thue-ho-kinh-doanh': ['so-doanh-thu', 'so-thu-chi'], 'phieu-thu-chi': ['so-thu-chi', 'de-nghi-thanh-toan'], 'bao-gia': ['hop-dong-mua-ban', 'theo-doi-cong-no'], 'khau-hao-tai-san': ['khau-hao-tai-san-co-dinh'], 'lai-cham-thanh-toan': ['theo-doi-cong-no', 'giay-vay-tien'], 'tron-thu': ['giay-moi-hop', 'thu-moi-nhan-viec'], 'in-tem-nhan': ['nhap-xuat-ton'], 'ngay-lam-viec': ['bang-cham-cong', 'don-xin-nghi-phep'], 'thuong-tet': ['quyet-dinh-khen-thuong', 'bang-luong'], 'tinh-tra-gop': ['giay-vay-tien'] };
export default async function Page({ params }: P) {
  const t = TOOL_MAP[(await params).slug]; if (!t) notFound(); const g = GROUPS.find((x) => x.id === t.group)!, rel = lienQuan(t.slug, t.group), mau = TO_MAU[t.slug] ?? [], file = t.ext !== undefined && !['tao-ma-qr'].includes(t.slug);
  const ld = { '@context': 'https://schema.org', '@type': 'WebApplication', name: t.name, description: t.desc, url: `${SITE.url}/cong-cu/${t.slug}`, applicationCategory: 'BusinessApplication', operatingSystem: 'Web', inLanguage: 'vi', offers: { '@type': 'Offer', price: '0', priceCurrency: 'VND' } };
  return <div className="wrap"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} /><Crumb items={[['Trang chủ', '/'], [g.name, `/nhom/${g.id}`], [t.name]]} /><div className="toolhead"><O id={t.slug} dac /><div><h1>{t.name}</h1><p>{t.desc}</p></div><NutThich slug={t.slug} /></div>
    <div className="tool"><ToolHost slug={t.slug} /></div>{file && <p className="private"><BT id="u-khien" />File được xử lý ngay trên máy bạn, không tải lên đâu cả. Đóng trang là hết.</p>}{t.dangKy && <p className="private"><BT id="u-khien" />Kế hoạch lưu trong tài khoản của bạn, mở máy nào cũng có. Người khác chỉ xem được khi bạn tự gửi file hoặc đường dẫn Google cho họ.</p>}
    <div className="after">{!!t.how.length && <section><h2>Cách dùng</h2><ol className="how">{t.how.map((h) => <li key={h}>{h}</li>)}</ol></section>}<section><h2>Việc liên quan</h2><ToolCards list={rel} />{!!mau.length && <div style={{ marginTop: 12 }}><MauCards list={mau} /></div>}</section>{t.group === 'excel' && <NhoLam ten={t.dangKy ? 'Công ty bạn theo dõi theo cách riêng?' : 'Việc này lặp lại hằng tháng?'} loi={t.dangKy ? 'Nhờ làm file Excel hoặc trang web theo đúng quy trình của công ty.' : 'Nhờ làm một file riêng, tháng nào cũng chỉ việc dán số vào.'} loai={LOAI_VIEC.find((v) => v.san?.includes(`/cong-cu/${t.slug}`))?.id} />}<section className="camon"><p><b>WoldTools miễn phí và không giới hạn lượt dùng.</b> <span className="soft">Công cụ này giúp được bạn thì mời mình một ly cà phê nhé.</span></p><MoiCaPhe /></section></div></div>;
}
