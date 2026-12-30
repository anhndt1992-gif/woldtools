import { isISO, nghiLe, today, vn } from './dates';

/* Kế hoạch tiến độ dự án: cách lưu, cách tính ngày, đường găng, đánh giá nhanh chậm.
   Ở đây không có giao diện. Trang web, file Excel và phép thử cùng dùng một bộ quy tắc này.
   Ngày bên trong tính bằng số nguyên (số ngày kể từ 1/1/1970) để không lệch múi giờ. */

export type Tuan = 'mon-fri' | 'mon-sat' | 'all';
export type Viec = {
  id: string; ten: string; /** 0 giai đoạn, 1 việc, 2 việc nhỏ */ cap: number; nguoi: string;
  /** ngày bắt đầu, chỉ dùng khi việc không chờ việc nào */ bd: string; /** số ngày làm, 0 là mốc */ ngay: number; /** 0 tới 100 */ xong: number;
  /** mã các việc phải xong trước */ sau: string[]; /** chờ thêm mấy ngày làm việc, số âm là làm gối đầu */ cho: number; ghi: string; /** bắt đầu, kết thúc lúc chốt kế hoạch gốc */ goc: [string, string] | null;
};
export type DuAn = {
  ten: string; nganh: string; cty: string; ql: string; tuan: Tuan; /** nghỉ ngày lễ */ le: boolean; /** ngày công ty nghỉ thêm */ nghi: string[];
  /** tên cột người làm: Người làm, Đội thi công, Bộ phận */ cot: string; viec: Viec[]; /** ngày chốt kế hoạch gốc */ chot: string; /** mã file Google Trang tính đã đưa lên */ gg: string; /** giờ đưa lên lần cuối */ ggLuc: string;
};
export const TOI_DA = 300, SO_KE_HOACH = 40;
export const TUAN: [Tuan, string][] = [['mon-fri', 'Thứ hai tới thứ sáu'], ['mon-sat', 'Thứ hai tới thứ bảy'], ['all', 'Cả tuần']];

/** Ngày dùng được trong kế hoạch. Gõ nhầm 05/01/27 thành năm 0027 thì không nhận, kẻo cả dự án trải dài hai nghìn năm */
export const NGAY_DAU = '2000-01-01', NGAY_CUOI = '2100-12-31';
export const ngayOn = (s: unknown): s is string => isISO(s) && s >= NGAY_DAU && s <= NGAY_CUOI;
/** Ô chọn ngày chỉ cho gõ trong quãng này */
export const O_NGAY = { type: 'date', min: NGAY_DAU, max: NGAY_CUOI } as const, NGAY_SAI = 'Ngày này không dùng được. Xem lại số năm, ví dụ 05/01/2027.';
export const so = (s: string) => Math.round(Date.parse(`${s}T00:00:00Z`) / 864e5);
export const chu = (n: number) => new Date(n * 864e5).toISOString().slice(0, 10);
export const ngayVN = (n: number) => vn(chu(n));
/** 0 là chủ nhật */
export const thu = (n: number) => (((n + 4) % 7) + 7) % 7;

