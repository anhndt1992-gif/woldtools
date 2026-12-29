import Link from 'next/link';
import { O } from '@/components/BT';
import { DV } from '@/lib/dich-vu';
/** Lối sang trang nhờ làm file, đặt ở trang chủ và các trang Excel */
export const NhoLam = ({ ten = 'Cần một file Excel làm riêng?', loi = 'Nhờ làm file mới hoặc sửa file đang lỗi theo đúng cách công ty bạn làm.', loai }: { ten?: string; loi?: string; loai?: string }) => <section className="nho-lam"><O id="pdf-sang-excel" /><div><h2>{ten}</h2><p>{loi} <b className="b">Có phí, báo giá trước.</b></p></div><Link className="btn" href={loai ? `${DV.duong}?loai=${loai}#phieu` : DV.duong} prefetch={false}>Nhờ làm file</Link></section>;
