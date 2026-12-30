'use client';
import { useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { chu, doi, gian, ngayVN, xep, type DuAn, type KQ } from '@/lib/gantt';
import { DAU, khung, khungVua, rongKhung, SANG, TOI, veDau, thangHop, veThan, type Khung, type Thang, type ToMau } from '@/lib/gantt-ve';
import { dangToi, theoDoiMau } from '@/lib/mau';
import { noFling } from '@/tools/ui';
import { BT } from '../BT';

/** Bộ màu của sơ đồ theo nền sáng hay tối đang bật */
export const useBoMau = () => (useSyncExternalStore(theoDoiMau, dangToi, () => false) ? TOI : SANG);
/** Các dòng đang hiện: dòng nằm trong giai đoạn đã gập thì ẩn */
export function dongHien(k: KQ, gap: Set<string>) { const an: boolean[] = []; return k.dong.filter((r) => !(an[r.i] = r.cha >= 0 && (an[r.cha] || gap.has(k.dong[r.cha].v.id)))); }
/** vua: co lại cho thấy trọn dự án */
export type Phong = Thang | 'vua';
export const PHONG: [Phong, string][] = [['vua', 'Tất cả'], ['ngay', 'Ngày'], ['tuan', 'Tuần'], ['thang', 'Tháng']];
/** Màn rộng thì thấy trọn dự án ngay từ đầu; điện thoại hẹp quá nên chọn mức đọc được */
export const phongDau = (ngay: number): Phong => (innerWidth >= 900 ? 'vua' : thangHop(ngay, innerWidth * 0.5));
const CAO = 38;
type Keo = { id: string; gian: boolean; n: number; g: Khung };
type P = { d: DuAn; k: KQ; kieu: Phong; to: ToMau; noi: boolean; gang: boolean; chon: string; setChon: (id: string) => void; gap: Set<string>; lat: (id: string) => void; /** không có thì sơ đồ chỉ để xem */ luu?: (d: DuAn) => void; nhan: string; /** tên cột bên trái */ cotTen?: string };
/** Sơ đồ Gantt kéo được: cột tên đứng yên bên trái, trục ngày đứng yên ở trên, còn lại cuộn */
export default function SoDo({ d, k, kieu, to, noi, gang, chon, setChon, gap, lat, luu, nhan, cotTen = 'Việc' }: P) {
  const m = useBoMau(), cuon = useRef<HTMLDivElement>(null), goc = useRef<HTMLDivElement>(null), ve = useRef<HTMLDivElement>(null), [rong, setRong] = useState(0), [keo, setKeo] = useState<Keo | null>(null), tay = useRef<{ x: number; cx: number; id: string; gian: boolean; di: boolean } | null>(null);
  const kk = useMemo(() => (keo?.n ? xep((keo.gian ? gian : doi)(d, k, keo.id, keo.n), chu(k.nay)) : k), [d, k, keo]), rows = useMemo(() => dongHien(kk, gap), [kk, gap]);
  // Đang kéo thì trục ngày đứng yên, chỉ nối dài về bên phải, kẻo sơ đồ nhảy dưới tay
  const g0 = useMemo(() => { const r = Math.max(rong, 200); return kieu === 'vua' ? khungVua(k, r, CAO) : khung(k, kieu, r, CAO); }, [k, kieu, rong]), g: Khung = keo ? { ...keo.g, den: Math.max(keo.g.den, kk.kt + 6) } : g0, W = rongKhung(g);
  const dau = useMemo(() => veDau(g, kk.c, kk.nay, m), [g.tu, g.den, g.px, kk.c, kk.nay, m]), than = useMemo(() => veThan(kk, rows, g, { mau: m, to, noi, gang, chon }), [kk, rows, g.tu, g.den, g.px, m, to, noi, gang, chon]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { const el = cuon.current!, f = () => setRong(el.clientWidth - goc.current!.offsetWidth), o = new ResizeObserver(f); f(); o.observe(el); return () => o.disconnect(); }, []);
  // Mở ra là thấy hôm nay, và nếu sơ đồ dài quá khung thì tới luôn giai đoạn đang làm. Đổi mức phóng thì giữ ngày đang nằm giữa, đổi ngày đầu trục thì giữ nguyên chỗ đang xem
  const cu = useRef<{ tu: number; px: number } | null>(null);
  useLayoutEffect(() => { const el = cuon.current!, c = cu.current; if (!rong || keo) return; if (!c) { el.scrollLeft = (Math.min(Math.max(k.nay, k.bd), k.kt) - g0.tu) * g0.px - rong / 3; const i = rows.findIndex((r) => !r.nhom && r.xong < 100 && r.kt >= k.nay), dau = rows.findLastIndex((r, j) => j < i && r.nhom); if (W > rong * 1.3 && i * CAO > el.clientHeight * 0.5) el.scrollTop = Math.max(0, i - dau > 3 ? i - 1 : dau) * CAO; } else if (c.px !== g0.px) el.scrollLeft = (c.tu + (el.scrollLeft + rong / 2) / c.px - g0.tu) * g0.px - rong / 2; else if (c.tu !== g0.tu) el.scrollLeft += (c.tu - g0.tu) * g0.px; cu.current = { tu: g0.tu, px: g0.px }; }, [g0, rong, keo, k]); // eslint-disable-line react-hooks/exhaustive-deps
  // Việc vừa chọn từ nơi khác có thể nằm ngoài khung nhìn
  useLayoutEffect(() => { const i = rows.findIndex((r) => r.v.id === chon), el = cuon.current!; if (i < 0 || keo || !rong) return; const y = i * CAO, r = rows[i], x = (r.bd - g0.tu) * g0.px, x2 = (r.kt + 1 - g0.tu) * g0.px; if (y < el.scrollTop) el.scrollTop = y; else if (y + CAO + DAU > el.scrollTop + el.clientHeight) el.scrollTop = y + CAO + DAU - el.clientHeight + 12; if (x2 < el.scrollLeft + 20 || x > el.scrollLeft + rong - 40) el.scrollLeft = x - rong / 3; }, [chon]); // eslint-disable-line react-hooks/exhaustive-deps

  const cua = (id: string) => k.dong.find((r) => r.v.id === id), viTri = (e: PointerEvent) => e.clientX - ve.current!.getBoundingClientRect().left;
  const xuong = (e: PointerEvent) => {
    if (e.button || !luu) return; const t = e.target as Element, lop = t.closest('[data-keo]'), id = lop ? chon : t.closest('[data-v]')?.getAttribute('data-v') ?? '', r = cua(id); if (!r || r.nhom || (!lop && e.pointerType !== 'mouse')) return;
    const x = viTri(e), phai = (r.kt + 1 - g.tu) * g.px, dai = (r.kt + 1 - r.bd) * g.px; ve.current!.setPointerCapture(e.pointerId); tay.current = { x, cx: e.clientX, id, di: false, gian: r.v.ngay > 0 && (!!t.closest('[data-gian]') || (!lop && dai > 18 && x > phai - 8 && x < phai + 4)) };
  };
  const di = (e: PointerEvent) => {
    const t = tay.current; if (!t) return; const r = cua(t.id); if (!r) return; const el = cuon.current!, h = el.getBoundingClientRect(), dx = viTri(e) - t.x; if (!t.di) { if (Math.abs(dx) < 4) return; t.di = true; setChon(t.id); }
    // Kéo về phía mép nào thì sơ đồ tự cuộn về phía đó. Mới bắt đầu ở sát mép mà kéo ra xa thì không
    if (e.clientX > h.right - 34 && e.clientX > t.cx) el.scrollLeft += 12; else if (e.clientX < h.right - rong + 34 && e.clientX < t.cx) el.scrollLeft -= 12;
    const n = Math.max(t.gian ? r.bd - r.kt : g.tu - r.bd, Math.round(dx / g.px)); setKeo((c) => (c && c.n === n ? c : { id: t.id, gian: t.gian, n, g: c?.g ?? g0 }));
  };
  const nha = () => { const t = tay.current; tay.current = null; if (!t) return; if (keo?.n) luu?.((keo.gian ? gian : doi)(d, k, keo.id, keo.n)); setKeo(null); setChon(t.id); }, huy = () => { tay.current = null; setKeo(null); };
  const phim = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && keo) { huy(); return; } const i = rows.findIndex((r) => r.v.id === (chon || (e.target as HTMLElement).dataset.h)), r = rows[i]; if (!r || !(e.target as HTMLElement).matches('.gt-n')) return;
    const toi = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: rows.length - 1 }[e.key]; if (toi !== undefined) { e.preventDefault(); const s = rows[Math.min(rows.length - 1, Math.max(0, toi))]; setChon(s.v.id); cuon.current!.querySelector<HTMLElement>(`[data-h="${s.v.id}"]`)?.focus({ preventScroll: true }); return; }
    const n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!n) return; e.preventDefault(); if (r.nhom) { if ((n < 0) !== gap.has(r.v.id)) lat(r.v.id); } else luu?.((e.shiftKey ? gian : doi)(d, k, r.v.id, n));
  };
  const ic = rows.findIndex((r) => r.v.id === chon), c = rows[ic], moc = !!c && !c.v.ngay, x = c ? (c.bd - g.tu) * g.px : 0, w = c ? (c.kt + 1 - c.bd) * g.px : 0, dauHang = rows.some((r) => r.v.id === chon) ? chon : rows[0]?.v.id;
  return <div ref={cuon} className={`gt-cuon${keo ? ' keo' : ''}`} role="group" aria-label={nhan} onKeyDown={phim}><div className="gt-ruot" style={{ '--w': `${W}px`, '--h': `${CAO}px` } as CSSProperties}>
    <div className="gt-dau"><div ref={goc} className="gt-goc"><span>{cotTen}</span><span className="ng">{d.cot}</span><span className="pt">Xong</span></div><svg width={W} height={DAU} aria-hidden="true" dangerouslySetInnerHTML={{ __html: dau }} /></div>
    <div className="gt-than"><div className="gt-ten">{rows.map((r) => <div key={r.v.id} className={`gt-h${r.nhom ? ' nhom' : ''}${r.v.id === chon ? ' on' : ''} cap${r.v.cap}`}>
      {r.nhom ? <button type="button" className="gt-gap" aria-expanded={!gap.has(r.v.id)} aria-label={`${gap.has(r.v.id) ? 'Mở' : 'Gập'} ${r.v.ten}`} tabIndex={-1} onClick={() => lat(r.v.id)}><BT id="u-xuong" /></button> : <i className="gt-gap" />}
      <button type="button" className="gt-n" data-h={r.v.id} aria-pressed={r.v.id === chon} tabIndex={r.v.id === dauHang ? 0 : -1} title={r.v.ten} onClick={() => setChon(r.v.id)}><span className="ma">{r.ma}</span><span className="t">{r.v.ten || 'Chưa đặt tên'}</span></button><span className="ng" title={r.v.nguoi}>{r.v.nguoi}</span><span className="pt">{Math.floor(r.xong)}%</span></div>)}</div>
      <div ref={ve} className={`gt-ve${luu ? ' sua' : ''}`} onPointerDown={xuong} onPointerMove={di} onPointerUp={nha} onPointerCancel={huy} onDragStart={(e) => e.preventDefault()} onClick={(e) => { const id = (e.target as Element).closest('[data-v]')?.getAttribute('data-v'); if (id) setChon(id); }}>
        <svg width={W} height={rows.length * CAO} fontFamily="inherit" role="img" aria-label={nhan} dangerouslySetInnerHTML={{ __html: than }} />
        {luu && c && !c.nhom && <div ref={noFling} data-keo="" className={`gt-keo${moc ? ' moc' : ''}`} style={{ left: moc ? x + g.px / 2 - 16 : x, top: ic * CAO, width: moc ? 32 : Math.max(w, 14) }} title={moc ? 'Kéo để dời ngày' : 'Kéo thanh để dời ngày, kéo mép phải để đổi số ngày làm'}>{!moc && <span data-gian="" />}</div>}
        {!!keo && c && <div className="gt-bao" style={{ left: Math.max(4, x), top: ic ? ic * CAO - 26 : CAO }}>{ngayVN(c.bd)}{c.kt !== c.bd && ` tới ${ngayVN(c.kt)}`}{!moc && `, ${c.v.ngay} ngày`}</div>}
      </div></div></div></div>;
}