// ───────── Lưu và đọc lại ─────────
export type Luu = Record<string, string | number | boolean | string[]>;
const S = (v: unknown, n = 200) => (typeof v === 'string' ? v.replace(/[\t\r\n]+/g, ' ').slice(0, n) : ''), kep = (n: number, a: number, b: number, d = a) => (Number.isFinite(n) ? Math.min(b, Math.max(a, Math.round(n))) : d);
export const maMoi = (co: Set<string>) => { for (;;) { const m = Math.random().toString(36).slice(2, 6).padEnd(4, '0'); if (!co.has(m)) { co.add(m); return m; } } };
export const viecMoi = (x: Partial<Viec> & { id: string }): Viec => ({ ten: '', cap: 1, nguoi: '', bd: today(), ngay: 1, xong: 0, sau: [], cho: 0, ghi: '', goc: null, ...x });
export const duAnMoi = (x: Partial<DuAn> = {}): DuAn => ({ ten: '', nganh: 'trong', cty: '', ql: '', tuan: 'mon-sat', le: true, nghi: [], cot: 'Người làm', viec: [], chot: '', gg: '', ggLuc: '', ...x });
/** Mỗi việc một dòng chữ, các ô cách nhau bằng tab: gọn hơn nhiều so với lưu từng tên ô, vì một mục trong tài khoản chỉ được 90 KB */
export const goi = (d: DuAn): Luu => ({ ten: d.ten, nganh: d.nganh, cty: d.cty, ql: d.ql, tuan: d.tuan, le: d.le, nghi: d.nghi, cot: d.cot, chot: d.chot, gg: d.gg, gg_luc: d.ggLuc, viec: d.viec.map((v) => [v.id, S(v.ten), v.cap, S(v.nguoi, 80), v.bd, v.ngay, v.xong, v.sau.join(','), v.cho, S(v.ghi, 500), v.goc?.join('/') ?? ''].join('\t')) });
export function mo(x: Luu): DuAn {
  const co = new Set<string>(), viec = (Array.isArray(x.viec) ? x.viec : []).slice(0, TOI_DA).map((r): Viec => {
    const [id, ten = '', cap, nguoi = '', bd = '', ngay, xong, sau = '', cho, ghi = '', goc = ''] = String(r).split('\t'), g = goc.split('/'), ma = id && !co.has(id) ? (co.add(id), id) : maMoi(co);
    return { id: ma, ten, cap: kep(+cap, 0, 2), nguoi, bd: ngayOn(bd) ? bd : today(), ngay: kep(+ngay, 0, 999, 1), xong: kep(+xong, 0, 100), sau: sau.split(',').filter(Boolean), cho: kep(+cho, -99, 365, 0), ghi, goc: ngayOn(g[0]) && ngayOn(g[1]) ? [g[0], g[1]] : null };
  });
  return donSau(duAnMoi({ ten: S(x.ten, 120), nganh: S(x.nganh, 30) || 'trong', cty: S(x.cty, 120), ql: S(x.ql, 80), tuan: TUAN.some(([k]) => k === x.tuan) ? (x.tuan as Tuan) : 'mon-sat', le: x.le !== false, nghi: (Array.isArray(x.nghi) ? x.nghi : []).filter(ngayOn).slice(0, 60), cot: S(x.cot, 30) || 'Người làm', viec: chuanCap(viec), chot: ngayOn(x.chot) ? x.chot : '', gg: S(x.gg, 100), ggLuc: S(x.gg_luc, 40) }));
}
/** Bỏ các mối nối trỏ vào việc không còn */
export function donSau(d: DuAn): DuAn { const co = new Set(d.viec.map((v) => v.id)); return { ...d, viec: d.viec.map((v) => (v.sau.every((s) => co.has(s) && s !== v.id) ? v : { ...v, sau: v.sau.filter((s) => co.has(s) && s !== v.id) })) }; }

/** Gỡ chỗ chờ vòng tròn mà chỉ bỏ đúng mối nối gây vòng. Mối nối có trong `uu` được giữ trước; việc nào bị bỏ hết thì lấy lại mối nối cũ của nó. Việc có mối nối bị bỏ được ghi vào `bo` để báo người dùng */
export function goVong(d: DuAn, uu: Viec[] = [], bo: Viec[] = []): DuAn {
  if (!xep(d).vong.length) return d; const l = d.viec, at = new Map(l.map((v, i) => [v.id, i])), cu = new Map(uu.map((v) => [v.id, v.sau])), sau: string[][] = l.map(() => []), hu = new Set<number>();
  // Chờ một giai đoạn nghĩa là chờ mọi việc bên trong nó
  const la = (i: number) => { const e = cuoi(l, i), r: number[] = []; for (let j = i; j < e; j++) if (cuoi(l, j) === j + 1) r.push(j); return r; };
  const toi = (dau: number, dich: number) => { const q = la(dau), qua = new Set(q); for (const j of q) { if (j === dich) return true; for (const s of sau[j]) for (const x of la(at.get(s)!)) if (!qua.has(x)) { qua.add(x); q.push(x); } } return false; };
  const them = (i: number, s: string) => { const k = at.get(s); if (k === undefined || toi(k, i)) return false; sau[i].push(s); return true; };
  const noi_ = l.flatMap((v, i) => v.sau.map((s) => [i, s] as const)), co = ([i, s]: readonly [number, string]) => !!cu.get(l[i].id)?.includes(s); for (const x of [...noi_.filter(co), ...noi_.filter((y) => !co(y))]) if (!them(...x)) hu.add(x[0]);
  for (const i of hu) { if (!sau[i].length) for (const s of cu.get(l[i].id) ?? []) them(i, s); bo.push(l[i]); }
  return { ...d, viec: l.map((v, i) => (hu.has(i) ? { ...v, sau: sau[i], cho: sau[i].length ? v.cho : 0 } : v)) };
}

