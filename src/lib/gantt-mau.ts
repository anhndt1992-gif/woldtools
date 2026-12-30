import { chu, chot, duAnMoi, so, viecMoi, xep, buoc, type DuAn, type Tuan, type Viec } from './gantt';
import { today } from './dates';

/* Kế hoạch mẫu theo ngành. Mỗi dòng: mã | việc | số ngày làm | ai làm | sau việc nào | chờ thêm mấy ngày (âm là làm gối đầu).
   Dòng bắt đầu bằng # là một giai đoạn. Số ngày là gợi ý để có khung mà sửa, không phải định mức. */
export type Nganh = { id: string; ten: string; /** một câu cho người chọn */ mo: string; bt: string; tuan: Tuan; /** tên cột người làm */ cot: string; /** gọi một nhóm việc là gì */ goi: string; /** tên dự án ví dụ */ da: string; dong: string };
export const NGANH: Nganh[] = [
  { id: 'xay-dung', ten: 'Xây dựng', mo: 'Nhà ở, nhà xưởng, sửa chữa công trình', bt: 'gt-xay', tuan: 'mon-sat', cot: 'Đội thi công', goi: 'Hạng mục', da: 'Nhà phố 3 tầng', dong: `
# Chuẩn bị
a1|Khảo sát hiện trạng, đo đạc|2|Kỹ thuật
a2|Chốt bản vẽ thi công và dự toán|7|Kỹ thuật|a1
a3|Xin giấy phép xây dựng|15|Văn phòng|a2
a4|Dựng lán, kéo điện nước tạm|2|Đội xây|a3|-2
a5|Khởi công|0|Chỉ huy trưởng|a3,a4
# Phần móng
b1|Ép cọc|4|Đội cọc|a5
b2|Đào móng, đập đầu cọc|3|Đội đào|b1
b3|Cốt thép, ván khuôn móng|5|Đội thép|b2
b4|Đổ bê tông móng|1|Đội bê tông|b3
b5|Nghiệm thu phần móng|0|Giám sát|b4|3
# Phần thân
c1|Cột tầng 1, dầm sàn tầng 2|10|Đội bê tông|b5
c2|Cột tầng 2, dầm sàn tầng 3|10|Đội bê tông|c1|2
c3|Cột tầng 3, dầm sàn mái|10|Đội bê tông|c2|2
c4|Xây tường bao, tường ngăn|20|Đội xây|c1|12
c5|Cất nóc|0|Chỉ huy trưởng|c3
# Hoàn thiện
d1|Đi ống điện, nước âm tường|10|Đội điện nước|c4|-6
d2|Trát trong, trát ngoài|14|Đội xây|d1|-4
d3|Chống thấm mái, nhà vệ sinh|4|Đội chống thấm|c5|5
d4|Ốp lát nền, tường|14|Đội ốp lát|d2,d3
d5|Bả, sơn nước|14|Đội sơn|d2|4
d6|Lắp cửa, lan can, trần|8|Đội cửa|d4
d7|Lắp thiết bị điện, vệ sinh|5|Đội điện nước|d4,d5
# Bàn giao
e1|Vệ sinh công trình|2|Đội xây|d6,d7
e2|Nghiệm thu, sửa lỗi|4|Giám sát|e1
e3|Bàn giao nhà|0|Chỉ huy trưởng|e2` },
  { id: 'noi-that', ten: 'Nội thất, thi công gói', mo: 'Căn hộ, văn phòng, showroom', bt: 'gt-noi-that', tuan: 'mon-sat', cot: 'Đội thi công', goi: 'Hạng mục', da: 'Nội thất căn hộ 3 phòng', dong: `
# Thiết kế
a1|Đo hiện trạng, lấy nhu cầu|2|Thiết kế
a2|Bố trí mặt bằng|3|Thiết kế|a1
a3|Phối cảnh 3D|7|Thiết kế|a2
a4|Khách duyệt thiết kế|2|Kinh doanh|a3
a5|Bản vẽ kỹ thuật, bóc khối lượng|4|Thiết kế|a4
a6|Ký hợp đồng thi công|0|Kinh doanh|a5
# Sản xuất tại xưởng
b1|Đặt gỗ, phụ kiện, thiết bị|5|Mua hàng|a6
b2|Gia công tủ bếp, tủ áo|12|Xưởng mộc|b1
b3|Gia công giường, kệ, bàn|10|Xưởng mộc|b1|3
b4|Sơn, hoàn thiện bề mặt|5|Xưởng sơn|b2,b3|-3
# Thi công tại nhà
c1|Bảo vệ sàn, tháo dỡ phần cũ|2|Đội thi công|a6
c2|Điện, nước, điều hoà|6|Đội điện nước|c1
c3|Trần thạch cao, vách|6|Đội trần|c2
c4|Sơn bả tường|6|Đội sơn|c3
c5|Lắp đồ gỗ|6|Xưởng mộc|b4,c4
c6|Lắp đèn, rèm, thiết bị bếp|3|Đội điện nước|c5
# Bàn giao
d1|Vệ sinh, chỉnh sửa|2|Đội thi công|c6
d2|Nghiệm thu với khách|1|Kinh doanh|d1
d3|Bàn giao, kích hoạt bảo hành|0|Kinh doanh|d2` },
  { id: 'san-xuat', ten: 'Sản xuất theo đơn hàng', mo: 'May mặc, cơ khí, bao bì, thực phẩm', bt: 'gt-san-xuat', tuan: 'mon-sat', cot: 'Bộ phận', goi: 'Công đoạn', da: 'Đơn hàng 5.000 sản phẩm', dong: `
# Nhận đơn và mẫu
a1|Nhận yêu cầu, tính giá|2|Kinh doanh
a2|Làm mẫu thử|5|Kỹ thuật|a1
a3|Khách duyệt mẫu|3|Kinh doanh|a2
a4|Chốt đơn, nhận đặt cọc|0|Kinh doanh|a3
# Chuẩn bị vật tư
b1|Lập định mức vật tư|2|Kế hoạch|a4
b2|Đặt mua nguyên liệu|10|Mua hàng|b1
b3|Đặt bao bì, tem nhãn|7|Mua hàng|b1
b4|Kiểm nguyên liệu nhập kho|2|Chất lượng|b2
# Sản xuất
c1|Chuẩn bị máy, khuôn, gá|3|Kỹ thuật|b1|5
c2|Chạy thử, duyệt sản phẩm đầu|2|Chất lượng|b4,c1
c3|Sản xuất đợt 1|8|Xưởng|c2
c4|Kiểm giữa chuyền đợt 1|2|Chất lượng|c3|-2
c5|Sản xuất đợt 2|8|Xưởng|c3
c6|Kiểm giữa chuyền đợt 2|2|Chất lượng|c5|-2
# Hoàn tất và giao
d1|Hoàn thiện, đóng gói|6|Đóng gói|b3,c5|-5
d2|Kiểm lần cuối|2|Chất lượng|c6,d1
d3|Làm chứng từ giao hàng|1|Kho vận|d2
d4|Giao hàng|0|Kho vận|d3
d5|Thu tiền còn lại|5|Kế toán|d4` },
  { id: 'xnk', ten: 'Xuất nhập khẩu', mo: 'Một lô hàng từ hợp đồng tới kho', bt: 'gt-xnk', tuan: 'mon-sat', cot: 'Phụ trách', goi: 'Giai đoạn', da: 'Lô nhập khẩu 1 container', dong: `
# Hợp đồng
a1|Hỏi giá, chọn nhà cung cấp|5|Mua hàng
a2|Tra mã HS, thuế, giấy phép cần có|3|Chứng từ|a1|-2
a3|Đàm phán, ký hợp đồng|4|Mua hàng|a1
a4|Chuyển tiền đặt cọc|2|Kế toán|a3
# Chuẩn bị hàng
b1|Nhà cung cấp làm hàng|20|Nhà cung cấp|a4
b2|Xin giấy phép, đăng ký kiểm tra|10|Chứng từ|a2,a3
b3|Đặt chỗ tàu|3|Giao nhận|b1|-8
b4|Kiểm hàng trước khi xếp|1|Mua hàng|b1
# Vận chuyển
c1|Đóng container, ra cảng|2|Nhà cung cấp|b3,b4
c2|Tàu chạy|12|Hãng tàu|c1
c3|Nhận bộ chứng từ gốc, thanh toán|4|Kế toán|c1|4
c4|Tàu tới cảng|0|Hãng tàu|c2
# Thông quan và nhập kho
d1|Khai hải quan, nộp thuế|2|Chứng từ|c3,c4
d2|Kiểm hoá, lấy mẫu nếu có|2|Chứng từ|d1
d3|Kéo hàng về kho|1|Giao nhận|b2,d2
d4|Kiểm đếm, nhập kho|1|Kho|d3
d5|Lưu hồ sơ, tính giá vốn|2|Kế toán|d4` },
  { id: 'phan-mem', ten: 'Phần mềm, website', mo: 'Web bán hàng, phần mềm nội bộ, app', bt: 'gt-phan-mem', tuan: 'mon-fri', cot: 'Người làm', goi: 'Giai đoạn', da: 'Website bán hàng', dong: `
# Khảo sát
a1|Phỏng vấn người dùng, lấy yêu cầu|4|Phân tích
a2|Viết mô tả chức năng|5|Phân tích|a1
a3|Khách duyệt phạm vi|2|Quản lý dự án|a2
a4|Chốt phạm vi|0|Quản lý dự án|a3
# Thiết kế
b1|Khung màn hình|4|Thiết kế|a4
b2|Giao diện chi tiết|6|Thiết kế|b1
b3|Thiết kế dữ liệu, chọn nền tảng|3|Kỹ thuật|a4
# Lập trình
c1|Dựng nền, tài khoản, phân quyền|5|Kỹ thuật|b3
c2|Sản phẩm, giỏ hàng|8|Kỹ thuật|b2,c1
c3|Thanh toán, vận chuyển|6|Kỹ thuật|c2
c4|Trang quản trị, báo cáo|8|Kỹ thuật|c1|3
c5|Bản dùng thử nội bộ|0|Quản lý dự án|c3,c4
# Kiểm thử
d1|Kiểm thử chức năng|5|Kiểm thử|c5
d2|Sửa lỗi|5|Kỹ thuật|d1|-3
d3|Khách dùng thử, góp ý|4|Khách hàng|d2
# Đưa vào dùng
e1|Nhập dữ liệu thật|3|Vận hành|d3|-2
e2|Hướng dẫn sử dụng|2|Phân tích|d3
e3|Chạy chính thức|0|Quản lý dự án|e1,e2
e4|Theo dõi hai tuần đầu|10|Kỹ thuật|e3` },
  { id: 'marketing', ten: 'Marketing, ra mắt sản phẩm', mo: 'Chiến dịch quảng cáo, ra sản phẩm mới', bt: 'gt-marketing', tuan: 'mon-fri', cot: 'Người làm', goi: 'Giai đoạn', da: 'Ra mắt sản phẩm mới', dong: `
# Nghiên cứu
a1|Tìm hiểu khách hàng, đối thủ|5|Nghiên cứu
a2|Chốt thông điệp, giá bán|3|Trưởng nhóm|a1
a3|Duyệt ngân sách|2|Ban giám đốc|a2
# Làm nội dung
b1|Bộ nhận diện chiến dịch|5|Thiết kế|a2
b2|Chụp ảnh, quay video|6|Sản xuất|a3,b1
b3|Dựng video, thiết kế bài đăng|7|Thiết kế|b2
b4|Trang bán hàng|6|Website|b1|2
b5|Viết bài, kịch bản tư vấn|5|Nội dung|a2
# Chuẩn bị kênh
c1|Cài đo lường, tài khoản quảng cáo|3|Quảng cáo|a3
c2|Làm việc với đối tác, KOL|8|Đối ngoại|a3
c3|Tập huấn nhân viên bán hàng|2|Kinh doanh|b5
# Chạy chiến dịch
d1|Đăng bài đón đầu trước ngày ra mắt|7|Nội dung|b3,c1
d2|Ngày ra mắt|0|Trưởng nhóm|b4,c2,c3,d1
d3|Chạy quảng cáo chính|15|Quảng cáo|d2
d4|Tối ưu theo số liệu tuần|15|Quảng cáo|d2
# Tổng kết
e1|Báo cáo kết quả|3|Trưởng nhóm|d3,d4
e2|Họp rút kinh nghiệm|1|Trưởng nhóm|e1` },
  { id: 'su-kien', ten: 'Sự kiện, hội nghị', mo: 'Khai trương, hội thảo, tiệc cuối năm', bt: 'gt-su-kien', tuan: 'mon-sat', cot: 'Phụ trách', goi: 'Mảng việc', da: 'Hội nghị khách hàng', dong: `
# Lên kế hoạch
a1|Chốt mục tiêu, số khách, ngân sách|3|Trưởng ban
a2|Viết kịch bản tổng thể|4|Nội dung|a1
a3|Duyệt kế hoạch|1|Ban giám đốc|a2
# Địa điểm và nhà cung cấp
b1|Khảo sát, đặt địa điểm|5|Hậu cần|a1
b2|Chọn đơn vị âm thanh, ánh sáng|5|Hậu cần|a3
b3|Đặt tiệc, xe, phòng nghỉ|4|Hậu cần|b1,a3
b4|Xin phép tổ chức nếu cần|7|Hành chính|b1
# Khách mời và truyền thông
c1|Lập danh sách khách|3|Kinh doanh|a1
c2|Thiết kế thư mời, sân khấu|6|Thiết kế|a3
c3|Gửi thư mời|2|Kinh doanh|c1,c2
c4|Xác nhận khách tới dự|6|Kinh doanh|c3|4
c5|In ấn, quà tặng|7|Thiết kế|c2
# Trước giờ mở màn
d1|Chốt người dẫn, diễn giả|4|Nội dung|a3|3
d2|Dựng sân khấu|1|Hậu cần|b2,b4,c5
d3|Tổng duyệt|1|Trưởng ban|c4,d1,d2,b3
d4|Ngày diễn ra|0|Trưởng ban|d3|1
# Sau sự kiện
e1|Thanh toán, trả mặt bằng|3|Kế toán|d4
e2|Gửi ảnh, thư cảm ơn|2|Nội dung|d4
e3|Báo cáo tổng kết|2|Trưởng ban|e1,e2` },
  { id: 'mo-cua-hang', ten: 'Mở cửa hàng, chi nhánh', mo: 'Quán, shop, phòng khám, văn phòng mới', bt: 'gt-cua-hang', tuan: 'mon-sat', cot: 'Phụ trách', goi: 'Mảng việc', da: 'Mở chi nhánh mới', dong: `
# Mặt bằng và giấy tờ
a1|Tìm, chọn mặt bằng|12|Phát triển
a2|Ký hợp đồng thuê|2|Phát triển|a1
a3|Đăng ký kinh doanh, địa điểm|7|Hành chính|a2
a4|Giấy phép riêng của ngành|15|Hành chính|a3
# Thiết kế, thi công
b1|Thiết kế cửa hàng|7|Thiết kế|a2
b2|Thi công phần thô, điện nước|10|Nhà thầu|b1
b3|Nội thất, bảng hiệu|10|Nhà thầu|b2|-2
b4|Lắp camera, mạng, máy bán hàng|3|Kỹ thuật|b3
# Hàng hoá
c1|Chọn mặt hàng, nhà cung cấp|7|Mua hàng|a2
c2|Đặt hàng khai trương|10|Mua hàng|c1
c3|Nhập kho, dán giá, trưng bày|4|Cửa hàng|b3,c2
# Con người
d1|Tuyển nhân viên|12|Nhân sự|a2|5
d2|Đào tạo, tập ca|6|Cửa hàng|d1
# Khai trương
e1|Quảng cáo khai trương|8|Marketing|b3|-4
e2|Chạy thử với khách quen|3|Cửa hàng|b4,c3,d2,a4
e3|Khai trương|0|Quản lý|e1,e2
e4|Rà lại sau hai tuần|2|Quản lý|e3|12` },
  { id: 'dau-thau', ten: 'Hồ sơ thầu, tư vấn', mo: 'Dự thầu, báo cáo, hồ sơ có hạn nộp', bt: 'gt-ho-so', tuan: 'mon-fri', cot: 'Người làm', goi: 'Phần việc', da: 'Gói thầu cung cấp thiết bị', dong: `
# Đọc hồ sơ mời thầu
a1|Mua, đọc hồ sơ mời thầu|2|Đấu thầu
a2|Họp quyết định dự thầu|1|Ban giám đốc|a1
a3|Gửi câu hỏi làm rõ|1|Đấu thầu|a1
# Phần năng lực
b1|Giấy tờ pháp lý, uỷ quyền|3|Hành chính|a2
b2|Báo cáo tài chính, thuế|3|Kế toán|a2
b3|Hợp đồng tương tự, nhân sự|4|Đấu thầu|a2
b4|Bảo lãnh dự thầu|3|Kế toán|a2|2
# Phần kỹ thuật
c1|Chọn thiết bị, xin thư hỗ trợ|5|Kỹ thuật|a2
c2|Viết giải pháp, bảng đáp ứng|6|Kỹ thuật|a3,c1|-2
c3|Tiến độ giao hàng, bảo hành|2|Kỹ thuật|c2|-1
# Phần giá
d1|Hỏi giá nhà cung cấp|4|Mua hàng|c1|-2
d2|Lập bảng giá dự thầu|3|Kinh doanh|d1
d3|Duyệt giá|1|Ban giám đốc|d2
# Hoàn thiện, nộp
e1|Ghép hồ sơ, soát lỗi|2|Đấu thầu|b1,b2,b3,b4,c3,d3
e2|Ký, đóng dấu, tải lên mạng|1|Hành chính|e1
e3|Nộp thầu|0|Đấu thầu|e2
e4|Theo dõi mở thầu, trả lời làm rõ|10|Đấu thầu|e3` },
  { id: 'lap-dat', ten: 'Lắp đặt, bảo trì', mo: 'Máy móc, điện mặt trời, điều hoà, thang máy', bt: 'gt-lap-dat', tuan: 'mon-sat', cot: 'Tổ', goi: 'Giai đoạn', da: 'Lắp hệ thống điện mặt trời', dong: `
# Khảo sát
a1|Khảo sát hiện trường|1|Kỹ thuật
a2|Thiết kế, dự toán|4|Kỹ thuật|a1
a3|Khách duyệt, ký hợp đồng|3|Kinh doanh|a2
# Vật tư
b1|Đặt thiết bị chính|10|Mua hàng|a3
b2|Chuẩn bị vật tư phụ|4|Kho|a3
b3|Kiểm hàng trước khi đi|1|Chất lượng|b1,b2
# Lắp đặt
c1|Biện pháp an toàn, giàn giáo|2|An toàn|b3|-1
c2|Lắp khung, giá đỡ|3|Tổ cơ khí|b3,c1
c3|Lắp thiết bị chính|4|Tổ cơ khí|c2
c4|Đi dây, tủ điện|4|Tổ điện|c2|1
c5|Đấu nối|2|Tổ điện|c3,c4
# Chạy thử
d1|Kiểm tra an toàn điện|1|An toàn|c5
d2|Chạy thử, cân chỉnh|3|Kỹ thuật|d1
d3|Hướng dẫn vận hành|1|Kỹ thuật|d2
d4|Nghiệm thu, bàn giao|0|Kinh doanh|d3
# Sau bàn giao
e1|Kiểm tra sau một tháng|1|Kỹ thuật|d4|24
e2|Thu tiền bảo hành, đóng hồ sơ|2|Kế toán|e1` },
  { id: 'nhan-su', ten: 'Tuyển dụng, đào tạo', mo: 'Đợt tuyển, khoá đào tạo, thay quy trình', bt: 'gt-nhan-su', tuan: 'mon-fri', cot: 'Người làm', goi: 'Giai đoạn', da: 'Tuyển và đào tạo 10 nhân viên', dong: `
# Chuẩn bị
a1|Chốt vị trí, số lượng, mức lương|3|Nhân sự
a2|Viết mô tả công việc|2|Trưởng bộ phận|a1
a3|Duyệt kế hoạch tuyển|1|Ban giám đốc|a2
# Tìm ứng viên
b1|Đăng tin, chạy quảng cáo tuyển|2|Nhân sự|a3
b2|Nhận và lọc hồ sơ|12|Nhân sự|b1
b3|Gọi sơ vấn|8|Nhân sự|b2|-7
# Phỏng vấn
c1|Phỏng vấn vòng 1|6|Trưởng bộ phận|b3|-4
c2|Phỏng vấn vòng 2|4|Ban giám đốc|c1|-1
c3|Gửi thư mời nhận việc|2|Nhân sự|c2
c4|Ngày nhận việc|0|Nhân sự|c3|10
# Hội nhập và đào tạo
d1|Soạn tài liệu đào tạo|8|Đào tạo|a3
d2|Đào tạo chung|3|Đào tạo|c4,d1
d3|Kèm việc tại bộ phận|15|Trưởng bộ phận|d2
d4|Đánh giá giữa kỳ thử việc|2|Trưởng bộ phận|d2|18
# Kết thúc thử việc
e1|Đánh giá cuối kỳ|3|Trưởng bộ phận|d3,d4|15
e2|Ký hợp đồng chính thức|2|Nhân sự|e1` },
  { id: 'ke-toan', ten: 'Chốt sổ, quyết toán năm', mo: 'Khoá sổ, kiểm kê, báo cáo tài chính', bt: 'gt-ke-toan', tuan: 'mon-fri', cot: 'Người làm', goi: 'Phần việc', da: 'Quyết toán năm', dong: `
# Kiểm kê và đối chiếu
a1|Kiểm kê quỹ, kho, tài sản|4|Kho, Kế toán
a2|Đối chiếu ngân hàng|3|Kế toán ngân hàng
a3|Đối chiếu công nợ phải thu|6|Kế toán công nợ
a4|Đối chiếu công nợ phải trả|6|Kế toán công nợ
a5|Rà hoá đơn đầu vào, đầu ra|7|Kế toán thuế
# Khoá sổ
b1|Tính khấu hao, phân bổ|2|Kế toán tổng hợp|a1
b2|Tính lương, thưởng, bảo hiểm năm|5|Kế toán lương
b3|Bút toán điều chỉnh, kết chuyển|4|Kế toán tổng hợp|a2,a3,a4,a5,b1,b2
b4|Khoá sổ|0|Kế toán trưởng|b3
# Báo cáo
c1|Báo cáo tài chính|6|Kế toán tổng hợp|b4
c2|Thuyết minh báo cáo|4|Kế toán tổng hợp|c1|-2
c3|Quyết toán thuế TNDN|5|Kế toán thuế|c1
c4|Quyết toán thuế TNCN|5|Kế toán lương|b4
# Soát và nộp
d1|Kế toán trưởng soát|3|Kế toán trưởng|c2,c3,c4
d2|Giám đốc duyệt, ký|2|Ban giám đốc|d1
d3|Nộp báo cáo|0|Kế toán thuế|d2
d4|In sổ, lưu trữ|5|Kế toán tổng hợp|d3` },
];
export const TRONG: Nganh = { id: 'trong', ten: 'Bảng trắng', mo: 'Tự ghi từng việc, hoặc dán từ Excel', bt: 'gt-trong', tuan: 'mon-sat', cot: 'Người làm', goi: 'Giai đoạn', da: 'Dự án mới', dong: `
# Giai đoạn 1
a1|Việc đầu tiên|3|
a2|Việc tiếp theo|5||a1` };
export const nganh = (id: string) => NGANH.find((x) => x.id === id) ?? TRONG;

