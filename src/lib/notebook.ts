'use client';
import { useSyncExternalStore } from 'react';
import { donSua } from './phieu-nhap';
import { cloud, hasCloud } from './supabase';

/**
 * Sổ tay lưu ngay trên máy trước, có tài khoản thì chép lên cơ sở dữ liệu sau.
 * Mỗi mục có giờ sửa; hai nơi cùng sửa một mục thì giữ bản sửa sau cùng.
 */
export type Kind = 'viec' | 'ghi_chu' | 'danh_ba' | 'thu_chi' | 'cai_dat';
export type Data = Record<string, string | number | boolean | string[]>;
export type Item = { id: string; loai: Kind; du_lieu: Data; xoa?: boolean; sua_luc: string; ban?: boolean };
type Box = { items: Item[]; cur: string };
export type State = { ready: boolean; who: string; mail: string; items: Item[]; local: number; sync: 'off' | 'busy' | 'ok' | 'err'; err: string };
const LOCAL = 'wt:so-tay', KEEP = 60 * 864e5, KINDS: Kind[] = ['viec', 'ghi_chu', 'danh_ba', 'thu_chi', 'cai_dat'];
const EMPTY: State = { ready: false, who: '', mail: '', items: [], local: 0, sync: 'off', err: '' };
let st = EMPTY, cur = '', timer = 0, wait = 0, again = false, last = 0, on = false, job: Promise<boolean> | null = null;
const subs = new Set<() => void>(), boxKey = (u: string) => (u ? `${LOCAL}:${u}` : LOCAL);
const set = (x: Partial<State>) => { st = { ...st, ...x }; subs.forEach((f) => f()); };
export const goodItem = (x: unknown): x is Item => { const i = x as Item; return !!i && typeof i.id === 'string' && i.id.length > 0 && i.id.length <= 40 && KINDS.includes(i.loai) && !!i.du_lieu && typeof i.du_lieu === 'object' && !isNaN(Date.parse(i.sua_luc)); };
/** Ghép hai danh sách, cùng mã thì giữ bản sửa sau */
export function merge(a: Item[], b: Item[]): Item[] { const m = new Map(a.map((x) => [x.id, x])); for (const x of b) { const o = m.get(x.id), d = o ? Date.parse(x.sua_luc) - Date.parse(o.sua_luc) : 1; if (d > 0 || (d === 0 && o!.ban && !x.ban)) m.set(x.id, x); } return [...m.values()]; }
function load(u: string): Box { try { const b = JSON.parse(localStorage.getItem(boxKey(u)) ?? 'null'); return { items: (Array.isArray(b?.items) ? b.items : []).filter(goodItem), cur: typeof b?.cur === 'string' ? b.cur : '' }; } catch { return { items: [], cur: '' }; } }
function flush() {
  if (!timer) return; clearTimeout(timer); timer = 0; const u = st.who, all = merge(load(u).items, st.items).filter((x) => !(x.xoa && (!u || !x.ban) && Date.now() - Date.parse(x.sua_luc) > KEEP));
  try { localStorage.setItem(boxKey(u), JSON.stringify({ items: all, cur })); if (st.err.startsWith('Trình duyệt')) set({ err: '' }); } catch { set({ err: 'Trình duyệt không còn chỗ lưu. Hãy sao lưu ra file rồi xoá bớt mục cũ.' }); }
}
const keep = () => { if (!timer) timer = window.setTimeout(flush, 250); };
const session = (): { id: string; mail: string } | null => { if (!hasCloud) return null; try { const s = JSON.parse(localStorage.getItem('wt-phien') ?? 'null'); return s?.user?.id ? { id: s.user.id, mail: s.user.email ?? '' } : null; } catch { return null; } };
export const signedIn = () => !!session();

