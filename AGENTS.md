# WoldTools: quy ước của dự án

- Không gửi file người dùng đi đâu. Mọi xử lý nằm trên trình duyệt; thư viện nặng chỉ nạp khi mở đúng công cụ.
- `src/tools/registry.ts` là nguồn duy nhất về danh sách công cụ. Mọi con số pháp luật nằm ở `src/lib/law.ts`, có ngày hiệu lực và nguồn.
- `Link` luôn để `prefetch={false}`, trang luôn dựng sẵn thành HTML tĩnh, để giữ lượt gọi Vercel thấp.
- Chữ trên giao diện là tiếng Việt đời thường, nút là động từ. Không dùng biểu tượng cảm xúc, màu loang, số liệu bịa.
- Màu dịu mắt, khớp logo: xanh `--pen`, nền `--desk`, vàng `--mark` chỉ để nhấn. Dùng lại lớp trong `src/app/css/nen.css`, không thêm màu mới. Biểu tượng lấy qua `<BT id>`, thêm ở `scripts/bieu-tuong.mjs`.
- Nền tối: `data-mau="toi"` ở thẻ `html`, đặt bởi `src/lib/mau.ts` trước khi vẽ trang, mặc định là sáng. Mỗi biến màu có hai giá trị ở đầu `nen.css`, nên trong CSS và trong `style` chỉ dùng biến, không ghi mã màu. Nền có chữ trắng ở trên dùng `--pen-f`, chữ và viền dùng `--pen`; mặt thẻ dùng `--paper`, ô nhập dùng `--o`. Tờ giấy (`.a4`, `.paper`, trang PDF), ô ký, mã QR và bản in luôn trắng. Đổi màu xong chạy `node tests/trinh-duyet/quet-mau.mjs toi` và `quet-mau.mjs sang` để đo độ tương phản.
- Yêu thích: danh sách nằm ở khoá `wt:ghim` (tên cũ, giữ để người đã ghim không mất), đổi qua `src/lib/usage.ts`, trang riêng là `/yeu-thich`. Menu chỉ có một dòng, không liệt kê từng công cụ.
- Trang `/dich-vu-lam-file` (địa chỉ cũ `/lam-file-excel` tự chuyển sang) là dịch vụ có phí, có màu riêng: xanh lá `--excel` thay cho `--pen` trong phạm vi `.xl` (`src/app/css/dich-vu.css`). Ở các trang khác vẫn dùng `--pen`. Loại việc, câu hỏi, bước xử lý, câu nhắn, đề bài đều nằm ở `src/lib/dich-vu.ts`; đổi dạng `deBai()` thì sửa cả skill `lam-file-excel`. Khách gõ gì vào phiếu cũng được, nên trong đề bài mọi dòng của khách có dấu `|` ở đầu, và đề bài không kèm tên, số điện thoại (trang Giới thiệu đã hứa như vậy). Chỉ ghi giá, thời hạn, cam kết khi chủ web đã chốt.
- Công cụ có trường `thu` trong `registry.ts` (hiện chỉ có `tien-do-du-an`) phải đăng ký mới dùng được. `ToolHost` tự bọc bằng `KhoaThu`: chưa đăng nhập thì mời đăng ký kèm bản xem thử, bấm bắt đầu mới tính ngày, hết ngày thì còn xem, in, tải chứ không sửa. Hạn nằm ở bảng `dung_thu`, máy chủ tự chặn ghi khi quá hạn; mở thêm ngày ở Quản trị, tab Dùng thử. Bên trong công cụ hỏi `useSua()`. Chỗ nào viết "miễn phí, không cần tài khoản" thì nhớ còn ngoại lệ này.
- Tiến độ dự án: `src/lib/gantt.ts` chỉ tính, `gantt-mau.ts` là mẫu ngành, `gantt-ve.ts` vẽ SVG dùng chung cho màn hình, ảnh, bản in, `gantt-excel.ts` ghi và đọc file. Công thức trong file Excel phải ra đúng như web tính, và phải là hàm Google Trang tính cũng có. Mỗi việc cất thành một dòng cách nhau bằng tab; hai máy cùng sửa thì `tron()` ghép theo từng ô của dòng đó, nên thêm ô mới thì thêm ở cuối, đừng đổi thứ tự. Lớp CSS riêng bắt đầu bằng `gt-` hoặc `f-`, đừng dùng tên chung như `.xong`, `.nho`.
- Đưa lên Google: `src/lib/google.ts`, chạy khi có biến `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, chỉ xin quyền `drive.file`; chưa có biến thì hộp thoại chỉ cách làm tay. File đưa lên qua API mang múi giờ Mỹ nên `TODAY()` chậm một ngày, `gioViet()` đổi lại ngay sau khi đưa lên. CSP trong `next.config.ts` cũng mở theo biến này.
- Thử phần cần đăng nhập bằng `tests/trinh-duyet/may-gia.mjs` (tài khoản và máy chủ giả), không tạo tài khoản thật.
- Số liệu gửi về chỉ là số cộng dồn theo ngày qua `ghi()` ở `src/lib/so-lieu.ts`. Không gửi tên file, nội dung, mã nhận diện. Đếm thêm thứ gì thì ghi vào mục Bảo mật của `/gioi-thieu`.
- Số nhập kiểu Việt Nam (`12.500.000`, `12,5`, `1tr5`) đọc bằng `parseNum`, không dùng `Number()`.
- Thao tác kéo phải chạy được bằng ngón tay (`touch-action`, `pointercancel`), thử bằng `tests/trinh-duyet/thu-cham.mjs`.
- Kho mã công khai: không ghi khoá bí mật, mật khẩu, email quản trị vào bất cứ file nào.
- Chỉ đẩy lên khi `npm run typecheck`, `npm test` và `node tests/trinh-duyet/chay.mjs` đều đạt.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
