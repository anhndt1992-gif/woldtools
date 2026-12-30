import { diffDays } from './dates';

/* Dịch vụ làm file, làm web theo yêu cầu. Loại việc, câu hỏi, trạng thái, câu nhắn khách đều nằm ở đây;
   trang khách và trang quản trị cùng đọc một chỗ nên sửa một lần là khớp cả hai.
   Chưa ghi giá, thời gian báo giá, số lần sửa miễn phí: khi nào chủ web chốt thì thêm vào HOI_DAP. */

export { DV } from './dv';

/** Ba nhóm việc trong phiếu, theo thứ tự hiện ra */
export const NHOM_VIEC = [['moi', 'Làm file Excel mới'], ['khac', 'Làm web, Word, PowerPoint'], ['sua', 'Sửa file Excel đang có']] as const;
export type LoaiViec = { id: string; nhom: (typeof NHOM_VIEC)[number][0]; ten: string; /** đọc nối sau chữ "nhờ" hoặc "Việc:" trong tin nhắn */ cau: string; /** việc đầu tiên nhờ khách thử khi nhận bản dùng thử */ thu: string; bt: string; /** điều cần biết mới báo giá được */ hoi: string[]; /** công cụ, mẫu miễn phí có thể đã đủ dùng */ san?: string[] };
export const LOAI_VIEC: LoaiViec[] = [
  { id: 'cham-cong-luong', nhom: 'moi', ten: 'Chấm công, tính lương', cau: 'làm file chấm công, tính lương', thu: 'Nhập lại số của một tháng đã làm tay rồi so kết quả.', bt: 'luong-ngay-cong', hoi: ['Số nhân viên', 'Lương tính theo ngày công, giờ hay sản phẩm', 'Có tăng ca, phụ cấp, tạm ứng, bảo hiểm, thuế không', 'Cuối tháng cần in hoặc gửi gì'], san: ['/mau/bang-luong', '/mau/bang-cham-cong'] },
  { id: 'kho', nhom: 'moi', ten: 'Nhập, xuất, tồn kho', cau: 'làm file nhập, xuất, tồn kho', thu: 'Nhập lại phiếu của một tháng đã có sổ rồi so tồn cuối tháng.', bt: 'giai-nen', hoi: ['Khoảng bao nhiêu mã hàng', 'Mỗi ngày bao nhiêu phiếu nhập, xuất', 'Có mấy kho', 'Cần cảnh báo hay báo cáo gì'], san: ['/mau/nhap-xuat-ton'] },
  { id: 'cong-no', nhom: 'moi', ten: 'Công nợ, thu chi', cau: 'làm file công nợ, thu chi', thu: 'Nhập lại số của một tháng đã đối chiếu rồi so số còn nợ.', bt: 'phieu-thu-chi', hoi: ['Bao nhiêu khách, bao nhiêu nhà cung cấp', 'Theo dõi hạn trả theo từng hoá đơn hay theo tháng', 'Có cần in bản đối chiếu gửi khách không', 'Báo cáo nào cần xem'], san: ['/mau/theo-doi-cong-no', '/mau/so-thu-chi'] },
  { id: 'bao-gia', nhom: 'moi', ten: 'Báo giá, đơn hàng', cau: 'làm file báo giá, đơn hàng', thu: 'Làm lại một báo giá cũ rồi so từng số tiền.', bt: 'bao-gia', hoi: ['Khoảng bao nhiêu mặt hàng, giá có hay đổi không', 'Cách tính giảm giá, thuế, vận chuyển', 'Có mẫu in sẵn của công ty không', 'Có cần lưu lại để tra không'], san: ['/cong-cu/bao-gia'] },
  { id: 'bao-cao', nhom: 'moi', ten: 'Báo cáo, biểu đồ', cau: 'làm báo cáo, biểu đồ', thu: 'Đưa số của một kỳ đã báo cáo vào rồi so kết quả.', bt: 'bieu-do', hoi: ['Số liệu lấy từ đâu, phần mềm nào xuất ra', 'Cần xem những con số nào', 'Ai xem, xem theo ngày, tuần hay tháng', 'Bao lâu làm lại một lần'], san: ['/cong-cu/tong-hop-excel', '/cong-cu/bieu-do'] },
  { id: 'loi-cong-thuc', nhom: 'sua', ten: 'Báo lỗi, ra sai số', cau: 'sửa file báo lỗi, ra sai số', thu: 'Xem lại những ô trước đây báo lỗi hoặc ra sai số.', bt: 'u-canh-bao', hoi: ['Lỗi hiện chữ gì, ví dụ #N/A, #REF!, #VALUE!', 'Nằm ở sheet nào, ô nào', 'Số đúng phải là bao nhiêu', 'Bị từ khi nào'] },
  { id: 'file-nang', nhom: 'sua', ten: 'Nặng, mở chậm, hay treo', cau: 'sửa file nặng, mở chậm', thu: 'Mở file, gõ vài ô rồi lưu, xem đã nhanh hơn chưa.', bt: 'tuoi-nghi-huu', hoi: ['File nặng bao nhiêu MB', 'Khoảng bao nhiêu sheet, bao nhiêu dòng', 'Chậm lúc mở, lúc gõ hay lúc lưu', 'Máy đang dùng Excel năm nào'] },
  { id: 'gop-tach', nhom: 'sua', ten: 'Gộp, tách nhiều file', cau: 'gộp hoặc tách file', thu: 'Đếm lại số dòng rồi so với các file gốc.', bt: 'gop-excel', hoi: ['Có bao nhiêu file', 'Các file có cùng cột không', 'Muốn ra kết quả thế nào', 'Làm một lần hay lặp lại hằng tháng'], san: ['/cong-cu/gop-excel', '/cong-cu/tach-excel'] },
  { id: 'lam-sach', nhom: 'sua', ten: 'Dữ liệu lộn xộn, bị trùng', cau: 'dọn dữ liệu lộn xộn, bị trùng', thu: 'Lấy khoảng 10 dòng bất kỳ rồi so với danh sách cũ.', bt: 'lam-sach-danh-sach', hoi: ['Khoảng bao nhiêu dòng', 'Dữ liệu xuất từ đâu ra', 'Thế nào thì tính là trùng', 'Cột nào cần chuẩn lại'], san: ['/cong-cu/loc-trung-excel', '/cong-cu/lam-sach-danh-sach'] },
  { id: 'macro', nhom: 'sua', ten: 'Macro, nút bấm không chạy', cau: 'sửa macro, nút bấm không chạy', thu: 'Bấm lại đúng nút trước đây không chạy.', bt: 'dien-bieu-mau-pdf', hoi: ['Nút đó trước đây làm việc gì', 'Bấm vào thì hiện thông báo gì', 'Gần đây có đổi máy hoặc đổi Excel không', 'Máy đang dùng Excel năm nào'] },
  { id: 'them-viec', nhom: 'sua', ten: 'Thêm việc vào file đang dùng', cau: 'thêm việc vào file đang dùng', thu: 'Thử phần mới thêm với số của một tháng đã có.', bt: 'u-dien', hoi: ['File đang làm được gì', 'Muốn thêm báo cáo, cảnh báo hay cách tính nào', 'Phần nào phải giữ nguyên', 'Bao nhiêu người cùng dùng'] },
  { id: 'trang-web', nhom: 'khac', ten: 'Trang web, web app', cau: 'làm trang web', thu: 'Mở trang trên điện thoại và máy tính, bấm hết các nút.', bt: 'u-web', hoi: ['Trang web dùng để làm gì', 'Ai vào xem, ai sửa nội dung', 'Cần những mục nào, có đặt hàng hay đăng nhập không', 'Đã có tên miền, logo, hình ảnh chưa', 'Có trang nào bạn thấy ưng không'] },
  { id: 'word-trinh-chieu', nhom: 'khac', ten: 'File Word, PowerPoint', cau: 'làm file Word, PowerPoint', thu: 'Đọc lại từ đầu tới cuối, soát tên, số và ngày tháng.', bt: 'u-trinh-chieu', hoi: ['Khoảng bao nhiêu trang', 'Nội dung đã có sẵn chưa', 'Dùng để in, gửi đi hay trình chiếu', 'Công ty có mẫu, logo, màu riêng không'] },
  { id: 'viec-khac', nhom: 'khac', ten: 'Việc khác', cau: 'làm file theo yêu cầu', thu: 'Làm lại một lần việc bạn đã từng làm tay rồi so kết quả.', bt: 'u-them', hoi: ['File dùng để làm gì', 'Ai nhập số, ai xem', 'Cần tính ra kết quả gì', 'Đang làm việc này bằng cách nào'] },
];
export const VIEC = Object.fromEntries(LOAI_VIEC.map((x) => [x.id, x])) as Record<string, LoaiViec | undefined>;
export const tenViec = (id: string) => VIEC[id]?.ten ?? 'Việc khác';
export const cauViec = (id: string) => (VIEC[id] ?? VIEC['viec-khac']!).cau;

