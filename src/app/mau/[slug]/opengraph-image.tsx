import { card, OG } from '@/lib/og';
import { MAU, MAU_MAP } from '@/templates/list';
export const size = OG, contentType = 'image/png', alt = 'WoldTools';
export const generateStaticParams = () => MAU.map((m) => ({ slug: m.slug }));
export default async function Image({ params }: { params: Promise<{ slug: string }> }) { const m = MAU_MAP[(await params).slug]; return card(m.name, m.desc, m.kind === 'word' ? 'Mẫu Word' : 'Mẫu Excel'); }
