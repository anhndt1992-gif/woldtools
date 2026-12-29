'use client';
import { useId, useState } from 'react';
import { parseNum } from '@/lib/number';
import { goTien, roiTien } from '@/tools/ui';
/* Bảng tính nhỏ ở đầu trang: khách sửa ô vàng, cột xanh tự tính, bấm vào ô nào thì thấy công thức của ô đó.
   Cho khách hiểu "file tự tính" là thế nào mà không cần đọc giải thích. */
type Tinh = { f: (r: number[]) => number | string; ct: (h: number) => string };
type Bang = { ten: string; cot: string[]; dong: [string, ...string[]][]; tinh: Tinh[]; /** cột được cộng ở dòng cuối */ tong?: number; /** bề rộng từng cột, phần trăm */ rong: number[]; /** mỗi cột nhập: tối đa mấy ký tự, và từ mấy ký tự thì thu nhỏ chữ trên điện thoại */ vua: [number, number][] };
const CHU = 'ABCDEFG';
const BANG: Bang[] = [
  { ten: 'Lương', cot: ['Nhân viên', 'Ngày công', 'Lương ngày', 'Thực nhận'], dong: [['Lan', '26', '350.000'], ['Minh', '24', '380.000'], ['Hà', '22,5', '320.000']], tinh: [{ f: ([a, b]) => a * b, ct: (h) => `=B${h}*C${h}` }], tong: 3, vua: [[5, 5], [10, 8]], rong: [19, 18, 29, 34] },
  { ten: 'Kho', cot: ['Mặt hàng', 'Nhập', 'Xuất', 'Còn lại', 'Nhắc'], dong: [['Giấy A4', '120', '96'], ['Mực in', '30', '27'], ['Bìa hồ sơ', '200', '85']], tinh: [{ f: ([a, b]) => a - b, ct: (h) => `=B${h}-C${h}` }, { f: ([a, b]) => (a - b < 0 ? 'Kiểm lại' : a - b < 10 ? 'Sắp hết' : 'Đủ'), ct: (h) => `=IF(D${h}<0,"Kiểm lại",IF(D${h}<10,"Sắp hết","Đủ"))` }], vua: [[5, 4], [5, 4]], rong: [23, 15, 15, 23, 24] },
  { ten: 'Báo giá', cot: ['Món', 'Số lượng', 'Đơn giá', 'Thành tiền'], dong: [['Bàn gỗ', '4', '1.850.000'], ['Ghế xoay', '6', '920.000'], ['Tủ hồ sơ', '2', '2.400.000']], tinh: [{ f: ([a, b]) => a * b, ct: (h) => `=B${h}*C${h}` }], tong: 3, vua: [[3, 4], [10, 10]], rong: [21, 13, 34, 32] },
];
// Số dài quá bề ngang ô thì hiện dấu thăng như Excel thật; con số đầy đủ vẫn đọc được bằng trình đọc màn hình
const DAI = 13, gon = (s: string) => (s.length > DAI ? '########' : s);
/** Đọc số trong ô. "50%" là 0,5 như Excel */
const doc = (s: string) => (!s.trim() ? 0 : /%\s*$/.test(s) ? parseNum(s) / 100 : parseNum(s));
const hien = (v: number | string) => (typeof v === 'string' ? v : Number.isFinite(v) ? v.toLocaleString('vi-VN', { maximumFractionDigits: 2 }) : '#VALUE!');
export default function BangThu() {
  const [i, setI] = useState(0), [nhap, setNhap] = useState(() => BANG.map((b) => b.dong.map((d) => d.slice(1)))), [o, setO] = useState<[number, number]>([0, 3]), id = useId(), b = BANG[i];
  const so = nhap[i].map((d) => d.map(doc)), kq = so.map((r) => b.tinh.map((t) => (r.every(Number.isFinite) ? t.f(r) : NaN))), tong = b.tong === undefined ? null : kq.reduce((a, r) => a + (r[b.tong! - 3] as number), 0), cuoi = b.dong.length + 1;
  // Dòng 1 là tiêu đề nên dòng dữ liệu đầu tiên là dòng 2, giống file thật
  const [h, c] = o, oTong = h === b.dong.length, vi = `${CHU[c]}${h + 2}`, noiDung = oTong ? (c === b.tong ? `=SUM(${CHU[c]}2:${CHU[c]}${cuoi})` : 'Tổng') : c === 0 ? b.dong[h][0] : c < 3 ? nhap[i][h][c - 1] : b.tinh[c - 3].ct(h + 2);
  const dat = (r: number, k: number, v: string) => setNhap((x) => x.map((t, a) => (a !== i ? t : t.map((d, q) => (q !== r ? d : d.map((s, w) => (w === k ? v : s)))))));
  /** Số dài hơn bề ngang ô thì không nhận thêm */
  const vua = (k: number, cu: string, moi: string) => (moi.length > b.vua[k][0] && moi.length > cu.length ? cu : moi);
  const chon = (r: number, k: number) => ({ 'data-chon': h === r && c === k ? '' : undefined });
  return <figure className="bang-thu" aria-label="Bảng ví dụ, sửa số được">
    <div className="fx"><b className="num">{vi}</b><i aria-hidden="true">fx</i><output className="num" aria-live="polite" aria-label={`Công thức ô ${vi}`}>{noiDung}</output></div>
    <div className="luoi" role="tabpanel" id={`${id}-b`} aria-label={b.ten}><table><colgroup><col className="so" />{b.rong.map((r, k) => <col key={k} style={{ width: `${r}%` }} />)}</colgroup>
      <thead><tr><td />{b.cot.map((_, k) => <th key={k} scope="col" aria-hidden="true">{CHU[k]}</th>)}</tr></thead>
      <tbody><tr className="ten"><th scope="row" aria-hidden="true">1</th>{b.cot.map((n, k) => <td key={k} className={k ? 'r' : ''}>{n}</td>)}</tr>
        {b.dong.map((d, r) => <tr key={r}><th scope="row" aria-hidden="true">{r + 2}</th><td {...chon(r, 0)} onClick={() => setO([r, 0])}>{d[0]}</td>
          {nhap[i][r].map((v, k) => <td key={k} className="nhap" {...chon(r, k + 1)}><input className={v.length >= b.vua[k][1] ? 'dai' : undefined} inputMode="decimal" autoComplete="off" aria-label={`${b.cot[k + 1]} của ${d[0]}`} value={v} onFocus={(e) => { setO([r, k + 1]); e.target.select(); }} onChange={(e) => dat(r, k, vua(k, v, goTien(v, e.target.value)))} onBlur={() => dat(r, k, vua(k, v, roiTien(v)))} /></td>)}
          {kq[r].map((v, k) => <td key={k} className={`o-kq ${v === 'Sắp hết' || v === 'Kiểm lại' || Number.isNaN(v) ? 'nhac' : ''} ${hien(v).length > 10 || Number.isNaN(v) ? 'dai' : ''}`} {...chon(r, k + 3)}><button type="button" onClick={() => setO([r, k + 3])} aria-label={`${b.cot[k + 3]} của ${d[0]}: ${hien(v)}. Xem công thức`}><span key={hien(v)}>{gon(hien(v))}</span></button></td>)}</tr>)}
        {tong !== null && <tr className="cong"><th scope="row" aria-hidden="true">{cuoi + 1}</th><td>Tổng</td>{b.cot.slice(1, b.tong).map((_, k) => <td key={k} />)}<td className={`o-kq ${hien(tong).length > 10 || Number.isNaN(tong) ? 'dai' : ''}`} {...chon(b.dong.length, b.tong!)}><button type="button" onClick={() => setO([b.dong.length, b.tong!])} aria-label={`Tổng: ${hien(tong)}. Xem công thức`}><span key={hien(tong)}>{gon(hien(tong))}</span></button></td></tr>}
      </tbody></table></div>
    <div className="trang" role="tablist" aria-label="Chọn bảng ví dụ">{BANG.map((x, k) => <button key={x.ten} type="button" role="tab" aria-selected={k === i} aria-controls={`${id}-b`} onClick={() => { setI(k); setO([0, 3]); }}>{x.ten}</button>)}</div>
    <figcaption>Sửa thử ô vàng, cột xanh tự tính lại. Bấm ô xanh để xem công thức.</figcaption>
  </figure>;
}
