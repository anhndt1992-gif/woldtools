// Lời thư gửi từ web. Tách riêng để thử được mà không cần máy chủ.
export const WEB = 'https://woldtools.vercel.app';
export type Thu = { subject: string; text: string; html: string };
const an = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Google hiện mã ứng dụng thành 4 cụm có dấu cách; chép kiểu nào cũng nhận. Sai dạng thì trả về rỗng. */
export const gonMa = (s: string | undefined) => { const m = (s ?? '').replace(/[\s"'-]/g, '').toLowerCase(); return /^[a-z]{16}$/.test(m) ? m : ''; };

const khung = (than: string) => `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;padding:24px 12px;background:#eef1f7;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#1c2333"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border:1px solid #d8deea;border-radius:12px"><tr><td style="padding:28px 28px 24px"><p style="margin:0 0 18px;font-size:18px;font-weight:bold;color:#2239a8">WoldTools</p>${than}</td></tr></table><p style="margin:14px 0 0;font-size:13px;color:#5b6478">Thư tự động từ <a href="${WEB}" style="color:#5b6478">woldtools.vercel.app</a></p></td></tr></table></body></html>`;

/** Mã nằm sau dấu # để trình duyệt không gửi nó lên máy chủ web khi mở liên kết */
export function thuDatLai(ma: string, ten = ''): Thu {
  const link = `${WEB}/dang-nhap#dat-lai=${encodeURIComponent(ma)}`, chao = ten.trim() ? `Chào ${ten.trim()},` : 'Chào bạn,';
  return {
    subject: 'Đặt lại mật khẩu WoldTools',
    text: `${chao}\n\nCó người vừa bấm Quên mật khẩu cho tài khoản WoldTools dùng email này. Mở liên kết dưới đây để đặt mật khẩu mới:\n\n${link}\n\nLiên kết dùng được một lần, trong 1 giờ. Nếu bạn bấm nhiều lần thì chỉ thư mới nhất dùng được.\n\nKhông phải bạn bấm thì cứ bỏ qua thư này, mật khẩu cũ vẫn giữ nguyên.\n\nWoldTools`,
    html: khung(`<p style="margin:0 0 12px">${an(chao)}</p><p style="margin:0 0 20px">Có người vừa bấm Quên mật khẩu cho tài khoản WoldTools dùng email này. Bấm nút dưới đây để đặt mật khẩu mới.</p><p style="margin:0 0 20px"><a href="${an(link)}" style="display:inline-block;padding:13px 22px;background:#2239a8;border-radius:8px;color:#ffffff;font-weight:bold;text-decoration:none">Đặt mật khẩu mới</a></p><p style="margin:0 0 12px;font-size:14px;color:#5b6478">Nút dùng được một lần, trong 1 giờ. Nếu bạn bấm nhiều lần thì chỉ thư mới nhất dùng được.</p><p style="margin:0 0 12px;font-size:14px;color:#5b6478">Không phải bạn bấm thì cứ bỏ qua thư này, mật khẩu cũ vẫn giữ nguyên.</p><p style="margin:0;font-size:13px;color:#5b6478;word-break:break-all">Nút không bấm được thì chép địa chỉ này vào trình duyệt: ${an(link)}</p>`),
  };
}
export const thuThu = (): Thu => ({
  subject: 'Thư thử từ WoldTools',
  text: 'Phần gửi thư tự động của WoldTools đang chạy. Khách bấm Quên mật khẩu sẽ nhận được thư để tự đặt mật khẩu mới.',
  html: khung('<p style="margin:0">Phần gửi thư tự động đang chạy. Khách bấm Quên mật khẩu sẽ nhận được thư để tự đặt mật khẩu mới.</p>'),
});
