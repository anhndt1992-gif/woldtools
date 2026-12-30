import Link from 'next/link';
import { O } from '@/components/BT';
import { DV } from '@/lib/dv';
/** Lối sang trang nhờ làm file, đặt ở trang chủ và các trang Excel */
export const NhoLam = ({ ten = 'Cần file hoặc trang web làm riêng?', loi = 'Nhờ làm file Excel, sửa file đang lỗi, làm Word, PowerPoint hay trang web theo đúng việc của bạn.', loai }: { ten?: string; loi?: string; loai?: string }) => <section className="nho-lam"><O id="u-dich-vu" /><div><h2>{ten}</h2><p>{loi} <b className="b">Có phí, báo giá trước.</b></p></div><Link className="btn" href={loai ? `${DV.duong}?loai=${loai}#phieu` : DV.duong} prefetch={false}>Nhờ làm file</Link></section>;
