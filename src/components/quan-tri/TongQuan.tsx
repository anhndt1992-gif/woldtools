'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { search } from '@/lib/search';
import { boMayNay } from '@/lib/so-lieu';
import { BT } from '../BT';
import { BieuCot, Khoi, Thanh } from './BieuDo';
import { bangCongCu, gioDong, hayLoi, nenDeY, nhom, so, theoNgay, tomTat, tongKy, tuKhoa, type SoLieu, type SoSanh } from './phan-tich';
export const SS = ({ s }: { s: SoSanh }) => <span className="ss">{s.huong && <BT id={s.huong === 'tang' ? 'u-tang' : 'u-giam'} />}{s.chu}</span>;
export default function TongQuan({ d, sang, phieu }: { d: SoLieu; sang: (tab: string) => void; /** phiếu làm file Excel chưa trả lời */ phieu: number }) {
  const t = tongKy(d), l = bangCongCu(d), n = nenDeY(d, (q) => search(q, 1).length > 0), dung = l.filter((x) => x.so).slice(0, 6), loi = hayLoi(d).slice(0, 6), itLoi = l.reduce((a, x) => a + x.loi, 0), tim = tuKhoa(d), nguon = nhom(d, 'nguon'), cp = new Map(nhom(d, 'ca_phe').map((x) => [x.k, x.so])), app = new Map(nhom(d, 'cai_app').map((x) => [x.k, x.so])), luot = theoNgay(d, 1), khach = theoNgay(d, 2), chuaDem = !d.dau.so, tuan = d.ky > 31;
  const [bo, setBo] = useState(true); useEffect(() => setBo(boMayNay()), []); const them = (tab: string) => <button type="button" className="link small" onClick={() => sang(tab)}>Xem hết</button>;
  return <div className="qt">
    <p className="tom">{tomTat(d)}</p>
    <div className="oso">
      <div className="nay"><h3>Hôm nay</h3><dl><div><dd>{chuaDem ? '0' : so(t.nay.khach)}</dd><dt>người vào web</dt></div><div><dd>{so(t.nay.mo)}</dd><dt>lượt dùng hôm nay</dt></div></dl><p>Hôm qua cả ngày: {chuaDem || d.dau.so === d.hom_nay ? 'chưa đếm khách' : `${so(t.qua.khach)} người`}, {so(t.qua.mo)} lượt dùng</p></div>
      <div><span>Khách ghé web</span><b>{chuaDem ? 'Chưa có' : so(t.khach)}</b>{chuaDem ? <span className="ss">chưa ghi được khách nào</span> : <SS s={t.ssKhach} />}</div>
      <div><span>Lượt mở công cụ</span><b>{so(t.luot)}</b><SS s={t.ssLuot} /></div>
      <div><span>Làm xong việc</span><b>{t.tyLe === null ? 'Chưa đủ số' : `${t.tyLe}%`}</b><span className="ss">{t.tyLe === null ? 'cần từ 20 lượt mở' : `${so(t.xong)} trong ${so(t.mo)} lượt`}</span></div>
      <div><span>Tài khoản mới</span><b>{so(t.tk)}</b><span className="ss">tất cả {so(d.tong.tai_khoan)}</span></div>
    </div>
    <section className="deY"><h2>Nên để ý</h2>
      {(n.l.length > 0 || phieu > 0) && <ul>{phieu > 0 && <li className="gap"><span className="o"><BT id="pdf-sang-excel" /></span><div><b><span className="sr">Cần làm sớm: </span>{phieu} phiếu làm file Excel chưa trả lời</b><p>Khách đang chờ báo giá. Mở phiếu để nhắn Zalo với câu soạn sẵn.</p></div><button type="button" className="btn alt sm" onClick={() => sang('excel')}>Mở phiếu</button></li>}{n.l.slice(0, 7).map((x) => <li key={x.ma} className={x.muc}><span className="o"><BT id={x.bt} /></span><div><b>{x.muc === 'gap' && <span className="sr">Cần làm sớm: </span>}{x.chu}</b><p>{x.lam}</p></div>{x.nut && (x.nut[1][0] === '#' ? <button type="button" className="btn alt sm" onClick={() => sang(x.nut![1].slice(1))}>{x.nut[0]}</button> : <Link className="btn alt sm" href={x.nut[1]} prefetch={false}>{x.nut[0]}</Link>)}</li>)}</ul>}
      {n.thieu ? <p className="soft">{t.luot ? `Kỳ này mới có ${so(t.luot)} lượt mở công cụ.` : 'Kỳ này chưa có lượt mở công cụ nào.'} Phải từ 100 lượt trở lên thì nhận xét mới đáng tin, nên tạm thời chưa đưa ra lời khuyên nào từ số liệu.</p> : !n.l.length && !phieu && <p className="soft">Không có gì bất thường trong kỳ này.</p>}
    </section>
    <div className="hai-bdo">
      {luot.length ? <BieuCot ten={`Lượt dùng công cụ mỗi ${tuan ? 'tuần' : 'ngày'}`} donVi="lượt" o={luot} dong={tuan ? 'Tuần' : 'Ngày'} /> : <Khoi ten={`Lượt dùng công cụ mỗi ${tuan ? 'tuần' : 'ngày'}`} trong="Chưa có lượt nào. Có người mở công cụ thì biểu đồ sẽ hiện ở đây." />}
      {khach.length ? <BieuCot ten={`Khách vào web mỗi ${tuan ? 'tuần' : 'ngày'}`} donVi="khách" o={khach} dong={tuan ? 'Tuần' : 'Ngày'} /> : <Khoi ten={`Khách vào web mỗi ${tuan ? 'tuần' : 'ngày'}`} trong="Chưa đếm được khách nào." />}
    </div>
    <div className="luoi-khoi">
      <Khoi ten="Dùng nhiều nhất" nut={them('cong-cu')} trong={!dung.length && 'Chưa có công cụ nào được mở trong kỳ này.'}><Thanh l={dung.map((x) => ({ k: x.t.slug, ten: <Link href={`/cong-cu/${x.t.slug}`} prefetch={false}>{x.t.name}</Link>, so: x.so }))} /></Khoi>
      <Khoi ten="Hay báo lỗi" nut={them('cong-cu')} trong={!loi.length && (itLoi ? `Có ${so(itLoi)} lượt báo lỗi, nhưng chưa công cụ nào đủ 20 lượt mở để xếp hạng.` : 'Chưa công cụ nào báo lỗi trong kỳ này.')}><Thanh l={loi.map((x) => ({ k: x.t.slug, ten: <Link href={`/cong-cu/${x.t.slug}`} prefetch={false}>{x.t.name}</Link>, so: x.loi / x.mo, chu: `${Math.max(1, Math.round((x.loi / x.mo) * 100))}%`, phu: `${so(x.loi)} trong ${so(x.mo)} lượt` }))} /></Khoi>
      <Khoi ten="Tìm không ra" nut={them('nguoi-dung')} trong={!tim.length && 'Chưa có từ khoá nào bị tìm hụt.'}><Thanh l={tim} max={6} /></Khoi>
      <Khoi ten="Khách tới từ đâu" nut={them('nguoi-dung')} trong={!nguon.length && 'Chưa đếm được nguồn nào.'}><Thanh l={nguon} phan max={6} /></Khoi>
      <Khoi ten="Giờ đông khách" nut={them('nguoi-dung')}><p className={gioDong(d) ? '' : 'soft'}>{gioDong(d) || 'Cần từ 50 lượt mở mới biết được giờ nào đông.'}</p></Khoi>
      <Khoi ten="Mời cà phê, cài app"><dl className="so2"><div><dt>Mở bảng mời cà phê</dt><dd>{so(cp.get('mo') ?? 0)}</dd></div><div><dt>Chép số hoặc tải mã</dt><dd>{so((cp.get('chep') ?? 0) + (cp.get('tai_ma') ?? 0))}</dd></div><div><dt>Bấm cài app</dt><dd>{so(app.get('bam') ?? 0)}</dd></div><div><dt>Cài xong</dt><dd>{so(app.get('xong') ?? 0)}</dd></div></dl></Khoi>
    </div>
    <details className="cach"><summary>Số này đếm thế nào</summary><ul>
      <li>Khách tính theo từng ngày: một người vào 3 ngày thì tính 3 lượt. Dùng hai máy thì tính là hai người.</li>
      <li>Mỗi lần mở web, một công cụ chỉ tính một lượt dù mở lại nhiều lần. Làm xong nghĩa là đã tải, in hoặc chép kết quả.</li>
      <li>So với kỳ trước chỉ tính những ngày đã trọn, không tính hôm nay.</li>
      <li>Ai bật Không theo dõi trong trình duyệt thì không được đếm, nên số thật nhỉnh hơn một chút.</li>
      <li>Đang giữ {so(d.tong.muc)} mục sổ tay của mọi tài khoản, dữ liệu dùng {so(d.tong.mb)} trên 500 MB.</li></ul>
      <label className="chk"><input type="checkbox" checked={bo} onChange={(e) => setBo(boMayNay(e.target.checked))} /><span>Không tính máy này vào số liệu</span></label></details>
  </div>;
}
