'use client';
import { hasCloud, rest } from './supabase';
/* Đếm ẩn danh theo ngày để biết công cụ nào hữu ích, công cụ nào hay lỗi. Trình duyệt tự xếp loại rồi chỉ gửi tên nhóm
   ("khách mới", "điện thoại", "tới từ Google"); không gửi mã nhận ra ai, tên file hay nội dung nào của người dùng. */
export type LoaiSo = 'xong' | 'loi' | 'tim' | 'ca_phe' | 'cai_app' | 'dich_vu';
type Loai = LoaiSo | 'khach' | 'may' | 'nguon' | 'gio';
const LO = 8, CHO = 1200, KHACH = 'wt:khach', BO = 'wt:khong-dem';
/** Trình duyệt tự động, máy dò của công cụ tìm kiếm. Bỏ qua chữ "ubot" kẻo nhầm điện thoại CUBOT */
const ROBOT = /(^|[^u])bot\b|crawl|spider|slurp|headless|lighthouse|externalhit|inspectiontool|googleother/i;

/** Slug công cụ đang mở, lấy từ địa chỉ trang. Rỗng nếu không phải trang công cụ */
export const dangMo = () => (typeof location === 'undefined' ? '' : /^\/cong-cu\/([a-z0-9-]+)/.exec(location.pathname)?.[1] ?? '');
/** Không đếm khi: người dùng bật Không theo dõi, đang chạy thử trên máy mình, trình duyệt tự động, máy của quản trị viên */
export function khongDem(): boolean {
  try {
    const n = navigator as Navigator & { globalPrivacyControl?: boolean };
    return !hasCloud || n.doNotTrack === '1' || n.globalPrivacyControl === true || n.webdriver === true || ROBOT.test(n.userAgent) || /^(localhost$|127\.|10\.|192\.168\.|\[::1\])/.test(location.hostname) || localStorage.getItem(BO) === '1';
  } catch { return true; /* máy chặn lưu thì không phân biệt được khách mới hay cũ, thôi không đếm */ }
}
/** Máy của quản trị viên mặc định không tính vào số liệu, để khỏi tự đếm mình. Trả về máy này có đang bị bỏ ra không */
export function boMayNay(bo?: boolean): boolean { try { if (bo !== undefined || localStorage.getItem(BO) === null) localStorage.setItem(BO, bo === false ? '0' : '1'); return localStorage.getItem(BO) === '1'; } catch { return true; } }

