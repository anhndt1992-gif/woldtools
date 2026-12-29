'use client';
import { useCallback, useEffect, useState } from 'react';
import { BT } from '@/components/BT';
import { vn } from '@/lib/dates';
import { BUOC, chuanMa, loiMa, tenViec, TT, type TrangThai } from '@/lib/dich-vu';
import { goi, hasCloud } from '@/lib/supabase';
import { Msg } from '@/tools/ui';
import { NutZalo } from './NutZalo';
type Kq = { ma: string; loai: string; trang_thai: TrangThai; hen_giao: string | null; loi_nhan: string; tao_luc: string; doi_luc: string };
const ngay = (s: string) => new Date(s).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' });
/** Khách nhập mã phiếu để xem tới bước nào. Đường dẫn ?ma=EX-... thì tự xem luôn */
export default function TienDo() {
  const [q, setQ] = useState(''), [k, setK] = useState<Kq | null>(null), [err, setErr] = useState(''), [dang, setDang] = useState(false);
  const xem = useCallback(async (s: string) => {
    const m = chuanMa(s); setK(null); setErr(''); if (!m) { setErr(loiMa(s)); return; }
    setQ(m); setDang(true); try { const r = await goi<Kq | null>('xem_yeu_cau_excel', { p_ma: m }); if (r) setK(r); else setErr(`Không thấy mã ${m}. Bạn kiểm lại từng chữ, hoặc nhắn Zalo để hỏi.`); } catch (e) { setErr((e as Error).message === 'gui_qua_nhieu' ? 'Bạn đã xem nhiều lần trong một giờ. Đợi một lát rồi xem lại nhé.' : (e as Error).message); } finally { setDang(false); }
  }, []);
  useEffect(() => {
    const m = new URLSearchParams(location.search).get('ma'); if (m) { setQ(m); xem(m); document.getElementById('tien-do')?.scrollIntoView(); return; }
    const f = () => { try { setQ(localStorage.getItem('wt:excel-ma') ?? ''); } catch { /* máy chặn lưu */ } }; f(); addEventListener('wt-phieu', f); return () => removeEventListener('wt-phieu', f);
  }, [xem]);
  if (!hasCloud) return null; const i = k ? BUOC.indexOf(k.trang_thai) : -1;
  return <div className="stack"><form className="tra" onSubmit={(e) => { e.preventDefault(); if (!dang) xem(q); }}><label className="sr" htmlFor="ma-phieu">Mã phiếu</label><input id="ma-phieu" className="inp num" value={q} onChange={(e) => setQ(e.target.value)} placeholder="EX-7K3QM" maxLength={20} autoComplete="off" autoCapitalize="characters" spellCheck={false} /><button className="btn" disabled={dang}>{dang ? 'Đang xem…' : 'Xem tiến độ'}</button></form>
    {err && <Msg kind="err">{err}</Msg>}
    {k && <div className="kq-phieu" role="status"><p><b className="num">{k.ma}</b>, {tenViec(k.loai).toLowerCase()}, gửi ngày {ngay(k.tao_luc)}</p>
      {i >= 0 ? <ol className="buoc">{BUOC.map((b, n) => <li key={b} className={n < i ? 'da' : n === i ? 'nay' : ''} aria-current={n === i ? 'step' : undefined}>{n < i ? <BT id="u-xong" /> : <i aria-hidden="true">{n + 1}</i>}<span>{TT[b].ten}</span></li>)}</ol> : <Msg>{TT[k.trang_thai].ten}</Msg>}
      <p>{TT[k.trang_thai].nghia}</p>{k.hen_giao && i >= 0 && i < BUOC.indexOf('cho_thu') && <p>Hẹn gửi bản dùng thử: <b className="b num">{vn(k.hen_giao)}</b></p>}{k.loi_nhan && <blockquote>{k.loi_nhan}</blockquote>}<p className="small soft">Cập nhật ngày {ngay(k.doi_luc)}</p><div><NutZalo chep={`Chào bạn, mình hỏi về phiếu ${k.ma}.`} chu="Hỏi qua Zalo" className="btn alt sm" /></div></div>}
  </div>;
}
