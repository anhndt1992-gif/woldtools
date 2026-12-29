import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseNum, readMoney, readNumber } from '@/lib/number';
import { cleanPhone, deaccent, findPhones, guessEncoding, splitName, tcvnToUni, tidyText, uniToTcvn, uniToVni, vniToUni, sentenceCase, cleanName } from '@/lib/text';
import { lunarToSolar, solarToLunar, canChiYear, canChiDay, jdFromDate } from '@/lib/lunar';
import { addMonths, holidays, workdays, ymd } from '@/lib/dates';
import { grossToNet, hkdTax, minWage, netToGross, pitByBracket, vatRate, baseWage } from '@/lib/law';
import { crc16, parseCCCD, vietQR } from '@/lib/vietqr';
import { parseInvoice } from '@/lib/invoice';

describe('number: cách gõ của người Việt', () => {
  it.each([['12.500.000', 12500000], ['12,5', 12.5], ['1.5', 1.5], ['1.500', 1500], ['0.125', 0.125], ['0,125', 0.125], ['0,5', 0.5], ['1,2345', 1.2345], ['1.234,5', 1234.5], ['15tr', 15e6], ['1,2 tỷ', 1.2e9], ['500k', 5e5], ['1,234,567', 1234567], ['1.234,56', 1234.56], ['1,234.56', 1234.56], ['-3.000', -3000], ['250.000 đ', 250000], [' 9% ', 9]])('%s', (a, b) => expect(parseNum(a)).toBeCloseTo(b as number, 6));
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
  const nhieu = (hang: [number, string, number, number, number][], truoc: number, them = '') => parseInvoice(xml(String(truoc + 56000)).replace(/<HHDVu>.*<\/HHDVu>/, hang.map(([tc, ten, sl, gia, tien], i) => `<HHDVu><TChat>${tc}</TChat><STT>${i + 1}</STT><THHDVu>${ten}</THHDVu><SLuong>${sl || ''}</SLuong><DGia>${gia || ''}</DGia><ThTien>${tien}</ThTien><TSuat>8%</TSuat></HHDVu>`).join('')).replace('<TgTCThue>700000</TgTCThue>', `<TgTCThue>${truoc}</TgTCThue>${them}`));
  it('dòng chiết khấu trừ đi, khuyến mại và ghi chú không cộng', () => { const r = nhieu([[1, 'Máy in', 2, 5e6, 1e7], [3, 'Chiết khấu thương mại 10%', 0, 0, 1e6], [2, 'Tặng chuột', 1, 150000, 150000], [4, 'Theo hợp đồng số 5', 0, 0, 999]], 9e6); expect(r.warnings).toEqual([]); expect(r.items.map((i) => i.kind)).toEqual([1, 3, 2, 4]); });
  it('chiết khấu đã ghi số âm, hoặc ghi ở phần tổng, cũng không báo oan', () => { expect(nhieu([[1, 'Máy in', 2, 5e6, 1e7], [3, 'Chiết khấu', 0, 0, -1e6]], 9e6).warnings).toEqual([]); expect(nhieu([[1, 'Máy in', 2, 5e6, 1e7]], 9e6, '<TTCKTMai>1000000</TTCKTMai>').warnings).toEqual([]); });
  it('hoá đơn điều chỉnh giảm có chiết khấu', () => expect(nhieu([[1, 'Giảm tiền hàng', -2, 5e6, -1e7], [3, 'Giảm chiết khấu', 0, 0, -1e6]], -9e6).warnings).toEqual([]));
  it('có chiết khấu mà tổng sai thật thì vẫn báo', () => { for (const truoc of [1e7, 1.1e7]) expect(nhieu([[1, 'Máy in', 2, 5e6, 1e7], [3, 'Chiết khấu', 0, 0, 1e6]], truoc).warnings).toEqual(['Tổng các dòng hàng khác tổng tiền trước thuế']); expect(nhieu([[1, 'Máy in', 2, 5e6, 1e7], [2, 'Tặng', 1, 5e5, 5e5]], 1.05e7).warnings).toHaveLength(1); });
  it('không phải hoá đơn', () => expect(() => parseInvoice('<a/>')).toThrow());
});

