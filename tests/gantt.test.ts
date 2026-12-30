// Kế hoạch tiến độ dự án: tính ngày, đường găng, nhanh chậm, lưu và đọc lại
import E from 'exceljs';
import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { nghiLe, workdays } from '@/lib/dates';
import { docExcel, ghepFile, ghiExcel, tuDan } from '@/lib/gantt-excel';
import { LEN_GG, MOI_GG, NHO_GG, TRANG_GG, VE_GG } from '@/lib/gantt-google';
import { mauDangChay, NGANH, TRONG, tuMau } from '@/lib/gantt-mau';
import { baoCao, boChot, buoc, canY, chot, chu, chuanCap, chuSau, chuyen, dem, docSau, doi, doiBac, doiCa, doiViec, duAnMoi, gian, goi, goVong, lich, mo, noi, so, tachMa, thut, tron, viecMoi, xep, type DuAn, type Viec } from '@/lib/gantt';

const V = (id: string, x: Partial<Viec> = {}) => viecMoi({ id, ten: `Việc ${id}`, bd: '2026-06-01', ...x });
const D = (viec: Viec[], x: Partial<DuAn> = {}) => duAnMoi({ ten: 'Thử', tuan: 'mon-fri', viec, ...x });
const lay = (d: DuAn, nay = '2026-06-01') => { const k = xep(d, nay); return Object.fromEntries(k.dong.map((r) => [r.v.id, r])); };

describe('lịch làm việc', () => {
  const c = lich({ tuan: 'mon-fri', le: true, nghi: [] });
  it('bỏ thứ bảy, chủ nhật, ngày lễ và ngày nghỉ bù', () => {
    expect(chu(buoc(c, so('2026-06-05'), 1))).toBe('2026-06-08'); expect(c.lam(so('2026-04-30'))).toBe(false); expect(c.ten(so('2026-04-30'))).toBeTruthy();
    for (const n of nghiLe(2026, 'mon-fri').keys()) expect(c.lam(so(n))).toBe(false);
  });
  it('đếm khớp với công cụ đếm ngày công đang có', () => { for (const [a, b] of [['2026-01-01', '2026-12-31'], ['2026-04-20', '2026-05-10'], ['2027-01-01', '2027-03-31']]) expect(dem(c, so(a), so(b))).toBe(workdays(a, b, 'mon-fri').total); });
  it('đi tới rồi đi lui về đúng chỗ cũ', () => { for (let i = 0; i < 400; i += 7) { const s = buoc(c, so('2026-01-02') + i, 1); for (const n of [1, 5, 23]) expect(buoc(c, buoc(c, s, n), -n)).toBe(s); } expect(buoc(c, 5, 0)).toBe(5); });
  it('ngày công ty nghỉ thêm cũng bị bỏ', () => { const x = lich({ tuan: 'all', le: false, nghi: ['2026-06-02'] }); expect(chu(buoc(x, so('2026-06-01'), 1))).toBe('2026-06-03'); });
});

describe('xếp lịch', () => {
  it('việc sau bắt đầu ngày làm việc kế tiếp sau khi việc trước xong', () => {
    const r = lay(D([V('a', { ngay: 5 }), V('b', { ngay: 3, sau: ['a'] }), V('c', { ngay: 2, sau: ['a'], cho: 2 }), V('d', { ngay: 4, sau: ['a'], cho: -2 })]));
    expect([chu(r.a.bd), chu(r.a.kt)]).toEqual(['2026-06-01', '2026-06-05']); expect([chu(r.b.bd), chu(r.b.kt)]).toEqual(['2026-06-08', '2026-06-10']); expect(chu(r.c.bd)).toBe('2026-06-10'); expect(chu(r.d.bd)).toBe('2026-06-04');
  });
  it('ngày bắt đầu rơi vào ngày nghỉ thì dời tới ngày làm việc', () => { expect(chu(lay(D([V('a', { bd: '2026-06-06' })])).a.bd)).toBe('2026-06-08'); });
  it('mốc rơi đúng ngày việc trước xong, việc sau mốc bắt đầu ngày làm kế tiếp', () => { const r = lay(D([V('a', { ngay: 5 }), V('m', { ngay: 0, sau: ['a'] }), V('b', { ngay: 2, sau: ['m'] }), V('n', { ngay: 0, sau: ['a'], cho: 3 })])); expect([chu(r.m.bd), chu(r.b.bd), chu(r.n.bd)]).toEqual(['2026-06-05', '2026-06-08', '2026-06-10']); expect([r.a.du, r.m.du, r.b.du, r.n.du]).toEqual([0, 1, 1, 0]); });
  it('dự báo: việc trễ tính phần còn lại từ hôm nay, việc sau dời theo; đúng tiến độ thì trùng lịch', () => {
    const d = D([V('a', { ngay: 5, xong: 40 }), V('b', { ngay: 3, sau: ['a'] }), V('c', { ngay: 0, sau: ['b'] })]); let k = xep(d, '2026-06-02'); expect([chu(k.kt), chu(k.db), k.lechDb]).toEqual(['2026-06-10', '2026-06-10', 0]);
    k = xep(d, '2026-06-15'); expect([chu(k.dong[0].db), chu(k.dong[1].db), chu(k.db), k.lechDb]).toEqual(['2026-06-17', '2026-06-22', '2026-06-22', 8]); expect(baoCao(d, k)).toContain('Dự kiến xong 22/06/2026, muộn hơn lịch (10/06/2026) 8 ngày làm việc.');
    const g = chot(d, xep(d, '2026-06-01'), '2026-06-01'); expect(baoCao(g, xep(g, '2026-06-15'))).toContain('muộn hơn kế hoạch gốc 8 ngày làm việc'); const het = { ...d, viec: d.viec.map((v) => ({ ...v, xong: 100 })) }; expect([chu(xep(het, '2026-08-01').db), xep(het, '2026-08-01').lechDb]).toEqual(['2026-06-10', 0]);
    for (const [ngay, xong, nay] of [[3, 33, '2026-06-02'], [7, 14, '2026-06-02'], [200, 0, '2026-06-01']] as const) { const x = xep(D([V('a', { ngay, xong })]), nay); expect([ngay, x.db - x.kt]).toEqual([ngay, 0]); }
  });
  it('gõ nhầm số năm không làm hỏng lịch', () => { for (const s of ['0002-01-01', '0027-01-05', '0202-05-01', '9999-12-31']) { expect(mo(goi(D([V('a', { bd: s })]))).viec[0].bd).not.toBe(s); expect(() => xep(D([V('a', { bd: s, ngay: 3 })]), '2026-06-01')).not.toThrow(); expect(() => nghiLe(+s.slice(0, 4), 'mon-fri')).not.toThrow(); } });
  it('mốc không chiếm ngày nào', () => { const r = lay(D([V('a', { ngay: 5 }), V('m', { ngay: 0, sau: ['a'] })])); expect(r.m.bd).toBe(r.m.kt); });
  it('giai đoạn ôm trọn các việc bên trong, phần trăm tính theo số ngày', () => {
    const r = lay(D([V('g', { cap: 0 }), V('a', { ngay: 9, xong: 100 }), V('b', { ngay: 1, sau: ['a'] })])); expect(r.g.nhom).toBe(true); expect(r.g.bd).toBe(r.a.bd); expect(r.g.kt).toBe(r.b.kt); expect(r.g.xong).toBeCloseTo(90, 5); expect([r.g.ma, r.a.ma, r.b.ma]).toEqual(['1', '1.1', '1.2']);
  });
  it('chờ cả một giai đoạn', () => { const r = lay(D([V('g', { cap: 0 }), V('a', { ngay: 2 }), V('b', { ngay: 6 }), V('h', { cap: 0 }), V('c', { sau: ['g'] })])); expect(r.c.bd).toBe(buoc(lich({ tuan: 'mon-fri', le: true, nghi: [] }), r.b.kt, 1)); });
  it('đường găng: việc còn dư ngày thì không nằm trên đường găng', () => {
    const r = lay(D([V('a', { ngay: 5 }), V('b', { ngay: 5, sau: ['a'] }), V('n', { ngay: 2, sau: ['a'] }), V('z', { ngay: 1, sau: ['b', 'n'] })]));
    expect([r.a.gang, r.b.gang, r.z.gang, r.n.gang]).toEqual([true, true, true, false]); expect(r.n.du).toBe(3); expect(r.a.du).toBe(0);
  });
  it('chờ lẫn nhau thì báo chứ không treo', () => { const k = xep(D([V('a', { sau: ['b'] }), V('b', { sau: ['a'] })]), '2026-06-01'); expect(k.vong.length).toBeGreaterThan(0); expect(noi(D([V('a'), V('b', { sau: ['a'] })]), 'a', ['b'])).toMatch(/chờ lẫn nhau/); });
  it('giai đoạn chứa việc đang chờ chính giai đoạn đó', () => { expect(xep(D([V('g', { cap: 0 }), V('a', { sau: ['g'] })]), '2026-06-01').vong.length).toBeGreaterThan(0); });
  it('300 việc nối đuôi vẫn nhanh', () => { const l = Array.from({ length: 300 }, (_, i) => V(`v${i}`, { ngay: 3, sau: i ? [`v${i - 1}`] : [] })), t = performance.now(); const k = xep(D(l), '2026-06-01'); expect(k.dong.every((r) => r.gang)).toBe(true); expect(performance.now() - t).toBeLessThan(1500); });
  it('danh sách trống', () => { const k = xep(D([]), '2026-06-01'); expect([k.xong, k.tt]).toEqual([0, 'chua']); });
});

