'use client';
import { useSyncExternalStore } from 'react';
import { donSua } from './phieu-nhap';
import { cloud, hasCloud } from './supabase';
import { conThich, cuaNguoiKhac, docThich, ghiGoc, ghiThich, giong, khopThich, nhanChu, xoaThich } from './thich';

/**
 * Sổ tay lưu ngay trên máy trước, có tài khoản thì chép lên cơ sở dữ liệu sau.
 * Mỗi mục có giờ sửa; hai nơi cùng sửa một mục thì giữ bản sửa sau cùng. Riêng dự án thì ghép theo từng việc, từng ô.
 */
export type Kind = 'viec' | 'ghi_chu' | 'danh_ba' | 'thu_chi' | 'cai_dat' | 'du_an';
export type Data = Record<string, string | number | boolean | string[]>;
export type Item = { id: string; loai: Kind; du_lieu: Data; xoa?: boolean; sua_luc: string; ban?: boolean; /** dự án đang sửa dở: bản của tài khoản lúc bắt đầu sửa, để ghép khi máy khác cũng vừa sửa */ goc?: Data };
/** v: đời của bản cất trên máy. Bản đời cũ chưa biết kế hoạch dự án nên bỏ sót khi đọc; gặp bản đó thì lấy lại từ đầu một lần */
type Box = { items: Item[]; cur: string };
const DOI = 2;
export type State = { ready: boolean; who: string; mail: string; items: Item[]; local: number; sync: 'off' | 'busy' | 'ok' | 'err'; err: string };
const LOCAL = 'wt:so-tay', KEEP = 60 * 864e5, KINDS: Kind[] = ['viec', 'ghi_chu', 'danh_ba', 'thu_chi', 'cai_dat', 'du_an'];
const EMPTY: State = { ready: false, who: '', mail: '', items: [], local: 0, sync: 'off', err: '' };
let st = EMPTY, cur = '', timer = 0, wait = 0, again = false, last = 0, on = false, job: Promise<boolean> | null = null;
const subs = new Set<() => void>(), boxKey = (u: string) => (u ? `${LOCAL}:${u}` : LOCAL);
const set = (x: Partial<State>) => { st = { ...st, ...x }; subs.forEach((f) => f()); };
export const goodItem = (x: unknown): x is Item => { const i = x as Item; return !!i && typeof i.id === 'string' && i.id.length > 0 && i.id.length <= 40 && KINDS.includes(i.loai) && !!i.du_lieu && typeof i.du_lieu === 'object' && !isNaN(Date.parse(i.sua_luc)); };
/** Ghép hai danh sách, cùng mã thì giữ bản sửa sau */
export function merge(a: Item[], b: Item[]): Item[] { const m = new Map(a.map((x) => [x.id, x])); for (const x of b) { const o = m.get(x.id), d = o ? Date.parse(x.sua_luc) - Date.parse(o.sua_luc) : 1; if (d > 0 || (d === 0 && o!.ban && !x.ban)) m.set(x.id, x); } return [...m.values()]; }
function load(u: string): Box { try { const b = JSON.parse(localStorage.getItem(boxKey(u)) ?? 'null'); return { items: (Array.isArray(b?.items) ? b.items : []).filter(goodItem), cur: typeof b?.cur === 'string' && b.v === DOI ? b.cur : '' }; } catch { return { items: [], cur: '' }; } }
/** Ghép bản cất trên máy vào thẻ đang mở. Thẻ khác vừa lấy bản mới hơn từ tài khoản thì theo bản đó, trừ mục thẻ này còn chờ đưa lên: so giờ sửa không đủ, vì máy chạy nhanh giờ thì bản cũ trông như mới hơn */
function gop(b: Box): Item[] { const cu = new Map(st.items.map((x) => [x.id, x])), moi = (Date.parse(b.cur) || 0) > (Date.parse(cur) || 0), theo = new Set(moi ? b.items.filter((x) => { const o = cu.get(x.id); return !!o && !o.ban && !x.ban; }).map((x) => x.id) : []); return merge(st.items.filter((x) => !theo.has(x.id)), b.items); }
type Ghep = (goc: Data, minh: Data, ho: Data) => Data;
/** Dữ liệu dự án vừa gửi đi. Gửi tới nơi mà mất mạng trước khi nhận trả lời thì lần sau lấy về vẫn nhận ra là của mình */
const daGui = new Map<string, Data>();
/** Số lần liền tài khoản không nhận một dự án. Máy khác ghi chen thì ghép rồi gửi lại một lần là xong; ba lần vẫn không nhận là do hết hạn dùng thử: thôi gửi dồn, để lại trên máy và báo */
const tuChoi = new Map<string, number>();
const cung = (a: Data, b?: Data) => !!b && [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => JSON.stringify(a[k]) === JSON.stringify(b[k]));
const boGoc = ({ goc: _, ...x }: Item): Item => x;
/** Hai máy cùng sửa một dự án: giữ phần sửa của cả hai. Trả về những mục còn lại, chưa đụng tới */
function ghepMay(ve: Item[], f: Ghep): Item[] {
  const cu = new Map(st.items.map((x) => [x.id, x])), ra = new Map<string, Item>(), con = ve.filter((x) => {
    const o = cu.get(x.id); if (!o?.ban || !o.goc || o.xoa || x.xoa) return true;
    // Giờ sửa luôn phải sau bản trên tài khoản, kẻo máy chủ coi là bản cũ mà không nhận, kể cả khi nội dung bên đó không đổi
    const a = Date.parse(o.sua_luc), b = Date.parse(x.sua_luc), sua_luc = b >= a ? new Date(b + 1).toISOString() : o.sua_luc;
    ra.set(o.id, cung(x.du_lieu, o.goc) || cung(x.du_lieu, daGui.get(o.id)) ? { ...o, goc: x.du_lieu, sua_luc } : { ...o, du_lieu: f(o.goc, o.du_lieu, x.du_lieu), goc: x.du_lieu, sua_luc: new Date(Math.max(a, b) + 1).toISOString() }); return false; });
  if (ra.size) set({ items: st.items.map((x) => ra.get(x.id) ?? x) }); return con;
}
/** Nhận bản của tài khoản. Mục nào trên máy đã đưa lên hết rồi thì bản của tài khoản luôn đúng hơn, kể cả khi đồng hồ máy này chạy nhanh làm bản trên máy trông như mới hơn */
function nhan(u: string, ve: Item[]) {
  const cu = new Map(st.items.map((x) => [x.id, x])), sai = new Set(ve.filter((x) => { const o = cu.get(x.id); return !!o && !o.ban && Date.parse(o.sua_luc) > Date.parse(x.sua_luc); }).map((x) => x.id));
  if (sai.size) { const b = load(u); try { localStorage.setItem(boxKey(u), JSON.stringify({ v: DOI, items: b.items.filter((x) => !sai.has(x.id) || (x.ban && x.sua_luc !== cu.get(x.id)!.sua_luc)), cur: b.cur })); } catch { /* máy chặn lưu */ } }
  set({ items: merge(st.items.filter((x) => !sai.has(x.id)), ve) });
}
function flush() {
  if (!timer) return; clearTimeout(timer); timer = 0; const u = st.who, all = gop(load(u)).filter((x) => !(x.xoa && (!u || !x.ban) && Date.now() - Date.parse(x.sua_luc) > KEEP));
  try { localStorage.setItem(boxKey(u), JSON.stringify({ v: DOI, items: all, cur })); if (st.err.startsWith('Trình duyệt')) set({ err: '' }); } catch { set({ err: 'Trình duyệt không còn chỗ lưu. Hãy sao lưu ra file rồi xoá bớt mục cũ.' }); }
}
const keep = () => { if (!timer) timer = window.setTimeout(flush, 250); };
const session = (): { id: string; mail: string } | null => { if (!hasCloud) return null; try { const s = JSON.parse(localStorage.getItem('wt-phien') ?? 'null'); return s?.user?.id ? { id: s.user.id, mail: s.user.email ?? '' } : null; } catch { return null; } };
export const signedIn = () => !!session();

