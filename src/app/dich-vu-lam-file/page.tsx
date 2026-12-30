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
const T = 'Dịch vụ làm file Excel, Word, PowerPoint và trang web', D = 'Làm file Excel riêng cho bảng lương, kho, công nợ, báo giá, báo cáo, sửa file đang lỗi, làm file Word, PowerPoint và trang web. Có phí, báo giá trước, bạn đồng ý mới làm.';
export const metadata: Metadata = { title: T, description: D, alternates: { canonical: DV.duong }, openGraph: { title: T, description: D, url: DV.duong } };
/** Đứng giữa câu nên hạ chữ cái đầu, trừ tên riêng như PDF, VietQR */
const thuong = (s: string) => (/^\p{Lu}\p{Ll}*(?:\s|$)/u.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
/** Tên công cụ, mẫu miễn phí gợi ý trong phiếu, tra sẵn lúc dựng trang */
const SAN = Object.fromEntries(LOAI_VIEC.flatMap((x) => x.san ?? []).map((h) => { const [, loai, s] = h.split('/'); return [h, loai === 'mau' ? `mẫu ${thuong(MAU_MAP[s].name)}` : thuong(TOOL_MAP[s].name)]; }));
export default function Page() {
  const ld = [{ '@context': 'https://schema.org', '@type': 'Service', name: T, description: D, url: `${SITE.url}${DV.duong}`, areaServed: 'VN', provider: { '@type': 'Person', name: DV.nguoi } }, { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: HOI_DAP.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }];
  return <div className="xl"><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
    <div className="wrap"><Crumb items={[['Trang chủ', '/'], [DV.ten]]} />
      <section className="xl-dau"><div><h1>Nhờ làm file, làm web theo đúng việc của bạn</h1><p className="co-phi"><b>Dịch vụ có phí.</b> Báo giá trước, bạn đồng ý mới làm.</p><div className="nguoi-lam">{DV.anh && <img src={DV.anh} alt={`Ảnh ${DV.nguoi}`} width={76} height={76} />}<p>{DV.nguoi} nhận làm file Excel cho lương, kho, công nợ, báo giá, báo cáo, sửa file đang bị lỗi, làm file Word, PowerPoint và trang web. WoldTools cũng do {DV.nguoi} làm.</p></div>
        <div className="bar"><a className="btn" href="#phieu">Gửi yêu cầu</a><NutZalo /></div>{hasCloud && <p className="small">Đã gửi phiếu rồi? <a href="#tien-do">Xem tiến độ</a></p>}</div><BangThu /></section>
      <section id="phieu" className="xl-phieu"><div><h2>Phiếu yêu cầu</h2><Phieu san={SAN} /></div>
        <aside><h2>Sau khi gửi</h2><ol>{SAU_KHI_GUI.map((s) => <li key={s}>{s}</li>)}</ol><div className="lien-he"><h3>Thích nói chuyện hơn?</h3><p>Nhắn thẳng cho {DV.nguoi}, kể việc và gửi file luôn trong Zalo.</p><NutZalo chu={DV.so} /></div></aside></section>
      {hasCloud && <section id="tien-do" className="xl-tra"><div><h2>Xem tiến độ</h2><p className="soft">Nhập mã trên phiếu đã gửi.</p></div><TienDo /></section>}
      <section id="hoi-dap" className="xl-hoi"><h2>Hỏi trước khi gửi</h2><div>{HOI_DAP.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
    </div></div>;
}
