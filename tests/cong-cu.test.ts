// Phần lõi của các công cụ: chọn trang, bảng tính, bảng trong PDF, ảnh, khoá file, tìm kiếm, sổ tay
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseNum } from '@/lib/number';
import { findGlyphs, parsePages, type Glyph, type Line } from '@/lib/pdf';
import { blocks, toGrid } from '@/lib/pdftable';
import { headerAt, parseCSV, readBook, sheetName, smart, text, toTable } from '@/lib/sheet';
import { norm } from '@/lib/text';
import { readExif, stripMeta } from '@/lib/exif';
import { crc16, vietQR } from '@/lib/vietqr';
import { search } from '@/lib/search';
import { goodItem, merge, type Item } from '@/lib/notebook';
import { dueGroup, mapContact, nextDue, vcard, when } from '@/components/so-tay/shared';
import { bookletOrder } from '@/tools/impl/pdf-pages';
import { stampGroups } from '@/tools/impl/pdf-edit';
import { lockFile, openFile } from '@/tools/impl/files';
import { rnd, shuffle } from '@/tools/impl/misc';
import { groupDigits } from '@/tools/ui';
import { PAY } from '@/lib/site';
import { GROUPS, ROLES, TOOLS, TOOL_MAP, toolsForExt } from '@/tools/registry';
import { MAU } from '@/templates/list';

