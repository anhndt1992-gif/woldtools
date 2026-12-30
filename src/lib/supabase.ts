import type { SupabaseClient } from '@supabase/supabase-js';
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '', KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY ?? '';
/** Chưa nối cơ sở dữ liệu thì công cụ vẫn chạy bình thường, chỉ tắt phần tài khoản */
export const hasCloud = !!URL_ && !!KEY;
/** Máy này đang có phiên đăng nhập. Trình duyệt chặn lưu thì coi như chưa đăng nhập */
export const coPhien = () => { try { return !!localStorage.getItem('wt-phien'); } catch { return false; } };
let c: Promise<SupabaseClient> | null = null;
export const cloud = () => (c ??= import('@supabase/supabase-js').then((m) => {
  const s = m.createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'wt-phien' } });
  // Phiên bị thu hồi từ máy khác thì báo cho sổ tay và thanh trên cùng biết
  s.auth.onAuthStateChange((e) => { if (e === 'SIGNED_OUT') setTimeout(() => dispatchEvent(new Event('wt-phien')), 0); }); return s;
}, (e) => { c = null; throw e; }));
/** Khoá công khai chỉ đi trong đầu mục apikey; Authorization dành cho phiên đăng nhập */
const head = { 'Content-Type': 'application/json', apikey: KEY };
export const callFn = async <T,>(name: string, body: unknown): Promise<T> => {
  const token = coPhien() ? (await (await cloud()).auth.getSession()).data.session?.access_token : undefined;
  const r = await fetch(`${URL_}/functions/v1/${name}`, { method: 'POST', headers: token ? { ...head, Authorization: `Bearer ${token}` } : head, body: JSON.stringify(body) }).catch(() => { throw new Error('Mạng chập chờn. Kiểm tra mạng rồi thử lại.'); });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.loi ?? 'Máy chủ đang bận. Thử lại sau ít phút.'); return j as T;
};
/** Gọi một hàm ở máy chủ và lấy câu trả lời, không cần tải thư viện */
export async function goi<T>(ham: string, body: unknown): Promise<T> {
  const r = await fetch(`${URL_}/rest/v1/rpc/${ham}`, { method: 'POST', headers: head, body: JSON.stringify(body) }).catch(() => { throw new Error('Mạng chập chờn. Kiểm tra mạng rồi thử lại.'); });
  if (!r.ok) throw new Error(/gui_qua_nhieu|web_het_luot|ngay_sai/.exec(await r.text())?.[0] ?? 'Máy chủ đang bận. Thử lại sau ít phút.'); return r.json() as Promise<T>;
}
/** Gọi thẳng cơ sở dữ liệu bằng khoá công khai, không cần tải thư viện */
export const rest = (path: string, body?: unknown) => (hasCloud ? fetch(`${URL_}/rest/v1/${path}`, body === undefined ? { headers: head } : { method: 'POST', headers: { ...head, Prefer: 'return=minimal' }, body: JSON.stringify(body), keepalive: true }) : Promise.resolve(null));
