'use client';
import { useSyncExternalStore } from 'react';
import { pins, recent, togglePin } from '@/lib/usage';
import { TOOL_MAP } from '@/tools/registry';
import { BT } from './BT';
const TRONG: string[] = [], nghe = new Set<() => void>(); let nho: { ghim: string[]; vua: string[] } | null = null;
const lay = () => (nho ??= { ghim: pins().filter((s) => TOOL_MAP[s]), vua: recent().filter((s) => TOOL_MAP[s]) });
if (typeof window !== 'undefined') for (const e of ['wt-doi', 'storage']) addEventListener(e, () => { nho = null; nghe.forEach((f) => f()); });
const theoDoi = (f: () => void) => { nghe.add(f); return () => { nghe.delete(f); }; };
export const useGhim = () => useSyncExternalStore(theoDoi, () => lay().ghim, () => TRONG);
export const useVuaDung = () => useSyncExternalStore(theoDoi, () => lay().vua, () => TRONG);
/** Ngôi sao ở góc thẻ: ghim công cụ ra trang chủ và menu trái */
export function Sao({ slug }: { slug: string }) { const on = useGhim().includes(slug), n = TOOL_MAP[slug].name; return <button type="button" className="sao" aria-pressed={on} aria-label={`Ghim ${n}`} title={on ? 'Bỏ ghim' : 'Ghim ra trang chủ'} onClick={() => togglePin(slug)}><BT id="u-sao" /></button>; }
