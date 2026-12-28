'use client';
import dynamic from 'next/dynamic';
import { Component, useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { TOOL_MAP } from './registry';
import { Msg } from './ui';
import { countUse } from '@/lib/usage';
const CalcTool = dynamic(() => import('./CalcTool'), { loading: () => <p className="soft">Đang mở…</p> });
const MODS: Record<string, () => Promise<Record<string, unknown>>> = {
  'pdf-pages': () => import('./impl/pdf-pages'), 'pdf-edit': () => import('./impl/pdf-edit'), 'pdf-convert': () => import('./impl/pdf-convert'), office: () => import('./impl/office'), excel: () => import('./impl/excel'),
  sales: () => import('./impl/sales'), scan: () => import('./impl/scan'), image: () => import('./impl/image'), text: () => import('./impl/text'), misc: () => import('./impl/misc'), files: () => import('./impl/files'),
};
class Guard extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false }; static getDerivedStateFromError() { return { bad: true }; } componentDidCatch(e: unknown) { console.error(e); }
  render() { return this.state.bad ? <Msg kind="err">Công cụ gặp lỗi. <button type="button" className="btn alt sm" onClick={() => location.reload()}>Mở lại</button></Msg> : this.props.children; }
}
export default function ToolHost({ slug }: { slug: string }) {
  const tool = TOOL_MAP[slug], [C, setC] = useState<ComponentType | null>(null), [bad, setBad] = useState(false);
  useEffect(() => {
    countUse(slug); if (tool.run === 'calc') return; let on = true; const [m, name] = tool.run;
    MODS[m]().then((x) => { const F = x[name] as ComponentType | undefined; if (on) { if (F) setC(() => F); else setBad(true); } }, () => on && setBad(true)); return () => { on = false; };
  }, [slug, tool]);
  if (tool.run === 'calc') return <Guard><CalcTool slug={slug} /></Guard>;
  if (bad) return <Msg kind="err">Chưa tải được công cụ. Kiểm tra mạng rồi <button type="button" className="btn alt sm" onClick={() => location.reload()}>thử lại</button></Msg>;
  return C ? <Guard><C /></Guard> : <p className="soft" style={{ padding: '30px 0' }}>Đang mở công cụ…</p>;
}
