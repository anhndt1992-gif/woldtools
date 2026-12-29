'use client';
import { useEffect, useRef, useState } from 'react';
import { BT } from '@/components/BT';
import { dangKy } from '@/components/CaiApp';
import { size } from '@/lib/file';
type KQ = { ok: boolean; byte?: number; loi?: string; luc?: number };
/** Nhờ public/sw.js cất một địa chỉ vào máy. `viec` là mã lượt lưu, hoặc 'xong', 'xoa', 'tinh-trang' */
const nho = async (p: string, viec: string, signal?: AbortSignal): Promise<KQ> => { const r = await fetch(p, { headers: { 'x-wt-viec': viec }, signal }); return /json/.test(r.headers.get('content-type') ?? '') ? r.json() : { ok: false, loi: 'sw' }; };
/** Chờ sw.js nắm quyền trang này (lần đầu vào web mất một hai giây) */
const nam = async () => { if (!(await dangKy())) return false; const s = navigator.serviceWorker; if (!s.controller) await Promise.race([new Promise((ok) => s.addEventListener('controllerchange', ok, { once: true })), new Promise((ok) => { setTimeout(ok, 10000); })]); return !!s.controller; };
/** Mạng di động hay rớt một hai yêu cầu: tự thử lại vài lần rồi mới báo */
const nhoLai = async (p: string, viec: string, signal: AbortSignal): Promise<KQ> => { for (let i = 1; ; i++) { const r = await nho(p, viec, signal).catch((): KQ => ({ ok: false, loi: 'mang' })); if (r.ok || i > 3 || signal.aborted || r.loi === 'het-cho' || r.loi === 'sw') return r; await new Promise((ok) => { setTimeout(ok, i * 900); }); } };
const LOI: Record<string, string> = { sw: 'Trình duyệt này chưa cho lưu. Tải lại trang rồi thử lại, hoặc mở bằng Chrome, Edge, Safari.', 'het-cho': 'Máy sắp hết chỗ trống nên chưa lưu đủ. Bạn xoá bớt file rồi bấm lưu lại.', mang: 'Mạng chập chờn nên chưa lưu đủ. Bấm lưu lại, phần đã có sẽ không phải tải lần nữa.' };
export default function LuuSan({ ds, mb, chu }: { ds: string[]; mb: string; chu: string }) {
  const [tt, setTT] = useState<'nghi' | 'chay' | 'dung'>('nghi'), [n, setN] = useState(0), [b, setB] = useState(0), [luc, setLuc] = useState(0), [loi, setLoi] = useState(''), dung = useRef<AbortController | null>(null);
  useEffect(() => { if (navigator.serviceWorker?.controller) nho('/__wt', 'tinh-trang').then((r) => { if (r.luc) setLuc(r.luc); }).catch(() => {}); return () => dung.current?.abort(); }, []);
  const chay = async () => {
    const a = new AbortController(), luot = String(Date.now()), hang = ds[Symbol.iterator](); let xong = 0, tong = 0, hong = ''; dung.current = a; setTT('chay'); setLoi(''); setN(0); setB(0);
    if (!(await nam().catch(() => false))) { setTT('nghi'); setLoi(LOI.sw); return; }
    void navigator.storage?.persist?.().catch(() => false);
    const tho = async () => { for (const p of hang) { if (a.signal.aborted || hong === 'het-cho' || hong === 'sw') return; const r = await nhoLai(p, luot, a.signal); if (a.signal.aborted) return; if (r.ok) { tong += r.byte ?? 0; setB(tong); } else hong = r.loi ?? 'mang'; setN(++xong); } };
    await Promise.all([tho(), tho(), tho(), tho()]); if (a.signal.aborted) { setTT('dung'); return; }
    if (hong) setLoi(LOI[hong] ?? LOI.mang); else if ((await nho('/__wt', 'xong').catch((): KQ => ({ ok: false }))).ok) setLuc(Date.now()); else setLoi(LOI.mang); setTT('nghi');
  };
  const xoa = async () => { if ((await nho('/__wt', 'xoa').catch((): KQ => ({ ok: false }))).ok) { setLuc(0); setB(0); setTT('nghi'); } };
  return <section className="ta-luu panel"><h2>Lưu sẵn để dùng khi mất mạng</h2><p>{chu} Chiếm khoảng {mb} MB trong máy, nên làm khi có Wi-Fi. Khi web có bản mới, phần đã lưu tự cập nhật lúc máy có mạng.</p>
    {tt === 'chay' ? <><div className="prog" role="progressbar" aria-label="Đang lưu" aria-valuemin={0} aria-valuemax={ds.length} aria-valuenow={n}><i style={{ width: `${(n / ds.length) * 100}%` }} /></div><div className="bar"><span className="num">Đã lưu {n}/{ds.length} phần, {size(b)}</span><button type="button" className="btn alt sm" onClick={() => dung.current?.abort()}>Dừng lại</button></div></>
      : <>{!!luc && !loi && <p className="msg ok" role="status">Đã lưu xong lúc {new Date(luc).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'numeric', year: 'numeric' })}{b > 0 && `, vừa thêm ${size(b)}`}. Mất mạng vẫn mở được.</p>}{tt === 'dung' && <p className="msg" role="status">Đã dừng. Phần đã lưu vẫn dùng được, bấm lưu lại để làm tiếp.</p>}{loi && <p className="msg err" role="alert">{loi}</p>}
        <div className="bar"><button type="button" className="btn" onClick={() => void chay()}><BT id="u-tai" />{luc || tt === 'dung' || loi ? 'Lưu lại' : 'Lưu sẵn vào máy'}</button>{!!luc && <button type="button" className="btn alt" onClick={() => void xoa()}><BT id="u-thung-rac" />Xoá phần đã lưu</button>}</div></>}
  </section>;
}