describe('phần tải riêng phải cùng phiên bản với thư viện đang cài', () => {
  const ban = (p: string) => (JSON.parse(readFileSync(`node_modules/${p}/package.json`, 'utf8')) as { version: string }).version;
  it('bộ tách nền MediaPipe', () => expect(readFileSync('src/lib/person.ts', 'utf8')).toContain(`const VER = '${ban('@mediapipe/tasks-vision')}'`));
  it('bộ đọc PDF: địa chỉ có số phiên bản', () => { expect(readFileSync('src/lib/pdf.ts', 'utf8')).toContain('/vendor/pdfjs-${m.version}/'); expect(readFileSync('scripts/vendor.mjs', 'utf8')).toContain('pdfjs-${version}'); });
});

import { goTien, roiTien } from '@/tools/ui';
describe('ô số tiền: gõ từng phím', () => {
  const go = (s: string, tu = '') => [...s].reduce((v, c) => goTien(v, v + c), tu);
  it.each([['12.5tr', '12.5tr', 12.5e6], ['1.25 tỷ', '1.25 tỷ', 1.25e9], ['1.5k', '1.5k', 1500], ['12500000', '12.500.000', 12.5e6], ['12.500.000', '12.500.000', 12.5e6], ['12.5000', '125.000', 125000], ['1250,5', '1.250,5', 1250.5], ['0012', '12', 12], ['-1500', '-1.500', -1500]])('%s', (a, thay, so) => { expect(go(a)).toBe(thay); expect(parseNum(go(a))).toBeCloseTo(so, 3); });
  it('rời ô thì ghi đủ số', () => { expect(roiTien('12.5tr')).toBe('12.500.000'); expect(roiTien('12.5')).toBe('12,5'); expect(roiTien('12.')).toBe('12'); expect(roiTien('12.500')).toBe('12.500'); expect(roiTien('abc')).toBe('abc'); });
  it('xoá lùi vẫn chấm lại hàng nghìn, dấu chấm vừa gõ xoá được', () => { expect(goTien('12.345', '12.34')).toBe('1.234'); expect(goTien('1.234', '1.23')).toBe('123'); expect(goTien('12.5', '12.')).toBe('12.'); expect(goTien('12.', '12')).toBe('12'); });
});

