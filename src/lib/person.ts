'use client';
import { canvas, ctx2 } from './img';
const VER = '1.5.0';
let seg: Promise<import('@mediapipe/tasks-vision').ImageSegmenter> | null = null;
/** Tách người khỏi nền ngay trên máy. Trả về độ chắc chắn 0..1 cho từng điểm ảnh. */
export async function personMask(c: HTMLCanvasElement): Promise<Float32Array> {
  seg ??= (async () => { const V = await import('@mediapipe/tasks-vision'), fs = await V.FilesetResolver.forVisionTasks(`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VER}/wasm`); return V.ImageSegmenter.createFromOptions(fs, { baseOptions: { modelAssetPath: '/models/selfie_segmenter.tflite', delegate: 'CPU' }, runningMode: 'IMAGE', outputCategoryMask: false, outputConfidenceMasks: true }); })().catch((e) => { seg = null; console.error(e); throw new Error('Chưa tải được bộ tách nền. Kiểm tra mạng rồi thử lại.'); });
  const s = await seg, k = Math.min(1, 768 / Math.max(c.width, c.height)), small = canvas(c.width * k, c.height * k); ctx2(small).drawImage(c, 0, 0, small.width, small.height); const r = s.segment(small), m = r.confidenceMasks!.at(-1)!, a = m.getAsFloat32Array().slice(), w = m.width, h = m.height; r.close();
  // phóng mặt nạ lên cỡ ảnh gốc bằng canvas rồi làm sắc mép
  const t = canvas(w, h), g = ctx2(t), im = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = Math.round(a[i] * 255); im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); const b = canvas(c.width, c.height), gb = ctx2(b); gb.imageSmoothingQuality = 'high'; gb.drawImage(t, 0, 0, c.width, c.height); const d = gb.getImageData(0, 0, c.width, c.height).data, o = new Float32Array(c.width * c.height); for (let i = 0; i < o.length; i++) { const v = (d[i * 4] / 255 - 0.42) / 0.36; o[i] = v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v); } return o;
}
/** Cắt nền theo mặt nạ. bg = null cho nền trong suốt. */
export function applyMask(c: HTMLCanvasElement, m: Float32Array, bg: string | null) { const o = canvas(c.width, c.height), g = ctx2(o); g.drawImage(c, 0, 0); const im = g.getImageData(0, 0, c.width, c.height); for (let i = 0; i < m.length; i++) im.data[i * 4 + 3] = Math.round(m[i] * 255); g.putImageData(im, 0, 0); if (!bg) return o; const f = canvas(c.width, c.height), q = ctx2(f); q.fillStyle = bg; q.fillRect(0, 0, f.width, f.height); q.drawImage(o, 0, 0); return f; }
