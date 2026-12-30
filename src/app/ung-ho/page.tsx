import type { Metadata } from 'next';
import { CopyBtn } from '@/components/bits';
import { Crumb } from '@/components/Rows';
import { PAY } from '@/lib/site';
export const metadata: Metadata = { title: 'Ủng hộ WoldTools', description: 'Ủng hộ tiền duy trì máy chủ cho WoldTools qua VietQR.', alternates: { canonical: '/ung-ho' } };
const MA = '/ung-ho/ma-qr.png';
export default function Page() {
  return <div className="wrap"><Crumb items={[['Trang chủ', '/'], ['Ủng hộ']]} /><div className="two payp"><div className="prose"><h1>Mời WoldTools ly cà phê</h1><p style={{ marginTop: 12 }}>Hơn một trăm công cụ trên WoldTools dùng miễn phí, không giới hạn lượt, cũng không gắn quảng cáo. Nếu web đỡ việc cho bạn, bạn có thể mời một ly cà phê, bao nhiêu cũng được. Tiền dùng để trả phí duy trì web và làm thêm công cụ mới.</p><h2>Cách chuyển</h2><ol className="how"><li>Đang dùng điện thoại: bấm Tải ảnh mã QR, mở app ngân hàng, chọn quét mã rồi lấy ảnh vừa tải từ thư viện.</li><li>Đang dùng máy tính: mở app ngân hàng trên điện thoại rồi quét mã trên màn hình.</li><li>Kiểm tên người nhận, nhập số tiền tuỳ ý và xác nhận.</li></ol><p>Không ủng hộ thì bạn vẫn dùng đủ mọi công cụ như bình thường. Gửi web cho đồng nghiệp cũng là một cách giúp WoldTools. Cảm ơn bạn.</p></div>
    <div className="paycard"><img className="qr" src={MA} width={900} height={900} alt="Mã VietQR ủng hộ WoldTools" /><ul className="lines"><li><span>Ngân hàng</span><span>{PAY.bank}</span></li><li><span>Số tài khoản</span><span className="b">{PAY.account}</span></li><li><span>Người nhận</span><span className="b">{PAY.name}</span></li></ul><div className="bar"><a className="btn sm" href={MA} download="ung-ho-woldtools.png">Tải ảnh mã QR</a><CopyBtn text={PAY.account} label="Chép số tài khoản" /></div></div></div></div>;
}
