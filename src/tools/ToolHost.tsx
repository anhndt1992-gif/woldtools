'use client';
import dynamic from 'next/dynamic';
import { Component, useEffect, useState, type ComponentType, type ReactNode } from 'react';
import KhoaThu from '@/components/KhoaThu';
import { TOOL_MAP } from './registry';
import { Msg } from './ui';
import { dangMo, ghi, moCongCu } from '@/lib/so-lieu';
import { countUse } from '@/lib/usage';
const XemTruoc = dynamic(() => import('@/components/gantt/XemTruoc'), { loading: () => <p className="dang-mo">Đang vẽ sơ đồ mẫu…</p> });
/** Lời mời ở cổng của công cụ phải có tài khoản */
const LOI_KHOA = ['Mẫu kế hoạch cho 12 ngành: xây dựng, sản xuất, xuất nhập khẩu, phần mềm, sự kiện…', 'Kéo thanh trên sơ đồ để dời ngày, các việc sau tự chạy theo', 'Biết ngay việc nào trễ, ai đang ôm nhiều việc, dự án xong ngày nào', 'Tải ra Excel có công thức sống, kèm hướng dẫn đưa lên Google Trang tính cho cả công ty cùng xem'];
const CalcTool = dynamic(() => import('./CalcTool'), { loading: () => <p className="dang-mo">Đang mở…</p> });
const MODS: Record<string, () => Promise<Record<string, unknown>>> = {
  'pdf-pages': () => import('./impl/pdf-pages'), 'pdf-edit': () => import('./impl/pdf-edit'), 'pdf-convert': () => import('./impl/pdf-convert'), office: () => import('./impl/office'), excel: () => import('./impl/excel'),
  sales: () => import('./impl/sales'), scan: () => import('./impl/scan'), image: () => import('./impl/image'), text: () => import('./impl/text'), misc: () => import('./impl/misc'), files: () => import('./impl/files'), gantt: () => import('./impl/gantt'),
};
class Guard extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false }; static getDerivedStateFromError() { return { bad: true }; } componentDidCatch(e: unknown) { console.error(e); ghi('loi', dangMo()); }
  render() { return this.state.bad ? <Msg kind="err">Công cụ gặp lỗi. <button type="button" className="btn alt sm" onClick={() => location.reload()}>Mở lại</button></Msg> : this.props.children; }
}
/** Mọi công cụ đều kết thúc bằng tải file (save), in (printHTML) hoặc chép (copy), cả ba gắn một phần tử thẳng vào body. Nghe ở một chỗ này là đếm được hết, đừng gắn thêm ở từng công cụ */
const laXong = (n: Node) => n instanceof HTMLAnchorElement ? n.download !== '' && n.href.startsWith('blob:') : n instanceof HTMLIFrameElement ? n.getAttribute('sandbox')?.includes('allow-modals') : n instanceof HTMLElement && n.className === 'toast' && n.textContent === 'Đã chép' && !document.querySelector('dialog[open]');
export default function ToolHost({ slug }: { slug: string }) {
  const tool = TOOL_MAP[slug], [C, setC] = useState<ComponentType | null>(null), [bad, setBad] = useState(false);
  useEffect(() => {
    countUse(slug); if (tool.run === 'calc') return; let on = true; const [m, name] = tool.run;
    MODS[m]().then((x) => { const F = x[name] as ComponentType | undefined; if (on) { if (F) setC(() => F); else setBad(true); } }, () => { if (on) setBad(true); ghi('loi', slug); }); return () => { on = false; };
  }, [slug, tool]);
  useEffect(() => { moCongCu(slug); const o = new MutationObserver((l) => { if (l.some((r) => [...r.addedNodes].some(laXong))) ghi('xong', slug); }); o.observe(document.body, { childList: true }); return () => o.disconnect(); }, [slug]);
  if (tool.run === 'calc') return <Guard><CalcTool slug={slug} /></Guard>;
  if (bad) return <Msg kind="err">Chưa tải được công cụ. Kiểm tra mạng rồi <button type="button" className="btn alt sm" onClick={() => location.reload()}>thử lại</button></Msg>;
  if (tool.thu) return <Guard><KhoaThu slug={slug} ngay={tool.thu} ten={tool.name} loi={LOI_KHOA} xem={<XemTruoc />}>{C ? <C /> : <p className="dang-mo">Đang mở công cụ…</p>}</KhoaThu></Guard>;
  return C ? <Guard><C /></Guard> : <p className="dang-mo">Đang mở công cụ…</p>;
}
