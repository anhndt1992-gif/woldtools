# WoldTools: quy ước của dự án

- Không gửi file người dùng đi đâu. Mọi xử lý nằm trên trình duyệt; thư viện nặng chỉ nạp khi mở đúng công cụ.
- `src/tools/registry.ts` là nguồn duy nhất về danh sách công cụ. Mọi con số pháp luật nằm ở `src/lib/law.ts`, có ngày hiệu lực và nguồn.
- `Link` luôn để `prefetch={false}`, trang luôn dựng sẵn thành HTML tĩnh, để giữ lượt gọi Vercel thấp.
- Chữ trên giao diện là tiếng Việt đời thường, nút là động từ. Không dùng biểu tượng cảm xúc, màu loang, số liệu bịa.
- Màu dịu mắt, khớp logo: xanh `--pen`, nền `--desk`, vàng `--mark` chỉ để nhấn. Dùng lại lớp trong `src/app/css/nen.css`, không thêm màu mới. Biểu tượng lấy qua `<BT id>`, thêm ở `scripts/bieu-tuong.mjs`.
- Trang `/lam-file-excel` là dịch vụ có phí, có màu riêng: xanh lá `--excel` thay cho `--pen` trong phạm vi `.xl` (`src/app/css/dich-vu.css`). Ở các trang khác vẫn dùng `--pen`. Loại việc, câu hỏi, bước xử lý, câu nhắn, đề bài đều nằm ở `src/lib/dich-vu.ts`; đổi dạng `deBai()` thì sửa cả skill `lam-file-excel`. Khách gõ gì vào phiếu cũng được, nên trong đề bài mọi dòng của khách có dấu `|` ở đầu, và đề bài không kèm tên, số điện thoại (trang Giới thiệu đã hứa như vậy). Chỉ ghi giá, thời hạn, cam kết khi chủ web đã chốt.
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