/* Câu hỏi chèn sẵn vào ô kể việc có dạng "Có mấy kho: ", khách điền tiếp phía sau */
const MOI_HOI = [...new Set(LOAI_VIEC.flatMap((x) => x.hoi))], cauHoi = (d: string) => MOI_HOI.find((h) => d.trimStart().startsWith(`${h}:`));
/** Bỏ những câu chèn sẵn mà khách chưa điền. Câu có trả lời, kể cả trả lời ở dòng dưới, thì giữ */
export function boHoiTrong(nd: string): string {
  const l = nd.split('\n');
  return l.filter((d, i) => { const h = cauHoi(d); if (!h || d.trim() !== `${h}:`) return true; const sau = l.slice(i + 1).find((x) => x.trim()); return !!sau && !cauHoi(sau); }).join('\n').trim();
}
export const daCo = (nd: string, h: string) => nd.split('\n').some((d) => cauHoi(d) === h);
/** Chèn các câu hỏi chưa có vào cuối phần đang viết */
export function themHoi(nd: string, hoi: string[]): string { const them = hoi.filter((h) => !daCo(nd, h)).map((h) => `${h}: `); return them.length ? (nd.trim() ? `${nd.trimEnd()}\n` : '') + them.join('\n') : nd; }
/** Phần khách tự viết, không tính chữ của câu hỏi */
export const tuViet = (nd: string) => MOI_HOI.reduce((s, h) => s.replace(`${h}:`, ''), boHoiTrong(nd)).trim();
export const SAU_KHI_GUI = ['Bạn nhận mã phiếu. Nhắn Zalo kèm mã, gửi luôn file đang dùng nếu có.', 'Tuấn Anh hỏi thêm cho rõ, rồi báo giá kèm ngày gửi bản dùng thử.', 'Bạn đồng ý thì mới bắt đầu làm.', 'Bạn dùng thử, góp ý, rồi nhận bản chính.'];
export const HOI_DAP: [string, string][] = [
  ['Giá bao nhiêu?', 'File hay trang web làm riêng đều có phí. Giá tuỳ việc ít hay nhiều, nên phải xem yêu cầu mới báo được. Gửi phiếu và nhận báo giá không mất tiền. Báo giá ghi rõ gồm những gì, chưa gồm những gì và ngày nào có bản dùng thử. Thấy chưa hợp thì bạn dừng lại, không sao cả.'],
  ['Ngoài Excel còn nhận làm gì?', 'File Word, bài trình chiếu PowerPoint, trang web giới thiệu công ty hay cửa hàng, web app nhập số liệu cho nội bộ. WoldTools bạn đang xem cũng do Tuấn Anh làm. Việc của bạn không có trong danh sách thì chọn Việc khác rồi kể ra, Tuấn Anh xem rồi trả lời bạn.'],
  ['Bao lâu thì xong?', 'Báo giá ghi ngày bạn nhận bản dùng thử. Bạn thử, góp ý, sửa ổn rồi thì nhận bản chính. Nếu bạn cần gấp, hãy ghi ngày cần vào phiếu để biết trước là có kịp không.'],
  ['Tôi không rành Excel thì có dùng được không?', 'Được. File chia riêng chỗ để nhập và chỗ tự tính, ô nào nhập được thì tô màu, kèm một trang hướng dẫn ngay trong file.'],
  ['File có lương, công nợ thật thì gửi thế nào cho an toàn?', 'Trước khi gửi, bạn đổi tên người và đổi số đi, miễn giữ đúng các cột và để lại vài dòng ví dụ. File gửi qua Zalo, trang này không nhận và không giữ file. Lúc làm, Tuấn Anh có dùng trợ lý AI để đọc và kiểm file, nên càng cần đổi tên và số trước khi gửi.'],
  ['File chạy được trên máy nào?', 'Bạn ghi vào phiếu máy đang dùng Excel năm nào, hay dùng WPS, Google Trang tính, điện thoại. Mỗi loại có vài hàm khác nhau, biết trước thì chọn cách làm chạy được trên máy bạn.'],
  ['Nhận file rồi muốn sửa thêm thì sao?', 'Trước khi chốt bạn được dùng thử và góp ý. Sau khi chốt, phần nào muốn thêm thì được báo giá trước rồi mới làm.'],
  ['Công cụ và mẫu trên WoldTools có bị tính tiền không?', 'Không. Công cụ và mẫu vẫn miễn phí, không giới hạn lượt dùng. Riêng công cụ Tiến độ dự án cần mở tài khoản, cũng không mất tiền. File, trang web làm riêng theo yêu cầu thì có phí.'],
];

