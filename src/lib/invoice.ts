/** Đọc hoá đơn điện tử XML theo chuẩn của cơ quan thuế (Nghị định 123, Thông tư 78/32) */
const dec = (s: string) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&').trim();
const block = (x: string, t: string) => x.match(new RegExp(`<(?:\\w+:)?${t}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:\\w+:)?${t}>`))?.[1] ?? '';
const all = (x: string, t: string) => [...x.matchAll(new RegExp(`<(?:\\w+:)?${t}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:\\w+:)?${t}>`, 'g'))].map((m) => m[1]);
const txt = (x: string, t: string) => dec(block(x, t).replace(/<(?!!\[CDATA)[^>]+>/g, ''));
const num = (x: string, t: string) => { const n = parseFloat(txt(x, t)); return Number.isFinite(n) ? n : 0; };
export type Invoice = {
  file: string; kind: string; form: string; serial: string; no: string; date: string; currency: string;
  seller: { name: string; tax: string; address: string }; buyer: { name: string; tax: string; address: string };
  items: { no: string; name: string; unit: string; qty: number; price: number; amount: number; rate: string; /** 1 hàng hoá, 2 khuyến mại, 3 chiết khấu, 4 ghi chú */ kind: number; off: number }[];
  beforeTax: number; tax: number; total: number; words: string; warnings: string[];
};
export function parseInvoice(xml: string, file = ''): Invoice {
  const dl = block(xml, 'DLHDon');
  if (!dl) throw new Error('Đây không phải hoá đơn điện tử theo chuẩn cơ quan thuế (thiếu phần DLHDon).');
  const c = block(dl, 'TTChung'), nd = block(dl, 'NDHDon'), s = block(nd, 'NBan'), b = block(nd, 'NMua'), t = block(nd, 'TToan');
  const items = all(block(nd, 'DSHHDVu'), 'HHDVu').map((i) => ({
    no: txt(i, 'STT'), name: txt(i, 'THHDVu'), unit: txt(i, 'DVTinh'), qty: num(i, 'SLuong'), price: num(i, 'DGia'), amount: num(i, 'ThTien'), rate: txt(i, 'TSuat'), kind: num(i, 'TChat') || 1, off: num(i, 'STCKhau'),
  }));
  const r: Invoice = {
    file, kind: txt(c, 'THDon'), form: txt(c, 'KHMSHDon'), serial: txt(c, 'KHHDon'), no: txt(c, 'SHDon'), date: txt(c, 'NLap'), currency: txt(c, 'DVTTe') || 'VND',
    seller: { name: txt(s, 'Ten'), tax: txt(s, 'MST'), address: txt(s, 'DChi') },
    buyer: { name: txt(b, 'Ten') || txt(b, 'HVTNMHang'), tax: txt(b, 'MST'), address: txt(b, 'DChi') },
    items, beforeTax: num(t, 'TgTCThue'), tax: num(t, 'TgTThue'), total: num(t, 'TgTTTBSo'), words: txt(t, 'TgTTTBChu'), warnings: [],
  };
  // Khuyến mại, ghi chú không cộng. Chiết khấu luôn làm tổng nhỏ đi, dù phần mềm ghi số dương hay số âm; có nơi chỉ ghi ở phần tổng (TTCKTMai)
  const near = (a: number, z: number, tol: number) => Math.abs(a - z) <= tol, goods = items.reduce((a, i) => a + ([2, 3, 4].includes(i.kind) ? 0 : i.amount), 0), ck = Math.abs(items.reduce((a, i) => a + (i.kind === 3 ? i.amount : 0), 0)), less = (n: number) => goods - Math.sign(goods) * Math.abs(n), sums = !goods ? [ck, -ck] : ck ? [less(ck)] : [goods, less(num(t, 'TTCKTMai'))];
  if (!r.no) r.warnings.push('Chưa có số hoá đơn');
  if (r.beforeTax && items.length && !sums.some((x) => near(x, r.beforeTax, Math.max(10, items.length)))) r.warnings.push('Tổng các dòng hàng khác tổng tiền trước thuế');
  if (r.beforeTax && r.total && !near(r.beforeTax + r.tax, r.total, 10)) r.warnings.push('Tiền trước thuế cộng thuế khác tổng thanh toán');
  for (const i of items) if (i.qty && i.price && i.amount && i.kind !== 4 && ![0, i.off].some((k) => near(i.qty * i.price - k, i.amount, Math.max(10, Math.abs(i.amount) * 0.005)))) { r.warnings.push(`Dòng ${i.no || i.name}: số lượng × đơn giá khác thành tiền`); break; }
  if (r.seller.tax && !/^\d{10}(-?\d{3})?$|^\d{12}$/.test(r.seller.tax)) r.warnings.push('Mã số thuế bên bán không đúng dạng');
  if (!/<(\w+:)?Signature[\s>]/.test(xml)) r.warnings.push('File không có chữ ký số');
  return r;
}
