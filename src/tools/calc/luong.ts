import { addDays, addMonths, diffDays, isISO, today, vn, workdays, ymd, type WorkWeek } from '@/lib/dates';
import { HKD, HKD_SECTORS, INS, JOB_LOSS_MIN, LATE_TAX, LAW_FROM, LEAVE_MONTH, PIT, SECOND_CHILD, baseWage, baseWageSrc, grossToNet, hkdTax, insuranceCap, maternityLeave, minWage, minWageSrc, netToGross, pitByBracket, pitRule, vatRate, type Region } from '@/lib/law';
import { fmt, money, pct, readMoney } from '@/lib/number';
import { WEEK } from './thoigian';
import type { Calc, Row } from './types';

const REGION: [string, string][] = [['1', 'Vùng I (nội thành Hà Nội, TP.HCM, Hải Phòng...)'], ['2', 'Vùng II'], ['3', 'Vùng III'], ['4', 'Vùng IV']];
const d0 = () => today();
/** Ngày trước mốc số liệu đầu tiên thì báo, không tính bằng mức của mốc sau */
const early = (d: string) => (d < LAW_FROM ? `Công cụ có số liệu từ ${vn(LAW_FROM)}. Chọn từ ngày này trở đi.` : '');

export const luong: Record<string, Calc> = {
  'luong-gross-net': {
    src: `${PIT.map((p) => p.src).join('; ')}; ${INS.src}`,
    fields: [
      { id: 'dir', label: 'Tính theo chiều', type: 'select', def: 'gn', options: [['gn', 'Gross ra Net (lương thoả thuận ra thực nhận)'], ['ng', 'Net ra Gross (thực nhận ra lương thoả thuận)']] },
      { id: 'amount', label: 'Mức lương tháng', type: 'money', def: '20.000.000' },
      { id: 'dep', label: 'Số người phụ thuộc', type: 'number', def: '0', unit: 'người' },
      { id: 'region', label: 'Nơi làm việc', type: 'select', def: '1', options: REGION },
      { id: 'mode', label: 'Lương đóng bảo hiểm', type: 'select', def: 'full', options: [['full', 'Đóng trên toàn bộ lương'], ['other', 'Đóng trên mức khác']] },
      { id: 'base', label: 'Mức lương đóng bảo hiểm', type: 'money', def: '6.000.000', show: (v) => v.mode === 'other' },
      { id: 'free', label: 'Phụ cấp không chịu thuế', type: 'money', def: '', optional: true, hint: 'Ví dụ tiền ăn giữa ca, làm thêm giờ. Để trống nếu không có.' },
      { id: 'date', label: 'Ngày trả lương', type: 'date', def: 'today', hint: 'Thuế và bảo hiểm tính theo quy định của ngày này. Từ năm 2026 dùng biểu thuế và mức giảm trừ mới.' },
    ],
    compute(v) {
      if (!(v.amount > 0)) return 'Nhập mức lương lớn hơn 0.';
      if (!isISO(v.date)) return 'Chọn ngày cần tính.';
      if (early(v.date)) return early(v.date);
      const o = { region: +v.region as Region, dependents: Math.max(0, Math.floor(v.dep || 0)), date: v.date, insuranceBase: v.mode === 'other' ? v.base : undefined, taxFree: v.free || 0 };
      const r = v.dir === 'gn' ? grossToNet(v.amount, o) : netToGross(v.amount, o);
      const rows: Row[] = [
        { label: 'Lương gross', value: money(r.gross), strong: true },
        { label: 'BHXH 8%', value: `−${money(r.bhxh)}`, sub: true }, { label: 'BHYT 1,5%', value: `−${money(r.bhyt)}`, sub: true }, { label: 'BHTN 1%', value: `−${money(r.bhtn)}`, sub: true },
        { label: 'Giảm trừ gia cảnh', value: money(r.deduct) }, { label: 'Thu nhập tính thuế', value: money(r.taxable) },
        { label: 'Thuế TNCN', value: r.tax ? `−${money(r.tax)}` : '0 đ', sub: true }, { label: 'Lương net', value: money(r.net), strong: true },
        { label: 'Công ty đóng thêm BHXH 17,5%', value: money(r.cBhxh), sub: true }, { label: 'Công ty đóng thêm BHYT 3%', value: money(r.cBhyt), sub: true },
        { label: 'Công ty đóng thêm BHTN 1%', value: money(r.cBhtn), sub: true }, { label: 'Kinh phí công đoàn 2%', value: money(r.union), sub: true },
        { label: 'Tổng chi phí công ty trả', value: money(r.companyCost), strong: true },
      ];
      const min = minWage(o.region, v.date);
      const warn = r.insuranceBase < min ? ` Lương đóng bảo hiểm đang thấp hơn lương tối thiểu vùng (${money(min)}).` : '';
      return {
        main: v.dir === 'gn' ? { label: 'Lương thực nhận', value: money(r.net) } : { label: 'Lương gross cần thoả thuận', value: money(r.gross) }, rows,
        table: { head: ['Bậc thuế', 'Thuế suất', 'Phần thu nhập', 'Tiền thuế'], file: 'bac-thue', rows: r.brackets.filter((b) => b.part > 0).map((b, i) => [`Bậc ${i + 1}`, pct(b.rate), money(b.part), money(b.tax)]) },
        note: `Thuế theo ${pitRule(v.date).src}. Trần đóng BHXH, BHYT: ${money(insuranceCap(v.date))} (${baseWageSrc(v.date)}). Lương tối thiểu vùng theo ${minWageSrc(v.date)}.${warn}`,
      };
    },
  },
  'quyet-toan-thue-tncn': {
    src: PIT.map((p) => p.src).join('; '),
    fields: [
      { id: 'year', label: 'Năm quyết toán', type: 'select', def: '2026', options: [['2026', 'Từ năm 2026'], ['2025', 'Từ năm 2020 đến 2025']] },
      { id: 'income', label: 'Tổng thu nhập chịu thuế cả năm', type: 'money', def: '360.000.000', hint: 'Lương, thưởng, phụ cấp chịu thuế, trước khi trừ bảo hiểm.' },
      { id: 'ins', label: 'Bảo hiểm bắt buộc đã đóng cả năm', type: 'money', def: '37.800.000' },
      { id: 'dep', label: 'Tổng số tháng giảm trừ người phụ thuộc', type: 'number', def: '12', unit: 'tháng', hint: 'Hai con, mỗi con 12 tháng thì nhập 24.' },
      { id: 'other', label: 'Từ thiện, hưu trí tự nguyện, khoản giảm trừ khác', type: 'money', def: '', optional: true },
      { id: 'paid', label: 'Thuế đã tạm nộp trong năm', type: 'money', def: '10.000.000', optional: true },
    ],
    compute(v) {
      if (!(v.income > 0)) return 'Nhập tổng thu nhập cả năm.';
      const rule = pitRule(`${v.year}-12-31`), deduct = rule.value.self * 12 + rule.value.dependent * (v.dep || 0);
      const taxable = Math.max(0, v.income - (v.ins || 0) - (v.other || 0) - deduct), p = pitByBracket(taxable, 12, rule.value.brackets), diff = p.tax - (v.paid || 0);
      return {
        main: { label: diff > 0 ? 'Phải nộp thêm' : diff < 0 ? 'Được hoàn hoặc bù trừ' : 'Đã nộp đủ', value: money(Math.abs(diff)) },
        rows: [{ label: 'Giảm trừ gia cảnh cả năm', value: money(deduct) }, { label: 'Thu nhập tính thuế', value: money(taxable) }, { label: 'Thuế cả năm', value: money(p.tax), strong: true }, { label: 'Đã tạm nộp', value: money(v.paid || 0) }],
        table: { head: ['Bậc', 'Thuế suất', 'Phần thu nhập cả năm', 'Tiền thuế'], file: 'quyet-toan-thue', rows: p.rows.filter((b) => b.part > 0).map((b, i) => [`Bậc ${i + 1}`, pct(b.rate), money(b.part), money(b.tax)]) },
        note: `Biểu ${rule.value.brackets.length} bậc, giảm trừ ${money(rule.value.self)}/tháng cho bản thân và ${money(rule.value.dependent)}/tháng cho mỗi người phụ thuộc, theo ${rule.src}.`,
      };
    },
  },
  'thue-ho-kinh-doanh': {
    src: HKD.src,
    fields: [
      { id: 'year', label: 'Năm tính thuế', type: 'select', def: '2026', options: [['2026', '2026'], ['2027', '2027']] },
      { id: 'sector', label: 'Ngành', type: 'select', def: 'hang', options: Object.entries(HKD_SECTORS).map(([k, s]) => [k, s.name]) },
      { id: 'rev', label: 'Doanh thu cả năm', type: 'money', def: '1.800.000.000', hint: 'Cộng mọi kênh: cửa hàng, sàn, mạng xã hội.' },
      { id: 'cost', label: 'Chi phí có hoá đơn, chứng từ', type: 'money', def: '1.600.000.000', show: (v) => v.sector !== 'chothue' },
      { id: 'cut', label: 'Hàng thuộc diện giảm 20% thuế GTGT (chỉ năm 2026)', type: 'check', def: '1', show: (v) => v.year === '2026' && v.sector !== 'chothue' },
    ],
    compute(v) {
      if (!(v.rev >= 0)) return 'Nhập doanh thu cả năm.';
      const r = hkdTax({ revenue: v.rev, cost: v.cost || 0, sector: v.sector, year: +v.year, vatReduced: !!v.cut && v.sector !== 'chothue' });
      if (r.exempt) return { main: { label: 'Thuế phải nộp', value: '0 đ' }, note: `Doanh thu từ 1 tỷ đồng/năm trở xuống không phải nộp thuế GTGT, TNCN, nhưng vẫn phải thông báo doanh thu với cơ quan thuế${v.year === '2026' ? ', chậm nhất 31/01/2027' : ''}.` };
      const best = r.options.reduce((a, b) => (b.tax < a.tax ? b : a));
      return {
        main: { label: 'Tổng thuế cả năm', value: money(r.vat + best.tax) },
        rows: [{ label: 'Thuế GTGT', value: money(r.vat), strong: true }, ...r.options.map((o) => ({ label: `TNCN ${o.name.toLowerCase()}: ${o.how}${r.cut ? `, giảm ${r.cut}%` : ''}`, value: money(o.tax), strong: o === best && r.options.length > 1 }))],
        note: r.options.length > 1 ? `Cách có lợi hơn: ${best.name.toLowerCase()}. Muốn tính theo thu nhập phải có đủ hoá đơn, chứng từ chi phí.` : 'Mức doanh thu này chỉ có một cách tính thuế TNCN.',
      };
    },
  },
  'tinh-vat': {
    src: 'Luật Thuế GTGT 48/2024/QH15; Nghị quyết 204/2025/QH15',
    fields: [
      { id: 'dir', label: 'Số tiền đang có', type: 'select', def: 'before', options: [['before', 'Chưa gồm thuế'], ['after', 'Đã gồm thuế']] },
      { id: 'amount', label: 'Số tiền', type: 'money', def: '10.000.000' },
      { id: 'rate', label: 'Thuế suất', type: 'select', def: 'auto', options: [['auto', 'Phổ thông, theo ngày lập hoá đơn'], ['10', '10%'], ['8', '8%'], ['5', '5%'], ['0', '0%']] },
      { id: 'date', label: 'Ngày lập hoá đơn', type: 'date', def: 'today', show: (v) => v.rate === 'auto' },
    ],
    compute(v) {
      if (!(v.amount > 0)) return 'Nhập số tiền lớn hơn 0.';
      if (v.rate === 'auto' && !isISO(v.date)) return 'Chọn ngày lập hoá đơn.';
      if (v.rate === 'auto' && early(v.date)) return early(v.date);
      const auto = vatRate(v.date), rate = v.rate === 'auto' ? auto.value : +v.rate;
      const before = v.dir === 'before' ? v.amount : v.amount / (1 + rate / 100), tax = Math.round((before * rate) / 100), total = Math.round(before + tax);
      return {
        main: v.dir === 'before' ? { label: 'Tổng thanh toán', value: money(total) } : { label: 'Tiền trước thuế', value: money(before) },
        rows: [{ label: 'Tiền trước thuế', value: money(before) }, { label: `Thuế GTGT ${rate}%`, value: money(tax) }, { label: 'Tổng thanh toán', value: money(v.dir === 'before' ? total : v.amount), strong: true }],
        words: readMoney(Math.round(v.dir === 'before' ? total : before)), note: v.rate === 'auto' ? `Ngày ${vn(v.date)}: ${rate}%. ${auto.src}. Một số hàng như viễn thông, tài chính, bất động sản, kim loại không được giảm về 8%.` : undefined,
      };
    },
  },
  'luong-ngay-cong': {
    fields: [
      { id: 'salary', label: 'Lương tháng', type: 'money', def: '12.000.000' },
      { id: 'allow', label: 'Phụ cấp cố định', type: 'money', def: '1.000.000', optional: true },
      { id: 'std', label: 'Công chuẩn trong tháng', type: 'number', def: '26', unit: 'ngày' },
      { id: 'work', label: 'Ngày công thực tế', type: 'number', def: '24', unit: 'ngày', hint: 'Gồm cả ngày lễ và phép hưởng lương.' },
      { id: 'prorate', label: 'Phụ cấp cũng tính theo ngày công', type: 'check', def: '' },
    ],
    compute(v) {
      if (!(v.std > 0)) return 'Công chuẩn phải lớn hơn 0.';
      const day = v.salary / v.std, main = day * v.work, al = v.prorate ? ((v.allow || 0) / v.std) * v.work : v.allow || 0;
      return { main: { label: 'Lương tháng này', value: money(main + al) }, rows: [{ label: 'Lương một ngày', value: money(day) }, { label: 'Lương một giờ (8 giờ/ngày)', value: money(day / 8) }, { label: `Lương ${fmt(v.work, 2)} ngày công`, value: money(main) }, { label: 'Phụ cấp', value: money(al) }], note: 'Chưa trừ bảo hiểm và thuế. Dùng công cụ Gross sang Net để tính thực nhận.' };
    },
  },
  'tien-tang-ca': {
    src: 'Bộ luật Lao động 2019, Điều 98; Nghị định 145/2020/NĐ-CP',
    fields: [
      { id: 'salary', label: 'Lương tháng tính tăng ca', type: 'money', def: '10.400.000' }, { id: 'std', label: 'Số giờ công chuẩn trong tháng', type: 'number', def: '208', unit: 'giờ' },
      { id: 'a', label: 'Ngày thường, ban ngày (150%)', type: 'number', def: '10', unit: 'giờ', optional: true }, { id: 'b', label: 'Ngày nghỉ tuần, ban ngày (200%)', type: 'number', def: '8', unit: 'giờ', optional: true },
      { id: 'c', label: 'Lễ, Tết, ban ngày (300%)', type: 'number', def: '', unit: 'giờ', optional: true }, { id: 'n', label: 'Ngày thường, ban đêm (200%)', type: 'number', def: '', unit: 'giờ', optional: true, hint: 'Ban đêm tính từ 22 giờ đến 6 giờ.' },
      { id: 'n2', label: 'Ngày thường, ban đêm sau khi đã tăng ca ban ngày (210%)', type: 'number', def: '', unit: 'giờ', optional: true },
      { id: 'bn', label: 'Ngày nghỉ tuần, ban đêm (270%)', type: 'number', def: '', unit: 'giờ', optional: true }, { id: 'cn', label: 'Lễ, Tết, ban đêm (390%)', type: 'number', def: '', unit: 'giờ', optional: true },
    ],
    compute(v) {
      if (!(v.std > 0) || !(v.salary > 0)) return 'Nhập lương và số giờ công chuẩn.';
      const h = v.salary / v.std, kinds: [string, string, number][] = [['a', 'Ngày thường', 150], ['b', 'Ngày nghỉ tuần', 200], ['c', 'Lễ, Tết', 300], ['n', 'Đêm ngày thường', 200], ['n2', 'Đêm sau tăng ca ngày', 210], ['bn', 'Đêm ngày nghỉ tuần', 270], ['cn', 'Đêm lễ, Tết', 390]];
      const used = kinds.filter(([k]) => v[k] > 0), sum = used.reduce((s, [k, , p]) => s + (h * v[k] * p) / 100, 0);
      return { main: { label: 'Tiền tăng ca', value: money(sum) }, rows: [{ label: 'Lương một giờ', value: money(h) }, ...used.map(([k, n, p]) => ({ label: `${n}: ${fmt(v[k], 2)} giờ × ${p}%`, value: money((h * v[k] * p) / 100) }))], note: 'Lễ, Tết: 300% là phần trả thêm, chưa gồm tiền lương ngày lễ của người hưởng lương tháng. Tăng ca tối đa 40 giờ/tháng, 200 giờ/năm (một số ngành 300 giờ).' };
    },
  },
  'thuong-tet': {
    src: PIT[0].src,
    fields: [
      { id: 'salary', label: 'Lương tháng', type: 'money', def: '15.000.000' }, { id: 'months', label: 'Số tháng làm việc trong năm', type: 'number', def: '12', unit: 'tháng' },
      { id: 'times', label: 'Mức thưởng', type: 'number', def: '1', unit: 'tháng lương', hint: 'Lương tháng 13 là 1. Thưởng 1,5 tháng thì nhập 1,5.' }, { id: 'dep', label: 'Số người phụ thuộc', type: 'number', def: '0', unit: 'người' }, { id: 'region', label: 'Nơi làm việc', type: 'select', def: '1', options: REGION },
    ],
    compute(v) {
      if (!(v.salary > 0)) return 'Nhập lương tháng.';
      const bonus = (v.salary * v.times * Math.min(12, v.months)) / 12, date = d0(), o = { region: +v.region as Region, dependents: v.dep || 0, date, insuranceBase: v.salary };
      const a = grossToNet(v.salary, o), b = grossToNet(v.salary + bonus, o), tax = b.tax - a.tax;
      return { main: { label: 'Thưởng thực nhận', value: money(bonus - tax) }, rows: [{ label: 'Tiền thưởng trước thuế', value: money(bonus) }, { label: 'Thuế TNCN tăng thêm trong tháng nhận thưởng', value: money(tax) }], note: 'Thưởng Tết không phải đóng bảo hiểm. Tính với giả định thưởng trả cùng tháng lương; phần tạm nộp thừa được hoàn khi quyết toán năm.' };
    },
  },
  'nghi-phep-nam': {
    src: LEAVE_MONTH.src,
    fields: [
      { id: 'start', label: 'Ngày vào làm', type: 'date', def: '2021-03-15' }, { id: 'end', label: 'Tính đến hết ngày', type: 'date', def: 'today', hint: 'Nếu nghỉ việc, chọn ngày làm việc cuối cùng.' },
      { id: 'week', label: 'Lịch làm việc', type: 'select', def: 'mon-sat', options: WEEK },
      { id: 'std', label: 'Phép năm theo công việc', type: 'select', def: '12', options: [['12', '12 ngày, công việc bình thường'], ['14', '14 ngày, nặng nhọc, độc hại'], ['16', '16 ngày, đặc biệt nặng nhọc, độc hại']] },
      { id: 'used', label: 'Số ngày đã nghỉ trong năm', type: 'number', def: '3', unit: 'ngày', optional: true }, { id: 'salary', label: 'Lương tháng để quy ra tiền', type: 'money', def: '', optional: true }, { id: 'days', label: 'Ngày công chuẩn/tháng', type: 'number', def: '26', unit: 'ngày', show: (v) => v.salary > 0 },
    ],
    compute(v) {
      if (!isISO(v.start) || !isISO(v.end) || v.end < v.start) return 'Ngày tính phải sau ngày vào làm.';
      const y = v.end.slice(0, 4), years = ymd(v.start, addDays(v.end, 1)).y, bonus = Math.floor(years / 5), days = (a: string, b: string) => workdays(a, b, v.week as WorkWeek, false).total;
      let months = 0;
      for (let m = `${y}-01-01`; m <= v.end; m = addMonths(m, 1)) {
        const last = addDays(addMonths(m, 1), -1), a = v.start > m ? v.start : m, b = v.end < last ? v.end : last;
        if (a <= b && days(a, b) >= days(m, last) * LEAVE_MONTH.half) months++;
      }
      const entitled = ((+v.std + bonus) / 12) * months, left = entitled - (v.used || 0);
      const rows: Row[] = [{ label: 'Thâm niên', value: `${years} năm, cộng thêm ${bonus} ngày` }, { label: 'Phép cả năm', value: `${+v.std + bonus} ngày` }, { label: `Đã tích luỹ (${months} tháng trong năm ${y})`, value: `${fmt(entitled, 2)} ngày` }, { label: 'Đã nghỉ', value: `${fmt(v.used || 0, 2)} ngày` }];
      if (v.salary > 0 && left > 0) rows.push({ label: 'Quy ra tiền nếu nghỉ việc', value: money((v.salary / (v.days || 26)) * left), strong: true });
      return { main: { label: 'Phép còn lại', value: `${fmt(left, 2)} ngày` }, rows, note: 'Tháng làm chưa trọn chỉ được tính khi đủ một nửa số ngày công của tháng đó. Cứ đủ 5 năm làm cho một công ty được thêm 1 ngày phép. Luật không quy định làm tròn phép lẻ, nội quy công ty có thể tốt hơn luật.' };
    },
  },
  'bhxh-mot-lan': {
    src: 'Luật BHXH 41/2024/QH15, Điều 70',
    fields: [
      { id: 'avg', label: 'Lương bình quân đóng BHXH', type: 'money', def: '7.000.000', hint: 'Đã nhân hệ số trượt giá. Xem trên VssID mục quá trình tham gia.' },
      { id: 'y1', label: 'Số năm đóng trước 2014', type: 'number', def: '0', unit: 'năm', optional: true }, { id: 'm1', label: 'Số tháng lẻ trước 2014', type: 'number', def: '0', unit: 'tháng', optional: true },
      { id: 'y2', label: 'Số năm đóng từ 2014', type: 'number', def: '5', unit: 'năm', optional: true }, { id: 'm2', label: 'Số tháng lẻ từ 2014', type: 'number', def: '3', unit: 'tháng', optional: true },
    ],
    compute(v) {
      if (!(v.avg > 0)) return 'Nhập lương bình quân đóng BHXH.';
      let a = v.y1 || 0, am = v.m1 || 0, b = v.y2 || 0, bm = v.m2 || 0; const all = (a + b) * 12 + am + bm;
      if (b || bm) { bm += am; am = 0; b += Math.floor(bm / 12); bm %= 12; } // tháng lẻ trước 2014 chuyển sang giai đoạn sau
      const round = (m: number) => (m === 0 ? 0 : m <= 6 ? 0.5 : 1), ya = a + round(am), yb = b + round(bm), t = ya + yb;
      if (!t) return 'Nhập thời gian đã đóng BHXH.';
      if (all < 12) return 'Đóng chưa đủ một năm thì mức hưởng bằng số tiền đã đóng, tối đa 2 tháng lương bình quân.';
      const sum = v.avg * (1.5 * ya + 2 * yb);
      return { main: { label: 'Nhận một lần khoảng', value: money(sum) }, rows: [{ label: `Trước 2014: ${fmt(ya, 1)} năm × 1,5 tháng lương`, value: money(v.avg * 1.5 * ya) }, { label: `Từ 2014: ${fmt(yb, 1)} năm × 2 tháng lương`, value: money(v.avg * 2 * yb) }], note: 'Rút một lần là mất toàn bộ thời gian đã đóng, không còn lương hưu sau này. Người bắt đầu đóng từ 1/7/2025 chỉ được rút trong một số trường hợp như đủ tuổi hưu, bệnh hiểm nghèo, ra nước ngoài định cư.' };
    },
  },
  'che-do-thai-san': {
    src: `Luật BHXH 41/2024/QH15, Điều 50 đến 59; ${SECOND_CHILD[0].src}`,
    fields: [
      { id: 'who', label: 'Người hưởng', type: 'select', def: 'me', options: [['me', 'Mẹ sinh con'], ['bo', 'Bố nghỉ khi vợ sinh']] },
      { id: 'avg', label: 'Lương đóng BHXH bình quân 6 tháng trước khi nghỉ', type: 'money', def: '9.000.000' }, { id: 'birth', label: 'Ngày sinh hoặc dự sinh', type: 'date', def: 'today' },
      { id: 'nth', label: 'Lần sinh này là', type: 'select', def: '1', options: [['1', 'Con đầu lòng'], ['2', 'Con thứ hai'], ['3', 'Con thứ ba trở lên']], hint: 'Con thứ hai: lúc sinh, mẹ đang có một con đẻ còn sống.' }, { id: 'n', label: 'Số con sinh lần này', type: 'number', def: '1', unit: 'con', hint: 'Sinh đôi nhập 2.' },
      { id: 'pt', label: 'Vợ sinh', type: 'select', def: '', options: [['', 'Sinh thường, đủ tháng'], ['mo', 'Sinh mổ'], ['non', 'Sinh non dưới 32 tuần, không mổ']], show: (v) => v.who === 'bo' }, { id: 'only', label: 'Chỉ có bố đóng BHXH', type: 'check', def: '', show: (v) => v.who === 'bo' },
    ],
    compute(v) {
      if (!(v.avg > 0) || !(v.n >= 1) || v.n % 1 || !isISO(v.birth)) return 'Nhập lương bình quân, số con và ngày sinh.';
      if (early(v.birth)) return early(v.birth);
      const base = baseWage(v.birth), grant = base * 2 * v.n, second = v.nth === '2', leave = maternityLeave({ birth: v.birth, babies: v.n, second, surgery: v.pt === 'mo', early: v.pt === 'non' });
      const from = vn(SECOND_CHILD[0].from), old = second && v.birth < SECOND_CHILD[0].from ? ` Mức mới cho lần sinh con thứ hai (mẹ ${SECOND_CHILD[0].value.mother} tháng, bố ${SECOND_CHILD[0].value.father} ngày) chỉ áp dụng khi sinh từ ${from}.` : '';
      if (v.who === 'bo') {
        const days = leave.father, m = (v.avg / 24) * days;
        return { main: { label: 'Bố nhận', value: money(m + (v.only ? grant : 0)) }, rows: [{ label: `Nghỉ ${days} ngày làm việc`, value: money(m) }, ...(v.only ? [{ label: 'Trợ cấp một lần', value: money(grant) }] : [])], note: `Phải nghỉ trong 60 ngày đầu kể từ ngày vợ sinh.${old}` };
      }
      const months = leave.mother;
      return { main: { label: 'Tổng tiền thai sản', value: money(v.avg * months + grant) }, rows: [{ label: `Nghỉ ${months} tháng × 100% lương bình quân`, value: money(v.avg * months) }, { label: `Trợ cấp một lần: 2 × ${money(base)} × ${v.n} con`, value: money(grant) }, { label: 'Nghỉ đến khoảng (nếu nghỉ từ ngày sinh)', value: vn(addDays(addMonths(v.birth, months), -1)) }], note: `Cần đóng BHXH đủ 6 tháng trong 12 tháng trước khi sinh. Được nghỉ trước sinh tối đa 2 tháng. Sinh mổ không cộng thêm tháng nghỉ.${old}` };
    },
  },
  'tro-cap-that-nghiep': {
    src: 'Luật Việc làm 74/2025/QH15',
    fields: [
      { id: 'avg', label: 'Lương đóng BHTN bình quân 6 tháng cuối', type: 'money', def: '9.000.000' }, { id: 'months', label: 'Tổng số tháng đã đóng BHTN', type: 'number', def: '40', unit: 'tháng' },
      { id: 'region', label: 'Vùng làm việc cuối cùng', type: 'select', def: '1', options: REGION }, { id: 'date', label: 'Ngày nghỉ việc', type: 'date', def: 'today' },
    ],
    compute(v) {
      if (!(v.avg > 0) || !isISO(v.date)) return 'Nhập lương bình quân và ngày nghỉ việc.';
      if (early(v.date)) return early(v.date);
      if (!(v.months >= 12)) return 'Cần đóng BHTN đủ 12 tháng trong 24 tháng trước khi nghỉ việc mới được hưởng.';
      const cap = 5 * minWage(+v.region as Region, v.date), m = Math.min(v.avg * 0.6, cap), n = Math.min(12, v.months < 36 ? 3 : 3 + Math.floor((v.months - 36) / 12));
      return { main: { label: 'Mỗi tháng nhận', value: money(m) }, rows: [{ label: 'Số tháng được hưởng', value: `${n} tháng` }, { label: 'Tổng cộng', value: money(m * n), strong: true }, { label: 'Mức trần mỗi tháng', value: money(cap) }], note: `Nộp hồ sơ trong 3 tháng kể từ ngày nghỉ việc, chậm nhất ${vn(addMonths(v.date, 3))}. Số tháng đóng lẻ được bảo lưu cho lần sau.` };
    },
  },
  'tro-cap-thoi-viec': {
    src: 'Bộ luật Lao động 2019, Điều 46, 47; Nghị định 145/2020/NĐ-CP, Điều 8',
    fields: [
      { id: 'kind', label: 'Loại trợ cấp', type: 'select', def: 'tv', options: [['tv', 'Thôi việc: nửa tháng lương mỗi năm'], ['mv', 'Mất việc do cơ cấu: một tháng lương mỗi năm']] }, { id: 'avg', label: 'Lương bình quân 6 tháng cuối theo hợp đồng', type: 'money', def: '10.000.000' },
      { id: 'start', label: 'Ngày vào làm', type: 'date', def: '2006-05-01' }, { id: 'end', label: 'Ngày làm việc cuối cùng', type: 'date', def: 'today' }, { id: 'bhtn', label: 'Số tháng đã đóng BHTN', type: 'number', def: '210', unit: 'tháng', hint: 'BHTN có từ 1/1/2009. Thời gian đã đóng không được tính trợ cấp.' },
    ],
    compute(v) {
      if (!isISO(v.start) || !isISO(v.end) || v.end < v.start) return 'Ngày làm việc cuối cùng phải sau ngày vào làm.';
      const total = ymd(v.start, addDays(v.end, 1)), all = total.months + (total.d > 0 ? 1 : 0);
      if (total.y < 1) return 'Làm chưa đủ 12 tháng thì chưa được trợ cấp.';
      const m = Math.max(0, all - (v.bhtn || 0)), r = m % 12, years = Math.floor(m / 12) + (r === 0 ? 0 : r <= 6 ? 0.5 : 1);
      let sum = v.avg * years * (v.kind === 'tv' ? 0.5 : 1); const least = v.avg * JOB_LOSS_MIN, floor = v.kind === 'mv' && sum < least; if (floor) sum = least;
      return { main: { label: 'Tiền trợ cấp', value: money(sum) }, rows: [{ label: 'Tổng thời gian làm việc', value: `${total.y} năm ${total.m} tháng` }, { label: 'Thời gian tính trợ cấp', value: `${m} tháng, làm tròn ${fmt(years, 1)} năm` }], note: floor ? `Trợ cấp mất việc thấp nhất bằng ${JOB_LOSS_MIN} tháng lương, kể cả khi đã đóng đủ BHTN. Vẫn được nhận thêm trợ cấp thất nghiệp nếu đủ điều kiện.` : years === 0 ? 'Toàn bộ thời gian đã đóng BHTN nên không có trợ cấp này, thay vào đó nhận trợ cấp thất nghiệp.' : undefined };
    },
  },
  'luong-huu': {
    src: 'Luật BHXH 41/2024/QH15, Điều 66',
    fields: [
      { id: 'sex', label: 'Giới tính', type: 'select', def: 'nu', options: [['nu', 'Nữ'], ['nam', 'Nam']] }, { id: 'years', label: 'Số năm đóng BHXH', type: 'number', def: '25', unit: 'năm' },
      { id: 'avg', label: 'Lương bình quân đóng BHXH', type: 'money', def: '8.000.000' }, { id: 'early', label: 'Nghỉ hưu trước tuổi', type: 'number', def: '0', unit: 'năm', optional: true, hint: 'Mỗi năm nghỉ sớm giảm 2%.' },
    ],
    compute(v) {
      if (!(v.years >= 15)) return 'Từ 1/7/2025 cần đóng BHXH ít nhất 15 năm mới có lương hưu.';
      const y = v.years, raw = v.sex === 'nu' ? 45 + 2 * (y - 15) : y < 20 ? 40 + (y - 15) : 45 + 2 * (y - 20), rate = Math.min(75, raw), cut = (v.early || 0) * 2, r = Math.max(0, rate - cut);
      const over = Math.max(0, y - (v.sex === 'nu' ? 30 : 35));
      return { main: { label: 'Lương hưu mỗi tháng', value: money((v.avg * r) / 100) }, rows: [{ label: 'Tỷ lệ hưởng', value: pct(rate) }, ...(cut ? [{ label: 'Giảm do nghỉ sớm', value: pct(cut) }] : []), ...(over ? [{ label: `Trợ cấp một lần cho ${fmt(over, 1)} năm đóng dư`, value: money(v.avg * 0.5 * over) }] : [])], note: 'Mức cao nhất là 75%. Lương bình quân thực tế do cơ quan BHXH tính có hệ số trượt giá.' };
    },
  },
  'tuoi-nghi-huu': {
    src: 'Bộ luật Lao động 2019, Điều 169; Nghị định 135/2020/NĐ-CP',
    fields: [{ id: 'sex', label: 'Giới tính', type: 'select', def: 'nam', options: [['nam', 'Nam'], ['nu', 'Nữ']] }, { id: 'birth', label: 'Ngày sinh', type: 'date', def: '1968-05-20' }],
    compute(v) {
      if (!isISO(v.birth)) return 'Nhập ngày sinh.';
      const age = (y: number) => (v.sex === 'nam' ? Math.min(62 * 12, 60 * 12 + 3 * (y - 2020)) : Math.min(60 * 12, 55 * 12 + 4 * (y - 2020)));
      for (let y = 2021; y < 2100; y++) {
        const reach = addMonths(v.birth, age(y));
        if (+reach.slice(0, 4) <= y) {
          const m = age(y), t = addMonths(`${reach.slice(0, 7)}-01`, 1);
          return { main: { label: 'Bắt đầu hưởng lương hưu', value: vn(t) }, rows: [{ label: 'Tuổi nghỉ hưu', value: `${Math.floor(m / 12)} tuổi${m % 12 ? ` ${m % 12} tháng` : ''}` }, { label: 'Ngày đủ tuổi', value: vn(reach) }], note: 'Theo điều kiện lao động bình thường. Làm nghề nặng nhọc, độc hại hoặc ở vùng đặc biệt khó khăn được nghỉ sớm hơn tối đa 5 tuổi.' };
        }
      }
      return 'Không tính được với ngày sinh này.';
    },
  },
  'tien-cham-nop-thue': {
    src: LATE_TAX.src,
    fields: [{ id: 'tax', label: 'Số thuế nộp chậm', type: 'money', def: '20.000.000' }, { id: 'due', label: 'Hạn nộp', type: 'date', def: '2026-10-30' }, { id: 'pay', label: 'Ngày nộp', type: 'date', def: 'today' }, { id: 'rate', label: 'Mức tính', type: 'percent', def: String(LATE_TAX.rate).replace('.', ','), unit: '%/ngày' }],
    compute(v) {
      if (!isISO(v.due) || !isISO(v.pay)) return 'Chọn hạn nộp và ngày nộp.';
      let due = v.due; while (!workdays(due, due, 'mon-fri').total) due = addDays(due, 1);
      const n = Math.max(0, diffDays(due, v.pay) - 1), late = (v.tax * v.rate * n) / 100;
      return { main: { label: 'Tiền chậm nộp', value: money(late) }, note: 'Đếm từ ngày sau hạn nộp đến hết ngày trước ngày nộp, tính cả ngày nghỉ.', rows: [...(due !== v.due ? [{ label: 'Hạn rơi vào ngày nghỉ, dời sang', value: vn(due) }] : []), { label: 'Số ngày chậm', value: `${n} ngày` }, { label: 'Tổng phải nộp', value: money(v.tax + late), strong: true }] };
    },
  },
};