describe('gõ tắt số tiền', () => {
  it.each([['1tr5', 1.5e6], ['1tr250', 1.25e6], ['2tỷ3', 2.3e9], ['2 triệu 300 nghìn', 2.3e6], ['1 tỷ 200 triệu', 1.2e9], ['1tr500k', 1.5e6], ['15k5', 15500], ['-1tr5', -1.5e6], ['2,3 triệu', 2.3e6], ['1.200k', 1.2e6]])('%s', (a, b) => expect(parseNum(a)).toBeCloseTo(b as number, 3));
  it('đơn vị ngược thì không đoán', () => { for (const x of ['5k1tr', '1tr1tr', 'tr5', '1tr5k6x']) expect(parseNum(x)).toBeNaN(); });
  it('ô tiền không đụng vào chữ đang gõ', () => { expect(groupDigits('1tr5')).toBe('1tr5'); expect(groupDigits('1500000')).toBe('1.500.000'); expect(groupDigits('0012')).toBe('12'); expect(groupDigits('1250,5')).toBe('1.250,5'); });
});
describe('chọn trang PDF', () => {
  it('nhiều cách ghi', () => { expect(parsePages('1-3, 5', 6)).toEqual([0, 1, 2, 4]); expect(parsePages('5-', 7)).toEqual([4, 5, 6]); expect(parsePages('-2', 7)).toEqual([0, 1]); expect(parsePages('3-1', 5)).toEqual([2, 1, 0]); expect(parsePages('', 3)).toEqual([0, 1, 2]); expect(parsePages('tất cả', 2)).toEqual([0, 1]); });
  it('sai thì báo rõ', () => { expect(() => parsePages('9', 5)).toThrow('File chỉ có 5 trang'); expect(() => parsePages('a-b', 5)).toThrow('Không hiểu'); });
  it('sách nhỏ: gấp lại là đúng thứ tự', () => { expect(bookletOrder(8)).toEqual([[7, 0], [1, 6], [5, 2], [3, 4]]); expect(bookletOrder(6)).toEqual([[null, 0], [1, null], [5, 2], [3, 4]]); for (const n of [1, 5, 13, 40]) expect(bookletOrder(n).flat().filter((x) => x !== null).sort((a, b) => a! - b!)).toEqual([...Array(n).keys()]); });
  it('giáp lai: đủ trang, không nhóm nào chỉ một trang khi có thể chia đều', () => { for (const [n, m] of [[1, 5], [6, 5], [11, 5], [23, 8]]) { const g = stampGroups(n, m); expect(g.flat()).toEqual([...Array(n).keys()]); expect(Math.max(...g.map((x) => x.length))).toBeLessThanOrEqual(m); if (n > 1) expect(Math.min(...g.map((x) => x.length))).toBeGreaterThan(1); } });
});
describe('đọc bảng tính', () => {
  it('đoán kiểu ô', () => { expect(smart('1.250.000')).toBe(1250000); expect(smart('0903123456')).toBe('0903123456'); expect(smart('079095012345')).toBe('079095012345'); expect(smart('12,5')).toBe(12.5); expect(smart(' An ')).toBe(' An '); expect(smart('')).toBe(''); });
  it('CSV có ô chứa dấu phẩy, xuống dòng, nháy kép', () => { expect(parseCSV('a,"b, c","d ""e"""\n1,"x\ny",3')).toEqual([['a', 'b, c', 'd "e"'], ['1', 'x\ny', '3']]); expect(parseCSV('a;b;c\n1;2;3')[1]).toEqual(['1', '2', '3']); });
  it('tìm đúng dòng tiêu đề dưới tên bảng', () => { const r = [['DANH SÁCH NHÂN VIÊN', '', ''], ['Tháng 12', '', ''], ['Họ tên', 'Phòng', 'Lương'], ['An', 'Kế toán', 9e6]]; expect(headerAt(r)).toBe(2); expect(toTable(r)).toEqual({ head: ['Họ tên', 'Phòng', 'Lương'], rows: [['An', 'Kế toán', 9e6]] }); });
  it('hai cột trùng tên được đánh số', () => expect(toTable([['Ngày', 'Tiền', 'Tiền'], ['a', 1, 2]]).head).toEqual(['Ngày', 'Tiền', 'Tiền (2)']));
  it('tên sheet hợp lệ và không trùng', () => { const u = new Set<string>(); expect(sheetName('Kho A/B: [2026]*?', u)).not.toMatch(/[\\/?*[\]:]/); const x = 'Tên rất dài vượt quá ba mươi mốt ký tự'; expect(sheetName(x, u).length).toBeLessThanOrEqual(31); expect(sheetName(x, u)).toMatch(/\(2\)$/); });
  const f = (s: string | Uint8Array, n: string) => new File([s as BlobPart], n);
  it('file .xls thực ra là bảng web', async () => { const [s] = await readBook(f('<html><meta charset="utf-8"><table><tr><th>Mã</th><th>Tên hàng</th><th>Số tiền</th></tr><tr><td>0012</td><td>Giấy in</td><td>1.250.000</td></tr></table></html>', 'xuat.xls')); expect(s.rows[1]).toEqual(['0012', 'Giấy in', 1250000]); });
  it('file .xls thực ra là CSV; bản để in giữ nguyên chữ', async () => { const x = 'Tên;Tiền\nAn;1.250.000'; expect((await readBook(f(x, 'a.xls')))[0].rows[1]).toEqual(['An', 1250000]); expect((await readBook(f(x, 'a.xls'), true))[0].rows[1]).toEqual(['An', '1.250.000']); });
  it('file hỏng báo rõ', async () => { await expect(readBook(f('không phải excel', 'hong.xlsx'))).rejects.toThrow('hong.xlsx không phải file Excel thật'); });
  it('chữ của ô', () => { expect(text(12.5)).toBe('12,5'); expect(text(new Date(2026, 11, 5))).toBe('05/12/2026'); expect(text(true)).toBe('Có'); expect(text(null)).toBe(''); });
});
describe('dò tìm tiếng Việt', () => {
  it('hoà và hòa là một, nhưng quý vẫn khác quy', () => { expect(norm('Hòa  Bình')).toBe(norm('Hoà Bình')); expect(norm('thúy')).toBe(norm('thuý')); expect(norm('quý')).not.toBe(norm('quy')); expect(norm('Hoa')).not.toBe(norm('Hoà')); expect(norm('Hoa', true)).toBe(norm('Hoà', true)); });
});
describe('dựng lại bảng và đoạn văn từ PDF', () => {
  const L = (y: number, cells: [number, number, string][], size = 11): Line => ({ y, x: cells[0][0], x2: cells.at(-1)![1], size, bold: false, text: cells.map((c) => c[2]).join(' '), cells: cells.map(([x, x2, t]) => ({ x, x2, t })) });
  it('bảng thiếu ô vẫn vào đúng cột', () => { const l = [L(10, [[50, 80, 'Mã'], [120, 200, 'Tên'], [300, 350, 'Tiền']]), L(24, [[50, 70, 'A1'], [120, 180, 'Giấy'], [310, 350, '5.000']]), L(38, [[50, 70, 'A2'], [312, 350, '7.000']])]; expect(toGrid(l)).toEqual([['Mã', 'Tên', 'Tiền'], ['A1', 'Giấy', '5.000'], ['A2', '', '7.000']]); });
  it('dòng ngắt giữa câu nối lại, đầu mục đứng riêng', () => { const l = [L(100, [[60, 530, 'Hai bên thống nhất ký hợp đồng này với các điều khoản và điều kiện sau']]), L(114, [[60, 300, 'đây, có hiệu lực từ ngày ký.']]), L(128, [[60, 200, 'Điều 1. Nội dung']])]; const b = blocks(l, 595).map((x) => (x.t === 'p' ? x.text : '')); expect(b).toEqual(['Hai bên thống nhất ký hợp đồng này với các điều khoản và điều kiện sau đây, có hiệu lực từ ngày ký.', 'Điều 1. Nội dung']); });
});
describe('tìm chỗ cần che trong PDF', () => {
  const row = (s: string, x: number, y: number): Glyph[] => [...s].map((c, i) => ({ c, x: x + i * 6, w: 6, y, s: 11 })), str = (g: Glyph[]) => g.map((c) => c.c).join(''), m = (re: RegExp) => (t: string) => [...t.matchAll(re)].map((q) => [q.index!, q.index! + q[0].length] as [number, number]);
  it('số bị ngắt sang dòng dưới', () => { const h = findGlyphs([row('Liên hệ 0903 123', 50, 100), row('456 gặp chị Hoa', 50, 115)], m(/0903 123 456/g)); expect(h).toHaveLength(1); expect(h[0].map(str)).toEqual(['0903 123', '456']); });
  it('một dòng thì một mảnh, không nhân đôi', () => expect(findGlyphs([row('CCCD 079095012345 cấp', 50, 100), row('ngày 15/04/2021', 50, 115)], m(/\d{12}/g)).map((x) => x.map(str))).toEqual([['079095012345']]));
});
describe('thông tin ẩn trong ảnh', () => {
  const j = new Uint8Array(readFileSync('tests/anh-gps.jpg'));
  it('đọc toạ độ, máy, rồi xoá sạch', () => { const e = readExif(j); expect(e.lat).toBeCloseTo(10.775, 2); expect(e.lon).toBeCloseTo(106.7, 1); expect(e.model).toContain('iPhone'); const s = stripMeta(j)!, q = readExif(s); expect(q.lat).toBeUndefined(); expect(q.model).toBeUndefined(); expect(s.length).toBeLessThan(j.length); expect([s[0], s[1], s.at(-2), s.at(-1)]).toEqual([0xff, 0xd8, 0xff, 0xd9]); });
  it('định dạng khác thì trả null', () => expect(stripMeta(new Uint8Array([1, 2, 3, 4]))).toBeNull());
});
describe('mã chuyển khoản', () => {
  it('mã kiểm cuối luôn khớp', () => { for (const o of [{ bin: '970422', account: '123' }, { bin: '970436', account: 'ABC123', amount: 1, note: 'x' }, { bin: '970415', account: '1'.repeat(19), amount: 999999999, note: 'Chuyển tiền tháng mười hai cho chị Hằng ở Đà Nẵng' }]) { const s = vietQR(o); expect(s.slice(-4)).toBe(crc16(s.slice(0, -4))); } });
  it('mã ủng hộ còn nguyên vẹn', () => { const s = PAY.qr; expect(s).toMatch(/^000201/); expect(s.slice(-4)).toBe(crc16(s.slice(0, -4))); });
});
describe('khoá file', () => {
  it('khoá rồi mở; sai mật khẩu, bị sửa thì không mở', async () => { const d = new TextEncoder().encode('Bảng lương tháng 12'), b = new Uint8Array(await (await lockFile('Lương.xlsx', d, 'mậtkhẩu1')).arrayBuffer()), r = await openFile(b, 'mậtkhẩu1'); expect(r.name).toBe('Lương.xlsx'); expect(new TextDecoder().decode(r.data)).toBe('Bảng lương tháng 12'); await expect(openFile(b, 'mậtkhẩu2')).rejects.toThrow('Mật khẩu chưa đúng'); const c = b.slice(); c[60] ^= 1; await expect(openFile(c, 'mậtkhẩu1')).rejects.toThrow(); await expect(openFile(new Uint8Array(100), 'x')).rejects.toThrow('không phải file được khoá'); }, 20000);
});
describe('bốc thăm', () => { it('đều và không mất ai', () => { const c = [0, 0, 0]; for (let i = 0; i < 6000; i++) c[rnd(3)]++; for (const x of c) expect(Math.abs(x - 2000)).toBeLessThan(260); expect(shuffle([1, 2, 3, 4, 5]).sort()).toEqual([1, 2, 3, 4, 5]); }); });