/** Số điện thoại viết liền: "+84 903.836.902" thành "0903836902". Không ra số hợp lệ thì trả về chuỗi rỗng */
export function chuanSdt(s: string): string {
  const t = s.replace(/[\s.\-()]/g, ''), v = t.replace(/^(\+?84)(?=\d{9,10}$)/, '0');
  return /^(0\d{9,10}|\+[1-9]\d{7,14})$/.test(v) ? v : '';
}
/** Khách gõ "ex 7k3qm" hay chỉ "7K3QM" đều hiểu. Sai dạng thì trả về chuỗi rỗng */
export function chuanMa(s: string): string { const t = s.toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/^EX(?=.{5}$)/, ''); return /^[2-9A-HJKMNP-Z]{5}$/.test(t) ? `EX-${t}` : ''; }
/** Vì sao mã này không đọc được */
export const loiMa = (s: string) => (/^(EX)?[0-9A-Z]{5}$/.test(s.toUpperCase().replace(/[^0-9A-Z]/g, '')) && /[01ILO]/.test(s.toUpperCase()) ? 'Mã phiếu không dùng số 0, số 1 và các chữ I, L, O. Bạn xem lại trên phiếu giúp nhé.' : 'Mã phiếu có dạng EX- rồi 5 chữ hoặc số, ví dụ EX-7K3QM. Bạn xem lại giúp nhé.');
/** Ngày khách cần: để trống hoặc từ hôm nay tới hai năm nữa */
export const loiNgay = (d: string, homNay: string) => { if (!d) return ''; const c = diffDays(homNay, d); return !Number.isFinite(c) || c > 730 || c < -36500 ? 'Bạn xem lại năm giúp nhé.' : c < 0 ? 'Ngày này đã qua. Bạn chọn ngày khác hoặc để trống.' : ''; };
export const soDep = (sdt: string) => sdt.replace(/^(0\d{3})(\d{3})(\d+)$/, '$1 $2 $3');

