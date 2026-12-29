import { addDays, vn, weekday } from '@/lib/dates';
import { key } from '@/lib/text';
import { TOOL_MAP, TOOLS, type Tool } from '@/tools/registry';
/** Câu trả lời của hàm phan_tich ở máy chủ, xem supabase/migrations/20261228150000_so_lieu.sql */
export type SoLieu = {
  hom_nay: string; ky: number; tu: string; /** ngày đầu tiên có lượt mở, có đếm khách */ dau: { mo: string | null; so: string | null };
  /** ngày, lượt mở, khách */ ngay: [string, number, number][]; /** slug, kỳ này, kỳ này bỏ hôm nay, kỳ trước, lượt mở có đếm kết quả, làm xong, báo lỗi */ cong_cu: [string, number, number, number, number, number, number][];
  /** loại, khoá, kỳ này, kỳ này bỏ hôm nay, kỳ trước */ nhom: [string, string, number, number, number][]; /** 1 là thứ hai, lượt trung bình */ thu: [number, number][];
  /** loại, gửi trong kỳ, chưa đọc */ gop_y: [string, number, number][]; tai_khoan: [string, number][]; tong: { tai_khoan: number; moi: number; muc: number; gop_y: number; mb: number };
};
export const so = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 1 });
export const KY: [number, string][] = [[7, '7 ngày'], [30, '30 ngày'], [90, '90 ngày'], [365, '1 năm']];
export const TEN: Record<string, string> = {
  moi: 'Khách mới', quay_lai: 'Khách quay lại', dien_thoai: 'Điện thoại', may_tinh_bang: 'Máy tính bảng', may_tinh: 'Máy tính', google: 'Google', facebook: 'Facebook', zalo: 'Zalo', tiktok: 'TikTok', youtube: 'YouTube', coc_coc: 'Cốc Cốc', bing: 'Bing', truc_tiep: 'Vào thẳng', khac: 'Trang khác',
};
/** Kết quả hiện ngay trên màn hình, không cần tải hay chép, nên không đo được "làm xong" */
const XEM = new Set(['so-sanh-word', 'so-sanh-pdf', 'so-sanh-van-ban', 'tim-trong-pdf', 'kiem-tra-file', 'xem-excel', 'doc-ma-qr', 'dem-chu', 'hen-gio', 'gio-the-gioi', 'boc-tham']);
export const doXong = (t: Tool) => t.run !== 'calc' && !XEM.has(t.slug);
const DU = 100, tong = (l: number[]) => l.reduce((a, x) => a + x, 0), chia = (a: number, b: number) => Math.min(100, Math.round((a / b) * 100));

export type SoSanh = { huong: '' | 'tang' | 'giam'; chu: string };
/** Chỉ so những ngày đã trọn. Số nhỏ thì nói thêm bớt mấy lượt, vì phần trăm của vài lượt không nói lên gì */
export function soSanh(nay: number, truoc: number, co: boolean): SoSanh {
  if (!co) return { huong: '', chu: 'chưa có kỳ trước để so' }; const c = nay - truoc, huong = c > 0 ? 'tang' : 'giam';
  if (!c) return { huong: '', chu: 'bằng kỳ trước' }; if (truoc < 20) return { huong, chu: `${c > 0 ? 'thêm' : 'bớt'} ${so(Math.abs(c))} so với kỳ trước` };
  if (Math.abs(c) / truoc < 0.05) return { huong: '', chu: 'gần như kỳ trước' }; if (nay >= truoc * 3) return { huong, chu: `gấp ${so(Math.round((nay / truoc) * 10) / 10)} lần kỳ trước` };
  return { huong, chu: `${c > 0 ? 'tăng' : 'giảm'} ${so(Math.round((Math.abs(c) / truoc) * 100))}% so với kỳ trước` };
}
/** Có đủ kỳ trước để so không: phải đếm từ ngày đầu của kỳ trước */
export const coTruoc = (d: SoLieu, dau: string | null) => !!dau && dau <= addDays(d.hom_nay, 1 - 2 * d.ky);
/** Các khoá của một loại, nhiều xếp trước */
export const nhom = (d: SoLieu, loai: string) => d.nhom.filter((x) => x[0] === loai && x[2] > 0).map(([, k, n]) => ({ k, ten: TEN[k] ?? k, so: n })).sort((a, b) => b.so - a.so);
/** Từ khoá tìm không ra, gộp bản có dấu và không dấu, hiện bản nhiều dấu hơn cho dễ hiểu */
export function tuKhoa(d: SoLieu) { const m = new Map<string, { k: string; ten: string; so: number }>(); for (const x of nhom(d, 'tim')) { const c = m.get(key(x.k)); if (c) { c.so += x.so; if (x.k.normalize('NFD').length > c.k.normalize('NFD').length) c.k = c.ten = x.k; } else m.set(key(x.k), { ...x, ten: x.k }); } return [...m.values()].sort((a, b) => b.so - a.so); }

