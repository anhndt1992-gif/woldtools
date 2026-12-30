/* Nền sáng, nền tối. Mặc định là sáng; người dùng tự bật tối hoặc cho theo máy. Bộ màu nằm ở src/app/css/nen.css. */
export type Mau = 'sang' | 'toi' | 'may';
const KHOA = 'wt:mau', TOI = '(prefers-color-scheme: dark)', /** màu thanh trên của trình duyệt, khớp với đầu trang */ THANH = { sang: '#1f3fae', toi: '#16213f' };
/** Đoạn mã đặt ngay đầu trang, chạy trước khi vẽ để người chọn nền tối không bị loá một nhịp trắng */
export const MAU_NGAY = `try{var m=localStorage.getItem('${KHOA}');if(m==='toi'||(m==='may'&&matchMedia('${TOI}').matches))document.documentElement.dataset.mau='toi'}catch(e){}`;
export const docMau = (): Mau => { try { const m = localStorage.getItem(KHOA); return m === 'toi' || m === 'may' ? m : 'sang'; } catch { return 'sang'; } };
export const dangToi = () => document.documentElement.dataset.mau === 'toi';
/** Đổi màu cả trang theo lựa chọn đang lưu */
function ap(m: Mau) {
  const toi = m === 'toi' || (m === 'may' && matchMedia(TOI).matches), h = document.documentElement; if (toi) h.dataset.mau = 'toi'; else delete h.dataset.mau;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', THANH[toi ? 'toi' : 'sang']); dispatchEvent(new Event('wt-mau'));
}
let nay: Mau | null = null;
export function datMau(m: Mau) { nay = m; try { if (m === 'sang') localStorage.removeItem(KHOA); else localStorage.setItem(KHOA, m); } catch { /* máy chặn lưu: vẫn đổi cho lần mở này */ } ap(m); }
/** Đang chọn gì. Máy chặn lưu thì lấy lựa chọn của lần mở này */
export const mauNay = (): Mau => nay ?? docMau();
let nghe = false;
/** Nghe thẻ khác đổi màu và máy tự chuyển sáng tối */
export function theoDoiMau(f: () => void) {
  if (!nghe) { nghe = true; ap(mauNay()); addEventListener('storage', (e) => { if (e.key === KHOA || e.key === null) { nay = null; ap(docMau()); } }); matchMedia(TOI).addEventListener('change', () => { if (mauNay() === 'may') ap('may'); }); }
  addEventListener('wt-mau', f); return () => removeEventListener('wt-mau', f);
}
