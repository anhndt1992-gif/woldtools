'use client';
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { search, type Found } from '@/lib/search';
import { ghi } from '@/lib/so-lieu';
import { recent, thich } from '@/lib/usage';
import { HOT, TOOL_MAP } from '@/tools/registry';
import { BT, O } from './BT';
/** Chưa gõ gì thì gợi ý công cụ vừa dùng, công cụ yêu thích, rồi tới công cụ nhiều người dùng */
const goiY = (): Found[] => [...new Set([...recent().filter((s) => TOOL_MAP[s]).slice(0, 3), ...thich().filter((s) => TOOL_MAP[s]).slice(0, 4), ...HOT.map((t) => t.slug)])].slice(0, 7).map((s) => ({ href: `/cong-cu/${s}`, name: TOOL_MAP[s].name, desc: TOOL_MAP[s].desc, mau: false, id: s }));
export default function Find() {
  const [q, setQ] = useState(''), [open, setOpen] = useState(false), [at, setAt] = useState(-1), [goi, setGoi] = useState<Found[]>([]), r = useRouter(), path = usePathname(), box = useRef<HTMLDivElement>(null), inp = useRef<HTMLInputElement>(null), id = useId(), dq = useDeferredValue(q), co = !!q.trim(), tim = useMemo(() => search(dq, 9), [dq]), hits = co ? tim : goi;
  useEffect(() => { setOpen(false); setQ(''); }, [path]); useEffect(() => setAt(dq.trim() ? 0 : -1), [dq]);
  // Từ khoá không ra kết quả: ghi lại (không kèm gì về người dùng) để biết nên làm thêm công cụ nào
  useEffect(() => { if (!open || dq.trim().length < 3 || tim.length) return; const t = setTimeout(() => ghi('tim', dq.trim()), 1500); return () => clearTimeout(t); }, [dq, open, tim]);
  useEffect(() => { const k = (e: KeyboardEvent) => { const t = e.target as HTMLElement; if ((e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !t.isContentEditable) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); inp.current?.focus(); inp.current?.select(); } }, o = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); }; addEventListener('keydown', k); addEventListener('pointerdown', o); return () => { removeEventListener('keydown', k); removeEventListener('pointerdown', o); }; }, []);
  const mo = () => { setGoi(goiY()); setOpen(true); };
  const key = (e: React.KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); return; } if (e.key === 'Tab') { setOpen(false); return; } if (!hits.length) return; if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setAt((at + 1) % hits.length); } else if (e.key === 'ArrowUp') { e.preventDefault(); setAt((at - 1 + hits.length) % hits.length); } else if (e.key === 'Enter') { e.preventDefault(); const h = co ? search(q, 9)[Math.max(at, 0)] ?? search(q, 1)[0] : hits[at]; if (h) { r.push(h.href); setOpen(false); inp.current?.blur(); } } };
  const show = open && (co || !!goi.length);
  return <div className="find" ref={box} role="search"><BT id="u-tim" /><input ref={inp} type="search" role="combobox" autoComplete="off" spellCheck={false} aria-label="Tìm công cụ hoặc mẫu" aria-expanded={show} aria-controls={id} aria-activedescendant={show && hits[at] ? `${id}-${at}` : undefined} placeholder="Tìm công cụ: gộp pdf, tính lương, ảnh thẻ" value={q} onChange={(e) => { setQ(e.target.value); if (!open) mo(); }} onFocus={mo} onKeyDown={key} /><kbd aria-hidden="true">Ctrl K</kbd>
    {show && <div className="hits" id={id} role="listbox" aria-label={co ? 'Kết quả' : 'Gợi ý'}>{hits.length ? hits.map((h, i) => <Link key={h.href} id={`${id}-${i}`} role="option" aria-selected={i === at} href={h.href} prefetch={false} onClick={() => setOpen(false)}><O id={h.id} /><span><b>{h.name}</b><span>{h.desc}</span></span></Link>) : <div className="none soft">Chưa có công cụ khớp với “{q.trim()}”. Thử từ ngắn hơn, ví dụ “pdf”, “lương”, “ảnh”.</div>}</div>}</div>;
}
