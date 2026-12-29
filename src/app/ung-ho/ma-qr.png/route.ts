import QRCode from 'qrcode';
import { PAY } from '@/lib/site';
export const dynamic = 'force-static';
/** Ảnh mã nhận ủng hộ, dựng sẵn từ đúng nội dung mã do ngân hàng cấp */
export async function GET() { const b = await QRCode.toBuffer(PAY.qr, { errorCorrectionLevel: 'M', margin: 4, width: 900 }); return new Response(new Uint8Array(b), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' } }); }
