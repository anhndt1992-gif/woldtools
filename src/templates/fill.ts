import { isISO, vn } from '@/lib/dates';
import { fmt, parseNum, readMoney } from '@/lib/number';
import type { Block, Col, Field, Vals, Word } from './types';
/** Chỗ trống để điền tay, dài ngắn theo loại thông tin */
export const dots = (f?: Field) => (f?.type === 'date' ? '...../...../........' : '.'.repeat(f?.type === 'area' ? 120 : f?.type === 'money' ? 26 : f?.type === 'num' ? 8 : typeof f?.ex === 'string' ? Math.min(60, Math.max(5, Math.round([...f.ex].length * 1.25))) : 40));
const M = (s: string) => { const n = parseNum(s); return Number.isFinite(n) ? n : 0; };
export const total = (rows: string[][], f: Field, calc?: string) => { const c = f.cols!, last = c.length - 1; if (calc === 'vat') { const q = c.findIndex((x) => x.k === 'num'), p = c.findIndex((x) => x.k === 'money'); return rows.reduce((a, r) => a + M(r[q]) * M(r[p]), 0); } return rows.reduce((a, r) => a + M(r[last]), 0); };
const rowsOf = (v: Vals, id: string) => ((v[id] as string[][] | undefined) ?? []).filter((r) => r.some((c) => c?.trim()));
/** Thay {id} bằng giá trị. Ô trống thành dòng chấm để in ra điền tay. */
export function put(t: string, w: Word, v: Vals): string {
  return t.replace(/\{(\w+)(?::(\w+))?\}/g, (_, id: string, how?: string) => {
    const f = w.fields.find((x) => x.id === id), raw = v[id];
    if (f?.type === 'rows') { const R = rowsOf(v, id), vat = w.blocks.find((b) => b.k === 'tb' && b.f === id && b.calc === 'vat'); let s = total(R, f, vat ? 'vat' : 'sum'); if (vat) s = Math.round(s * (1 + M(String(v.vat ?? '0')) / 100)); return s ? readMoney(s) : dots(); }
    const x = String(raw ?? '').normalize('NFC').trim();
    if (!x) return how === 'dai' ? 'ngày ..... tháng ..... năm ........' : dots(f);
    if (f?.type === 'date' && isISO(x)) { if (how === 'dai') { const [y, m, d] = x.split('-'); return `ngày ${d} tháng ${+m < 3 ? m : +m} năm ${y}`; } return vn(x); }
    if (f?.type === 'money') { const n = M(x); return how === 'chu' ? readMoney(n) : fmt(n); }
    return how === 'hoa' ? x.toUpperCase() : x;
  });
}
export type Cel = { t: string; r?: boolean; c?: boolean; b?: boolean; span?: number };
export type Out =
  | { k: 'qh' } | { k: 'cq'; org: string; so: string; vv: string; place: string } | { k: 'h'; t: string; sub: string } | { k: 'p'; t: string; in?: boolean; al?: 'c' | 'r'; b?: boolean; i?: boolean } | { k: 'li'; t: string }
  | { k: 'tb'; w: number[]; head: string[]; rows: Cel[][] } | { k: 'info'; rows: [string, string][] } | { k: 'sign'; cols: [string, string, string][]; nn: string[] };