// ───────── Lịch làm việc ─────────
export type Lich = { lam: (n: number) => boolean; /** tên ngày nghỉ, nếu là ngày lễ hay ngày công ty nghỉ */ ten: (n: number) => string | undefined; nam: (y: number) => Map<number, string> };
export function lich(d: Pick<DuAn, 'tuan' | 'le' | 'nghi'>): Lich {
  const nho = new Map<number, Map<number, string>>(), them = new Set(d.nghi.map(so));
  const nam = (y: number) => { let m = nho.get(y); if (!m) { m = new Map(d.le && y >= 1990 && y <= 2150 ? [...nghiLe(y, d.tuan)].map(([s, n]) => [so(s), n]) : []); for (const n of them) if (+chu(n).slice(0, 4) === y && !m.has(n)) m.set(n, 'Công ty nghỉ'); nho.set(y, m); } return m; };
  const ten = (n: number) => nam(new Date(n * 864e5).getUTCFullYear()).get(n), tuan = (n: number) => { const t = thu(n); return d.tuan === 'all' || (t !== 0 && (t !== 6 || d.tuan === 'mon-sat')); };
  return { nam, ten, lam: (n) => tuan(n) && !ten(n) };
}
/** Đi n ngày làm việc kể từ s, không tính s. Trùng hàm WORKDAY.INTL của Excel, kể cả n = 0 và n âm */
export function buoc(c: Lich, s: number, n: number) { const d = n < 0 ? -1 : 1; let i = Math.abs(n), x = s; for (let g = 0; i > 0 && g < 9000; g++) { x += d; if (c.lam(x)) i--; } return x; }
/** Số ngày làm việc từ a tới b, tính cả hai đầu. Trùng NETWORKDAYS.INTL */
export function dem(c: Lich, a: number, b: number) { if (a > b) return 0; let k = 0; for (let x = a; x <= b; x++) if (c.lam(x)) k++; return k; }

// ───────── Xếp lịch ─────────
export type TT = 'xong' | 'tre' | 'cham' | 'co-tre' | 'dang' | 'chua';
export const TEN_TT: Record<TT, string> = { xong: 'Xong', tre: 'Trễ hạn', cham: 'Đang chậm', 'co-tre': 'Có việc trễ', dang: 'Đang làm', chua: 'Chưa tới' };
export type Dong = {
  v: Viec; i: number; /** 1, 1.2, 1.2.3 */ ma: string; nhom: boolean; /** dòng cha, -1 là không có */ cha: number; /** giai đoạn thứ mấy, để tô màu */ gd: number;
  bd: number; kt: number; /** số ngày làm của việc, hoặc từ đầu tới cuối giai đoạn */ ngay: number; xong: number; /** đáng lẽ phải xong bao nhiêu phần trăm tính tới hết hôm nay */ kh: number; tt: TT;
  /** kết thúc muộn hơn kế hoạch gốc mấy ngày làm việc, âm là sớm hơn */ lech: number | null; /** còn trễ được mấy ngày mà dự án vẫn xong đúng hẹn */ du: number; gang: boolean;
  /** dự báo ngày xong: phần chưa làm tính từ hôm nay trở đi */ db: number;
};
export type KQ = { dong: Dong[]; bd: number; kt: number; xong: number; kh: number; tt: TT; lech: number | null; /** dự báo ngày xong cả dự án, không bao giờ sớm hơn lịch */ db: number; /** dự báo muộn hơn (âm là sớm hơn) mấy ngày làm việc, so với kế hoạch gốc nếu đã chốt, không thì so với lịch */ lechDb: number; /** việc đang chờ vòng tròn lẫn nhau */ vong: string[]; c: Lich; nay: number };

/** Các dòng con, cháu của dòng i nằm liền ngay dưới nó */
export const cuoi = (l: Pick<Viec, 'cap'>[], i: number) => { let j = i + 1; while (j < l.length && l[j].cap > l[i].cap) j++; return j; };
/** Cấp chỉ được sâu hơn dòng trên một bậc, dòng đầu luôn ở cấp ngoài cùng */
export const chuanCap = (l: Viec[]) => { let t = -1; return l.map((v) => { const cap = Math.min(v.cap, t + 1); t = cap; return cap === v.cap ? v : { ...v, cap }; }); };
/** Trễ quá một ngày công so với kế hoạch mới gọi là chậm, để việc ngắn không báo động nhầm */
const danhGia = (xong: number, kh: number, ngay: number, bd: number, kt: number, nay: number): TT => (xong >= 100 ? 'xong' : nay > kt ? 'tre' : ((kh - xong) / 100) * ngay > 1 ? 'cham' : nay < bd && !xong ? 'chua' : 'dang');

