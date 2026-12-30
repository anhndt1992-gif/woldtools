import { GROUPS, TOOLS } from '@/tools/registry';
import { MAU } from '@/templates/list';
import { DV } from './dv';
import { deaccent } from './text';
export type Found = { href: string; name: string; desc: string; mau: boolean; /** mã biểu tượng */ id: string };
const STOP = new Set('cach de cho cua va hoac the nao sao muon can toi minh giup online mien phi cong cu phan mem web nhanh bang may khong duoc bi lam'.split(' '));
/** Nhiều cách gọi cùng một việc */
const SAME: Record<string, string> = { thanh: 'sang', qua: 'sang', chuyen: 'sang', convert: 'sang', to: 'sang', noi: 'gop', merge: 'gop', chia: 'tach', split: 'tach', giam: 'nen', compress: 'nen', xoay: 'xoay', hinh: 'anh', image: 'anh', photo: 'anh', password: 'khau', pass: 'khau', sign: 'ky', excell: 'excel', exel: 'excel', ex: 'excel', wort: 'word', wold: 'word', doc: 'word', docx: 'word', xlsx: 'excel', xls: 'excel', pfd: 'pdf', fdf: 'pdf', scaner: 'scan', quet: 'scan', don: 'don' };
/** Một từ: dạng bỏ dấu, dạng giữ dấu. "hoà" và "hòa" có cùng chữ ký, "lương" và "lượng" thì khác */
type Tu = { p: string; a: string; g: string; dau: boolean };
const ky = (a: string) => deaccent(a) + [...a.normalize('NFD').replace(/đ/g, 'd\u0335')].filter((c) => /\p{M}/u.test(c)).sort().join('');
const tu = (a: string): Tu => { const p = deaccent(a); return { p, a, g: ky(a), dau: p !== a }; };
const cat = (s: string) => s.normalize('NFC').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(tu);
const noi = (l: Tu[], k: 'p' | 'g') => l.map((x) => x[k]).join(' ');
/** Người tìm có gõ dấu thì phải đúng dấu: tìm "lương" không ra "dung lượng". Riêng từ khoá (k) có chỗ viết không dấu thì vẫn khớp */
const bang = (w: Tu, t: Tu, k = false) => w.p === t.p && (!w.dau || (k && !t.dau) || w.g === t.g), dau = (w: Tu, t: Tu, k = false) => t.p.startsWith(w.p) && (!w.dau || (k && !t.dau) || ky(t.a.slice(0, w.a.length)) === w.g);
const IDX = [
  ...TOOLS.map((t) => ({ id: t.slug, href: `/cong-cu/${t.slug}`, name: t.name, desc: t.desc, mau: false, S: t.slug.replace(/-/g, ' '), nw: cat(t.name), kw: cat(t.kw), dw: cat(t.desc), hot: t.hot ? Math.max(0, 14 - t.hot) / 5 : 0 })),
  ...MAU.map((m) => ({ id: `m-${m.kind}`, href: `/mau/${m.slug}`, name: `Mẫu ${m.name.charAt(0).toLowerCase()}${m.name.slice(1)}`, desc: m.desc, mau: true, S: m.slug.replace(/-/g, ' '), nw: cat(m.name), kw: cat(`mẫu ${m.kind} ${m.kw}`), dw: cat(m.desc), hot: 0 })),
  // Dịch vụ xếp sau công cụ miễn phí, trừ khi người tìm nói rõ là muốn nhờ, thuê hay sửa
  { id: 'u-dich-vu', href: DV.duong, name: 'Dịch vụ làm file, làm web', desc: 'Có phí, báo giá trước: làm file Excel riêng, sửa file đang lỗi, làm trang web.', mau: false, S: 'dich vu lam file', nw: cat('Dịch vụ làm file, làm web'), kw: cat('nhờ làm trang web làm web bán hàng làm file excel thuê sửa file excel bị lỗi dịch vụ làm excel theo yêu cầu thiết kế viết macro vba công thức báo lỗi thiết kế web website trang web landing page web app làm powerpoint slide bài trình chiếu làm file word'), dw: cat(''), hot: -4 },
  { id: 'u-sao', href: '/yeu-thich', name: 'Yêu thích', desc: 'Những công cụ bạn đã bấm ngôi sao, gom về một chỗ.', mau: false, S: 'yeu thich', nw: cat('Yêu thích'), kw: cat('đã ghim danh sách ghim công cụ hay dùng của tôi đánh dấu sao favorite bookmark'), dw: cat(''), hot: -4 },
  // Nhóm công cụ: để dưới công cụ, chỉ lên khi gõ đúng tên nhóm
  ...GROUPS.map((g) => ({ id: `g-${g.id}`, href: `/nhom/${g.id}`, name: `Nhóm ${g.name}`, desc: 'Xem cả nhóm công cụ.', mau: false, S: `nhom ${g.id.replace(/-/g, ' ')}`, nw: cat(g.name), kw: cat('nhóm'), dw: cat(''), hot: -12 })),
].map((x) => ({ ...x, sw: x.S.split(' '), N: { p: noi(x.nw, 'p'), g: noi(x.nw, 'g') }, K: { p: noi(x.kw, 'p'), g: noi(x.kw, 'g') } }));
type Muc = (typeof IDX)[number];
const one = (w: Tu, x: Muc) => { const p = w.p.length > 1; if (x.nw.some((q) => bang(w, q))) return 10; if (!w.dau && x.sw.includes(w.p)) return 8; if (p && x.nw.some((q) => dau(w, q))) return 7; if (x.kw.some((q) => bang(w, q, true))) return 6; if (p && x.kw.some((q) => dau(w, q, true))) return 4; if (x.dw.some((q) => bang(w, q))) return 2; return w.p.length > 2 && x.dw.some((q) => dau(w, q)) ? 1.5 : 0; };
function chay(raw: Tu[]) {
  const w0 = raw.filter((x) => !STOP.has(x.p)), ws = w0.length ? w0 : raw, alt = ws.map((x) => (SAME[x.p] && SAME[x.p] !== x.p ? tu(SAME[x.p]) : x)), k = raw.some((x) => x.dau) ? 'g' as const : 'p' as const, P0 = noi(raw, k), P1 = noi(ws, k), P2 = noi(alt.filter((x, i) => x.p !== alt[i - 1]?.p), 'p'), coMau = ws.some((x) => x.p === 'mau');
  const out = IDX.map((x) => {
    let s = 0, ok = 0; ws.forEach((w, i) => { const v = Math.max(one(w, x), alt[i] === w ? 0 : one(alt[i], x) * 0.9); if (v) ok++; s += v; }); if (ok < ws.length && (ok / ws.length < 0.6 || ws.length < 3)) return { x, s: 0 };
    s = (s / ws.length) * (ok / ws.length) ** 2; const N = x.N[k], la = (a: string, b: string) => N === a || x.S === a || x.N.p === b || x.S === b, dauCau = (a: string, b: string) => N.startsWith(a) || x.S.startsWith(a) || x.N.p.startsWith(b) || x.S.startsWith(b), co = (a: string, b: string) => N.includes(a) || x.S.includes(a) || x.N.p.includes(b) || x.S.includes(b);
    if (la(P1, P2) || N === P0) s += 14; else if (P0 !== P1 && ` ${N} `.includes(` ${P0} `)) s += 12; else if (dauCau(P1, P2)) s += 9; else if (raw.length > 1 && ` ${x.K[k]} `.includes(` ${P0} `)) s += 9; else if (co(P1, P2)) s += 7; else if (ws.length > 1 && (x.K[k].includes(P1) || x.K.p.includes(P2))) s += 5;
    const tail = noi(alt.slice(-3), 'p'); if (alt.length > 3 && x.N.p.includes(tail)) s += 5; return { x, s: s + x.hot * 0.6 - x.nw.length * 0.12 + (x.mau && !coMau ? -0.8 : 0) };
  }).filter((r) => r.s > 1.4).sort((a, b) => b.s - a.s);
  // Đã có kết quả khớp tốt thì bỏ những kết quả chỉ dính một chữ trong phần mô tả
  return out.filter((r) => r.s >= out[0].s * 0.3);
}
// "nhờ làm bảng chấm công", "thuê làm web": nói rõ là muốn nhờ người làm thì đưa dịch vụ lên đầu, theo sau là công cụ và mẫu cho chính việc đó. "thue" không dấu thường là thuế, chỉ tính là thuê khi nói rõ thuê làm web, file, Excel, Word
const THUE = /^thue\s+(?:ai\s+)?(?:lam|sua|viet|tao|dung|thiet ke)\s+((?:trang\s+|file\s+|bai\s+)?(?:web|website|landing|excel|word|powerpoint|slide|macro)\b.*)$/, NHO = /^(?:nhờ|thuê|nho)\s+(?:ai\s+)?(?:làm|sửa|viết|tạo|lập|dựng|thiết kế|lam|sua|viet|tao|lap|dung|thiet ke)\s+(.+)$/, VIEC_NHAN = /\b(web|website|landing|word|powerpoint|slide|trinh chieu|excel|bang tinh|bang theo doi|luong|kho|cong no|cham cong|bao gia|bao cao|bieu do|macro|cong thuc|thu chi|so lieu|du lieu)\b/, VIEC_LA = /\b(pdf|scan|anh|video|hop dong|thuc tap|tot nghiep)\b/;
/** Gõ "trang web", "làm trang web", "website bán hàng" là đang tìm người làm web. "trang web tính lương" lại là đang tìm công cụ: bỏ chữ trang web rồi tìm phần còn lại. Nhóm 1: có chữ làm, tạo; nhóm 2: phần còn lại */
const WEB = /^(?:(?:can|muon|nho|tim)\s+)?(?:nguoi\s+)?((?:lam|tao|viet|dung|xay|thiet ke|code)\s+)?(?:trang web|web\s?site|landing page|web\s?app|web(?= ban hang))\b\s*(.*)$/, WEB_LA = /^(?:$|ban hang|gioi thieu|cong ty|doanh nghiep|cua hang|shop|ca nhan|cho (?:cong ty|cua hang|shop|minh|toi)|rieng|theo yeu cau|gia re|tron goi|dep)/;
export function search(q: string, max = 9): Found[] {
  const cau = q.normalize('NFC').trim().toLowerCase(), nho = (NHO.exec(cau) ?? THUE.exec(cau))?.[1], viec = nho ? deaccent(nho) : '', web = nho ? null : WEB.exec(deaccent(cau).replace(/\s+/g, ' ')), con = web?.[2] ? cau.split(/\s+/).slice(-web[2].split(' ').length).join(' ') : '';
  if (web && con && !web[1] && !WEB_LA.test(web[2])) { const l = search(con, max); if (l.length) return l; }
  if (web || (nho && VIEC_NHAN.test(viec) && !VIEC_LA.test(viec))) { const x = IDX.find((y) => y.href === DV.duong)!; return [{ href: x.href, name: x.name, desc: x.desc, mau: false, id: x.id }, ...(web && !con ? [] : search(nho ?? con, max).filter((y) => y.href !== DV.duong))].slice(0, max); }
  const raw = cat(q); if (!raw.length) return []; let out = chay(raw);
  if (!out.length && raw.some((x) => x.dau)) out = chay(raw.map((x) => tu(x.p))); // gõ sai hoặc thiếu dấu
  return out.slice(0, max).map(({ x }) => ({ href: x.href, name: x.name, desc: x.desc, mau: x.mau, id: x.id }));
}