function open() {
  const s = session(), u = s?.id ?? '', was = st.who; if (st.ready && u === st.who) return; flush();
  // Phiên bị thu hồi: bản chép trên máy này xoá luôn, trừ khi còn mục chưa kịp đưa lên
  if (was && !u && !load(was).items.some((x) => x.ban) && !conThich(was)) { localStorage.removeItem(boxKey(was)); xoaThich(); }
  if (u && cuaNguoiKhac(u)) xoaThich(); if (u) nhanChu(u);
  const b = load(u); cur = b.cur; if (cur && Date.now() - Date.parse(cur) > KEEP) { cur = ''; b.items = b.items.filter((x) => x.ban); }
  set({ ready: true, who: u, mail: s?.mail ?? '', items: b.items, local: u ? load('').items.filter((x) => !x.xoa && x.loai !== 'cai_dat').length : 0, sync: u ? 'busy' : 'off', err: '' }); if (u && !docThich()) { const l = thichTk(); if (l.length) { ghiGoc(u, l); ghiThich(l); } } if (u) sync();
}
/** Bắt đầu theo dõi; gọi nhiều lần cũng chỉ chạy một */
export function start() {
  if (on) { open(); return; } on = true; open(); addEventListener('wt-phien', open); addEventListener('pagehide', flush); addEventListener('online', () => sync());
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else { open(); if (Date.now() - last > 6e4) sync(); } });
  addEventListener('storage', (e) => { if (e.key === 'wt-phien') open(); else if (e.key === boxKey(st.who) && e.newValue) set({ items: gop(load(st.who)) }); });
}
export const useNotebook = () => useSyncExternalStore((f) => { subs.add(f); start(); return () => { subs.delete(f); }; }, () => st, () => EMPTY);
const stamp = (old?: Item) => new Date(Math.max(Date.now(), old ? Date.parse(old.sua_luc) + 1 : 0)).toISOString();
function change(list: Item[]) { set({ items: merge(st.items, list) }); keep(); if (st.who) { clearTimeout(wait); wait = window.setTimeout(() => sync(), 900); } }
export function put(loai: Kind, du_lieu: Data, id: string = crypto.randomUUID()) { const o = st.items.find((x) => x.id === id), goc = loai === 'du_an' && st.who && o && !o.xoa ? (o.ban ? o.goc : o.du_lieu) : undefined; change([{ id, loai, du_lieu, sua_luc: stamp(o), ban: true, ...(goc && { goc }) }]); return id; }
export const putMany = (loai: Kind, l: Data[]) => change(l.map((du_lieu) => ({ id: crypto.randomUUID(), loai, du_lieu, sua_luc: stamp(), ban: true })));
/** Xoá, trả về hàm hoàn tác */
export function del(ids: string[]) { const old = st.items.filter((x) => ids.includes(x.id)); change(old.map((x) => ({ ...boGoc(x), du_lieu: {}, xoa: true, sua_luc: stamp(x), ban: true }))); return () => change(old.map((x) => ({ ...boGoc(x), xoa: false, sua_luc: stamp(st.items.find((y) => y.id === x.id)), ban: true }))); }
/** Chuyển những gì ghi lúc chưa đăng nhập vào tài khoản */
export function adopt() { const l = load('').items.filter((x) => !x.xoa && x.loai !== 'cai_dat'); localStorage.removeItem(LOCAL); set({ local: 0 }); change(l.map((x) => ({ ...boGoc(x), ban: true }))); return l.length; }
/** Mở bản sao lưu: thêm lại mục đã mất hoặc đã xoá, mục nào trên máy mới hơn thì giữ nguyên */
export function restore(json: string) { let j; try { j = JSON.parse(json); } catch { /* báo lỗi bên dưới */ } const now = new Map(st.items.map((x) => [x.id, x])), all = (Array.isArray(j?.muc) ? j.muc : []).filter(goodItem) as Item[]; if (!all.length) throw new Error('File này không phải bản sao lưu của Sổ tay WoldTools.'); const l = all.filter((x) => { const c = now.get(x.id); return !x.xoa && x.loai !== 'cai_dat' && (!c || c.xoa || Date.parse(x.sua_luc) > Date.parse(c.sua_luc)); }); change(l.map((x) => ({ id: x.id, loai: x.loai, du_lieu: x.du_lieu, sua_luc: stamp(now.get(x.id)), ban: true }))); return l.length; }
export const dirty = () => st.items.filter((x) => x.ban).length + (st.who && conThich(st.who) ? 1 : 0);

