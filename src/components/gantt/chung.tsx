'use client';
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { TEN_TT, type TT } from '@/lib/gantt';
import { Icon, I } from '@/tools/ui';
/** Nhãn tình trạng: có chữ kèm màu, không chỉ dựa vào màu */
export const TinhTrang = ({ tt }: { tt: TT }) => <span className={`gt-tt tt-${tt}`}>{TEN_TT[tt]}</span>;
export const pt = (n: number) => `${Math.floor(n + 1e-9)}%`;
/** Thanh đã xong, vạch đứng là mức đáng lẽ phải xong hôm nay */
export const Thanh = ({ xong, kh }: { xong: number; kh: number }) => <span className="gt-thanh" aria-hidden="true"><i style={{ width: `${Math.min(100, xong)}%` }} />{kh > 0 && kh < 100 && <u style={{ left: `${kh}%` }} />}</span>;
/** Ô nhập chỉ ghi lại khi rời ô hoặc nhấn Enter, để mỗi lần sửa là một bước hoàn tác. luu trả về false là không nhận, ô về lại giá trị cũ */
export function ONhap({ v, luu, xuong, ...o }: { v: string; luu: (s: string) => boolean | void; /** nhấn Enter thì đi đâu tiếp */ xuong?: (el: HTMLInputElement) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onBlur'>) {
  const ghi = (el: HTMLInputElement) => { if (el.value !== v && luu(el.value) === false) el.value = v; };
  return <input key={v} defaultValue={v} autoComplete="off" {...o} onBlur={(e) => ghi(e.target)} onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => { const el = e.currentTarget; if (e.key === 'Enter') { e.preventDefault(); if (xuong) xuong(el); else ghi(el); } else if (e.key === 'Escape') { e.stopPropagation(); el.value = v; } }} />;
}
/** Hộp thoại nổi trên trang */
export function Hop({ ten, dong, rong, children }: { ten: string; dong: () => void; rong?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null); useEffect(() => { const el = ref.current; if (el && !el.open) el.showModal(); }, []);
  return <dialog ref={ref} className={`gt-hop${rong ? ' rong' : ''}`} aria-label={ten} onClose={dong}><div className="gt-dh"><h2>{ten}</h2><button type="button" className="icon" aria-label="Đóng" onClick={() => ref.current?.close()}><Icon d={I.x} /></button></div><div className="stack">{children}</div></dialog>;
}
