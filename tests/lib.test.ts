import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseNum, readMoney, readNumber } from '@/lib/number';
import { cleanPhone, deaccent, findPhones, guessEncoding, splitName, tcvnToUni, tidyText, uniToTcvn, uniToVni, vniToUni, sentenceCase, cleanName } from '@/lib/text';
import { lunarToSolar, solarToLunar, canChiYear, canChiDay, jdFromDate } from '@/lib/lunar';
import { addMonths, holidays, workdays, ymd } from '@/lib/dates';
import { grossToNet, hkdTax, minWage, netToGross, pitByBracket, vatRate, baseWage } from '@/lib/law';
import { crc16, parseCCCD, vietQR } from '@/lib/vietqr';
import { parseInvoice } from '@/lib/invoice';

describe('number: cách gõ của người Việt', () => {
  it.each([['12.500.000', 12500000], ['12,5', 12.5], ['1.5', 1.5], ['1.500', 1500], ['0.125', 0.125], ['15tr', 15e6], ['1,2 tỷ', 1.2e9], ['500k', 5e5], ['1,234,567', 1234567], ['1.234,56', 1234.56], ['1,234.56', 1234.56], ['-3.000', -3000], ['250.000 đ', 250000], [' 9% ', 9]])('%s', (a, b) => expect(parseNum(a)).toBeCloseTo(b as number, 6));
  it('rác thì NaN', () => { for (const x of ['', 'abc', '1.2.x', '--5']) expect(parseNum(x)).toBeNaN(); });
  it.each([[0, 'không'], [5, 'năm'], [10, 'mười'], [15, 'mười lăm'], [21, 'hai mươi mốt'], [24, 'hai mươi tư'], [105, 'một trăm lẻ năm'], [1000, 'một nghìn'], [1005, 'một nghìn không trăm lẻ năm'], [1234567, 'một triệu hai trăm ba mươi tư nghìn năm trăm sáu mươi bảy'], [1000000, 'một triệu'], [2000000000, 'hai tỷ'], [1000000001, 'một tỷ không trăm lẻ một'], [12345000, 'mười hai triệu ba trăm bốn mươi lăm nghìn'], [1e12, 'một nghìn tỷ'], [1050000, 'một triệu không trăm năm mươi nghìn']])('đọc %i', (n, s) => expect(readNumber(n)).toBe(s));
  it('viết hoa đầu câu', () => expect(readMoney(150000)).toBe('Một trăm năm mươi nghìn đồng'));
});
describe('text', () => {
  const s = 'Cộng hòa xã hội chủ nghĩa Việt Nam, ưỡn ẹo, kỹ thuật, đường phố, nghỉ, thỉnh thoảng, ý kiến quý vị';
  it('TCVN3 khứ hồi', () => expect(tcvnToUni(uniToTcvn(s.toLowerCase()))).toBe(s.toLowerCase()));
  it('VNI khứ hồi, giữ hoa', () => { expect(vniToUni(uniToVni(s))).toBe(s); expect(vniToUni(uniToVni('ĐỘC LẬP TỰ DO HẠNH PHÚC'))).toBe('ĐỘC LẬP TỰ DO HẠNH PHÚC'); });
  it('mẫu thật', () => { expect(tcvnToUni('Céng hoµ x· héi chñ nghÜa ViÖt Nam')).toBe('Cộng hoà xã hội chủ nghĩa Việt Nam'); expect(vniToUni('Coäng hoøa xaõ hoäi chuû nghóa Vieät Nam')).toBe('Cộng hòa xã hội chủ nghĩa Việt Nam'); });
  it('đoán bảng mã', () => { expect(guessEncoding('Céng hoµ x· héi')).toBe('tcvn3'); expect(guessEncoding('Coäng hoøa xaõ hoäi')).toBe('vni'); expect(guessEncoding('Cộng hòa')).toBe('unicode'); });
  it('bỏ dấu cả chữ tổ hợp', () => { expect(deaccent('Đặng Thị Ưu'.normalize('NFD'))).toBe('Dang Thi Uu'); expect(deaccent('Đường')).toBe('Duong'); });
  it('số điện thoại', () => { expect(cleanPhone('+84 912 345 678')).toBe('0912345678'); expect(cleanPhone('912345678')).toBe('0912345678'); expect(cleanPhone('0912.345.678')).toBe('0912345678'); expect(cleanPhone('12345')).toBe(''); expect(findPhones('gọi 0912 345 678 hoặc +84987654321, mã 123456789012')).toEqual(['0912345678', '0987654321']); });
  it('tên', () => { expect(cleanName('  nguyỄN   văn  an ')).toBe('Nguyễn Văn An'); expect(splitName('trần thị ngọc bích')).toEqual({ ho: 'Trần', dem: 'Thị Ngọc', ten: 'Bích' }); });
  it('dọn câu', () => { expect(tidyText('Xin chào ,anh  .Em cảm ơn !')).toBe('Xin chào, anh. Em cảm ơn!'); expect(tidyText('giá 1.200,5 lúc 10:30 tại a.com')).toBe('giá 1.200,5 lúc 10:30 tại a.com'); expect(sentenceCase('XIN CHÀO. TÔI LÀ AN')).toBe('Xin chào. Tôi là an'); });
});
describe('âm lịch', () => {
  it.each([[6, 2, 2027, 1, 1, 2027], [17, 2, 2026, 1, 1, 2026], [29, 1, 2025, 1, 1, 2025], [10, 2, 2024, 1, 1, 2024], [16, 4, 2027, 10, 3, 2027], [26, 4, 2026, 10, 3, 2026], [25, 9, 2026, 15, 8, 2026], [17, 2, 2007, 1, 1, 2007], [21, 1, 1985, 1, 1, 1985]])('%i/%i/%i', (d, m, y, ld, lm, ly) => { expect(solarToLunar(d, m, y)).toMatchObject({ d: ld, m: lm, y: ly, leap: false }); expect(lunarToSolar(ld, lm, ly)).toEqual([d, m, y]); });
  it('tháng nhuận 6/2025', () => { expect(solarToLunar(25, 7, 2025)).toEqual({ d: 1, m: 6, y: 2025, leap: true }); expect(lunarToSolar(1, 6, 2025, true)).toEqual([25, 7, 2025]); expect(lunarToSolar(1, 5, 2025, true)).toBeNull(); });
  it('khứ hồi 80 năm', () => { for (let y = 1970; y < 2050; y++) for (const [d, m] of [[3, 1], [19, 2], [28, 5], [7, 8], [30, 11], [22, 12]]) { const l = solarToLunar(d, m, y); expect(lunarToSolar(l.d, l.m, l.y, l.leap)).toEqual([d, m, y]); } });
  it('can chi', () => { expect(canChiYear(2027)).toBe('Đinh Mùi'); expect(canChiYear(2026)).toBe('Bính Ngọ'); expect(canChiDay(jdFromDate(1, 1, 2000))).toBe('Mậu Ngọ'); });
});
describe('ngày làm việc', () => {
  it('Tết 2027 nghỉ 4/2 đến 10/2', () => { const h = workdays('2027-02-04', '2027-02-10', 'mon-fri'); expect(h.total).toBe(0); expect(workdays('2027-02-03', '2027-02-03', 'mon-fri').total).toBe(1); expect(workdays('2027-02-11', '2027-02-11', 'mon-fri').total).toBe(1); });
  it('13 ngày lễ từ 2027, 11 ngày trước đó', () => { expect(Object.keys(holidays(2027))).toHaveLength(13); expect(Object.keys(holidays(2026))).toHaveLength(11); });
  it('1/5/2027 là thứ bảy nên nghỉ bù thứ hai 3/5', () => { expect(workdays('2027-05-03', '2027-05-03', 'mon-fri').total).toBe(0); expect(workdays('2027-05-03', '2027-05-03', 'mon-sat').total).toBe(1); });
  it('cộng tháng cuối tháng', () => { expect(addMonths('2027-01-31', 1)).toBe('2027-02-28'); expect(ymd('2020-02-29', '2027-02-28')).toMatchObject({ y: 7, m: 0, d: 0 }); });
});
describe('luật theo ngày', () => {
  it('sang năm mới tự đổi', () => { expect(vatRate('2026-12-31').value).toBe(8); expect(vatRate('2027-01-01').value).toBe(10); expect(minWage(1, '2026-12-31')).toBe(5310000); expect(minWage(1, '2027-01-01')).toBe(5700000); expect(baseWage('2026-06-30')).toBe(2340000); expect(baseWage('2026-07-01')).toBe(2530000); });
  it('ví dụ báo chí: thu nhập tính thuế 21,5 triệu', () => expect(pitByBracket(21.5e6).tax).toBe(1650000));
  it('lương 20 triệu vùng I', () => { const r = grossToNet(20e6, { region: 1, dependents: 0, date: '2026-12-28' }); expect(r.insurance).toBe(2100000); expect(r.taxable).toBe(2400000); expect(r.tax).toBe(120000); expect(r.net).toBe(17780000); });
  it('trần bảo hiểm', () => { const r = grossToNet(200e6, { region: 1, dependents: 0, date: '2027-01-15' }); expect(r.bhxh).toBe(4048000); expect(r.bhyt).toBe(759000); expect(r.bhtn).toBe(1140000); });
  it('net ra gross khứ hồi', () => { for (const n of [5e6, 13.95e6, 17.78e6, 40e6, 88.8e6, 250e6]) { const o = { region: 2 as const, dependents: 2, date: '2027-03-01' }; expect(Math.abs(netToGross(n, o).net - n)).toBeLessThanOrEqual(2); } });
  it('hộ kinh doanh theo ví dụ TAF', () => {
    const a = hkdTax({ revenue: 1.8e9, cost: 1.7e9, sector: 'hang', year: 2026, vatReduced: true }); expect(a.vat).toBeCloseTo(14.4e6); expect(a.options[0].tax).toBeCloseTo(2.8e6);
    const b = hkdTax({ revenue: 2.4e9, cost: 2e9, sector: 'sanxuat', year: 2026, vatReduced: true }); expect(b.vat).toBeCloseTo(57.6e6); expect(b.options[0].tax).toBeCloseTo(14.7e6);
    const c = hkdTax({ revenue: 5e9, cost: 4.6e9, sector: 'hang', year: 2026, vatReduced: true }); expect(c.vat).toBeCloseTo(40e6); expect(c.options).toHaveLength(1); expect(c.options[0].tax).toBeCloseTo(47.6e6);
    expect(hkdTax({ revenue: 1e9, cost: 0, sector: 'hang', year: 2026, vatReduced: true }).exempt).toBe(true); expect(hkdTax({ revenue: 5e9, cost: 4.6e9, sector: 'hang', year: 2027, vatReduced: false }).options).toHaveLength(2);
  });
});
describe('mã QR, hoá đơn', () => {
  it('CRC chuẩn', () => expect(crc16('123456789')).toBe('29B1'));
  it('VietQR', () => { const s = vietQR({ bin: '970436', account: '0011 0012 34567', amount: 150000, note: 'Thanh toán đơn #12' }); expect(s).toContain('0010A000000727'); expect(s).toContain('5406150000'); expect(s).toContain('Thanh toan don 12'); expect(crc16(s.slice(0, -4))).toBe(s.slice(-4)); expect(vietQR({ bin: '970436', account: '1' })).toContain('010211'); });
  it('QR căn cước', () => { expect(parseCCCD('001095012345|012345678|Nguyễn Văn An|20081995|Nam|Số 1, Hà Nội|15042021')).toMatchObject({ ten: 'Nguyễn Văn An', sinh: '20/08/1995', cap: '15/04/2021' }); expect(parseCCCD('https://x')).toBeNull(); });
  const xml = (t: string) => `<HDon><DLHDon Id="1"><TTChung><THDon>Hóa đơn GTGT</THDon><KHMSHDon>1</KHMSHDon><KHHDon>C26TAA</KHHDon><SHDon>12</SHDon><NLap>2026-12-01</NLap><DVTTe>VND</DVTTe></TTChung><NDHDon><NBan><Ten>Công ty A &amp; B</Ten><MST>0101234567</MST><DChi>HN</DChi></NBan><NMua><Ten>Cty C</Ten><MST>0301234567</MST></NMua><DSHHDVu><HHDVu><STT>1</STT><THHDVu>Giấy A4</THHDVu><DVTinh>ram</DVTinh><SLuong>10</SLuong><DGia>70000</DGia><ThTien>700000</ThTien><TSuat>8%</TSuat></HHDVu></DSHHDVu><TToan><TgTCThue>700000</TgTCThue><TgTThue>56000</TgTThue><TgTTTBSo>${t}</TgTTTBSo></TToan></NDHDon></DLHDon><DSCKS><NBan><Signature xmlns="x">a</Signature></NBan></DSCKS></HDon>`;
  it('hoá đơn đúng', () => { const r = parseInvoice(xml('756000')); expect(r.seller.name).toBe('Công ty A & B'); expect(r.items[0]).toMatchObject({ name: 'Giấy A4', qty: 10, amount: 700000 }); expect(r.warnings).toEqual([]); });
  it('hoá đơn lệch tổng', () => expect(parseInvoice(xml('800000')).warnings).toHaveLength(1));
  it('không phải hoá đơn', () => expect(() => parseInvoice('<a/>')).toThrow());
});

describe('phần tải riêng phải cùng phiên bản với thư viện đang cài', () => {
  const ban = (p: string) => (JSON.parse(readFileSync(`node_modules/${p}/package.json`, 'utf8')) as { version: string }).version;
  it('bộ tách nền MediaPipe', () => expect(readFileSync('src/lib/person.ts', 'utf8')).toContain(`const VER = '${ban('@mediapipe/tasks-vision')}'`));
  it('bộ đọc PDF: địa chỉ có số phiên bản', () => { expect(readFileSync('src/lib/pdf.ts', 'utf8')).toContain('/vendor/pdfjs-${m.version}/'); expect(readFileSync('scripts/vendor.mjs', 'utf8')).toContain('pdfjs-${version}'); });
});
