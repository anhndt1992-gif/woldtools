/**
 * Mọi con số pháp luật nằm ở đây, kèm ngày hiệu lực và nguồn.
 * Đối chiếu lần cuối: 28/12/2026. Khi có quy định mới, thêm mốc vào đầu danh sách, không sửa mốc cũ.
 */
export const LAW_CHECKED = '2026-12-28';
/** Ngày sớm nhất có đủ số liệu. Trước ngày này phải báo cho người dùng, không tính tạm bằng mốc sau. */
export const LAW_FROM = '2024-07-01';
export type Region = 1 | 2 | 3 | 4;
type Dated<T> = { from: string; value: T; src: string };
const at = <T,>(list: Dated<T>[], date: string) => list.find((x) => date >= x.from) ?? list[list.length - 1];

const MIN_WAGE: Dated<[number, number, number, number]>[] = [
  { from: '2027-01-01', value: [5_700_000, 5_080_000, 4_450_000, 4_040_000], src: 'Nghị định 399/2026/NĐ-CP' },
  { from: '2026-01-01', value: [5_310_000, 4_730_000, 4_140_000, 3_700_000], src: 'Nghị định 293/2025/NĐ-CP' },
  { from: '2024-07-01', value: [4_960_000, 4_410_000, 3_860_000, 3_450_000], src: 'Nghị định 74/2024/NĐ-CP' },
];
const BASE_WAGE: Dated<number>[] = [
  { from: '2026-07-01', value: 2_530_000, src: 'Nghị định 161/2026/NĐ-CP' },
  { from: '2024-07-01', value: 2_340_000, src: 'Nghị định 73/2024/NĐ-CP' },
];
const VAT: Dated<number>[] = [
  { from: '2027-01-01', value: 10, src: 'Luật Thuế GTGT 48/2024/QH15; công văn 20931/BTC-CST ngày 22/12/2026: không gia hạn mức 8%' },
  { from: '2025-07-01', value: 8, src: 'Nghị quyết 204/2025/QH15, Nghị định 174/2025/NĐ-CP (đến hết 31/12/2026)' },
  { from: '2025-01-01', value: 8, src: 'Nghị quyết 174/2024/QH15, Nghị định 180/2024/NĐ-CP (đến hết 30/6/2025)' },
  { from: '2024-07-01', value: 8, src: 'Nghị quyết 142/2024/QH15, Nghị định 72/2024/NĐ-CP (đến hết 31/12/2024)' },
];
export const minWage = (r: Region, date: string) => at(MIN_WAGE, date).value[r - 1];
export const minWageSrc = (date: string) => at(MIN_WAGE, date).src;
export const baseWage = (date: string) => at(BASE_WAGE, date).value;
export const baseWageSrc = (date: string) => at(BASE_WAGE, date).src;
export const vatRate = (date: string) => at(VAT, date);

/** Thuế TNCN từ tiền lương, mốc là ngày đầu kỳ tính thuế: giảm trừ mỗi tháng và biểu thuế [đến mức thu nhập tính thuế/tháng, %] */
export const PIT: Dated<{ self: number; dependent: number; brackets: [number, number][] }>[] = [
  { from: '2026-01-01', value: { self: 15_500_000, dependent: 6_200_000, brackets: [[10_000_000, 5], [30_000_000, 10], [60_000_000, 20], [100_000_000, 30], [Infinity, 35]] }, src: 'Luật Thuế TNCN 109/2025/QH15, Nghị quyết 110/2025/UBTVQH15' },
  { from: '2020-01-01', value: { self: 11_000_000, dependent: 4_400_000, brackets: [[5_000_000, 5], [10_000_000, 10], [18_000_000, 15], [32_000_000, 20], [52_000_000, 25], [80_000_000, 30], [Infinity, 35]] }, src: 'Luật Thuế TNCN 04/2007/QH12, Nghị quyết 954/2020/UBTVQH14 (kỳ tính thuế 2020 đến hết 2025)' },
];
export const pitRule = (date: string) => at(PIT, date);
/** Tỷ lệ đóng bảo hiểm (%) */
export const INS = {
  worker: { bhxh: 8, bhyt: 1.5, bhtn: 1 },
  company: { bhxh: 17.5, bhyt: 3, bhtn: 1 },
  union: 2, capTimes: 20, src: 'Luật BHXH 41/2024/QH15, Luật Việc làm 74/2025/QH15',
};
export const insuranceCap = (date: string) => INS.capTimes * baseWage(date);
export const unemploymentCap = (r: Region, date: string) => INS.capTimes * minWage(r, date);

export function pitByBracket(taxable: number, months = 1, brackets = PIT[0].value.brackets) {
  let prev = 0, tax = 0; const rows: { from: number; to: number; rate: number; part: number; tax: number }[] = [];
  for (const [top, rate] of brackets) {
    const cap = top * months;
    const part = Math.max(0, Math.min(taxable, cap) - prev);
    rows.push({ from: prev, to: cap, rate, part, tax: (part * rate) / 100 });
    tax += (part * rate) / 100; prev = cap;
    if (taxable <= cap) break;
  }
  return { tax: Math.round(tax), rows };
}

