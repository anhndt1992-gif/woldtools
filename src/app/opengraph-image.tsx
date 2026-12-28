import { card, OG } from '@/lib/og';
import { SITE } from '@/lib/site';
export const size = OG, contentType = 'image/png', alt = 'WoldTools, công cụ văn phòng tiếng Việt';
export default function Image() { return card('Công cụ văn phòng tiếng Việt', SITE.desc.replace('Công cụ văn phòng tiếng Việt: ', '')); }
