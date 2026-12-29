import type { Metadata } from 'next';
import { Crumb } from '@/components/Rows';
import BangThu from '@/components/dich-vu/BangThu';
import { NutZalo } from '@/components/dich-vu/NutZalo';
import Phieu from '@/components/dich-vu/Phieu';
import TienDo from '@/components/dich-vu/TienDo';
import { DV, HOI_DAP, LOAI_VIEC, SAU_KHI_GUI } from '@/lib/dich-vu';
import { SITE } from '@/lib/site';
import { hasCloud } from '@/lib/supabase';
import { MAU_MAP } from '@/templates/list';
import { TOOL_MAP } from '@/tools/registry';
const T = 'Nhờ làm file Excel theo yêu cầu', D = 'Làm file Excel riêng cho bảng lương, kho, công nợ, báo giá, báo cáo và sửa file đang lỗi. Dịch vụ có phí, báo giá trước, bạn đồng ý mới làm.';
export const metadata: Metadata = { title: T, description: D, alternates: { canonical: DV.duong }, openGraph: { title: T, description: D, url: DV.duong } };
/** Tên công cụ, mẫu miễn phí gợi ý trong phiếu, tra sẵn lúc dựng trang */
const SAN = Object.fromEntries(LOAI_VIEC.flatMap((x) => x.san ?? []).map((h) => { const [, loai, s] = h.split('/'); return [h, loai === 'mau' ? `mẫu ${MAU_MAP[s].name.toLowerCase()}` : TOOL_MAP[s].name.toLowerCase()]; }));
export default function Page() {
  const ld = [{ '@context': 'https://schema.org', '@type': 'Service', name: T, description: D, url: `${SITE.url}${DV.duong}`, areaServed: 'VN', provider: { '@type': 'Person', name: DV.nguoi } }, { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: HOI_DAP.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }];
  return <div className="xl"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
    <div className="wrap"><Crumb items={[['Trang chủ', '/'], [DV.ten]]} />
      <section className="xl-dau"><div><h1>Nhờ làm file Excel theo đúng việc của bạn</h1><p className="co-phi"><b>Dịch vụ có phí.</b> Báo giá trước, bạn đồng ý mới làm.</p><div className="nguoi-lam">{DV.anh && <img src={DV.anh} alt={`Ảnh ${DV.nguoi}`} width={76} height={76} />}<p>{DV.nguoi} nhận làm bảng lương, kho, công nợ, báo giá, báo cáo theo cách công ty bạn đang làm, và sửa file đang bị lỗi.</p></div>
        <div className="bar"><a className="btn" href="#phieu">Gửi yêu cầu</a><NutZalo /></div>{hasCloud && <p className="small">Đã gửi phiếu rồi? <a href="#tien-do">Xem tiến độ</a></p>}</div><BangThu /></section>
      <section id="phieu" className="xl-phieu"><div><h2>Phiếu yêu cầu</h2><Phieu san={SAN} /></div>
        <aside><h2>Sau khi gửi</h2><ol>{SAU_KHI_GUI.map((s) => <li key={s}>{s}</li>)}</ol><div className="lien-he"><h3>Thích nói chuyện hơn?</h3><p>Nhắn thẳng cho {DV.nguoi}, kể việc và gửi file luôn trong Zalo.</p><NutZalo chu={DV.so} /></div></aside></section>
      {hasCloud && <section id="tien-do" className="xl-tra"><div><h2>Xem tiến độ</h2><p className="soft">Nhập mã trên phiếu đã gửi.</p></div><TienDo /></section>}
      <section id="hoi-dap" className="xl-hoi"><h2>Hỏi trước khi gửi</h2><div>{HOI_DAP.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
    </div></div>;
}
