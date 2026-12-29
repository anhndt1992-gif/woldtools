// Việc cần khoá bí mật: mở tài khoản, quên mật khẩu, tự xoá tài khoản, và các việc của quản trị viên.
import { createClient } from 'npm:@supabase/supabase-js@2.121.0';
import nodemailer from 'npm:nodemailer@11.4.1';
import { gonMa, type Thu, thuDatLai, thuThu } from './thu.ts';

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
  return bam(ip);
}
const bam = async (s: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`woldtools:${s}`)))].slice(0, 12).map((x) => x.toString(16).padStart(2, '0')).join('');
async function quaHan(khoa: string, so: number, phut: number) {
  const { data, error } = await db.rpc('qua_han', { p_khoa: khoa, p_so: so, p_phut: phut });
  if (error) throw error; return data === true;
}
const EMAIL = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>".]{2,}$/, HET = 'Liên kết này đã hết hạn hoặc đã dùng rồi. Bấm Quên mật khẩu để nhận thư mới.';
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
/** Mã ứng dụng Gmail nằm trong phần Secrets của Supabase. Chưa có thì mọi yêu cầu quên mật khẩu chuyển cho quản trị viên như cũ. */
const maGmail = () => gonMa(Deno.env.get('GMAIL_APP_PASSWORD'));
const noi = (user = '', pass = '') => nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000, ...(pass ? { auth: { user, pass } } : {}) });
/** Gửi bằng Gmail của quản trị viên. Mã chỉ mở được đúng hộp thư đã tạo ra nó, nên hộp nào gửi được lần trước thì thử trước. */
async function guiThu(toi: string, thu: Thu) {
  const ma = maGmail(); if (!ma) throw new Error('chua_co_ma');
  const { data, error } = await db.from('ho_so').select('id').eq('vai_tro', 'quan_tri').eq('khoa', false).limit(5); if (error) throw error;
  const hop = (await Promise.all(data.map((h) => db.auth.admin.getUserById(h.id)))).flatMap((x) => (x.data.user?.email ? [{ id: x.data.user.id, mail: x.data.user.email, luc: Number(x.data.user.app_metadata?.gui_thu ?? 0) }] : [])).sort((a, b) => b.luc - a.luc);
  for (const h of hop) {
    try { await noi(h.mail, ma).sendMail({ from: { name: 'WoldTools', address: h.mail }, to: { name: '', address: toi }, ...thu, headers: { 'Auto-Submitted': 'auto-generated' } }); }
    catch (e) { if ((e as { code?: string }).code === 'EAUTH') continue; throw e; }
    if (!h.luc || h !== hop[0]) await db.auth.admin.updateUserById(h.id, { app_metadata: { gui_thu: Date.now() } }); return h.mail;
  }
  throw new Error('sai_ma');
}
function matKhauTam() {
  const A = 'abcdefghjkmnpqrstuvwxyz23456789', o: string[] = [];
  while (o.length < 12) for (const x of crypto.getRandomValues(new Uint8Array(24))) if (x < 248 && o.length < 12) o.push(A[x % 31]);
  return [o.slice(0, 4), o.slice(4, 8), o.slice(8)].map((x) => x.join('')).join('-');
}

