import type { MetadataRoute } from 'next';
import { DV } from '@/lib/dich-vu';
import { hasCloud } from '@/lib/supabase';
import { SITE } from '@/lib/site';
import { MAU } from '@/templates/list';
import { GROUPS, ROLES, TOOLS } from '@/tools/registry';
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(), u = (p: string, priority: number) => ({ url: `${SITE.url}${p}`, lastModified, priority });
  return [u('', 1), u('/cong-cu', 0.8), ...GROUPS.map((g) => u(`/nhom/${g.id}`, 0.7)), ...TOOLS.map((t) => u(`/cong-cu/${t.slug}`, 0.8)), ...ROLES.map((r) => u(`/viec/${r.id}`, 0.6)), u(DV.duong, 0.9), u('/mau', 0.7), ...MAU.map((m) => u(`/mau/${m.slug}`, 0.7)), u('/so-tay', 0.5), u('/tai-app', 0.4), u('/gioi-thieu', 0.3), u('/ung-ho', 0.2), ...(hasCloud ? [u('/gop-y', 0.2)] : [])];
}
