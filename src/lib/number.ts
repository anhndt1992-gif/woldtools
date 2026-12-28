const UNIT = '(tỷ|tỉ|ty|triệu|trieu|tr|nghìn|ngàn|nghin|ngan|k)', mulOf = (u: string) => (/^t[ỷỉy]$/.test(u) ? 1e9 : /^tr/.test(u) ? 1e6 : 1e3), MIX = new RegExp(`^(-?)((?:\\d[\\d.,]*${UNIT})+)(\\d{0,3})$`), PART = new RegExp(`(\\d[\\d.,]*)${UNIT}`, 'g');
/** Đọc số theo cách người Việt gõ: 12.500.000 | 12,5 | 15tr | 1tr5 | 1 tỷ 200 triệu | 500k */
export function parseNum(input: string | number | null | undefined): number {
  if (typeof input === 'number') return input;
  let s = String(input ?? '').normalize('NFC').trim().toLowerCase().replace(/[₫đ%\s ]|vnd|vnđ/g, '');
  if (!s) return NaN;
  // "1tr5" là 1,5 triệu; "2 triệu 300 nghìn" cộng từng phần, đơn vị phải nhỏ dần
  const mix = MIX.exec(s), part = mix ? [...mix[2].matchAll(PART)] : [];
  if (mix && (part.length > 1 || mix[4])) {
    let sum = 0, last = Infinity;
    for (const [, v, u] of part) { const m = mulOf(u); if (m >= last) return NaN; sum += parseNum(v) * m; last = m; }
    return (sum + (mix[4] ? Number(`0.${mix[4]}`) * last : 0)) * (mix[1] ? -1 : 1);
  }
  let mul = 1;
  const unit = s.match(new RegExp(`${UNIT}$`));
  if (unit) {
    s = s.slice(0, -unit[1].length);
    mul = mulOf(unit[1]);
  }
  const dots = (s.match(/\./g) || []).length, commas = (s.match(/,/g) || []).length;
  if (dots && commas) {
    s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (commas > 1) s = s.replace(/,/g, '');
  else if (commas === 1) s = s.replace(',', '.');
  else if (dots > 1) s = s.replace(/\./g, '');
  else if (dots === 1 && /^-?[1-9]\d{0,2}\.\d{3}$/.test(s)) s = s.replace('.', '');
  if (!/^-?\d*\.?\d+$|^-?\d+\.$/.test(s)) return NaN;
  return parseFloat(s) * mul;
}

export const fmt = (n: number, digits = 0) =>
  Number.isFinite(n) ? n.toLocaleString('vi-VN', { maximumFractionDigits: digits }) : '';
export const money = (n: number) => (Number.isFinite(n) ? `${fmt(Math.round(n) || 0)} đ` : '');
export const pct = (n: number, digits = 2) => `${fmt(n, digits)}%`;

const D = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
function readThree(n: number, full: boolean): string {
  const h = Math.floor(n / 100), t = Math.floor((n % 100) / 10), u = n % 10, out: string[] = [];
  if (h || full) out.push(D[h], 'trăm');
  if (t > 1) out.push(D[t], 'mươi');
  else if (t === 1) out.push('mười');
  else if (u && (h || full)) out.push('lẻ');
  if (u) out.push(u === 1 && t > 1 ? 'mốt' : u === 5 && t > 0 ? 'lăm' : u === 4 && t > 1 ? 'tư' : D[u]);
  return out.join(' ');
}
/** 1234567 -> "một triệu hai trăm ba mươi tư nghìn năm trăm sáu mươi bảy" */
export function readNumber(value: number): string {
  let n = Math.round(Math.abs(value));
  if (!Number.isSafeInteger(n)) return '';
  if (n === 0) return 'không';
  const parts: string[] = [];
  const below = (x: number, lead: boolean): string => {
    const g = [Math.floor(x / 1e6), Math.floor(x / 1e3) % 1000, x % 1000], names = ['triệu', 'nghìn', ''], o: string[] = [];
    g.forEach((v, i) => { if (v) o.push(`${readThree(v, lead || o.length > 0)}${names[i] ? ' ' + names[i] : ''}`); });
    return o.join(' ');
  };
  const chunks: number[] = [];
  while (n > 0) { chunks.unshift(n % 1e9); n = Math.floor(n / 1e9); }
  chunks.forEach((c, i) => {
    const ty = ' tỷ'.repeat(chunks.length - 1 - i);
    if (c) parts.push(below(c, i > 0) + ty);
  });
  return (value < 0 ? 'âm ' : '') + parts.join(' ').replace(/\s+/g, ' ').trim();
}
export function readMoney(n: number, unit = 'đồng') {
  const s = readNumber(n);
  return s ? `${s[0].toUpperCase()}${s.slice(1)} ${unit}` : '';
}
