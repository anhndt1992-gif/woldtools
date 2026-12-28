// Việc cần khoá bí mật: mở tài khoản, tự xoá tài khoản, và ba việc của quản trị viên.
import { createClient } from 'npm:@supabase/supabase-js@2.121.0';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const KEY: string = (() => { try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default ?? ''; } catch { return ''; } })() || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const moi = () => createClient(URL_, KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
const db = moi();
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Max-Age': '86400' };
const tra = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
class Loi extends Error { ma: number; constructor(m: string, ma = 400) { super(m); this.ma = ma; } }
type Vao = Record<string, unknown>;

/** Địa chỉ mạng chỉ dùng dạng băm để đếm số lần gọi */
async function may(r: Request) {
  const ip = r.headers.get('cf-connecting-ip') ?? (r.headers.get('x-forwarded-for') ?? '').split(',')[0].trim();
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`woldtools:${ip}`));
  return [...new Uint8Array(h)].slice(0, 12).map((x) => x.toString(16).padStart(2, '0')).join('');
}
async function quaHan(khoa: string, so: number, phut: number) {
  const { data, error } = await db.rpc('qua_han', { p_khoa: khoa, p_so: so, p_phut: phut });
  if (error) throw error; return data === true;
}
const YEU = /^(.)\1+$|^(12345678|123456789|1234567890|87654321|11223344|matkhau|password|qwertyui|iloveyou|abc12345|anhyeuem)/i;
function kiemMatKhau(mk: string, email: string) {
  if (mk.length < 8) throw new Loi('Mật khẩu cần ít nhất 8 ký tự.');
  if (new TextEncoder().encode(mk).length > 72) throw new Loi('Mật khẩu dài quá, tối đa khoảng 70 ký tự.');
  if (YEU.test(mk) || mk.toLowerCase() === email || mk.toLowerCase() === email.split('@')[0]) throw new Loi('Mật khẩu này dễ đoán quá, chọn mật khẩu khác giúp nhé.');
}
async function nguoiGoi(r: Request, canQuanTri = false) {
  const t = (r.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!t || t === KEY) throw new Loi('Bạn cần đăng nhập.', 401);
  const { data, error } = await db.auth.getUser(t);
  if (error || !data.user) throw new Loi('Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.', 401);
  const { data: h, error: e2 } = await db.from('ho_so').select('vai_tro,khoa').eq('id', data.user.id).maybeSingle();
  if (e2) throw e2; if (!h || h.khoa) throw new Loi('Tài khoản đang bị khoá.', 403);
  if (canQuanTri && h.vai_tro !== 'quan_tri') throw new Loi('Chỉ quản trị viên làm được việc này.', 403);
  return { id: data.user.id, email: data.user.email ?? '', quanTri: h.vai_tro === 'quan_tri' };
}
/** Người dùng thường mà quản trị viên đang chọn. Không cho động vào tài khoản quản trị khác. */
async function doiTuong(id: unknown) {
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) throw new Loi('Thiếu mã tài khoản.');
  const { data, error } = await db.from('ho_so').select('id,vai_tro').eq('id', id).maybeSingle();
  if (error) throw error; if (!data) throw new Loi('Không tìm thấy tài khoản này.', 404);
  if (data.vai_tro === 'quan_tri') throw new Loi('Không đổi được tài khoản quản trị ở đây.', 403); return id;
}
function matKhauTam() {
  const A = 'abcdefghjkmnpqrstuvwxyz23456789', o: string[] = [];
  while (o.length < 12) for (const x of crypto.getRandomValues(new Uint8Array(24))) if (x < 248 && o.length < 12) o.push(A[x % 31]);
  return [o.slice(0, 4), o.slice(4, 8), o.slice(8)].map((x) => x.join('')).join('-');
}

const VIEC: Record<string, (r: Request, b: Vao) => Promise<unknown>> = {
  async dang_ky(r, b) {
    const email = String(b.email ?? '').trim().toLowerCase(), mk = String(b.mat_khau ?? ''), ten = String(b.ten ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (email.length > 200 || !/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>".]{2,}$/.test(email)) throw new Loi('Email chưa đúng.');
    kiemMatKhau(mk, email);
    if (await quaHan(`dk:${await may(r)}`, 5, 60) || await quaHan('dk', 300, 1440)) throw new Loi('Đang có nhiều lượt đăng ký quá. Thử lại sau một giờ nhé.', 429);
    const { error } = await db.auth.admin.createUser({ email, password: mk, email_confirm: true, user_metadata: { ten } });
    if (!error) return { ok: true };
    if (error.code === 'email_exists' || /already|registered/i.test(error.message)) throw new Loi('Email này đã có tài khoản. Hãy đăng nhập, hoặc bấm Quên mật khẩu.', 409);
    if (error.code === 'weak_password') throw new Loi('Mật khẩu này dễ đoán quá, chọn mật khẩu khác giúp nhé.');
    if (error.code === 'validation_failed' || error.code === 'email_address_invalid') throw new Loi('Email chưa đúng.');
    throw error;
  },
  async xoa_tai_khoan(r, b) {
    const n = await nguoiGoi(r); if (n.quanTri) throw new Loi('Tài khoản quản trị không tự xoá được ở đây.', 403);
    if (await quaHan(`xoa:${n.id}`, 6, 60)) throw new Loi('Thử nhiều lần quá. Đợi một giờ rồi làm lại.', 429);
    const { error } = await moi().auth.signInWithPassword({ email: n.email, password: String(b.mat_khau ?? '') });
    if (error) throw new Loi('Mật khẩu chưa đúng.', 403);
    const { error: e2 } = await db.auth.admin.deleteUser(n.id); if (e2) throw e2; return { ok: true };
  },
  async dat_lai_mat_khau(r, b) {
    await nguoiGoi(r, true); const id = await doiTuong(b.id), mat_khau = matKhauTam();
    const { error } = await db.auth.admin.updateUserById(id, { password: mat_khau }); if (error) throw error;
    await db.rpc('dang_xuat_het', { p_id: id }); return { mat_khau };
  },
  async khoa_tai_khoan(r, b) {
    await nguoiGoi(r, true); const id = await doiTuong(b.id), khoa = b.khoa === true;
    const { error } = await db.from('ho_so').update({ khoa }).eq('id', id); if (error) throw error;
    const { error: e2 } = await db.auth.admin.updateUserById(id, { ban_duration: khoa ? '876000h' : 'none' }); if (e2) throw e2;
    if (khoa) await db.rpc('dang_xuat_het', { p_id: id }); return { khoa };
  },
};

Deno.serve(async (r: Request) => {
  if (r.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (r.method !== 'POST') return tra({ loi: 'Chỉ nhận POST.' }, 405);
  try {
    const t = await r.text(); if (t.length > 5000) throw new Loi('Nội dung gửi lên quá dài.', 413);
    let b: Vao; try { b = JSON.parse(t); } catch { throw new Loi('Nội dung gửi lên không đúng.'); }
    const f = typeof b?.viec === 'string' && Object.hasOwn(VIEC, b.viec) ? VIEC[b.viec] : null; if (!f) throw new Loi('Không có việc này.', 404);
    return tra(await f(r, b));
  } catch (e) {
    if (e instanceof Loi) return tra({ loi: e.message }, e.ma);
    console.error(e); return tra({ loi: 'Máy chủ đang bận. Thử lại sau ít phút.' }, 500);
  }
});
