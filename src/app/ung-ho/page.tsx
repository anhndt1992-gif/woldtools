import type { Metadata } from 'next';
import QRCode from 'qrcode';
import { CopyBtn } from '@/components/bits';
import { Crumb } from '@/components/Rows';
import { PAY } from '@/lib/site';
export const metadata: Metadata = { title: 'Ủng hộ WoldTools', description: 'Ủng hộ tiền duy trì máy chủ cho WoldTools qua VietQR.', alternates: { canonical: '/ung-ho' } };
export default async function Page() {
  const qr = await QRCode.toDataURL(PAY.qr, { errorCorrectionLevel: 'M', margin: 4, width: 900 });
  return <div className="wrap"><Crumb items={[['Trang chủ', '/'], ['Ủng hộ']]} /><div className="two payp"><div className="prose"><h1>Ủng hộ WoldTools</h1><p style={{ marginTop: 12 }}>WoldTools miễn phí và không giới hạn lượt dùng. Nếu web giúp được việc cho bạn, bạn có thể ủng hộ một khoản tuỳ ý để trả tiền duy trì và làm thêm công cụ mới.</p><h2>Cách chuyển</h2><ol className="how"><li>Mở app ngân hàng hoặc ví điện tử, chọn quét mã QR.</li><li>Quét mã bên cạnh, hoặc tải ảnh mã về rồi chọn từ thư viện ảnh.</li><li>Kiểm tên người nhận, nhập số tiền tuỳ ý và xác nhận.</li></ol><p>Không ủng hộ thì bạn vẫn dùng đủ mọi công cụ như bình thường. Cảm ơn bạn.</p></div>
    <div className="paycard"><img className="qr" src={qr} width={900} height={900} alt="Mã VietQR ủng hộ WoldTools" /><ul className="lines"><li><span>Ngân hàng</span><span>{PAY.bank}</span></li><li><span>Số tài khoản</span><span className="b">{PAY.account}</span></li><li><span>Người nhận</span><span className="b">{PAY.name}</span></li></ul><div className="bar"><a className="btn sm" href={qr} download="ung-ho-woldtools.png">Tải ảnh mã</a><CopyBtn text={PAY.account} label="Chép số tài khoản" /></div></div></div></div>;
}