export type SalaryInput = { region: Region; dependents: number; date: string; insuranceBase?: number; taxFree?: number };
export function grossToNet(gross: number, o: SalaryInput) {
  const base = o.insuranceBase ?? gross;
  const b1 = Math.min(base, insuranceCap(o.date)), b2 = Math.min(base, unemploymentCap(o.region, o.date));
  const r = (x: number, p: number) => Math.round((x * p) / 100);
  const w = INS.worker, c = INS.company;
  const bhxh = r(b1, w.bhxh), bhyt = r(b1, w.bhyt), bhtn = r(b2, w.bhtn), insurance = bhxh + bhyt + bhtn;
  const free = Math.min(o.taxFree ?? 0, gross);
  const rule = pitRule(o.date).value, income = gross - free, deduct = rule.self + rule.dependent * o.dependents;
  const taxable = Math.max(0, income - insurance - deduct), pit = pitByBracket(taxable, 1, rule.brackets);
  const cBhxh = r(b1, c.bhxh), cBhyt = r(b1, c.bhyt), cBhtn = r(b2, c.bhtn), union = r(b1, INS.union);
  return {
    gross, bhxh, bhyt, bhtn, insurance, deduct, taxable, tax: pit.tax, brackets: pit.rows, net: gross - insurance - pit.tax,
    cBhxh, cBhyt, cBhtn, union, companyCost: gross + cBhxh + cBhyt + cBhtn + union, insuranceBase: base,
  };
}
export function netToGross(net: number, o: SalaryInput) {
  let lo = net, hi = net * 2 + 5e6;
  while (grossToNet(hi, o).net < net) hi *= 2;
  for (let i = 0; i < 80 && hi - lo > 0.25; i++) { const m = (lo + hi) / 2; if (grossToNet(m, o).net < net) lo = m; else hi = m; }
  return grossToNet(Math.round(hi), o);
}

/** Nghỉ thai sản khi sinh con thứ hai: mẹ (tháng), bố (ngày làm việc). Xét theo ngày sinh, luật không có quy định chuyển tiếp cho người sinh trước mốc. */
export const SECOND_CHILD: Dated<{ mother: number; father: number }>[] = [
  { from: '2026-07-01', value: { mother: 7, father: 10 }, src: 'Luật Dân số 113/2025/QH15, Điều 14, 29; Nghị định 168/2026/NĐ-CP, Điều 2' },
  { from: '2024-07-01', value: { mother: 6, father: 5 }, src: 'Luật BHXH 41/2024/QH15, Điều 53 (hiệu lực 01/07/2025)' },
];
/** Mẹ: 6 tháng, sinh đôi trở lên thêm 1 tháng mỗi con từ con thứ hai. Bố: 5 ngày, sinh mổ hoặc non dưới 32 tuần 7, sinh đôi 10, sinh đôi phải mổ 14, từ con thứ ba thêm 3 ngày mỗi con. */
export function maternityLeave(o: { birth: string; babies: number; second: boolean; surgery: boolean; early: boolean }) {
  const s = at(SECOND_CHILD, o.birth).value, more = o.babies - 1;
  return {
    mother: (o.second ? s.mother : 6) + more,
    father: more > 0 ? (o.surgery ? 14 : 10) + 3 * (more - 1) : Math.max(o.surgery || o.early ? 7 : 5, o.second ? s.father : 0),
  };
}

/** Tháng làm việc lẻ được tính một tháng phép khi ngày làm và ngày nghỉ hưởng lương đạt tỷ lệ này của số ngày làm việc trong tháng */
export const LEAVE_MONTH = { half: 0.5, src: 'Bộ luật Lao động 2019, Điều 113, 114; Nghị định 145/2020/NĐ-CP, Điều 66' };

/** Tiền chậm nộp (%/ngày): đếm từ ngày sau hạn nộp đến ngày liền trước ngày nộp, trước 01/07/2026 cũng vậy (Luật 38/2019/QH14, Điều 59). Hạn trùng ngày nghỉ thì dời sang ngày làm việc kế tiếp. */
export const LATE_TAX = { rate: 0.03, src: 'Luật Quản lý thuế 108/2025/QH15, Điều 16; Nghị định 252/2026/NĐ-CP, Điều 3, 26' };

/** Trợ cấp mất việc làm thấp nhất (tháng lương), áp dụng cả khi thời gian tính trợ cấp bằng 0 vì đã đóng đủ bảo hiểm thất nghiệp */
export const JOB_LOSS_MIN = 2;