export type Dong = { t: Tool; so: number; ss: SoSanh; tron: number; truoc: number; mo: number; xong: number; loi: number; /** phần trăm làm xong, null là không đo hoặc chưa đủ lượt */ tyLe: number | null; do: boolean };
/** Đủ mọi công cụ, kể cả công cụ chưa ai mở */
export function bangCongCu(d: SoLieu): Dong[] {
  const m = new Map(d.cong_cu.map((x) => [x[0], x])), co = coTruoc(d, d.dau.mo);
  return TOOLS.map((t) => { const [, n = 0, tron = 0, truoc = 0, mo = 0, xong = 0, loi = 0] = m.get(t.slug) ?? [t.slug], c = doXong(t); return { t, so: n, tron, truoc, ss: soSanh(tron, truoc, co), mo, xong, loi, do: c, tyLe: c && mo >= 20 ? chia(xong, mo) : null }; }).sort((a, b) => b.so - a.so || a.t.name.localeCompare(b.t.name, 'vi'));
}
/** Công cụ hay báo lỗi xếp theo tỉ lệ, chỉ xét công cụ đủ 20 lượt mở để không bị vài lượt đánh lừa */
export const hayLoi = (d: SoLieu) => bangCongCu(d).filter((x) => x.mo >= 20 && x.loi > 0).sort((a, b) => b.loi / b.mo - a.loi / a.mo);
export function tongKy(d: SoLieu) {
  const l = bangCongCu(d), f = l.filter((x) => x.do), mo = tong(f.map((x) => x.mo)), xong = tong(f.map((x) => Math.min(x.xong, x.mo))), K = d.nhom.filter((x) => x[0] === 'khach'), ngay = (n: string) => d.ngay.find((x) => x[0] === n) ?? [n, 0, 0], a = ngay(d.hom_nay), b = ngay(addDays(d.hom_nay, -1));
  const tk = tong(d.tai_khoan.filter((x) => x[0] >= d.tu).map((x) => x[1]));
  return { nay: { mo: a[1], khach: a[2] }, qua: { mo: b[1], khach: b[2] }, luot: tong(d.cong_cu.map((x) => x[1])), ssLuot: soSanh(tong(d.cong_cu.map((x) => x[2])), tong(d.cong_cu.map((x) => x[3])), coTruoc(d, d.dau.mo)), khach: tong(K.map((x) => x[2])), ssKhach: soSanh(tong(K.map((x) => x[3])), tong(K.map((x) => x[4])), coTruoc(d, d.dau.so)), mo, xong, tyLe: mo >= 20 ? chia(xong, mo) : null, tk };
}
/** Một câu tóm lại cả kỳ */
export function tomTat(d: SoLieu): string {
  const t = tongKy(d), l = bangCongCu(d).filter((x) => x.so); if (!t.luot && !t.khach) return `Chưa có lượt nào trong ${tenKy(d)} qua.`;
  return `${tenKy(d, true)} qua web có ${t.khach ? `${so(t.khach)} lượt khách, ` : ''}${so(t.luot)} lượt mở công cụ${t.ssLuot.huong ? `, ${t.ssLuot.chu}` : ''}.${l.length && t.luot >= DU ? ` Dùng nhiều nhất là ${l.slice(0, 3).map((x) => x.t.name).join(', ')}.` : ''}`;
}
const tenKy = (d: SoLieu, hoa = false) => { const s = d.ky === 365 ? 'một năm' : `${d.ky} ngày`; return hoa ? s[0].toUpperCase() + s.slice(1) : s; };

