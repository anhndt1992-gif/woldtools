'use client';
import { search } from '@/lib/search';
import { BieuCot, Khoi, Thanh } from './BieuDo';
import { gioDong, nhom, so, TEN, theoGio, theoThu, thuDong, tuKhoa, type SoLieu } from './phan-tich';
export default function NguoiDung({ d }: { d: SoLieu }) {
  const tim = tuKhoa(d), gio = theoGio(d), thu = theoThu(d), n = (l: string, k: string) => nhom(d, l).find((x) => x.k === k)?.so ?? 0, tb = (l: string) => { const x = nhom(d, l), t = x.reduce((a, y) => a + y.so, 0); return t >= 50 ? `${Math.round((x[0].so / t) * 100)}% là ${TEN[x[0].k].toLowerCase()}.` : ''; };
  const pheu = (l: [string, number][]) => <dl className="so2">{l.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{so(b)}</dd></div>)}</dl>;
  return <div className="qt">{!d.dau.so && <p className="msg">Chưa đếm được khách nào. Số sẽ hiện khi có người vào web kể từ lúc phần đếm được bật.</p>}
    <div className="luoi-khoi">
      <Khoi ten="Khách mới hay quay lại" trong={!nhom(d, 'khach').length && 'Chưa có số.'}><Thanh l={nhom(d, 'khach')} phan /><p className="small soft">{tb('khach')}</p></Khoi>
      <Khoi ten="Dùng máy gì" trong={!nhom(d, 'may').length && 'Chưa có số.'}><Thanh l={nhom(d, 'may')} phan /><p className="small soft">{tb('may')}</p></Khoi>
      <Khoi ten="Khách tới từ đâu" trong={!nhom(d, 'nguon').length && 'Chưa có số.'}><Thanh l={nhom(d, 'nguon')} phan max={9} /><p className="small soft">Vào thẳng là gõ địa chỉ, mở từ dấu trang hoặc từ app đã cài.</p></Khoi>
    </div>
    <div className="hai-bdo">
      {gio.length ? <BieuCot ten="Giờ mở công cụ" donVi="lượt" o={gio} ghi={gioDong(d)} dong="Giờ" /> : <Khoi ten="Giờ mở công cụ" trong="Chưa có số." />}
      {thu.length ? <BieuCot ten="Lượt dùng theo thứ, trung bình mỗi ngày" donVi="lượt" o={thu} ghi={thuDong(d)} dong="Thứ" /> : <Khoi ten="Lượt dùng theo thứ" trong="Cần ít nhất một ngày đã trọn mới có số." />}
    </div>
    <Khoi ten="Từ khoá tìm không ra" trong={!tim.length && 'Chưa có từ khoá nào bị tìm hụt trong kỳ này.'}><p className="small soft" style={{ marginBottom: 10 }}>Khách gõ vào ô tìm mà không ra công cụ nào. Đây là gợi ý tốt nhất để biết nên làm thêm gì.</p>
      <div className="scroll"><table className="t"><thead><tr><th>Từ khoá</th><th className="r">Lượt tìm</th><th>Bây giờ</th></tr></thead><tbody>{tim.slice(0, 50).map((x) => { const r = search(x.k, 1)[0]; return <tr key={x.k}><td>{x.k}</td><td className="r">{so(x.so)}</td><td>{r ? `Đã ra: ${r.name}` : 'Vẫn chưa có'}</td></tr>; })}</tbody></table></div></Khoi>
    <div className="luoi-khoi hai">
      <Khoi ten="Mời cà phê">{pheu([['Mở bảng mã QR', n('ca_phe', 'mo')], ['Chép số tài khoản', n('ca_phe', 'chep')], ['Tải ảnh mã QR', n('ca_phe', 'tai_ma')]])}<p className="small soft">Web không biết ai đã chuyển tiền, xem trong app ngân hàng.</p></Khoi>
      <Khoi ten="Cài app">{pheu([['Bấm nút cài', n('cai_app', 'bam')], ['Cài xong', n('cai_app', 'xong')]])}<p className="small soft">iPhone không báo lại khi cài xong nên số này thấp hơn thực tế.</p></Khoi>
    </div></div>;
}
