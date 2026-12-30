import { byGroup, type GroupId } from './registry';
/** Nhóm đông công cụ thì chia nhỏ theo việc cho dễ tìm. Công cụ nào chưa xếp chỗ tự rơi vào "Việc khác". */
const CUM: Record<string, [string, string[]][]> = {
  pdf: [
    ['Ghép, tách, sắp trang', ['gop-pdf', 'tach-pdf', 'sap-xep-trang-pdf', 'tron-trang-chan-le', 'nen-pdf']],
    ['Đổi sang file khác', ['pdf-sang-word', 'pdf-sang-excel', 'pdf-sang-anh', 'pdf-sang-van-ban', 'ocr-pdf']],
    ['Đổi file khác thành PDF', ['word-sang-pdf', 'excel-sang-pdf', 'anh-sang-pdf']],
    ['Ký, đóng dấu, điền chữ', ['ky-pdf', 'dien-bieu-mau-pdf', 'dong-dau-giap-lai', 'dong-dau-mo-pdf', 'danh-so-trang-pdf']],
    ['Khoá, che thông tin', ['khoa-pdf', 'mo-khoa-pdf', 'che-thong-tin-pdf', 'thong-tin-pdf']],
    ['Chỉnh khổ để in', ['doi-kho-giay-pdf', 'cat-le-pdf', 'nhieu-trang-mot-to', 'in-sach-nho', 'pdf-trang-den']],
    ['Tìm, so sánh', ['tim-trong-pdf', 'so-sanh-pdf']],
  ],
  excel: [
    ['Kế hoạch, tiến độ', ['tien-do-du-an']],
    ['Gộp, tách, mở file', ['gop-excel', 'tach-excel', 'xem-excel', 'doi-excel-csv']],
    ['Đối chiếu, tổng hợp', ['so-sanh-danh-sach', 'do-tim-excel', 'tong-hop-excel', 'loc-trung-excel']],
    ['Dọn danh sách, vẽ biểu đồ', ['lam-sach-danh-sach', 'tach-ho-ten', 'bieu-do']],
  ],
  'luong-thue': [
    ['Lương hằng tháng', ['luong-gross-net', 'luong-ngay-cong', 'tien-tang-ca', 'thuong-tet', 'nghi-phep-nam']],
    ['Thuế, hoá đơn', ['tinh-vat', 'doc-hoa-don-xml', 'quyet-toan-thue-tncn', 'thue-ho-kinh-doanh', 'tien-cham-nop-thue']],
    ['Bảo hiểm, nghỉ việc', ['che-do-thai-san', 'tro-cap-that-nghiep', 'tro-cap-thoi-viec', 'bhxh-mot-lan', 'luong-huu', 'tuoi-nghi-huu']],
  ],
  'ban-hang': [
    ['Thu tiền, in chứng từ', ['vietqr', 'bao-gia', 'phieu-thu-chi', 'in-tem-nhan']],
    ['Giá bán, lợi nhuận', ['gia-ban-loi-nhuan', 'tinh-chiet-khau', 'diem-hoa-von', 'tinh-phan-tram']],
    ['Vay, gửi, công nợ', ['tinh-tra-gop', 'lai-tiet-kiem', 'lai-cham-thanh-toan', 'khau-hao-tai-san', 'chia-tien-nhom']],
  ],
  anh: [
    ['Nén, đổi cỡ, cắt ghép', ['nen-anh', 'doi-dinh-dang-anh', 'doi-co-anh', 'cat-anh', 'ghep-anh']],
    ['Che, xoá, thêm vào ảnh', ['che-thong-tin-anh', 'xoa-nen-anh', 'tach-chu-ky', 'chen-logo-anh', 'xoa-vi-tri-anh']],
  ],
  'ngay-gio': [
    ['Tính ngày', ['ngay-lam-viec', 'khoang-cach-ngay', 'cong-tru-ngay', 'tinh-tuoi', 'doi-lich-am-duong', 'lich-thang']],
    ['Giờ và đơn vị', ['cong-gio-lam', 'hen-gio', 'gio-the-gioi', 'doi-don-vi']],
  ],
};
export function cumOf(id: GroupId): [string, string[]][] {
  const all = byGroup(id).map((t) => t.slug), c = CUM[id]; if (!c) return [['', all]];
  const out = c.map(([n, l]): [string, string[]] => [n, l.filter((s) => all.includes(s))]), co = new Set(out.flatMap(([, l]) => l)), con = all.filter((s) => !co.has(s));
  return con.length ? [...out, ['Việc khác', con]] : out;
}