/** Cách việc trước mấy ngày làm */
const nhich = (v: Viec) => (v.ngay ? 1 : 0) + v.cho;
export function xep(d: DuAn, homNay = today()): KQ {
  const c = lich(d), l = d.viec, n = l.length, nay = so(homNay), at = new Map(l.map((v, i) => [v.id, i])), vong = new Set<string>();
  const nhom = l.map((v, i) => i + 1 < n && l[i + 1].cap > v.cap), cha: number[] = [], het = l.map((_, i) => cuoi(l, i)), ma: string[] = [], gd: number[] = [], dem_: number[] = [], tren: number[] = [];
  l.forEach((v, i) => { tren.length = v.cap; cha[i] = v.cap ? tren[v.cap - 1] ?? -1 : -1; tren[v.cap] = i; dem_.length = v.cap + 1; dem_[v.cap] = (dem_[v.cap] ?? 0) + 1; ma[i] = Array.from(dem_, (x) => x ?? 1).join('.'); gd[i] = (dem_[0] ?? 1) - 1; });
  // Ngày sớm nhất: đi ngược theo các việc phải xong trước
  const bd: number[] = Array(n), kt: number[] = Array(n), st = new Uint8Array(n);
  const tinh = (i: number): void => {
    if (st[i] === 2) return; if (st[i] === 1) { vong.add(l[i].id); return; } st[i] = 1; const v = l[i];
    if (nhom[i]) { let a = Infinity, b = -Infinity; for (let j = i + 1; j < het[i]; j++) if (!nhom[j]) { tinh(j); if (st[j] === 2) { a = Math.min(a, bd[j]); b = Math.max(b, kt[j]); } } bd[i] = Number.isFinite(a) ? a : so(v.bd); kt[i] = Number.isFinite(b) ? b : bd[i]; }
    else {
      const p = v.sau.map((s) => at.get(s)).filter((k): k is number => k !== undefined && k !== i); let m = -Infinity; for (const k of p) { tinh(k); if (st[k] === 2) m = Math.max(m, kt[k]); else vong.add(v.id); }
      // Việc sau bắt đầu ngày làm kế tiếp. Mốc không chiếm ngày nào nên rơi đúng vào ngày việc trước xong
      const x = Number.isFinite(m) ? buoc(c, m, nhich(v)) : so(v.bd); bd[i] = c.lam(x) ? x : buoc(c, x, 1); kt[i] = v.ngay ? buoc(c, bd[i] - 1, v.ngay) : bd[i];
    }
    st[i] = 2;
  };
  for (let i = 0; i < n; i++) tinh(i);
  const la = l.map((_, i) => i).filter((i) => !nhom[i]), D = la.length ? Math.min(...la.map((i) => bd[i])) : nay, K = la.length ? Math.max(...la.map((i) => kt[i])) : nay;
  // Ngày muộn nhất: đi xuôi theo các việc chờ mình. Ai chờ cả giai đoạn thì mọi việc trong giai đoạn đều phải kịp
  const sauTa: number[][] = l.map(() => []), muon: (number | undefined)[] = Array(n), dang = new Uint8Array(n);
  for (const i of la) for (const s of l[i].sau) { const k = at.get(s); if (k === undefined || k === i) continue; for (let j = nhom[k] ? k + 1 : k; j < (nhom[k] ? het[k] : k + 1); j++) if (!nhom[j] && j !== i) sauTa[j].push(i); }
  // Dự báo: việc xong rồi giữ nguyên, việc chưa xong thì phần còn lại làm từ hôm nay, việc sau dời theo
  const bao: (number | undefined)[] = Array(n);
  const duBao = (i: number): number => {
    if (bao[i] !== undefined) return bao[i]!; bao[i] = kt[i]; const v = l[i]; if (nhom[i]) { let b = -Infinity; for (let j = i + 1; j < het[i]; j++) if (!nhom[j]) b = Math.max(b, duBao(j)); return (bao[i] = Number.isFinite(b) ? b : kt[i]); }
    if (v.xong >= 100) return kt[i]; let m = -Infinity; if (!v.xong) for (const s of v.sau) { const k = at.get(s); if (k !== undefined && k !== i) m = Math.max(m, duBao(k)); }
    // Phần trăm là số tròn nên 3 ngày xong 1 ghi là 33%: chừa một chút kẻo tính dư ra một ngày
    const som = Math.max(nay, bd[i], Number.isFinite(m) ? buoc(c, m, nhich(v)) : -Infinity), con = Math.ceil((v.ngay * (100 - v.xong)) / 100 - Math.min(0.3, v.ngay * 0.005)); return (bao[i] = Math.max(kt[i], con > 0 ? buoc(c, som - 1, con) : c.lam(som) ? som : buoc(c, som, 1)));
  };
  const LF = (i: number): number => { if (muon[i] !== undefined) return muon[i]!; if (dang[i]) return K; dang[i] = 1; let m = K; for (const s of sauTa[i]) { const f = LF(s), ls = l[s].ngay ? buoc(c, f + 1, -l[s].ngay) : f; m = Math.min(m, buoc(c, ls, -nhich(l[s]))); } dang[i] = 0; return (muon[i] = m); };
  const dong = l.map((v, i): Dong => {
    const g = v.goc && !nhom[i] ? ([so(v.goc[0]), so(v.goc[1])] as const) : null, f = nhom[i] ? K : LF(i), du = nhom[i] ? 0 : f <= kt[i] ? 0 : dem(c, kt[i] + 1, f);
    // Có kế hoạch gốc thì so với kế hoạch gốc: dời ngày sau khi chốt không làm mất phần đang chậm
    const [a, b] = g ?? [bd[i], kt[i]], kh = nay < a ? 0 : nay >= b ? 100 : Math.round((dem(c, a, nay) / Math.max(1, dem(c, a, b))) * 100);
    return { v, i, ma: ma[i], nhom: nhom[i], cha: cha[i], gd: gd[i], bd: bd[i], kt: kt[i], ngay: nhom[i] ? dem(c, bd[i], kt[i]) : v.ngay, xong: v.xong, kh, tt: danhGia(v.xong, kh, v.ngay, bd[i], kt[i], nay), lech: g ? (kt[i] >= g[1] ? dem(c, g[1] + 1, kt[i]) : -dem(c, kt[i] + 1, g[1])) : null, du, gang: !nhom[i] && du === 0 && v.xong < 100, db: duBao(i) };
  });
  // Giai đoạn và cả dự án: cộng theo số ngày làm, việc dài nặng hơn việc ngắn
  const gop = (x: Dong[]) => { const w = x.reduce((a, r) => a + r.v.ngay, 0), tb = (f: (r: Dong) => number) => (x.length ? (w ? x.reduce((a, r) => a + f(r) * r.v.ngay, 0) / w : x.reduce((a, r) => a + f(r), 0) / x.length) : 0); return { xong: x.length && x.every((r) => r.xong >= 100) ? 100 : Math.min(99.9, tb((r) => r.xong)), kh: tb((r) => r.kh) }; };
  const tinhTT = (x: Dong[], g: { xong: number; kh: number }, a: number, b: number): TT => (!x.length ? 'chua' : g.xong >= 100 ? 'xong' : nay > b ? 'tre' : x.some((r) => r.tt === 'tre') ? 'co-tre' : x.some((r) => r.tt === 'cham') ? 'cham' : nay < a && !g.xong ? 'chua' : 'dang');
  const cach = (g: number, k: number) => (k >= g ? dem(c, g + 1, k) : -dem(c, k + 1, g)), hanGoc = (x: Dong[]) => { const y = x.filter((r) => r.v.goc); return y.length ? Math.max(...y.map((r) => so(r.v.goc![1]))) : null; }, lechMax = (x: Dong[]) => { const g = hanGoc(x); return g === null ? null : cach(g, Math.max(...x.map((r) => r.kt))); };
  for (const r of dong) if (r.nhom) { const x = dong.slice(r.i + 1, het[r.i]).filter((y) => !y.nhom), g = gop(x); r.xong = g.xong; r.kh = g.kh; r.tt = tinhTT(x, g, r.bd, r.kt); r.lech = lechMax(x); r.gang = x.some((y) => y.gang); r.du = Math.min(...x.map((y) => y.du)); }
  const ds = la.map((i) => dong[i]), g = gop(ds), db = ds.length ? Math.max(...ds.map((r) => r.db)) : K;
  return { dong, bd: D, kt: K, ...g, tt: tinhTT(ds, g, D, K), lech: lechMax(ds), db, lechDb: cach(hanGoc(ds) ?? K, db), vong: [...vong], c, nay };
}