describe('nhanh chậm', () => {
  it('trạng thái theo ngày hôm nay', () => {
    const l = [V('x', { ngay: 5, xong: 100 }), V('t', { ngay: 3, xong: 50 }), V('c', { ngay: 20, xong: 10 }), V('d', { ngay: 20, xong: 40 }), V('s', { bd: '2026-07-01' })], r = lay(D(l), '2026-06-10');
    expect(Object.values(r).map((y) => y.tt)).toEqual(['xong', 'tre', 'cham', 'dang', 'chua']); expect(r.d.kh).toBe(40);
  });
  it('việc hai ngày không báo chậm chỉ vì chưa ghi phần trăm buổi sáng', () => { expect(lay(D([V('a', { ngay: 2 })]), '2026-06-01').a.tt).toBe('dang'); });
  it('chưa xong hết thì không bao giờ hiện 100', () => { const k = xep(D([V('a', { ngay: 200, xong: 100 }), V('b', { ngay: 1, xong: 99 })]), '2026-06-01'); expect(k.xong).toBeLessThan(100); expect(baoCao(D([V('a', { ngay: 200, xong: 100 }), V('b', { ngay: 1, xong: 99 })]), k)).toContain('đã xong 99%'); });
  it('chốt kế hoạch gốc rồi dời thì thấy lệch mấy ngày làm việc', () => {
    let d = D([V('a', { ngay: 5 }), V('b', { ngay: 2, sau: ['a'] })]); d = chot(d, xep(d, '2026-06-01'), '2026-06-01'); d = { ...d, viec: d.viec.map((v) => (v.id === 'a' ? { ...v, ngay: 8 } : v)) };
    const k = xep(d, '2026-06-01'); expect(k.dong.map((r) => r.lech)).toEqual([3, 3]); expect(k.lech).toBe(3); expect(baoCao(d, k)).toContain('muộn hơn kế hoạch gốc 3 ngày làm việc'); expect(xep(boChot(d), '2026-06-01').lech).toBeNull();
  });
  it('dời ngày sau khi chốt không che được phần đang chậm', () => { let d = D([V('a', { ngay: 10 })]); d = chot(d, xep(d, '2026-06-01')); d = { ...d, viec: [{ ...d.viec[0], bd: '2026-06-08' }] }; expect(xep(d, '2026-06-05').dong[0].kh).toBe(50); });
  it('người ôm từ ba việc cùng lúc được nêu tên', () => { const l = ['a', 'b', 'c'].map((i) => V(i, { ngay: 5, nguoi: 'Hà' })), y = canY(xep(D([...l, V('d', { ngay: 5 })]), '2026-06-01')); expect(y.chong[0].nguoi).toBe('Hà'); expect(y.chong[0].viec).toHaveLength(3); expect(y.chuaAi).toHaveLength(1); expect(y.toi).toHaveLength(4); });
});

