import { isISO } from '@/lib/dates';
import { describe, expect, it } from 'vitest';
import { CALCS } from '@/tools/calc';
import { parseNum } from '@/lib/number';
import type { Result, Vals } from '@/tools/calc/types';
const run = (slug: string, over: Vals = {}) => {
  const c = CALCS[slug], v: Vals = {};
  for (const f of c.fields) { const d = f.def === 'today' ? '2026-12-28' : f.def ?? ''; v[f.id] = ['money', 'number', 'percent'].includes(f.type) ? parseNum(d) : d; }
  return c.compute({ ...v, ...over });
};
const main = (r: string | Result) => { if (typeof r === 'string') throw new Error(r); return r.main.value; };
describe('mọi máy tính', () => {
  it.each(Object.keys(CALCS))('%s chạy với giá trị mặc định, không ra NaN', (s) => { const r = run(s); expect(typeof r).toBe('object'); expect(JSON.stringify(r)).not.toMatch(/NaN|undefined|Infinity/); expect(main(r)).toBeTruthy(); });
  it.each(Object.keys(CALCS))('%s không vỡ khi ô trống hoặc số lạ', (s) => { for (const bad of [NaN, 0, -5, 1e15]) { const v: Vals = {}; for (const f of CALCS[s].fields) v[f.id] = ['money', 'number', 'percent'].includes(f.type) ? bad : f.type === 'select' ? f.options![0][0] : f.type === 'date' ? '' : ''; expect(() => CALCS[s].compute(v)).not.toThrow(); } });
});
describe('kết quả cụ thể', () => {
  it('trả góp gốc đều', () => { const r = run('tinh-tra-gop') as Result; expect(main(r)).toBe('12.083.333 đ'); expect(r.table!.rows).toHaveLength(60); expect(r.table!.rows.at(-1)!.at(-1)).toBe(0); });
  it('trả góp trả đều', () => expect(main(run('tinh-tra-gop', { mode: 'deu' }))).toBe('10.379.178 đ'));
  it('thai sản mẹ', () => expect(main(run('che-do-thai-san'))).toBe('59.060.000 đ'));
  it('thất nghiệp 40 tháng', () => { const r = run('tro-cap-that-nghiep') as Result; expect(main(r)).toBe('5.400.000 đ'); expect(r.rows![0].value).toBe('3 tháng'); expect((run('tro-cap-that-nghiep', { months: 72 }) as Result).rows![0].value).toBe('6 tháng'); });
  it('BHXH một lần 5 năm 3 tháng', () => expect(main(run('bhxh-mot-lan'))).toBe('77.000.000 đ'));
  it('tuổi nghỉ hưu theo phụ lục Nghị định 135', () => { expect(main(run('tuoi-nghi-huu', { birth: '1965-07-10' }))).toBe('01/05/2027'); expect(main(run('tuoi-nghi-huu', { birth: '1961-09-30' }))).toBe('01/01/2022'); expect(main(run('tuoi-nghi-huu', { birth: '1961-10-01' }))).toBe('01/05/2022'); });
  it('lương hưu', () => { expect(main(run('luong-huu'))).toBe('5.200.000 đ'); expect((run('luong-huu', { sex: 'nam', years: 20 }) as Result).rows![0].value).toBe('45%'); expect((run('luong-huu', { sex: 'nam', years: 17 }) as Result).rows![0].value).toBe('42%'); });
  it('tăng ca', () => expect(main(run('tien-tang-ca'))).toBe('1.550.000 đ'));
  it('phép năm', () => { const r = run('nghi-phep-nam') as Result; expect(r.rows![1].value).toBe('13 ngày'); expect(main(r)).toBe('10 ngày'); });
  it('chậm nộp thuế', () => expect(main(run('tien-cham-nop-thue'))).toBe('354.000 đ'));
  it('hoà vốn', () => expect(main(run('diem-hoa-von'))).toBe('1.112 sản phẩm/tháng'));
  it('chia tiền', () => { const r = run('chia-tien-nhom') as Result; expect(main(r)).toBe('142.500 đ'); expect(r.table!.rows).toHaveLength(3); });
  it('ca đêm', () => { const r = run('cong-gio-lam') as Result; expect(main(r)).toBe('24 giờ 15 phút'); });
  it('âm dương', () => { expect(main(run('doi-lich-am-duong', { a: '2027-02-06' }))).toBe('1/1/2027'); expect(main(run('doi-lich-am-duong', { k: 'ls' }))).toBe('Thứ sáu, 16/04/2027'); });
  it('VAT đổi theo ngày', () => { expect(main(run('tinh-vat'))).toBe('10.800.000 đ'); expect(main(run('tinh-vat', { date: '2027-01-02' }))).toBe('11.000.000 đ'); expect(main(run('tinh-vat', { dir: 'after', amount: 10.8e6 }))).toBe('10.000.000 đ'); });
  it('đơn vị', () => expect(main(run('doi-don-vi', { k: 'dt', u_dt: 'sb', n: 10 }))).toBe('36.000.000'));
  it('đơn vị: số nhỏ viết đủ chữ số, không ghi kiểu 6,2e-4', () => { const r = run('doi-don-vi', { k: 'dai', n: 1 }) as Result; expect(JSON.stringify(r)).not.toMatch(/\de[-+]?\d/); expect(r.rows!.find((x) => x.label === 'Dặm')!.value).toBe('0,00062137'); });
});

describe('ngày 29/2', () => {
  it('không nhận ngày không có thật', () => { expect(isISO('2026-02-29')).toBe(false); expect(isISO('2028-02-29')).toBe(true); expect(isISO('2026-04-31')).toBe(false); });
  it('sinh nhật tới của người sinh 29/2', () => {
    const next = (b: string) => { const r = CALCS['tinh-tuoi'].compute({ a: '2004-02-29', b }); return typeof r === 'string' ? r : JSON.stringify(r.rows); };
    expect(next('2026-12-28')).toContain('28/02/2027'); expect(next('2027-12-28')).toContain('29/02/2028');
  });
});
