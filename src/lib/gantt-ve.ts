import { chu, ngayVN, TEN_TT, thu, type Dong, type DuAn, type KQ, type Lich, type TT } from './gantt';
import { nganh } from './gantt-mau';
import { esc } from './file';

/* Vẽ sơ đồ Gantt thành chuỗi SVG. Màn hình, ảnh PNG và bản in dùng chung một cách vẽ, nên in ra giống hệt cái đang xem. */
export type BoMau = { giay: string; chu: string; mo: string; vien: string; luoi: string; nghi: string; but: string; vang: string; trenVang: string; do: string; xam: string; mui: string; gop: string; tt: Record<TT, string>; hues: string[] };
/** Bảy màu đã kiểm bằng máy cho người khó phân biệt màu, một bộ cho nền sáng, một bộ cho nền tối. Màu đỏ để dành cho việc trễ */
export const SANG: BoMau = { giay: '#ffffff', chu: '#18213a', mo: '#525d75', vien: '#d5dce8', luoi: '#edf1f7', nghi: '#f1f4f9', but: '#1f3fae', vang: '#ffe45c', trenVang: '#12235f', do: '#b3261e', xam: '#7f8dab', mui: '#8a96b0', gop: '#12235f', tt: { xong: '#1a7547', tre: '#b3261e', 'co-tre': '#b3261e', cham: '#a86400', dang: '#257de0', chua: '#7f8dab' }, hues: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2'] };
export const TOI: BoMau = { giay: '#1a2338', chu: '#e7ebf5', mo: '#a9b4cd', vien: '#2f3b5a', luoi: '#232e4a', nghi: '#141c2f', but: '#9db4ff', vang: '#ffe45c', trenVang: '#12235f', do: '#ff9a92', xam: '#8f9dbd', mui: '#7386b0', gop: '#bccbff', tt: { xong: '#7fd6a4', tre: '#ff9a92', 'co-tre': '#ff9a92', cham: '#f0b34a', dang: '#338ced', chua: '#8f9dbd' }, hues: ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef'] };

export type Thang = 'ngay' | 'tuan' | 'thang';
export const PX: Record<Thang, number> = { ngay: 28, tuan: 11, thang: 4 };
export type Khung = { tu: number; den: number; px: number; kieu: Thang; cao: number };
export const DAU = 46;
const thangCua = (n: number) => new Date(n * 864e5), dauThang = (n: number) => { const d = thangCua(n); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / 864e5; }, thangSau = (n: number) => { const d = thangCua(n); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) / 864e5; };
/** Thang nhìn hợp với độ dài dự án */
export const thangHop = (ngay: number, rong: number): Thang => (ngay * PX.ngay <= rong * 1.6 ? 'ngay' : ngay * PX.tuan <= rong * 3 ? 'tuan' : 'thang');
/** Trục ngày tới đâu: dự án quá hạn chưa xong thì kéo tới hôm nay để thấy trễ bao xa */
const cuoiTruc = (k: Pick<KQ, 'kt' | 'nay' | 'tt'>) => (k.tt === 'xong' ? k.kt : Math.max(k.kt, Math.min(k.nay, k.kt + 120)));
export const khung = (k: Pick<KQ, 'bd' | 'kt' | 'nay' | 'tt'>, kieu: Thang, rong: number, cao = 36, px = PX[kieu]): Khung => { const le = kieu === 'ngay' ? 3 : kieu === 'tuan' ? 7 : 15, tu = Math.min(k.bd, Math.max(k.nay, k.bd - 30)) - le, den = Math.max(cuoiTruc(k) + le + Math.ceil(170 / px), tu + Math.ceil(rong / px)); return { tu, den, px, kieu, cao }; };
/** Mức phóng để thấy trọn dự án trong khung nhìn, chừa chỗ cho chữ cạnh thanh cuối */
export function khungVua(k: Pick<KQ, 'bd' | 'kt' | 'nay' | 'tt'>, rong: number, cao = 36): Khung { const KT = cuoiTruc(k), tu = Math.min(k.bd, Math.max(k.nay, k.bd - 30)) - 1, chua = Math.min(150, rong * 0.4), px = Math.min(PX.ngay, Math.max(2.4, (rong - chua) / (KT - tu + 2))); return { tu, den: Math.max(KT + Math.ceil(chua / px), tu + Math.floor(rong / px) - 1), px, kieu: px >= 19 ? 'ngay' : px >= 6.2 ? 'tuan' : 'thang', cao }; }
export const rongKhung = (g: Khung) => Math.round((g.den - g.tu + 1) * g.px);
const X = (g: Khung, n: number) => (n - g.tu) * g.px, r1 = (n: number) => Math.round(n * 10) / 10, T = (x: number, y: number, s: string, f: string, them = '') => `<text x="${r1(x)}" y="${r1(y)}" fill="${f}" ${them}>${esc(s)}</text>`;
/** Cắt chữ cho vừa bề ngang, ước theo cỡ chữ */
export const vua = (s: string, px: number, co = 12) => { const n = Math.max(1, Math.floor(px / (co * 0.55))), c = [...s]; return c.length > n ? `${c.slice(0, n - 1).join('').trim()}…` : s; };

/** Trục thời gian hai tầng */
export function veDau(g: Khung, c: Lich, nay: number, m: BoMau): string {
  const W = rongKhung(g), o: string[] = [`<rect width="${W}" height="${DAU}" fill="${m.giay}"/>`], vach = (n: number, y: number) => o.push(`<path d="M${r1(X(g, n))} ${y}V${DAU}" stroke="${m.vien}"/>`);
  if (g.kieu === 'thang') { for (let a = g.tu; a <= g.den; ) { const y = thangCua(a).getUTCFullYear(), b = Date.UTC(y + 1, 0, 1) / 864e5; vach(a, 0); if ((Math.min(b, g.den + 1) - a) * g.px > 62) o.push(T(X(g, a) + 6, 17, `Năm ${y}`, m.chu, 'font-size="12" font-weight="600"')); a = b; } for (let a = dauThang(g.tu); a <= g.den; a = thangSau(a)) { const s = Math.max(a, g.tu); vach(s, 24); if (thangSau(a) - s > 12) o.push(T(X(g, s) + 5, 39, `T${thangCua(a).getUTCMonth() + 1}`, m.mo, 'font-size="11.5"')); } }
  else {
    for (let a = dauThang(g.tu); a <= g.den; a = thangSau(a)) { const s = Math.max(a, g.tu), w = (Math.min(thangSau(a), g.den + 1) - s) * g.px, d = thangCua(a); vach(s, 0); if (w > 34) o.push(T(X(g, s) + 6, 17, w > 96 ? `Tháng ${d.getUTCMonth() + 1}/${d.getUTCFullYear()}` : `T${d.getUTCMonth() + 1}`, m.chu, 'font-size="12" font-weight="600"')); }
    if (g.kieu === 'ngay') for (let n = g.tu; n <= g.den; n++) { const nghi = !c.lam(n); o.push(n === nay ? `<rect x="${r1(X(g, n) + 3)}" y="26" width="${g.px - 6}" height="18" rx="4" fill="${m.vang}"/>` : '', T(X(g, n) + g.px / 2, 39, String(thangCua(n).getUTCDate()), n === nay ? m.trenVang : nghi ? m.xam : m.mo, `font-size="11.5" text-anchor="middle"${n === nay ? ' font-weight="700"' : ''}`)); }
    else for (let n = g.tu + ((8 - thu(g.tu)) % 7); n <= g.den; n += 7) { const co = nay >= n && nay < n + 7; vach(n, 24); if (co) o.push(`<rect x="${r1(X(g, n) + 2)}" y="26" width="${r1(7 * g.px - 4)}" height="18" rx="4" fill="${m.vang}"/>`); if (n + 6 <= g.den) o.push(T(X(g, n) + 3.5 * g.px, 39, chu(n).slice(5).split('-').reverse().join('/'), co ? m.trenVang : m.mo, `font-size="11.5" text-anchor="middle"${co ? ' font-weight="700"' : ''}`)); }
  }
  return `${o.join('')}<path d="M0 ${DAU - 0.5}H${W}" stroke="${m.vien}"/>`;
}
export type ToMau = 'gd' | 'nguoi' | 'tt';
/** Màu của từng người: bảy người đông việc nhất có màu riêng, còn lại xám */
export function mauNguoi(k: KQ, m: BoMau): Map<string, string> { const d = new Map<string, number>(); for (const r of k.dong) if (!r.nhom && r.v.nguoi.trim()) d.set(r.v.nguoi.trim(), (d.get(r.v.nguoi.trim()) ?? 0) + 1); return new Map([...d].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'vi')).map(([n], i) => [n, m.hues[i] ?? m.xam])); }
export type VeO = { mau: BoMau; to: ToMau; /** nối mũi tên giữa các việc */ noi: boolean; /** viền đỏ đường găng */ gang: boolean; chon?: string; /** bỏ phần chữ cạnh thanh */ tron?: boolean; /** không ghi tên người cạnh thanh */ boTen?: boolean };
/** Phần thân: nền ngày nghỉ, thanh, mũi tên, vạch hôm nay. rows là các dòng đang hiện, đúng thứ tự */
export function veThan(k: KQ, rows: Dong[], g: Khung, o: VeO): string {
  const { mau: m } = o, W = rongKhung(g), H = rows.length * g.cao, s: string[] = [], vt = new Map(rows.map((r, i) => [r.i, i])), ng = o.to === 'nguoi' ? mauNguoi(k, m) : null, mauCua = (r: Dong) => (o.to === 'tt' ? m.tt[r.tt] : ng ? ng.get(r.v.nguoi.trim()) ?? m.xam : m.hues[r.gd % m.hues.length]);
  if (g.kieu !== 'thang') { let a = -1; for (let n = g.tu; n <= g.den + 1; n++) { const nghi = n <= g.den && !k.c.lam(n); if (nghi && a < 0) a = n; if (!nghi && a >= 0) { s.push(`<rect x="${r1(X(g, a))}" width="${r1((n - a) * g.px)}" height="${H}" fill="${m.nghi}"/>`); a = -1; } } }
  else for (let a = thangSau(g.tu); a <= g.den; a = thangSau(a)) s.push(`<path d="M${r1(X(g, a))} 0V${H}" stroke="${m.luoi}"/>`);
  if (g.kieu === 'tuan') for (let n = g.tu + ((8 - thu(g.tu)) % 7); n <= g.den; n += 7) s.push(`<path d="M${r1(X(g, n))} 0V${H}" stroke="${m.luoi}"/>`);
  rows.forEach((r, i) => { if (r.v.id === o.chon) s.push(`<rect y="${i * g.cao}" width="${W}" height="${g.cao}" fill="${m.but}" fill-opacity=".1"/>`); s.push(`<path d="M0 ${(i + 1) * g.cao - 0.5}H${W}" stroke="${m.luoi}"/>`); });
  const xt = r1(X(g, k.nay) + g.px / 2), hienNay = k.nay >= g.tu && k.nay <= g.den, t = (g.cao - 16) / 2 - 1, giua = (i: number) => i * g.cao + g.cao / 2 - 1, trai = (r: Dong) => (r.nhom || r.v.ngay ? X(g, r.bd) : X(g, r.bd) + g.px / 2 - 8), phai = (r: Dong) => (r.nhom || r.v.ngay ? X(g, r.kt + 1) : X(g, r.kt) + g.px / 2 + 8);
  if (hienNay) s.push(`<path d="M${xt} 0V${H}" stroke="${m.but}" stroke-width="2" stroke-dasharray="5 4"/>`);
  if (o.noi) { const at = new Map(k.dong.map((r) => [r.v.id, r])); for (const r of rows) for (const id of r.v.sau) { const p = at.get(id), a = p && vt.get(p.i), b = vt.get(r.i); if (!p || a === undefined || b === undefined || r.nhom) continue; const x1 = phai(p), x2 = trai(r), y1 = giua(a), y2 = giua(b), d = y2 > y1 ? 1 : -1, do_ = o.gang && p.gang && r.gang, mx = do_ ? m.do : m.mui, len = x2 - x1 >= 12; s.push(`<path d="M${r1(x1)} ${y1}${len ? `H${r1(x2 - 7)}V${y2}H${r1(x2 - 2)}` : `h5V${r1(y1 + (d * g.cao) / 2)}H${r1(x2 - 8)}V${y2}h6`}" fill="none" stroke="${mx}" stroke-width="${do_ ? 1.8 : 1.2}" stroke-linejoin="round"/><path d="M${r1(x2 - 1)} ${y2}l-5.5 -3.2v6.4z" fill="${mx}"/>`); } }
  rows.forEach((r, i) => {
    const y = i * g.cao, a = X(g, r.bd), w = Math.max(4, X(g, r.kt + 1) - a), c = mauCua(r), xong = Math.min(100, r.xong) / 100, gang = o.gang && r.gang && !r.nhom, p: string[] = [];
    if (r.v.goc && !r.nhom && r.v.ngay) { const [b, e] = r.v.goc.map((z) => Date.parse(z) / 864e5); if (b !== r.bd || e !== r.kt) p.push(`<rect x="${r1(X(g, b))}" y="${y + g.cao - 8}" width="${r1((e - b + 1) * g.px)}" height="3.5" rx="1.7" fill="${m.xam}"/>`); }
    if (r.nhom) { const h = y + g.cao / 2 - 6; p.push(`<rect x="${r1(a)}" y="${h}" width="${r1(w)}" height="8" rx="2" fill="${m.gop}" fill-opacity=".32"/>`, xong ? `<rect x="${r1(a)}" y="${h}" width="${r1(w * xong)}" height="8" rx="2" fill="${m.gop}"/>` : '', `<path d="M${r1(a)} ${h + 3}v10l6 -5v-5zM${r1(a + w)} ${h + 3}v10l-6 -5v-5z" fill="${m.gop}"/>`); }
    else if (!r.v.ngay) p.push(`<path d="M${r1(a + g.px / 2)} ${giua(i) - 8}l8 8l-8 8l-8 -8z" fill="${xong === 1 ? m.tt.xong : o.to === 'gd' ? m.gop : c}"${gang ? ` stroke="${m.do}" stroke-width="2"` : ''}/>`);
    else p.push(`<rect x="${r1(a + 0.5)}" y="${y + t}" width="${r1(w - 1)}" height="17" rx="4" fill="${m.giay}"/><rect x="${r1(a + 0.5)}" y="${y + t}" width="${r1(w - 1)}" height="17" rx="4" fill="${c}" fill-opacity=".34"/>`, xong ? `<rect x="${r1(a + 0.5)}" y="${y + t}" width="${r1((w - 1) * xong)}" height="17" rx="${Math.min(4, ((w - 1) * xong) / 2)}" fill="${c}"/>` : '', gang ? `<rect x="${r1(a + 0.5)}" y="${y + t}" width="${r1(w - 1)}" height="17" rx="4" fill="none" stroke="${m.do}" stroke-width="2"/>` : '');
    if (!o.tron) { const tre = r.tt === 'tre' ? `Trễ ${k.nay - r.kt} ngày` : r.tt === 'cham' && !r.nhom ? 'Chậm' : '', ct = [!r.nhom && !o.boTen && r.v.nguoi.trim() ? vua(r.v.nguoi.trim(), 130) : '', r.nhom || (r.xong && r.v.ngay) ? `${Math.floor(r.xong)}%` : ''].filter(Boolean).join(', '), x = phai(r) + (r.v.id === o.chon ? 15 : 7); p.push(`<text x="${r1(x)}" y="${y + g.cao / 2 + 3}" font-size="11.5" fill="${m.mo}" stroke="${m.giay}" stroke-width="4" stroke-linejoin="round" paint-order="stroke">${esc(ct)}${tre ? `<tspan fill="${m.tt[r.tt]}" font-weight="600"${ct ? ' dx="6"' : ''}>${tre}</tspan>` : ''}</text>`); }
    const nhan = `${r.ma} ${r.v.ten}: ${ngayVN(r.bd)}${r.kt !== r.bd ? ` tới ${ngayVN(r.kt)}` : ''}${r.nhom || r.v.ngay ? `, ${r.nhom ? r.ngay : r.v.ngay} ngày làm` : ', mốc'}, xong ${Math.floor(r.xong)}%${r.v.nguoi ? `, ${r.v.nguoi}` : ''}. ${TEN_TT[r.tt]}${r.gang ? '. Trễ việc này là cả dự án trễ theo' : r.nhom || r.xong >= 100 ? '' : `. Trễ thêm ${r.du} ngày vẫn kịp`}`;
    s.push(`<g data-v="${esc(r.v.id)}"><title>${esc(nhan)}</title><rect x="${r1(trai(r) - 3)}" y="${y}" width="${r1(phai(r) - trai(r) + 6)}" height="${g.cao}" fill="transparent"/>${p.join('')}</g>`);
  });
  return s.join('');
}
/** Chú thích màu. Tô theo giai đoạn thì tên giai đoạn đã nằm ngay đầu nhóm nên không cần */
export function chuThich(k: KQ, to: ToMau, m: BoMau): [string, string][] {
  if (to === 'tt') return (['xong', 'dang', 'cham', 'tre', 'chua'] as TT[]).filter((t) => k.dong.some((r) => !r.nhom && r.tt === t)).map((t) => [TEN_TT[t], m.tt[t]]);
  if (to === 'nguoi') { const l = [...mauNguoi(k, m)], a: [string, string][] = l.slice(0, m.hues.length).map(([n, c]) => [n, c]); return l.length > a.length || k.dong.some((r) => !r.nhom && !r.v.nguoi.trim()) ? [...a, [l.length > a.length ? 'Người khác' : 'Chưa có người', m.xam]] : a; }
  return [];
}

