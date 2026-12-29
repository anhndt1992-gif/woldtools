'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { toast } from '@/lib/file';
import { key } from '@/lib/text';
import { GROUPS } from '@/tools/registry';
import { BT } from '../BT';
import { bangCongCu, coTruoc, so, type Dong, type SoLieu } from './phan-tich';
import { SS } from './TongQuan';
type C = 'ten' | 'so' | 'doi' | 'xong' | 'loi';
const COT: [C, string][] = [['ten', 'Công cụ'], ['so', 'Lượt mở'], ['doi', 'So kỳ trước'], ['xong', 'Làm xong'], ['loi', 'Báo lỗi']];
/** Giá trị để sắp xếp. Ô trống luôn nằm cuối dù xếp chiều nào */
const gia = (x: Dong, c: C): number | null => (c === 'so' ? x.so : c === 'doi' ? (x.tron || x.truoc ? x.tron - x.truoc : null) : c === 'xong' ? x.tyLe : c === 'loi' ? x.loi : 0);
const xong = (x: Dong) => (!x.do ? '' : x.tyLe !== null ? `${x.tyLe}%` : x.mo ? `${so(Math.min(x.xong, x.mo))} trong ${so(x.mo)}` : '');
/** Tên cột đã nói là so kỳ trước, trong ô chỉ ghi phần khác nhau */
const gon = (s: string) => s.replace(/ so với kỳ trước$| kỳ trước$/, (x) => (/^(bằng|gần như)/.test(s) ? x : ''));
export default function CongCu({ d }: { d: SoLieu }) {
  const [q, setQ] = useState(''), [g, setG] = useState(''), [sx, setSx] = useState<[C, 1 | -1]>(['so', -1]), [cho, setCho] = useState(false), l = useMemo(() => bangCongCu(d), [d]), [c, chieu] = sx;
  const view = useMemo(() => l.filter((x) => (g === 'vang' ? !x.so : !g || x.t.group === g) && key(x.t.name).includes(key(q))).sort((a, b) => { if (c === 'ten') return a.t.name.localeCompare(b.t.name, 'vi') * chieu; const x = gia(a, c), y = gia(b, c); return x === null || y === null ? (x === y ? 0 : x === null ? 1 : -1) : (x - y) * chieu; }), [l, g, q, c, chieu]), co = coTruoc(d, d.dau.mo), vang = l.filter((x) => !x.so).length;
  const tai = async () => { setCho(true); try { const { saveSheet } = await import('@/lib/sheet'); await saveSheet([{ name: `${d.ky} ngày`, head: ['Công cụ', 'Nhóm', 'Lượt mở', 'Lượt mở, bỏ hôm nay', 'Kỳ trước', 'Lượt có đếm kết quả', 'Làm xong', 'Làm xong (%)', 'Báo lỗi'], rows: view.map((x) => [x.t.name, GROUPS.find((y) => y.id === x.t.group)!.name, x.so, x.tron, x.truoc, x.mo, x.do ? x.xong : '', x.tyLe ?? '', x.loi]) }], `so-lieu-cong-cu-${d.hom_nay}.xlsx`); } catch { toast('Chưa tải được. Kiểm tra mạng rồi thử lại.'); } finally { setCho(false); } };
  return <div className="qt">
    <div className="loc"><input className="inp" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tên công cụ" aria-label="Tìm tên công cụ" /><select className="inp" value={g} onChange={(e) => setG(e.target.value)} aria-label="Lọc theo nhóm"><option value="">Tất cả {l.length} công cụ</option><option value="vang">Chưa ai mở ({vang})</option>{GROUPS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
      <select className="inp xep" value={c} onChange={(e) => setSx([e.target.value as C, e.target.value === 'ten' ? 1 : -1])} aria-label="Xếp theo">{COT.map(([k, n]) => <option key={k} value={k}>Xếp theo: {n.toLowerCase()}</option>)}</select><button type="button" className="btn alt" disabled={cho || !view.length} onClick={tai}><BT id="u-tai" />Tải Excel</button></div>
    {!view.length ? <p className="soft">Không có công cụ nào khớp.</p> : <div className="scroll bang"><table className="t" role="table"><thead role="rowgroup"><tr role="row">{COT.map(([k, n]) => <th key={k} role="columnheader" className={k === 'ten' ? '' : 'r'} aria-sort={k === c ? (chieu > 0 ? 'ascending' : 'descending') : undefined}><button type="button" onClick={() => setSx([k, k === c ? (chieu === 1 ? -1 : 1) : k === 'ten' ? 1 : -1])}>{n}{k === c && <BT id={chieu > 0 ? 'u-len' : 'u-xuong'} />}</button></th>)}</tr></thead>
      <tbody role="rowgroup">{view.map((x) => <tr key={x.t.slug} role="row"><td role="cell"><Link href={`/cong-cu/${x.t.slug}`} prefetch={false}>{x.t.name}</Link></td><td role="cell" className="r" data-n="Lượt mở">{so(x.so)}</td><td role="cell" className="r" data-n="So kỳ trước">{co && (x.tron || x.truoc) ? <SS s={{ ...x.ss, chu: gon(x.ss.chu) }} /> : ''}</td><td role="cell" className="r" data-n="Làm xong">{xong(x)}</td><td role="cell" className="r" data-n="Báo lỗi">{x.loi ? so(x.loi) : ''}</td></tr>)}</tbody></table></div>}
    <p className="small soft">Cột Làm xong để trống với công cụ cho kết quả ngay trên màn hình (tính lương, so sánh, đếm chữ), vì không cần tải gì về.{!co && ' Chưa đếm đủ hai kỳ nên cột So kỳ trước đang để trống.'}</p>
  </div>;
}
