'use client';
import { copy } from '@/lib/file';
import { baoCao, canY, ngayVN, type Dong, type DuAn, type KQ } from '@/lib/gantt';
import { BT } from '../BT';
import { pt } from './chung';
/** Việc trễ, việc chậm, việc tới hạn, ai đang ôm nhiều việc. Kèm lời báo cáo dán được vào nhóm Zalo */
export default function CanY({ d, k, toi }: { d: DuAn; k: KQ; toi: (id: string) => void }) {
  const y = canY(k), cot = d.cot.toLowerCase(), bc = baoCao(d, k, y);
  const nhom = (ten: string, l: Dong[], f: (r: Dong) => string, kieu = '') => !!l.length && <section className={kieu}><h3>{ten} <span className="num">({l.length})</span></h3><ul>{l.map((r) => <li key={r.v.id}><button type="button" className="link" onClick={() => toi(r.v.id)}>{r.ma} {r.v.ten}</button><span className="small soft">{r.v.nguoi || `Chưa có ${cot}`}. {f(r)}</span></li>)}</ul></section>;
  const het = !y.tre.length && !y.cham.length && !y.toi.length && !y.chong.length && !y.chuaAi.length;
  return <div className="gt-y"><div className="gt-cot">{het && <p className="soft">Không có việc nào trễ, chậm hay sắp tới hạn trong 7 ngày tới.</p>}
    {nhom('Trễ hạn', y.tre, (r) => `Hạn ${ngayVN(r.kt)}, trễ ${k.nay - r.kt} ngày, mới xong ${r.xong}%.`, 'gt-do')}{nhom('Đang chậm', y.cham, (r) => `Mới xong ${r.xong}%, đáng lẽ phải ${pt(r.kh)}. Hạn ${ngayVN(r.kt)}.`, 'gt-vang')}{nhom('Tới hạn trong 7 ngày', y.toi, (r) => `Hạn ${ngayVN(r.kt)}, đã xong ${r.xong}%.`)}
    {!!y.chong.length && <section><h3>Đang ôm nhiều việc cùng lúc</h3><ul>{y.chong.map((c) => <li key={c.nguoi}><b className="b">{c.nguoi}</b><span className="small soft">{c.viec.length} việc cùng lúc{c.tu === c.den ? ` ngày ${ngayVN(c.tu)}` : ` từ ${ngayVN(c.tu)} tới ${ngayVN(c.den)}`}: {c.viec.map((r) => r.v.ten).join(', ')}.</span></li>)}</ul></section>}
    {nhom(`Chưa có ${cot}`, y.chuaAi, (r) => `Bắt đầu ${ngayVN(r.bd)}.`)}</div>
    <div className="bao-cao"><h3>Báo cáo để gửi nhóm</h3><pre>{bc}</pre><button type="button" className="btn" onClick={() => copy(bc)}><BT id="u-chep" />Chép báo cáo</button></div></div>;
}
