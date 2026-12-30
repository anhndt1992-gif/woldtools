// Hai thẻ cùng mở trên một máy: mỗi thẻ là một bản mã riêng, dùng chung bộ nhớ, ghi thì báo 'storage' cho thẻ kia. Máy chủ giả kẹp giờ sửa như trigger thật.
import { AsyncLocalStorage } from 'node:async_hooks';
import { beforeEach, expect, it, vi } from 'vitest';

type Dong = { chu: string; id: string; loai: string; du_lieu: Record<string, unknown>; xoa: boolean; sua_luc: string; nhan_luc: string };
type NB = typeof import('@/lib/notebook'); type US = typeof import('@/lib/usage');
const may = vi.hoisted(() => ({ bang: [] as unknown[], chu: '', dong: 0 })), bang = may.bang as Dong[], gio = Date.now.bind(Date);
vi.mock('@/lib/supabase', () => {
  const s = { auth: { getUser: async () => ({}), signOut: async () => ({}) }, from: () => ({
    select: () => ({ gt: (_: string, tu: string) => ({ order: () => ({ limit: async () => ({ data: bang.filter((x) => x.chu === may.chu && x.nhan_luc > tu).sort((a, b) => a.nhan_luc.localeCompare(b.nhan_luc)).map((x) => structuredClone(x)), error: null }) }) }) }),
    upsert: (d: Dong | Dong[]) => { const p = Promise.resolve().then(() => { const nhan: { id: string }[] = []; for (const y of [d].flat()) { const x = { ...y, sua_luc: new Date(Math.min(Date.parse(y.sua_luc), gio() + 6e5)).toISOString() }, i = bang.findIndex((z) => z.chu === x.chu && z.id === x.id); if (i >= 0 && bang[i].sua_luc > x.sua_luc) continue; const m = { ...structuredClone(x), nhan_luc: new Date(gio() + ++may.dong).toISOString() }; if (i >= 0) bang[i] = m; else bang.push(m); nhan.push({ id: x.id }); } return { data: nhan, error: null }; }); return Object.assign(p, { select: () => p }); },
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
  Date.now = gio; bang.length = 0; the = []; kho = new Map([['wt-phien', '{"user":{"id":"A"}}']]); may.chu = 'A';
  Object.assign(globalThis, { window: globalThis, dispatchEvent: (e: Event) => { for (const t of the) t.ev.dispatchEvent(new Event(e.type)); return true; }, localStorage: { getItem: (x: string) => kho.get(x) ?? null, setItem: (x: string, v: string) => { const cu = kho.get(x); kho.set(x, String(v)); if (cu !== String(v)) bao(x, String(v)); }, removeItem: (x: string) => { if (kho.delete(x)) bao(x, null); } } });
});
it.each([['đúng giờ', 0], ['nhanh 20 phút', 12e5], ['nhanh 15 giờ', 54e6]])('hai thẻ, máy %s: điện thoại vừa sửa thì thẻ nào cũng theo, không kéo bản cũ về', async (_, lech) => {
  Date.now = () => gio() + lech; const a = await new The().mo(); await nghi(100); const id = a.m.put('ghi_chu', { t: 'cũ' }); a.u.doiThich('a'); await nghi(1500); const b = await new The().mo(); await yen(b);
  for (const [x, d] of [[id, { t: 'điện thoại sửa' }], ['ghim', { ghim: ['a', 'dt'] }]] as const) { const r = bang.find((y) => y.id === x)!; r.du_lieu = d; r.sua_luc = new Date(Math.max(gio(), Date.parse(r.sua_luc) + 1)).toISOString(); r.nhan_luc = new Date(gio() + ++may.dong + 20).toISOString(); }
  await yen(b); expect(b.u.thich()).toEqual(['a', 'dt']); a.m.put('viec', { t: 'ghi ở thẻ 1' }); await nghi(1500); b.m.put('viec', { t: 'ghi ở thẻ 2' }); await nghi(1500); expect(may1(id)).toEqual({ t: 'điện thoại sửa' }); b.u.doiThich('z'); await nghi(1400); expect(tk('ghim')).toEqual({ ghim: ['a', 'dt', 'z'] }); expect(tk(id)).toEqual({ t: 'điện thoại sửa' }); expect(bang.filter((x) => x.loai === 'viec').length).toBe(2);
  the = []; const c = await new The().mo(); await yen(c); expect(c.u.thich()).toEqual(['a', 'dt', 'z']); expect(may1(id)).toEqual({ t: 'điện thoại sửa' });
}, 20000);
it('A chưa đưa lên được lần nào thì rời máy: B vào không bị gộp Yêu thích của A', async () => { kho.set('wt:ghim', '["cua-A"]'); vi.resetModules(); const m = await import('@/lib/notebook'); expect(await m.leave()).toBe(0); expect(kho.get('wt:ghim')).toBe('["cua-A"]'); may.chu = 'B'; kho.set('wt-phien', '{"user":{"id":"B"}}'); const y = await new The().mo(); await yen(y); expect(y.u.thich()).toEqual([]); expect(bang).toEqual([]); }, 20000);
