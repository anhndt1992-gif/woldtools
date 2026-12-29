import { addMonths, today, vn, ymd, diffDays, isISO } from '@/lib/dates';
import { fmt, money, pct, readMoney } from '@/lib/number';
import type { Calc } from './types';
export const taichinh: Record<string, Calc> = {
  'tinh-tra-gop': {
    fields: [
      { id: 'loan', label: 'Số tiền vay', type: 'money', def: '500.000.000' }, { id: 'months', label: 'Thời gian vay', type: 'number', def: '60', unit: 'tháng' }, { id: 'rate', label: 'Lãi suất', type: 'percent', def: '9', unit: '%/năm' },
      { id: 'mode', label: 'Cách trả', type: 'select', def: 'du', options: [['du', 'Gốc đều, lãi theo dư nợ giảm dần'], ['deu', 'Trả đều hằng tháng (gốc + lãi)'], ['phang', 'Lãi phẳng tính trên số vay ban đầu']] },
      { id: 'promo', label: 'Số tháng ưu đãi', type: 'number', def: '', unit: 'tháng', optional: true, show: (v) => v.mode === 'du' }, { id: 'prate', label: 'Lãi suất ưu đãi', type: 'percent', def: '6,5', unit: '%/năm', show: (v) => v.mode === 'du' && v.promo > 0 },
      { id: 'start', label: 'Ngày giải ngân', type: 'date', def: 'today' },
    ],
    compute(v) {
      const n = Math.round(v.months), P = v.loan; if (!(P > 0) || !(n > 0) || n > 600) return 'Nhập số tiền vay và thời gian từ 1 đến 600 tháng.';
      const r = v.rate / 1200; let left = P, ti = 0; const rows: (string | number)[][] = [];
      const pay = r ? (P * r) / (1 - (1 + r) ** -n) : P / n; let first = 0, last = 0;
      for (let i = 1; i <= n; i++) {
        const ri = v.mode === 'du' && v.promo > 0 && i <= v.promo ? v.prate / 1200 : r;
        const int = v.mode === 'phang' ? P * r : left * ri, prin = i === n ? left : v.mode === 'deu' ? pay - int : P / n, tot = prin + int;
        left = Math.max(0, left - prin); ti += int; if (i === 1) first = tot; last = tot;
        rows.push([i, vn(addMonths(v.start, i)), Math.round(prin), Math.round(int), Math.round(tot), Math.round(left)]);
      }
      return { main: { label: v.mode === 'du' ? 'Tháng đầu phải trả' : 'Mỗi tháng phải trả', value: money(first) }, rows: [...(v.mode === 'du' ? [{ label: 'Tháng cuối phải trả', value: money(last) }] : []), { label: 'Tổng tiền lãi', value: money(ti) }, { label: 'Tổng phải trả', value: money(P + ti), strong: true }], table: { head: ['Kỳ', 'Ngày trả', 'Gốc', 'Lãi', 'Tổng', 'Còn nợ'], rows, file: 'lich-tra-no' }, note: v.mode === 'phang' ? 'Lãi phẳng nghe thấp nhưng lãi thật gần gấp đôi vì tính cả trên phần gốc đã trả.' : undefined };
    },
  },
  'lai-tiet-kiem': {
    fields: [
      { id: 'p', label: 'Số tiền gửi ban đầu', type: 'money', def: '100.000.000' }, { id: 'add', label: 'Gửi thêm mỗi tháng', type: 'money', def: '2.000.000', optional: true }, { id: 'rate', label: 'Lãi suất', type: 'percent', def: '5,5', unit: '%/năm' }, { id: 'months', label: 'Thời gian', type: 'number', def: '24', unit: 'tháng' },
      { id: 'comp', label: 'Nhập lãi vào gốc', type: 'select', def: '1', options: [['1', 'Hằng tháng'], ['3', 'Mỗi 3 tháng'], ['6', 'Mỗi 6 tháng'], ['12', 'Mỗi 12 tháng'], ['0', 'Không, nhận lãi riêng']] },
    ],
    compute(v) {
      const n = Math.round(v.months); if (!(v.p >= 0) || !(n > 0) || n > 600) return 'Nhập số tiền và thời gian từ 1 đến 600 tháng.';
      const r = v.rate / 1200, c = +v.comp; let bal = v.p, wait = 0, inn = v.p, sum = 0; const rows: (string | number)[][] = [];
      for (let i = 1; i <= n; i++) { const int = bal * r; wait += int; sum += int; if (c && (i % c === 0 || i === n)) { bal += wait; wait = 0; } rows.push([i, Math.round(inn), Math.round(sum), Math.round(inn + sum)]); if (i < n && v.add) { bal += v.add; inn += v.add; } }
      return { main: { label: 'Tổng nhận được', value: money(inn + sum) }, rows: [{ label: 'Tiền đã gửi', value: money(inn) }, { label: 'Tiền lãi', value: money(sum), strong: true }], table: { head: ['Tháng', 'Đã gửi', 'Lãi cộng dồn', 'Tổng'], rows, file: 'lai-tiet-kiem' } };
    },
  },
  'tinh-phan-tram': {
    fields: [
      { id: 'k', label: 'Muốn tính', type: 'select', def: 'of', options: [['of', 'A% của B là bao nhiêu'], ['is', 'A bằng bao nhiêu % của B'], ['ch', 'Từ A sang B tăng hay giảm bao nhiêu %'], ['up', 'A tăng thêm B%'], ['dn', 'A giảm đi B%'], ['rev', 'A là giá sau khi giảm B%, giá gốc là bao nhiêu']] },
      { id: 'a', label: 'A', type: 'number', def: '15' }, { id: 'b', label: 'B', type: 'number', def: '2.500.000' },
    ],
    compute(v) {
      const { a, b } = v; if (!Number.isFinite(a) || !Number.isFinite(b)) return 'Nhập đủ A và B.';
      const R = (l: string, x: string, h: string) => ({ main: { label: l, value: x }, note: h });
      switch (v.k) {
        case 'of': return R(`${fmt(a, 4)}% của ${fmt(b, 4)}`, fmt((a * b) / 100, 4), `${fmt(b, 4)} × ${fmt(a, 4)} ÷ 100`);
        case 'is': return b ? R(`${fmt(a, 4)} so với ${fmt(b, 4)}`, pct((a / b) * 100, 4), `${fmt(a, 4)} ÷ ${fmt(b, 4)} × 100`) : 'B phải khác 0.';
        case 'ch': return a ? R(b >= a ? 'Tăng' : 'Giảm', pct(Math.abs(((b - a) / a) * 100), 4), `Chênh lệch ${fmt(b - a, 4)}`) : 'A phải khác 0.';
        case 'up': return R('Kết quả', fmt(a * (1 + b / 100), 4), `Tăng thêm ${fmt((a * b) / 100, 4)}`);
        case 'dn': return R('Kết quả', fmt(a * (1 - b / 100), 4), `Giảm đi ${fmt((a * b) / 100, 4)}`);
        default: return b < 100 ? R('Giá gốc', fmt(a / (1 - b / 100), 4), `${fmt(a, 4)} ÷ (1 − ${fmt(b, 4)}%)`) : 'B phải nhỏ hơn 100.';
      }
    },
  },
  'gia-ban-loi-nhuan': {
    fields: [
      { id: 'cost', label: 'Giá vốn', type: 'money', def: '80.000' }, { id: 'k', label: 'Đã biết', type: 'select', def: 'margin', options: [['margin', 'Tỷ lệ lãi trên giá bán'], ['markup', 'Tỷ lệ cộng thêm trên giá vốn'], ['price', 'Giá bán']] },
      { id: 'rate', label: 'Tỷ lệ', type: 'percent', def: '30', unit: '%', show: (v) => v.k !== 'price' }, { id: 'price', label: 'Giá bán', type: 'money', def: '120.000', show: (v) => v.k === 'price' },
      { id: 'fee', label: 'Phí sàn, thanh toán, quảng cáo', type: 'percent', def: '0', unit: '% giá bán', optional: true }, { id: 'qty', label: 'Số lượng bán', type: 'number', def: '100', optional: true },
    ],
    compute(v) {
      const f = (v.fee || 0) / 100; if (!(v.cost > 0)) return 'Nhập giá vốn.';
      const den = v.k === 'margin' ? 1 - v.rate / 100 - f : 1 - f; if (den <= 0) return 'Tỷ lệ lãi cộng phí phải nhỏ hơn 100%.';
      const price = v.k === 'price' ? v.price : v.k === 'margin' ? v.cost / den : (v.cost * (1 + v.rate / 100)) / den, fee = price * f, gain = price - v.cost - fee;
      return { main: { label: v.k === 'price' ? 'Lãi mỗi sản phẩm' : 'Giá bán', value: money(v.k === 'price' ? gain : price) }, rows: [{ label: 'Giá bán', value: money(price) }, { label: 'Phí', value: money(fee) }, { label: 'Lãi mỗi sản phẩm', value: money(gain) }, { label: 'Lãi trên giá bán', value: pct((gain / price) * 100) }, { label: 'Lãi trên giá vốn', value: pct((gain / v.cost) * 100) }, ...(v.qty > 0 ? [{ label: `Lãi khi bán ${fmt(v.qty)} sản phẩm`, value: money(gain * v.qty), strong: true }] : [])] };
    },
  },
  'diem-hoa-von': {
    fields: [{ id: 'fix', label: 'Chi phí cố định mỗi tháng', type: 'money', def: '30.000.000', hint: 'Mặt bằng, lương, điện nước, phần mềm.' }, { id: 'price', label: 'Giá bán một sản phẩm', type: 'money', def: '45.000' }, { id: 'vari', label: 'Chi phí cho một sản phẩm', type: 'money', def: '18.000' }, { id: 'goal', label: 'Lãi mong muốn mỗi tháng', type: 'money', def: '15.000.000', optional: true }],
    compute(v) {
      const c = v.price - v.vari; if (!(c > 0)) return 'Giá bán phải cao hơn chi phí cho một sản phẩm, nếu không bán càng nhiều càng lỗ.';
      const q = Math.ceil(v.fix / c), g = Math.ceil((v.fix + (v.goal || 0)) / c);
      return { main: { label: 'Hoà vốn khi bán', value: `${fmt(q)} sản phẩm/tháng` }, rows: [{ label: 'Doanh thu hoà vốn', value: money(q * v.price) }, { label: 'Trung bình mỗi ngày (30 ngày)', value: `${fmt(q / 30, 1)} sản phẩm` }, ...(v.goal > 0 ? [{ label: `Muốn lãi ${money(v.goal)} cần bán`, value: `${fmt(g)} sản phẩm`, strong: true }] : [])] };
    },
  },
  'tinh-chiet-khau': {
    fields: [{ id: 'price', label: 'Giá niêm yết', type: 'money', def: '1.200.000' }, { id: 'd1', label: 'Giảm lần 1', type: 'percent', def: '20', unit: '%' }, { id: 'd2', label: 'Giảm thêm lần 2', type: 'percent', def: '10', unit: '%', optional: true }, { id: 'cash', label: 'Trừ thêm voucher', type: 'money', def: '', optional: true }, { id: 'qty', label: 'Số lượng', type: 'number', def: '1' }],
    compute(v) {
      if (!(v.price > 0)) return 'Nhập giá niêm yết.';
      const q = v.qty > 0 ? v.qty : 1, t0 = v.price * q, t = Math.max(0, t0 * (1 - (v.d1 || 0) / 100) * (1 - (v.d2 || 0) / 100) - (v.cash || 0));
      return { main: { label: 'Phải trả', value: money(t) }, rows: [{ label: 'Tổng giá gốc', value: money(t0) }, { label: 'Tiết kiệm được', value: money(t0 - t) }, { label: 'Giảm thật sự', value: pct((1 - t / t0) * 100) }], note: v.d2 > 0 ? `Giảm ${fmt(v.d1, 2)}% rồi giảm tiếp ${fmt(v.d2, 2)}% không bằng giảm ${fmt(v.d1 + v.d2, 2)}%.` : undefined };
    },
  },
  'khau-hao-tai-san': {
    src: 'Thông tư 45/2013/TT-BTC',
    fields: [{ id: 'cost', label: 'Nguyên giá', type: 'money', def: '120.000.000' }, { id: 'years', label: 'Thời gian khấu hao', type: 'number', def: '5', unit: 'năm', hint: 'Số lẻ vẫn tính đúng theo tháng: 2,5 năm là 30 tháng.' }, { id: 'start', label: 'Ngày đưa vào sử dụng', type: 'date', def: 'today' }, { id: 'mode', label: 'Phương pháp', type: 'select', def: 'line', options: [['line', 'Đường thẳng'], ['dec', 'Số dư giảm dần có điều chỉnh']] }],
    compute(v) {
      const N = Math.round(v.years * 12), t = N / 12, n = Math.ceil(t); if (!(v.cost > 0) || !(t >= 1) || t > 50) return 'Nhập nguyên giá và thời gian từ 1 đến 50 năm.';
      const rows: (string | number)[][] = []; let left = v.cost; const k = t <= 4 ? 1.5 : t <= 6 ? 2 : 2.5;
      for (let i = 1; i <= n; i++) { const rest = t - i + 1, m = Math.min(12, N - (i - 1) * 12), d = v.mode === 'line' ? v.cost / t : Math.max(left / rest, (left * k) / t), x = i === n ? left : Math.min(left, d); left = Math.max(0, left - x); rows.push([i, `${vn(addMonths(v.start, (i - 1) * 12))}`, Math.round(x), Math.round(x / m), Math.round(v.cost - left), Math.round(left)]); }
      return { main: { label: v.mode === 'line' ? 'Khấu hao mỗi tháng' : 'Khấu hao mỗi tháng năm đầu', value: money(rows[0][3] as number) }, rows: [{ label: 'Khấu hao năm đầu', value: money(rows[0][2] as number) }, { label: 'Khấu hao hết vào', value: vn(addMonths(v.start, N)) }], table: { head: ['Năm', 'Từ ngày', 'Khấu hao năm', 'Mỗi tháng', 'Luỹ kế', 'Còn lại'], rows, file: 'khau-hao' }, note: v.cost < 30e6 ? 'Nguyên giá dưới 30 triệu đồng thường hạch toán là công cụ dụng cụ, phân bổ tối đa 3 năm.' : undefined };
    },
  },
  'lai-cham-thanh-toan': {
    src: 'Bộ luật Dân sự 2015, Điều 468: tối đa 20%/năm; Luật Thương mại 2005, Điều 306',
    fields: [{ id: 'p', label: 'Số tiền chậm trả', type: 'money', def: '80.000.000' }, { id: 'rate', label: 'Lãi chậm trả', type: 'percent', def: '10', unit: '%/năm', hint: 'Theo hợp đồng. Không thoả thuận thì thường áp dụng 10%/năm.' }, { id: 'due', label: 'Hạn thanh toán', type: 'date', def: '2026-11-15' }, { id: 'pay', label: 'Ngày thanh toán', type: 'date', def: 'today' }],
    compute(v) {
      if (!isISO(v.due) || !isISO(v.pay) || !(v.p > 0)) return 'Nhập đủ số tiền và hai ngày.';
      const n = Math.max(0, diffDays(v.due, v.pay)), i = (v.p * v.rate * n) / 36500;
      return { main: { label: 'Tiền lãi chậm trả', value: money(i) }, rows: [{ label: 'Số ngày chậm', value: `${n} ngày` }, { label: 'Tổng phải trả', value: money(v.p + i), strong: true }], words: readMoney(i), note: v.rate > 20 ? 'Lãi vay dân sự vượt 20%/năm thì phần vượt không có hiệu lực.' : undefined };
    },
  },
  'chia-tien-nhom': {
    fields: [{ id: 'list', label: 'Ai đã trả bao nhiêu', type: 'area', def: 'An 450000\nBình 0\nChi 120000\nDũng 0', hint: 'Mỗi dòng một người: tên rồi số tiền. Ai chưa trả ghi 0.' }],
    compute(v) {
      const p = String(v.list).split('\n').map((l) => l.trim().match(/^(.*?)[\s:,-]+([\d.,]+)\s*(k|tr)?$/i)).filter(Boolean).map((m) => ({ n: m![1], a: parseFloat(m![2].replace(/[.,](?=\d{3})/g, '').replace(',', '.')) * (/k/i.test(m![3] || '') ? 1e3 : /tr/i.test(m![3] || '') ? 1e6 : 1) }));
      if (p.length < 2) return 'Nhập ít nhất hai người, mỗi dòng gồm tên và số tiền.';
      const sum = p.reduce((s, x) => s + x.a, 0), each = sum / p.length, bal = p.map((x) => ({ n: x.n, b: Math.round(x.a - each) })), rows: string[][] = [];
      const owe = bal.filter((x) => x.b < 0), get = bal.filter((x) => x.b > 0);
      for (const o of owe) for (const g of get) { const m = Math.min(-o.b, g.b); if (m > 1) { rows.push([o.n, g.n, money(m)]); o.b += m; g.b -= m; } }
      return { main: { label: 'Mỗi người góp', value: money(each) }, rows: [{ label: 'Tổng chi', value: money(sum) }, { label: 'Số người', value: String(p.length) }], table: { head: ['Người trả', 'Trả cho', 'Số tiền'], rows, file: 'chia-tien' } };
    },
  },
};
void today; void ymd;
