import type { Metadata } from 'next';
import Link from 'next/link';
import { Crumb } from '@/components/Rows';
import { vn } from '@/lib/dates';
import { DV } from '@/lib/dv';
import { LAW_CHECKED } from '@/lib/law';
import { hasCloud } from '@/lib/supabase';
import { MAU } from '@/templates/list';
import { TOOLS } from '@/tools/registry';
export const metadata: Metadata = { title: 'Giới thiệu, bảo mật, điều khoản', description: 'WoldTools là gì, file của bạn được xử lý ở đâu, web lưu những gì và điều khoản sử dụng.', alternates: { canonical: '/gioi-thieu' } };
/** Phần mềm nguồn mở đang dùng: tên, giấy phép, địa chỉ */
const OSS: [string, string, string][] = [
  ['Next.js, React', 'MIT', 'https://github.com/vercel/next.js'], ['PDF.js', 'Apache 2.0', 'https://github.com/mozilla/pdf.js'], ['pdf-lib (bản cantoo), fontkit', 'MIT', 'https://github.com/cantoo-scribe/pdf-lib'], ['Tesseract.js', 'Apache 2.0', 'https://github.com/naptha/tesseract.js'], ['MediaPipe và mẫu Selfie Segmentation', 'Apache 2.0', 'https://github.com/google-ai-edge/mediapipe'],
  ['SheetJS', 'Apache 2.0', 'https://sheetjs.com'], ['ExcelJS', 'MIT', 'https://github.com/exceljs/exceljs'], ['docx', 'MIT', 'https://github.com/dolanmiu/docx'], ['docxtemplater, PizZip', 'MIT', 'https://github.com/open-xml-templating/docxtemplater'], ['docx-preview', 'Apache 2.0', 'https://github.com/VolodymyrBaydalka/docxjs'], ['Mammoth', 'BSD 2-Clause', 'https://github.com/mwilliamson/mammoth.js'],
  ['heic-to (libheif)', 'LGPL 3.0', 'https://github.com/hoppergee/heic-to'], ['JSZip', 'MIT', 'https://github.com/Stuk/jszip'], ['jsQR', 'Apache 2.0', 'https://github.com/cozmo/jsQR'], ['node-qrcode', 'MIT', 'https://github.com/soldair/node-qrcode'], ['JsBarcode', 'MIT', 'https://github.com/lindell/JsBarcode'], ['jsdiff', 'BSD 3-Clause', 'https://github.com/kpdecker/jsdiff'], ['supabase-js', 'MIT', 'https://github.com/supabase/supabase-js'],
  ['Biểu tượng Lucide', 'ISC', 'https://lucide.dev'], ['Phông IBM Plex Sans, Be Vietnam Pro', 'OFL 1.1', 'https://fonts.google.com'], ['Phông Tinos', 'OFL 1.1', 'https://fonts.google.com/specimen/Tinos'],
];
export default function Page() {
  return <div className="wrap"><Crumb items={[['Trang chủ', '/'], ['Giới thiệu']]} /><article className="prose" style={{ paddingBottom: 30 }}>
    <h1>Giới thiệu WoldTools</h1>
    <p style={{ marginTop: 10 }}>WoldTools gom những việc lặt vặt của dân văn phòng vào một chỗ: {TOOLS.length} công cụ cho PDF, Word, Excel, lương, thuế, scan, ảnh thẻ, mã QR và {MAU.length} mẫu Word, Excel tiếng Việt. Công cụ và mẫu đều miễn phí, không giới hạn lượt dùng, không cần cài đặt, không bắt mở tài khoản. Riêng <Link href="/cong-cu/tien-do-du-an" prefetch={false}>Tiến độ dự án</Link> là công cụ chuyên sâu, cần tài khoản và dùng thử 3 ngày. Cần file Excel hay trang web làm riêng cho việc của mình thì bạn <Link href={DV.duong} prefetch={false}>nhờ {DV.nguoi} làm</Link>, phần này có phí và luôn báo giá trước.</p>
    <p>Hầu hết công cụ chạy được trên cả máy tính và điện thoại. Dùng thường xuyên thì bạn <Link href="/tai-app" prefetch={false}>cài WoldTools vào máy</Link> để mở như một ứng dụng.</p>
    <h2>Số liệu lương, thuế, bảo hiểm</h2>
    <p>Mức lương, giảm trừ, biểu thuế và tỷ lệ bảo hiểm được đối chiếu với văn bản đang có hiệu lực vào ngày {vn(LAW_CHECKED)}. Dưới mỗi kết quả có ghi văn bản làm căn cứ để bạn tra lại. Kết quả dùng để ước tính; khi khai thuế, chốt sổ hay tranh chấp, hãy theo văn bản và cơ quan có thẩm quyền.</p>
    <h2 id="bao-mat">Bảo mật</h2>
    <p><b className="b">File của bạn không rời khỏi máy.</b> Khi bạn gộp PDF, đọc chữ trong ảnh hay tính bảng lương, trình duyệt tự làm việc đó. Web không tải file lên máy chủ nào. Bạn có thể tự kiểm: mở công cụ xong, tắt mạng rồi mới chọn file, phần lớn công cụ vẫn chạy.</p>
    <ul>
      <li>Công cụ đọc chữ từ ảnh và tách nền tải thêm bộ nhận dạng từ kho mã nguồn mở jsDelivr ở lần đầu. Đây là tải về, ảnh của bạn không gửi đi.</li>
      <li>Công cụ vừa dùng, danh sách yêu thích, màu sáng tối bạn chọn và thông tin công ty điền trong mẫu được nhớ trên trình duyệt của bạn. Xoá dữ liệu trình duyệt là hết.{hasCloud && ' Khi bạn đăng nhập, danh sách yêu thích còn được lưu trong tài khoản để mở máy nào cũng có.'}</li>
      {hasCloud && <><li>Web đếm số theo ngày để biết chỗ nào cần làm tốt hơn: lượt mở từng công cụ, giờ mở, lượt làm xong hoặc báo lỗi, khách mới hay quay lại, dùng điện thoại hay máy tính, tới từ đâu (như Google, Facebook), lượt mở bảng mời cà phê, lượt cài app và lượt mở trang, bấm Zalo, gửi phiếu ở mục {DV.ten}. Đây là số cộng dồn, không gắn với ai, không kèm tên file hay nội dung file. Web không có cookie quảng cáo.</li>
        <li>Từ bạn gõ ở ô tìm chỉ được ghi lại khi web chưa có công cụ đó. Từ có @, có từ 4 chữ số trở lên hoặc trông như tên file thì bị bỏ ngay trên máy bạn. Để chặn gửi dồn dập, riêng việc này máy chủ giữ một mã tính ra từ địa chỉ mạng, không đọc ngược lại được, trong khoảng 2 ngày.</li>
        <li>Bật Không theo dõi (Do Not Track) trong trình duyệt thì web không đếm gì.</li>
        <li id="phieu-excel">Nếu bạn gửi phiếu ở mục {DV.ten}, web lưu tên, số Zalo, nội dung bạn viết, ngày cần, giá đã báo và ghi chú trong lúc làm, để liên hệ và làm việc bạn nhờ. {DV.nguoi} và người quản trị web đọc được các phần này. Khi làm, {DV.nguoi} có dùng trợ lý AI: nội dung bạn viết, giá, ghi chú và file bạn gửi có thể được đưa cho trợ lý đọc; tên và số Zalo ghi trong phiếu thì không đưa kèm. Vì vậy bạn nên đổi tên người, số tiền thật trước khi viết vào phiếu hoặc gửi file. Ai có mã phiếu thì xem được tiến độ, ngày hẹn và lời nhắn, không xem được tên, số điện thoại hay nội dung. Phiếu tự xoá một năm sau khi xong hoặc dừng; muốn xoá sớm hơn, bạn nhắn Zalo {DV.so} kèm mã phiếu. Để chặn gửi dồn dập, máy chủ giữ một mã tính ra từ địa chỉ mạng trong khoảng 2 ngày.</li>
        <li>Nếu bạn mở tài khoản, web lưu email, tên, mật khẩu ở dạng mã hoá một chiều, danh sách yêu thích và những gì bạn ghi trong Sổ tay, trên máy chủ Supabase đặt tại Seoul, Hàn Quốc. Trang quản trị không đọc được nội dung sổ tay. Dù vậy, đừng ghi mật khẩu ngân hàng hay giấy tờ mật vào đó. Khi bạn bấm Quên mật khẩu, thư đặt lại mật khẩu được gửi qua Gmail tới email của bạn.</li>
        <li>Kế hoạch bạn lập trong công cụ Tiến độ dự án nằm trong tài khoản của bạn, cùng chỗ với Sổ tay. Trang quản trị chỉ thấy bạn bắt đầu dùng thử ngày nào, hết hạn ngày nào, có mấy dự án và sửa lần cuối lúc nào, không đọc được nội dung kế hoạch.{!!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID && ' Khi bạn bấm Đưa lên Google, trình duyệt gửi file thẳng vào Google Drive của bạn, không qua máy chủ WoldTools. Web chỉ xin quyền với những file do chính nó tạo, không xem được file khác trong Drive, và không lưu chìa khoá Google của bạn.'}</li>
        <li>Bạn tự xoá được tài khoản ở trang Tài khoản. Xoá là mất hẳn mọi dữ liệu đi kèm.</li></>}
      <li>Như mọi trang web, máy chủ Vercel nhận địa chỉ mạng và loại trình duyệt khi bạn mở trang.</li>
    </ul>
    <h2 id="dieu-khoan">Điều khoản</h2>
    <ul>
      <li>Công cụ và mẫu được dùng miễn phí cho việc riêng lẫn việc công ty. Công cụ Tiến độ dự án cần tài khoản, dùng thử 3 ngày tính từ lúc bạn bấm bắt đầu; hết hạn thì kế hoạch vẫn còn, bạn vẫn xem, in và tải về được. Riêng file, trang web làm theo yêu cầu có phí, tính theo báo giá mà bạn đã đồng ý.</li>
      <li>Hãy mở lại file kết quả và đọc kỹ trước khi ký, nộp hoặc gửi đi. Giữ bản gốc cho tới khi chắc chắn bản mới đúng.</li>
      <li>Mẫu hợp đồng, quyết định, đơn từ là bản tham khảo, không thay cho tư vấn pháp lý.</li>
      <li>Không dùng công cụ để làm giả giấy tờ, chữ ký, con dấu của người khác hoặc sửa tài liệu mà bạn không có quyền.</li>
      <li>Web có thể tạm dừng để sửa chữa. Dữ liệu quan trọng trong Sổ tay nên sao lưu ra file.</li>
    </ul>
    <h2 id="nguon-mo">Phần mềm nguồn mở</h2>
    <p>WoldTools làm được là nhờ những dự án sau. Cảm ơn những người đã viết ra chúng.</p>
    <ul>{OSS.map(([n, l, u]) => <li key={n}><a href={u} rel="noopener">{n}</a>, giấy phép {l}</li>)}</ul>
    <p>Web nhanh và đỡ việc cho bạn thì bạn có thể <Link href="/ung-ho" prefetch={false}>ủng hộ một khoản tuỳ ý</Link>{hasCloud && <>. Có gì sai hay thiếu, bạn <Link href="/gop-y" prefetch={false}>gửi góp ý</Link> giúp nhé</>}.</p>
  </article></div>;
}
