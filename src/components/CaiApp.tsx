'use client';
import { useEffect, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { toast } from '@/lib/file';
import { ghi } from '@/lib/so-lieu';
import { BT } from './BT';
type LoiMoi = Event & { prompt(): Promise<unknown>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };
/** web: đang mở bằng trình duyệt; duoc: trình duyệt cho cài ngay; xong: vừa cài; app: đang mở dạng app */
export type TinhTrang = 'web' | 'duoc' | 'xong' | 'app';
let moi: LoiMoi | null = null, tt: TinhTrang = 'web'; const nghe = new Set<() => void>();
const doi = (x: TinhTrang) => { tt = x; nghe.forEach((f) => f()); };
if (typeof window !== 'undefined') {
  if (matchMedia('(display-mode: standalone), (display-mode: minimal-ui)').matches || (navigator as Navigator & { standalone?: boolean }).standalone) tt = 'app';
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); moi = e as LoiMoi; if (tt !== 'app') doi('duoc'); });
  addEventListener('appinstalled', () => { moi = null; ghi('cai_app', 'xong'); if (tt !== 'app') doi('xong'); toast('Đã cài WoldTools vào máy'); });
}
const theoDoi = (f: () => void) => { nghe.add(f); return () => { nghe.delete(f); }; };
export const useCaiApp = () => useSyncExternalStore(theoDoi, () => tt, () => 'web' as TinhTrang);
/** Bật hộp cài của trình duyệt. Mỗi lời mời chỉ dùng được một lần */
export async function cai() { const e = moi; if (!e) return; moi = null; ghi('cai_app', 'bam'); try { await e.prompt(); if ((await e.userChoice).outcome === 'accepted') { doi('xong'); return; } } catch { /* trình duyệt đổi ý thì chỉ cách làm tay */ } if (tt === 'duoc') doi('web'); }

let dang: Promise<boolean> | null = null;
/** Bật phần chạy nền (public/sw.js). Máy chủ thử nghiệm thì bỏ qua, trừ khi đặt localStorage['wt:sw']='1' */
export const dangKy = () => (dang ??= batDau().catch(() => { dang = null; return false; }));
async function batDau() {
  if (!('serviceWorker' in navigator)) return false;
  if (process.env.NODE_ENV !== 'production' && localStorage.getItem('wt:sw') !== '1') return false;
  const sw = navigator.serviceWorker, lanDau = !sw.controller, r = await sw.register('/sw.js', { scope: '/', updateViaCache: 'none' });
  const bao = (w: ServiceWorker) => toast('WoldTools có bản mới.', ['Tải lại', () => { sw.addEventListener('controllerchange', () => location.reload(), { once: true }); w.postMessage({ viec: 'nhan-quyen' }); }]);
  if (r.waiting && !lanDau) bao(r.waiting);
  r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && sw.controller) bao(w); }); });
  if (lanDau) (await sw.ready).active?.postMessage({ viec: 'giu', trang: location.pathname, ma: performance.getEntriesByType('resource').map((x) => x.name).filter((x) => x.startsWith(location.origin)) });
  return true;
}
/** Đặt một lần trong layout. Chờ trang tải xong và máy rảnh mới chạy, không hiện gì */
export function CaiAppNen() {
  useEffect(() => { const f = () => { if ('requestIdleCallback' in window) requestIdleCallback(() => { void dangKy(); }, { timeout: 4000 }); else setTimeout(dangKy, 1500); }; if (document.readyState === 'complete') f(); else addEventListener('load', f, { once: true }); return () => removeEventListener('load', f); }, []);
  return null;
}
/** Cài được thì bật hộp cài, không thì sang trang hướng dẫn. Đang mở dạng app thì ẩn */
export function NutCaiApp({ className = '', chu = 'Cài app vào máy' }: { className?: string; chu?: string }) {
  const t = useCaiApp(), p = usePathname(); if (t === 'app') return null;
  return <Link href="/tai-app" prefetch={false} className={`${className} nut-cai`.trim()} aria-current={p === '/tai-app' ? 'page' : undefined} onClick={(e) => { if (t === 'duoc' && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); void cai(); } }}><BT id="u-tai" /><span>{chu}</span></Link>;
}
