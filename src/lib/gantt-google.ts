/* Các bước tự đưa file kế hoạch lên Google Trang tính. Trang hướng dẫn trong file Excel và hộp thoại trên web cùng lấy ở đây nên luôn giống nhau.
   Tên nút theo trang trợ giúp tiếng Việt của Google, kèm tiếng Anh vì nhiều máy đang dùng Google bản tiếng Anh. */
export const TRANG_GG = 'Hướng dẫn đẩy lên GGSheet';
export type Buoc = { ten: string; lam: string; link?: string };
export const LEN_GG: Buoc[] = [
  { ten: 'Mở bảng tính trống', lam: 'Trên máy tính, vào sheets.new rồi đăng nhập Google. Đặt tên ở góc trên bên trái cho dễ tìm, ví dụ Tiến độ dự án.', link: 'https://sheets.new' },
  { ten: 'Đưa file Excel vào', lam: 'Chọn Tệp (File), Nhập (Import), Tải lên (Upload), rồi kéo file Excel kế hoạch vào. Vừa sửa file trong Excel thì nhớ lưu trước.' },
  { ten: 'Thay bảng tính trống', lam: 'Ở ô vị trí nhập, chọn Thay thế bảng tính (Replace spreadsheet), rồi bấm nút nhập ở cuối (Import data).' },
  { ten: 'Chỉnh giờ Việt Nam', lam: 'Chọn Tệp (File), Cài đặt (Settings). Ngôn ngữ (Locale) chọn Việt Nam, Múi giờ (Time zone) chọn (GMT+07:00) Hà Nội, rồi lưu. Chưa chỉnh thì ô Hôm nay có lúc chậm một ngày.' },
  { ten: 'Chia sẻ cho mọi người', lam: 'Bấm Chia sẻ (Share) ở góc trên bên phải. Ở mục Quyền truy cập chung, chọn Bất kỳ ai có đường liên kết. Chọn Người xem nếu chỉ cho xem, Người chỉnh sửa nếu cho cả nhóm cùng cập nhật.' },
  { ten: 'Gửi đường dẫn', lam: 'Bấm Sao chép đường liên kết (Copy link) rồi gửi vào nhóm. Những lần cập nhật sau vẫn dùng đường dẫn này.' },
];
export const MOI_GG: Buoc[] = [
  { ten: 'Lấy phần mọi người đã sửa về', lam: 'Làm phần "Lấy phần mọi người đã sửa về WoldTools" trước. Bỏ qua bước này thì bản mới sẽ đè mất những gì mọi người vừa sửa trên Google.' },
  { ten: 'Đưa bản mới vào bảng tính cũ', lam: 'Tải lại file Excel từ WoldTools, mở đúng bảng tính cũ trên Google rồi làm lại bước 2 và bước 3 ở trên.' },
];
export const VE_GG: Buoc[] = [
  { ten: 'Tải file từ Google', lam: 'Trong bảng tính trên Google, chọn Tệp (File), Tải xuống (Download), Microsoft Excel (.xlsx).' },
  { ten: 'Mở file đó trong WoldTools', lam: 'Vào công cụ Tiến độ dự án, bấm Xem cách đưa lên Google, kéo xuống cuối rồi chọn file vừa tải. Dự án cũ được cập nhật chứ không thành dự án thứ hai.' },
];
export const NHO_GG = ['Đừng xoá các cột ẩn và trang ẩn "_wt". WoldTools dựa vào đó để nhận lại từng việc.', 'Ai có quyền chỉnh sửa đều đổi được mọi ô, nên đường dẫn đó chỉ gửi cho người trong công ty.', 'Trang hướng dẫn này xoá được, kế hoạch không bị ảnh hưởng.'];
