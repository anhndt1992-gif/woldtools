'use client';
import { useMemo, useState } from 'react';
import { today } from '@/lib/dates';
import { xep, type DuAn } from '@/lib/gantt';
import { mauDangChay, NGANH } from '@/lib/gantt-mau';
import { BT } from '../BT';
import SoDo, { phongDau } from './SoDo';
/** Sơ đồ chỉ để xem, tự chọn mức phóng vừa với độ dài */
export function HinhMau({ d, nhan }: { d: DuAn; nhan: string }) {
  const nay = today(), k = useMemo(() => xep(d, nay), [d, nay]), [kieu] = useState(() => phongDau(k.kt - k.bd + 1)), [chon, setChon] = useState(''), [gap, setGap] = useState<Set<string>>(new Set());
  return <SoDo d={d} k={k} kieu={kieu} to="gd" noi gang={false} chon={chon} setChon={setChon} gap={gap} lat={(id) => setGap((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; })} nhan={nhan} />;
}
/** Dưới lời mời đăng ký: xem thử sơ đồ mẫu của từng ngành */
export default function XemTruoc() {
  const [id, setId] = useState('xay-dung'), n = NGANH.find((x) => x.id === id)!, d = useMemo(() => mauDangChay(id), [id]);
  return <section className="gt-thu"><h2>Xem thử mẫu theo ngành của bạn</h2><div className="gt-chon-nganh" role="group" aria-label="Chọn ngành">{NGANH.map((x) => <button key={x.id} type="button" aria-pressed={x.id === id} onClick={() => setId(x.id)}><BT id={x.bt} />{x.ten}</button>)}</div>
    <HinhMau key={id} d={d} nhan={`Sơ đồ mẫu ngành ${n.ten}`} /><p className="small soft">Mẫu {n.da}, đang chạy dở để dễ hình dung. Có tài khoản là sửa được từng việc, đổi ngày, tải về Excel.</p></section>;
}