describe('sửa kế hoạch', () => {
  it('ô Sau việc: phẩy, chấm phẩy, dấu cách, phẩy kiểu số Việt Nam', () => { const co = (m: string) => ['1', '2', '1.1', '1.2'].includes(m); expect([tachMa('1.1,1.2', co), tachMa('1.1, 1.2;2', co), tachMa('1,2', co), tachMa('1,2', (m) => m === '1' || m === '2'), tachMa(' ', co)]).toEqual([['1.1', '1.2'], ['1.1', '1.2', '2'], ['1.2'], ['1', '2'], []]); });
  it('gõ mã việc phải xong trước', () => { const k = xep(D([V('g', { cap: 0 }), V('a'), V('b')]), '2026-06-01'); expect(docSau(k, 'b', '1.1')).toEqual(['a']); expect(docSau(k, 'b', '')).toEqual([]); expect(docSau(k, 'b', '9')).toMatch(/Không có việc/); expect(docSau(k, 'b', '1.2')).toMatch(/chính nó/); expect(docSau(k, 'b', '1')).toMatch(/nằm trong giai đoạn/); });
  it('kéo thanh: việc tự do đổi ngày, việc đang chờ đổi số ngày chờ', () => {
    const d = D([V('a', { ngay: 5 }), V('b', { ngay: 3, sau: ['a'] })]); let k = xep(d, '2026-06-01'), m = doi(d, k, 'b', 2); expect(m.viec[1].cho).toBe(2); expect(chu(lay(m).b.bd)).toBe('2026-06-10');
    k = xep(m, '2026-06-01'); m = doi(m, k, 'b', -5); expect(chu(lay(m).b.bd)).toBe('2026-06-05'); m = doi(d, xep(d), 'a', 5); expect(m.viec[0].bd).toBe('2026-06-08');
  });
  it('kéo mép phải đổi số ngày làm, không xuống dưới một', () => { const d = D([V('a', { ngay: 5 })]), k = xep(d, '2026-06-01'); expect(gian(d, k, 'a', 3).viec[0].ngay).toBe(6); expect(gian(d, k, 'a', -30).viec[0].ngay).toBe(1); });
  it('đổi chỗ kéo theo cả các dòng con', () => { const l = [V('a', { cap: 0 }), V('a1'), V('b', { cap: 0 }), V('b1')]; expect(chuyen(l, 2, true).map((v) => v.id)).toEqual(['b', 'b1', 'a', 'a1']); expect(chuyen(l, 0, false).map((v) => v.id)).toEqual(['b', 'b1', 'a', 'a1']); expect(chuyen(l, 1, true)).toBe(l); expect(chuyen(l, 3, false)).toBe(l); });
  it('thụt vào, đưa ra', () => { const l = [V('a', { cap: 0 }), V('b', { cap: 0 }), V('c')]; expect(thut(l, 1, 1).map((v) => v.cap)).toEqual([0, 1, 2]); expect(thut(l, 0, 1)).toBe(l); expect(thut(l, 1, -1)).toBe(l); expect(chuanCap([V('a', { cap: 2 }), V('b', { cap: 2 })]).map((v) => v.cap)).toEqual([0, 1]); });
  it('thụt việc đang chờ chính việc ngay trên nó: bỏ mối nối, ngày giữ nguyên; đưa ra mà thành chờ lẫn nhau thì cũng gỡ được', () => {
    const d = D([V('g', { cap: 0 }), V('a', { ngay: 5 }), V('b', { ngay: 3, sau: ['a'] }), V('c', { ngay: 2, sau: ['b'] })]), k = xep(d, '2026-06-01'), m = doiBac(d, k, thut(d.viec, 2, 1)); if (typeof m === 'string') throw new Error(m); const r = lay(m); expect(m.viec[2]).toMatchObject({ cap: 2, sau: [], bd: '2026-06-08' }); expect(xep(m).vong).toEqual([]); expect([chu(r.b.bd), chu(xep(m, '2026-06-01').kt)]).toEqual(['2026-06-08', chu(k.kt)]);
    const e = D([V('g', { cap: 0 }), V('a', { ngay: 2 }), V('b', { ngay: 3, sau: ['a'] })]), n = doiBac(e, xep(e, '2026-06-01'), thut(e.viec, 1, -1)); expect(typeof n === 'string' ? n : [n.viec[2].sau, n.viec[2].bd]).toEqual([[], '2026-06-03']);
  });
  it('dời dự án lập vào ngày nghỉ thì vẫn bắt đầu đúng ngày mới', () => { const d = D([V('a', { ngay: 5, bd: '2026-06-07' }), V('b', { sau: ['a'] })]), k = xep(d, '2026-06-01'); expect(chu(k.bd)).toBe('2026-06-08'); expect(chu(xep(doiCa(d, k, '2026-07-07')).bd)).toBe('2026-07-07'); });
  it('dời cả dự án', () => { const d = D([V('a', { ngay: 5 }), V('b', { bd: '2026-06-15' })]); expect(doiCa(d, xep(d), '2026-07-06').viec.map((v) => v.bd)).toEqual(['2026-07-06', '2026-07-20']); });
});

describe('lưu và đọc lại', () => {
  it('đi một vòng không mất gì', () => { let d = D([V('g', { cap: 0, ten: 'Phần móng' }), V('a', { ngay: 5, nguoi: 'Đội 1', xong: 40, ghi: 'chờ thép' }), V('b', { sau: ['a'], cho: -1 })], { cty: 'Cty A', ql: 'Hà', nghi: ['2026-06-10'], cot: 'Đội' }); d = chot(d, xep(d), '2026-06-01'); expect(mo(goi(d))).toEqual(d); expect(chuSau(xep(d), d.viec[2])).toBe('1.1'); });
  it('dữ liệu hỏng thì vẫn mở được', () => { const d = mo({ ten: 5 as unknown as string, viec: ['x', 'x\tTrùng mã\t9\t\tkhông phải ngày\t-4\t900\tx,zz', ''] }); expect(d.viec).toHaveLength(3); expect(new Set(d.viec.map((v) => v.id)).size).toBe(3); expect(d.viec[1]).toMatchObject({ cap: 1, ngay: 0, xong: 100 }); expect(() => xep(d)).not.toThrow(); expect(mo({}).viec).toEqual([]); });
  it('300 việc chữ dài vẫn lọt mức 90 KB một mục', () => { const d = D(Array.from({ length: 300 }, (_, i) => V(`v${i}`, { ten: 'Lắp dựng cốt thép và đổ bê tông dầm sàn tầng', nguoi: 'Đội thi công số 2', ghi: '' }))); expect(new TextEncoder().encode(JSON.stringify(goi(d))).length).toBeLessThan(85000); });
});

