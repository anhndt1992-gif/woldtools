'use client';
import { useState } from 'react';
import { toast } from '@/lib/file';
import { chu, chuyen, cuoi, dem, doiBac, doiViec, maMoi, NGAY_CUOI, NGAY_SAI, ngayOn, ngayVN, noi, O_NGAY, so, thut, TOI_DA, viecMoi, type Dong, type DuAn, type KQ, type Viec } from '@/lib/gantt';
import { Icon, I } from '@/tools/ui';
import { BT } from '../BT';
import { ONhap, pt, TinhTrang } from './chung';

/** Thêm một việc ngay dưới dòng i (bỏ trống là cuối danh sách). Đứng ở giai đoạn thì việc mới nằm trong giai đoạn đó */
export function themViec(d: DuAn, k: KQ, i: number | null, ten = ''): { d: DuAn; id: string } | null {
  if (d.viec.length >= TOI_DA) { toast(`Mỗi dự án tối đa ${TOI_DA} dòng. Tách bớt sang dự án khác giúp nhé.`); return null; }
  const l = d.viec, id = maMoi(new Set(l.map((v) => v.id))), r = i === null ? null : k.dong[i], cap = r ? (r.v.cap === 0 ? 1 : r.v.cap) : l.length ? Math.max(l.at(-1)!.cap, l.some((v) => v.cap === 0) ? 1 : 0) : 0, cho = i === null ? l.length : l[i].cap === 0 ? i + 1 : cuoi(l, i), bd = r ? r.bd : k.dong.length ? k.dong.at(-1)!.bd : k.nay;
  return { id, d: { ...d, viec: [...l.slice(0, cho), viecMoi({ id, ten, cap, bd: chu(bd) }), ...l.slice(cho)] } };
}
export function themGiaiDoan(d: DuAn, k: KQ): { d: DuAn; id: string } | null {
  if (d.viec.length + 2 > TOI_DA) { toast(`Mỗi dự án tối đa ${TOI_DA} dòng.`); return null; } const co = new Set(d.viec.map((v) => v.id)), id = maMoi(co), bd = chu(k.dong.length ? k.kt + 1 : k.nay);
  return { id, d: { ...d, viec: [...d.viec, viecMoi({ id, ten: 'Giai đoạn mới', cap: 0, bd }), viecMoi({ id: maMoi(co), ten: 'Việc mới', cap: 1, bd, ngay: 3 })] } };
}
/** Xoá một dòng kèm các dòng con. Việc đang chờ dòng bị xoá thì giữ đúng ngày đang có */
export function xoaViec(d: DuAn, k: KQ, i: number): DuAn {
  const e = cuoi(d.viec, i), bo = new Set(d.viec.slice(i, e).map((v) => v.id));
  return { ...d, viec: d.viec.flatMap((v, j) => { if (bo.has(v.id)) return []; const sau = v.sau.filter((s) => !bo.has(s)); return sau.length === v.sau.length ? [v] : [sau.length ? { ...v, sau } : { ...v, sau, cho: 0, bd: chu(k.dong[j].bd) }]; }) };
}
type P = { d: DuAn; k: KQ; r: Dong; sua: boolean; luu: (d: DuAn) => void; chonViec: (id: string) => void; dong: () => void };
/** Khung sửa của việc đang chọn, nằm ngay dưới sơ đồ */
export default function SuaViec({ d, k, r, sua, luu, chonViec, dong }: P) {
  const v = r.v, [loi, setLoi] = useState(''), dat = (x: Partial<Viec>) => luu(doiViec(d, v.id, x)), nguoi = [...new Set(d.viec.map((x) => x.nguoi.trim()).filter(Boolean))], ma = new Map(k.dong.map((x) => [x.v.id, x]));
  const doiSau = (sau: string[]) => { setLoi(''); const m = noi(d, v.id, sau, sau.length ? v.cho : 0); if (typeof m === 'string') { setLoi(m); return; } luu(sau.length ? m : doiViec(m, v.id, { bd: chu(r.bd) })); };
  // Không cho chọn chính nó, việc đã chọn, và giai đoạn đang chứa nó
  const cha = new Set<string>(); for (let j = r.cha; j >= 0; j = k.dong[j].cha) cha.add(k.dong[j].v.id);
  const chonDuoc = k.dong.filter((x) => x.v.id !== v.id && !v.sau.includes(x.v.id) && !cha.has(x.v.id)), nut = (ten: string, bt: string, m: Viec[]) => <button type="button" className="icon" aria-label={ten} title={ten} disabled={m === d.viec} onClick={() => { const x = doiBac(d, k, m); if (typeof x === 'string') toast(x); else luu(x); }}><BT id={bt} /></button>;
  return <section className="gt-sua" aria-label={`Sửa ${v.ten}`}>
    <div className="gt-dh"><p><b className="num">{r.ma}</b> {r.nhom ? 'Giai đoạn' : v.ngay ? 'Việc' : 'Mốc'}, {ngayVN(r.bd)}{r.kt !== r.bd && ` tới ${ngayVN(r.kt)}`} <TinhTrang tt={r.tt} />{!!r.lech && <span className="small soft"> {r.lech > 0 ? 'Muộn' : 'Sớm'} hơn kế hoạch gốc {Math.abs(r.lech)} ngày làm việc.</span>}{!r.nhom && r.xong < 100 && <span className="small soft"> {r.tt === 'tre' ? `Đã quá hạn ${k.nay - r.kt} ngày, dự kiến xong ${ngayVN(r.db)}.` : r.db > r.kt ? `Dự kiến xong ${ngayVN(r.db)}, muộn hơn lịch.` : r.gang ? 'Trễ việc này là cả dự án trễ theo.' : `Trễ thêm ${r.du} ngày vẫn kịp.`}</span>}</p><button type="button" className="icon" aria-label="Đóng khung sửa" onClick={dong}><Icon d={I.x} /></button></div>
    <fieldset disabled={!sua}><div className="o-sua">
      <label className="fld f-ten"><span>{r.nhom ? 'Tên giai đoạn' : 'Tên việc'}</span><ONhap v={v.ten} maxLength={200} data-ten="" luu={(s) => { if (!s.trim()) return false; dat({ ten: s.trim() }); }} /></label>
      <label className="fld"><span>{d.cot}</span><ONhap v={v.nguoi} maxLength={80} list="gt-nguoi" luu={(s) => dat({ nguoi: s.trim() })} /><datalist id="gt-nguoi">{nguoi.map((n) => <option key={n} value={n} />)}</datalist></label>
      {!r.nhom && <>
        {v.sau.length ? <label className="fld f-nho"><span>Chờ thêm</span><span className="unit"><ONhap v={String(v.cho)} type="number" inputMode="numeric" min={-99} max={365} luu={(s) => { const n = Math.round(+s); if (!s || !Number.isFinite(n)) return false; dat({ cho: Math.min(365, Math.max(-99, n)) }); }} /><i>ngày</i></span></label>
          : <label className="fld f-ng"><span>Bắt đầu</span><ONhap v={chu(r.bd)} {...O_NGAY} luu={(s) => { if (!ngayOn(s)) { toast(NGAY_SAI); return false; } dat({ bd: s }); }} /></label>}
        <label className="fld f-nho"><span>Số ngày làm</span><span className="unit"><ONhap v={String(v.ngay)} type="number" inputMode="numeric" min={0} max={999} luu={(s) => { const n = Math.round(+s); if (!s || !Number.isFinite(n)) return false; dat({ ngay: Math.min(999, Math.max(0, n)) }); }} /><i>ngày</i></span></label>
        {!!v.ngay && <label className="fld f-ng"><span>Kết thúc</span><ONhap v={chu(r.kt)} type="date" min={chu(r.bd)} max={NGAY_CUOI} luu={(s) => { if (!ngayOn(s)) { toast(NGAY_SAI); return false; } if (so(s) < r.bd) { toast('Ngày kết thúc phải từ ngày bắt đầu trở đi.'); return false; } const n = Math.min(999, Math.max(1, dem(k.c, r.bd, so(s)))); if (n === v.ngay) { toast(`Ngày đó công ty nghỉ, việc vẫn xong ngày ${ngayVN(r.kt)}.`); return false; } dat({ ngay: n }); }} /></label>}
        <div className="fld f-xong"><span id="gt-lx">Đã xong</span><span className="bar"><span className="seg" role="group" aria-labelledby="gt-lx">{[0, 25, 50, 75, 100].map((n) => <button key={n} type="button" aria-pressed={v.xong === n} onClick={() => dat({ xong: n })}>{n}%</button>)}</span><ONhap v={String(v.xong)} type="number" inputMode="numeric" min={0} max={100} aria-label="Phần trăm đã xong" className="inp f-so" luu={(s) => { const n = Math.round(+s); if (!s || !Number.isFinite(n)) return false; dat({ xong: Math.min(100, Math.max(0, n)) }); }} /></span></div>
        <div className="fld f-sau"><span id="gt-ls">Chỉ làm được sau khi xong</span><span className="bar">{v.sau.map((s) => { const x = ma.get(s); return x && <button key={s} type="button" className="the-sau" aria-label={`Bỏ, không chờ việc ${x.v.ten} nữa`} onClick={() => doiSau(v.sau.filter((y) => y !== s))}><b className="num">{x.ma}</b> {x.v.ten}<Icon d={I.x} /></button>; })}
          <select className="inp" aria-labelledby="gt-ls" value="" onChange={(e) => e.target.value && doiSau([...v.sau, e.target.value])}><option value="">{v.sau.length ? 'Thêm việc nữa' : 'Không chờ việc nào'}</option>{chonDuoc.map((x) => <option key={x.v.id} value={x.v.id}>{`${x.ma} ${x.v.ten}`.slice(0, 70)}</option>)}</select></span>{loi && <span className="hint f-loi" role="alert">{loi}</span>}</div>
      </>}
      <label className="fld f-ghi"><span>Ghi chú</span><ONhap v={v.ghi} maxLength={500} luu={(s) => dat({ ghi: s.trim() })} /></label></div>
      {sua && <div className="bar"><button type="button" className="btn alt sm" onClick={() => { const x = themViec(d, k, r.i, 'Việc mới'); if (x) { luu(x.d); chonViec(x.id); } }}><BT id="u-them" />Thêm việc dưới dòng này</button>{nut('Đưa lên trên', 'u-mui-len', chuyen(d.viec, r.i, true))}{nut('Đưa xuống dưới', 'u-mui-xuong', chuyen(d.viec, r.i, false))}{nut('Thụt vào, thành việc con', 'u-thut', thut(d.viec, r.i, 1))}{nut('Đưa ra một cấp', 'u-dua-ra', thut(d.viec, r.i, -1))}
        <button type="button" className="btn red sm" onClick={() => { const m = xoaViec(d, k, r.i), bo = d.viec.length - m.viec.length; luu(m); dong(); toast(bo > 1 ? `Đã xoá giai đoạn và ${bo - 1} việc bên trong` : 'Đã xoá việc', ['Lấy lại', () => dispatchEvent(new Event('gt-hoan-tac'))]); }}><BT id="u-thung-rac" />Xoá</button>{r.nhom && <span className="small soft">Đã xong {pt(r.xong)}, tính từ các việc bên trong.</span>}</div>}</fieldset></section>;
}
