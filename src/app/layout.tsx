import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { IBM_Plex_Sans } from 'next/font/google';
import Head from '@/components/Head';
import { SITE } from '@/lib/site';
import { hasCloud } from '@/lib/supabase';
import './globals.css';
const plex = IBM_Plex_Sans({ subsets: ['latin', 'vietnamese'], weight: ['400', '500', '600'], variable: '--plex', display: 'swap' });
export const metadata: Metadata = {
  metadataBase: new URL(SITE.url), title: { default: 'WoldTools: công cụ văn phòng tiếng Việt, miễn phí', template: '%s | WoldTools' }, description: SITE.desc, applicationName: 'WoldTools',
  openGraph: { type: 'website', locale: 'vi_VN', siteName: 'WoldTools' }, formatDetection: { telephone: false, email: false, address: false }, appleWebApp: { capable: true, title: 'WoldTools', statusBarStyle: 'default' },
};
export const viewport: Viewport = { themeColor: '#ffffff', width: 'device-width', initialScale: 1 };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="vi" className={plex.variable}><body><a className="skip" href="#noi-dung">Tới nội dung chính</a><Head /><main id="noi-dung">{children}</main>
    <footer className="foot"><div className="wrap"><p className="soft">WoldTools. File được xử lý trên máy bạn, không tải lên máy chủ.</p><nav aria-label="Chân trang"><Link href="/gioi-thieu" prefetch={false}>Giới thiệu</Link><Link href="/gioi-thieu#bao-mat" prefetch={false}>Bảo mật</Link><Link href="/gioi-thieu#dieu-khoan" prefetch={false}>Điều khoản</Link>{hasCloud && <Link href="/gop-y" prefetch={false}>Góp ý, báo lỗi</Link>}<Link href="/ung-ho" prefetch={false}>Ủng hộ</Link></nav></div></footer></body></html>;
}
