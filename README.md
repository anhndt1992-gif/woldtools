# WoldTools

Web công cụ văn phòng tiếng Việt: PDF, Word, Excel, lương, thuế, scan, ảnh thẻ, VietQR. 118 công cụ và 41 mẫu Word, Excel. Dùng miễn phí, không giới hạn lượt, không cần mở tài khoản; riêng công cụ Tiến độ dự án (sơ đồ Gantt) cần đăng ký và cho dùng thử 3 ngày. Cài được vào điện thoại và máy tính.

Web: https://woldtools.vercel.app

File người dùng mở được xử lý ngay trên trình duyệt, không tải lên máy chủ. Máy chủ chỉ giữ sổ tay của người có đăng nhập, góp ý, phiếu của Dịch vụ làm file và số liệu cộng dồn theo ngày (không kèm danh tính).

## Chạy trên máy

Cần Node 22 trở lên và Google Chrome (chỉ dùng cho phần thử trên trình duyệt).

```bash
npm install
cp .env.example .env.local   # để trống phần Supabase cũng chạy được
npm run dev
```

## Kiểm tra trước khi đưa lên

```bash
npm run typecheck
npm test                                    # phần tính toán, mẫu, quyền trên cơ sở dữ liệu

npm run build
npx next start --port 4123                  # để chạy ở một cửa sổ khác
node tests/trinh-duyet/lam-file.mjs         # tạo file mẫu, chỉ cần làm một lần
node tests/trinh-duyet/chay.mjs             # mở từng công cụ trên Chrome, thả file thật, kiểm file tải về
RONG=360 node tests/trinh-duyet/chay.mjs    # chạy lại ở khổ điện thoại
node tests/trinh-duyet/quet-man-hinh.mjs    # mọi trang ở 6 khổ màn hình
```

`chay.mjs` nhận thêm một biểu thức để lọc, ví dụ `node tests/trinh-duyet/chay.mjs "gop-pdf|nen-pdf"`. Vòng đời tài khoản có phép thử riêng ở `tests/trinh-duyet/tai-khoan.mjs`; nó ghi vào cơ sở dữ liệu thật rồi tự dọn nên không nằm trong lượt chạy chung.

Đưa lên web xong thì chạy thêm `BASE=https://woldtools.vercel.app node tests/trinh-duyet/ngoai-tuyen.mjs`: lưu sẵn vào máy, ngắt mạng rồi mở công cụ. Vercel đặt file mã ở thư mục khác với bản chạy ở máy nên phần này phải thử trên web thật.

## Cấu trúc

| Chỗ | Có gì |
|---|---|
| `src/tools/registry.ts` | Danh sách công cụ: tên, mô tả, từ khoá tìm kiếm, cách dùng. Thêm công cụ thì bắt đầu ở đây |
| `src/tools/impl/` | Giao diện từng nhóm công cụ, chỉ tải khi mở đúng trang |
| `src/tools/calc/` | 33 máy tính lương, thuế, tài chính, ngày giờ |
| `src/tools/nhom.ts` | Cách chia nhỏ các nhóm đông công cụ |
| `src/app/css/` | CSS viết tay, mỗi mảng một file. Màu, nút, ô nhập ở `nen.css` |
| `scripts/bieu-tuong.mjs` | Chọn biểu tượng cho từng công cụ rồi gom thành một file SVG |
| `src/lib/law.ts` | Mọi con số pháp luật, có ngày hiệu lực và văn bản nguồn |
| `src/lib/` | Phần xử lý dùng chung: PDF, Excel, ảnh, đọc chữ, âm lịch, VietQR |
| `src/templates/` | 28 mẫu Word và 13 mẫu Excel |
| `src/components/so-tay/` | Sổ tay: việc cần làm, ghi chú, danh bạ, thu chi |
| `src/components/quan-tri/` | Trang quản trị: số liệu, phiếu dịch vụ, góp ý, tài khoản, thông báo |
| `src/lib/dich-vu.ts`, `src/components/dich-vu/` | Dịch vụ làm file, làm web: loại việc, phiếu yêu cầu, xem tiến độ |
| `src/lib/gantt*.ts`, `src/components/gantt/` | Tiến độ dự án: tính ngày, mẫu ngành, vẽ sơ đồ, file Excel |
| `src/lib/quyen.ts`, `src/components/KhoaThu.tsx` | Khoá và hạn dùng thử của công cụ cần tài khoản |
| `src/lib/so-lieu.ts` | Đếm ẩn danh theo ngày |
| `public/sw.js` | Giúp cài web vào máy và mở được khi mất mạng |
| `supabase/` | Bảng, quyền truy cập và hàm máy chủ `tai-khoan` |

## Khi luật thay đổi

Lương tối thiểu, lương cơ sở, giảm trừ gia cảnh, thuế suất và ngày nghỉ lễ đều nằm trong `src/lib/law.ts` và `src/lib/dates.ts`. Thêm mốc mới kèm ngày hiệu lực, giữ nguyên mốc cũ để người dùng vẫn tính được kỳ trước. Sau đó sửa ví dụ trong `tests/calc.test.ts`, chạy `npm test`, rồi đổi ngày đối chiếu ghi ở `src/lib/law.ts`.

## Cơ sở dữ liệu

Bảng và quyền nằm trong `supabase/migrations`, áp theo thứ tự tên file. `tests/db.test.ts` dựng một Postgres tạm trong bộ nhớ, áp đủ các file này rồi thử quyền của khách, người dùng và quản trị viên.

Thư quên mật khẩu do hàm `tai-khoan` gửi qua Gmail của quản trị viên (cổng 465, vì Supabase chặn 25 và 587). Mã ứng dụng Gmail để ở Supabase, mục Edge Functions, Secrets, tên `GMAIL_APP_PASSWORD`. Chưa có mã hoặc Gmail từ chối thì yêu cầu tự chuyển vào tab Góp ý của trang quản trị. Kiểm bằng nút "Gửi thư thử cho tôi" ở tab Tài khoản.

Đăng ký tài khoản đi qua hàm `tai-khoan` vì phần tự đăng ký của Supabase đã tắt. Quyền quản trị được gán trong bảng `ho_so`; người dùng không tự đổi được.

## Đưa lên mạng

Web chạy trên Vercel, khai báo các biến trong `.env.example`. Mỗi ngày Vercel gọi `/api/nhip` một lần để dọn dữ liệu cũ và giữ cơ sở dữ liệu gói miễn phí không bị tạm dừng.

Muốn nút Đưa lên Google của công cụ Tiến độ dự án chạy thẳng thì vào Google Cloud tạo OAuth Client ID loại Web, bật Google Drive API và Google Sheets API (để đặt giờ Việt Nam cho file), thêm địa chỉ web vào mục Authorized JavaScript origins, rồi khai `NEXT_PUBLIC_GOOGLE_CLIENT_ID` trên Vercel và dựng lại.

## Phần của người khác

Phông IBM Plex Sans, Be Vietnam Pro và Tinos theo giấy phép SIL OFL 1.1 (`public/fonts/OFL.txt`). Bộ tách nền `public/models/selfie_segmenter.tflite` của MediaPipe theo Apache 2.0. Biểu tượng lấy từ Lucide theo giấy phép ISC. Các thư viện nằm trong `package.json`, mỗi thư viện giữ giấy phép riêng của nó.
