'use client';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { printHTML, safeName, save } from '@/lib/file';
import { today } from '@/lib/dates';
import { Fld, I, Icon, MoneyInput, Msg, Status, useTask } from '@/tools/ui';
import { build } from './fill';
import View, { DOC_CSS } from './View';
import type { Col, Field, Vals, Word } from './types';
/** Thông tin công ty gõ một lần, dùng lại cho mọi mẫu trên máy này */
const SHARE = ['cty', 'viet_tat', 'dia_chi', 'mst', 'noi', 'dai_dien', 'chuc_vu_dd', 'tk'], KEY = 'wt:mau-chung';
const blank = (w: Word): Vals => Object.fromEntries(w.fields.map((f) => [f.id, f.type === 'rows' ? [f.cols!.map(() => ''), f.cols!.map(() => '')] : f.id === 'ngay' ? today() : f.id === 'vat' ? '10' : '']));
function Rows({ f, v, set }: { f: Field; v: string[][]; set: (r: string[][]) => void }) {
  const c = f.cols!, ch = (i: number, j: number, x: string) => set(v.map((r, a) => (a === i ? c.map((_, b) => (b === j ? x : r[b] ?? '')) : r)));
  const inp = (k: Col, i: number, j: number) => k.k === 'money' ? <MoneyInput value={v[i][j] ?? ''} set={(x) => ch(i, j, x)} /> : <input type={k.k === 'date' ? 'date' : 'text'} inputMode={k.k === 'num' ? 'decimal' : undefined} value={v[i][j] ?? ''} onChange={(e) => ch(i, j, e.target.value)} />;
  return <fieldset className="rowsf"><legend>{f.label}</legend>{v.map((_, i) => <div key={i} className="rowf"><span className="soft num">{i + 1}</span><div>{c.map((k, j) => <Fld key={j} label={k.t}>{inp(k, i, j)}</Fld>)}</div><button type="button" className="icon" aria-label={`Bỏ dòng ${i + 1}`} disabled={v.length < 2} onClick={() => set(v.filter((__, a) => a !== i))}><Icon d={I.x} /></button></div>)}<button type="button" className="btn alt sm" onClick={() => set([...v, c.map(() => '')])}>Thêm dòng</button></fieldset>;
}
export default function Filler({ word, name, slug }: { word: Word; name: string; slug: string }) {
  const [v, setV] = useState<Vals>(() => ({ ...blank(word), ngay: '' })), [ex, setEx] = useState(false), t = useTask(), box = useRef<HTMLDivElement>(null), frame = useRef<HTMLDivElement>(null), [z, setZ] = useState(0.7), keep = useRef<Vals | null>(null), d = useDeferredValue(v), doc = useMemo(() => build(word, d), [word, d]);
  useEffect(() => { let s: Record<string, string> = {}; try { s = JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { /* bỏ qua */ } setV({ ...blank(word), ...Object.fromEntries(Object.entries(s).filter(([k, x]) => typeof x === 'string' && word.fields.some((f) => f.id === k))) }); }, [word]);
  useEffect(() => { const f = frame.current!, o = new ResizeObserver(() => { const c = getComputedStyle(f); setZ(Math.min(1, Math.max(0.36, Math.floor(((f.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight)) / 794) * 1000) / 1000))); }); o.observe(f); return () => o.disconnect(); }, []);
  const set = (id: string, x: string | string[][]) => { setV((o) => ({ ...o, [id]: x })); if (SHARE.includes(id) && !ex && typeof x === 'string') try { const s = JSON.parse(localStorage.getItem(KEY) ?? '{}'); localStorage.setItem(KEY, JSON.stringify({ ...s, [id]: x })); } catch { /* bỏ qua */ } };
  const demo = () => { if (ex) { setV(keep.current ?? blank(word)); setEx(false); return; } keep.current = v; setV(Object.fromEntries(word.fields.map((f) => [f.id, f.ex]))); setEx(true); };
  const file = () => { const who = [v.ho_ten, v.a_ten, v.ben_b].find((x) => typeof x === 'string' && x.trim()); return safeName(`${name}${who ? ` - ${who}` : ''}`); };
  return <div className="fill"><form className="stack" onSubmit={(e) => e.preventDefault()}><div className="bar"><button type="button" className="btn alt sm" aria-pressed={ex} onClick={demo}>{ex ? 'Bỏ ví dụ, điền của tôi' : 'Xem ví dụ đã điền'}</button><button type="button" className="btn alt sm" onClick={() => { setV({ ...blank(word) }); setEx(false); }}>Xoá hết</button></div>
    <div className="fillf">{word.fields.map((f) => f.type === 'rows' ? <Rows key={f.id} f={f} v={v[f.id] as string[][]} set={(x) => set(f.id, x)} /> : <div key={f.id} className={f.type === 'area' || (f.ex as string).length > 44 ? 'full' : ''}><Fld label={f.label} hint={f.hint}>{f.type === 'area' ? <textarea rows={Math.min(7, Math.max(3, (f.ex as string).split('\n').length + 1))} value={v[f.id] as string} placeholder={f.ex as string} onChange={(e) => set(f.id, e.target.value)} /> : f.type === 'money' ? <MoneyInput value={v[f.id] as string} placeholder={f.ex as string} set={(x) => set(f.id, x)} /> : <input type={f.type === 'date' ? 'date' : 'text'} value={v[f.id] as string} placeholder={f.ex as string} onChange={(e) => set(f.id, e.target.value)} />}</Fld></div>)}</div></form>
    <div className="stack fillv"><div className="bar"><button type="button" className="btn" disabled={t.busy} onClick={() => t.run(async () => save(await (await import('./docx')).toDocx(build(word, v), name), `${file()}.docx`))}>Tải Word</button><button type="button" className="btn alt" onClick={() => printHTML(box.current!.innerHTML, `@page{size:A4;margin:20mm 15mm 20mm 30mm}${DOC_CSS}`, file())}>In hoặc lưu PDF</button></div><Status t={t} />{word.note && <Msg>{word.note}</Msg>}<div className="a4box" ref={frame}><style>{DOC_CSS}</style><div className="a4" ref={box} style={{ zoom: z }}><View doc={doc} /></div></div><p className="note">Ô nào bỏ trống sẽ in thành dòng chấm để điền tay. Mẫu dùng để tham khảo, nên đọc lại và chỉnh theo trường hợp của bạn trước khi ký.</p></div>
    <span hidden data-slug={slug} /></div>;
}
