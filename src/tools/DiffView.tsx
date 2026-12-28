'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { diffArrays, diffLines } from 'diff';
import { copy } from '@/lib/file';
import { Chk, I, Icon, Msg } from './ui';
export type Piece = { eq: string } | { del: string; ins: string };
/** So theo từ. Số có dấu chấm, phẩy, ngày tháng được giữ nguyên khối để không bị cắt vụn. */
const TOK = /\d+(?:[.,:/-]\d+)*%?|[\p{L}\p{M}\d_]+|\s+|[^\p{L}\p{M}\d\s]/gu;
export function pieces(a: string, b: string): Piece[] {
  const x = a.normalize('NFC').replace(/\r/g, ''), y = b.normalize('NFC').replace(/\r/g, ''), small = x.length + y.length <= 600000, r = (small ? diffArrays(x.match(TOK) ?? [], y.match(TOK) ?? [], { timeout: 6000 }) : undefined) ?? diffLines(x, y);
  const out: Piece[] = [], parts = r.map((p) => ({ v: Array.isArray(p.value) ? p.value.join('') : p.value, k: p.added ? 1 : p.removed ? -1 : 0 }));
  parts.forEach((p, i) => { const last = out.at(-1); if (p.k) { const d = last && 'del' in last ? last : { del: '', ins: '' }; if (d !== last) out.push(d); if (p.k > 0) d.ins += p.v; else d.del += p.v; } else if (last && 'del' in last && parts[i + 1] && /^[^\S\n]*$|^[.,;:]$/.test(p.v)) { last.del += p.v; last.ins += p.v; } else out.push({ eq: p.v }); });
  return out;
}
export default function DiffView({ a, b, an = 'bản cũ', bn = 'bản mới' }: { a: string; b: string; an?: string; bn?: string }) {
  const [only, setOnly] = useState(false), [at, setAt] = useState(-1), box = useRef<HTMLDivElement>(null), P = useMemo(() => pieces(a, b), [a, b]), n = P.filter((p) => 'del' in p && (p.del.trim() || p.ins.trim())).length; useEffect(() => setAt(-1), [P]);
  if (!n) return <Msg kind="ok">Hai bản giống hệt nhau về nội dung chữ.</Msg>;
  const go = (d: number) => { const i = (at + d + n) % n, c = box.current!, e = c.querySelectorAll<HTMLElement>('[data-chg]')[i]; setAt(i); if (e) c.scrollTo({ top: e.offsetTop - c.clientHeight / 2 + 20, behavior: 'smooth' }); }; let k = -1;
  return <div className="stack" style={{ gap: 10 }}><div className="bar"><b className="b">{n} chỗ khác nhau</b><button type="button" className="icon" aria-label="Chỗ khác trước" onClick={() => go(at < 0 ? 0 : -1)}><Icon d={I.up} /></button><button type="button" className="icon" aria-label="Chỗ khác sau" onClick={() => go(1)}><Icon d={I.down} /></button>{at >= 0 && <span className="num small">{at + 1} / {n}</span>}<span className="soft small"><del>chỉ có ở {an}</del> <ins>chỉ có ở {bn}</ins></span></div><div className="bar"><Chk label="Chỉ hiện chỗ khác" on={only} set={setOnly} /><button type="button" className="btn alt sm" onClick={() => copy(P.flatMap((p) => ('del' in p ? [[p.del.trim() && `Bỏ: ${p.del.trim()}`, p.ins.trim() && `Thêm: ${p.ins.trim()}`].filter(Boolean).join('\n')] : [])).filter(Boolean).join('\n\n'))}>Chép danh sách thay đổi</button></div>
    <div ref={box} className="paper diff" style={{ maxHeight: 620, position: 'relative' }}>{P.map((p, i) => { if ('del' in p) { const real = !!(p.del.trim() || p.ins.trim()); if (real) k++; return <span key={i} {...(real ? { 'data-chg': k } : {})} className={real && k === at ? 'chg on' : 'chg'}>{p.del && <del>{p.del}</del>}{p.ins && <ins>{p.ins}</ins>}</span>; } if (!only || p.eq.length < 160) return <span key={i}>{p.eq}</span>; return <span key={i} className="soft">{i ? p.eq.slice(0, 60) : ''} […] {i < P.length - 1 ? p.eq.slice(-60) : ''}</span>; })}</div></div>;
}
