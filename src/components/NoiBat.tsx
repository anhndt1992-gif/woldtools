import Link from 'next/link';
import { TOOL_MAP } from '@/tools/registry';
import { BT } from './BT';
/** Hình minh hoạ: vài thanh tiến độ, một thanh trễ, vạch hôm nay */
const Hinh = () => <svg className="hinh" viewBox="0 0 330 150" aria-hidden="true">
  {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} className="luoi" d={`M${10 + i * 62} 8V142`} />)}<path className="gop" d="M10 14h188v7h-188z" />
  <g className="a"><rect className="nen" x="10" y="32" width="62" height="16" rx="4" /><rect x="10" y="32" width="62" height="16" rx="4" /></g><g className="b"><rect className="nen" x="72" y="56" width="94" height="16" rx="4" /><rect x="72" y="56" width="66" height="16" rx="4" /></g><g className="c"><rect className="nen" x="104" y="80" width="62" height="16" rx="4" /><rect x="104" y="80" width="18" height="16" rx="4" /></g><g className="d"><rect className="nen" x="166" y="104" width="112" height="16" rx="4" /></g><path className="moc" d="M286 122l9 9l-9 9l-9 -9z" />
  <path className="noi" d="M72 40h5v8M166 64h-4v40M278 112h8v8" /><path className="nay" d="M144 4V146" /></svg>;
/** Khối giới thiệu công cụ chuyên sâu, đặt ở trang chủ và các trang Excel. Nút có ổ khoá vì phải mở tài khoản */
export default function NoiBat() {
  const t = TOOL_MAP['tien-do-du-an']; return <section className="noi-bat"><div><p className="nhan-thu"><BT id="u-khoa" />Công cụ chuyên sâu, cần tài khoản</p><h2>Cả công ty nắm tiến độ dự án trên một sơ đồ</h2><p>Chọn mẫu theo ngành, kéo thanh để đổi ngày, thấy ngay việc nào trễ. Tải ra Excel, trong file có sẵn hướng dẫn đưa lên Google Trang tính cho mọi người cùng xem.</p><Link className="btn vang" href={`/cong-cu/${t.slug}`} prefetch={false}><BT id="u-khoa" />Dùng thử {t.thu} ngày</Link></div><Hinh /></section>;
}