function open() {
  const s = session(), u = s?.id ?? '', was = st.who; if (st.ready && u === st.who) return; flush();
  // Phiên bị thu hồi: bản chép trên máy này xoá luôn, trừ khi còn mục chưa kịp đưa lên
  if (was && !u && !load(was).items.some((x) => x.ban)) { localStorage.removeItem(boxKey(was)); localStorage.removeItem('wt:ghim'); dispatchEvent(new Event('wt-doi')); }
  const b = load(u); cur = b.cur; if (cur && Date.now() - Date.parse(cur) > KEEP) { cur = ''; b.items = b.items.filter((x) => x.ban); }
  set({ ready: true, who: u, mail: s?.mail ?? '', items: b.items, local: u ? load('').items.filter((x) => !x.xoa && x.loai !== 'cai_dat').length : 0, sync: u ? 'busy' : 'off', err: '' }); if (u) sync();
}
/** Bắt đầu theo dõi; gọi nhiều lần cũng chỉ chạy một */
export function start() {
  if (on) { open(); return; } on = true; open(); addEventListener('wt-phien', open); addEventListener('pagehide', flush); addEventListener('online', () => sync());
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else { open(); if (Date.now() - last > 6e4) sync(); } });
  addEventListener('storage', (e) => { if (e.key === 'wt-phien') open(); else if (e.key === boxKey(st.who) && e.newValue) set({ items: merge(st.items, load(st.who).items) }); });
}
export const useNotebook = () => useSyncExternalStore((f) => { subs.add(f); start(); return () => { subs.delete(f); }; }, () => st, () => EMPTY);
const stamp = (old?: Item) => new Date(Math.max(Date.now(), old ? Date.parse(old.sua_luc) + 1 : 0)).toISOString();
function change(list: Item[]) { set({ items: merge(st.items, list) }); keep(); if (st.who) { clearTimeout(wait); wait = window.setTimeout(() => sync(), 900); } }
export function put(loai: Kind, du_lieu: Data, id: string = crypto.randomUUID()) { change([{ id, loai, du_lieu, sua_luc: stamp(st.items.find((x) => x.id === id)), ban: true }]); return id; }
export const putMany = (loai: Kind, l: Data[]) => change(l.map((du_lieu) => ({ id: crypto.randomUUID(), loai, du_lieu, sua_luc: stamp(), ban: true })));
/** Xoá, trả về hàm hoàn tác */
export function del(ids: string[]) { const old = st.items.filter((x) => ids.includes(x.id)); change(old.map((x) => ({ ...x, du_lieu: {}, xoa: true, sua_luc: stamp(x), ban: true }))); return () => change(old.map((x) => ({ ...x, xoa: false, sua_luc: stamp(st.items.find((y) => y.id === x.id)), ban: true }))); }
/** Chuyển những gì ghi lúc chưa đăng nhập vào tài khoản */
export function adopt() { const l = load('').items.filter((x) => !x.xoa && x.loai !== 'cai_dat'); localStorage.removeItem(LOCAL); set({ local: 0 }); change(l.map((x) => ({ ...x, ban: true }))); return l.length; }
/** Mở bản sao lưu: thêm lại mục đã mất hoặc đã xoá, mục nào trên máy mới hơn thì giữ nguyên */
export function restore(json: string) { let j; try { j = JSON.parse(json); } catch { /* báo lỗi bên dưới */ } const now = new Map(st.items.map((x) => [x.id, x])), all = (Array.isArray(j?.muc) ? j.muc : []).filter(goodItem) as Item[]; if (!all.length) throw new Error('File này không phải bản sao lưu của Sổ tay WoldTools.'); const l = all.filter((x) => { const c = now.get(x.id); return !x.xoa && x.loai !== 'cai_dat' && (!c || c.xoa || Date.parse(x.sua_luc) > Date.parse(c.sua_luc)); }); change(l.map((x) => ({ id: x.id, loai: x.loai, du_lieu: x.du_lieu, sua_luc: stamp(now.get(x.id)), ban: true }))); return l.length; }
export const dirty = () => st.items.filter((x) => x.ban).length;

