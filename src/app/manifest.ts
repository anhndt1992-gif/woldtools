import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';
export default function manifest(): MetadataRoute.Manifest {
  return { name: 'WoldTools, công cụ văn phòng', short_name: 'WoldTools', description: SITE.desc, lang: 'vi', start_url: '/', scope: '/', display: 'standalone', background_color: '#f3f5f8', theme_color: '#ffffff', categories: ['productivity', 'business', 'utilities'],
    icons: [{ src: '/icon/192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon/512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon/maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
    shortcuts: [{ name: 'Sổ tay', url: '/so-tay' }, { name: 'Scan tài liệu', url: '/cong-cu/scan-tai-lieu' }, { name: 'Gộp PDF', url: '/cong-cu/gop-pdf' }] };
}