/** Chữ được nhận trong từ khoá tìm, khớp với rieng.khoa_dung ở máy chủ */
const CHU = 'a-z0-9àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ';
const LA = new RegExp(`[^${CHU} %+&./-]+`, 'g'), RIA = new RegExp(`^[^${CHU}]+|[^${CHU}%+]+$`, 'g');
/** Từ khoá được gửi đi: chữ thường, bỏ dấu thừa, tối đa 40 ký tự. Trông như email, số điện thoại, số giấy tờ, tên file, địa chỉ web hay một đoạn dán nhầm thì bỏ hẳn */
export function sachTim(s: string): string {
  const t = s.normalize('NFC').toLowerCase().trim();
  if (t.length > 80 || t.includes('@') || (t.match(/\d/g) ?? []).length > 3 || /[^\s.]\.[^\s.\d]/.test(t)) return '';
  const k = t.replace(LA, ' ').replace(/\s+/g, ' ').replace(RIA, '').slice(0, 40).trim(); return k.length > 1 ? k : '';
}
/** iPad đời mới tự nhận là máy Mac, phân biệt bằng số ngón chạm được */
export const loaiMay = (ua: string, cham = 0) => (/iPad|Tablet(?! PC)/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) || (/Macintosh/i.test(ua) && cham > 1) ? 'may_tinh_bang' : /Mobi|iPhone|iPod|Android/i.test(ua) ? 'dien_thoai' : 'may_tinh');
const TEN: [RegExp, string][] = [[/facebook|messenger|^(\w+\.)?fb([._-]|$)/, 'facebook'], [/zalo/, 'zalo'], [/tiktok/, 'tiktok'], [/youtu\.?be/, 'youtube'], [/coc_?coc/, 'coc_coc'], [/(^|\.)bing([._-]|$)/, 'bing'], [/^(www\.|m\.|news\.)?google(\.[a-z]{2,3}){0,2}$|^google[_-]|googlequicksearchbox/, 'google']];
/** Tới từ đâu: chỉ xếp vào nhóm chứ không gửi địa chỉ. Gmail, Google Drive, Gemini không phải trang tìm kiếm nên vào nhóm khác */
export function nguonTu(truoc: string, ua = '', tim = '', nha = ''): string {
  // Mở ngay trong app thì trình duyệt thường không cho biết trang trước
  if (/FBAN|FBAV|FB_IAB|FBIOS/i.test(ua)) return 'facebook'; if (/zalo/i.test(ua)) return 'zalo'; if (/musical_ly|tiktok|bytedancewebview/i.test(ua)) return 'tiktok';
  const q = new URLSearchParams(tim), ten = (s: string) => TEN.find(([r]) => r.test(s))?.[1] ?? 'khac', u = q.get('utm_source');
  for (const [k, n] of [['fbclid', 'facebook'], ['zarsrc', 'zalo'], ['ttclid', 'tiktok'], ['gclid', 'google']]) if (q.has(k)) return n;
  if (u) return ten(u.toLowerCase());
  const h = (/^[a-z-]+:\/\/([^/?#:]+)/i.exec(truoc)?.[1] ?? '').toLowerCase(), goc = (s: string) => s.replace(/^www\./, '');
  return !h || goc(h) === goc(nha) ? 'truc_tiep' : ten(h);
}

const gioVN = () => new Date(Date.now() + 7 * 36e5).toISOString(), ngayVN = () => gioVN().slice(0, 10);
const hang: { l: Loai; k: string }[] = [], roi = new Set<string>(); let hen = 0, nghe = false;
/** Mỗi việc chỉ đếm một lần trong một phiên, khớp với cách đếm lượt mở công cụ */
function lanDau(k: string): boolean {
  if (roi.has(k)) return false; roi.add(k);
  try { if (sessionStorage.getItem(`wt:so:${k}`)) return false; sessionStorage.setItem(`wt:so:${k}`, '1'); } catch { /* nhớ tạm trong trang là đủ */ } return true;
}
function gui() { clearTimeout(hen); while (hang.length) { const p = hang.splice(0, LO); try { rest('rpc/ghi_so', { p })?.then((r) => { if (r?.ok && p.some((x) => x.l === 'khach')) localStorage.setItem(KHACH, ngayVN()); }).catch(() => {}); } catch { /* mất mạng thì thôi */ } } }
/** Xếp hàng, đủ một lô hoặc trang rảnh thì gửi. Người dùng rời trang thì gửi ngay phần còn lại */
function xep(l: Loai, k: string) {
  hang.push({ l, k }); if (!nghe) { nghe = true; addEventListener('pagehide', gui); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') gui(); }); }
  if (hang.length >= LO) return gui(); clearTimeout(hen); hen = window.setTimeout(() => { if (typeof requestIdleCallback === 'function') requestIdleCallback(gui, { timeout: 2000 }); else gui(); }, CHO);
}
/** Đếm một việc: 'xong' khi người dùng lấy được kết quả, 'loi' khi công cụ báo lỗi (khoá là slug công cụ), 'tim' khi tìm không ra. Hỏng thì im lặng, không ảnh hưởng người dùng */
export function ghi(loai: LoaiSo, khoa: string): void {
  try {
    if (!khoa || khongDem()) return;
    if (loai !== 'tim') { if (lanDau(`${loai}:${khoa}`)) xep(loai, khoa); return; }
    const k = sachTim(khoa); if (!k) return;
    // Đang gõ dở thì chỉ giữ bản dài nhất: "hop dong" rồi "hop dong thue nha" là một lần tìm
    const i = hang.findIndex((x) => x.l === 'tim' && (k.startsWith(x.k) || x.k.startsWith(k))), cho = i < 0 ? '' : hang.splice(i, 1)[0].k, giu = cho.length > k.length ? cho : k;
    if (cho || !roi.has(`tim:${giu}`)) { roi.add(`tim:${giu}`); xep('tim', giu); }
  } catch { /* bỏ qua */ }
}
/** Mở một công cụ: đếm theo giờ trong ngày để biết giờ nào đông */
export function moCongCu(slug: string): void { try { if (slug && !khongDem() && lanDau(`gio:${slug}`)) xep('gio', gioVN().slice(11, 13)); } catch { /* bỏ qua */ } }
/** Gọi một lần khi mở web: đếm khách trong ngày, loại máy, nguồn tới. Mỗi trình duyệt một lần mỗi ngày.
    Máy chủ nhận rồi mới đánh dấu đã đếm (xem gui), nên rời trang quá nhanh thì trang sau đếm bù */
export function vaoWeb(): void {
  try {
    if (khongDem()) return; const cu = localStorage.getItem(KHACH); if (cu === ngayVN() || roi.has('khach')) return; roi.add('khach');
    const n = navigator as Navigator & { standalone?: boolean }, app = n.standalone === true || matchMedia('(display-mode: standalone)').matches;
    xep('khach', cu ? 'quay_lai' : 'moi'); xep('may', loaiMay(n.userAgent, n.maxTouchPoints)); xep('nguon', app ? 'truc_tiep' : nguonTu(document.referrer, n.userAgent, location.search, location.hostname));
  } catch { /* bỏ qua */ }
}