// ───────── Sửa kế hoạch ─────────
export const doiViec = (d: DuAn, id: string, x: Partial<Viec>): DuAn => ({ ...d, viec: d.viec.map((v) => (v.id === id ? { ...v, ...x } : v)) });
/** Tách ô "Sau việc" thành từng mã: "1.2; 2.1", "1.1,1.2". Gõ 1,2 kiểu số Việt Nam cũng hiểu là 1.2 nếu có việc mang mã đó */
export const tachMa = (s: string, co: (ma: string) => boolean): string[] => [...new Set(s.split(/[;\s]+/).flatMap((x) => { const l = x.split(',').map((y) => y.replace(/\.+$/, '')).filter(Boolean); return /^\d+(,\d+){1,2}$/.test(x) && co(l.join('.')) ? [l.join('.')] : l; }))];
/** Đọc ô "Sau việc" người dùng gõ: "1.2; 2.1". Trả về mã việc, hoặc câu báo lỗi */
export function docSau(k: KQ, id: string, s: string): string[] | string {
  const l = tachMa(s, (m) => k.dong.some((x) => x.ma === m)), out: string[] = [], i = k.dong.findIndex((r) => r.v.id === id);
  for (const m of l) { const r = k.dong.find((x) => x.ma === m); if (!r) return `Không có việc nào mang mã ${m}.`; if (r.v.id === id) return 'Một việc không thể chờ chính nó.'; if (r.nhom && r.i < i && cuoi(k.dong.map((x) => x.v), r.i) > i) return `Việc này nằm trong giai đoạn ${m} nên không chờ cả giai đoạn đó được.`; out.push(r.v.id); }
  return out;
}
/** Nối thử, chờ vòng tròn thì báo lỗi */
export function noi(d: DuAn, id: string, sau: string[], cho?: number): DuAn | string {
  const m = doiViec(d, id, { sau, ...(cho !== undefined && { cho }) }); return xep(m).vong.length ? 'Hai việc đang chờ lẫn nhau nên không xếp lịch được. Xem lại việc phải xong trước.' : m;
}
export const chuSau = (k: KQ, v: Viec) => v.sau.map((s) => k.dong.find((r) => r.v.id === s)?.ma).filter(Boolean).join('; ');
/** Dời việc đi n ngày trên lịch. Việc đang chờ việc khác thì đổi số ngày chờ, việc tự do thì đổi ngày bắt đầu */
export function doi(d: DuAn, k: KQ, id: string, n: number): DuAn {
  const r = k.dong.find((x) => x.v.id === id); if (!r || r.nhom || !n) return d; const c = k.c; let x = r.bd + n; while (!c.lam(x)) x += n > 0 ? 1 : -1; if (!r.v.sau.length) return doiViec(d, id, { bd: chu(x) });
  const lui = x > r.bd ? dem(c, r.bd + 1, x) : -dem(c, x, r.bd - 1); return doiViec(d, id, { cho: Math.min(365, Math.max(-99, r.v.cho + lui)) });
}
/** Dời mép phải: đổi số ngày làm, ít nhất một ngày */
export function gian(d: DuAn, k: KQ, id: string, n: number): DuAn { const r = k.dong.find((x) => x.v.id === id); return !r || r.nhom || !n || !r.v.ngay ? d : doiViec(d, id, { ngay: Math.min(999, Math.max(1, dem(k.c, r.bd, Math.max(r.bd, r.kt + n)))) }); }
/** Chuyển một dòng (kèm các dòng con) lên trên hoặc xuống dưới một chỗ, trong cùng cấp */
export function chuyen(l: Viec[], i: number, len: boolean): Viec[] {
  const e = cuoi(l, i), k = l.slice(i, e), c = l[i].cap;
  if (len) { let j = i - 1; while (j >= 0 && l[j].cap > c) j--; return j < 0 || l[j].cap < c ? l : [...l.slice(0, j), ...k, ...l.slice(j, i), ...l.slice(e)]; }
  if (e >= l.length || l[e].cap < c) return l; const f = cuoi(l, e); return [...l.slice(0, i), ...l.slice(e, f), ...k, ...l.slice(f)];
}
/** Thụt vào hoặc đưa ra một cấp, các dòng con đi theo */
export const thut = (l: Viec[], i: number, n: 1 | -1): Viec[] => { const e = cuoi(l, i); if (n > 0 ? !i || l[i].cap > l[i - 1].cap || l.slice(i, e).some((v) => v.cap >= 2) : l[i].cap === 0) return l; return chuanCap(l.map((v, j) => (j >= i && j < e ? { ...v, cap: v.cap + n } : v))); };
/** Nhận thứ bậc mới sau khi thụt vào, đưa ra, đổi chỗ. Việc vừa nằm vào trong việc mà nó đang chờ thì bỏ mối nối đó, giữ nguyên ngày; vẫn còn chờ lẫn nhau thì trả về câu báo */
export function doiBac(d: DuAn, k: KQ, l: Viec[]): DuAn | string {
  const cu = new Map(k.dong.map((r) => [r.v.id, r])), tren: string[] = [];
  const m = { ...d, viec: l.map((v) => { tren.length = v.cap; const sau = v.sau.filter((s) => !tren.includes(s)); tren[v.cap] = v.id; return sau.length === v.sau.length ? v : sau.length ? { ...v, sau } : { ...v, sau, cho: 0, bd: chu(cu.get(v.id)?.bd ?? k.nay) }; }) };
  return xep(m).vong.length > k.vong.length ? 'Đổi như vậy thì có việc phải chờ chính giai đoạn chứa nó. Bỏ mối nối của việc đó trước rồi làm lại.' : m;
}
/** Chốt kế hoạch hiện tại làm mốc so sánh */
export const chot = (d: DuAn, k: KQ, homNay = today()): DuAn => ({ ...d, chot: homNay, viec: d.viec.map((v, i) => ({ ...v, goc: k.dong[i].nhom ? null : [chu(k.dong[i].bd), chu(k.dong[i].kt)] })) });
export const boChot = (d: DuAn): DuAn => ({ ...d, chot: '', viec: d.viec.map((v) => ({ ...v, goc: null })) });
/** Dời cả dự án sang ngày bắt đầu mới, giữ nguyên khoảng cách giữa các việc */
export function doiCa(d: DuAn, k: KQ, moi: string): DuAn { const n = so(moi) - k.bd; return n ? { ...d, viec: d.viec.map((v, i) => ({ ...v, bd: chu(k.dong[i].bd + n) })) } : d; }