describe('hai máy cùng sửa một dự án', () => {
  const G = goi(D([V('g', { cap: 0 }), V('a', { ngay: 5 }), V('b', { ngay: 3, sau: ['a'] }), V('c')])), sua = (f: (d: DuAn) => DuAn) => goi(f(mo(G))), viec = (id: string, x: Partial<Viec>) => (d: DuAn): DuAn => ({ ...d, viec: d.viec.map((v) => (v.id === id ? { ...v, ...x } : v)) }), ra = (a: ReturnType<typeof goi>, b: ReturnType<typeof goi>) => mo(tron(G, a, b));
  it('mỗi máy sửa một việc, hay hai ô của cùng một việc, thì giữ cả hai', () => { const d = ra(sua(viec('a', { ngay: 9 })), sua((x) => ({ ...viec('b', { xong: 80 })(viec('a', { nguoi: 'Lan' })(x)), ten: 'Tên mới' }))); expect(d.ten).toBe('Tên mới'); expect(d.viec[1]).toMatchObject({ ngay: 9, nguoi: 'Lan' }); expect(d.viec[2].xong).toBe(80); });
  it('mỗi máy thêm một ngày nghỉ thì giữ cả hai, bên nào bỏ thì bỏ', () => { const n = (l: string[]) => goi({ ...mo(G), nghi: l }), g = n(['2026-06-10']); expect(mo(tron(g, n(['2026-06-10', '2026-06-12']), n(['2026-06-10', '2026-06-11']))).nghi).toEqual(['2026-06-10', '2026-06-11', '2026-06-12']); expect(mo(tron(g, n([]), n(['2026-06-10', '2026-06-11']))).nghi).toEqual(['2026-06-11']); });
  it('một bên xoá việc, bên kia chỉ chốt kế hoạch gốc thì việc đó vẫn mất', () => { const d = mo(G), id = d.viec.find((v, i) => !xep(d).dong[i].nhom)!.id, c = goi(chot(d, xep(d))), x = goi({ ...d, viec: d.viec.filter((v) => v.id !== id) }); for (const r of [tron(G, x, c), tron(G, c, x)]) expect(mo(r).viec.some((v) => v.id === id)).toBe(false); });
  it('cùng một ô thì theo máy sửa sau', () => { expect(ra(sua(viec('a', { xong: 30 })), sua(viec('a', { xong: 70 }))).viec[1].xong).toBe(30); });
  it('một máy thêm, một máy xoá, một máy đổi chỗ', () => {
    const them = (id: string, sau: string) => (d: DuAn): DuAn => ({ ...d, viec: d.viec.flatMap((v) => (v.id === sau ? [v, V(id)] : [v])) }), bo = (id: string) => (d: DuAn): DuAn => ({ ...d, viec: d.viec.filter((v) => v.id !== id) }), ds = (d: DuAn) => d.viec.map((v) => v.id).join('');
    expect(ds(ra(sua(them('x', 'a')), sua(them('y', 'c'))))).toBe('gaxbcy'); expect(ds(ra(sua(bo('c')), sua(viec('a', { xong: 5 }))))).toBe('gab'); expect(ds(ra(sua(viec('a', { xong: 5 })), sua(bo('c'))))).toBe('gab'); expect(ds(ra(sua(bo('c')), sua(viec('c', { xong: 5 }))))).toBe('gabc');
    expect(ds(ra(sua((d) => ({ ...d, viec: [d.viec[0], d.viec[3], d.viec[1], d.viec[2]] })), sua(them('y', 'b'))))).toBe('gcaby'); expect(ds(ra(G, G))).toBe('gabc'); expect(mo(tron(G, G, G))).toEqual(mo(G));
  });
});

describe('mẫu theo ngành', () => {
  it('mỗi ngành: mã không trùng, việc trước có thật, không chờ vòng tròn, đủ người làm', () => {
    for (const n of [...NGANH, TRONG]) {
      const d = tuMau(n.id, {}, '2026-06-01'), k = xep(d, '2026-06-01'), id = d.viec.map((v) => v.id); expect([n.id, new Set(id).size]).toEqual([n.id, id.length]); expect([n.id, k.vong]).toEqual([n.id, []]);
      for (const v of d.viec) { expect([n.id, v.id, Number.isInteger(v.ngay) && Number.isInteger(v.cho)]).toEqual([n.id, v.id, true]); for (const s of v.sau) expect([n.id, v.id, s, id.includes(s)]).toEqual([n.id, v.id, s, true]); if (n !== TRONG && v.cap) expect([n.id, v.id, !!v.nguoi]).toEqual([n.id, v.id, true]); }
      expect(k.dong.every((r) => r.bd >= k.bd && r.kt <= k.kt)).toBe(true); expect(k.dong.some((r) => r.gang)).toBe(true); expect(mo(goi(d)).viec).toEqual(d.viec);
      // Việc cuối cùng của kế hoạch phải nằm trên đường găng; không việc nào rớt lại một mình không nối với ai
      if (n !== TRONG) { const co = new Set(d.viec.flatMap((v) => v.sau)); for (const r of k.dong) if (!r.nhom && !r.v.sau.length) expect([n.id, r.v.id, co.has(r.v.id)]).toEqual([n.id, r.v.id, true]); }
    }
  });
  it('bản xem trước đang chạy dở, có việc xong lẫn việc chậm', () => { for (const n of NGANH) { const k = xep(mauDangChay(n.id, '2026-06-17'), '2026-06-17'); expect([n.id, k.xong > 15 && k.xong < 75]).toEqual([n.id, true]); expect(k.dong.some((r) => r.tt === 'xong')).toBe(true); } });
});

