'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { save, toast } from '@/lib/file';
import { today } from '@/lib/dates';
import { adopt, restore, sync, useNotebook, type Item, type Kind } from '@/lib/notebook';
import { hasCloud } from '@/lib/supabase';
import { Msg } from '@/tools/ui';
import Todo from './Todo';
import Notes from './Notes';
import Contacts from './Contacts';
import Cash from './Cash';
export type Pane = { items: Item[] };
const TABS: [string, Kind, string, (p: Pane) => React.ReactNode][] = [['viec', 'viec', 'Việc cần làm', Todo], ['ghi-chu', 'ghi_chu', 'Ghi chú', Notes], ['danh-ba', 'danh_ba', 'Danh bạ', Contacts], ['thu-chi', 'thu_chi', 'Thu chi', Cash]];
export default function Notebook() {
  const n = useNotebook(), [tab, setTab] = useState('viec'), up = useRef<HTMLInputElement>(null);
  useEffect(() => { const f = () => { const h = location.hash.slice(1); if (TABS.some((t) => t[0] === h)) setTab(h); }; f(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const go = (k: string) => { setTab(k); history.replaceState(null, '', `#${k}`); }, T = TABS.find((t) => t[0] === tab)!, View = T[3], count = (k: Kind) => n.items.filter((x) => x.loai === k && !x.xoa && !x.du_lieu.xong).length;
  const arrow = (e: React.KeyboardEvent, i: number) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); const k = TABS[(i + d + TABS.length) % TABS.length][0]; go(k); document.getElementById(`tab-${k}`)?.focus(); };
  const open = async (f?: File) => { if (!f) return; try { const c = restore(await f.text()); toast(c ? `Đã thêm lại ${c} mục` : 'Bản sao lưu không có gì mới hơn trên máy'); } catch (e) { toast(e instanceof Error ? e.message : 'Không đọc được file'); } };
  return <>
    <div className="bar nbar"><p className="small soft">{!n.ready ? 'Đang mở…' : n.who ? n.sync === 'busy' ? 'Đang lưu lên tài khoản…' : n.sync === 'err' ? 'Đang lưu trên máy này, chưa đưa lên tài khoản được' : `Đã lưu vào tài khoản ${n.mail}` : <>Đang lưu trên trình duyệt của máy này. {hasCloud && <><Link href="/dang-nhap?ve=/so-tay" prefetch={false}>Đăng nhập</Link> để mở được trên máy khác.</>}</>}</p>
      <span className="bar"><button type="button" className="btn alt sm" disabled={!n.items.some((x) => !x.xoa)} onClick={() => save(new Blob([JSON.stringify({ woldtools: 'so-tay', luc: new Date().toISOString(), muc: n.items.filter((x) => !x.xoa).map(({ ban: _, goc: _g, ...x }) => x) }, null, 1)], { type: 'application/json' }), `so-tay-${today()}.json`)}>Sao lưu ra file</button><button type="button" className="btn alt sm" onClick={() => up.current?.click()}>Mở bản sao lưu</button><input ref={up} type="file" accept=".json,application/json" hidden onChange={(e) => { open(e.target.files?.[0]); e.target.value = ''; }} /></span></div>
    {n.err && <Msg kind="err">{n.err} {n.who && <button type="button" className="btn alt sm" onClick={() => sync()}>Thử lại</button>}</Msg>}
    {!!n.who && n.local > 0 && <Msg>Máy này còn {n.local} mục ghi lúc chưa đăng nhập. <button type="button" className="btn alt sm" onClick={() => toast(`Đã chuyển ${adopt()} mục vào tài khoản`)}>Chuyển vào tài khoản</button></Msg>}
    <div className="tabs" role="tablist" aria-label="Phần của sổ tay">{TABS.map(([k, kind, name], i) => <button key={k} id={`tab-${k}`} type="button" role="tab" aria-selected={k === tab} aria-controls="so-tay" tabIndex={k === tab ? 0 : -1} onClick={() => go(k)} onKeyDown={(e) => arrow(e, i)}>{name}{count(kind) > 0 && <span className="soft num"> {count(kind)}</span>}</button>)}</div>
    <div className="sheet nb" id="so-tay" role="tabpanel" aria-labelledby={`tab-${tab}`}>{n.ready ? <View key={`${tab}${n.who}`} items={n.items.filter((x) => x.loai === T[1] && !x.xoa)} /> : <p className="soft">Đang mở…</p>}</div>
  </>;
}