// ───────── Hai máy cùng sửa ─────────
/** goc là bản cả hai cùng bắt đầu, minh là bản máy này, ho là bản máy kia. Ghép theo từng việc, từng ô: ô nào máy này vừa sửa thì theo máy này, còn lại theo máy kia */
export function tron(goc: Luu, minh: Luu, ho: Luu): Luu {
  const ra: Luu = { ...ho }, khac = (a: unknown, b: unknown) => JSON.stringify(a) !== JSON.stringify(b); for (const x of Object.keys(minh)) if (x !== 'viec' && khac(minh[x], goc[x])) ra[x] = minh[x];
  // Ngày nghỉ: mỗi bên thêm, bớt vài ngày thì gộp cả hai
  const nghi = (x: Luu) => (Array.isArray(x.nghi) ? x.nghi : []), cu = nghi(goc), cua = nghi(minh); ra.nghi = [...new Set([...nghi(ho).filter((s) => !cu.includes(s) || cua.includes(s)), ...cua.filter((s) => !cu.includes(s))])].sort();
  const hang = (x: Luu) => new Map((Array.isArray(x.viec) ? x.viec : []).map((r) => { const o = String(r).split('\t'); return [o[0], o] as const; })), g = hang(goc), m = hang(minh), h = hang(ho);
  // Thứ tự: máy này có đổi chỗ thì theo máy này, không thì theo máy kia. Việc chỉ có ở một bên thì đứng sau đúng việc đứng trước nó
  const [a, b] = khac([...m.keys()].filter((i) => g.has(i)), [...g.keys()].filter((i) => m.has(i))) ? [m, h] : [h, m], ds = [...a.keys()]; let truoc = -1; for (const i of b.keys()) { if (!a.has(i)) ds.splice(truoc + 1, 0, i); truoc = ds.indexOf(i); }
  const viec = ds.flatMap((i) => { const x = m.get(i), y = h.get(i), z = g.get(i); if (x && y) return [z ? x.map((o, j) => (o !== z[j] ? o : y[j] ?? '')) : x]; /* một bên đã xoá: xoá theo, trừ khi bên kia vừa sửa việc đó. Chốt kế hoạch gốc ghi vào mọi việc nên không tính là sửa */ const con = (x ?? y)!; return !z || khac(con.slice(0, 10), z.slice(0, 10)) ? [con] : []; });
  return goi(mo({ ...ra, viec: viec.map((o) => o.join('\t')) }));
}

