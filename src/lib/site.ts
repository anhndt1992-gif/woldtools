export const SITE = { name: 'WoldTools', url: (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://woldtools.vercel.app').replace(/\/$/, ''), desc: 'Công cụ văn phòng tiếng Việt: PDF, Word, Excel, lương, thuế, scan, ảnh thẻ, VietQR. Miễn phí, xử lý ngay trên máy bạn.' };
/** Mã nhận tiền ủng hộ. Giữ nguyên nội dung mã gốc do ngân hàng cấp, không tự ghép lại. */
export const PAY = { qr: '00020101021138570010A000000727012700069704220113VQRQACBQL90720208QRIBFTTA53037045802VN62150107NPS686908006304DEAA', bank: 'MB (Ngân hàng Quân đội)', account: '1010169862008', name: 'NGUYEN DINH TUAN ANH' };
