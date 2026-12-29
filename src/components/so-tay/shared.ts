import { addDays, addMonths, diffDays, today, vn, weekday } from '@/lib/dates';
import type { Sheet, Tbl } from '@/lib/sheet';
import { key } from '@/lib/text';
import type { Data, Item } from '@/lib/notebook';
export const S = (d: Data, k: string) => (typeof d[k] === 'string' ? (d[k] as string) : '');
/** Hạn việc viết theo cách nói thường ngày */
export function when(han: string, T = today()) { const n = diffDays(T, han); return n === 0 ? 'Hôm nay' : n === 1 ? 'Mai' : n === -1 ? 'Hôm qua' : n < 0 ? `Quá ${-n} ngày` : n < 7 ? weekday(han) : han.slice(0, 4) === T.slice(0, 4) ? vn(han).slice(0, 5) : vn(han); }
export const GROUPS_DUE = ['Quá hạn', 'Hôm nay', '7 ngày tới', 'Để sau', 'Chưa hẹn ngày'] as const;
export const dueGroup = (han: string, T = today()) => (!han ? 4 : han < T ? 0 : han === T ? 1 : diffDays(T, han) <= 7 ? 2 : 3);
/** Ngày kế tiếp của việc lặp lại. Việc cuối tháng 31 qua tháng thiếu thì lùi về ngày cuối, tháng sau lại về 31. */
export function nextDue(goc: string, han: string, lap: string, T = today()) { const from = han > T ? han : T; if (lap === 'tuan') { let d = han; do d = addDays(d, 7); while (d <= from && d !== addDays(han, 7000)); return d; } for (let i = 1; i < 1200; i++) { const d = addMonths(goc, i); if (d > from) return d; } return addMonths(han, 1); }
export const byTime = (a: Item, b: Item) => Date.parse(b.sua_luc) - Date.parse(a.sua_luc);
/** Tự nhận cột khi nhập danh bạ từ Excel */
export function mapContact(head: string[]) { const h = head.map(key), at = (r: RegExp) => h.findIndex((x) => r.test(x)), m = { ten: at(/^(ho va ten|ho ten|ho dem va ten|ten( khach( hang)?| nhan vien| day du| lien he)?|khach hang|nguoi lien he|full ?name|name|display name)$/), sdt: at(/dien thoai|^sdt|so dt|di dong|phone|mobile|^tel/), mail: at(/mail/), cty: at(/cong ty|don vi|to chuc|company|organi[sz]ation|co quan/), gc: at(/ghi chu|note|chuc vu|dia chi/) }; if (m.ten < 0) m.ten = at(/ten|name/); return m; }
const v = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
/** Tìm trang tính và dòng tiêu đề có nhiều cột danh bạ nhất; file công ty hay có vài dòng tên công ty, tên bảng ở trên */
export function pickContacts(l: Sheet[], tableOf: (s: Sheet, at?: number) => Tbl) {
  let best: { t: Tbl; m: ReturnType<typeof mapContact> } | null = null, top = 0; for (const s of l) for (const at of [undefined, ...s.rows.slice(0, 15).keys()]) { const t = tableOf(s, at), m = mapContact(t.head), n = m.ten < 0 && m.sdt < 0 ? 0 : Object.values(m).filter((i) => i >= 0).length; if (n > top) { top = n; best = { t, m }; } }
  if (!best) throw new Error('File cần có cột Họ tên hoặc Điện thoại.'); return best;
}
/** Danh bạ dạng vCard, mở trên iPhone hay Android là nhập được. Cả họ tên nằm ở ô "tên" để điện thoại không đảo thành "An Nguyễn Văn". */
export const vcard = (l: Data[]) => l.map((d) => { const t = S(d, 'ten') || S(d, 'sdt') || S(d, 'mail'); return ['BEGIN:VCARD', 'VERSION:3.0', `FN:${v(t)}`, `N:;${v(t)};;;`, ...(S(d, 'sdt') ? [`TEL;TYPE=CELL:${S(d, 'sdt').replace(/[^\d+]/g, '')}`] : []), ...(S(d, 'mail') ? [`EMAIL:${v(S(d, 'mail'))}`] : []), ...(S(d, 'cty') ? [`ORG:${v(S(d, 'cty'))}`] : []), ...(S(d, 'gc') ? [`NOTE:${v(S(d, 'gc'))}`] : []), 'END:VCARD'].join('\r\n'); }).join('\r\n') + '\r\n';