describe('tìm công cụ', () => {
  it.each([['gop pdf', 'gop-pdf'], ['nối file pdf', 'gop-pdf'], ['chia pdf', 'tach-pdf'], ['giảm dung lượng pdf', 'nen-pdf'], ['anh the', 'anh-the'], ['ảnh thẻ', 'anh-the'], ['chuyển word qua pdf', 'word-sang-pdf'], ['tính lương net', 'luong-gross-net'], ['ký tên vào pdf', 'ky-pdf'], ['bảng lương', 'bang-luong'], ['bang cham cong', 'bang-cham-cong'], ['cong van', 'cong-van'], ['đọc số tiền bằng chữ', 'doc-so-tien'], ['xoá phông nền', 'xoa-nen-anh'], ['am lich', 'doi-lich-am-duong'], ['căn cước', 'scan-cccd'], ['vat', 'tinh-vat'], ['mã qr', 'tao-ma-qr'], ['giáp lai', 'dong-dau-giap-lai'], ['đổi font', 'doi-font-chu'], ['lỗi font', 'doi-font-chu'], ['chế độ thai sản', 'che-do-thai-san'], ['giờ thế giới', 'gio-the-gioi'], ['xem file excel', 'xem-excel'], ['trộn thư', 'tron-thu'], ['chụp giấy tờ thành pdf', 'scan-tai-lieu'], ['ghi am', 'ghi-am'], ['chuyen khoan', 'vietqr'], ['hop dong thue nha', 'hop-dong-thue-nha'], ['đơn xin nghỉ việc', 'don-xin-nghi-viec']])('%s', (q, s) => expect(search(q, 3).map((x) => x.href.split('/').pop())).toContain(s));
  it('gõ đúng tên thì đứng đầu', () => { for (const t of TOOLS) expect(search(t.name, 1)[0]?.href, t.name).toBe(`/cong-cu/${t.slug}`); });
  it('gõ theo địa chỉ trang cũng ra đúng', () => { for (const t of [...TOOLS, ...MAU]) expect(search(t.slug.replace(/-/g, ' '), 1)[0]?.href.split('/').pop(), t.slug).toBe(t.slug); });
  it('chữ vô nghĩa thì không ra gì', () => expect(search('qwertyzz')).toEqual([]));
});
describe('danh mục công cụ', () => {
  it('đủ 117, không trùng, nhóm và nghề đều trỏ đúng', () => { expect(TOOLS).toHaveLength(117); expect(new Set(TOOLS.map((t) => t.slug)).size).toBe(117); for (const t of TOOLS) { expect(GROUPS.some((g) => g.id === t.group)).toBe(true); if (t.ext) expect(t.how.length, t.slug).toBeGreaterThan(0); } for (const r of ROLES) for (const [, l] of r.tasks) for (const s of l) expect(TOOL_MAP[s], s).toBeTruthy(); });
  it('thả file nào cũng có gợi ý', () => { for (const e of ['pdf', 'docx', 'xlsx', 'jpg', 'csv', 'xml', 'zip', 'heic']) expect(toolsForExt(e).length, e).toBeGreaterThan(0); });
});

