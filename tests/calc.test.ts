import { isISO } from '@/lib/dates';
import { describe, expect, it } from 'vitest';
import { CALCS } from '@/tools/calc';
import { parseNum, readMoney } from '@/lib/number';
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
  it('dòng Bằng chữ đọc đúng số đang hiện to ngay phía trên', () => { for (const s of Object.keys(CALCS)) for (const over of s === 'tinh-vat' ? [{ dir: 'before' }, { dir: 'after' }] : [{}]) { const r = run(s, over) as Result; if (r.words) expect(`${s}: ${r.words}`).toBe(`${s}: ${readMoney(parseNum(r.main.value.replace(/[^\d,.-]/g, '')))}`); } });
  it('trả góp gốc đều', () => { const r = run('tinh-tra-gop') as Result; expect(main(r)).toBe('12.083.333 đ'); expect(r.table!.rows).toHaveLength(60); expect(r.table!.rows.at(-1)!.at(-1)).toBe(0); });
  it('trả góp trả đều', () => expect(main(run('tinh-tra-gop', { mode: 'deu' }))).toBe('10.379.178 đ'));
  it('thai sản mẹ', () => expect(main(run('che-do-thai-san'))).toBe('59.060.000 đ'));
  it('thất nghiệp 40 tháng', () => { const r = run('tro-cap-that-nghiep') as Result; expect(main(r)).toBe('5.400.000 đ'); expect(r.rows![0].value).toBe('3 tháng'); expect((run('tro-cap-that-nghiep', { months: 72 }) as Result).rows![0].value).toBe('6 tháng'); });
  it('BHXH một lần 5 năm 3 tháng', () => expect(main(run('bhxh-mot-lan'))).toBe('77.000.000 đ'));
  it('tuổi nghỉ hưu theo phụ lục Nghị định 135', () => { expect(main(run('tuoi-nghi-huu', { birth: '1965-07-10' }))).toBe('01/05/2027'); expect(main(run('tuoi-nghi-huu', { birth: '1961-09-30' }))).toBe('01/01/2022'); expect(main(run('tuoi-nghi-huu', { birth: '1961-10-01' }))).toBe('01/05/2022'); });
  it('lương hưu', () => { expect(main(run('luong-huu'))).toBe('5.200.000 đ'); expect((run('luong-huu', { sex: 'nam', years: 20 }) as Result).rows![0].value).toBe('45%'); expect((run('luong-huu', { sex: 'nam', years: 17 }) as Result).rows![0].value).toBe('42%'); });
  it('tăng ca', () => expect(main(run('tien-tang-ca'))).toBe('1.550.000 đ'));
  it('phép năm', () => { const r = run('nghi-phep-nam') as Result; expect(r.rows![1].value).toBe('13 ngày'); expect(main(r)).toBe('10 ngày'); });
  it('chậm nộp thuế', () => expect(main(run('tien-cham-nop-thue'))).toBe('348.000 đ'));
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

