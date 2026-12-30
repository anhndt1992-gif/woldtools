import { deaccent } from './text';
export const extOf = (n: string) => (n.includes('.') ? n.split('.').pop()!.toLowerCase() : '');
export const baseOf = (n: string) => n.replace(/\.[^.]+$/, '');
export const size = (b: number) => (b < 1024 ? `${b} B` : b < 1048576 ? `${Math.round(b / 1024).toLocaleString('vi-VN')} KB` : `${(b / 1048576).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} MB`);
/** Bỏ ký tự Windows cấm. Tên quá dài thì bớt khúc giữa, giữ đuôi file và phần cuối như "-trang-5" để các file không trùng tên. */
export function safeName(n: string) {
  const s = n.normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').replace(/\s+/g, ' ').trim(); if (s.length <= 150) return s || 'file';
  const e = s.match(/\.[a-z\d]{1,8}$/i)?.[0] ?? '', b = s.slice(0, s.length - e.length); return `${b.slice(0, 107 - e.length).replace(/[\ud800-\udbff]$/, '').trim()}...${b.slice(-40).replace(/^[\udc00-\udfff]/, '').trim()}${e}`;
}
export const asciiName = (n: string) => deaccent(n).replace(/[^\w.\- ()]/g, '').replace(/\s+/g, '-');
export type Out = { name: string; blob: Blob; note?: string };
export function save(blob: Blob, name: string) {
  const a = document.createElement('a'), u = URL.createObjectURL(blob);
  a.href = u; a.download = safeName(name); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000);
}
export function uniqueNames<T extends { name: string }>(list: T[]): T[] {
  const used = new Set<string>();
  return list.map((x) => { let name = x.name; const e = name.match(/(?<=[^/])\.[^./]+$/)?.[0] ?? '', b = name.slice(0, name.length - e.length); for (let k = 2; used.has(name.toLowerCase()); k++) name = `${b} (${k})${e}`; used.add(name.toLowerCase()); return name === x.name ? x : { ...x, name }; });
}
export async function saveZip(outs: Out[], name: string) {
  const Z = (await import('jszip')).default, z = new Z();
  for (const o of uniqueNames(outs.map((x) => ({ ...x, name: safeName(x.name) })))) z.file(o.name, o.blob);
  save(await z.generateAsync({ type: 'blob', compression: 'STORE' }), name);
}
export const toBlob = (c: HTMLCanvasElement, type = 'image/png', q?: number) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('Ảnh quá lớn, trình duyệt không xử lý được. Thử ảnh nhỏ hơn.'))), type, q));
export const pdfBlob = (b: Uint8Array) => new Blob([b as BlobPart], { type: 'application/pdf' });
/** File người dùng thả ở trang chủ, chuyển sang trang công cụ */
let waiting: File[] = [];
export const handOff = (f: File[]) => { waiting = f; };
export const takeOver = () => { const f = waiting; waiting = []; return f; };
export async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); } catch { const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
  toast('Đã chép');
}
let timer = 0;
export function toast(s: string, act?: [string, () => void]) {
  document.querySelector('.toast')?.remove(); const tu = document.activeElement as HTMLElement | null, d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = s; if (act) { const b = document.createElement('button'); b.type = 'button'; b.textContent = act[0]; b.onclick = () => { d.remove(); act[1](); /* nút vừa bấm đã mất: trả con trỏ bàn phím về chỗ trước đó */ setTimeout(() => { if (document.activeElement === document.body && tu?.isConnected) tu.focus({ preventScroll: true }); }, 0); }; d.append(b); } document.body.append(d);
  clearTimeout(timer); timer = window.setTimeout(() => d.remove(), act ? 7000 : 2400);
}
/** In một phần tử: chép ra khung riêng để không dính giao diện web */
export function printHTML(html: string, css = '', title = document.title) {
  const f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.setAttribute('sandbox', 'allow-same-origin allow-modals'); /* nội dung in lấy từ file người lạ: không cho chạy mã */ f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.append(f); const d = f.contentDocument!; d.open(); d.write(`<!doctype html><html lang="vi"><head><meta charset="utf-8"><title></title><style>*{box-sizing:border-box}body{margin:0;color:#000;-webkit-print-color-adjust:exact;print-color-adjust:exact}${css}</style></head><body>${html}</body></html>`); d.close(); d.title = title;
  const go = async () => { try { await d.fonts?.ready; await Promise.all([...d.images].map((i) => i.decode().catch(() => {}))); } catch {} const old = document.title; document.title = title; f.contentWindow!.focus(); f.contentWindow!.print(); document.title = old; setTimeout(() => f.remove(), 60000); };
  setTimeout(go, 60);
}
export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