/** Chờ lượt lưu đang chạy, không gọi thêm lượt mới */
export const dangLuu = () => job ?? Promise.resolve(true);
/** Lấy phần mới từ tài khoản về, rồi đưa phần sửa trên máy lên. Đang chạy mà gọi thêm thì chạy tiếp một lượt nữa. */
export function sync(): Promise<boolean> { if (!st.who) return Promise.resolve(true); if (job) { again = true; return job; } return (job = run().finally(() => { job = null; if (again) { again = false; sync(); } })); }
async function run(): Promise<boolean> {
  const u = st.who, hut = new Set<string>(); let ghep: Ghep | null = null; if (st.sync !== 'busy') set({ sync: 'busy' });
  try {
    const s = await cloud(), db = s.from('muc_luu'); let since = cur ? new Date(Date.parse(cur) - 1e4).toISOString() : '1970-01-01T00:00:00Z', top = cur;
    for (;;) { const { data, error } = await s.from('muc_luu').select('id,loai,du_lieu,xoa,sua_luc,nhan_luc').gt('nhan_luc', since).order('nhan_luc').limit(1000); if (error) throw error; if (st.who !== u) return false; const l = data as (Item & { nhan_luc: string })[];
      // Bản ghi mới nhất lần trước lẽ ra luôn còn; trống trơn nghĩa là phiên đã bị thu hồi, hỏi lại máy chủ để đăng xuất
      if (cur && !l.length) { await s.auth.getUser(); if (!session()) return false; }
      if (l.length) { since = top = l[l.length - 1].nhan_luc; if (!ghep && l.some((x) => st.items.some((y) => y.id === x.id && y.goc))) { ghep = (await import('./gantt')).tron; if (st.who !== u) return false; }
        const ve = l.map(({ nhan_luc: _, ...x }): Item => ({ ...x, ban: false })); nhan(u, ghep ? ghepMay(ve, ghep) : ve); } if (l.length < 1000) break; }
    cur = top;
    // Yêu thích: ghép phần máy này vừa thêm, bỏ vào danh sách của tài khoản, có khác mới đưa lên
    const tk = thichTk(), moi = khopThich(u, tk);
    if (!giong(moi, tk)) { const x: Item = { id: 'ghim', loai: 'cai_dat', du_lieu: { ghim: moi }, sua_luc: stamp(st.items.find((i) => i.id === 'ghim')) }, { data, error } = await db.upsert({ chu: u, id: x.id, loai: x.loai, du_lieu: x.du_lieu, xoa: false, sua_luc: x.sua_luc }, { onConflict: 'chu,id' }).select('id'); if (error) throw error; if (st.who !== u) return false; if (data?.length) { ghiGoc(u, moi); set({ items: merge(st.items, [x]) }); } else again = true; /* máy khác vừa đổi trước: lấy về rồi ghép lại */ }
    for (;;) { const d = st.items.filter((x) => x.ban && !hut.has(x.id)).slice(0, 200); if (!d.length) break; for (const x of d) if (x.loai === 'du_an') daGui.set(x.id, x.du_lieu); const { data, error } = await db.upsert(d.map((x) => ({ chu: u, id: x.id, loai: x.loai, du_lieu: x.du_lieu, xoa: !!x.xoa, sua_luc: x.sua_luc })), { onConflict: 'chu,id' }).select('id'); if (error) throw error; if (st.who !== u) return false; const sent = new Map(d.map((x) => [x.id, x])), toi = Array.isArray(data) ? new Set(data.map((x) => x.id as string)) : null;
      set({ items: st.items.map((x) => { const s = sent.get(x.id); if (!s) return x; /* máy khác vừa ghi trước nên tài khoản không nhận: lấy về ghép rồi gửi lại */ if (toi?.has(x.id)) tuChoi.delete(x.id); else if (toi && s.loai === 'du_an' && !s.xoa) { const lan = (tuChoi.get(x.id) ?? 0) + 1; tuChoi.set(x.id, lan); hut.add(x.id); if (lan < 3) again = true; return x; } if (s.sua_luc === x.sua_luc) return { ...boGoc(x), ban: false }; return x.loai === 'du_an' && !x.xoa && !s.xoa ? { ...x, goc: s.du_lieu } : x; }) }); }
    last = Date.now(); keep(); set({ sync: 'ok', err: !again && hut.size ? 'Đã hết hạn dùng thử nên phần sửa cuối của dự án chưa lưu lên tài khoản được. Phần đó vẫn còn trên máy này, được mở thêm ngày thì web tự đưa lên.' : '' }); return true;
  } catch (e) { const m = String((e as { message?: string })?.message ?? e); if (/row-level|jwt/i.test(m)) { await cloud().then((s) => s.auth.getUser()).catch(() => {}); if (!session()) return false; } set({ sync: 'err', err: /day_so_tay/.test(m) ? 'Tài khoản đã đầy chỗ lưu. Xoá bớt mục cũ trong Sổ tay hoặc dự án cũ để lưu thêm.' : navigator.onLine ? 'Chưa lưu được lên tài khoản, web sẽ tự thử lại. Bản trên máy này vẫn còn đủ.' : 'Đang mất mạng. Mọi thứ vẫn lưu trên máy này, có mạng sẽ tự đưa lên.' }); return false; }
}
/** Danh sách Yêu thích đi theo tài khoản, nằm ở mục có mã 'ghim' (tên cũ của tính năng) */
const thichTk = (): string[] => { const l = st.items.find((i) => i.id === 'ghim' && !i.xoa)?.du_lieu.ghim; return Array.isArray(l) ? l.filter((s) => typeof s === 'string') : []; };
/** Danh sách trên máy vừa đổi: có đăng nhập thì một lát nữa đưa lên */
export function luuThich() { start(); if (st.who) { clearTimeout(wait); wait = window.setTimeout(() => sync(), 900); } }
/** Đăng xuất: đưa nốt phần chưa lưu lên rồi xoá bản chép trên máy */
export async function leave(force = false) { for (let i = 0; i < 3 && !force && dirty(); i++) await sync(); if (!force && dirty()) return dirty(); const u = st.who || session()?.id || '', s = await cloud(); clearTimeout(timer); timer = 0; clearTimeout(wait); await s.auth.signOut({ scope: 'local' }).catch(() => {}); localStorage.removeItem('wt-phien'); if (u && (st.who || !load(u).items.some((x) => x.ban))) localStorage.removeItem(boxKey(u)); /* trang này chưa chạy sổ tay nên chưa kịp đưa Yêu thích lên: để lại, người đó vào lại là đưa lên; người khác vào thì xoá */ if (force || !conThich(u)) xoaThich(); else nhanChu(u); donSua(); st = { ...EMPTY }; dispatchEvent(new Event('wt-phien')); open(); return 0; }