/** Việc hay làm kèm, chọn tay cho các công cụ có việc kế tiếp nằm ở nhóm khác */
const KEM: Record<string, string> = {
  'tron-thu': 'thay-chu-word gop-excel lam-sach-danh-sach tach-ho-ten word-sang-pdf doc-so-tien',
  'ocr-pdf': 'pdf-sang-word ocr-anh pdf-sang-van-ban scan-tai-lieu tim-trong-pdf pdf-sang-excel',
  'scan-tai-lieu': 'scan-cccd ocr-anh gop-pdf nen-pdf anh-sang-pdf ky-pdf',
  'scan-cccd': 'anh-the scan-tai-lieu doc-ma-qr che-thong-tin-anh anh-sang-pdf nen-anh',
  'anh-the': 'xoa-nen-anh nen-anh doi-co-anh scan-cccd cat-anh doi-dinh-dang-anh',
  'ocr-anh': 'ocr-pdf don-van-ban scan-tai-lieu doc-ma-qr loc-lien-he doi-dinh-dang-anh',
  'doc-ma-qr': 'tao-ma-qr vietqr scan-cccd ocr-anh in-tem-nhan kiem-tra-file',
  'tao-ma-qr': 'vietqr in-tem-nhan doc-ma-qr chen-logo-anh doi-co-anh bao-gia',
  'anh-sang-pdf': 'scan-tai-lieu gop-pdf nen-pdf doi-dinh-dang-anh nen-anh sap-xep-trang-pdf',
  'vietqr': 'tao-ma-qr bao-gia phieu-thu-chi in-tem-nhan doc-so-tien chia-tien-nhom',
  'bao-gia': 'vietqr phieu-thu-chi tinh-chiet-khau tinh-vat doc-so-tien gia-ban-loi-nhuan',
  'phieu-thu-chi': 'doc-so-tien bao-gia vietqr tinh-vat doc-hoa-don-xml in-tem-nhan',
  'doc-so-tien': 'phieu-thu-chi bao-gia tinh-vat tron-thu tinh-phan-tram lai-cham-thanh-toan',
  'tinh-vat': 'doc-hoa-don-xml thue-ho-kinh-doanh bao-gia tinh-phan-tram doc-so-tien tien-cham-nop-thue',
  'doc-hoa-don-xml': 'tinh-vat gop-excel tong-hop-excel tien-cham-nop-thue thue-ho-kinh-doanh doi-excel-csv',
  'luong-gross-net': 'quyet-toan-thue-tncn luong-ngay-cong tien-tang-ca thuong-tet tro-cap-that-nghiep nghi-phep-nam',
  'luong-ngay-cong': 'luong-gross-net tien-tang-ca cong-gio-lam ngay-lam-viec nghi-phep-nam thuong-tet',
  'cong-gio-lam': 'luong-ngay-cong tien-tang-ca ngay-lam-viec khoang-cach-ngay hen-gio gio-the-gioi',
  'ngay-lam-viec': 'cong-tru-ngay khoang-cach-ngay nghi-phep-nam luong-ngay-cong lich-thang cong-gio-lam',
  'so-sanh-word': 'so-sanh-pdf so-sanh-van-ban thay-chu-word word-sang-pdf word-sang-van-ban so-sanh-danh-sach',
  'so-sanh-pdf': 'so-sanh-word so-sanh-van-ban tim-trong-pdf pdf-sang-word thong-tin-pdf che-thong-tin-pdf',
  'so-sanh-van-ban': 'so-sanh-word so-sanh-pdf so-sanh-danh-sach tim-thay-the don-van-ban loc-dong',
  'che-thong-tin-pdf': 'che-thong-tin-anh khoa-pdf thong-tin-pdf ky-pdf xoa-vi-tri-anh tim-trong-pdf',
  'che-thong-tin-anh': 'che-thong-tin-pdf xoa-vi-tri-anh cat-anh nen-anh chen-logo-anh xoa-nen-anh',
  'tach-chu-ky': 'ky-pdf dong-dau-giap-lai xoa-nen-anh cat-anh doi-dinh-dang-anh nen-anh',
  'ky-pdf': 'tach-chu-ky dien-bieu-mau-pdf dong-dau-giap-lai khoa-pdf gop-pdf nen-pdf',
  'khoa-file': 'khoa-pdf tao-mat-khau nen-zip kiem-tra-file doi-ten-file giai-nen',
  'khoa-pdf': 'mo-khoa-pdf tao-mat-khau khoa-file che-thong-tin-pdf dong-dau-mo-pdf nen-pdf',
  'tao-mat-khau': 'khoa-file khoa-pdf nen-zip kiem-tra-file boc-tham mo-khoa-pdf',
  'xoa-nen-anh': 'anh-the chen-logo-anh doi-co-anh cat-anh tach-chu-ky nen-anh',
  'xoa-vi-tri-anh': 'che-thong-tin-anh nen-anh doi-dinh-dang-anh thong-tin-pdf cat-anh doi-co-anh',
  'word-sang-pdf': 'pdf-sang-word gop-pdf excel-sang-pdf anh-sang-pdf ky-pdf nen-pdf',
  'excel-sang-pdf': 'pdf-sang-excel word-sang-pdf gop-pdf nen-pdf xem-excel doi-kho-giay-pdf',
  'pdf-sang-excel': 'pdf-sang-word excel-sang-pdf ocr-pdf xem-excel gop-excel doi-excel-csv',
  'pdf-sang-word': 'word-sang-pdf ocr-pdf pdf-sang-excel pdf-sang-van-ban don-van-ban thay-chu-word',
  'pdf-sang-van-ban': 'pdf-sang-word ocr-pdf don-van-ban tim-trong-pdf dem-chu so-sanh-pdf',
  'don-van-ban': 'pdf-sang-van-ban doi-kieu-chu tim-thay-the loc-dong dem-chu doi-font-chu',
  'doi-font-chu': 'don-van-ban thay-chu-word doi-kieu-chu word-sang-pdf lam-sach-danh-sach tim-thay-the',
  'thay-chu-word': 'tron-thu so-sanh-word doi-font-chu word-sang-pdf tim-thay-the word-sang-van-ban',
  'word-sang-van-ban': 'word-sang-pdf thay-chu-word so-sanh-word dem-chu nen-anh don-van-ban',
  'tach-ho-ten': 'lam-sach-danh-sach doi-kieu-chu tron-thu loc-trung-excel gop-excel do-tim-excel',
  'lam-sach-danh-sach': 'tach-ho-ten loc-trung-excel do-tim-excel tron-thu gop-excel loc-lien-he',
  'loc-lien-he': 'lam-sach-danh-sach loc-dong don-van-ban loc-trung-excel ocr-anh tim-thay-the',
  'tien-do-du-an': 'ngay-lam-viec cong-tru-ngay bieu-do tong-hop-excel lich-thang gop-excel',
  'bieu-do': 'tong-hop-excel xem-excel tinh-phan-tram gop-excel doi-excel-csv pdf-sang-excel',
  'in-tem-nhan': 'tao-ma-qr gia-ban-loi-nhuan vietqr bao-gia tinh-chiet-khau doc-ma-qr',
  'boc-tham': 'hen-gio tao-mat-khau loc-dong chia-tien-nhom tach-ho-ten quay-man-hinh',
  'ghi-am': 'quay-man-hinh hen-gio gio-the-gioi nen-zip doi-ten-file dem-chu',
  'quay-man-hinh': 'ghi-am hen-gio nen-zip cat-anh chen-logo-anh doi-ten-file',
  'doi-lich-am-duong': 'lich-thang tinh-tuoi khoang-cach-ngay cong-tru-ngay ngay-lam-viec gio-the-gioi',
  'tinh-tuoi': 'tuoi-nghi-huu doi-lich-am-duong khoang-cach-ngay cong-tru-ngay lich-thang luong-huu',
  'doi-don-vi': 'tinh-phan-tram gio-the-gioi cong-gio-lam doc-so-tien doi-co-anh khoang-cach-ngay',
  'tuoi-nghi-huu': 'luong-huu bhxh-mot-lan tinh-tuoi tro-cap-that-nghiep tro-cap-thoi-viec khoang-cach-ngay',
  'khau-hao-tai-san': 'diem-hoa-von gia-ban-loi-nhuan tinh-tra-gop tinh-phan-tram tinh-vat lai-tiet-kiem',
};
/** Sáu công cụ gợi ý cuối trang: chọn tay trước, rồi tới cùng cụm, rồi cùng nhóm */
export function lienQuan(slug: string, group: GroupId): string[] {
  const c = cumOf(group), cum = c.find(([, l]) => l.includes(slug))?.[1] ?? []; return [...new Set([...(KEM[slug]?.split(' ') ?? []), ...cum, ...c.flatMap(([, l]) => l)])].filter((s) => s !== slug).slice(0, 6);
}
