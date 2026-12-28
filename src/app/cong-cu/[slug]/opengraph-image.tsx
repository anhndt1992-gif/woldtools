import { card, OG } from '@/lib/og';
import { GROUPS, TOOL_MAP, TOOLS } from '@/tools/registry';
export const size = OG, contentType = 'image/png', alt = 'WoldTools';
export const generateStaticParams = () => TOOLS.map((t) => ({ slug: t.slug }));
export default async function Image({ params }: { params: Promise<{ slug: string }> }) { const t = TOOL_MAP[(await params).slug]; return card(t.name, t.desc, GROUPS.find((g) => g.id === t.group)!.name); }
