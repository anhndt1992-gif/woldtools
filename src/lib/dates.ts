import { lunarToSolar } from './lunar';
/** Ngày dạng chuỗi YYYY-MM-DD, tính bằng UTC để không lệch múi giờ */
export const toDate = (s: string) => new Date(`${s}T00:00:00Z`);
export const toISO = (d: Date) => d.toISOString().slice(0, 10);
export const today = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
export const addDays = (s: string, n: number) => toISO(new Date(toDate(s).getTime() + n * 864e5));
export const diffDays = (a: string, b: string) => Math.round((toDate(b).getTime() - toDate(a).getTime()) / 864e5);
export const vn = (s: string) => s.split('-').reverse().join('/');
const WD = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
/** Đọc ngày gõ kiểu Việt: 25/12/2026, 5-1-27. Không hiểu thì trả về chuỗi rỗng */
export const docNgay = (s: string) => { const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})$/.exec(s.trim()); if (!m) return isISO(s.trim()) ? s.trim() : ''; const x = `${m[3].length === 2 ? `20${m[3]}` : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; return isISO(x) ? x : ''; };
export const weekday = (s: string) => WD[toDate(s).getUTCDay()];
export const isISO = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(+toDate(s)) && toISO(toDate(s)) === s;
export function addMonths(s: string, n: number) {
  const d = toDate(s), day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last)); return toISO(d);
}
/** Số năm, tháng, ngày tròn giữa hai mốc */
export function ymd(a: string, b: string) {
  let m = 0; while (addMonths(a, m + 1) <= b) m++;
  return { y: Math.floor(m / 12), m: m % 12, d: diffDays(addMonths(a, m), b), months: m };
}
/** Ngày nghỉ lễ hưởng nguyên lương. Tết: năm 2024, 2025, 2027 công bố nghỉ 2 ngày trước + 3 ngày sau, mặc định 1 trước + 4 sau. Quốc khánh 2025, 2026 nghỉ thêm 1/9, năm khác 3/9. */
export function holidays(y: number): Record<string, string> {
  const h: Record<string, string> = {};
  const put = (s: string, n: string) => { h[s] = n; }, nam = String(y).padStart(4, '0'); /* đang gõ dở số năm thì y là 2, 20, 202 */
  put(`${nam}-01-01`, 'Tết Dương lịch');
  const tet = lunarToSolar(1, 1, y);
  if (tet) {
    const t = `${String(tet[2]).padStart(4, '0')}-${String(tet[1]).padStart(2, '0')}-${String(tet[0]).padStart(2, '0')}`;
    const before = [2024, 2025, 2027].includes(y) ? 2 : 1;
    for (let i = -before; i < 5 - before; i++) put(addDays(t, i), 'Tết Nguyên đán');
  }
  const gt = lunarToSolar(10, 3, y);
  if (gt) put(`${String(gt[2]).padStart(4, '0')}-${String(gt[1]).padStart(2, '0')}-${String(gt[0]).padStart(2, '0')}`, 'Giỗ Tổ Hùng Vương');
  put(`${nam}-04-30`, 'Ngày Chiến thắng'); put(`${nam}-05-01`, 'Quốc tế Lao động');
  put(`${nam}-09-02`, 'Quốc khánh'); put([2025, 2026].includes(y) ? `${nam}-09-01` : `${nam}-09-03`, 'Quốc khánh');
  if (y >= 2027) { put(`${y}-07-27`, 'Ngày Thương binh Liệt sĩ'); put(`${y}-11-24`, 'Ngày Văn hóa Việt Nam'); }
  return h;
}
export type WorkWeek = 'mon-fri' | 'mon-sat' | 'mon-sat-half' | 'all';
/** Một ngày tính bao nhiêu công theo lịch tuần, chưa xét ngày lễ */
const congNgay = (s: string, week: WorkWeek) => { const d = toDate(s).getUTCDay(); return week === 'all' ? 1 : d === 0 ? 0 : d === 6 ? (week === 'mon-fri' ? 0 : week === 'mon-sat-half' ? 0.5 : 1) : 1; };
/** Các ngày nghỉ lễ của một năm, kèm ngày nghỉ bù khi lễ trùng ngày nghỉ hằng tuần */
export function nghiLe(y: number, week: WorkWeek): Map<string, string> {
  const H = holidays(y), off = new Map<string, string>();
  for (const s of Object.keys(H).sort()) { let t = s; while (congNgay(t, week) === 0 || off.has(t)) t = addDays(t, 1); off.set(s, H[s]); if (t !== s) off.set(t, `${H[s]} (nghỉ bù)`); }
  return off;
}
/** Đếm ngày làm việc từ a đến b (tính cả hai đầu). Ngày lễ trùng ngày nghỉ hằng tuần được nghỉ bù vào ngày làm việc kế tiếp. */
export function workdays(a: string, b: string, week: WorkWeek, skipHoliday = true) {
  const weight = (s: string) => congNgay(s, week), off = new Map<string, string>();
  if (skipHoliday) for (let y = +a.slice(0, 4) - 1; y <= +b.slice(0, 4) + 1; y++) for (const [s, n] of nghiLe(y, week)) off.set(s, n);
  let total = 0, weekend = 0; const list: [string, string][] = [];
  for (let s = a, i = 0; s <= b && i < 4000; s = addDays(s, 1), i++) {
    const w = weight(s);
    if (off.has(s) && w > 0) { list.push([s, off.get(s)!]); continue; }
    if (w === 0) weekend++;
    total += w;
  }
  return { total, weekend, holidays: list };
}
