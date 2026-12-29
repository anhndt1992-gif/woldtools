import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { SITE } from './site';
export const OG = { width: 1200, height: 630 };
const Logo = ({ s }: { s: number }) => <svg width={s} height={s} viewBox="0 0 32 32"><path d="M2 5.500h10.500l3.500 4.500h14v18H2z" fill="#1f3fae" /><path d="M6.700 14.500l3 9 3.700-8.500 3.700 8.500 3-9" fill="none" stroke="#fff" strokeWidth="2.600" strokeLinejoin="round" strokeLinecap="round" /><circle cx="24.700" cy="22.200" r="2" fill="#ffe45c" /></svg>;
const To = ({ x, y, mau, ten, l }: { x: number; y: number; mau: string; ten: string; l: number[] }) => <div style={{ position: 'absolute', left: x, top: y, width: 118, height: 190, display: 'flex', flexDirection: 'column', background: '#fff', border: '2px solid #b9c8e9', borderRadius: 8, padding: 14 }}><div style={{ display: 'flex', alignSelf: 'flex-start', background: mau, color: '#fff', fontSize: 19, fontWeight: 700, padding: '3px 9px', borderRadius: 5, marginBottom: 12 }}>{ten}</div>{l.map((w, i) => <div key={i} style={{ display: 'flex', height: 6, width: w, background: '#dbe3f3', borderRadius: 3, marginTop: 9 }} />)}</div>;
/** Ảnh hiện ra khi gửi link qua Zalo, Facebook */
export async function card(title: string, desc: string, tag = '') {
  const f = (n: string) => readFile(path.join(process.cwd(), 'public/fonts', n)), [r, b] = await Promise.all([f('BeVietnamPro-Regular.ttf'), f('BeVietnamPro-Bold.ttf')]);
  return new ImageResponse(<div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#f1f4f9', fontFamily: 'BVP', color: '#18213a' }}>
    <div style={{ display: 'flex', alignItems: 'center', height: 124, background: '#1f3fae', padding: '0 60px', color: '#fff' }}><div style={{ display: 'flex', background: '#fff', borderRadius: 14, padding: 8 }}><Logo s={60} /></div><div style={{ display: 'flex', flexDirection: 'column', marginLeft: 20 }}><div style={{ display: 'flex', fontSize: 38, fontWeight: 700, lineHeight: 1.1, letterSpacing: -.5 }}>WoldTools</div><div style={{ display: 'flex', fontSize: 23, color: '#d6e0fa', marginTop: 4 }}>Miễn phí - không giới hạn lượt dùng</div></div></div>
    <div style={{ display: 'flex', flex: 1, padding: '0 60px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', width: 650 }}>{tag && <div style={{ display: 'flex' }}><div style={{ display: 'flex', background: '#dbe5f8', color: '#12235f', fontSize: 24, fontWeight: 700, padding: '7px 18px', borderRadius: 8, marginBottom: 20 }}>{tag}</div></div>}<div style={{ display: 'flex', fontSize: title.length > 34 ? 50 : title.length > 22 ? 58 : 68, fontWeight: 700, lineHeight: 1.2, letterSpacing: -1 }}>{title}</div><div style={{ display: 'flex', fontSize: 28, lineHeight: 1.45, color: '#525d75', marginTop: 18 }}>{desc.length > 130 ? `${desc.slice(0, 127).replace(/\s+\S*$/, '')}…` : desc}</div><div style={{ display: 'flex', marginTop: 26, fontSize: 24, color: '#1f3fae', fontWeight: 700 }}>{new URL(SITE.url).host}</div></div>
      <div style={{ display: 'flex', position: 'relative', width: 410, height: 330, marginLeft: 'auto', marginTop: 92, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', display: 'flex', left: 0, top: 62, width: 150, height: 60, background: '#c8d5f3', borderRadius: '16px 16px 0 0' }} /><div style={{ position: 'absolute', display: 'flex', left: 0, top: 90, width: 410, height: 240, background: '#c8d5f3', borderRadius: '0 16px 16px 16px' }} />
        <To x={22} y={48} mau="#c7372f" ten="PDF" l={[86, 70, 86, 54]} /><To x={146} y={22} mau="#2b579a" ten="Word" l={[86, 62, 86, 76]} /><To x={270} y={0} mau="#217346" ten="Excel" l={[86, 86, 86, 86]} />
        <div style={{ position: 'absolute', display: 'flex', left: 0, top: 166, width: 410, height: 164, background: '#1f3fae', borderRadius: 16 }} /><div style={{ position: 'absolute', display: 'flex', right: 30, bottom: 30, width: 26, height: 26, borderRadius: 13, background: '#ffe45c' }} />
      </div></div></div>,
  { ...OG, fonts: [{ name: 'BVP', data: r, weight: 400 }, { name: 'BVP', data: b, weight: 700 }] });
}
