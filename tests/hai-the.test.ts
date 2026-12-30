// Hai thẻ cùng mở trên một máy: mỗi thẻ là một bản mã riêng, dùng chung bộ nhớ, ghi thì báo 'storage' cho thẻ kia. Máy chủ giả kẹp giờ sửa như trigger thật.
import { AsyncLocalStorage } from 'node:async_hooks';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { duAnMoi, goi, mo, viecMoi, type Viec } from '@/lib/gantt';
import type { Data } from '@/lib/notebook';

type Dong = { chu: string; id: string; loai: string; du_lieu: Record<string, unknown>; xoa: boolean; sua_luc: string; nhan_luc: string };
type NB = typeof import('@/lib/notebook'); type US = typeof import('@/lib/usage');
const may = vi.hoisted(() => ({ bang: [] as unknown[], chu: '', dong: 0, chen: null as null | (() => void), khoa: '', gui: 0 })), bang = may.bang as Dong[], gio = Date.now.bind(Date);
vi.mock('@/lib/supabase', () => {
  const s = { auth: { getUser: async () => ({}), signOut: async () => ({}) }, from: () => ({
    select: () => ({ gt: (_: string, tu: string) => ({ order: () => ({ limit: async () => ({ data: bang.filter((x) => x.chu === may.chu && x.nhan_luc > tu).sort((a, b) => a.nhan_luc.localeCompare(b.nhan_luc)).map((x) => structuredClone(x)), error: null }) }) }) }),
    upsert: (d: Dong | Dong[]) => { const p = Promise.resolve().then(() => { const chen = may.chen; may.chen = null; may.gui++; chen?.(); const nhan: { id: string }[] = []; for (const y of [d].flat()) { if (may.khoa && y.loai === may.khoa) continue; const x = { ...y, sua_luc: new Date(Math.min(Date.parse(y.sua_luc), gio() + 6e5)).toISOString() }, i = bang.findIndex((z) => z.chu === x.chu && z.id === x.id); if (i >= 0 && bang[i].sua_luc > x.sua_luc) continue; const m = { ...structuredClone(x), nhan_luc: new Date(gio() + ++may.dong).toISOString() }; if (i >= 0) bang[i] = m; else bang.push(m); nhan.push({ id: x.id }); } return { data: nhan, error: null }; }); return Object.assign(p, { select: () => p }); },
  }) };
  return { hasCloud: true, cloud: async () => s, coPhien: () => !!localStorage.getItem('wt-phien'), rest: () => undefined };
});
const nghi = (ms: number) => new Promise((r) => setTimeout(r, ms)), dangO = new AsyncLocalStorage<The>(); let the: The[] = [], kho = new Map<string, string>();
/** Mọi việc gọi qua đây đều được ghi là của thẻ nào, để chỉ báo cho thẻ kia */
const cua = <T extends object>(t: The, m: T): T => new Proxy(m, { get: (o, k) => { const v: unknown = Reflect.get(o, k); return typeof v === 'function' ? (...x: unknown[]) => dangO.run(t, () => v(...x)) : v; } });
class The { ev = new EventTarget(); m!: NB; u!: US; async mo() { vi.resetModules(); Object.assign(globalThis, { addEventListener: this.ev.addEventListener.bind(this.ev), document: { addEventListener() {}, hidden: false } }); this.m = cua(this, await import('@/lib/notebook')); this.u = cua(this, await import('@/lib/usage')); this.m.start(); the.push(this); return this; } }
const bao = (key: string, newValue: string | null) => { const viet = dangO.getStore(); for (const t of the) if (t !== viet) queueMicrotask(() => dangO.run(t, () => t.ev.dispatchEvent(Object.assign(new Event('storage'), { key, newValue })))); };
const yen = async (t: The) => { for (let i = 0; i < 3; i++) await t.m.sync(); await nghi(320); }, tk = (id: string) => bang.find((x) => x.id === id)?.du_lieu, may1 = (id: string) => (JSON.parse(kho.get('wt:so-tay:A')!).items as Dong[]).find((x) => x.id === id)?.du_lieu;
beforeEach(() => {
  Date.now = gio; may.chen = null; may.khoa = ''; may.gui = 0; bang.length = 0; the = []; kho = new Map([['wt-phien', '{"user":{"id":"A"}}']]); may.chu = 'A';
  Object.assign(globalThis, { window: globalThis, dispatchEvent: (e: Event) => { for (const t of the) t.ev.dispatchEvent(new Event(e.type)); return true; }, localStorage: { getItem: (x: string) => kho.get(x) ?? null, setItem: (x: string, v: string) => { const cu = kho.get(x); kho.set(x, String(v)); if (cu !== String(v)) bao(x, String(v)); }, removeItem: (x: string) => { if (kho.delete(x)) bao(x, null); } } });
});
it.each([['đúng giờ', 0], ['nhanh 20 phút', 12e5], ['nhanh 15 giờ', 54e6]])('hai thẻ, máy %s: điện thoại vừa sửa thì thẻ nào cũng theo, không kéo bản cũ về', async (_, lech) => {
  Date.now = () => gio() + lech; const a = await new The().mo(); await nghi(100); const id = a.m.put('ghi_chu', { t: 'cũ' }); a.u.doiThich('a'); await nghi(1500); const b = await new The().mo(); await yen(b);
  for (const [x, d] of [[id, { t: 'điện thoại sửa' }], ['ghim', { ghim: ['a', 'dt'] }]] as const) { const r = bang.find((y) => y.id === x)!; r.du_lieu = d; r.sua_luc = new Date(Math.max(gio(), Date.parse(r.sua_luc) + 1)).toISOString(); r.nhan_luc = new Date(gio() + ++may.dong + 20).toISOString(); }
  await yen(b); expect(b.u.thich()).toEqual(['a', 'dt']); a.m.put('viec', { t: 'ghi ở thẻ 1' }); await nghi(1500); b.m.put('viec', { t: 'ghi ở thẻ 2' }); await nghi(1500); expect(may1(id)).toEqual({ t: 'điện thoại sửa' }); b.u.doiThich('z'); await nghi(1400); expect(tk('ghim')).toEqual({ ghim: ['a', 'dt', 'z'] }); expect(tk(id)).toEqual({ t: 'điện thoại sửa' }); expect(bang.filter((x) => x.loai === 'viec').length).toBe(2);
  the = []; const c = await new The().mo(); await yen(c); expect(c.u.thich()).toEqual(['a', 'dt', 'z']); expect(may1(id)).toEqual({ t: 'điện thoại sửa' });
}, 20000);
it('A chưa đưa lên được lần nào thì rời máy: B vào không bị gộp Yêu thích của A', async () => { kho.set('wt:ghim', '["cua-A"]'); vi.resetModules(); const m = await import('@/lib/notebook'); expect(await m.leave()).toBe(0); expect(kho.get('wt:ghim')).toBe('["cua-A"]'); may.chu = 'B'; kho.set('wt-phien', '{"user":{"id":"B"}}'); const y = await new The().mo(); await yen(y); expect(y.u.thich()).toEqual([]); expect(bang).toEqual([]); }, 20000);
describe('hai máy cùng sửa một dự án', () => {
  const G = goi(duAnMoi({ ten: 'Dự án', viec: ['a', 'b', 'c'].map((id) => viecMoi({ id, ten: `Việc ${id}`, cap: 0, bd: '2026-06-01', ngay: 3 })) })), sua = (x: Data, id: string, o: Partial<Viec>) => { const d = mo(x); return goi({ ...d, viec: d.viec.map((v) => (v.id === id ? { ...v, ...o } : v)) }); };
  const dt = (id: string, f: (x: Data) => Data) => { const r = bang.find((y) => y.id === id)!; r.du_lieu = f(r.du_lieu as Data); r.sua_luc = new Date(Math.max(gio(), Date.parse(r.sua_luc) + 1)).toISOString(); r.nhan_luc = new Date(gio() + ++may.dong + 20).toISOString(); }, xem = (x: unknown) => mo(x as Data).viec.map((v) => `${v.id}${v.ngay}/${v.xong}/${v.nguoi}`).join(' ');
  it('mỗi máy sửa một việc thì tài khoản giữ đủ cả hai, sửa xong không còn bản gốc dư lại', async () => {
    const a = await new The().mo(), id = a.m.put('du_an', G); await yen(a); expect(xem(tk(id))).toBe('a3/0/ b3/0/ c3/0/');
    dt(id, (x) => sua(x, 'b', { xong: 80, nguoi: 'Lan' })); a.m.put('du_an', sua(G, 'a', { ngay: 9 }), id); a.m.put('du_an', sua(sua(G, 'a', { ngay: 9 }), 'c', { xong: 10 }), id); await nghi(1500); await yen(a);
    expect(xem(tk(id))).toBe('a9/0/ b3/80/Lan c3/10/'); expect(xem(may1(id))).toBe('a9/0/ b3/80/Lan c3/10/'); const cat = JSON.parse(kho.get('wt:so-tay:A')!).items.find((x: { id: string }) => x.id === id); expect([cat.ban, cat.goc]).toEqual([false, undefined]);
  }, 20000);
  it('máy kia ghi chen đúng lúc máy này đang gửi thì vẫn không mất phần nào', async () => {
    const a = await new The().mo(), id = a.m.put('du_an', G); await yen(a); may.chen = () => { dt(id, (x) => sua(x, 'b', { xong: 50 })); bang.find((y) => y.id === id)!.sua_luc = new Date(gio() + 5000).toISOString(); };
    a.m.put('du_an', sua(G, 'a', { ngay: 7 }), id); await nghi(1500); await yen(a); expect(xem(tk(id))).toBe('a7/0/ b3/50/ c3/0/'); expect(xem(may1(id))).toBe('a7/0/ b3/50/ c3/0/');
  }, 20000);
  it('máy kia lưu lại mà nội dung không đổi, giờ sửa muộn hơn: phần sửa ở máy này vẫn lên, không gửi lặp', async () => {
    const a = await new The().mo(), id = a.m.put('du_an', G); await yen(a); a.m.put('du_an', sua(G, 'a', { ngay: 7 }), id); dt(id, (x) => structuredClone(x)); bang.find((y) => y.id === id)!.sua_luc = new Date(gio() + 3e5).toISOString(); may.gui = 0; await nghi(1800); await yen(a); expect(xem(tk(id))).toBe('a7/0/ b3/0/ c3/0/'); expect(may.gui).toBeLessThanOrEqual(2);
  }, 20000);
  it('sửa tiếp trong lúc đang gửi, rồi máy kia sửa: ghép đúng từ bản vừa gửi', async () => {
    const a = await new The().mo(), id = a.m.put('du_an', G); await yen(a); may.chen = () => { a.m.put('du_an', sua(sua(G, 'a', { ngay: 7 }), 'a', { ngay: 8 }), id); };
    a.m.put('du_an', sua(G, 'a', { ngay: 7 }), id); await nghi(1300); dt(id, (x) => sua(x, 'c', { nguoi: 'Bình' })); await nghi(1500); await yen(a); await yen(a); expect(xem(tk(id))).toBe('a8/0/ b3/0/ c3/0/Bình');
  }, 20000);
  it('hết hạn dùng thử nên máy chủ không nhận: thử lại vài lần rồi thôi, không gửi mãi', async () => {
    const a = await new The().mo(), id = a.m.put('du_an', G); await yen(a); may.khoa = 'du_an'; may.gui = 0; a.m.put('du_an', sua(G, 'a', { ngay: 7 }), id); await nghi(2500); const n = may.gui; expect(n).toBeGreaterThan(0); expect(n).toBeLessThanOrEqual(3); await nghi(1500); expect(may.gui).toBe(n); expect(xem(tk(id))).toBe('a3/0/ b3/0/ c3/0/'); expect(a.m.dirty()).toBe(1); expect(xem(may1(id))).toBe('a7/0/ b3/0/ c3/0/');
    may.khoa = ''; await yen(a); expect(xem(tk(id))).toBe('a7/0/ b3/0/ c3/0/'); expect(a.m.dirty()).toBe(0);
  }, 20000);
  it('máy kia xoá dự án sau lần sửa cuối của máy này thì theo bên xoá, lấy lại vẫn đủ', async () => {
    const a = await new The().mo(), id = a.m.put('du_an', G); await yen(a); const lay = a.m.del([id]); await nghi(1300); expect(bang.find((x) => x.id === id)!.xoa).toBe(true); lay(); await nghi(1300); await yen(a); expect(bang.find((x) => x.id === id)!.xoa).toBe(false); expect(xem(tk(id))).toBe('a3/0/ b3/0/ c3/0/');
  }, 20000);
});
