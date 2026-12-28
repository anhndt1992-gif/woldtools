import Link from 'next/link';
import Find from '@/components/Find';
export default function NotFound() { return <div className="wrap" style={{ padding: '60px 20px 80px', maxWidth: 760 }}><h1>Không có trang này</h1><p className="soft" style={{ margin: '8px 0 20px' }}>Địa chỉ có thể đã gõ nhầm hoặc trang đã đổi tên. Bạn tìm việc cần làm ở đây:</p><Find big /><p style={{ marginTop: 18 }}><Link href="/" prefetch={false}>Về trang chủ</Link></p></div>; }