describe('chế độ, thuế theo đúng mốc hiệu lực', () => {
  const nghi = (o: Vals) => (run('che-do-thai-san', o) as Result).rows![0].label;
  it('mẹ sinh con thứ hai: 7 tháng nếu sinh từ 1/7/2026, trước đó 6 tháng', () => {
    expect(main(run('che-do-thai-san', { nth: '2', birth: '2026-07-01' }))).toBe('68.060.000 đ'); expect(main(run('che-do-thai-san', { nth: '2', birth: '2026-06-30' }))).toBe('58.680.000 đ');
    expect(nghi({ nth: '3', birth: '2026-08-01' })).toContain('6 tháng');
  });
  it('mẹ sinh đôi: thêm 1 tháng mỗi con từ con thứ hai', () => { expect(nghi({ n: 2 })).toContain('7 tháng'); expect(nghi({ n: 2, nth: '2' })).toContain('8 tháng'); expect(nghi({ n: 3 })).toContain('8 tháng'); });
  it.each([[{}, 5], [{ pt: 'mo' }, 7], [{ pt: 'non' }, 7], [{ nth: '2' }, 10], [{ nth: '2', pt: 'mo' }, 10], [{ nth: '2', birth: '2026-06-30' }, 5], [{ nth: '2', birth: '2026-06-30', pt: 'mo' }, 7], [{ n: 2 }, 10], [{ n: 2, pt: 'non' }, 10], [{ n: 2, pt: 'mo' }, 14], [{ n: 3 }, 13], [{ n: 3, pt: 'mo' }, 17]] as [Vals, number][])('bố nghỉ khi vợ sinh %j: %i ngày làm việc', (o, d) => expect(nghi({ who: 'bo', ...o })).toBe(`Nghỉ ${d} ngày làm việc`));
  it('phép năm: tháng lẻ phải đủ nửa số ngày công mới tính', () => {
    const f = (o: Vals) => main(run('nghi-phep-nam', { start: '2024-01-01', used: 0, week: 'mon-fri', ...o }));
    expect(f({ end: '2026-06-02' })).toBe('5 ngày'); expect(f({ end: '2026-06-12' })).toBe('5 ngày'); expect(f({ end: '2026-06-15' })).toBe('6 ngày');
    expect(f({ end: '2026-08-16' })).toBe('7 ngày'); // 16/31 ngày lịch nhưng mới 10/21 ngày công
    expect(f({ start: '2026-06-16', end: '2026-12-31' })).toBe('7 ngày'); expect(f({ start: '2026-06-17', end: '2026-12-31' })).toBe('6 ngày'); expect(f({ start: '2026-06-10', end: '2026-06-19' })).toBe('0 ngày');
  });
  it('phép năm: làm hết ngày thứ 1826 là đủ 5 năm, tiền tính trên số phép chưa làm tròn', () => {
    expect((run('nghi-phep-nam', { start: '2021-03-15', end: '2026-03-14' }) as Result).rows![1].value).toBe('13 ngày');
    const r = run('nghi-phep-nam', { start: '2020-01-01', end: '2026-05-31', used: 0, salary: 26e6, days: 26 }) as Result; expect(main(r)).toBe('5,42 ngày'); expect(r.rows!.at(-1)!.value).toBe('5.416.667 đ');
  });
  it('chậm nộp thuế: từ ngày sau hạn đến ngày trước ngày nộp', () => {
    const f = (due: string, pay: string) => { const r = run('tien-cham-nop-thue', { due, pay }) as Result; return [main(r), r.rows!.find((x) => x.label === 'Số ngày chậm')!.value]; };
    expect(f('2026-10-30', '2026-11-10')).toEqual(['60.000 đ', '10 ngày']); expect(f('2026-10-30', '2026-10-30')).toEqual(['0 đ', '0 ngày']); expect(f('2026-10-30', '2026-11-01')).toEqual(['6.000 đ', '1 ngày']);
    expect(f('2026-10-31', '2026-11-10')).toEqual(['42.000 đ', '7 ngày']); // 31/10 là thứ bảy, hạn dời sang thứ hai 2/11
  });
  it('gross sang net theo ngày trả lương', () => {
    const f = (date: string, o: Vals = {}) => run('luong-gross-net', { amount: 40e6, date, ...o });
    expect(main(f('2025-12-15'))).toBe('32.490.000 đ'); expect(main(f('2026-01-15'))).toBe('34.270.000 đ'); expect((f('2025-12-15') as Result).note).toContain('954/2020');
    expect(main(f('2025-12-15', { dir: 'ng', amount: 32.49e6 }))).toBe('40.000.000 đ'); expect((f('2025-12-15', { amount: 200e6 }) as Result).rows![3].value).toBe('−992.000 đ');
    expect(f('2024-06-30')).toContain('01/07/2024'); expect(f('')).toBe('Chọn ngày cần tính.');
  });
  it('quyết toán năm 2025 dùng biểu 7 bậc', () => { const o = { income: 480e6, ins: 50.4e6, dep: 0, paid: 0 }; expect(main(run('quyet-toan-thue-tncn', { ...o, year: '2025' }))).toBe('39.720.000 đ'); expect(main(run('quyet-toan-thue-tncn', o))).toBe('18.360.000 đ'); });
  it('khấu hao số năm lẻ tính theo tháng', () => {
    const f = (o: Vals) => run('khau-hao-tai-san', { start: '2026-01-01', ...o }) as Result, nam = (r: Result) => r.table!.rows.map((x) => x[2]);
    const a = f({ years: 2.5 }); expect(main(a)).toBe('4.000.000 đ'); expect(nam(a)).toEqual([48e6, 48e6, 24e6]); expect(a.table!.rows.map((x) => x[3])).toEqual([4e6, 4e6, 4e6]); expect(a.rows![1].value).toBe('01/07/2028');
    const b = f({ years: 2.5, mode: 'dec' }); expect(nam(b)).toEqual([72e6, 32e6, 16e6]); expect(b.table!.rows.at(-1)!.at(-1)).toBe(0);
    expect(nam(f({ mode: 'dec' }))).toEqual([48e6, 28.8e6, 17.28e6, 12.96e6, 12.96e6]); expect(nam(f({ years: 4.5, mode: 'dec' }))[0]).toBe(Math.round(120e6 * 2 / 4.5));
  });
  it('mất việc: đóng đủ bảo hiểm thất nghiệp vẫn được ít nhất 2 tháng lương, thôi việc thì không', () => {
    const o = { start: '2021-01-01', end: '2026-12-31', bhtn: 72 }; expect(main(run('tro-cap-thoi-viec', { ...o, kind: 'mv' }))).toBe('20.000.000 đ'); expect(main(run('tro-cap-thoi-viec', o))).toBe('0 đ');
    expect(main(run('tro-cap-thoi-viec', { kind: 'mv', start: '2025-01-01', end: '2025-12-31', bhtn: 0 }))).toBe('20.000.000 đ'); expect(run('tro-cap-thoi-viec', { kind: 'mv', start: '2025-01-01', end: '2025-12-30', bhtn: 0 })).toContain('chưa đủ 12 tháng');
  });
  it('số con phải là số nguyên', () => expect(run('che-do-thai-san', { n: 1.5 })).toContain('số con'));
  it('lịch nghỉ Tết 2024, Tết và Quốc khánh 2025 đúng thông báo của Chính phủ', () => {
    const f = (a: string, b = a) => main(run('ngay-lam-viec', { a, b }));
    expect(f('2024-02-08', '2024-02-14')).toBe('0 ngày'); expect(f('2024-02-15')).toBe('1 ngày'); expect(f('2025-01-25', '2025-02-02')).toBe('0 ngày'); expect(f('2025-02-03')).toBe('1 ngày'); expect(f('2025-08-30', '2025-09-02')).toBe('0 ngày'); expect(f('2025-09-03')).toBe('1 ngày');
    expect(f('2026-02-14', '2026-02-22')).toBe('0 ngày'); expect(f('2026-09-01', '2026-09-02')).toBe('0 ngày');
  });
  it('BHXH một lần khi đóng chưa đủ 12 tháng', () => { expect(run('bhxh-mot-lan', { y2: 0, m2: 8 })).toContain('chưa đủ một năm'); expect(main(run('bhxh-mot-lan', { y2: 1, m2: 0 }))).toBe('14.000.000 đ'); });
});