/** Hộ, cá nhân kinh doanh: tỷ lệ % trên doanh thu [GTGT, TNCN] */
export const HKD_SECTORS: Record<string, { name: string; vat: number; pit: number }> = {
  hang: { name: 'Bán hàng hoá (tạp hoá, bán buôn, bán lẻ)', vat: 1, pit: 0.5 },
  dichvu: { name: 'Dịch vụ, xây dựng không bao thầu vật liệu', vat: 5, pit: 2 },
  sanxuat: { name: 'Ăn uống, sản xuất, vận tải, xây dựng có bao thầu vật liệu', vat: 3, pit: 1.5 },
  khac: { name: 'Ngành khác', vat: 2, pit: 1 },
  chothue: { name: 'Cho thuê nhà, mặt bằng, tài sản', vat: 5, pit: 5 },
};
export const HKD = {
  threshold: 1_000_000_000, cutRevenue: 10_000_000_000, cutRate: 30,
  src: 'Nghị định 68/2026/NĐ-CP, sửa bởi 141/2026/NĐ-CP; giảm 30% thuế TNCN theo Nghị định 398/2026/NĐ-CP',
};
export function hkdTax(o: { revenue: number; cost: number; sector: keyof typeof HKD_SECTORS | string; year: number; vatReduced: boolean }) {
  const s = HKD_SECTORS[o.sector];
  if (o.revenue <= HKD.threshold) return { exempt: true as const, vat: 0, options: [], cut: 0 };
  const vat = (o.revenue * s.vat) / 100 * (o.vatReduced && o.year <= 2026 ? 0.8 : 1);
  const chooseUpTo = o.year >= 2027 ? 10e9 : 3e9;
  const cut = o.revenue <= HKD.cutRevenue && o.year <= 2027 ? HKD.cutRate : 0;
  const after = (x: number) => Math.max(0, x) * (1 - cut / 100);
  const options: { name: string; tax: number; how: string }[] = [];
  if (o.sector === 'chothue' || o.revenue <= chooseUpTo)
    options.push({ name: 'Theo tỷ lệ trên doanh thu', tax: after(((o.revenue - HKD.threshold) * s.pit) / 100), how: `(doanh thu − 1 tỷ) × ${String(s.pit).replace('.', ',')}%` });
  if (o.sector !== 'chothue') {
    const rate = o.revenue <= 3e9 ? 15 : o.revenue <= 50e9 ? 17 : 20;
    options.push({ name: 'Theo thu nhập (doanh thu trừ chi phí)', tax: after(((o.revenue - o.cost) * rate) / 100), how: `(doanh thu − chi phí) × ${rate}%` });
  }
  return { exempt: false as const, vat, options, cut };
}

/** Mốc cần nhớ của dân văn phòng. Chỉ ghi việc đã có văn bản hoặc hạn cố định theo luật. */
export const DEADLINES: { date: string; title: string; who: string; tool?: string; src: string }[] = [
  { date: '2027-01-01', title: 'Lương tối thiểu vùng tăng, vùng I lên 5,7 triệu đồng', who: 'Nhân sự', tool: 'luong-gross-net', src: 'Nghị định 399/2026/NĐ-CP' },
  { date: '2027-01-01', title: 'Hết giảm thuế GTGT, hoá đơn 8% về lại 10%', who: 'Kế toán', tool: 'tinh-vat', src: 'Công văn 20931/BTC-CST' },
  { date: '2027-01-31', title: 'Hộ kinh doanh có doanh thu đến 1 tỷ: gửi thông báo doanh thu năm 2026', who: 'Hộ kinh doanh', tool: 'thue-ho-kinh-doanh', src: 'Nghị định 68/2026/NĐ-CP' },
  { date: '2027-02-04', title: 'Nghỉ Tết Đinh Mùi 7 ngày, đến hết 10/2', who: 'Mọi người', tool: 'ngay-lam-viec', src: 'Thông báo 11483/TB-BNV' },
  { date: '2027-03-01', title: 'Thêm hai ngày nghỉ lễ hưởng lương: 27/7 và 24/11', who: 'Nhân sự', tool: 'ngay-lam-viec', src: 'Luật 52/2026/QH16' },
  { date: '2027-04-16', title: 'Nghỉ Giỗ Tổ Hùng Vương', who: 'Mọi người', src: 'Bộ luật Lao động, Điều 112' },
  { date: '2027-04-30', title: 'Nghỉ 30/4 và 1/5', who: 'Mọi người', src: 'Bộ luật Lao động, Điều 112' },
  { date: '2027-07-27', title: 'Nghỉ Ngày Thương binh Liệt sĩ, năm đầu áp dụng', who: 'Mọi người', src: 'Luật 52/2026/QH16' },
  { date: '2027-09-02', title: 'Nghỉ Quốc khánh 4 ngày, đến hết 5/9', who: 'Mọi người', src: 'Bộ Nội vụ' },
  { date: '2027-11-24', title: 'Nghỉ Ngày Văn hóa Việt Nam', who: 'Mọi người', src: 'Luật 52/2026/QH16' },
];
