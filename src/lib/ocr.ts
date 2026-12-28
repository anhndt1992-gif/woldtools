'use client';
import type { Worker } from 'tesseract.js';
import { fixOcr } from './ocrfix';
let w: Promise<Worker> | null = null, on: (p: number, s: string) => void = () => {};
/** Bộ đọc chữ, tải một lần (khoảng 5 MB) rồi trình duyệt nhớ. Mô hình tiếng Việt đọc được cả tiếng Anh; ghép thêm mô hình tiếng Anh làm mất dấu nhiều hơn (đã đo). */
export function reader(step: (p: number, s: string) => void) {
  on = step; return (w ??= (async () => { const { createWorker } = await import('tesseract.js'); const x = await createWorker('vie', 1, { logger: (m) => on(m.status === 'recognizing text' ? m.progress : 0, m.status === 'recognizing text' ? 'Đang đọc chữ' : 'Đang tải bộ đọc chữ (chỉ lần đầu)'), errorHandler: (e) => console.error(e) }); await x.setParameters({ preserve_interword_spaces: '1' }); return x; })().catch((e) => { w = null; console.error(e); throw new Error('Chưa tải được bộ đọc chữ. Kiểm tra mạng rồi thử lại.'); }));
}
export type Word = { text: string; x0: number; y0: number; x1: number; y1: number };
export type Read = { text: string; conf: number; lines: { text: string; words: Word[] }[]; paras: string[] };
export async function read(c: HTMLCanvasElement, step: (p: number, s: string) => void): Promise<Read> {
  const r = await (await reader(step)).recognize(c, {}, { text: true, blocks: true }), lines: Read['lines'] = [], paras: string[] = [], out: string[] = [];
  for (const b of r.data.blocks ?? []) for (const p of b.paragraphs) {
    const ls = p.lines.map((l) => { const raw = l.words.map((x) => x.text.normalize('NFC')), fx = fixOcr(raw.join(' ')).split(' '), ok = fx.length === raw.length; return { text: fixOcr(l.text.trim()), words: l.words.map((x, i) => ({ text: ok ? fx[i] : raw[i], ...x.bbox })) }; }).filter((l) => l.text);
    if (!ls.length) continue; lines.push(...ls); paras.push(ls.map((l) => l.text.replace(/\s+/g, ' ')).join(' ')); out.push(ls.map((l) => l.text).join('\n'));
  }
  return { text: out.join('\n\n').trim(), conf: r.data.confidence, lines, paras };
}
/** Ảnh chụp nhỏ thì phóng to để đọc đúng dấu tiếng Việt */
export function forOcr(c: HTMLCanvasElement) { const m = Math.max(c.width, c.height), s = m < 1500 ? Math.min(3, 1900 / m) : m > 3600 ? 3600 / m : 1; if (s === 1) return c; const o = document.createElement('canvas'); o.width = Math.round(c.width * s); o.height = Math.round(c.height * s); const g = o.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, o.width, o.height); g.drawImage(c, 0, 0, o.width, o.height); return o; }
