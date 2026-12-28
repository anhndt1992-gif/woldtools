/** Âm lịch Việt Nam (múi giờ +7), theo thuật toán thiên văn của Hồ Ngọc Đức, dựa trên Jean Meeus. */
const { floor: F, sin: S, PI } = Math;
const TZ = 7;
export function jdFromDate(d: number, m: number, y: number) {
  const a = F((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
  return d + F((153 * mm + 2) / 5) + 365 * yy + F(yy / 4) - F(yy / 100) + F(yy / 400) - 32045;
}
export function jdToDate(jd: number): [number, number, number] {
  const a = jd + 32044, b = F((4 * a + 3) / 146097), c = a - F((b * 146097) / 4);
  const d = F((4 * c + 3) / 1461), e = c - F((1461 * d) / 4), m = F((5 * e + 2) / 153);
  return [e - F((153 * m + 2) / 5) + 1, m + 3 - 12 * F(m / 10), b * 100 + d - 4800 + F(m / 10)];
}
function newMoon(k: number) {
  const T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = PI / 180;
  let jd = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3 + 0.00033 * S((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mp = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const f = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  const c = (0.1734 - 0.000393 * T) * S(M * dr) + 0.0021 * S(2 * dr * M) - 0.4068 * S(Mp * dr) + 0.0161 * S(dr * 2 * Mp)
    - 0.0004 * S(dr * 3 * Mp) + 0.0104 * S(dr * 2 * f) - 0.0051 * S(dr * (M + Mp)) - 0.0074 * S(dr * (M - Mp))
    + 0.0004 * S(dr * (2 * f + M)) - 0.0004 * S(dr * (2 * f - M)) - 0.0006 * S(dr * (2 * f + Mp)) + 0.001 * S(dr * (2 * f - Mp)) + 0.0005 * S(dr * (2 * Mp + M));
  const dt = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3 : -0.000278 + 0.000265 * T + 0.000262 * T2;
  return jd + c - dt;
}
function sunLong(jdn: number) {
  const T = (jdn - 2451545.5 - TZ / 24) / 36525, T2 = T * T, dr = PI / 180;
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2, L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  const DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * S(dr * M) + (0.019993 - 0.000101 * T) * S(dr * 2 * M) + 0.00029 * S(dr * 3 * M);
  let L = (L0 + DL) * dr; L -= PI * 2 * F(L / (PI * 2));
  return F((L / PI) * 6);
}
const nmDay = (k: number) => F(newMoon(k) + 0.5 + TZ / 24);
function month11(y: number) {
  const off = jdFromDate(31, 12, y) - 2415021, k = F(off / 29.530588853);
  let nm = nmDay(k); if (sunLong(nm) >= 9) nm = nmDay(k - 1);
  return nm;
}
function leapOffset(a11: number) {
  const k = F((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let last = 0, i = 1, arc = sunLong(nmDay(k + i));
  do { last = arc; i++; arc = sunLong(nmDay(k + i)); } while (arc !== last && i < 14);
  return i - 1;
}
export type Lunar = { d: number; m: number; y: number; leap: boolean };
export function solarToLunar(dd: number, mm: number, yy: number): Lunar {
  const n = jdFromDate(dd, mm, yy), k = F((n - 2415021.076998695) / 29.530588853);
  let start = nmDay(k + 1); if (start > n) start = nmDay(k);
  let a11 = month11(yy), b11 = a11, y: number;
  if (a11 >= start) { y = yy; a11 = month11(yy - 1); } else { y = yy + 1; b11 = month11(yy + 1); }
  const diff = F((start - a11) / 29); let leap = false, m = diff + 11;
  if (b11 - a11 > 365) { const l = leapOffset(a11); if (diff >= l) { m = diff + 10; leap = diff === l; } }
  if (m > 12) m -= 12;
  if (m >= 11 && diff < 4) y -= 1;
  return { d: n - start + 1, m, y, leap };
}
export function lunarToSolar(d: number, m: number, y: number, leap = false): [number, number, number] | null {
  const a11 = month11(m < 11 ? y - 1 : y), b11 = month11(m < 11 ? y : y + 1);
  const k = F(0.5 + (a11 - 2415021.076998695) / 29.530588853);
  let off = m - 11; if (off < 0) off += 12;
  if (b11 - a11 > 365) {
    const l = leapOffset(a11); let lm = l - 2; if (lm < 0) lm += 12;
    if (leap && m !== lm) return null;
    if (leap || off >= l) off += 1;
  } else if (leap) return null;
  const start = nmDay(k + off), next = nmDay(k + off + 1);
  return d < 1 || d > next - start ? null : jdToDate(start + d - 1);
}
const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
export const canChiYear = (y: number) => `${CAN[(y + 6) % 10]} ${CHI[(y + 8) % 12]}`;
export const canChiDay = (jd: number) => `${CAN[(jd + 9) % 10]} ${CHI[(jd + 1) % 12]}`;
export const canChiMonth = (m: number, y: number) => `${CAN[(y * 12 + m + 3) % 10]} ${CHI[(m + 1) % 12]}`;