describe('chép trang PDF: trang đã bỏ, đã che không được nằm ngầm trong file ra', () => {
  /** Năm trang nối chằng chịt với nhau: liên kết, mục lục, ô biểu mẫu nhiều cấp, luồng đọc, kho ảnh dùng chung */
  async function mau() {
    const { PDFDocument, PDFName: N, PDFString, StandardFonts } = await import('@cantoo/pdf-lib'), d = await PDFDocument.create(), f = await d.embedFont(StandardFonts.Helvetica), c = d.context, T = (s: string) => PDFString.of(s);
    const ps = [0, 1, 2, 3, 4].map((i) => { const p = d.addPage([400, 600]); p.drawText(`TRANG${i + 1}CHU`, { x: 40, y: 500, font: f }); return p; }); await d.flush();
    // Kho chung cho mọi trang như máy scan hay ghi: mỗi trang gọi một hình, hình của trang 2 mượn font của kho chung
    const kho = c.obj({ Font: ps[0].node.Resources()!.get(N.of('Font'))!, XObject: {} }), hinh = kho.lookup(N.of('XObject')) as import('@cantoo/pdf-lib').PDFDict, chu = (kho.lookup(N.of('Font')) as import('@cantoo/pdf-lib').PDFDict).keys()[0].asString();
    ps.forEach((p, i) => { hinh.set(N.of(`Hinh${i + 1}`), c.register(c.flateStream(`BT ${chu} 9 Tf (HINH${i + 1}SCAN) Tj ET`, { Type: 'XObject', Subtype: 'Form', BBox: [0, 0, 400, 600] }))); p.node.addContentStream(c.register(c.flateStream(`/Hinh${i + 1} Do`))); });
    ps.forEach((p, i) => { if (i) for (const k of (p.node.Resources()!.lookup(N.of('Font')) as import('@cantoo/pdf-lib').PDFDict).entries()) (kho.lookup(N.of('Font')) as import('@cantoo/pdf-lib').PDFDict).set(...k); }); const khoRef = c.register(kho); ps.forEach((p) => p.node.set(N.of('Resources'), khoRef));
    const an = ps.map(() => [] as import('@cantoo/pdf-lib').PDFRef[]), ghi = (i: number, o: Record<string, unknown>) => { const r = c.register(c.obj({ Type: 'Annot', Rect: [10, 10, 60, 30], P: ps[i].ref, ...o } as never)); an[i].push(r); return r; };
    ps.forEach((_, i) => ps.forEach((q, j) => { if (j % 2) ghi(i, { Subtype: 'Link', Dest: [q.ref, 'XYZ', 0, 100 + j, null] }); else ghi(i, { Subtype: 'Link', A: { S: 'GoTo', D: [q.ref, 'Fit'], Next: { S: 'GoTo', D: [ps[4].ref, 'Fit'] } } }); }));
    ghi(0, { Subtype: 'Link', Dest: T('chuong4') }); ghi(0, { Subtype: 'Link', A: { S: 'URI', URI: T('https://vi-du.vn') }, AA: { D: { S: 'GoTo', D: [ps[2].ref, 'Fit'] } } });
    const nx = ghi(1, { Subtype: 'Text', Contents: T('NHANXET2') }), pop = ghi(1, { Subtype: 'Popup', Parent: nx }); (c.lookup(nx) as import('@cantoo/pdf-lib').PDFDict).set(N.of('Popup'), pop); ghi(0, { Subtype: 'Text', Contents: T('NHANXET1'), IRT: nx });
    d.catalog.set(N.of('Names'), c.obj({ Dests: { Kids: [{ Names: [T('chuong4'), { D: [ps[3].ref, 'Fit'] }] }] } }));
    // Biểu mẫu ba cấp: to > khai > ô. Loại ô và cỡ chữ ghi ở cấp trên cùng, một ô có mặt ở hai trang
    const goc = c.nextRef(), khai = c.nextRef(), hai = c.nextRef(), o = ps.map((_, i) => ghi(i, { Subtype: 'Widget', Parent: khai, T: T(`o${i + 1}`), V: T(`GIATRI${i + 1}`) })), h1 = ghi(0, { Subtype: 'Widget', Parent: hai }), h3 = ghi(2, { Subtype: 'Widget', Parent: hai });
    c.assign(goc, c.obj({ T: T('to'), FT: 'Tx', DA: T('/Helv 9 Tf'), Kids: [khai, hai] })); c.assign(khai, c.obj({ T: T('khai'), Parent: goc, Ff: 2, Kids: o })); c.assign(hai, c.obj({ T: T('chung'), Parent: goc, V: T('GIATRICHUNG'), Kids: [h1, h3] })); d.catalog.set(N.of('AcroForm'), c.obj({ Fields: [goc] }));
    ghi(0, { Subtype: 'Widget', FT: 'Btn', T: T('gui'), Ff: 65536, A: { S: 'SubmitForm', Fields: o } }); ghi(0, { Subtype: 'Screen', A: { S: 'Hide', T: o } });
    ps.forEach((p, i) => { p.node.set(N.of('Annots'), c.obj(an[i])); p.node.set(N.of('AA'), c.obj({ O: { S: 'GoTo', D: [ps[(i + 1) % 5].ref, 'Fit'] } })); p.node.set(N.of('PieceInfo'), c.obj({ App: { Private: ps.map((q) => q.ref) } })); p.node.set(N.of('SeparationInfo'), c.obj({ Pages: ps.map((q) => q.ref) })); });
    const day = ps.map(() => c.nextRef()); day.forEach((r, i) => { c.assign(r, c.obj({ Type: 'Bead', P: ps[i].ref, N: day[(i + 1) % 5], V: day[(i + 4) % 5] })); ps[i].node.set(N.of('B'), c.obj([r])); });
    const ml = c.nextRef(), m = ps.map(() => c.nextRef()); m.forEach((r, i) => c.assign(r, c.obj({ Title: T(`MUCLUC${i + 1}`), Parent: i === 2 ? m[1] : ml, Dest: [ps[i].ref, 'Fit'], ...(i === 1 ? { First: m[2], Last: m[2], Count: 1 } : {}), ...(i !== 2 && i < 4 ? { Next: m[i === 1 ? 3 : i + 1] } : {}) } as never))); c.assign(ml, c.obj({ Type: 'Outlines', First: m[0], Last: m[4], Count: 5 })); d.catalog.set(N.of('Outlines'), ml);
    return PDFDocument.load(await d.save());
  }
  /** Mở file, duyệt mọi đối tượng, giải nén mọi luồng: trả về toàn bộ chữ tìm được và số trang ngầm */
  async function soi(b: Uint8Array) {
    const { PDFDocument, PDFPageLeaf, PDFDict, PDFRawStream, PDFName: N, decodePDFRawStream } = await import('@cantoo/pdf-lib'), d = await PDFDocument.load(b), hex = (s: string) => s.replace(/<([\da-fA-F\s]+)>/g, (_, h) => { const y = Buffer.from(h.replace(/\s/g, ''), 'hex'); return `${y.toString('latin1')} ${y.toString('latin1').replace(/\0/g, '')} `; }); let chu = '', trang = 0, hong = 0;
    for (const [, o] of d.context.enumerateIndirectObjects()) { if (o instanceof PDFPageLeaf || (o instanceof PDFDict && o.get(N.of('Type')) === N.of('Page'))) trang++; if (o instanceof PDFRawStream) { chu += hex(o.dict.toString()); try { chu += hex(Buffer.from(decodePDFRawStream(o).decode()).toString('latin1')); } catch { hong++; } } else chu += hex(o.toString()); }
    return { chu, d, hong, ngam: trang - d.getPageCount(), co: (...x: string[]) => x.filter((y) => chu.includes(y)), dich: (i: number) => (d.getPage(i).node.Annots()?.asArray() ?? []).flatMap((r) => { const a = d.context.lookup(r) as import('@cantoo/pdf-lib').PDFDict, t = a.lookup(N.of('Dest')) ?? (a.lookup(N.of('A')) as import('@cantoo/pdf-lib').PDFDict | undefined)?.lookup(N.of('D')); return a.get(N.of('Subtype')) === N.of('Link') && t ? [d.getPages().findIndex((p) => p.ref === (t as import('@cantoo/pdf-lib').PDFArray).get(0))] : []; }) };
  }
  const cua = (...n: number[]) => n.flatMap((i) => [`TRANG${i}CHU`, `HINH${i}SCAN`, `GIATRI${i}`, `MUCLUC${i}`]);
  const chep = async (idx: number[], toc = false) => { const { PDFDocument } = await import('@cantoo/pdf-lib'), { takePages } = await import('@/lib/pdf'), d = await PDFDocument.create(); for (const p of await takePages(d, await mau(), idx, { toc })) d.addPage(p); return soi(await d.save()); };
  beforeAll(async () => { await import('@/lib/pdf'); await mau(); }, 60000); // nạp thư viện PDF lần đầu tốn vài giây khi máy bận, không tính vào phép thử đầu
  it('bộ dò bắt được chỗ rò của copyPages gốc', async () => { const { PDFDocument } = await import('@cantoo/pdf-lib'), d = await PDFDocument.create(); (await d.copyPages(await mau(), [0])).forEach((p) => d.addPage(p)); const r = await soi(await d.save()); expect(r.ngam).toBeGreaterThan(0); expect(r.co('TRANG2CHU', 'HINH3SCAN', 'GIATRI4')).toHaveLength(3); });
  it.each([[[0]], [[1]], [[2]], [[0, 2]], [[4, 1]]])('lấy trang %j', async (idx) => {
    const r = await chep(idx, true), con = idx.map((i) => i + 1), bo = [1, 2, 3, 4, 5].filter((i) => !con.includes(i)); expect(r.hong).toBe(0); expect(r.ngam).toBe(0); expect(r.co(...cua(...bo))).toEqual([]); expect(r.co(...cua(...con))).toEqual(cua(...con)); expect(r.co('NHANXET2')).toHaveLength(idx.includes(1) ? 1 : 0); expect(r.co('GIATRICHUNG')).toHaveLength(idx.includes(0) || idx.includes(2) ? 1 : 0);
    idx.forEach((_, i) => expect(r.dich(i)).toEqual([...idx.keys()].sort((a, b) => idx[a] - idx[b])));
  });
  it('chép đủ trang: không trang ngầm, liên kết và mục lục đúng chỗ', async () => { const r = await chep([0, 1, 2, 3, 4], true); expect(r.ngam).toBe(0); expect(r.co(...cua(1, 2, 3, 4, 5))).toHaveLength(20); expect(r.dich(0)).toEqual([0, 1, 2, 3, 4, 3]); for (const i of [1, 2, 3, 4]) expect(r.dich(i)).toEqual([0, 1, 2, 3, 4]); });
  it('ô biểu mẫu giữ loại, cỡ chữ, tên đầy đủ sau khi rời cấp trên', async () => { const { PDFName: N } = await import('@cantoo/pdf-lib'), r = await chep([0]), o = r.d.getPage(0).node.Annots()!.asArray().map((x) => r.d.context.lookup(x) as import('@cantoo/pdf-lib').PDFDict).filter((x) => x.get(N.of('Subtype')) === N.of('Widget')); expect(o.map((x) => (x.lookup(N.of('T')) as import('@cantoo/pdf-lib').PDFHexString).decodeText())).toEqual(['to.khai.o1', 'to.chung', 'gui']); expect(o.slice(0, 2).every((x) => x.get(N.of('FT')) === N.of('Tx') && x.has(N.of('DA')) && !x.has(N.of('Parent')))).toBe(true); expect(String(o[0].get(N.of('Ff')))).toBe('2'); });
  it('che trang 2: chữ cũ mất hẳn, liên kết tới trang 2 dẫn vào trang đã che', async () => {
    const { PDFDocument } = await import('@cantoo/pdf-lib'), { takePages } = await import('@/lib/pdf'), d = await PDFDocument.create(), moi = d.addPage([400, 600]); moi.drawText('DACHE'); const keep = [0, 2, 3, 4]; (await takePages(d, await mau(), keep, { stand: new Map([[1, moi]]) })).forEach((p, j) => d.insertPage(keep[j], p));
    const r = await soi(await d.save()); expect(r.ngam).toBe(0); expect(r.co(...cua(2), 'NHANXET2', 'MUCLUC1')).toEqual([]); expect(r.co('TRANG1CHU', 'HINH1SCAN', 'TRANG5CHU')).toHaveLength(3); expect(r.dich(0)).toEqual([0, 1, 2, 3, 4, 3]); expect(r.d.getPages().map((p) => r.d.context.lookup(p.ref) === p.node)).toEqual(Array(5).fill(true));
  });
  it('gộp hai file: liên kết của file nào về đúng file đó, mục lục nối tiếp nhau', async () => {
    const { PDFDocument, PDFName: N, PDFDict } = await import('@cantoo/pdf-lib'), { takePages } = await import('@/lib/pdf'), d = await PDFDocument.create(); for (let k = 0; k < 2; k++) for (const p of await takePages(d, await mau(), [0, 1, 2, 3, 4], { toc: true })) d.addPage(p); const r = await soi(await d.save()); expect(r.ngam).toBe(0); expect(r.dich(0)).toEqual([0, 1, 2, 3, 4, 3]); expect(r.dich(7)).toEqual([5, 6, 7, 8, 9]);
    const muc: string[] = [], di = (p: import('@cantoo/pdf-lib').PDFDict, s: string) => { for (let x = p.lookup(N.of('First')); x instanceof PDFDict; x = x.lookup(N.of('Next'))) { muc.push(`${s}${(x.lookup(N.of('Title')) as import('@cantoo/pdf-lib').PDFString).decodeText()}>${r.d.getPages().findIndex((q) => q.ref === ((x as import('@cantoo/pdf-lib').PDFDict).lookup(N.of('Dest')) as import('@cantoo/pdf-lib').PDFArray).get(0)) + 1}`); di(x, `${s}-`); } }, root = r.d.catalog.lookup(N.of('Outlines')) as import('@cantoo/pdf-lib').PDFDict; di(root, '');
    expect(muc).toEqual([1, 6].flatMap((k) => [`MUCLUC1>${k}`, `MUCLUC2>${k + 1}`, `-MUCLUC3>${k + 2}`, `MUCLUC4>${k + 3}`, `MUCLUC5>${k + 4}`])); expect(String(root.get(N.of('Count')))).toBe('10');
  });
  it('bỏ trang của mục cha thì mục con lên thay, không giữ tên mục đã bỏ', async () => { const r = await chep([2, 3], true); expect(r.co('MUCLUC1', 'MUCLUC2', 'MUCLUC3', 'MUCLUC4', 'MUCLUC5')).toEqual(['MUCLUC3', 'MUCLUC4']); });
  it('ghép nhiều trang lên một tờ: không trang ngầm, không ghi chú ẩn', async () => { const { PDFDocument } = await import('@cantoo/pdf-lib'), { embedAll } = await import('@/lib/pdf'), d = await PDFDocument.create(), es = await embedAll(d, (await mau()).getPages()); es.forEach((e) => d.addPage([400, 600]).drawPage(e)); const r = await soi(await d.save()); expect(r.ngam).toBe(0); expect(r.co('TRANG1CHU', 'HINH1SCAN', 'TRANG5CHU')).toHaveLength(3); expect(r.co('GIATRI1', 'NHANXET1', 'MUCLUC1')).toEqual([]); });
});
describe('ghi số trang, đặt tên file', () => {
  it.each([['1 - 3', [0, 1, 2]], ['2- 5', [1, 2, 3, 4]], ['1–3', [0, 1, 2]], ['1 đến 3', [0, 1, 2]], ['trang 1 tới trang 3', [0, 1, 2]], ['từ 2 đến hết', [1, 2, 3, 4, 5]], ['2 -5, 7'.replace('7', '6'), [1, 2, 3, 4, 5]], ['1 và 4', [0, 3]], ['1 3;5', [0, 2, 4]], ['4 -', [3, 4, 5]], ['Tất cả', [0, 1, 2, 3, 4, 5]]])('%s', async (s, r) => expect((await import('@/lib/pdf')).parsePages(s, 6)).toEqual(r));
  it('số trang sai thì chỉ đúng số sai', async () => { const { parsePages } = await import('@/lib/pdf'); expect(() => parsePages('0-3', 6)).toThrow('không có trang 0'); expect(() => parsePages('2 - 9', 6)).toThrow('không có trang 9'); expect(() => parsePages('1.3', 6)).toThrow('Không hiểu "1.3"'); });
  it('tên dài giữ đuôi và số trang, không trùng nhau trong ZIP', async () => {
    const { safeName, uniqueNames } = await import('@/lib/file'), dai = 'Quyết định phê duyệt kế hoạch lựa chọn nhà thầu '.repeat(5), l = [...Array(12).keys()].map((i) => safeName(`${dai}-trang-${i + 1}.pdf`)); expect(new Set(l).size).toBe(12); l.forEach((n, i) => { expect(n.length).toBeLessThanOrEqual(150); expect(n.endsWith(`-trang-${i + 1}.pdf`)).toBe(true); }); expect(safeName('a/b: c.pdf')).toBe('a-b- c.pdf'); expect(safeName(' ')).toBe('file');
    expect(uniqueNames(['a.pdf', 'A.pdf', 'a (2).pdf', 'ho.so/x', 'ho.so/x'].map((name) => ({ name }))).map((x) => x.name)).toEqual(['a.pdf', 'A (2).pdf', 'a (2) (2).pdf', 'ho.so/x', 'ho.so/x (2)']);
  });
  it('bỏ được cờ xoay trong ảnh JPG khi cần', async () => { const { readExif, stripMeta } = await import('@/lib/exif'), j = new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0, 34, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0, 0, 0, 0, 0xff, 0xda, 1, 2, 3, 0xff, 0xd9]); expect(readExif(stripMeta(j)!).orient).toBe(6); expect(readExif(stripMeta(j, false)!).orient).toBeUndefined(); expect([...stripMeta(j, false)!.slice(-4)]).toEqual([2, 3, 0xff, 0xd9]); });
});
