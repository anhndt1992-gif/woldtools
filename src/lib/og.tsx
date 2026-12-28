import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { SITE } from './site';
export const OG = { width: 1200, height: 630 };
/** Ảnh hiện ra khi gửi link qua Zalo, Facebook */
export async function card(title: string, desc: string, tag = '') {
  const f = (n: string) => readFile(path.join(process.cwd(), 'public/fonts', n)), [r, b] = await Promise.all([f('BeVietnamPro-Regular.ttf'), f('BeVietnamPro-Bold.ttf')]);
  return new ImageResponse(<div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#f3f5f8', padding: '56px 64px', fontFamily: 'BVP', color: '#1c2333' }}>
    <div style={{ display: 'flex', alignItems: 'center', fontSize: 34, fontWeight: 700 }}><svg width="56" height="56" viewBox="0 0 32 32"><path d="M2 5.500h10.500l3.500 4.500h14v18H2z" fill="#1f3fae" /><path d="M6.700 14.500l3 9 3.700-8.500 3.700 8.500 3-9" fill="none" stroke="#fff" strokeWidth="2.600" strokeLinejoin="round" strokeLinecap="round" /><circle cx="24.700" cy="22.200" r="2" fill="#ffe45c" /></svg><span style={{ marginLeft: 16 }}>WoldTools</span></div>
    {tag && <div style={{ display: 'flex', marginTop: 40 }}><div style={{ display: 'flex', background: '#1f3fae', color: '#fff', fontSize: 26, padding: '8px 24px', borderRadius: '10px 10px 0 0', marginLeft: 28 }}>{tag}</div></div>}
    <div style={{ display: 'flex', flexDirection: 'column', background: '#fff', border: '2px solid #d3d9e3', borderRadius: 10, padding: '40px 48px', flex: 1, justifyContent: 'center', marginTop: tag ? 0 : 40 }}><div style={{ display: 'flex', fontSize: title.length > 34 ? 58 : 70, fontWeight: 700, lineHeight: 1.2, letterSpacing: -1.5 }}>{title}</div><div style={{ display: 'flex', fontSize: 32, lineHeight: 1.45, color: '#586175', marginTop: 22 }}>{desc.length > 150 ? `${desc.slice(0, 147)}…` : desc}</div></div>
    <div style={{ display: 'flex', marginTop: 26, fontSize: 26, color: '#586175' }}>{`${new URL(SITE.url).host}, miễn phí, chạy trên trình duyệt`}</div></div>,
  { ...OG, fonts: [{ name: 'BVP', data: r, weight: 400 }, { name: 'BVP', data: b, weight: 700 }] });
}
