import type { Role } from '@/tools/registry';
export type MauInfo = { slug: string; name: string; kind: 'word' | 'excel'; group: string; desc: string; kw: string; roles: Role[] };
const w = (slug: string, name: string, group: string, desc: string, kw: string, roles: Role[]): MauInfo => ({ slug, name, kind: 'word', group, desc, kw, roles });
const x = (slug: string, name: string, desc: string, kw: string, roles: Role[]): MauInfo => ({ slug, name, kind: 'excel', group: 'Bảng Excel có sẵn công thức', desc, kw, roles });
const HC = 'Văn bản hành chính', NS = 'Nhân sự, đơn từ', TC = 'Tiền nong, bàn giao', HD = 'Hợp đồng';
/** Chỉ thông tin để tìm và liệt kê. Nội dung mẫu Word nằm ở word.ts, mẫu Excel do scripts/mau-excel.mjs tạo ra. */
export const MAU: MauInfo[] = [
  w('cong-van', 'Công văn', HC, 'Công văn gửi khách hàng, đối tác, cơ quan nhà nước.', 'official letter gửi thư văn thư', ['hanh-chinh']),
  w('thong-bao', 'Thông báo nội bộ', HC, 'Thông báo nghỉ lễ, thay đổi giờ làm, quy định mới.', 'nghỉ lễ tết nhân viên', ['hanh-chinh', 'nhan-su']),
  w('to-trinh', 'Tờ trình', HC, 'Trình sếp duyệt mua sắm, chi phí, kế hoạch.', 'xin phê duyệt đề xuất mua sắm kinh phí', ['hanh-chinh']),
  w('bien-ban-hop', 'Biên bản họp', HC, 'Ghi nội dung họp, kết luận và bảng phân công việc.', 'cuộc họp meeting minutes phân công', ['hanh-chinh', 'giao-vien']),
  w('giay-moi-hop', 'Giấy mời họp', HC, 'Mời họp, mời dự sự kiện, mời phụ huynh.', 'thư mời hội nghị phụ huynh', ['hanh-chinh', 'giao-vien']),
  w('giay-gioi-thieu', 'Giấy giới thiệu', HC, 'Cử người đi liên hệ công tác, làm thủ tục.', 'liên hệ công tác cử đi', ['hanh-chinh']),
  w('giay-uy-quyen', 'Giấy uỷ quyền', HC, 'Uỷ quyền giữa hai cá nhân, có căn cước hai bên.', 'ủy quyền làm thay thủ tục cá nhân', ['hanh-chinh', 'sinh-vien']),
  w('bao-cao-cong-viec', 'Báo cáo công việc', HC, 'Báo cáo tuần, tháng: việc đã làm, kế hoạch, đề xuất.', 'báo cáo tuần tháng tiến độ report', ['hanh-chinh', 'sinh-vien']),
  w('quyet-dinh-bo-nhiem', 'Quyết định bổ nhiệm', NS, 'Bổ nhiệm trưởng phòng, quản lý, kế toán trưởng.', 'bổ nhiệm chức vụ thăng chức', ['nhan-su']),
  w('quyet-dinh-khen-thuong', 'Quyết định khen thưởng', NS, 'Khen thưởng cá nhân, tập thể kèm danh sách và tiền thưởng.', 'khen thưởng thi đua', ['nhan-su']),
  w('quyet-dinh-nghi-viec', 'Quyết định chấm dứt hợp đồng lao động', NS, 'Dùng khi nhân viên nghỉ việc hoặc hết hạn hợp đồng.', 'nghỉ việc thôi việc sa thải', ['nhan-su']),
  w('don-xin-nghi-phep', 'Đơn xin nghỉ phép', NS, 'Nghỉ phép năm, nghỉ việc riêng, có người nhận bàn giao.', 'nghỉ phép leave nghỉ ốm việc riêng', ['nhan-su', 'sinh-vien', 'giao-vien']),
  w('don-xin-nghi-viec', 'Đơn xin nghỉ việc', NS, 'Đơn thôi việc lịch sự, ghi rõ ngày nghỉ và bàn giao.', 'thôi việc từ chức resign', ['nhan-su', 'sinh-vien']),
  w('don-xin-viec', 'Đơn xin việc', NS, 'Đơn ứng tuyển gọn, đúng ý nhà tuyển dụng cần.', 'ứng tuyển cover letter hồ sơ', ['sinh-vien']),
  w('thu-moi-nhan-viec', 'Thư mời nhận việc', NS, 'Gửi ứng viên trúng tuyển: chức danh, lương, ngày bắt đầu.', 'offer letter tuyển dụng', ['nhan-su']),
  w('xac-nhan-cong-tac', 'Giấy xác nhận công tác, thu nhập', NS, 'Để nhân viên làm visa, vay ngân hàng, học tập.', 'xác nhận lương visa vay vốn nhân viên', ['nhan-su', 'sinh-vien']),
  w('ban-tuong-trinh', 'Bản tường trình', NS, 'Trình bày sự việc xảy ra, dùng cho công ty, trường học.', 'kiểm điểm giải trình sự việc', ['nhan-su', 'sinh-vien']),
  w('de-nghi-thanh-toan', 'Giấy đề nghị thanh toán', TC, 'Kê từng khoản, tự cộng tiền và viết bằng chữ.', 'thanh toán hoàn tiền chi phí công tác', ['ke-toan', 'hanh-chinh']),
  w('de-nghi-tam-ung', 'Giấy đề nghị tạm ứng', TC, 'Xin tạm ứng tiền đi công tác, mua hàng.', 'tạm ứng công tác phí', ['ke-toan', 'hanh-chinh']),
  w('bien-ban-ban-giao', 'Biên bản bàn giao', TC, 'Bàn giao tài sản, hồ sơ, công việc khi nghỉ hoặc chuyển việc.', 'bàn giao tài sản thiết bị công việc', ['hanh-chinh', 'nhan-su']),
  w('giay-bien-nhan', 'Giấy biên nhận tiền', TC, 'Xác nhận đã nhận tiền giữa hai người.', 'nhận tiền đặt cọc receipt', ['ban-hang', 'ke-toan']),
  w('giay-vay-tien', 'Giấy vay tiền', TC, 'Vay tiền giữa cá nhân: số tiền, lãi, hạn trả.', 'vay mượn nợ hợp đồng vay', ['ban-hang', 'sinh-vien']),
  w('hop-dong-lao-dong', 'Hợp đồng lao động', HD, 'Đủ các mục bắt buộc theo Bộ luật Lao động 2019.', 'hđlđ ký hợp đồng nhân viên', ['nhan-su']),
  w('hop-dong-thu-viec', 'Hợp đồng thử việc', HD, 'Thời gian, lương thử việc và cách kết thúc thử việc.', 'thử việc probation', ['nhan-su']),
  w('hop-dong-dich-vu', 'Hợp đồng dịch vụ', HD, 'Thuê làm dịch vụ, thiết kế, vận chuyển, tư vấn.', 'cung cấp dịch vụ cộng tác viên', ['ban-hang', 'hanh-chinh']),
  w('hop-dong-mua-ban', 'Hợp đồng mua bán hàng hoá', HD, 'Có bảng hàng, tự tính thuế và tổng tiền.', 'mua bán hàng hóa kinh tế nguyên tắc', ['ban-hang', 'ke-toan']),
  w('hop-dong-thue-nha', 'Hợp đồng thuê nhà', HD, 'Thuê nhà, phòng trọ, mặt bằng: cọc, điện nước, trả nhà.', 'thuê phòng trọ mặt bằng văn phòng', ['ban-hang', 'sinh-vien']),
  w('bien-ban-thanh-ly', 'Biên bản nghiệm thu, thanh lý hợp đồng', HD, 'Xác nhận đã làm xong, số tiền còn lại, kết thúc hợp đồng.', 'nghiệm thu thanh lý kết thúc', ['ban-hang', 'ke-toan']),
  x('bang-cham-cong', 'Bảng chấm công', 'Gõ tháng, năm là tự ra ngày và thứ, tự cộng công, tăng ca, nghỉ phép.', 'chấm công tháng ngày công attendance', ['nhan-su']),
  x('bang-luong', 'Bảng lương', 'Tự tính bảo hiểm, thuế TNCN 5 bậc, thực lĩnh cho từng người.', 'lương payroll bhxh tncn thực lĩnh', ['nhan-su', 'ke-toan']),
  x('danh-sach-nhan-vien', 'Danh sách nhân viên', 'Tự tính tuổi, thâm niên, báo sinh nhật và hợp đồng sắp hết hạn.', 'hồ sơ nhân sự sinh nhật hợp đồng', ['nhan-su']),
  x('danh-gia-kpi', 'Đánh giá KPI', 'Mục tiêu, trọng số, kết quả, tự chấm điểm và xếp loại.', 'kpi okr đánh giá xếp loại', ['nhan-su', 'hanh-chinh']),
  x('so-thu-chi', 'Sổ quỹ thu chi', 'Ghi từng khoản, tự tính số dư và tổng theo tháng, theo mục.', 'thu chi tiền mặt quỹ sổ quỹ', ['ke-toan', 'ban-hang']),
  x('theo-doi-cong-no', 'Theo dõi công nợ', 'Biết ai còn nợ, nợ bao nhiêu, quá hạn mấy ngày.', 'công nợ phải thu phải trả quá hạn', ['ke-toan', 'ban-hang']),
  x('nhap-xuat-ton', 'Nhập xuất tồn kho', 'Ghi phiếu nhập, xuất; tồn kho tự tính, hàng sắp hết tự báo đỏ.', 'kho hàng tồn kho inventory', ['ke-toan', 'ban-hang']),
  x('so-doanh-thu', 'Sổ doanh thu bán hàng', 'Ghi doanh thu hằng ngày, tự cộng tháng, quý, năm và báo ngưỡng 1 tỷ.', 'hộ kinh doanh doanh thu bán hàng', ['ban-hang']),
  x('khau-hao-tai-san-co-dinh', 'Bảng khấu hao tài sản', 'Khấu hao đường thẳng từng tài sản, hao mòn luỹ kế, giá trị còn lại.', 'khấu hao tscđ tài sản cố định', ['ke-toan']),
  x('tien-do-cong-viec', 'Tiến độ công việc', 'Danh sách việc kèm lịch dạng thanh (Gantt), việc trễ tự báo đỏ.', 'gantt kế hoạch dự án tiến độ', ['hanh-chinh', 'sinh-vien']),
  x('lich-phan-ca', 'Lịch phân ca', 'Xếp ca theo tuần, tự đếm số ca và số giờ của từng người.', 'xếp ca trực ca làm việc', ['nhan-su', 'ban-hang']),
  x('bang-diem-lop', 'Bảng điểm lớp', 'Nhập điểm hệ số 1, 2, 3; tự tính trung bình, xếp hạng, thống kê.', 'điểm học sinh trung bình môn xếp hạng', ['giao-vien']),
  x('chi-tieu-gia-dinh', 'Chi tiêu gia đình', 'Đặt hạn mức từng khoản, biết đã tiêu bao nhiêu và còn lại.', 'chi tiêu cá nhân ngân sách tiết kiệm', ['sinh-vien']),
];
export const MAU_MAP: Record<string, MauInfo> = Object.fromEntries(MAU.map((m) => [m.slug, m]));
export const MAU_GROUPS = [...new Set(MAU.map((m) => m.group))];
