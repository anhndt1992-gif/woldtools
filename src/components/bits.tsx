'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { extOf, handOff, size } from '@/lib/file';
import { pins, recent, togglePin } from '@/lib/usage';
import { TOOL_MAP, toolsForExt } from '@/tools/registry';
import { Drop, I, Icon } from '@/tools/ui';
/** Thả file ở trang chủ, web gợi ý việc làm được với file đó */
export function HomeDrop() {
  const [f, setF] = useState<File[]>([]), r = useRouter(), e = f[0] ? extOf(f[0].name) : '', l = f.length ? toolsForExt(e) : [], more = ['khoa-file', 'nen-zip', 'doi-ten-file', 'kiem-tra-file'].map((s) => TOOL_MAP[s]), go = (s: string) => { handOff(f); r.push(`/cong-cu/${s}`); };
  return <div><Drop multiple take={false} label="Hoặc thả file vào đây" cham="Hoặc chọn file trong máy" hint="Web sẽ gợi ý việc làm được với file đó" onFiles={setF} />{!!f.length && <div className="guess"><p><b className="b">{f.length > 1 ? `${f.length} file ${e.toUpperCase()}` : f[0].name}</b> <span className="soft">{size(f.reduce((a, x) => a + x.size, 0))}</span></p>{!l.length && <p className="soft small">Chưa có công cụ riêng cho loại file này, bạn vẫn có thể:</p>}<ul>{(l.length ? l.slice(0, 14) : more).map((t) => <li key={t.slug}><button type="button" className="btn alt sm" onClick={() => go(t.slug)}>{t.name}</button></li>)}</ul></div>}</div>;
}
const useList = (f: () => string[]) => { const [l, set] = useState<string[]>([]); useEffect(() => { const g = () => set(f().filter((s) => TOOL_MAP[s])); g(); addEventListener('wt-doi', g); return () => removeEventListener('wt-doi', g); }, [f]); return l; };
export function Mine() { useEffect(() => { if (localStorage.getItem('wt-phien')) import('@/lib/notebook').then((m) => m.start()); }, []); const p = useList(pins), r = useList(recent).filter((x) => !p.includes(x)).slice(0, 6); if (!p.length && !r.length) return null; const L = (l: string[]) => <ul className="chips">{l.map((s) => <li key={s}><Link href={`/cong-cu/${s}`} prefetch={false}>{TOOL_MAP[s].name}</Link></li>)}</ul>; return <section className="sec mine">{!!p.length && <div><h2>Đã ghim</h2>{L(p)}</div>}{!!r.length && <div><h2>Vừa dùng</h2>{L(r)}</div>}</section>; }
export function PinBtn({ slug }: { slug: string }) { const on = useList(pins).includes(slug); return <button type="button" className={`btn alt sm pin ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => togglePin(slug)}><Icon d={I.pin} />{on ? 'Đã ghim' : 'Ghim ra trang chủ'}</button>; }
export function CopyBtn({ text, label = 'Chép' }: { text: string; label?: string }) { return <button type="button" className="btn alt sm" onClick={() => import('@/lib/file').then((m) => m.copy(text))}>{label}</button>; }