describe('sổ tay', () => {
  const it_ = (id: string, s: string, x: Partial<Item> = {}): Item => ({ id, loai: 'viec', du_lieu: { viec: s }, sua_luc: '2026-12-28T01:00:00Z', ...x });
  it('ghép hai máy: giữ bản sửa sau', () => { const a = [it_('1', 'cũ'), it_('2', 'chỉ máy A')], b = [it_('1', 'mới', { sua_luc: '2026-12-28T02:00:00Z' }), it_('3', 'chỉ máy B')]; expect(merge(a, b).map((x) => x.du_lieu.viec)).toEqual(['mới', 'chỉ máy A', 'chỉ máy B']); expect(merge(b, a).find((x) => x.id === '1')!.du_lieu.viec).toBe('mới'); });
  it('dữ liệu lạ thì loại', () => { expect(goodItem(it_('1', 'a'))).toBe(true); for (const x of [null, {}, { ...it_('1', 'a'), loai: 'khac' }, { ...it_('1', 'a'), sua_luc: 'hôm qua' }, { ...it_('x'.repeat(41), 'a') }]) expect(goodItem(x)).toBe(false); });
  it('việc lặp: ngày 31 qua tháng thiếu rồi về lại 31', () => { expect(nextDue('2027-01-31', '2027-01-31', 'thang', '2027-01-31')).toBe('2027-02-28'); expect(nextDue('2027-01-31', '2027-02-28', 'thang', '2027-02-28')).toBe('2027-03-31'); expect(nextDue('2026-12-01', '2026-12-01', 'tuan', '2026-12-28')).toBe('2026-12-29'); });
  it('chia nhóm hạn', () => { const T = '2026-12-28'; expect([dueGroup('', T), dueGroup('2026-12-27', T), dueGroup(T, T), dueGroup('2027-01-02', T), dueGroup('2027-03-01', T)]).toEqual([4, 0, 1, 2, 3]); expect(when('2026-12-29', T)).toBe('Mai'); expect(when('2026-12-20', T)).toBe('Quá 8 ngày'); });
  it('nhận cột danh bạ', () => { expect(mapContact(['STT', 'Họ và tên', 'SĐT', 'E-mail', 'Công ty', 'Ghi chú'])).toEqual({ ten: 1, sdt: 2, mail: 3, cty: 4, gc: 5 }); expect(mapContact(['Khách hàng', 'Số điện thoại']).ten).toBe(0); expect(mapContact(['Name', 'Phone']).sdt).toBe(1); });
  it('danh bạ cho điện thoại giữ đúng thứ tự tên Việt', () => { const v = vcard([{ ten: 'Nguyễn Văn An', sdt: '0903 123 456', gc: 'A; B, C' }]); expect(v).toContain('N:;Nguyễn Văn An;;;'); expect(v).toContain('TEL;TYPE=CELL:0903123456'); expect(v).toContain('NOTE:A\\; B\\, C'); expect(v).toContain('\r\nEND:VCARD'); });
});
