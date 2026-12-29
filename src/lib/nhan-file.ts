'use client';
import { extOf, toast } from './file';
/* File tới từ ngoài web: nút Chia sẻ trên Android (public/sw.js cất tạm vào kho 'wt-nhan' rồi mở "/?nhan=số file")
   và "Mở bằng WoldTools" trên máy tính (launchQueue của Chrome, Edge). File chỉ nằm trong máy, lấy ra là xoá khỏi kho. */
const DUOI: Record<string, string> = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'text/plain': 'txt', 'text/csv': 'csv', 'application/zip': 'zip', 'application/msword': 'doc', 'application/vnd.ms-excel': 'xls', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx' };
type HangCho = { setConsumer(f: (p: { files?: readonly { getFile(): Promise<File> }[] }) => void): void };
const nghe = new Set<(f: File[]) => void>(); let cho: File[] = [], daNoi = false, daLay = false;
/** Trang chủ chưa mở thì giữ lại, mở ra là đưa ngay */
const dua = (f: File[]) => { if (!f.length) return; if (nghe.size) nghe.forEach((g) => g(f)); else cho = f; };
/** Vài app chia sẻ file không có đuôi, thêm vào để web biết đó là file gì */
const dat = (b: Blob, ten: string, loai: string) => new File([b], !extOf(ten) && DUOI[loai] ? `${ten || 'file'}.${DUOI[loai]}` : ten || 'file', { type: loai });
async function layChiaSe() {
  const n = new URLSearchParams(location.search).get('nhan'); if (n === null || daLay) return; daLay = true;
  const ra: File[] = [];
  try { const c = await caches.open('wt-nhan'); for (const q of await c.keys()) { const r = await c.match(q); if (r) ra.push(dat(await r.blob(), decodeURIComponent(r.headers.get('x-ten') ?? ''), r.headers.get('content-type') ?? '')); await c.delete(q); } } catch { /* báo ở dưới */ }
  history.replaceState(null, '', location.pathname); // bỏ '?nhan=' khỏi địa chỉ; đưa null để Next tự ghi lại trạng thái của nó
  if (ra.length) dua(ra); else toast('Chưa nhận được file. Bạn chọn file trong máy giúp mình nhé.');
}
/** Trang chủ gọi trong useEffect; hàm trả về dùng để thôi nghe */
export function ngheFile(cb: (f: File[]) => void): () => void {
  nghe.add(cb); if (cho.length) { const f = cho; cho = []; cb(f); }
  void layChiaSe();
  if (!daNoi) { daNoi = true; (window as unknown as { launchQueue?: HangCho }).launchQueue?.setConsumer((p) => { if (p.files?.length) Promise.all(p.files.map((h) => h.getFile())).then(dua, () => toast('Không mở được file này. File có thể đã bị chuyển chỗ.')); }); }
  return () => { nghe.delete(cb); };
}