describe('file Excel', () => {
  const file = async (b: Blob, n = 'ke-hoach.xlsx') => new File([await b.arrayBuffer()], n), bang = async (rows: unknown[][], n = 'Kế hoạch.xlsx') => { const w = new E.Workbook(), s = w.addWorksheet('Sheet1'); rows.forEach((r) => s.addRow(r)); return new File([await w.xlsx.writeBuffer() as ArrayBuffer], n); }, U = (s: string) => new Date(`${s}T00:00:00Z`);
  it('ghi ra rồi đọc lại không mất gì, mọi ngành', async () => { for (const n of NGANH.slice(0, 4)) { const d = { ...mauDangChay(n.id, '2026-06-17'), ten: 'Dự án / A: thử', cty: 'Cty', ql: 'Hà' }, r = await docExcel(await file(await ghiExcel([{ id: 'p1', d }], '2026-06-17'))), k = xep(d, '2026-06-17'); expect(r.cua).toBe(true); expect(r.ds[0].id).toBe('p1'); const x = r.ds[0].d; expect({ ...x, viec: [] }).toEqual({ ...d, viec: [] }); expect(x.viec.map((v) => [v.id, v.ten, v.cap, v.nguoi, v.sau, v.cho, v.xong, v.goc])).toEqual(d.viec.map((v, i) => [v.id, v.ten, v.cap, v.nguoi, v.sau, v.cho, k.dong[i].nhom ? 0 : v.xong, k.dong[i].nhom ? null : v.goc])); expect(xep(x, '2026-06-17').dong.map((y) => [y.bd, y.kt, y.xong])).toEqual(k.dong.map((y) => [y.bd, y.kt, y.xong])); } }, 60000);
  it('nhiều dự án chung một file, tên trùng vẫn tách đúng', async () => { const a = tuMau('phan-mem', { ten: 'Web' }), b = tuMau('su-kien', { ten: 'Web' }), r = await docExcel(await file(await ghiExcel([{ id: 'a', d: a }, { id: 'b', d: b }]))); expect(r.ds.map((x) => [x.id, x.d.nganh, x.d.viec.length])).toEqual([['a', 'phan-mem', a.viec.length], ['b', 'su-kien', b.viec.length]]); });
  it('thứ tự thẻ và vùng kiểm dữ liệu đúng chuẩn, Excel không báo hỏng', async () => { const z = await JSZip.loadAsync(await (await ghiExcel([{ id: 'a', d: tuMau('xay-dung') }])).arrayBuffer()), s = await z.file('xl/worksheets/sheet1.xml')!.async('string'); expect(s.indexOf('<outlinePr')).toBeLessThan(s.indexOf('<pageSetUpPr')); const v = [...s.matchAll(/<dataValidation [^>]*sqref="([A-Z])(\d+):[A-Z](\d+)"/g)].map((m) => [m[1], +m[2], +m[3]] as const); expect(v.length).toBe(10); for (const [i, a] of v.entries()) for (const b of v.slice(i + 1)) expect(a[0] !== b[0] || a[2] < b[1] || b[2] < a[1]).toBe(true); });
  it('đồng nghiệp chèn dòng, chép dòng, sửa số trong Google Trang tính', async () => {
    const d = tuMau('phan-mem', {}, '2026-06-01'), w = new E.Workbook(); await w.xlsx.load(await (await ghiExcel([{ id: 'p', d }], '2026-06-01')).arrayBuffer()); const s = w.worksheets[0]; s.getCell('G8').value = 0.5; s.getCell('E9').value = 9; s.getCell('H9').value = '1.1'; s.insertRow(9, [null, 'Việc chèn tay', 'Lan', U('2026-06-10'), 2, null, '30%']); s.getCell('P9').value = 'a1|1';
    const x = (await docExcel(await file(new Blob([await w.xlsx.writeBuffer()])))).ds[0].d; expect(x.viec[1]).toMatchObject({ id: 'a1', xong: 50 }); expect(x.viec[2]).toMatchObject({ ten: 'Việc chèn tay', nguoi: 'Lan', bd: '2026-06-10', ngay: 2, xong: 30, cap: 1 }); expect(x.viec[2].id).not.toBe('a1'); expect(x.viec[3]).toMatchObject({ id: 'a2', ngay: 9, sau: ['a1'] });
  });
  it('đồng nghiệp gõ đè ngày, thêm ngày nghỉ, ghi thêm việc phải chờ: lấy về không rơi phần nào', async () => {
    const d = { ...D([V('g', { cap: 0 }), V('a', { ngay: 5 }), V('b', { ngay: 3, sau: ['a'] }), V('c', { ngay: 2, sau: ['b'] }), V('e', { ngay: 2, bd: '2026-06-01' })]), nghi: ['2026-06-19'] }, sua = async (f: (s: E.Worksheet, n: E.Worksheet) => void) => { const w = new E.Workbook(); await w.xlsx.load(await (await ghiExcel([{ id: 'p', d }], '2026-06-01')).arrayBuffer()); f(w.worksheets[0], w.getWorksheet('Ngày nghỉ')!); const r = await docExcel(await file(new Blob([await w.xlsx.writeBuffer()]))), k = xep(r.ds[0].d, '2026-06-01'); return { ...r, d: r.ds[0].d, k, bd: k.dong.map((x) => chu(x.bd).slice(5)).join(' '), kt: k.dong.map((x) => chu(x.kt).slice(5)).join(' ') }; };
    let r = await sua(() => {}); const gon = (x: DuAn) => ({ ...x, viec: x.viec.map(({ bd: _, ...v }) => v) }); expect(gon(r.d)).toEqual(gon(mo(goi(d)))); expect(r.ghiChu).toEqual([]); expect(r.bd).toBe('06-01 06-01 06-08 06-11 06-01');
    // b vốn chờ a, bị gõ đè sang 15/06: c phải dời theo. e gõ đè ngày kết thúc thì thành 5 ngày
    r = await sua((s) => { s.getCell('D9').value = U('2026-06-15'); s.getCell('F11').value = U('2026-06-05'); }); expect(r.bd).toBe('06-01 06-01 06-15 06-18 06-01'); expect(r.d.viec[2].sau).toEqual(['a']); expect(r.d.viec[4].ngay).toBe(5); expect(r.k.dong[3].v.sau).toEqual(['b']);
    // e vốn tự do, chỉ ghi thêm Sau việc: lịch xếp lại sau hai việc kia. Mã lạ thì báo
    r = await sua((s) => { s.getCell('H11').value = '1.1,1.2'; s.getCell('H10').value = '1.2; 7.9'; }); expect(r.d.viec[4].sau).toEqual(['a', 'b']); expect(r.bd.slice(-5)).toBe('06-11'); expect(r.ghiChu.join()).toMatch(/không khớp việc nào: 7\.9/);
    // Thêm 03/06, bỏ ngày riêng 19/06
    r = await sua((_, n) => { let j = 3; while (n.getCell(j, 1).value) { if (+(n.getCell(j, 1).value as Date) === +U('2026-06-19')) n.getCell(j, 1).value = U('2026-06-03'); j++; } }); expect([r.d.nghi, r.d.le]).toEqual([['2026-06-03'], true]); expect(r.kt.slice(6, 11)).toBe('06-08');
    // Xoá ngày lễ 02/09 vì công ty vẫn làm
    r = await sua((_, n) => { for (let j = 3; n.getCell(j, 1).value || n.getCell(j, 2).value; j++) if (+(n.getCell(j, 1).value as Date) === +U('2026-09-02')) n.getCell(j, 1).value = null; }); expect(r.d.le).toBe(false); expect(r.k.c.lam(so('2026-09-02'))).toBe(true); expect(r.k.c.lam(so('2026-04-30'))).toBe(false);
  });
  it('mở lại file đồng nghiệp sửa trong lúc trên web cũng vừa sửa: giữ cả hai', async () => {
    const d = D([V('g', { cap: 0, ten: 'Phần  móng' }), V('a', { ngay: 5, ghi: 'hai\ndòng' }), V('b', { ngay: 3, sau: ['a'] }), V('c', { ngay: 2, sau: ['b'] }), V('e', { ngay: 2, bd: '2026-06-15' }), V('h', { ngay: 1, sau: ['e'] })], { nganh: 'xay-dung' }), w = new E.Workbook(); await w.xlsx.load(await (await ghiExcel([{ id: 'p', d }], '2026-06-01')).arrayBuffer());
    const doc = async () => (await docExcel(await file(new Blob([await w.xlsx.writeBuffer()])))), s = w.worksheets[0]; const duoi = (x: DuAn) => (goi(x).viec as string[]).map((y) => y.split('\t').slice(5).join().replace('\n', ' ')); expect(duoi(ghepFile(d, (await doc()).ds[0]))).toEqual(duoi(d));
    // Trên web: a 60%, e dời ngày, thêm việc mới, xoá h. Trong file: b 80%, c 4 ngày, a đổi người
    let web: DuAn = { ...d, ten: 'Tên mới', viec: [...d.viec.map((v) => (v.id === 'a' ? { ...v, xong: 60 } : v.id === 'e' ? { ...v, bd: '2026-06-22' } : v)).filter((v) => v.id !== 'h'), V('moi', { ngay: 6, bd: '2026-06-24' })] }; s.getCell('G9').value = 0.8; s.getCell('E10').value = 4; s.getCell('C8').value = 'Lan';
    let r = ghepFile(web, (await doc()).ds[0]); const v = (id: string) => r.viec.find((x) => x.id === id)!; expect([r.ten, r.nganh, r.viec.map((x) => x.id).join()]).toEqual(['Tên mới', 'xay-dung', 'g,a,b,c,e,moi']); expect(v('a')).toMatchObject({ xong: 60, nguoi: 'Lan', ngay: 5 }); expect([v('b').xong, v('c').ngay, v('e').bd, v('moi').ngay]).toEqual([80, 4, '2026-06-22', 6]);
    // Đồng nghiệp xoá hẳn dòng b, web vừa đổi số ngày của a nên ngày của b dời theo: b vẫn phải mất, c giữ ngày cũ chứ không nhảy về hôm nay
    web = { ...d, viec: d.viec.map((x) => (x.id === 'a' ? { ...x, ngay: 6 } : x)) }; s.spliceRows(9, 1); s.getCell('D9').value = { formula: 'WORKDAY.INTL(#REF!,1)', result: { error: '#REF!' } } as never; const x = await doc(); r = ghepFile(web, x.ds[0]); expect(r.viec.map((y) => y.id).join()).toBe('g,a,c,e,h'); expect(v('c')).toMatchObject({ sau: [], bd: '2026-06-11', ngay: 4 }); expect(v('a').ngay).toBe(6); expect(x.ghiChu.join()).toMatch(/1 việc mất việc đứng trước/);
    expect(ghepFile(web, { d }).viec[1].ngay).toBe(5);
  });
  it('file nào cũng có trang hướng dẫn đưa lên Google, đủ từng bước; xoá trang đó thì mở lại vẫn nhận đúng dự án', async () => {
    const d = D([V('a', { cap: 0, ngay: 5 }), V('b', { cap: 0, ngay: 3, sau: ['a'] })]), nap = async (b: Blob) => { const w = new E.Workbook(); await w.xlsx.load(await b.arrayBuffer()); return w; };
    for (const ds of [[{ id: 'p', d }], [{ id: 'p', d }, { id: 'q', d: { ...d, ten: TRANG_GG } }]]) { const w = await nap(await ghiExcel(ds)), s = w.getWorksheet(TRANG_GG)!, chuS: string[] = []; expect(s.state).toBe('visible'); s.eachRow((r) => r.eachCell((c) => { chuS.push(c.text); })); for (const b of [...LEN_GG, ...MOI_GG, ...VE_GG]) { expect(chuS).toContain(b.ten); expect(chuS).toContain(b.lam); } for (const x of NHO_GG) expect(chuS).toContain(x); expect(s.getCell('B4').hyperlink).toBe('https://sheets.new'); w.removeWorksheet(s.id); const r = await docExcel(await file(new Blob([await w.xlsx.writeBuffer()]))); expect(r.ds.map((x) => [x.id, x.d.viec.length])).toEqual(ds.map((x) => [x.id, 2])); expect(r.ghiChu).toEqual([]); }
  });
  it('gõ nhầm Sau việc thành chờ vòng tròn: chỉ bỏ đúng chỗ đó và báo, không mất mối nối nào khác', async () => {
    const d = D([V('a', { cap: 0, ngay: 5 }), V('b', { cap: 0, ngay: 3, sau: ['a'], cho: 2 }), V('c', { cap: 0, ngay: 2, sau: ['b'] }), V('e', { cap: 0, ngay: 2, sau: ['c'] })]), w = new E.Workbook(); await w.xlsx.load(await (await ghiExcel([{ id: 'p', d }], '2026-06-01')).arrayBuffer()); const s = w.worksheets[0]; s.getCell('H8').value = s.getCell('A9').value; const x = await docExcel(await file(new Blob([await w.xlsx.writeBuffer()]))), r = ghepFile(d, x.ds[0], x.ghiChu);
    expect(r.viec.map((v) => v.sau.join())).toEqual(['', 'a', 'b', 'c']); expect(r.viec[1].cho).toBe(2); expect(xep(r).kt).toBe(xep(d).kt); expect(x.ghiChu.join()).toMatch(/1 việc có cột Sau việc làm hai việc chờ lẫn nhau/); expect(x.ghiChu.length).toBe(1);
    // Mỗi bên nối một chiều, riêng từng bên thì đúng, ghép lại mới thành vòng: giữ theo file, bỏ bên web, vẫn báo
    const g = D([V('a', { cap: 0, ngay: 5 }), V('b', { cap: 0, ngay: 3 }), V('c', { cap: 0, ngay: 1, sau: ['b'] })]), y = new E.Workbook(); await y.xlsx.load(await (await ghiExcel([{ id: 'p', d: g }], '2026-06-01')).arrayBuffer()); y.worksheets[0].getCell('H7').value = y.worksheets[0].getCell('A8').value; const z = await docExcel(await file(new Blob([await y.xlsx.writeBuffer()]))), bao: string[] = [], m = ghepFile(noi(g, 'b', ['a']) as DuAn, z.ds[0], bao); expect(m.viec.map((v) => v.sau.join())).toEqual(['b', '', 'b']); expect(bao.join()).toMatch(/chờ lẫn nhau/); expect(m.viec.some((v) => v.bd === '2000-01-01')).toBe(false);
  });
  it('gỡ vòng: hết vòng, và mối nối nào bị bỏ thì nối lại đúng là thành vòng', () => {
    let h = 7; const rd = (n: number) => (h = (h * 48271) % 2147483647) % n; let co = 0;
    for (let t = 0; t < 300; t++) { const d = D(Array.from({ length: 9 }, (_, i) => V(`v${i}`, { cap: i % 4 ? 1 : 0, sau: i % 4 ? [...new Set([`v${rd(9)}`, `v${rd(9)}`])].filter((s) => s !== `v${i}`) : [] }))); if (!xep(d).vong.length) continue; co++; const bo: Viec[] = [], r = goVong(d, [], bo); expect(xep(r).vong).toEqual([]); expect(bo.length).toBeGreaterThan(0); d.viec.forEach((v, i) => v.sau.filter((s) => !r.viec[i].sau.includes(s)).forEach((s) => expect(xep(doiViec(r, v.id, { sau: [...r.viec[i].sau, s] })).vong.length).toBeGreaterThan(0))); }
    expect(co).toBeGreaterThan(100);
  });
  it('dự án đặt trúng Chủ nhật, dời trên web rồi mở lại file cũ chưa sửa gì thì không bị kéo về ngày cũ', async () => {
    const d = D([V('a', { cap: 0, ngay: 5, bd: '2027-01-03' }), V('b', { cap: 0, ngay: 3, sau: ['a'] }), V('c', { cap: 0, ngay: 2, bd: '2027-01-10' })]), x = await docExcel(await file(await ghiExcel([{ id: 'p', d }]))), web = doiCa(d, xep(d), '2027-03-01'); const L = (y: DuAn) => xep(y).dong.map((r) => [r.v.id, chu(r.bd), chu(r.kt), r.v.sau.join(), r.v.cho].join()); expect(L(ghepFile(web, x.ds[0]))).toEqual(L(web)); expect(L(ghepFile(d, x.ds[0]))).toEqual(L(d)); expect(ghepFile(d, x.ds[0]).viec[0].bd).toBe('2027-01-03'); expect(x.ghiChu).toEqual([]);
    // Xoá việc đó trên web thì mở file không làm nó sống lại; đổi sang làm cả tuần thì việc về đúng Chủ nhật
    expect(ghepFile({ ...d, viec: d.viec.slice(0, 2) }, x.ds[0]).viec.map((v) => v.id)).toEqual(['a', 'b']); expect(chu(xep(ghepFile({ ...d, tuan: 'all' }, x.ds[0])).dong[0].bd)).toBe('2027-01-03');
    // Trong file dời a sang 11/01 thì theo file
    const w = new E.Workbook(); await w.xlsx.load(await (await ghiExcel([{ id: 'p', d }])).arrayBuffer()); w.worksheets[0].getCell('D7').value = new Date('2027-01-11T00:00:00Z'); expect(ghepFile(web, (await docExcel(await file(new Blob([await w.xlsx.writeBuffer()])))).ds[0]).viec.map((v) => v.bd)[0]).toBe('2027-01-11');
  });
  it('dự án 300 dòng chữ dài vẫn cất đủ bản lúc xuất trong file', async () => { const d = D(Array.from({ length: 300 }, (_, i) => V(`v${i}`, { ten: `Lắp dựng cốt thép và đổ bê tông dầm sàn tầng số ${i} khu nhà xưởng phía đông`, nguoi: 'Đội thi công số 2', ghi: 'chờ vật tư về kho', cap: 0 }))), r = await docExcel(await file(await ghiExcel([{ id: 'p', d }]))); expect((r.ds[0].luc!.viec as string[]).length).toBe(300); });
  it('ngày trong file khác ngày web xếp lại thì nói rõ', async () => {
    const d = D([V('a', { ngay: 5 }), V('b', { ngay: 3, sau: ['a'] }), V('c', { ngay: 2 })]), w = new E.Workbook(); await w.xlsx.load(await (await ghiExcel([{ id: 'p', d }], '2026-06-01')).arrayBuffer()); const s = w.worksheets[0]; expect((s.getCell('D8').value as { formula: string }).formula).toContain('$F$7'); s.getCell('H8').value = s.getCell('A9').value; const r = await docExcel(await file(new Blob([await w.xlsx.writeBuffer()]))); expect(r.ghiChu.join()).toMatch(/1 việc có ngày khác.*file ghi 08\/06\/2026, web xếp 03\/06\/2026/);
  });
  it('bảng kế hoạch có sẵn của công ty: đoán cột, giai đoạn, % và người làm', async () => {
    const r = await docExcel(await bang([['KẾ HOẠCH THI CÔNG 2026'], [], ['STT', 'Nội dung công việc', 'Người phụ trách', 'Ngày bắt đầu', 'Ngày kết thúc', '% hoàn thành', 'Ghi chú'], ['I', 'Phần móng'], [1, 'Đào móng', 'Anh Hùng', U('2026-06-01'), U('2026-06-05'), 1, 'xong sớm'], [2, 'Đổ bê tông', 'Anh Nam', '08/06/2026', '10/06/2026', '40%'], ['II', 'Phần thân'], [3, 'Xây tường', '', U('2026-06-11'), U('2026-06-20'), 0.1], ['', 'Tổng cộng']])); expect(r.cua).toBe(false); const v = r.ds[0].d.viec; expect(r.ds[0].d.ten).toBe('Kế hoạch');
    expect(v.map((x) => [x.ten, x.cap, x.xong])).toEqual([['Phần móng', 0, 0], ['Đào móng', 1, 100], ['Đổ bê tông', 1, 40], ['Phần thân', 0, 0], ['Xây tường', 1, 10]]); expect(v[1]).toMatchObject({ nguoi: 'Anh Hùng', bd: '2026-06-01', ngay: 5, ghi: 'xong sớm' }); expect(v[2]).toMatchObject({ bd: '2026-06-08', ngay: 3 });
  });
  it('bảng chỉ có tên việc và số ngày thì xếp nối đuôi; file không phải kế hoạch thì nói rõ', async () => { const r = await docExcel(await bang([['Công việc', 'Số ngày'], ['A', 2], ['B', 3], ['C', 1]])); expect(r.noiDuoi).toBe(3); const k = xep(r.ds[0].d); expect(k.dong[1].bd).toBe(buoc(k.c, k.dong[0].kt, 1)); await expect(docExcel(await bang([['Mã hàng', 'Tồn kho'], ['A1', 5]]))).rejects.toThrow(/cột tên việc/); });
  it('dán từ Excel, có hoặc không có dòng tiêu đề', () => { expect(tuDan('Công việc\tNgười làm\tBắt đầu\tKết thúc\nKhảo sát\tLan\t01/06/2026\t03/06/2026')!.d.viec[0]).toMatchObject({ ten: 'Khảo sát', nguoi: 'Lan', ngay: 3 }); expect(tuDan('Khảo sát\tLan\t01/06/2026\t03/06/2026\nThiết kế\tMinh\t04/06/2026\t06/06/2026')!.d.viec.map((v) => [v.ten, v.nguoi, v.bd])).toEqual([['Khảo sát', 'Lan', '2026-06-01'], ['Thiết kế', 'Minh', '2026-06-04']]); expect(tuDan('Khảo sát\nThiết kế\nThi công')!.d.viec).toHaveLength(3); });
});
it('trong file Excel không dòng nào bị đánh dấu đã gập, kẻo Google Trang tính giấu hết việc', async () => {
  const z = await (await import('jszip')).default.loadAsync(await (await ghiExcel([{ id: 'x', d: tuMau('xay-dung') }])).arrayBuffer()), s = await z.file('xl/worksheets/sheet1.xml')!.async('string'); expect(s).toMatch(/outlineLevel="1"/); expect(s).not.toMatch(/collapsed=/); expect(s).toMatch(/outlineLevelRow="1"/);
});
describe('dán bảng kế hoạch từ Excel', () => {
  const l = (s: string) => tuDan(s)!.d.viec.map((v) => [v.ten, v.cap, v.nguoi, v.bd, v.ngay, v.xong].join('|'));
  it('bảng không chia giai đoạn thì việc nào cũng là việc, không mất ngày và phần trăm', () => { expect(l('STT\tCông việc\tNgười phụ trách\tBắt đầu\tKết thúc\t% hoàn thành\n1\tKiểm kê\tAn\t04/01/2027\t06/01/2027\t50%\n2\tĐóng gói\tBình\t07/01/2027\t09/01/2027\t0%')).toEqual(['Kiểm kê|0|An|2027-01-04|3|50', 'Đóng gói|0|Bình|2027-01-07|3|0']); });
  it('việc đứng trước giai đoạn đầu tiên không nuốt các việc sau', () => { expect(l('Mã\tCông việc\tBắt đầu\tSố ngày\n\tXin phép\t04/01/2027\t2\n1\tPhần móng\t\t\n1.1\tĐào móng\t06/01/2027\t3').map((x) => x.split('|').slice(0, 2).join('|'))).toEqual(['Xin phép|0', 'Phần móng|0', 'Đào móng|1']); });
  it('dán thiếu dòng tiêu đề, cột đầu là số thứ tự', () => { expect(l('1\tKhảo sát\tAn\n2\tBáo giá\tBình').map((x) => x.split('|').slice(0, 3).join('|'))).toEqual(['Khảo sát|0|An', 'Báo giá|0|Bình']); });
  it('năm ghi hai số, ngày thiếu năm, ngày ngược: đọc được thì đọc, không thì nói rõ chứ không im lặng', () => {
    expect(l('Công việc\tBắt đầu\tKết thúc\nKhảo sát\t05/01/27\t07/01/27')).toEqual(['Khảo sát|0||2027-01-05|3|0']); expect(tuDan('Công việc\tBắt đầu\tKết thúc\nKhảo sát\t05/01/2027\t07/01/2027')!.ghiChu).toEqual([]);
    const a = tuDan('Công việc\tBắt đầu\tKết thúc\nKhảo sát\t05/01\t07/01\nBáo giá\t08/01/2027\t09/01/2027')!; expect(a.d.viec.map((v) => v.cap)).toEqual([0, 0]); expect(a.ghiChu.join()).toMatch(/2 ô ngày không đọc được, ví dụ "05\/01"/); expect(a.ghiChu.join()).toMatch(/1 việc chưa có ngày/);
    expect(tuDan('Công việc\tBắt đầu\tKết thúc\nX yz\t12/01/2027\t08/01/2027')!.ghiChu.join()).toMatch(/kết thúc trước ngày bắt đầu/);
    const cn = tuDan('Công việc\tBắt đầu\tKết thúc\nĐổ bê tông\t09/01/2027\t10/01/2027')!; expect([cn.d.tuan, cn.d.viec[0].ngay]).toEqual(['all', 2]); expect(cn.ghiChu.join()).toMatch(/Chủ nhật/); expect(tuDan('Công việc\tBắt đầu\tKết thúc\nTrực\t01/01/2027\t02/01/2027')!.ghiChu.join()).toMatch(/1 việc có ngày rơi vào ngày nghỉ/);
  });
  it('bảng quá 300 dòng thì báo, không lặng lẽ cắt bớt', () => { expect(() => tuDan('Công việc\tBắt đầu\n' + Array.from({ length: 301 }, (_, i) => `Việc số ${i}\t05/01/2027`).join('\n'))).toThrow(/301 dòng việc/); });
  it('bảng toàn số thì không nhận bừa', () => { expect(tuDan('1\t2\n3\t4')?.d.viec.length ?? 0).toBe(0); });
});
