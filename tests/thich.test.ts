// Danh sách Yêu thích đi theo tài khoản: chạy đúng mã của web với một máy chủ giả, mỗi máy là một bộ nhớ riêng.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ghepThich, traVe, xepLai } from '@/lib/thich';

type Dong = { chu: string; id: string; loai: string; du_lieu: { ghim?: string[] }; xoa: boolean; sua_luc: string; nhan_luc: string };
const may = vi.hoisted(() => ({ bang: [] as unknown[], hong: false, treo: null as Promise<void> | null, chu: '', dong: 0 }));
const bang = may.bang as Dong[], gio = Date.now.bind(Date);
vi.mock('@/lib/supabase', () => {
  const luc = () => new Date(gio() + ++may.dong).toISOString();
  const lay = (tu: string) => bang.filter((x) => x.chu === may.chu && x.nhan_luc > tu).sort((a, b) => a.nhan_luc.localeCompare(b.nhan_luc)).map((x) => structuredClone(x));
  const s = { auth: { getUser: async () => ({}), signOut: async () => ({}) }, from: () => ({
    select: () => ({ gt: (_: string, tu: string) => ({ order: () => ({ limit: async () => { if (may.treo) await may.treo; return may.hong ? { data: null, error: { message: 'mất mạng' } } : { data: lay(tu), error: null }; } }) }) }),
    upsert: (d: Dong | Dong[]) => { const l = Array.isArray(d) ? d : [d], ghi = () => { if (may.hong) return { data: null, error: { message: 'mất mạng' } }; const nhan: { id: string }[] = []; for (const y of l) { /* như trigger thật: giờ sửa không được quá giờ máy chủ 10 phút */ const x = { ...y, sua_luc: new Date(Math.min(Date.parse(y.sua_luc), gio() + 6e5)).toISOString() }, i = bang.findIndex((y) => y.chu === x.chu && y.id === x.id); if (i >= 0 && bang[i].sua_luc > x.sua_luc) continue; const m = { ...structuredClone(x), nhan_luc: luc() }; if (i >= 0) bang[i] = m; else bang.push(m); nhan.push({ id: x.id }); } return { data: nhan, error: null }; }; const p = Promise.resolve().then(ghi); return Object.assign(p, { select: () => p }); },
  }) };
  return { hasCloud: true, cloud: async () => s, coPhien: () => !!localStorage.getItem('wt-phien'), rest: () => undefined };
});
/** Tải lại trang thì hẹn giờ của trang cũ mất theo */
const that = globalThis.setTimeout, hen = new Set<ReturnType<typeof setTimeout>>(); let dong = () => {};
const nghi = (ms: number) => new Promise((r) => that(r, ms));
/** Một trình duyệt: bộ nhớ giữ nguyên qua các lần tải lại trang */
class May {
  /** Đồng hồ máy này chạy nhanh bao nhiêu mili giây */ lech = 0; kho = new Map<string, string>(); m!: typeof import('@/lib/notebook'); u!: typeof import('@/lib/usage');
  async mo() { dong(); Date.now = () => gio() + this.lech; hen.forEach(clearTimeout); hen.clear(); vi.resetModules(); const k = this.kho, ev = new EventTarget(); const ls = { getItem: (x: string) => k.get(x) ?? null, setItem: (x: string, v: string) => { k.set(x, String(v)); }, removeItem: (x: string) => { k.delete(x); } };
    Object.assign(globalThis, { localStorage: ls, addEventListener: ev.addEventListener.bind(ev), dispatchEvent: ev.dispatchEvent.bind(ev), document: { addEventListener() {}, hidden: false } }); (globalThis as { window?: unknown }).window = globalThis; dong = () => { ev.dispatchEvent(new Event('pagehide')); }; globalThis.setTimeout = ((f: () => void, ms?: number) => { const h = that(f, ms); hen.add(h); return h; }) as typeof setTimeout; this.m = await import('@/lib/notebook'); this.u = await import('@/lib/usage'); return this; }
  /** Đăng nhập (chỉ có phiên, sổ tay chưa chạy) */
  vao(u: string) { may.chu = u; this.kho.set('wt-phien', JSON.stringify({ user: { id: u } })); return this; }
  chay() { this.m.start(); return this.m.sync(); }
  get l() { return this.u.thich().join(); }
}
const tk = (u: string) => (bang.find((x) => x.chu === u && x.id === 'ghim')?.du_lieu.ghim ?? []).join();
const dat = (u: string, l: string[]) => { bang.push({ chu: u, id: 'ghim', loai: 'cai_dat', du_lieu: { ghim: l }, xoa: false, sua_luc: new Date(Date.now() - 6e4).toISOString(), nhan_luc: new Date(Date.now() - 6e4).toISOString() }); };
/** Chờ mọi lượt lưu đang chạy và lượt nối tiếp */
const yen = async (x: May) => { await nghi(30); for (let i = 0; i < 4; i++) { await x.m.dangLuu(); await x.m.sync(); } };
beforeEach(() => { Date.now = gio; bang.length = 0; may.hong = false; may.treo = null; });