const VIEC: Record<string, (r: Request, b: Vao) => Promise<unknown>> = {
  async dang_ky(r, b) {
    const email = String(b.email ?? '').trim().toLowerCase(), mk = String(b.mat_khau ?? ''), ten = String(b.ten ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (email.length > 200 || !EMAIL.test(email)) throw new Loi('Email chưa đúng.');
    kiemMatKhau(mk, email);
    if (await quaHan(`dk:${await may(r)}`, 5, 60) || await quaHan('dk', 300, 1440)) throw new Loi('Đang có nhiều lượt đăng ký quá. Thử lại sau một giờ nhé.', 429);
    const { error } = await db.auth.admin.createUser({ email, password: mk, email_confirm: true, user_metadata: { ten } });
    if (!error) return { ok: true };
    if (error.code === 'email_exists' || /already|registered/i.test(error.message)) throw new Loi('Email này đã có tài khoản. Hãy đăng nhập, hoặc bấm Quên mật khẩu.', 409);
    if (error.code === 'weak_password') throw new Loi('Mật khẩu này dễ đoán quá, chọn mật khẩu khác giúp nhé.');
    if (error.code === 'validation_failed' || error.code === 'email_address_invalid') throw new Loi('Email chưa đúng.');
    throw error;
  },
  /** thu: true là đã lo bằng thư (hoặc email không có tài khoản, không nói rõ). thu: false thì trang web chuyển yêu cầu cho quản trị viên. */
  async quen_mat_khau(r, b) {
    const email = String(b.email ?? '').trim().toLowerCase(); if (email.length > 200 || !EMAIL.test(email)) throw new Loi('Email chưa đúng.');
    if (!maGmail()) return { thu: false };
    if (await quaHan(`quen:${await may(r)}`, 6, 60) || await quaHan(`quen:${await bam(email)}`, 3, 60)) throw new Loi('Bạn đã gửi nhiều lần. Xem lại hộp thư, cả mục Thư rác, hoặc đợi một giờ rồi thử lại.', 429);
    // Gmail cho khoảng 500 thư một ngày. Gần hết thì để quản trị viên lo.
    if (await quaHan('quen', 300, 1440)) return { thu: false };
    const { data, error } = await db.auth.admin.generateLink({ type: 'recovery', email });
    if (error) { if (error.code === 'user_not_found' || error.status === 404) return { thu: true }; throw error; }
    const { data: h, error: e2 } = await db.from('ho_so').select('ten,khoa').eq('id', data.user.id).maybeSingle(); if (e2) throw e2;
    if (!h || h.khoa) return { thu: true };
    try { await guiThu(email, thuDatLai(data.properties.hashed_token, h.ten)); return { thu: true }; }
    catch (e) { console.error('Không gửi được thư:', (e as { code?: string }).code ?? '', (e as Error).message); return { thu: false }; }
  },
  async dat_mat_khau_moi(r, b) {
    const ma = String(b.ma ?? ''), mk = String(b.mat_khau ?? ''); if (!/^[\w-]{20,200}$/.test(ma)) throw new Loi(HET, 410);
    // Kiểm mật khẩu trước, vì mã chỉ dùng được một lần
    kiemMatKhau(mk, ' '); if (await quaHan(`dat:${await may(r)}`, 15, 60)) throw new Loi('Thử nhiều lần quá. Đợi một giờ rồi làm lại.', 429);
    const { data, error } = await moi().auth.verifyOtp({ token_hash: ma, type: 'recovery' });
    if (error?.code === 'user_banned') throw new Loi('Tài khoản đang bị khoá.', 403);
    if (error && (error.status ?? 500) >= 500) throw error;
    if (error || !data.user?.email) throw new Loi(HET, 410);
    const { error: e2 } = await db.auth.admin.updateUserById(data.user.id, { password: mk });
    if (e2) throw e2.code === 'weak_password' ? new Loi('Mật khẩu này dễ đoán quá. Bấm Quên mật khẩu để nhận thư mới rồi chọn mật khẩu khác.') : e2;
    await db.rpc('dang_xuat_het', { p_id: data.user.id }); return { email: data.user.email };
  },
  async thu_gui(r) {
    const n = await nguoiGoi(r, true); if (await quaHan(`thu:${n.id}`, 10, 60)) throw new Loi('Thử nhiều lần quá. Đợi một giờ rồi làm lại.', 429);
    if (!maGmail()) { await noi().verify(); return { co_ma: false }; }
    try { return { co_ma: true, tu: await guiThu(n.email, thuThu()), toi: n.email }; }
    catch (e) { if ((e as Error).message === 'sai_ma') throw new Loi('Gmail không nhận mã này. Tạo mã ứng dụng mới bằng đúng một trong các email quản trị rồi dán lại.', 409); throw e; }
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
