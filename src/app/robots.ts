import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';
export default function robots(): MetadataRoute.Robots { return { rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/dang-nhap', '/tai-khoan', '/quan-tri'] }, sitemap: `${SITE.url}/sitemap.xml` }; }