export type Cot = { nhan: string; dai: string; /** null là ngày chưa bắt đầu đếm */ so: number | null; do?: boolean };
/** Số liệu vẽ cột: tới 30 ngày thì mỗi ngày một cột, dài hơn thì mỗi tuần một cột. o: 1 là lượt mở, 2 là khách */
export function theoNgay(d: SoLieu, o: 1 | 2): Cot[] {
  const dau = o === 1 ? d.dau.mo : d.dau.so, m = new Map(d.ngay.map((x) => [x[0], x[o]])), b = d.ky > 31 ? 7 : 1, max = Math.floor((d.ky + b - 1) / b) - (d.ky === 365 ? 1 : 0); if (!dau) return [];
  const out: Cot[] = [];
  for (let i = 0; i < max; i++) {
    const cuoi = addDays(d.hom_nay, -i * b), ds = [...Array(b)].map((_, j) => addDays(cuoi, j - b + 1)), co = ds.filter((x) => x >= dau); if (!co.length && i >= 7) break;
    out.unshift({ nhan: vn(ds[0]).slice(0, 5), dai: b === 1 ? `${weekday(cuoi)}, ${vn(cuoi)}` : `${vn(ds[0]).slice(0, 5)} tới ${vn(cuoi)}`, so: co.length ? tong(co.map((x) => m.get(x) ?? 0)) : null, do: !i });
  }
  return out;
}
export const theoGio = (d: SoLieu): Cot[] => { const m = new Map(nhom(d, 'gio').map((x) => [x.k, x.so])); return m.size ? [...Array(24)].map((_, i) => ({ nhan: `${i}h`, dai: `${i} giờ tới ${i + 1} giờ`, so: m.get(String(i).padStart(2, '0')) ?? 0 })) : []; };
const THU = ['Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy', 'Chủ nhật'];
export const theoThu = (d: SoLieu): Cot[] => { const m = new Map(d.thu); return d.thu.some((x) => x[1]) ? THU.map((n, i) => ({ nhan: i < 6 ? `T${i + 2}` : 'CN', dai: `${n}, trung bình`, so: m.has(i + 1) ? Math.round(m.get(i + 1)! * (m.get(i + 1)! < 10 ? 10 : 1)) / (m.get(i + 1)! < 10 ? 10 : 1) : null })) : []; };
/** Ba giờ liền nhau đông nhất, cần đủ lượt mới kết luận */
export function gioDong(d: SoLieu): string {
  const g = theoGio(d).map((x) => x.so ?? 0), n = tong(g); if (n < 50) return ''; let a = 0; for (let i = 1; i < 22; i++) if (g[i] + g[i + 1] + g[i + 2] > g[a] + g[a + 1] + g[a + 2]) a = i;
  return `Đông nhất từ ${a} tới ${a + 3} giờ, chiếm ${chia(g[a] + g[a + 1] + g[a + 2], n)}% lượt mở.`;
}
export function thuDong(d: SoLieu): string { const l = [...d.thu].sort((a, b) => b[1] - a[1]); return tongKy(d).luot < DU || l.length < 7 || !l[0][1] ? '' : `Đông nhất là ${THU[l[0][0] - 1].toLowerCase()}, vắng nhất là ${THU[l[6][0] - 1].toLowerCase()}.`; }