describe('ghép Yêu thích', () => {
  it('ba bản: gốc, máy, tài khoản', () => {
    expect(ghepThich([], ['d'], ['a', 'b'])).toEqual(['a', 'b', 'd']); expect(ghepThich(['a', 'b'], ['b'], ['a', 'b', 'c'])).toEqual(['b', 'c']); expect(ghepThich(['a', 'b'], ['b', 'a'], ['a', 'b'])).toEqual(['b', 'a']); expect(ghepThich(['a'], ['a'], ['c', 'a'])).toEqual(['c', 'a']); expect(ghepThich(['a', 'b'], [], ['a', 'b'])).toEqual([]);
  });
  it('trả về chỗ cũ, xếp lại mà không mất tên lạ', () => {
    expect(traVe(['a', 'c', 'd'], 'b', ['a', 'b', 'c'])).toEqual(['a', 'b', 'c', 'd']); expect(traVe(['c'], 'b', ['a', 'b', 'c'])).toEqual(['b', 'c']); expect(traVe(['b'], 'b', ['b'])).toEqual(['b']); expect(xepLai(['a', 'moi', 'b'], ['b', 'a'])).toEqual(['b', 'moi', 'a']);
  });
});
describe('Yêu thích đi theo tài khoản', () => {
  it('chọn trước khi đăng nhập thì gộp vào, không đè', async () => { dat('A', ['a', 'b']); const x = await new May().mo(); x.u.doiThich('d'); x.vao('A'); await x.chay(); await yen(x); expect(tk('A')).toBe('a,b,d'); expect(x.l).toBe('a,b,d'); });
  it('vừa đăng nhập, bấm ngôi sao khi chưa lấy xong danh sách', async () => { dat('A', ['a', 'b']); let tha = () => {}; may.treo = new Promise((r) => { tha = r; }); const x = await new May().mo(); x.vao('A'); const p = x.chay(); x.u.doiThich('d'); await nghi(30); tha(); may.treo = null; await p; await yen(x); expect(tk('A')).toBe('a,b,d'); });
  it('lần lấy đầu bị mất mạng, bấm thêm, có mạng lại thì đủ cả', async () => { dat('A', ['a', 'b']); may.hong = true; const x = await new May().mo(); x.vao('A'); await x.chay(); x.u.doiThich('d'); await yen(x); expect(x.m.dirty()).toBe(1); may.hong = false; await yen(x); expect(tk('A')).toBe('a,b,d'); expect(x.m.dirty()).toBe(0); });
  it('hai máy cùng đổi: máy kia thêm x, y; máy này thêm z, bỏ a', async () => { dat('A', ['a', 'b']); const x = await new May().mo(); x.vao('A'); await x.chay(); expect(x.l).toBe('a,b'); const g = bang.find((d) => d.id === 'ghim')!; g.du_lieu = { ghim: ['a', 'b', 'x', 'y'] }; g.sua_luc = g.nhan_luc = new Date(Date.now() + 50).toISOString(); await x.mo(); x.u.doiThich('z'); x.u.doiThich('a'); await yen(x); expect(tk('A')).toBe('b,x,y,z'); expect(x.l).toBe('b,x,y,z'); });
  it('bỏ một công cụ khi đang lưu thì không tự hiện lại', async () => { dat('A', ['a', 'b']); const x = await new May().mo(); x.vao('A'); await x.chay(); const p = x.m.sync(); x.u.doiThich('a'); await p; await yen(x); expect(tk('A')).toBe('b'); });
  it('danh sách của A không lẫn sang B', async () => { dat('A', ['a1']); dat('B', ['b1']); const x = await new May().mo(); x.vao('A'); await x.chay(); expect(x.l).toBe('a1'); x.kho.delete('wt-phien'); await x.mo(); x.vao('B'); await x.chay(); await yen(x); expect(tk('B')).toBe('b1'); expect(x.l).toBe('b1'); expect(tk('A')).toBe('a1'); });
  it('danh sách trên máy hỏng hoặc bị xoá thì lấy lại từ tài khoản, không xoá sạch tài khoản', async () => { dat('A', ['a', 'b']); const x = await new May().mo(); x.vao('A'); await x.chay(); for (const v of ['{hỏng', null]) { if (v) x.kho.set('wt:ghim', v); else x.kho.delete('wt:ghim'); await x.mo(); await x.chay(); await yen(x); expect(x.l).toBe('a,b'); x.u.doiThich('z'); await yen(x); expect(tk('A')).toBe('a,b,z'); x.u.doiThich('z'); await yen(x); expect(tk('A')).toBe('a,b'); } });
  it.each([['đúng giờ', 0], ['nhanh 20 phút', 12e5], ['nhanh 15 giờ vì sai múi giờ', 54e6], ['chậm 15 giờ', -54e6]])('máy %s vẫn nhận phần máy khác vừa thêm, tải lại trang không quay về bản cũ', async (_, lech) => {
    const x = await new May().mo(); x.lech = lech; await x.mo(); x.vao('A'); x.u.doiThich('a'); await x.chay(); await yen(x); await nghi(300); expect(tk('A')).toBe('a');
    const g = bang.find((d) => d.id === 'ghim')!; g.du_lieu = { ghim: ['a', 'y'] }; g.sua_luc = new Date(Math.max(gio(), Date.parse(g.sua_luc) + 1)).toISOString(); g.nhan_luc = new Date(gio() + 20).toISOString(); await yen(x); expect(x.l).toBe('a,y');
    await nghi(300); await x.mo(); await x.chay(); await yen(x); expect(x.l).toBe('a,y'); x.u.doiThich('z'); await yen(x); expect(tk('A')).toBe('a,y,z'); await nghi(300); await x.mo(); await x.chay(); await yen(x); expect(x.l).toBe('a,y,z'); expect(tk('A')).toBe('a,y,z');
  });
  it('máy nhanh giờ: mục sổ tay đang sửa dở không bị bản cũ trên tài khoản đè', async () => { const x = await new May().mo(); x.lech = 54e6; await x.mo(); x.vao('A'); x.m.start(); const id = x.m.put('viec', { t: 'một' }); await yen(x); x.m.put('viec', { t: 'hai' }, id); expect(x.m.dirty()).toBe(1); await yen(x); expect(bang.find((d) => d.id === id)!.du_lieu).toEqual({ t: 'hai' }); expect(x.m.dirty()).toBe(0); });
  it('A hết phiên, B vào ở trang chưa chạy sổ tay rồi bấm ngôi sao ngay: không lẫn của A, không mất của B', async () => { dat('A', ['a1']); dat('B', ['b1']); const x = await new May().mo(); x.vao('A'); await x.chay(); await yen(x); x.kho.delete('wt-phien'); await x.mo(); x.vao('B'); x.m.start(); expect(x.l).toBe(''); x.u.doiThich('moi'); await yen(x); expect(tk('B')).toBe('b1,moi'); expect(tk('A')).toBe('a1'); });
  it('đặt lại mật khẩu khi Yêu thích chưa kịp đưa lên: người đó vào lại vẫn còn, người khác vào thì không thấy', async () => {
    for (const ai of ['A', 'B']) { bang.length = 0; dat('A', ['a']); dat('B', ['b1']); const x = await new May().mo(); x.vao('A'); await x.chay(); await yen(x); may.hong = true; x.u.doiThich('d'); await yen(x); may.hong = false; await x.mo(); expect(await x.m.leave()).toBe(0); x.vao(ai); x.m.start(); await yen(x); expect(x.l).toBe(ai === 'A' ? 'a,d' : 'b1'); expect(tk('B')).toBe('b1'); if (ai === 'A') expect(tk('A')).toBe('a,d'); }
  });
  it('tự bỏ hết thì tài khoản cũng trống', async () => { dat('A', ['a']); const x = await new May().mo(); x.vao('A'); await x.chay(); x.u.doiThich('a'); await yen(x); expect(tk('A')).toBe(''); await x.mo(); await x.chay(); expect(x.l).toBe(''); });
  it('đăng xuất: chưa đưa lên được thì báo còn mục, đưa xong thì máy sạch', async () => { dat('A', ['a']); may.hong = true; const x = await new May().mo(); x.u.doiThich('d'); x.vao('A'); await x.chay(); expect(await x.m.leave()).toBe(1); expect(x.l).toBe('d'); may.hong = false; expect(await x.m.leave()).toBe(0); expect(tk('A')).toBe('a,d'); expect([...x.kho.keys()].filter((k) => /ghim|so-tay|phien/.test(k))).toEqual([]); });
});
describe('tìm ra trang Yêu thích, nhóm, dịch vụ', () => {
  it('gõ tên trang, tên cũ, tên nhóm', async () => {
    const { search } = await import('@/lib/search'); for (const q of ['yeu thich', 'Yêu thích', 'đã ghim', 'da ghim']) expect(search(q)[0]?.href, q).toBe('/yeu-thich'); expect(search('kinh doanh, tài chính')[0].href).toBe('/nhom/ban-hang'); expect(search('kinh doanh').map((x) => x.href)).toContain('/nhom/ban-hang');
    for (const q of ['pdf', 'ảnh', 'excel', 'gộp pdf']) expect(search(q)[0].href, q).toMatch(/^\/cong-cu\//);
  });
  it('"thue" không dấu: thuê làm web thì ra dịch vụ, còn lại vẫn là thuế', async () => {
    const { search } = await import('@/lib/search'); for (const q of ['thue lam web', 'thue lam trang web', 'thue lam file excel', 'thuê làm web', 'nho lam powerpoint']) expect(search(q)[0]?.href, q).toBe('/dich-vu-lam-file'); for (const q of ['trang web', 'làm trang web', 'lam trang web', 'website bán hàng', 'web app', 'can lam trang web']) expect(search(q)[0]?.href, q).toBe('/dich-vu-lam-file'); for (const [q, h] of [['trang web tính lương', 'luong-gross-net'], ['website đổi tên file', 'doi-ten-file'], ['trang web tạo mã qr', 'tao-ma-qr'], ['tim trang web gop file pdf', 'gop-pdf']]) { const l = search(q).map((x) => x.href); expect(l[0], q).toMatch(/^\/cong-cu\//); expect(l, q).toContain(`/cong-cu/${h}`); } for (const q of ['làm trang web tính lương', 'website giới thiệu công ty']) expect(search(q)[0].href, q).toBe('/dich-vu-lam-file'); for (const q of ['lưu trang web thành pdf', 'chép từ trang web', 'sắp xếp trang', 'web gộp pdf']) expect(search(q)[0]?.href, q).toMatch(/^\/cong-cu\//); for (const q of ['thue', 'thue tncn', 'thue thu nhap ca nhan', 'thue vat', 'thue lam them gio']) expect(search(q)[0]?.href, q).not.toBe('/dich-vu-lam-file');
  });
});