export type TrangThai = 'moi' | 'trao_doi' | 'bao_gia' | 'dang_lam' | 'cho_thu' | 'xong' | 'huy';
/** ten: khách đọc; qt: quản trị đọc */
export const TRANG_THAI: { id: TrangThai; ten: string; qt: string; nghia: string }[] = [
  { id: 'moi', ten: 'Đã nhận phiếu', qt: 'Mới', nghia: 'Phiếu đã tới Tuấn Anh. Nếu chưa nhắn Zalo, bạn nhắn kèm mã phiếu để được trả lời nhanh hơn.' },
  { id: 'trao_doi', ten: 'Đang trao đổi', qt: 'Trao đổi', nghia: 'Tuấn Anh đang hỏi thêm để báo giá cho đúng. Bạn xem tin nhắn Zalo nhé.' },
  { id: 'bao_gia', ten: 'Đã báo giá', qt: 'Đã báo giá', nghia: 'Báo giá đã gửi qua Zalo. Bạn trả lời đồng ý thì bắt đầu làm.' },
  { id: 'dang_lam', ten: 'Đang làm', qt: 'Đang làm', nghia: 'Tuấn Anh đang làm theo báo giá bạn đã đồng ý.' },
  { id: 'cho_thu', ten: 'Chờ bạn dùng thử', qt: 'Khách thử', nghia: 'Bản dùng thử đã gửi qua Zalo. Bạn thử rồi nhắn lại chỗ cần sửa.' },
  { id: 'xong', ten: 'Đã giao', qt: 'Xong', nghia: 'Đã giao xong. Dùng có gì vướng, bạn nhắn Zalo kèm mã phiếu.' },
  { id: 'huy', ten: 'Đã dừng', qt: 'Đã dừng', nghia: 'Phiếu này đã dừng. Cần làm lại thì bạn gửi phiếu mới hoặc nhắn Zalo.' },
];
export const TT = Object.fromEntries(TRANG_THAI.map((x) => [x.id, x])) as Record<TrangThai, (typeof TRANG_THAI)[number]>;
/** Các bước khách thấy khi xem tiến độ, theo đúng thứ tự */
export const BUOC: TrangThai[] = ['moi', 'trao_doi', 'bao_gia', 'dang_lam', 'cho_thu', 'xong'];
