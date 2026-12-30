'use client';
import { useMemo, useState } from 'react';
import { canY, gopDuAn, ngayVN, type DuAn, type KQ } from '@/lib/gantt';
import { nganh } from '@/lib/gantt-mau';
import { Seg } from '@/tools/ui';
import { BT } from '../BT';
import { pt, Thanh, TinhTrang } from './chung';
import SoDo, { PHONG, phongDau, type Phong } from './SoDo';
export type MucDA = { id: string; d: DuAn; k: KQ };
type P = { ds: MucDA[]; sua: boolean; mo: (id: string) => void; taoMoi: () => void; tai: () => void; google: () => void };
/** Mọi dự án của công ty trên một màn: cái nào trễ thấy ngay */
export default function TongQuan({ ds, sua, mo, taoMoi, tai, google }: P) {
  const g = useMemo(() => gopDuAn(ds), [ds]), [kieu, setKieu] = useState<Phong>(() => phongDau(g.k.kt - g.k.bd + 1)), rong = useMemo(() => new Set<string>(), []), tre = ds.filter((x) => x.k.tt === 'tre' || x.k.tt === 'co-tre').length, cham = ds.filter((x) => x.k.tt === 'cham').length, xong = ds.filter((x) => x.k.tt === 'xong').length;
  return <div className="stack gt-tq"><div className="gt-tren"><div><h2>Các dự án</h2><p className="soft">{[`${ds.length} dự án`, tre && `${tre} đang trễ`, cham && `${cham} đang chậm`, xong && `${xong} đã xong`].filter(Boolean).join(', ')}</p></div><div className="bar">{sua && <button type="button" className="btn" onClick={taoMoi}><BT id="u-them" />Tạo dự án mới</button>}<button type="button" className="btn alt" onClick={tai}><BT id="u-tai" />Tải Excel</button>{sua && <button type="button" className="btn alt" onClick={google}><BT id="u-dam-may" />Xem cách đưa lên Google</button>}</div></div>
    {ds.length > 1 && <><div className="gt-cong"><Seg label="Mức phóng" value={kieu} set={setKieu} items={PHONG} /></div><SoDo d={g.d} k={g.k} kieu={kieu} to="tt" noi={false} gang={false} chon="" setChon={mo} gap={rong} lat={() => {}} nhan="Sơ đồ mọi dự án" cotTen="Dự án" /></>}
    <ul className="gt-ds">{ds.map(({ id, d, k }) => { const y = canY(k), n = y.tre.length, c = y.cham.length; return <li key={id}><button type="button" onClick={() => mo(id)}><span className="o"><BT id={nganh(d.nganh).bt} /></span><span className="t"><b>{d.ten}</b><span>{[d.cty, d.ql && `Quản lý: ${d.ql}`].filter(Boolean).join(', ') || nganh(d.nganh).ten}</span></span><span className="x"><span>Xong {pt(k.xong)}, kế hoạch {pt(k.kh)}</span><Thanh xong={k.xong} kh={k.kh} /></span><span className="k"><span>{k.tt === 'xong' ? 'Kết thúc' : 'Dự kiến xong'} {ngayVN(k.db)}</span><span className="soft">{n || c ? [n && `${n} việc trễ`, c && `${c} việc chậm`].filter(Boolean).join(', ') : 'Không có việc trễ'}</span></span><TinhTrang tt={k.tt} /></button></li>; })}</ul></div>;
}