export function docMau(n: Nganh, bd: string): Viec[] {
  let g = 0; return n.dong.trim().split('\n').map((s) => {
    if (s.startsWith('#')) return viecMoi({ id: `g${++g}`, ten: s.slice(1).trim(), cap: 0, bd }); const [id, ten, ngay, nguoi, sau = '', cho = '0'] = s.split('|');
    return viecMoi({ id, ten, ngay: +ngay, nguoi: nguoi ?? '', sau: sau ? sau.split(',') : [], cho: +cho, bd });
  });
}
/** Kế hoạch mới theo mẫu của ngành */
export function tuMau(id: string, x: Partial<DuAn> = {}, bd = today()): DuAn { const n = nganh(id); return duAnMoi({ ten: n.da, nganh: n.id, tuan: n.tuan, cot: n.cot, viec: docMau(n, bd), ...x }); }
/** Kế hoạch mẫu đang chạy dở, chỉ để xem trước: có việc xong, việc đang làm, một việc chậm */
export function mauDangChay(id: string, homNay = today()): DuAn {
  let d = tuMau(id, {}, homNay); const t = xep(d, homNay), lui = Math.round((t.kt - t.bd) * 0.45); d = tuMau(id, {}, chu(buoc(t.c, so(homNay) - lui, 1))); d = chot(d, xep(d, homNay), d.viec[0].bd);
  const k = xep(d, homNay), dang = k.dong.filter((r) => !r.nhom && r.kh > 0 && r.kh < 100), cham = dang.sort((a, b) => b.v.ngay - a.v.ngay)[0]?.v.id;
  return { ...d, viec: d.viec.map((v, i) => ({ ...v, xong: k.dong[i].nhom ? 0 : v.id === cham ? Math.max(0, Math.round(k.dong[i].kh / 20) * 10) : Math.round(k.dong[i].kh / 10) * 10 })) };
}