// ───────── Việc cần để ý, báo cáo ─────────
export type CanY = { tre: Dong[]; cham: Dong[]; toi: Dong[]; chuaAi: Dong[]; chong: { nguoi: string; viec: Dong[]; tu: number; den: number }[] };
/** Bảy ngày tới có gì, ai đang ôm nhiều việc cùng lúc */
export function canY(k: KQ): CanY {
  const l = k.dong.filter((r) => !r.nhom && r.xong < 100), toi = l.filter((r) => r.tt !== 'tre' && r.kt >= k.nay && r.kt <= k.nay + 7).sort((a, b) => a.kt - b.kt), chong: CanY['chong'] = [], theo = new Map<string, Dong[]>();
  for (const r of l) if (r.v.nguoi.trim() && r.v.ngay) { const n = r.v.nguoi.trim(); theo.set(n, [...(theo.get(n) ?? []), r]); }
  for (const [nguoi, v] of theo) { let hay = 0, tu = 0, den = 0, ai: Dong[] = []; for (let x = k.nay; x <= k.nay + 30; x++) { const m = v.filter((r) => r.bd <= x && r.kt >= x); if (m.length > hay) { hay = m.length; tu = den = x; ai = m; } else if (m.length === hay && hay && x === den + 1) den = x; } if (hay >= 3) chong.push({ nguoi, viec: ai, tu, den }); }
  return { tre: l.filter((r) => r.tt === 'tre').sort((a, b) => a.kt - b.kt), cham: l.filter((r) => r.tt === 'cham'), toi, chuaAi: l.filter((r) => !r.v.nguoi.trim()), chong: chong.sort((a, b) => b.viec.length - a.viec.length) };
}
const pt = (n: number) => `${Math.floor(n + 1e-9)}%`;
/** Tin nhắn báo cáo ngắn để dán vào nhóm Zalo, email */
export function baoCao(d: DuAn, k: KQ, y = canY(k)): string {
  const cot = d.cot.toLowerCase(), ai = (r: Dong) => (r.v.nguoi ? ` (${r.v.nguoi})` : ` (chưa có ${cot})`), l = [`TIẾN ĐỘ ${d.ten.toUpperCase()}`, `Đến ngày ${ngayVN(k.nay)}: đã xong ${pt(k.xong)}, kế hoạch ${pt(k.kh)}.`, `${k.tt === 'xong' ? 'Kết thúc' : 'Dự kiến xong'} ${ngayVN(k.db)}${k.lechDb ? `, ${k.lechDb > 0 ? 'muộn' : 'sớm'} hơn ${k.lech === null ? `lịch (${ngayVN(k.kt)})` : 'kế hoạch gốc'} ${Math.abs(k.lechDb)} ngày làm việc` : ''}.`];
  const them = (t: string, x: Dong[], f: (r: Dong) => string) => { if (x.length) l.push('', `${t} (${x.length}):`, ...x.slice(0, 12).map((r) => `- ${r.v.ten}${ai(r)}: ${f(r)}`), ...(x.length > 12 ? [`- và ${x.length - 12} việc nữa`] : [])); };
  them('Trễ hạn', y.tre, (r) => `hạn ${ngayVN(r.kt)}, đang ${r.xong}%`); them('Đang chậm', y.cham, (r) => `đang ${r.xong}%, cần ${pt(r.kh)}`); them('Tới hạn trong 7 ngày', y.toi, (r) => `${ngayVN(r.kt)}, đang ${r.xong}%`);
  if (!y.tre.length && !y.cham.length) l.push('', 'Không có việc nào trễ hay chậm.'); return l.join('\n');
}

