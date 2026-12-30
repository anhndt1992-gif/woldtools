'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { DV } from '@/lib/dv';
import { copy } from '@/lib/file';
import { PAY } from '@/lib/site';
import { ghi, vaoWeb } from '@/lib/so-lieu';
import { BT } from './BT';
const MA = '/ung-ho/ma-qr.png';
/** Nút mời cà phê ở góc màn hình, bấm vào hiện mã QR */
export default function CaPhe() {
  const d = useRef<HTMLDialogElement>(null), p = usePathname(), an = p === '/ung-ho' || p === DV.duong || p.startsWith('/quan-tri'), [gon, setGon] = useState(false), [che, setChe] = useState(false);
  useEffect(() => { vaoWeb(); }, []); // nút này có mặt ở mọi trang nên đếm khách ở đây
  useEffect(() => { const f = () => { if (!d.current?.open) { d.current?.showModal(); ghi('ca_phe', 'mo'); } }; addEventListener('wt-ca-phe', f); return () => removeEventListener('wt-ca-phe', f); }, []);
  useEffect(() => { d.current?.close(); }, [p]);
  // Cuộn xuống thì thu còn biểu tượng cho đỡ che chữ; thấy lời mời trong trang hoặc chân trang thì ẩn hẳn
  useEffect(() => { const f = () => setGon(scrollY > 160), thay = new Set<Element>(), o = new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) thay.add(x.target); else thay.delete(x.target); setChe(thay.size > 0); }); f(); setChe(false); document.querySelectorAll('.camon, .foot').forEach((e) => o.observe(e)); addEventListener('scroll', f, { passive: true }); return () => { o.disconnect(); removeEventListener('scroll', f); }; }, [p]);
  return <>{!an && !che && <button type="button" className={`cafe ${gon ? 'gon' : ''}`} onClick={() => dispatchEvent(new Event('wt-ca-phe'))}><BT id="u-ca-phe" /><span>Mời cà phê</span></button>}
    <dialog ref={d} className="qrcafe" aria-labelledby="ca-phe" onClick={(e) => { if (e.target === d.current) d.current?.close(); }}><div>
      <div className="dau"><div><h2 id="ca-phe">Mời mình một ly cà phê</h2><p className="soft" style={{ marginTop: 5 }}>Hơn một trăm công cụ ở đây dùng miễn phí, không giới hạn lượt. Nếu web giúp được việc cho bạn, một ly cà phê sẽ giúp mình trả tiền máy chủ và làm thêm công cụ.</p></div><button type="button" className="icon" aria-label="Đóng" onClick={() => d.current?.close()}><BT id="u-dong" /></button></div>
      <div className="ma"><img src={MA} width={900} height={900} loading="lazy" alt="Mã VietQR ủng hộ WoldTools" /><span>Mở app ngân hàng, quét mã, nhập số tiền tuỳ bạn</span></div>
      <dl><dt>Ngân hàng</dt><dd>{PAY.bank}</dd><dt>Số tài khoản</dt><dd className="num">{PAY.account}</dd><dt>Người nhận</dt><dd>{PAY.name}</dd></dl>
      <div className="bar"><button type="button" className="btn" onClick={() => { copy(PAY.account); ghi('ca_phe', 'chep'); }}><BT id="u-chep" />Chép số TK</button><a className="btn alt" href={MA} download="moi-ca-phe-woldtools.png" onClick={() => ghi('ca_phe', 'tai_ma')}><BT id="u-tai" />Tải ảnh mã QR</a></div>
      <p className="small soft">Đang dùng điện thoại? Tải ảnh mã về, mở app ngân hàng, chọn quét mã rồi lấy ảnh từ thư viện.</p>
    </div></dialog></>;
}
/** Nút đặt trong trang, mở cùng bảng mã QR */
export const MoiCaPhe = ({ className = 'btn vang' }: { className?: string }) => <button type="button" className={className} onClick={() => dispatchEvent(new Event('wt-ca-phe'))}><BT id="u-ca-phe" />Mời cà phê</button>;
