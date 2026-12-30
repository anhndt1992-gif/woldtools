'use client';
import { useRef } from 'react';
import { toast } from '@/lib/file';
import { chu, chuSau, dem, docSau, doiViec, maMoi, NGAY_CUOI, NGAY_SAI, ngayOn, ngayVN, noi, O_NGAY, so, TOI_DA, viecMoi, type DuAn, type KQ, type Viec } from '@/lib/gantt';
import { BT } from '../BT';
import { ONhap, pt, TinhTrang } from './chung';
import { themViec } from './SuaViec';

type P = { d: DuAn; k: KQ; sua: boolean; chon: string; setChon: (id: string) => void; luu: (d: DuAn) => void };
/** Bảng sửa nhanh như trong Excel: Enter xuống dòng dưới, dán được cả cột tên việc */
export default function BangViec({ d, k, sua, chon, setChon, luu }: P) {
  const bang = useRef<HTMLTableElement>(null), dat = (v: Viec, x: Partial<Viec>) => luu(doiViec(d, v.id, x)), nguoi = [...new Set(d.viec.map((x) => x.nguoi.trim()).filter(Boolean))];
  const xuong = (el: HTMLInputElement) => { const c = el.dataset.c, i = +el.dataset.i!; el.blur(); setTimeout(() => { for (let j = i + 1; j < d.viec.length; j++) { const x = bang.current?.querySelector<HTMLInputElement>(`[data-c="${c}"][data-i="${j}"]`); if (x) { x.focus(); x.select?.(); return; } } bang.current?.parentElement?.parentElement?.querySelector<HTMLInputElement>('[data-them]')?.focus(); }, 0); };
  const soNguyen = (s: string, a: number, b: number) => { const t = s.replace(/\s*(%|ngày|ng|d)\s*$/i, '').replace(',', '.'), n = Math.round(+t); /* gõ "5 ngày", "40%" cũng hiểu */ return t.trim() && Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : null; };
  const dan = (e: React.ClipboardEvent, i: number) => {
    const l = e.clipboardData.getData('text').split(/\r?\n/).map((s) => s.trim()).filter(Boolean); if (l.length < 2) return; e.preventDefault(); if (l.some((s) => s.includes('\t'))) { toast('Dán cả bảng thì bấm Các dự án, Tạo dự án mới, Dán từ Excel. Ở đây chỉ nhận một cột tên việc.'); return; }
    const co = new Set(d.viec.map((v) => v.id)), v = d.viec[i], cho = TOI_DA - d.viec.length, them = l.slice(1, 1 + cho).map((ten) => viecMoi({ id: maMoi(co), ten: ten.slice(0, 200), cap: Math.max(1, v.cap), bd: chu(k.dong[i].bd) })); if (l.length - 1 > cho) toast(`Mỗi dự án tối đa ${TOI_DA} dòng nên còn ${l.length - 1 - cho} việc chưa dán vào.`);
    luu({ ...d, viec: [...d.viec.slice(0, i), { ...v, ten: l[0].slice(0, 200) }, ...them, ...d.viec.slice(i + 1)] });
  };
  return <div className="gt-bang"><div className="scroll"><table ref={bang} className="t"><thead><tr><th>Mã</th><th>Việc</th><th>{d.cot}</th><th>Bắt đầu</th><th className="r">Số ngày</th><th>Kết thúc</th><th title="Mã các việc phải xong trước, ví dụ 1.2; 2.1">Sau việc</th><th className="r">Xong %</th><th>Tình trạng</th></tr></thead>
    <tbody>{k.dong.map((r, i) => { const v = r.v, o = (c: string, ten: string) => ({ 'data-c': c, 'data-i': i, 'aria-label': `${ten}, dòng ${r.ma}`, disabled: !sua, xuong, onFocus: () => setChon(v.id) }); return <tr key={v.id} className={`${r.nhom ? 'nhom' : ''}${v.id === chon ? ' on' : ''}`}>
      <td className="num ma">{r.ma}</td><td className={`ten cap${v.cap}`}><ONhap {...o('ten', 'Tên việc')} v={v.ten} maxLength={200} onPaste={(e) => dan(e, i)} luu={(s) => { if (!s.trim()) return false; dat(v, { ten: s.trim() }); }} /></td>
      <td className="ai"><ONhap {...o('nguoi', d.cot)} v={v.nguoi} maxLength={80} list="gt-ds-nguoi" luu={(s) => dat(v, { nguoi: s.trim() })} /></td>
      {r.nhom ? <><td className="num">{ngayVN(r.bd)}</td><td className="r num">{r.ngay}</td><td className="num">{ngayVN(r.kt)}</td><td /><td className="r num">{pt(r.xong)}</td></> : <>
        <td>{v.sau.length ? <span className="num tinh-ra" title="Tự tính theo việc phải xong trước">{ngayVN(r.bd)}</span> : <ONhap {...o('bd', 'Bắt đầu')} v={chu(r.bd)} {...O_NGAY} luu={(s) => { if (!ngayOn(s)) { toast(NGAY_SAI); return false; } dat(v, { bd: s }); }} />}</td>
        <td className="so"><ONhap {...o('ngay', 'Số ngày làm')} v={String(v.ngay)} inputMode="numeric" luu={(s) => { const n = soNguyen(s, 0, 999); if (n === null) return false; dat(v, { ngay: n }); }} /></td>
        <td>{v.ngay ? <ONhap {...o('kt', 'Kết thúc')} v={chu(r.kt)} type="date" min={chu(r.bd)} max={NGAY_CUOI} luu={(s) => { if (!ngayOn(s)) { toast(NGAY_SAI); return false; } if (so(s) < r.bd) { toast('Ngày kết thúc phải từ ngày bắt đầu trở đi.'); return false; } const n = Math.min(999, Math.max(1, dem(k.c, r.bd, so(s)))); if (n === v.ngay) return false; dat(v, { ngay: n }); }} /> : <span className="soft tinh-ra">Mốc</span>}</td>
        <td className="sau"><ONhap {...o('sau', 'Làm sau việc')} v={chuSau(k, v)} luu={(s) => { const l = docSau(k, v.id, s), m = typeof l === 'string' ? l : noi(d, v.id, l, l.length ? v.cho : 0); if (typeof m === 'string') { toast(m); return false; } luu((l as string[]).length ? m : doiViec(m, v.id, { bd: chu(r.bd) })); }} /></td>
        <td className="so"><ONhap {...o('xong', 'Phần trăm đã xong')} v={String(v.xong)} inputMode="numeric" luu={(s) => { const n = soNguyen(s, 0, 100); if (n === null) return false; dat(v, { xong: n }); }} /></td></>}
      <td><TinhTrang tt={r.tt} /></td></tr>; })}</tbody></table></div><datalist id="gt-ds-nguoi">{nguoi.map((n) => <option key={n} value={n} />)}</datalist>
    {sua && <form className="them" onSubmit={(e) => { e.preventDefault(); const el = e.currentTarget.elements.namedItem('ten') as HTMLInputElement, s = el.value.trim(); if (!s) return; const x = themViec(d, k, null, s.slice(0, 200)); if (x) { luu(x.d); setChon(x.id); el.value = ''; } }}><input name="ten" data-them="" className="inp" placeholder="Gõ tên việc mới rồi nhấn Enter" aria-label="Tên việc mới" autoComplete="off" maxLength={200} /><button className="btn alt"><BT id="u-them" />Thêm việc</button></form>}
    {sua && <p className="small soft">Cột Sau việc ghi mã những việc phải xong trước, ví dụ 1.2; 2.1. Số ngày bằng 0 là mốc. Dán được cả cột tên việc từ Excel vào ô Việc.</p>}</div>;
}
