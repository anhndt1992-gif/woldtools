import Link from 'next/link';
import { ToolCards } from '@/components/The';
import { HOT } from '@/tools/registry';
export default function NotFound() { return <div className="wrap" style={{ paddingTop: 34 }}><h1>Không có trang này</h1><p className="soft" style={{ margin: '6px 0 20px', maxWidth: '62ch' }}>Địa chỉ có thể đã đổi hoặc gõ nhầm. Gõ tên việc cần làm vào ô tìm ở đầu trang, hoặc chọn một công cụ hay dùng bên dưới.</p><ToolCards list={HOT.slice(0, 6).map((t) => t.slug)} /><p style={{ marginTop: 18 }}><Link href="/" prefetch={false} className="btn alt">Về trang chủ</Link></p></div>; }
