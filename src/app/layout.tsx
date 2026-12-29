import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { IBM_Plex_Sans } from 'next/font/google';
import { CaiAppNen } from '@/components/CaiApp';
import CaPhe from '@/components/CaPhe';
import Day from '@/components/Day';
import Head, { Brand } from '@/components/Head';
import Menu from '@/components/Menu';
import { DV } from '@/lib/dich-vu';
import { SITE } from '@/lib/site';
import { hasCloud } from '@/lib/supabase';
import { GROUPS } from '@/tools/registry';
import './globals.css';
const plex = IBM_Plex_Sans({ subsets: ['latin', 'vietnamese'], weight: ['400', '500', '600'], variable: '--plex', display: 'swap' });
export const metadata: Metadata = {
  metadataBase: new URL(SITE.url), title: { default: 'WoldTools: công cụ văn phòng tiếng Việt, miễn phí', template: '%s | WoldTools' }, description: SITE.desc, applicationName: 'WoldTools',
  openGraph: { type: 'website', locale: 'vi_VN', siteName: 'WoldTools' }, formatDetection: { telephone: false, email: false, address: false }, appleWebApp: { capable: true, title: 'WoldTools', statusBarStyle: 'default' },
};
export const viewport: Viewport = { themeColor: '#1f3fae', width: 'device-width', initialScale: 1 };
/** Nhớ người dùng đã thu gọn menu, đặt trước khi vẽ trang để không bị giật */
const MENU = "try{if(localStorage.getItem('wt:menu')==='gon')document.documentElement.classList.add('menu-gon')}catch(e){}";
const Cot = ({ ten, l, hai }: { ten: string; l: [string, string][]; hai?: boolean }) => <nav aria-label={ten}><h2>{ten}</h2><ul className={hai ? 'hai' : undefined}>{l.map(([h, n]) => <li key={h}><Link href={h} prefetch={false}>{n}</Link></li>)}</ul></nav>;
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="vi" className={plex.variable} suppressHydrationWarning><body><script dangerouslySetInnerHTML={{ __html: MENU }} /><a className="skip" href="#noi-dung">Tới nội dung chính</a><Head />
    <div className="khung"><Menu /><main id="noi-dung">{children}</main></div>
    <footer className="foot"><div>
      <div><Brand /><p>File của bạn được xử lý ngay trên máy bạn, không tải lên máy chủ. Đóng trang là hết.</p></div>
      <Cot ten="Công cụ" hai l={GROUPS.map((g) => [`/nhom/${g.id}`, g.name])} />
      <Cot ten="Dùng nhiều" l={[['/mau', 'Mẫu Word, Excel'], ['/so-tay', 'Sổ tay'], ['/tai-app', 'Tải app về máy'], ['/cong-cu', 'Tất cả công cụ'], [DV.duong, 'Nhờ làm file Excel']]} />
      <Cot ten="WoldTools" l={[['/gioi-thieu', 'Giới thiệu'], ['/gioi-thieu#bao-mat', 'Bảo mật'], ['/gioi-thieu#dieu-khoan', 'Điều khoản'], ...(hasCloud ? [['/gop-y', 'Góp ý, báo lỗi'] as [string, string]] : []), ['/ung-ho', 'Mời cà phê']]} />
    </div></footer><CaPhe /><CaiAppNen /><Day /></body></html>;
}
