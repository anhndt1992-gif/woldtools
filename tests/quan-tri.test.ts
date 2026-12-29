// Số liệu trang quản trị: đếm ẩn danh trên trình duyệt, hàm ở máy chủ (Postgres trong bộ nhớ), câu nhận xét rút ra từ số
import { readdirSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { nenDeY, soSanh, theoNgay, tomTat, tongKy, tuKhoa, type SoLieu } from '@/components/quan-tri/phan-tich';
import { addDays } from '@/lib/dates';
const { gui, may } = vi.hoisted(() => ({ gui: vi.fn((..._a: unknown[]): Promise<{ ok: boolean }> => Promise.reject(new Error('mất mạng'))), may: { hasCloud: true } }));
vi.mock('@/lib/supabase', () => ({ get hasCloud() { return may.hasCloud; }, rest: gui }));

const NAY = '2026-12-28', goc = (o: Partial<SoLieu> = {}): SoLieu => ({ hom_nay: NAY, ky: 7, tu: addDays(NAY, -6), dau: { mo: '2026-01-01', so: '2026-01-01' }, ngay: [], cong_cu: [], nhom: [], thu: [], gop_y: [], tai_khoan: [], tong: { tai_khoan: 1, moi: 0, muc: 0, gop_y: 0, mb: 10 }, ...o });
const ma = (d: SoLieu, ra = false) => nenDeY(d, () => ra).l.map((x) => x.ma);
describe('nên để ý', () => {
  it('ít lượt thì nói chưa đủ, chỉ nhắc việc đang chờ', () => {
    const d = goc({ cong_cu: [['nen-pdf', 40, 40, 0, 40, 2, 30]], gop_y: [['quen_mat_khau', 1, 1], ['loi', 2, 2]], tong: { tai_khoan: 1, moi: 0, muc: 0, gop_y: 3, mb: 10 } }), r = nenDeY(d, () => false);
    expect(r.thieu).toBe(true); expect(r.l.map((x) => x.ma)).toEqual(['mat-khau', 'gop-y']); expect(r.l[1].chu).toBe('2 góp ý chưa đọc, trong đó 2 báo lỗi.');
  });
  it('công cụ hay lỗi, công cụ ít người làm xong; không nêu một công cụ hai lần, không chê công cụ tính toán', () => {
    const d = goc({ cong_cu: [['gop-pdf', 200, 200, 190, 200, 160, 2], ['nen-pdf', 100, 100, 95, 100, 20, 30], ['pdf-sang-word', 80, 80, 80, 80, 16, 1], ['tinh-vat', 90, 90, 90, 90, 0, 0], ['tach-pdf', 6, 6, 6, 6, 0, 5]] });
    expect(ma(d)).toEqual(['loi-nen-pdf', 'it-pdf-sang-word']); expect(nenDeY(d, () => false).l[0].chu).toBe('Nén PDF: 30 trong 100 lượt mở gặp báo lỗi (30%).');
  });
  it('từ khoá: gộp có dấu với không dấu, bỏ từ giờ đã tìm ra', () => {
    const d = goc({ cong_cu: [['gop-pdf', 150, 150, 150, 150, 100, 0]], nhom: [['tim', 'cắt video', 4, 4, 0], ['tim', 'cat video', 3, 3, 0], ['tim', 'xem tử vi', 2, 2, 0]] });
    expect(tuKhoa(d)[0]).toMatchObject({ k: 'cắt video', so: 7 }); expect(ma(d)).toEqual(['tim']); expect(ma(d, true)).toEqual([]);
  });
  it('tăng mạnh, giảm mạnh, đếm hỏng; chưa có kỳ trước thì không so', () => {
    expect(ma(goc({ cong_cu: [['gop-pdf', 220, 200, 100, 220, 150, 0]] }))).toEqual(['tang-gop-pdf']); expect(ma(goc({ cong_cu: [['gop-pdf', 120, 110, 300, 120, 80, 0]] }))).toEqual(['giam']);
    expect(ma(goc({ cong_cu: [['gop-pdf', 220, 200, 100, 220, 0, 0]], dau: { mo: addDays(NAY, -8), so: addDays(NAY, -8) } }))).toEqual(['dem']);
  });
});
describe('gom số', () => {
  it('so kỳ: số nhỏ nói theo lượt, số lớn nói phần trăm', () => {
    expect([soSanh(5, 2, true), soSanh(150, 100, true), soSanh(80, 100, true), soSanh(102, 100, true), soSanh(400, 100, true), soSanh(9, 9, true), soSanh(9, 1, false)].map((x) => x.chu)).toEqual(['thêm 3 so với kỳ trước', 'tăng 50% so với kỳ trước', 'giảm 20% so với kỳ trước', 'gần như kỳ trước', 'gấp 4 lần kỳ trước', 'bằng kỳ trước', 'chưa có kỳ trước để so']);
  });
  it('biểu đồ: web mới mở vẫn đủ 7 cột và ghi rõ ngày chưa đếm, kỳ dài gom theo tuần', () => {
    const d = goc({ ky: 30, dau: { mo: addDays(NAY, -2), so: null }, ngay: [[addDays(NAY, -2), 5, 0], [NAY, 3, 0]] }), c = theoNgay(d, 1); expect(c.map((x) => x.so)).toEqual([null, null, null, null, 5, 0, 3]); expect(c[6]).toMatchObject({ nhan: '28/12', do: true }); expect(theoNgay(d, 2)).toEqual([]);
    const y = theoNgay(goc({ ky: 365, ngay: [[addDays(NAY, -6), 4, 0], [NAY, 1, 0]] }), 1); expect(y.length).toBe(52); expect(y[51].so).toBe(5); expect(theoNgay(goc({ ky: 90 }), 1).length).toBe(13);
  });
  it('làm xong chỉ tính công cụ đo được; kỳ rỗng nói thẳng', () => { const t = tongKy(goc({ cong_cu: [['gop-pdf', 50, 50, 0, 50, 25, 0], ['tinh-vat', 70, 70, 0, 70, 0, 0]] })); expect([t.mo, t.xong, t.tyLe, t.luot]).toEqual([50, 25, 50, 120]); expect(tomTat(goc())).toBe('Chưa có lượt nào trong 7 ngày qua.'); });
});

describe('đếm trên trình duyệt', () => {
  const kho = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
  let nghe: Record<string, () => void>, doc: { visibilityState: string; referrer: string; addEventListener: (k: string, f: () => void) => void };
  const mo = async (o: { nav?: object; host?: string; path?: string } = {}) => { vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-A546E) Chrome/130 Mobile Safari/537.36', maxTouchPoints: 5, ...o.nav }); vi.stubGlobal('location', { hostname: o.host ?? 'woldtools.vercel.app', pathname: o.path ?? '/cong-cu/gop-pdf', search: '' }); vi.resetModules(); return import('@/lib/so-lieu'); };
  const lo = () => gui.mock.calls.map((c) => (c[1] as { p: { l: string; k: string }[] }).p.map((x) => `${x.l}:${x.k}`));
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-28T02:30:00Z')); gui.mockClear(); may.hasCloud = true; nghe = {}; const nh = (k: string, f: () => void) => { nghe[k] = f; }; doc = { visibilityState: 'visible', referrer: 'https://www.google.com.vn/', addEventListener: nh }; vi.stubGlobal('window', globalThis); vi.stubGlobal('document', doc); vi.stubGlobal('addEventListener', nh); vi.stubGlobal('localStorage', kho()); vi.stubGlobal('sessionStorage', kho()); vi.stubGlobal('matchMedia', () => ({ matches: false })); });
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
  it('gom một lô, việc trùng chỉ đếm một lần, mất mạng thì im lặng', async () => { const s = await mo(); s.vaoWeb(); s.vaoWeb(); s.moCongCu('gop-pdf'); s.ghi('xong', s.dangMo()); s.ghi('xong', 'gop-pdf'); s.ghi('loi', ''); expect(gui).not.toHaveBeenCalled(); await vi.advanceTimersByTimeAsync(7000); expect(gui.mock.calls[0][0]).toBe('rpc/ghi_so'); expect(lo()).toEqual([['khach:moi', 'may:dien_thoai', 'nguon:google', 'gio:09', 'xong:gop-pdf']]); });
  it('đủ 8 việc hoặc rời trang thì gửi ngay; hôm sau là khách quay lại', async () => { const s = await mo(); for (let i = 0; i < 9; i++) s.ghi('xong', `ma-${i}`); expect(lo().map((x) => x.length)).toEqual([8]); doc.visibilityState = 'hidden'; nghe.visibilitychange(); expect(lo().map((x) => x.length)).toEqual([8, 1]); gui.mockResolvedValue({ ok: true }); s.vaoWeb(); await vi.advanceTimersByTimeAsync(7000); (await mo()).vaoWeb(); await vi.advanceTimersByTimeAsync(7000); vi.setSystemTime(new Date('2026-12-28T18:00:00Z')); (await mo()).vaoWeb(); await vi.advanceTimersByTimeAsync(7000); expect(lo().slice(2).flat().filter((x) => x.startsWith('khach'))).toEqual(['khach:moi', 'khach:quay_lai']); gui.mockReset(); });
  it('rời trang trước khi máy chủ nhận thì trang sau đếm bù, nhận rồi thì thôi', async () => { const khach = () => lo().flat().filter((x) => x.startsWith('khach')).length; gui.mockRejectedValueOnce(new Error('mất mạng')).mockResolvedValue({ ok: true }); (await mo()).vaoWeb(); nghe.pagehide(); await vi.advanceTimersByTimeAsync(100); expect(khach()).toBe(1); (await mo()).vaoWeb(); await vi.advanceTimersByTimeAsync(7000); expect(khach()).toBe(2); (await mo()).vaoWeb(); await vi.advanceTimersByTimeAsync(7000); expect(khach()).toBe(2); gui.mockReset(); });
  it('đang gõ dở thì chỉ giữ từ khoá dài nhất', async () => { const s = await mo(); s.ghi('tim', 'cắt vid'); s.ghi('tim', 'Cắt video'); s.ghi('tim', 'cắt vi'); await vi.advanceTimersByTimeAsync(7000); expect(lo()).toEqual([['tim:cắt video']]); });
  it('không đếm: chưa nối máy chủ, máy thử, Không theo dõi, robot, máy quản trị', async () => {
    for (const o of [{ host: 'localhost' }, { host: '192.168.1.5' }, { nav: { doNotTrack: '1' } }, { nav: { globalPrivacyControl: true } }, { nav: { userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1)' } }]) { const s = await mo(o); s.vaoWeb(); s.ghi('xong', 'gop-pdf'); }
    may.hasCloud = false; (await mo()).vaoWeb(); may.hasCloud = true; const s = await mo(); expect(s.khongDem()).toBe(false); expect(s.boMayNay()).toBe(true); s.vaoWeb(); await vi.advanceTimersByTimeAsync(7000); expect(gui).not.toHaveBeenCalled(); expect(s.boMayNay(false)).toBe(false); expect(s.khongDem()).toBe(false);
  });
  it('từ khoá có dấu hiệu riêng tư thì bỏ hẳn', async () => { const { sachTim } = await mo(); expect(['  Cắt   VIDEO!! ', 'a@b.vn', '0912 345 678', 'cccd 0123', 'hợp đồng ông A.docx', 'https://abc.vn/x', 'file .rar', 'x', 'dài '.repeat(30)].map(sachTim)).toEqual(['cắt video', '', '', '', '', '', 'file .rar', '', '']); });
  it('xếp loại máy và nguồn tới', async () => {
    const { loaiMay, nguonTu } = await mo(), MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'; expect([loaiMay(MAC), loaiMay(MAC, 5), loaiMay('Mozilla/5.0 (Linux; Android 13; SM-X200)'), loaiMay('iPhone; CPU iPhone OS 18')]).toEqual(['may_tinh', 'may_tinh_bang', 'may_tinh_bang', 'dien_thoai']);
    expect([nguonTu(''), nguonTu('https://mail.google.com/'), nguonTu('https://l.facebook.com/'), nguonTu('https://coccoc.com/search'), nguonTu('https://www.woldtools.vn/', '', '', 'woldtools.vn'), nguonTu('', 'x Zalo android'), nguonTu('', '', '?utm_source=tiktok'), nguonTu('android-app://com.google.android.googlequicksearchbox/'), nguonTu('https://vnexpress.net/')]).toEqual(['truc_tiep', 'khac', 'facebook', 'coc_coc', 'truc_tiep', 'zalo', 'tiktok', 'google', 'khac']);
  });
});

describe('hàm ở máy chủ', () => {
  const db = new PGlite(), Q = '33333333-3333-4333-8333-333333333333', A = '11111111-1111-4111-8111-111111111111';
  const as = <T = Record<string, unknown>>(who: string | null, sql: string, args: unknown[] = [], ip = '1.1.1.1') => db.transaction(async (t) => { await t.query("select set_config('request.jwt.claims', $1, true), set_config('request.headers', $2, true)", [JSON.stringify(who ? { sub: who, session_id: who } : {}), JSON.stringify({ 'cf-connecting-ip': ip })]); await t.exec(`set local role ${who ? 'authenticated' : 'anon'}`); return (await t.query<T>(sql, args)).rows; });
  const ghi = (l: unknown, ip?: string) => as(null, 'select public.ghi_so($1::jsonb)', [JSON.stringify(l)], ip), so = async (loai: string) => Object.fromEntries((await db.query<{ khoa: string; so: number }>('select khoa, so from public.so_lieu where loai = $1 order by 1', [loai])).rows.map((x) => [x.khoa, x.so])), pt = async (k: number) => (await as<{ t: SoLieu }>(Q, 'select public.phan_tich($1) t', [k]))[0].t;
  beforeAll(async () => {
    await db.exec(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls; create schema auth; grant usage on schema auth, public to anon, authenticated, service_role;
      create table auth.users (id uuid primary key, email text unique, raw_user_meta_data jsonb, last_sign_in_at timestamptz); create table auth.sessions (id uuid primary key, user_id uuid);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')::uuid $$; create function auth.jwt() returns jsonb language sql stable as $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb $$;`);
    for (const f of readdirSync('supabase/migrations').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
    await db.query("insert into auth.users (id, email, raw_user_meta_data) values ($1, 'a@vidu.vn', '{}'), ($2, 'q@vidu.vn', '{}')", [A, Q]); await db.exec(`update public.ho_so set vai_tro = 'quan_tri' where id = '${Q}'; insert into auth.sessions select id, id from auth.users;`);
  }, 60000);
  beforeEach(async () => { await db.exec('truncate public.so_lieu, public.luot_dung, rieng.han_muc'); });
  it('cộng dồn mục đúng, bỏ mục sai và lô quá 8', async () => {
    await ghi([{ l: 'khach', k: 'moi' }, { l: 'gio', k: '09' }, { l: 'gio', k: '09' }, { l: 'xong', k: 'gop-pdf' }]); await ghi([{ l: 'khach', k: 'moi' }, { l: 'khach', k: 'ai đó' }, { l: 'gio', k: '24' }, { l: 'xong', k: 'Tên lạ' }, { l: 'la', k: 'x' }, null, 5]);
    await ghi({ l: 'khach', k: 'moi' }); await ghi(null); await ghi(Array(9).fill({ l: 'khach', k: 'moi' })); expect([await so('khach'), await so('gio'), await so('xong')]).toEqual([{ moi: 2 }, { '09': 2 }, { 'gop-pdf': 1 }]);
  });
  it('từ khoá: máy chủ cũng chặn email, số dài; mỗi máy 20 từ một giờ; chỉ loại này để lại dấu băm máy gọi', async () => {
    await ghi([{ l: 'tim', k: 'cắt video' }, { l: 'tim', k: 'a@b.vn' }, { l: 'tim', k: '0912 345' }, { l: 'tim', k: 'HOA' }, { l: 'tim', k: '<b>x' }]); expect(await so('tim')).toEqual({ 'cắt video': 1 });
    for (let i = 0; i < 25; i++) await ghi([{ l: 'tim', k: `từ ${i}` }]); expect(Object.keys(await so('tim')).length).toBe(20); await ghi([{ l: 'tim', k: 'máy khác' }], '2.2.2.2'); expect((await so('tim'))['máy khác']).toBe(1); await ghi([{ l: 'may', k: 'may_tinh' }], '3.3.3.3'); expect((await db.query<{ n: number }>('select count(*)::int n from rieng.han_muc')).rows[0].n).toBe(21);
  });
  it('bơm rác thì bảng không phình quá 300 khoá một loại', async () => { for (let i = 0; i < 40; i++) await ghi([...Array(8)].map((_, j) => ({ l: 'xong', k: `rac-${i}-${j}` }))); expect(Object.keys(await so('xong')).length).toBe(300); });
  it('chỉ quản trị xem được, không ai ghi thẳng vào bảng', async () => {
    await ghi([{ l: 'khach', k: 'moi' }]); await expect(as(A, 'select public.phan_tich(7)')).rejects.toThrow('khong_co_quyen'); await expect(as(null, 'select public.phan_tich(7)')).rejects.toThrow(); expect(await as(A, 'select * from public.so_lieu')).toEqual([]); await expect(as(null, 'select * from public.so_lieu')).rejects.toThrow();
    for (const w of [null, A, Q]) await expect(as(w, "insert into public.so_lieu values (current_date, 'khach', 'moi', 9)")).rejects.toThrow(); expect((await as(Q, 'select * from public.so_lieu')).length).toBe(1);
  });
  it('phân tích: kỳ này, kỳ trước, tỉ lệ làm xong chỉ tính từ ngày có đếm', async () => {
    expect(await pt(7)).toMatchObject({ dau: { mo: null, so: null }, ngay: [], cong_cu: [], nhom: [], thu: [] });
    await db.exec(`insert into public.luot_dung (ngay, cong_cu, so) select rieng.hom_nay() - d, 'gop-pdf', 10 from generate_series(0, 20) d; insert into public.luot_dung (ngay, cong_cu, so) values (rieng.hom_nay() - 9, 'nen-pdf', 4);
      insert into public.so_lieu select rieng.hom_nay() - d, l, k, 3 from generate_series(0, 3) d, (values ('khach', 'moi'), ('xong', 'gop-pdf')) v(l, k);`);
    const d = await pt(7), c = (s: string) => d.cong_cu.find((x) => x[0] === s); expect(c('gop-pdf')).toEqual(['gop-pdf', 70, 60, 60, 30, 9, 0]); expect(c('nen-pdf')).toEqual(['nen-pdf', 0, 0, 4, 0, 0, 0]); expect(d.ngay.length).toBe(14); expect(d.nhom).toEqual([['khach', 'moi', 12, 9, 0]]); expect(d.thu.length).toBe(6); expect(d.thu.every((x) => x[1] === 10)).toBe(true); expect(tongKy(d).ssLuot.chu).toBe('giảm 6% so với kỳ trước'); expect((await pt(9999)).ky).toBe(365);
  });
  it('dọn số liệu quá hai năm', async () => { await db.exec("insert into public.so_lieu values (current_date - 800, 'khach', 'moi', 1), (current_date - 10, 'khach', 'moi', 1); delete from rieng.lan_don; select rieng.nhip();"); expect(await so('khach')).toEqual({ moi: 1 }); expect((await db.query('select 1 from public.so_lieu')).rows.length).toBe(1); });
});
