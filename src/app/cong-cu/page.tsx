import type { Metadata } from 'next';
import Link from 'next/link';
import { BT } from '@/components/BT';
import NoiBat from '@/components/NoiBat';
import { Crumb } from '@/components/Rows';
import { ToolCards } from '@/components/The';
import { byGroup, GROUPS, TOOLS } from '@/tools/registry';
export const metadata: Metadata = { title: 'Tất cả công cụ văn phòng', description: `${TOOLS.length} công cụ PDF, Word, Excel, lương thuế, scan, ảnh, VietQR dùng ngay trên trình duyệt.`, alternates: { canonical: '/cong-cu' } };
export default function Page() {
  return <div className="wrap"><Crumb items={[['Trang chủ', '/'], ['Tất cả công cụ']]} /><div className="dau"><h1>Tất cả công cụ</h1><p>{TOOLS.length} công cụ. Tất cả miễn phí, không giới hạn lượt, riêng Tiến độ dự án cần tài khoản và dùng thử 3 ngày. Bấm ngôi sao để gom công cụ hay dùng vào <Link href="/yeu-thich" prefetch={false}>Yêu thích</Link>.</p></div>
    <NoiBat />
    <nav className="nhay" aria-label="Nhảy tới nhóm">{GROUPS.map((g) => <a key={g.id} href={`#${g.id}`}><BT id={`g-${g.id}`} />{g.name}</a>)}</nav>
    {GROUPS.map((g) => <section key={g.id} id={g.id} className="cum"><div className="head"><h2>{g.name}</h2><Link href={`/nhom/${g.id}`} prefetch={false}>Xem riêng nhóm này</Link></div><ToolCards list={byGroup(g.id).map((t) => t.slug)} /></section>)}</div>;
}
