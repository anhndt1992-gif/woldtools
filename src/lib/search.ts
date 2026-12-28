import { TOOLS } from '@/tools/registry';
import { MAU } from '@/templates/list';
import { deaccent } from './text';
export type Found = { href: string; name: string; desc: string; mau: boolean };
const n = (s: string) => deaccent(s.normalize('NFC')).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const STOP = new Set('cach de cho cua va hoac the nao sao muon can toi minh giup online mien phi cong cu phan mem web nhanh bang may khong duoc bi lam'.split(' '));
/** Nhiều cách gọi cùng một việc */
const SAME: Record<string, string> = { thanh: 'sang', qua: 'sang', chuyen: 'sang', convert: 'sang', to: 'sang', noi: 'gop', merge: 'gop', chia: 'tach', split: 'tach', giam: 'nen', compress: 'nen', xoay: 'xoay', hinh: 'anh', image: 'anh', photo: 'anh', password: 'khau', pass: 'khau', sign: 'ky', excell: 'excel', exel: 'excel', ex: 'excel', wort: 'word', wold: 'word', doc: 'word', docx: 'word', xlsx: 'excel', xls: 'excel', pfd: 'pdf', fdf: 'pdf', scaner: 'scan', quet: 'scan', don: 'don' };
const IDX = [
  ...TOOLS.map((t) => ({ href: `/cong-cu/${t.slug}`, name: t.name, desc: t.desc, mau: false, N: n(t.name), S: t.slug.replace(/-/g, ' '), K: n(t.kw), D: n(t.desc), hot: t.hot ? Math.max(0, 14 - t.hot) / 5 : 0 })),
  ...MAU.map((m) => ({ href: `/mau/${m.slug}`, name: `Mẫu ${m.name.charAt(0).toLowerCase()}${m.name.slice(1)}`, desc: m.desc, mau: true, N: n(m.name), S: m.slug.replace(/-/g, ' '), K: n(`mau ${m.kind} ${m.kw}`), D: n(m.desc), hot: 0 })),
].map((x) => ({ ...x, nw: x.N.split(' '), sw: x.S.split(' '), kw: x.K.split(' '), dw: x.D.split(' ') }));
const one = (w: string, x: (typeof IDX)[number]) => { const p = w.length > 1; if (x.nw.includes(w)) return 10; if (p && x.nw.some((q) => q.startsWith(w))) return 7; if (x.sw.includes(w)) return 8; if (x.kw.includes(w)) return 6; if (p && x.kw.some((q) => q.startsWith(w))) return 4; if (x.dw.includes(w)) return 2; return w.length > 2 && x.dw.some((q) => q.startsWith(w)) ? 1.5 : 0; };
export function search(q: string, max = 9): Found[] {
  const raw = n(q).split(' ').filter(Boolean); if (!raw.length) return []; const w0 = raw.filter((x) => !STOP.has(x)), ws = w0.length ? w0 : raw, alt = ws.map((x) => SAME[x] ?? x), P0 = raw.join(' '), P1 = ws.join(' '), P2 = alt.filter((x, i) => x !== alt[i - 1]).join(' ');
  const out = IDX.map((x) => { let s = 0, ok = 0; ws.forEach((w, i) => { const a = one(w, x), b = alt[i] === w ? 0 : one(alt[i], x) * 0.9, v = Math.max(a, b); if (v) ok++; s += v; }); if (ok < ws.length && (ok / ws.length < 0.6 || ws.length < 3)) return { x, s: 0 }; s = (s / ws.length) * (ok / ws.length) ** 2; const N = [x.N, x.S], is = (f: (a: string) => boolean) => N.some(f); if (is((a) => a === P0 || a === P1 || a === P2)) s += 14; else if (P0 !== P1 && is((a) => ` ${a} `.includes(` ${P0} `))) s += 12; else if (is((a) => a.startsWith(P1) || a.startsWith(P2))) s += 9; else if (is((a) => a.includes(P1) || a.includes(P2))) s += 7; else if (ws.length > 1 && (x.K.includes(P1) || x.K.includes(P2))) s += 5; const tail = alt.slice(-3).join(' '); if (alt.length > 3 && x.N.includes(tail)) s += 5; return { x, s: s + x.hot * 0.6 + (x.mau && !/\bmau\b/.test(P1) ? -0.8 : 0) }; }).filter((r) => r.s > 1.4).sort((a, b) => b.s - a.s);
  return out.slice(0, max).map(({ x }) => ({ href: x.href, name: x.name, desc: x.desc, mau: x.mau }));
}