/** Lấy phần mới từ tài khoản về, rồi đưa phần sửa trên máy lên. Đang chạy mà gọi thêm thì chạy tiếp một lượt nữa. */
export function sync(): Promise<boolean> { if (!st.who) return Promise.resolve(true); if (job) { again = true; return job; } return (job = run().finally(() => { job = null; if (again) { again = false; sync(); } })); }
async function run(): Promise<boolean> {
  const u = st.who; if (st.sync !== 'busy') set({ sync: 'busy' });
  try {
    const s = await cloud(), db = s.from('muc_luu'); let since = cur ? new Date(Date.parse(cur) - 1e4).toISOString() : '1970-01-01T00:00:00Z', top = cur;
    for (;;) { const { data, error } = await s.from('muc_luu').select('id,loai,du_lieu,xoa,sua_luc,nhan_luc').gt('nhan_luc', since).order('nhan_luc').limit(1000); if (error) throw error; if (st.who !== u) return false; const l = data as (Item & { nhan_luc: string })[];
      // Bản ghi mới nhất lần trước lẽ ra luôn còn; trống trơn nghĩa là phiên đã bị thu hồi, hỏi lại máy chủ để đăng xuất
      if (cur && !l.length) { await s.auth.getUser(); if (!session()) return false; }
      if (l.length) { since = top = l[l.length - 1].nhan_luc; const was = pinsOf(); set({ items: merge(st.items, l.map(({ nhan_luc: _, ...x }) => ({ ...x, ban: false }))) }); const now = pinsOf(); if (now && now !== was) showPins(now); } if (l.length < 1000) break; }
    cur = top;
    for (;;) { const d = st.items.filter((x) => x.ban).slice(0, 200); if (!d.length) break; const { error } = await db.upsert(d.map((x) => ({ chu: u, id: x.id, loai: x.loai, du_lieu: x.du_lieu, xoa: !!x.xoa, sua_luc: x.sua_luc })), { onConflict: 'chu,id' }); if (error) throw error; if (st.who !== u) return false; const sent = new Map(d.map((x) => [x.id, x.sua_luc])); set({ items: st.items.map((x) => (sent.get(x.id) === x.sua_luc ? { ...x, ban: false } : x)) }); }
    last = Date.now(); keep(); set({ sync: 'ok', err: '' }); return true;
  } catch (e) { const m = String((e as { message?: string })?.message ?? e); if (/row-level|jwt/i.test(m)) { await cloud().then((s) => s.auth.getUser()).catch(() => {}); if (!session()) return false; } set({ sync: 'err', err: /day_so_tay/.test(m) ? 'Sổ tay đã đầy (5.000 mục). Xoá bớt mục cũ để lưu thêm.' : navigator.onLine ? 'Chưa lưu được lên tài khoản, web sẽ tự thử lại. Bản trên máy này vẫn còn đủ.' : 'Đang mất mạng. Mọi thứ vẫn lưu trên máy này, có mạng sẽ tự đưa lên.' }); return false; }
}
/** Mục đã ghim ở trang chủ đi theo tài khoản */
const pinsOf = () => { const x = st.items.find((i) => i.id === 'ghim' && !i.xoa); return x ? JSON.stringify(x.du_lieu.ghim) : ''; };
const showPins = (j: string) => { try { localStorage.setItem('wt:ghim', j); dispatchEvent(new Event('wt-doi')); } catch { /* bỏ qua */ } };
export function savePins(l: string[]) { start(); if (st.who) put('cai_dat', { ghim: l }, 'ghim'); }
/** Đăng xuất: đưa nốt phần chưa lưu lên rồi xoá bản chép trên máy */
export async function leave(force = false) { for (let i = 0; i < 3 && !force && dirty(); i++) await sync(); if (!force && dirty()) return dirty(); const u = st.who, s = await cloud(); clearTimeout(timer); timer = 0; clearTimeout(wait); await s.auth.signOut({ scope: 'local' }).catch(() => {}); localStorage.removeItem('wt-phien'); if (u) localStorage.removeItem(boxKey(u)); localStorage.removeItem('wt:ghim'); donSua(); st = { ...EMPTY }; dispatchEvent(new Event('wt-doi')); dispatchEvent(new Event('wt-phien')); open(); return 0; }
