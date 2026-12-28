// 41 mẫu: đủ ô điền, không sót chỗ trống lỗi, danh sách và nội dung khớp nhau
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { build, put, runs } from '@/templates/fill';
import { EXCEL } from '@/templates/excel';
import { MAU } from '@/templates/list';
import { WORD } from '@/templates/word';
import type { Vals, Word } from '@/templates/types';
const W = MAU.filter((m) => m.kind === 'word'), X = MAU.filter((m) => m.kind === 'excel'), ex = (w: Word): Vals => Object.fromEntries(w.fields.map((f) => [f.id, f.ex])), bad = /undefined|NaN|\[object|[{}]/;
it('danh sách khớp nội dung', () => { expect(W.map((m) => m.slug).sort()).toEqual(Object.keys(WORD).sort()); expect(X.map((m) => m.slug).sort()).toEqual(Object.keys(EXCEL).sort()); expect(MAU).toHaveLength(41); });
describe.each(W.map((m) => [m.slug]))('%s', (s) => {
  const w = WORD[s];
  it('mọi {ô} đều có chỗ nhập và mọi chỗ nhập đều được dùng', () => { const t = JSON.stringify(w.blocks), used = new Set([...t.matchAll(/\{(\w+)(?::\w+)?\}/g)].map((x) => x[1])), id = new Set(w.fields.map((f) => f.id)); for (const b of w.blocks) if (b.k === 'tb') used.add(b.f); if (w.blocks.some((b) => b.k === 'cq')) { used.add('cty'); if (!w.blocks.some((b) => b.k === 'cq' && b.place)) { used.add('noi'); used.add('ngay'); } } if (w.blocks.some((b) => b.k === 'tb' && b.calc === 'vat')) used.add('vat'); for (const u of used) expect(id.has(u), `thiếu ô nhập ${u}`).toBe(true); for (const i of id) expect(used.has(i), `ô ${i} không dùng tới`).toBe(true); });
  it('dựng bản trống và bản ví dụ đều sạch', () => { for (const v of [ex(w), Object.fromEntries(w.fields.map((f) => [f.id, f.type === 'rows' ? [f.cols!.map(() => '')] : '']))]) expect(JSON.stringify(build(w, v).map((b) => Object.values(b)))).not.toMatch(/undefined|NaN|\[object|\{\w+(:\w+)?\}/); });
  it('gõ chữ lạ, dán HTML vẫn không vỡ', () => { const v = Object.fromEntries(w.fields.map((f) => [f.id, f.type === 'rows' ? [f.cols!.map(() => '<b>x</b> & "y"')] : '<script>1</script> & {ten}\n\n**a**'])); expect(() => build(w, v)).not.toThrow(); });
});
it('ngày viết đúng thể thức Nghị định 30: ngày và tháng 1, 2 có số 0', () => { const w = WORD['cong-van'], d = (x: string) => put('{ngay:dai}', w, { ngay: x }); expect(d('2027-01-05')).toBe('ngày 05 tháng 01 năm 2027'); expect(d('2026-12-28')).toBe('ngày 28 tháng 12 năm 2026'); expect(d('2027-03-09')).toBe('ngày 09 tháng 3 năm 2027'); expect(d('')).toBe('ngày ..... tháng ..... năm ........'); });
it('chữ đậm tách đúng', () => expect(runs('Bên **A** và **B**')).toEqual([{ t: 'Bên ', b: false }, { t: 'A', b: true }, { t: ' và ', b: false }, { t: 'B', b: true }]));
it('mẫu Excel đủ file tải và ảnh xem trước', () => { for (const m of X) { expect(existsSync(`public/mau/${m.slug}.xlsx`), m.slug).toBe(true); expect(existsSync(`public/mau/xem/${m.slug}.webp`), m.slug).toBe(true); expect(EXCEL[m.slug].how.length).toBeGreaterThan(1); } });
void bad;
