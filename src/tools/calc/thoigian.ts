import { addDays, addMonths, diffDays, holidays, isISO, today, vn, weekday, workdays, ymd, type WorkWeek } from '@/lib/dates';
import { canChiDay, canChiMonth, canChiYear, jdFromDate, lunarToSolar, solarToLunar } from '@/lib/lunar';
import { fmt, readMoney, readNumber, money } from '@/lib/number';
import type { Calc } from './types';
export const WEEK: [string, string][] = [['mon-fri', 'Thứ hai đến thứ sáu'], ['mon-sat', 'Thứ hai đến thứ bảy'], ['mon-sat-half', 'Nghỉ chiều thứ bảy'], ['all', 'Làm cả tuần']];
const U: Record<string, { name: string; units: [string, string, number][] }> = {
  dai: { name: 'Chiều dài', units: [['mm', 'Milimét', 0.001], ['cm', 'Xentimét', 0.01], ['m', 'Mét', 1], ['km', 'Kilômét', 1000], ['in', 'Inch', 0.0254], ['ft', 'Feet', 0.3048], ['yd', 'Yard', 0.9144], ['mi', 'Dặm', 1609.344], ['nmi', 'Hải lý', 1852]] },
  nang: { name: 'Khối lượng', units: [['g', 'Gam', 0.001], ['kg', 'Kilôgam', 1], ['ta', 'Tạ', 100], ['tan', 'Tấn', 1000], ['lb', 'Pound', 0.45359237], ['oz', 'Ounce', 0.028349523], ['chi', 'Chỉ vàng', 0.00375], ['luong', 'Lượng (cây) vàng', 0.0375]] },
  dt: { name: 'Diện tích', units: [['cm2', 'cm²', 0.0001], ['m2', 'm²', 1], ['ha', 'Hecta', 10000], ['km2', 'km²', 1e6], ['sb', 'Sào Bắc Bộ', 360], ['st', 'Sào Trung Bộ', 499.95], ['cn', 'Công Nam Bộ', 1000], ['mb', 'Mẫu Bắc Bộ', 3600], ['ft2', 'Feet vuông', 0.09290304], ['ac', 'Acre', 4046.8564224]] },
  tt: { name: 'Thể tích', units: [['ml', 'Mililít', 0.001], ['l', 'Lít', 1], ['m3', 'm³', 1000], ['gal', 'Gallon Mỹ', 3.785411784], ['bbl', 'Thùng dầu', 158.987294928]] },
  dl: { name: 'Dung lượng', units: [['kb', 'KB', 1 / 1024], ['mb', 'MB', 1], ['gb', 'GB', 1024], ['tb', 'TB', 1048576]] },
  td: { name: 'Tốc độ', units: [['kmh', 'km/giờ', 1], ['ms', 'm/giây', 3.6], ['mph', 'Dặm/giờ', 1.609344], ['kn', 'Hải lý/giờ', 1.852]] },
};
const allUnits = (k: string) => U[k]?.units ?? [];
export const thoigian: Record<string, Calc> = {
  'khoang-cach-ngay': {
    fields: [{ id: 'a', label: 'Từ ngày', type: 'date', def: 'today' }, { id: 'b', label: 'Đến ngày', type: 'date', def: '2027-02-06' }, { id: 'inc', label: 'Tính cả ngày cuối', type: 'check', def: '' }],
    compute(v) {
      if (!isISO(v.a) || !isISO(v.b)) return 'Chọn đủ hai ngày.';
      const [a, b] = v.a <= v.b ? [v.a, v.b] : [v.b, v.a], end = v.inc ? addDays(b, 1) : b, n = diffDays(a, end), t = ymd(a, end);
      return { main: { label: 'Cách nhau', value: `${fmt(n)} ngày` }, rows: [{ label: 'Tính theo tuần', value: `${Math.floor(n / 7)} tuần ${n % 7} ngày` }, { label: 'Tính theo năm, tháng', value: [t.y && `${t.y} năm`, t.m && `${t.m} tháng`, `${t.d} ngày`].filter(Boolean).join(' ') }, { label: vn(a), value: weekday(a) }, { label: vn(b), value: weekday(b) }] };
    },
  },
  'cong-tru-ngay': {
    fields: [{ id: 'a', label: 'Ngày bắt đầu', type: 'date', def: 'today' }, { id: 'n', label: 'Số lượng (số âm là lùi lại)', type: 'number', def: '30' }, { id: 'u', label: 'Đơn vị', type: 'select', def: 'd', options: [['d', 'Ngày'], ['w', 'Tuần'], ['m', 'Tháng'], ['y', 'Năm'], ['wd', 'Ngày làm việc']] }, { id: 'week', label: 'Lịch làm việc', type: 'select', def: 'mon-fri', options: WEEK, show: (v) => v.u === 'wd' }],
    compute(v) {
      if (!isISO(v.a) || !Number.isFinite(v.n)) return 'Nhập ngày và số lượng.';
      const n = Math.trunc(v.n); if (Math.abs(n) > 20000) return 'Số lượng quá lớn.'; let r = v.a;
      if (v.u === 'wd') { let c = 0; const st = Math.sign(n); while (c < Math.abs(n)) { r = addDays(r, st); if (workdays(r, r, v.week as WorkWeek).total > 0) c++; } }
      else r = v.u === 'd' ? addDays(v.a, n) : v.u === 'w' ? addDays(v.a, n * 7) : addMonths(v.a, v.u === 'm' ? n : n * 12);
      const [y, m, d] = r.split('-').map(Number), l = solarToLunar(d, m, y), h = holidays(y)[r];
      return { main: { label: weekday(r), value: vn(r) }, rows: [{ label: 'Âm lịch', value: `${l.d}/${l.m}${l.leap ? ' nhuận' : ''} năm ${canChiYear(l.y)}` }, ...(h ? [{ label: 'Trùng ngày lễ', value: h }] : [])] };
    },
  },
  'ngay-lam-viec': {
    src: 'Bộ luật Lao động, Điều 112; Luật 52/2026/QH16; Thông báo 11483/TB-BNV',
    fields: [{ id: 'a', label: 'Từ ngày', type: 'date', def: '2027-02-01' }, { id: 'b', label: 'Đến ngày', type: 'date', def: '2027-02-28' }, { id: 'week', label: 'Lịch làm việc', type: 'select', def: 'mon-fri', options: WEEK }, { id: 'hol', label: 'Trừ ngày lễ, Tết và nghỉ bù', type: 'check', def: '1' }],
    compute(v) {
      if (!isISO(v.a) || !isISO(v.b) || v.b < v.a) return 'Ngày cuối phải sau ngày đầu.';
      if (diffDays(v.a, v.b) > 3660) return 'Chọn khoảng dưới 10 năm.';
      const r = workdays(v.a, v.b, v.week as WorkWeek, !!v.hol);
      return { main: { label: 'Số ngày làm việc', value: `${fmt(r.total, 1)} ngày` }, rows: [{ label: 'Tổng số ngày', value: `${diffDays(v.a, v.b) + 1}` }, { label: 'Ngày nghỉ hằng tuần', value: String(r.weekend) }, { label: 'Ngày lễ rơi vào ngày làm', value: String(r.holidays.length) }], table: r.holidays.length ? { head: ['Ngày', 'Thứ', 'Nghỉ lễ'], rows: r.holidays.map(([d, n]) => [vn(d), weekday(d), n]), file: 'ngay-le' } : undefined, note: 'Lịch Tết ở từng công ty có thể khác. Từ 2027 có thêm hai ngày nghỉ 27/7 và 24/11.' };
    },
  },
  'doi-lich-am-duong': {
    fields: [{ id: 'k', label: 'Chiều đổi', type: 'select', def: 'sl', options: [['sl', 'Dương sang âm'], ['ls', 'Âm sang dương']] }, { id: 'a', label: 'Ngày dương', type: 'date', def: 'today', show: (v) => v.k === 'sl' }, { id: 'd', label: 'Ngày âm', type: 'number', def: '10', show: (v) => v.k === 'ls' }, { id: 'm', label: 'Tháng âm', type: 'number', def: '3', show: (v) => v.k === 'ls' }, { id: 'y', label: 'Năm âm', type: 'number', def: '2027', show: (v) => v.k === 'ls' }, { id: 'leap', label: 'Tháng nhuận', type: 'check', def: '', show: (v) => v.k === 'ls' }],
    compute(v) {
      let d: number, m: number, y: number;
      if (v.k === 'sl') { if (!isISO(v.a)) return 'Chọn ngày dương.'; [y, m, d] = v.a.split('-').map(Number); }
      else { if (!(v.y >= 1900 && v.y <= 2199)) return 'Năm từ 1900 đến 2199.'; const s = lunarToSolar(v.d, v.m, v.y, !!v.leap); if (!s) return v.leap ? `Năm ${v.y} không có tháng ${v.m} nhuận hoặc ngày không tồn tại.` : 'Ngày âm này không tồn tại.'; [d, m, y] = s; }
      const l = solarToLunar(d, m, y), iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, jd = jdFromDate(d, m, y), sol = `${weekday(iso)}, ${vn(iso)}`, lu = `${l.d}/${l.m}${l.leap ? ' nhuận' : ''}/${l.y}`;
      return { main: v.k === 'sl' ? { label: 'Âm lịch', value: lu } : { label: 'Dương lịch', value: sol }, rows: [{ label: v.k === 'sl' ? 'Dương lịch' : 'Âm lịch', value: v.k === 'sl' ? sol : lu }, { label: 'Năm', value: canChiYear(l.y) }, { label: 'Tháng', value: canChiMonth(l.m, l.y) }, { label: 'Ngày', value: canChiDay(jd) }] };
    },
  },
  'tinh-tuoi': {
    fields: [{ id: 'a', label: 'Ngày sinh', type: 'date', def: '1995-08-20' }, { id: 'b', label: 'Tính đến ngày', type: 'date', def: 'today' }],
    compute(v) {
      if (!isISO(v.a) || !isISO(v.b) || v.b < v.a) return 'Ngày sinh phải trước ngày tính.';
      const t = ymd(v.a, v.b), [y, m, d] = v.a.split('-').map(Number), l = solarToLunar(d, m, y); const at = (y: number) => { const s = `${y}${v.a.slice(4)}`, ok: boolean = isISO(s); return ok ? s : `${y}-02-28`; }, by = +v.b.slice(0, 4), nx = at(by) < v.b ? at(by + 1) : at(by);
      return { main: { label: 'Tuổi', value: `${t.y} tuổi ${t.m} tháng ${t.d} ngày` }, rows: [{ label: 'Tuổi mụ', value: `${solarToLunar(+v.b.slice(8), +v.b.slice(5, 7), +v.b.slice(0, 4)).y - l.y + 1} tuổi` }, { label: 'Năm sinh âm lịch', value: canChiYear(l.y) }, { label: 'Ngày sinh âm lịch', value: `${l.d}/${l.m}${l.leap ? ' nhuận' : ''}` }, { label: 'Đã sống', value: `${fmt(diffDays(v.a, v.b))} ngày` }, { label: 'Sinh nhật tới', value: `${vn(nx)}, còn ${diffDays(v.b, nx)} ngày` }] };
    },
  },
  'cong-gio-lam': {
    fields: [{ id: 'list', label: 'Giờ vào, giờ ra từng ngày', type: 'area', def: '08:00 17:30\n08:15 18:00\n22:00 06:00', hint: 'Mỗi dòng một ca: giờ vào rồi giờ ra. Ca qua đêm vẫn tính đúng.' }, { id: 'rest', label: 'Nghỉ giữa ca', type: 'number', def: '60', unit: 'phút', optional: true }, { id: 'wage', label: 'Tiền công mỗi giờ', type: 'money', def: '', optional: true }],
    compute(v) {
      let sum = 0; const rows: string[][] = [];
      String(v.list).split('\n').forEach((l, i) => { const m = l.match(/(\d{1,2})[:hg.](\d{0,2})\D+(\d{1,2})[:hg.](\d{0,2})/i); if (!m) return; const a = +m[1] * 60 + +(m[2] || 0), b = +m[3] * 60 + +(m[4] || 0); const n = Math.max(0, ((b - a + 1440) % 1440) - (v.rest || 0)); sum += n; rows.push([String(i + 1), l.trim(), `${Math.floor(n / 60)} giờ ${n % 60} phút`, fmt(n / 60, 2)]); });
      if (!rows.length) return 'Chưa đọc được dòng nào. Viết giờ dạng 08:00 17:30.';
      return { main: { label: 'Tổng giờ làm', value: `${Math.floor(sum / 60)} giờ ${sum % 60} phút` }, rows: [{ label: 'Đổi ra số thập phân', value: `${fmt(sum / 60, 2)} giờ` }, { label: 'Quy ra công 8 giờ', value: `${fmt(sum / 480, 2)} công` }, ...(v.wage > 0 ? [{ label: 'Tiền công', value: money((sum / 60) * v.wage), strong: true }] : [])], table: { head: ['STT', 'Ca', 'Thời gian', 'Giờ'], rows, file: 'gio-lam' } };
    },
  },
  'doi-don-vi': {
    fields: [{ id: 'k', label: 'Loại', type: 'select', def: 'dai', options: [...Object.entries(U).map(([k, u]) => [k, u.name] as [string, string]), ['nhiet', 'Nhiệt độ']] }, { id: 'n', label: 'Giá trị', type: 'number', def: '1' },
      ...Object.keys(U).map((k) => ({ id: `u_${k}`, label: 'Đơn vị', type: 'select' as const, def: U[k].units[Math.min(2, U[k].units.length - 1)][0], options: allUnits(k).map(([a, b]) => [a, b] as [string, string]), show: (v: any) => v.k === k })),
      { id: 'u_nhiet', label: 'Đơn vị', type: 'select', def: 'c', options: [['c', 'Độ C'], ['f', 'Độ F'], ['k', 'Kelvin']], show: (v) => v.k === 'nhiet' }],
    compute(v) {
      if (!Number.isFinite(v.n)) return 'Nhập một số.';
      if (v.k === 'nhiet') { const c = v.u_nhiet === 'c' ? v.n : v.u_nhiet === 'f' ? ((v.n - 32) * 5) / 9 : v.n - 273.15; return { main: { label: 'Độ C', value: `${fmt(c, 2)} °C` }, rows: [{ label: 'Độ F', value: `${fmt((c * 9) / 5 + 32, 2)} °F` }, { label: 'Kelvin', value: `${fmt(c + 273.15, 2)} K` }] }; }
      const us = allUnits(v.k), u = us.find((x) => x[0] === v[`u_${v.k}`]) ?? us[0], base = v.n * u[2], f = (x: number) => { const a = Math.abs(x); if (!a || a >= 0.001) return fmt(x, 6); if (a >= 1e-9) return x.toLocaleString('vi-VN', { maximumSignificantDigits: 5 }); const [m, e] = x.toExponential(4).split('e'); return `${m.replace('.', ',').replace(/,?0+$/, '')} × 10^${e}`; };
      const o = us.filter((x) => x !== u); return { main: { label: o[0][1], value: f(base / o[0][2]) }, rows: o.slice(1).map((x) => ({ label: x[1], value: f(base / x[2]) })) };
    },
  },
  'doc-so-tien': {
    fields: [{ id: 'n', label: 'Số tiền', type: 'money', def: '12.345.000' }, { id: 'u', label: 'Đơn vị', type: 'select', def: 'đồng', options: [['đồng', 'đồng'], ['đồng chẵn', 'đồng chẵn'], ['đô la Mỹ', 'đô la Mỹ'], ['', 'Không ghi đơn vị']] }],
    compute(v) {
      if (!Number.isFinite(v.n)) return 'Nhập một số.'; if (Math.abs(v.n) > 9e15) return 'Số quá lớn.';
      const s = readMoney(v.n, v.u).trim(); return { main: { label: 'Bằng chữ', value: s }, rows: [{ label: 'Bằng số', value: fmt(v.n) }, { label: 'Viết hoa toàn bộ', value: s.toLocaleUpperCase('vi') }, { label: 'Chữ thường', value: `${readNumber(v.n)} ${v.u}`.trim() }] };
    },
  },
};
void today;