// ───────── Tờ hoàn chỉnh để tải ảnh hoặc in ─────────
const ngan = (n: number) => { const s = ngayVN(n); return s.slice(0, 6) + s.slice(8); };
const FONT = '"Segoe UI", Roboto, Arial, sans-serif';
export type To = { svg: string; w: number; h: number };
/** Chia dự án thành các tờ ngang; hang = 0 là dồn hết vào một tờ (ảnh PNG) */
export function veTo(d: DuAn, k: KQ, o: Omit<VeO, 'mau'>, hang = 0): To[] {
  const m = SANG, L = 24, cao = 30, cot = [44, 300, 124, 74, 74, 50], trai = cot.reduce((a, b) => a + b, 0), ngay = cuoiTruc(k) - k.bd + 1, W = hang ? 1640 : Math.max(1500, Math.min(3200, trai + 2 * L + ngay * 7 + 200)), rv = W - 2 * L - trai, px = rv / (ngay + Math.max(4, Math.ceil((ngay * 170) / (rv - 170)))), kieu: Thang = px >= 19 ? 'ngay' : px >= 6.2 ? 'tuan' : 'thang';
  const g: Khung = { tu: k.bd - 1, den: k.bd - 2 + Math.floor(rv / px), px, kieu, cao }, trang: Dong[][] = []; const moi = hang || k.dong.length || 1; for (let i = 0; i < Math.max(1, k.dong.length); i += moi) trang.push(k.dong.slice(i, i + moi)); const x = cot.reduce<number[]>((a, w) => [...a, a.at(-1)! + w], [L]), ct = chuThich(k, o.to, m), dinh = 118;
  return trang.map((rows, p) => {
    const H = dinh + DAU + rows.length * cao + 46, s: string[] = [`<rect width="${W}" height="${H}" fill="#fff"/>`, T(L, 42, vua(d.ten || 'Kế hoạch dự án', W - 500, 26), m.gop, 'font-size="26" font-weight="700"'), T(L, 66, [d.cty, d.ql && `Quản lý dự án: ${d.ql}`, nganh(d.nganh).id !== 'trong' && nganh(d.nganh).ten].filter(Boolean).join('   |   '), m.mo, 'font-size="13.5"')];
    ([['Đã xong', `${Math.floor(k.xong)}%`], ['Theo kế hoạch', `${Math.floor(k.kh)}%`], ['Thời gian', `${ngayVN(k.bd)} tới ${ngayVN(k.kt)}`], ['Tình trạng', TEN_TT[k.tt]], ...(k.db > k.kt ? [['Dự kiến xong', ngayVN(k.db)]] : []), ...(k.lech !== null && k.lechDb ? [['So với kế hoạch gốc', `${k.lechDb > 0 ? 'muộn' : 'sớm'} ${Math.abs(k.lechDb)} ngày làm việc`]] : [])] as [string, string][]).reduce((a, [t, v]) => { s.push(T(a, 88, t, m.mo, 'font-size="11.5"'), T(a, 105, v, t === 'Tình trạng' ? m.tt[k.tt] : m.chu, 'font-size="14.5" font-weight="600"')); return a + Math.max(110, v.length * 8.6 + 34); }, L);
    s.push(T(W - L, 42, `Tính đến ${ngayVN(k.nay)}`, m.mo, 'font-size="13" text-anchor="end"')); if (trang.length > 1) s.push(T(W - L, 62, `Tờ ${p + 1}/${trang.length}`, m.mo, 'font-size="13" text-anchor="end"'));
    s.push(`<rect x="${L}" y="${dinh}" width="${trai}" height="${DAU}" fill="${m.gop}"/>`); ['Mã', 'Việc', d.cot, 'Bắt đầu', 'Kết thúc', 'Xong'].forEach((h, i) => s.push(T(x[i] + 7, dinh + 28, vua(h, cot[i] - 10, 12.5), '#fff', 'font-size="12.5" font-weight="600"')));
    s.push(`<g transform="translate(${L + trai} ${dinh})">${veDau(g, k.c, k.nay, m)}</g><g transform="translate(${L + trai} ${dinh + DAU})">${veThan(k, rows, g, { ...o, mau: m, chon: undefined, boTen: true })}</g>`);
    rows.forEach((r, i) => { const y = dinh + DAU + i * cao, b = r.nhom ? ' font-weight="600"' : '', c = r.nhom ? m.gop : m.chu; if (r.nhom) s.push(`<rect x="${L}" y="${y}" width="${trai}" height="${cao}" fill="#e9eefb"/>`); s.push(`<path d="M${L} ${y + cao - 0.5}H${L + trai}" stroke="${m.vien}"/>`, T(x[0] + 7, y + 20, r.ma, m.mo, 'font-size="11.5"'), T(x[1] + 7 + r.v.cap * 12, y + 20, vua(r.v.ten, cot[1] - 14 - r.v.cap * 12, 12.5), c, `font-size="12.5"${b}`), T(x[2] + 7, y + 20, vua(r.v.nguoi, cot[2] - 10), m.mo, 'font-size="12"'), T(x[3] + 7, y + 20, ngan(r.bd), c, `font-size="12"${b}`), T(x[4] + 7, y + 20, ngan(r.kt), c, `font-size="12"${b}`), T(x[5] + 7, y + 20, `${Math.floor(r.xong)}%`, c, `font-size="12"${b}`)); });
    s.push(`<rect x="${L}" y="${dinh}" width="${W - 2 * L}" height="${DAU + rows.length * cao}" fill="none" stroke="${m.vien}"/>`); let a = L; const y = H - 17, o2 = (c: string, t: string, hinh = `<rect x="${a}" y="${y - 10}" width="18" height="11" rx="3" fill="${c}"/>`) => { s.push(hinh, T(a + 25, y, t, m.mo, 'font-size="12"')); a += 25 + t.length * 6.8 + 22; };
    ct.forEach(([t, c]) => o2(c, t)); if (o.to === 'gd') { o2(m.hues[0], 'Phần đã xong'); o2('#b7d5f6', 'Phần còn lại'); } if (o.gang) o2('', 'Đường găng: trễ là cả dự án trễ', `<rect x="${a + 1}" y="${y - 10}" width="17" height="11" rx="3" fill="none" stroke="${m.do}" stroke-width="2"/>`); if (k.dong.some((r) => !r.nhom && !r.v.ngay)) o2('', 'Mốc', `<path d="M${a + 9} ${y - 12}l7 7l-7 7l-7 -7z" fill="${m.gop}"/>`); if (k.dong.some((r) => r.lech)) o2('', `Kế hoạch gốc chốt ngày ${ngayVN(Date.parse(d.chot) / 864e5)}`, `<rect x="${a}" y="${y - 6}" width="18" height="3.5" rx="1.7" fill="${m.xam}"/>`);
    return { w: W, h: H, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family='${FONT}'>${s.join('')}</svg>` };
  });
}
