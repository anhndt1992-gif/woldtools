'use client';
/* Đưa file Excel lên Google Trang tính của chính người dùng. Trình duyệt nói chuyện thẳng với Google, máy chủ WoldTools không đứng giữa và không giữ chìa khoá.
   Chỉ xin quyền drive.file: web chỉ thấy đúng những file do chính nó tạo, không xem được file khác trong Drive. */
const MA = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '', QUYEN = 'https://www.googleapis.com/auth/drive.file', API = 'https://www.googleapis.com', XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', BANG = 'application/vnd.google-apps.spreadsheet';
/** Chưa khai mã ứng dụng Google thì trang chỉ đường tự đưa lên bằng tay */
export const coGoogle = /\.apps\.googleusercontent\.com$/.test(MA);
type Tra = { access_token?: string; expires_in?: number; scope?: string; error?: string };
type Khach = { requestAccessToken: (o?: { prompt?: string }) => void };
type G = { accounts: { oauth2: { initTokenClient: (o: { client_id: string; scope: string; callback: (r: Tra) => void; error_callback: (e: { type?: string }) => void }) => Khach } } };
let nap: Promise<G> | null = null, the = { ma: '', het: 0 };
/** Tải sẵn khi mở hộp thoại: cửa sổ của Google phải bật ra ngay trong cú bấm, chờ tải xong mới bật thì trình duyệt chặn */
export const napGoogle = () => (nap ??= new Promise<G>((ok, no) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = () => ok((window as unknown as { google: G }).google); s.onerror = () => { nap = null; s.remove(); no(new Error('Chưa nối được tới Google. Kiểm tra mạng rồi thử lại.')); }; document.head.append(s); }));
export async function xinQuyen(): Promise<string> {
  if (the.het > Date.now() + 6e4) return the.ma; const g = await napGoogle();
  return new Promise((ok, no) => g.accounts.oauth2.initTokenClient({
    client_id: MA, scope: QUYEN, error_callback: (e) => no(new Error(e.type === 'popup_failed_to_open' ? 'Trình duyệt đang chặn cửa sổ của Google. Cho phép cửa sổ bật lên ở trang này rồi bấm lại.' : 'Bạn đã đóng cửa sổ Google trước khi cho phép. Bấm lại khi cần nhé.')),
    callback: (r) => { if (!r.access_token || !(r.scope ?? '').split(' ').includes(QUYEN)) { no(new Error('Google chưa cho phép tạo file. Bấm lại và đánh dấu ô cho phép WoldTools tạo file trong Drive.')); return; } the = { ma: r.access_token, het: Date.now() + (r.expires_in ?? 3000) * 1000 }; ok(the.ma); },
  }).requestAccessToken({ prompt: '' }));
}
async function hoi(duong: string, o: RequestInit = {}): Promise<Response> {
  const r = await fetch(duong.startsWith('/') ? API + duong : duong, { ...o, headers: { Authorization: `Bearer ${await xinQuyen()}`, ...o.headers } }).catch(() => { throw new Error('Mạng chập chờn. Kiểm tra mạng rồi thử lại.'); });
  if (r.ok) return r; if (r.status === 401) the = { ma: '', het: 0 }; const s = await r.text().catch(() => '');
  throw Object.assign(new Error(r.status === 404 ? 'Không còn thấy file này trong Drive. Có thể bạn đang chọn tài khoản Google khác, hoặc file đã bị xoá.' : r.status === 401 ? 'Phiên Google đã hết hạn. Bấm lại giúp nhé.' : /storageQuotaExceeded/.test(s) ? 'Drive của bạn đã hết chỗ trống.' : r.status === 403 || r.status === 429 ? 'Google đang từ chối yêu cầu này. Đợi một phút rồi thử lại.' : 'Google đang bận. Thử lại sau ít phút.'), { ma: r.status });
}
export type TepG = { id: string; link: string; /** giờ sửa lần cuối theo Google */ sua: string; ai?: string; xoa?: boolean };
const COT = 'fields=id,webViewLink,modifiedTime,trashed,lastModifyingUser(displayName)', doc = async (r: Response): Promise<TepG> => { const j = await r.json(); return { id: j.id, link: j.webViewLink ?? linkG(j.id), sua: j.modifiedTime, ai: j.lastModifyingUser?.displayName, xoa: !!j.trashed }; };
export const linkG = (id: string) => `https://docs.google.com/spreadsheets/d/${encodeURIComponent(id)}/edit`;
/** Có mã thì thay ruột đúng file đó, đường dẫn đã chia sẻ vẫn giữ nguyên; chưa có thì tạo file mới */
export async function dayLen(b: Blob, ten: string, id = ''): Promise<TepG> {
  const f = new FormData(); f.append('metadata', new Blob([JSON.stringify({ name: ten, mimeType: BANG })], { type: 'application/json' })); f.append('file', new Blob([b], { type: XLSX }));
  return doc(await hoi(`/upload/drive/v3/files${id ? `/${encodeURIComponent(id)}` : ''}?uploadType=multipart&${COT}`, { method: id ? 'PATCH' : 'POST', body: f }));
}
/** File đưa lên qua API mang múi giờ và kiểu ngày của Mỹ: ô Hôm nay chậm một ngày, gõ 05/01 thành ngày 1 tháng 5. Đổi về Việt Nam; trả về false khi Google không cho */
export async function gioViet(id: string): Promise<boolean> {
  const dat = (p: Record<string, string>) => hoi(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(id)}:batchUpdate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ requests: [{ updateSpreadsheetProperties: { properties: p, fields: Object.keys(p).join(',') } }] }) });
  try { await dat({ timeZone: 'Asia/Ho_Chi_Minh' }); } catch { return false; } try { await dat({ locale: 'vi_VN' }); } catch { return false; } return true;
}
export const xemTep = async (id: string) => doc(await hoi(`/drive/v3/files/${encodeURIComponent(id)}?${COT}`));
export const layVe = async (id: string, ten: string) => new File([await (await hoi(`/drive/v3/files/${encodeURIComponent(id)}/export?mimeType=${encodeURIComponent(XLSX)}`)).blob()], `${ten || 'ke-hoach'}.xlsx`);
/** Ai có đường dẫn cũng mở được. Chỉ chạy khi người dùng tự chọn */
export const chiaSe = (id: string, sua: boolean) => hoi(`/drive/v3/files/${encodeURIComponent(id)}/permissions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'anyone', role: sua ? 'writer' : 'reader' }) }).then(() => {});
