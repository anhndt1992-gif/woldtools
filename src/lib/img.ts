'use client';
export const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
export const ctx2 = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!;
export function scaled(src: HTMLCanvasElement, max: number) { const s = Math.min(1, max / Math.max(src.width, src.height)); if (s === 1) return src; const c = canvas(src.width * s, src.height * s), g = ctx2(c); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, c.width, c.height); return c; }
export function trim(c: HTMLCanvasElement, pad = 6) {
  const { width: w, height: h } = c, d = ctx2(c).getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad); const o = canvas(x1 - x0 + 1, y1 - y0 + 1); ctx2(o).drawImage(c, -x0, -y0); return o;
}
const lumOf = (d: Uint8ClampedArray, n: number) => { const l = new Float32Array(n); for (let i = 0; i < n; i++) l[i] = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114; return l; };
/** Trung bình vùng quanh từng điểm, dùng ảnh tích phân */
function localMean(l: Float32Array, w: number, h: number, r: number) {
  const S = new Float64Array((w + 1) * (h + 1)); for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += l[y * w + x]; S[(y + 1) * (w + 1) + x + 1] = S[y * (w + 1) + x + 1] + row; } }
  const m = new Float32Array(w * h); for (let y = 0; y < h; y++) { const a = Math.max(0, y - r), b = Math.min(h, y + r + 1); for (let x = 0; x < w; x++) { const p = Math.max(0, x - r), q = Math.min(w, x + r + 1); m[y * w + x] = (S[b * (w + 1) + q] - S[a * (w + 1) + q] - S[b * (w + 1) + p] + S[a * (w + 1) + p]) / ((b - a) * (q - p)); } } return m;
}
/** Giữ nét mực, bỏ nền giấy kể cả khi ảnh chụp bị bóng. strength 0..100 */
export function inkOnly(src: HTMLCanvasElement, strength = 50, color?: [number, number, number]) {
  const c = canvas(src.width, src.height), g = ctx2(c); g.drawImage(src, 0, 0); const im = g.getImageData(0, 0, c.width, c.height), d = im.data, n = c.width * c.height, l = lumOf(d, n), m = localMean(l, c.width, c.height, Math.round(Math.max(c.width, c.height) / 18)), t = 34 - strength * 0.26;
  for (let i = 0; i < n; i++) { const k = m[i] - l[i], a = Math.max(0, Math.min(1, (k - t) / 26)); d[i * 4 + 3] = Math.round(a * 255 * (d[i * 4 + 3] / 255)); if (color) { d[i * 4] = color[0]; d[i * 4 + 1] = color[1]; d[i * 4 + 2] = color[2]; } else { d[i * 4] *= 0.75; d[i * 4 + 1] *= 0.75; d[i * 4 + 2] *= 0.8; } }
  g.putImageData(im, 0, 0); return c;
}
export type ScanMode = 'color' | 'gray' | 'bw' | 'raw' | 'card' | 'copy';
/** Kéo sáng tối đều cho cả tấm thẻ. Không làm trắng từng vùng như giấy tờ, vì sẽ mất ảnh chân dung và hoa văn. */
function levels(src: HTMLCanvasElement, gray: boolean) {
  const c = canvas(src.width, src.height), g = ctx2(c); g.drawImage(src, 0, 0); const im = g.getImageData(0, 0, c.width, c.height), d = im.data, n = c.width * c.height, l = lumOf(d, n), hist = new Uint32Array(256); for (const v of l) hist[Math.min(255, v | 0)]++;
  const at = (p: number) => { let a = 0; for (let i = 0; i < 256; i++) { a += hist[i]; if (a >= n * p) return i; } return 255; }, lo = Math.min(70, at(0.01)), hi = Math.max(150, at(0.97)), top = 246, f = (v: number) => { const x = Math.max(0, (v - lo * 0.85) / (hi - lo * 0.85)); return Math.min(255, Math.pow(x, 0.92) * top); };
  for (let i = 0; i < n; i++) if (gray) d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = f(l[i]); else for (let k = 0; k < 3; k++) d[i * 4 + k] = f(d[i * 4 + k]);
  g.putImageData(im, 0, 0); return c;
}
/** Xoá vệt mặt bàn dính ở mép giấy: phần tối nối liền với mép, chỉ trong khoảng 2,5% ngoài cùng */
export function cleanEdges(c: HTMLCanvasElement) {
  const w = c.width, h = c.height, m = Math.max(3, Math.round(Math.min(w, h) * 0.025)), g = ctx2(c), im = g.getImageData(0, 0, w, h), d = im.data, n = w * h, seen = new Uint8Array(n), st: number[] = [], near = (x: number, y: number) => x < m || y < m || x >= w - m || y >= h - m, dark = (i: number) => d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114 < 200, push = (x: number, y: number) => { const i = y * w + x; if (!seen[i] && near(x, y) && dark(i)) { seen[i] = 1; st.push(i); } };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); } for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (st.length) { const i = st.pop()!, x = i % w, y = (i / w) | 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (x + a >= 0 && x + a < w && y + b >= 0 && y + b < h) push(x + a, y + b); }
  const r = 2; for (let i = 0; i < n; i++) if (seen[i]) { const x = i % w, y = (i / w) | 0; for (let b = Math.max(0, y - r); b <= Math.min(h - 1, y + r); b++) for (let a = Math.max(0, x - r); a <= Math.min(w - 1, x + r); a++) { const k = (b * w + a) * 4; d[k] = d[k + 1] = d[k + 2] = 255; } }
  g.putImageData(im, 0, 0); return c;
}
/** Làm trắng nền giấy: chia cho độ sáng nền từng vùng */
export function scanLook(src: HTMLCanvasElement, mode: ScanMode) {
  if (mode === 'raw') return src; if (mode === 'card' || mode === 'copy') return levels(src, mode === 'copy'); const w = src.width, h = src.height, c = canvas(w, h), g = ctx2(c); g.drawImage(src, 0, 0); const im = g.getImageData(0, 0, w, h), d = im.data, n = w * h, l = lumOf(d, n), r = Math.max(8, Math.round(Math.max(w, h) / 28));
  if (mode === 'bw') { const m = localMean(l, w, h, r); for (let i = 0; i < n; i++) { const v = l[i] < m[i] * 0.88 - 2 ? 0 : 255; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; } g.putImageData(im, 0, 0); return c; }
  // nền giấy: lấy phần sáng của từng ô rồi làm mượt
  const k = Math.max(8, Math.round(Math.max(w, h) / 60)), gw = Math.ceil(w / k), gh = Math.ceil(h / k), bg = new Float32Array(gw * gh);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const v: number[] = []; for (let yy = y * k; yy < Math.min(h, (y + 1) * k); yy += 2) for (let xx = x * k; xx < Math.min(w, (x + 1) * k); xx += 2) v.push(l[yy * w + xx]); v.sort((a, b) => a - b); bg[y * gw + x] = v[Math.floor(v.length * 0.85)] ?? 255; }
  const sm = localMean(bg, gw, gh, 2), at = (x: number, y: number) => { const fx = Math.min(gw - 1, Math.max(0, x / k - 0.5)), fy = Math.min(gh - 1, Math.max(0, y / k - 0.5)), x0 = fx | 0, y0 = fy | 0, x1 = Math.min(gw - 1, x0 + 1), y1 = Math.min(gh - 1, y0 + 1), u = fx - x0, v = fy - y0; return (sm[y0 * gw + x0] * (1 - u) + sm[y0 * gw + x1] * u) * (1 - v) + (sm[y1 * gw + x0] * (1 - u) + sm[y1 * gw + x1] * u) * v; };
  const curve = (v: number) => { const x = Math.max(0, Math.min(1, (v - 0.32) / 0.6)); return 255 * x; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, b = Math.max(40, at(x, y)); if (mode === 'gray') d[i] = d[i + 1] = d[i + 2] = curve(l[y * w + x] / b); else { d[i] = curve(d[i] / b); d[i + 1] = curve(d[i + 1] / b); d[i + 2] = curve(d[i + 2] / b); } }
  g.putImageData(im, 0, 0); return c;
}
export type Pt = { x: number; y: number };
/** Ma trận phối cảnh đưa hình chữ nhật (w,h) về bốn điểm q */
function homography(q: Pt[], w: number, h: number) {
  const s = [[0, 0], [w, 0], [w, h], [0, h]], A: number[][] = []; s.forEach(([x, y], i) => { A.push([x, y, 1, 0, 0, 0, -q[i].x * x, -q[i].x * y, q[i].x], [0, 0, 0, x, y, 1, -q[i].y * x, -q[i].y * y, q[i].y]); });
  for (let c = 0; c < 8; c++) { let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; if (Math.abs(A[c][c]) < 1e-9) throw new Error('Bốn góc đang nằm trên một đường thẳng. Kéo lại các góc.'); for (let r = 0; r < 8; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k < 9; k++) A[r][k] -= f * A[c][k]; } }
  return A.map((r, i) => r[8] / r[i]);
}
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
export function warp(src: HTMLCanvasElement, q: Pt[], ratio?: number, max = 2400) {
  let w = Math.max(dist(q[0], q[1]), dist(q[3], q[2])), h = Math.max(dist(q[0], q[3]), dist(q[1], q[2])); if (ratio) { if (w >= h * ratio) h = w / ratio; else w = h * ratio; } const s = Math.min(1, max / Math.max(w, h)); w = Math.max(10, Math.round(w * s)); h = Math.max(10, Math.round(h * s));
  const H = homography(q, w, h), S = ctx2(src).getImageData(0, 0, src.width, src.height), o = canvas(w, h), g = ctx2(o), D = g.createImageData(w, h), sw = src.width, sh = src.height, sd = S.data, dd = D.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const z = H[6] * x + H[7] * y + 1, fx = Math.max(0, Math.min(sw - 1.001, (H[0] * x + H[1] * y + H[2]) / z)), fy = Math.max(0, Math.min(sh - 1.001, (H[3] * x + H[4] * y + H[5]) / z)), x0 = fx | 0, y0 = fy | 0, u = fx - x0, v = fy - y0, a = (y0 * sw + x0) * 4, b = a + 4, c = a + sw * 4, e = c + 4, i = (y * w + x) * 4; for (let k = 0; k < 3; k++) dd[i + k] = (sd[a + k] * (1 - u) + sd[b + k] * u) * (1 - v) + (sd[c + k] * (1 - u) + sd[e + k] * u) * v; dd[i + 3] = 255; }
  g.putImageData(D, 0, 0); return o;
}
/** Dò tờ giấy sáng trên nền tối hơn. Không chắc thì trả về khung gần sát mép ảnh. */
export function findPaper(src: HTMLCanvasElement): Pt[] {
  const c = scaled(src, 320), w = c.width, h = c.height, l = lumOf(ctx2(c).getImageData(0, 0, w, h).data, w * h), m = localMean(l, w, h, 2), k = src.width / w, pad = 0.03, def = [{ x: src.width * pad, y: src.height * pad }, { x: src.width * (1 - pad), y: src.height * pad }, { x: src.width * (1 - pad), y: src.height * (1 - pad) }, { x: src.width * pad, y: src.height * (1 - pad) }];
  const hist = new Float64Array(256); for (const v of m) hist[Math.min(255, v | 0)]++; let sum = 0, tot = w * h; for (let i = 0; i < 256; i++) sum += i * hist[i]; let sb = 0, wb = 0, best = 0, th = 128; for (let i = 0; i < 256; i++) { wb += hist[i]; if (!wb) continue; const wf = tot - wb; if (!wf) break; sb += i * hist[i]; const v = wb * wf * (sb / wb - (sum - sb) / wf) ** 2; if (v > best) { best = v; th = i; } }
  const lab = new Int32Array(w * h); let id = 0, big = 0, bigId = 0; const st: number[] = [];
  for (let i = 0; i < w * h; i++) if (!lab[i] && m[i] > th) { id++; let n = 0; st.push(i); lab[i] = id; while (st.length) { const p = st.pop()!, x = p % w; n++; for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (q >= 0 && q < w * h && !lab[q] && m[q] > th) { lab[q] = id; st.push(q); } } if (n > big) { big = n; bigId = id; } }
  if (big < tot * 0.15 || big > tot * 0.97) return def; const ext = [Infinity, -Infinity, -Infinity, Infinity], P: Pt[] = [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }];
  for (let i = 0; i < w * h; i++) if (lab[i] === bigId) { const x = i % w, y = (i / w) | 0, a = x + y, b = x - y; if (a < ext[0]) { ext[0] = a; P[0] = { x, y }; } if (b > ext[1]) { ext[1] = b; P[1] = { x, y }; } if (a > ext[2]) { ext[2] = a; P[2] = { x, y }; } if (b < ext[3]) { ext[3] = b; P[3] = { x, y }; } }
  const area = Math.abs(P.reduce((s, p, i) => { const q = P[(i + 1) % 4]; return s + p.x * q.y - q.x * p.y; }, 0)) / 2; if (area < tot * 0.15 || big / area < 0.75) return def; return P.map((p) => ({ x: Math.min(src.width - 1, p.x * k), y: Math.min(src.height - 1, p.y * k) }));
}
export const rotate90 = (s: HTMLCanvasElement, turns = 1) => { const t = ((turns % 4) + 4) % 4; if (!t) return s; const o = canvas(t % 2 ? s.height : s.width, t % 2 ? s.width : s.height), g = ctx2(o); g.translate(o.width / 2, o.height / 2); g.rotate((t * Math.PI) / 2); g.drawImage(s, -s.width / 2, -s.height / 2); return o; };
export const cut = (s: HTMLCanvasElement, x: number, y: number, w: number, h: number) => { const o = canvas(w, h); ctx2(o).drawImage(s, x, y, w, h, 0, 0, o.width, o.height); return o; };
