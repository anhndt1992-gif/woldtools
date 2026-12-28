'use client';
import { canvas } from './img';
/** Mã QR dạng SVG, có viền trắng 4 ô theo chuẩn */
export async function qrSvg(text: string, o: { dark?: string; light?: string; logo?: string; level?: 'L' | 'M' | 'Q' | 'H' } = {}) {
  const Q = (await import('qrcode')).default; let q; try { q = Q.create(text, { errorCorrectionLevel: o.logo ? 'H' : o.level ?? 'M' }); } catch { throw new Error('Nội dung quá dài cho một mã QR. Rút ngắn lại.'); }
  const n = q.modules.size, d = q.modules.data, m = 4, S = n + m * 2; let p = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[y * n + x]) { let w = 1; while (x + w < n && d[y * n + x + w]) w++; p += `M${x + m} ${y + m}h${w}v1h-${w}z`; x += w - 1; }
  const L = S * 0.2, a = (S - L) / 2; return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${S} ${S}" width="1000" height="1000" shape-rendering="crispEdges"><path fill="${o.light ?? '#ffffff'}" d="M0 0h${S}v${S}H0z"/><path fill="${o.dark ?? '#000000'}" d="${p}"/>${o.logo ? `<rect x="${a - 0.8}" y="${a - 0.8}" width="${L + 1.6}" height="${L + 1.6}" rx="1" fill="#fff"/><image x="${a}" y="${a}" width="${L}" height="${L}" preserveAspectRatio="xMidYMid meet" href="${o.logo}"/>` : ''}</svg>`;
}
export const svgUrl = (s: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`;
export async function svgCanvas(svg: string, w: number, h = w) { const im = new Image(); im.src = svgUrl(svg); await im.decode(); const c = canvas(w, h); const g = c.getContext('2d')!; g.imageSmoothingEnabled = false; g.drawImage(im, 0, 0, w, h); return c; }
