'use client';
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { search } from '@/lib/search';
import { I, Icon } from '@/tools/ui';
export default function Find({ big }: { big?: boolean }) {
  const [q, setQ] = useState(''), [open, setOpen] = useState(false), [at, setAt] = useState(0), r = useRouter(), path = usePathname(), box = useRef<HTMLDivElement>(null), inp = useRef<HTMLInputElement>(null), id = useId(), dq = useDeferredValue(q), hits = useMemo(() => search(dq, big ? 10 : 8), [dq, big]);
  useEffect(() => { setOpen(false); setQ(''); }, [path]); useEffect(() => setAt(0), [dq]);
  useEffect(() => { const k = (e: KeyboardEvent) => { const t = e.target as HTMLElement; if ((e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !t.isContentEditable) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); inp.current?.focus(); inp.current?.select(); } }, o = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); }; addEventListener('keydown', k); addEventListener('pointerdown', o); return () => { removeEventListener('keydown', k); removeEventListener('pointerdown', o); }; }, []);
  const key = (e: React.KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); return; } if (!hits.length) return; if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setAt((at + 1) % hits.length); } else if (e.key === 'ArrowUp') { e.preventDefault(); setAt((at - 1 + hits.length) % hits.length); } else if (e.key === 'Enter') { e.preventDefault(); const h = search(q, 10)[at] ?? search(q, 1)[0]; if (h) { r.push(h.href); setOpen(false); inp.current?.blur(); } } };
  const show = open && !!q.trim();
  return <div className={`find ${big ? 'big' : ''}`} ref={box} role="search"><Icon d={I.find} /><input ref={inp} type="search" role="combobox" autoComplete="off" spellCheck={false} aria-label="Tìm công cụ hoặc mẫu" aria-expanded={show} aria-controls={id} aria-activedescendant={show && hits[at] ? `${id}-${at}` : undefined} placeholder={big ? 'Gõ việc cần làm, ví dụ: gộp pdf, tính lương net' : 'Tìm công cụ'} value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={key} />
    {show && <div className="hits" id={id} role="listbox" aria-label="Kết quả">{hits.length ? hits.map((h, i) => <Link key={h.href} id={`${id}-${i}`} role="option" aria-selected={i === at} href={h.href} prefetch={false} onClick={() => setOpen(false)}><b>{h.name}</b><span>{h.desc}</span></Link>) : <div className="none soft">Chưa có công cụ khớp với “{q.trim()}”. Thử từ ngắn hơn, ví dụ “pdf”, “lương”, “ảnh”.</div>}</div>}</div>;
}