/** Gom nhiều dự án thành một sơ đồ, mỗi dự án một thanh */
export function gopDuAn(l: { id: string; d: DuAn; k: KQ }[], homNay = today()): { d: DuAn; k: KQ } {
  const d = duAnMoi({ ten: 'Các dự án', cot: 'Quản lý', viec: l.map((x) => viecMoi({ id: x.id, ten: x.d.ten, cap: 0, nguoi: x.d.ql, bd: chu(x.k.bd), ngay: Math.max(1, x.k.kt - x.k.bd + 1) })) }), c = lich(d), nay = so(homNay);
  const dong = l.map(({ k }, i): Dong => ({ v: d.viec[i], i, ma: String(i + 1), nhom: false, cha: -1, gd: i, bd: k.bd, kt: k.kt, ngay: d.viec[i].ngay, xong: k.xong, kh: k.kh, tt: k.tt, lech: k.lech, du: 0, gang: false, db: k.db }));
  return { d, k: { dong, bd: l.length ? Math.min(...l.map((x) => x.k.bd)) : nay, kt: l.length ? Math.max(...l.map((x) => x.k.kt)) : nay, xong: 0, kh: 0, tt: 'dang', lech: null, db: l.length ? Math.max(...l.map((x) => x.k.db)) : nay, lechDb: 0, vong: [], c, nay } };
}
