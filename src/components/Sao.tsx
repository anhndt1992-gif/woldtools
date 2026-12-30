'use client';
import { useSyncExternalStore } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { datThich, doiThich, recent, thich } from '@/lib/usage';
import { traVe } from '@/lib/thich';
import { TOOL_MAP } from '@/tools/registry';
import { BT } from './BT';
const TRONG: string[] = [], nghe = new Set<() => void>(); let nho: { thich: string[]; vua: string[] } | null = null;
const lay = () => (nho ??= { thich: thich().filter((s) => TOOL_MAP[s]), vua: recent().filter((s) => TOOL_MAP[s]) });
if (typeof window !== 'undefined') for (const e of ['wt-doi', 'storage']) addEventListener(e, () => { nho = null; nghe.forEach((f) => f()); });
const theoDoi = (f: () => void) => { nghe.add(f); return () => { nghe.delete(f); }; };
/** Trang đã chạy xong mã hay chưa. Danh sách nằm trên máy người dùng nên trang dựng sẵn chưa biết có gì: đừng vội báo trống */
export const useSan = () => useSyncExternalStore(() => () => {}, () => true, () => false);
export const useThich = () => useSyncExternalStore(theoDoi, () => lay().thich, () => TRONG);
export const useVuaDung = () => useSyncExternalStore(theoDoi, () => lay().vua, () => TRONG);
/** Báo vừa thêm hay bỏ, kèm lối sang trang Yêu thích hoặc nút lấy lại. cu: danh sách trước khi bấm */
export function baoThich(slug: string, cu: string[], xem?: () => void) {
  const n = TOOL_MAP[slug].name; import('@/lib/file').then((m) => (thich().includes(slug) === cu.includes(slug) ? m.toast('Trình duyệt đang chặn lưu trên máy nên chưa nhớ được. Bạn tắt chế độ ẩn danh rồi thử lại.') : cu.includes(slug) ? m.toast(`Đã bỏ ${n} khỏi Yêu thích`, ['Hoàn tác', () => datThich(traVe(thich(), slug, cu))]) : m.toast(`Đã thêm ${n} vào Yêu thích`, xem && ['Xem', xem])));
}
/** Nút đầu tiên còn lại của trang Yêu thích, để đặt con trỏ bàn phím khi thứ vừa bấm đã biến mất */
export const nutDau = () => { for (const s of ['.yt-dau .btn:not(.alt)', '.yt-dau .btn', '.yt-them button:not(:disabled)']) { const b = document.querySelector<HTMLButtonElement>(s); if (b) return b; } return null; };
function useBam(slug: string) { const r = useRouter(), p = usePathname(); return () => baoThich(slug, doiThich(slug), p === '/yeu-thich' ? undefined : () => r.push('/yeu-thich')); }
/** Ngôi sao ở góc thẻ: thêm công cụ vào trang Yêu thích */
export function Sao({ slug }: { slug: string }) { const on = useThich().includes(slug), bam = useBam(slug); return <button type="button" className="sao" aria-pressed={on} aria-label={`Yêu thích ${TOOL_MAP[slug].name}`} title={on ? 'Bỏ khỏi Yêu thích' : 'Thêm vào Yêu thích'} onClick={(e) => { const ul = e.currentTarget.closest('ul'), i = ul ? [...ul.querySelectorAll('.sao')].indexOf(e.currentTarget) : 0; bam();
  // Ở trang Yêu thích, bỏ sao là thẻ biến mất: con trỏ bàn phím sang thẻ kế bên
  setTimeout(() => { if (document.activeElement !== document.body) return; const s = ul?.isConnected ? ul.querySelectorAll<HTMLButtonElement>('.sao') : []; (s[Math.min(i, s.length - 1)] ?? nutDau())?.focus({ preventScroll: true }); }, 0); }}><BT id="u-sao" /></button>; }
/** Nút trong trang công cụ */
export function NutThich({ slug }: { slug: string }) { const on = useThich().includes(slug), bam = useBam(slug); return <button type="button" className={`btn alt sm pin ${on ? 'on' : ''}`} aria-pressed={on} onClick={bam}><BT id="u-sao" />{on ? 'Đã yêu thích' : 'Thêm vào Yêu thích'}</button>; }