export type Nhac = { ma: string; muc: 'gap' | 'xem' | 'tot'; bt: string; chu: string; lam: string; /** chữ trên nút, nơi tới; bắt đầu bằng # là sang tab khác */ nut?: [string, string] };
/** Việc nên để ý, rút thẳng từ số. timRa cho biết từ khoá giờ đã tìm ra công cụ chưa. Dưới 100 lượt thì chỉ nhắc việc chờ xử lý, không suy diễn */
export function nenDeY(d: SoLieu, timRa: (q: string) => boolean): { l: Nhac[]; thieu: boolean } {
  const l: Nhac[] = [], t = tongKy(d), chua = (k: string) => d.gop_y.find((x) => x[0] === k)?.[2] ?? 0, qmk = chua('quen_mat_khau'), khac = d.tong.gop_y - qmk, loi = chua('loi'), link = (x: Dong): [string, string] => ['Mở công cụ', `/cong-cu/${x.t.slug}`];
  if (qmk > 0) l.push({ ma: 'mat-khau', muc: 'gap', bt: 'u-khoa', chu: `${qmk} người đang chờ đặt lại mật khẩu.`, lam: 'Lấy email trong Góp ý, rồi vào Tài khoản bấm Đặt lại mật khẩu.', nut: ['Xem góp ý', '#gop-y'] });
  if (khac > 0) l.push({ ma: 'gop-y', muc: loi ? 'gap' : 'xem', bt: 'u-gop-y', chu: `${khac} góp ý chưa đọc${loi ? `, trong đó ${loi} báo lỗi` : ''}.`, lam: loi ? 'Đọc phần báo lỗi trước, trả lời nếu họ có để lại liên hệ.' : 'Đọc rồi bấm Đã xem.', nut: ['Xem góp ý', '#gop-y'] });
  if (d.tong.mb >= 400) l.push({ ma: 'day', muc: 'gap', bt: 'u-canh-bao', chu: `Dữ liệu đã dùng ${so(d.tong.mb)} trên 500 MB.`, lam: 'Xoá bớt góp ý cũ, hoặc tính chuyện nâng gói máy chủ.' });
  const thieu = t.luot < DU; if (thieu) return { l, thieu };
  const ds = bangCongCu(d), hay = hayLoi(d).filter((x) => x.loi >= 5 && x.loi / x.mo >= 0.1).slice(0, 3), daNeu = new Set(hay.map((x) => x.t.slug));
  for (const x of hay) l.push({ ma: `loi-${x.t.slug}`, muc: 'gap', bt: 'u-canh-bao', chu: `${x.t.name}: ${so(x.loi)} trong ${so(x.mo)} lượt mở gặp báo lỗi (${chia(x.loi, x.mo)}%).`, lam: 'Thử lại bằng file nặng, file có mật khẩu, và thử trên điện thoại.', nut: link(x) });
  if (t.mo >= 200 && !t.xong) l.push({ ma: 'dem', muc: 'xem', bt: 'u-canh-bao', chu: 'Chưa ghi được lượt làm xong nào dù nhiều người mở công cụ.', lam: 'Có thể phần đếm đang hỏng. Tải thử một file rồi xem số có nhảy không.' });
  else if (t.mo >= DU && t.xong >= 20) for (const x of ds.filter((x) => x.do && x.t.ext && x.mo >= 30 && !daNeu.has(x.t.slug) && x.xong / x.mo < t.xong / t.mo / 2).sort((a, b) => b.mo - a.mo).slice(0, 2)) l.push({ ma: `it-${x.t.slug}`, muc: 'xem', bt: 'u-tai', chu: `${x.t.name}: ${so(x.mo)} lượt mở nhưng chỉ ${so(x.xong)} lượt làm xong (${chia(x.xong, x.mo)}%, cả web là ${t.tyLe}%).`, lam: 'Đi thử từng bước như người mới, xem chỗ nào khó hiểu hoặc chờ lâu.', nut: link(x) });
  const tk = tuKhoa(d).filter((x) => x.so >= 5 && !timRa(x.k)).slice(0, 3);
  if (tk.length) l.push({ ma: 'tim', muc: 'xem', bt: 'u-tim-khong-ra', chu: `Nhiều người tìm ${tk.map((x) => `“${x.k}” (${so(x.so)} lượt)`).join(', ')} mà không ra.`, lam: 'Làm thêm công cụ này, hoặc thêm từ khoá nếu đã có thứ tương tự.', nut: ['Xem từ khoá', '#nguoi-dung'] });
  if (coTruoc(d, d.dau.mo)) {
    const nay = tong(d.cong_cu.map((x) => x[2])), truoc = tong(d.cong_cu.map((x) => x[3])), g = d.nhom.filter((x) => x[0] === 'nguon' && x[4] >= 20 && x[3] < x[4]).sort((a, b) => a[3] - a[4] - (b[3] - b[4]))[0];
    if (truoc >= DU && nay <= truoc * 0.7) l.push({ ma: 'giam', muc: 'xem', bt: 'u-giam', chu: `Lượt mở công cụ ${soSanh(nay, truoc, true).chu}.${g && coTruoc(d, d.dau.so) ? ` Khách từ ${TEN[g[1]]} giảm nhiều nhất.` : ''}`, lam: 'Xem có trùng dịp lễ không, và thử mở web trên điện thoại xem có gì trục trặc.' });
    const x = ds.filter((x) => x.tron >= 30 && x.truoc >= 10 && x.tron >= x.truoc * 1.5).sort((a, b) => b.tron / b.truoc - a.tron / a.truoc)[0];
    if (x) l.push({ ma: `tang-${x.t.slug}`, muc: 'tot', bt: 'u-tang', chu: `${x.t.name} ${x.ss.chu}: ${so(x.tron)} lượt, trước là ${so(x.truoc)}.`, lam: 'Đang có nhu cầu. Kiểm tra lại cho kỹ và đưa ra chỗ dễ thấy.', nut: link(x) });
  }
  const vang = ds.filter((x) => !x.so).length; if (d.ky >= 90 && t.luot >= 500 && vang && d.dau.mo && d.dau.mo <= d.tu) l.push({ ma: 'vang', muc: 'xem', bt: 'u-luoi', chu: `${vang} công cụ chưa ai mở trong ${tenKy(d)} qua.`, lam: 'Xem lại tên và từ khoá, hoặc bỏ bớt cho gọn.', nut: ['Xem danh sách', '#cong-cu'] });
  return { l, thieu };
}
export const tenCongCu = (s: string) => TOOL_MAP[s]?.name ?? s;