const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
/** Dựng tài liệu từ mẫu và dữ liệu đã điền. Bản xem trước và file Word cùng dùng kết quả này nên luôn giống nhau. */
export function build(w: Word, v: Vals): Out[] {
  const p = (t: string) => put(t, w, v), out: Out[] = [], blank = (id: string) => !String(v[id] ?? '').trim();
  for (const b of w.blocks as Block[]) {
    if (b.k === 'qh') out.push({ k: 'qh' });
    else if (b.k === 'cq') out.push({ k: 'cq', org: p('{cty:hoa}'), so: b.so ? p(b.so) : '', vv: b.vv ? p(b.vv) : '', place: p(b.place ?? '{noi}, {ngay:dai}') });
    else if (b.k === 'h') out.push({ k: 'h', t: b.t, sub: b.sub ? p(b.sub) : '' });
    else if (b.k === 'p') { const m = /^\{(\w+)\}$/.exec(b.t); if (m && w.fields.find((f) => f.id === m[1])?.type === 'area' && blank(m[1])) { for (let i = 0; i < 3; i++) out.push({ ...b, t: '.'.repeat(130) }); } else for (const t of lines(p(b.t))) out.push({ ...b, t }); }
    else if (b.k === 'li') { const m = /^\{(\w+)\}$/.exec(b.t); if (m && blank(m[1])) for (let i = 0; i < 3; i++) out.push({ k: 'li', t: '.'.repeat(110) }); else for (const t of lines(p(b.t))) out.push({ k: 'li', t: t.replace(/^[-•+]\s*/, '').replace(/\.\.$/, '.') }); }
    else if (b.k === 'info') out.push({ k: 'info', rows: b.rows.map(([a, t]) => [a, p(t)]) });
    else if (b.k === 'sign') out.push({ k: 'sign', cols: b.cols.map(([a, n, h]) => [a ? p(a).toUpperCase() : '', n && !blank(n.replace(/[{}]/g, '')) ? p(n).split(',')[0] : '', h ?? '']), nn: !b.nn ? [] : /^\{\w+\}$/.test(b.nn) && blank(b.nn.slice(1, -1)) ? ['- ..............................;', '- Lưu: VT.'] : lines(p(b.nn)) });
    else if (b.k === 'tb') {
      const f = w.fields.find((x) => x.id === b.f)!, cols: Col[] = [...(b.stt ? [{ t: 'STT', w: f.cols!.reduce((a, c) => a + c.w, 0) * 0.11, k: 'num' as const }] : []), ...f.cols!, ...(b.calc === 'vat' ? [{ t: 'Thành tiền', w: 17, k: 'money' as const }] : [])], R = rowsOf(v, b.f), S = cols.reduce((a, c) => a + c.w, 0), q = f.cols!.findIndex((c) => c.k === 'num'), pr = f.cols!.findIndex((c) => c.k === 'money');
      const cell = (x: string, c: Col): Cel => ({ t: c.k === 'date' && isISO(x) ? vn(x) : c.k === 'money' && x?.trim() ? fmt(M(x)) : (x ?? ''), r: c.k === 'money', c: c.k === 'num' || c.k === 'date' });
      const rows: Cel[][] = (R.length ? R : [[], [], []]).map((r, i) => [...(b.stt ? [{ t: String(i + 1), c: true }] : []), ...f.cols!.map((c, j) => cell(r[j] ?? '', c)), ...(b.calc === 'vat' ? [{ t: r.length ? fmt(M(r[q]) * M(r[pr])) : '', r: true }] : [])]);
      const s = total(R, f, b.calc), n = cols.length - 1, T = (t: string, x: number): Cel[] => [{ t, span: n, b: true, r: b.calc === 'vat' }, { t: R.length ? fmt(x) : '', r: true, b: true }];
      if (b.calc === 'sum') rows.push(T('Tổng cộng', s)); if (b.calc === 'vat') { const g = M(String(v.vat ?? '0')), tax = Math.round((s * g) / 100); rows.push(T('Cộng tiền hàng', s), T(`Thuế GTGT ${g ? fmt(g, 1) : '....'}%`, tax), T('Tổng thanh toán', s + tax)); }
      out.push({ k: 'tb', w: cols.map((c) => (c.w / S) * 100), head: cols.map((c) => c.t), rows });
    }
  }
  return out;
}
/** Tách **chữ đậm** */
export const runs = (t: string) => t.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((x) => (x.startsWith('**') ? { t: x.slice(2, -2), b: true } : { t: x, b: false }));
