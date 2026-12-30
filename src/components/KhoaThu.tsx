'use client';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { cloud, hasCloud } from '@/lib/supabase';
import { useNotebook } from '@/lib/notebook';
import { batDauThu, conLai, hoiQuyen, quyenNho, type Quyen } from '@/lib/quyen';
import { Msg } from '@/tools/ui';
import { BT } from './BT';
import { NutZalo } from './dich-vu/NutZalo';
import { authErr } from './tai-khoan/api';

const Ctx = createContext(true);
/** Công cụ bên trong hỏi: người này được sửa, hay hết hạn nên chỉ xem */
export const useSua = () => useContext(Ctx);
/** Cổng của công cụ phải có tài khoản: chưa đăng nhập thì mời đăng ký, đăng nhập rồi thì bấm bắt đầu tính ngày, hết ngày thì còn xem */
export default function KhoaThu({ slug, ngay, ten, loi, xem, children }: { slug: string; ngay: number; ten: string; /** các câu nói rõ được gì */ loi: string[]; /** bản xem thử đặt dưới lời mời */ xem: ReactNode; children: ReactNode }) {
  const { ready, who, mail } = useNotebook(), [q, setQ] = useState<Quyen | null>(null), [err, setErr] = useState(''), [ban, setBan] = useState(false), [nay, setNay] = useState(() => Date.now());
  const hoi = useCallback(async () => { if (!who) return; setErr(''); try { setQ(await hoiQuyen(slug, who)); setNay(Date.now()); } catch (e) { const n = quyenNho(slug, who); if (n && (n.batDau || n.quanTri || n.con)) setQ(n); else setErr(authErr(e)); } }, [slug, who]);
  useEffect(() => { setQ(null); if (hasCloud) hoi(); }, [hoi]);
  // Đồng hồ đếm ngược. Quay lại trang mà đang hết hạn thì hỏi lại, biết đâu vừa được mở thêm ngày
  const con = !!q?.con && (q.den === null || q.den > nay); useEffect(() => { const i = setInterval(() => setNay(Date.now()), 30000), v = () => { if (!document.hidden) { setNay(Date.now()); if (q && !con) hoi(); } }; document.addEventListener('visibilitychange', v); return () => { clearInterval(i); document.removeEventListener('visibilitychange', v); }; }, [q, con, hoi]);
  const batDau = async () => { setBan(true); setErr(''); try { setQ(await batDauThu(slug, who)); setNay(Date.now()); } catch (e) { setErr(/42501|khong_co_quyen/.test(JSON.stringify(e)) ? 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.' : authErr(e)); cloud().then((s) => s.auth.getUser()).catch(() => {}); } finally { setBan(false); } };
  if (!hasCloud) return <>{children}</>; if (!ready || (who && !q && !err)) return <p className="dang-mo">Đang mở công cụ…</p>;
  if (who && !q) return <Msg kind="err">{err} <button type="button" className="btn alt sm" onClick={hoi}>Thử lại</button></Msg>;
  if (!who || (q && !q.batDau && !q.quanTri && !q.con)) return <div className="khoa-thu">
    <div className="moi-vao"><span className="o-khoa"><BT id="u-khoa" /></span><div><h2>{who ? `Bắt đầu ${ngay} ngày dùng thử` : `Đăng ký để dùng thử ${ngay} ngày`}</h2><ul>{loi.map((s) => <li key={s}><BT id="u-xong" />{s}</li>)}</ul>
      {err && <Msg kind="err">{err}</Msg>}
      {who ? <div className="bar"><button type="button" className="btn vang" disabled={ban} onClick={batDau}>{ban ? 'Đang mở…' : `Bắt đầu ${ngay} ngày dùng thử`}</button><span className="small soft">Thời gian tính từ lúc bấm nút này.</span></div>
        : <div className="bar"><Link className="btn vang" href={`/dang-nhap?moi=1&ve=/cong-cu/${slug}`} prefetch={false}><BT id="u-khoa" />Đăng ký, dùng thử {ngay} ngày</Link><Link className="btn alt" href={`/dang-nhap?ve=/cong-cu/${slug}`} prefetch={false}>Đã có tài khoản, đăng nhập</Link></div>}</div></div>{xem}</div>;
  const xin = `Mình muốn dùng tiếp công cụ ${ten} trên WoldTools. Tài khoản của mình: ${mail}`;
  return <Ctx.Provider value={con || !!q?.quanTri}>
    {q!.quanTri || (con && q!.den === null) ? null : con ? <p className="han"><BT id="hen-gio" /><span>Còn {conLai(q!.den! - nay)} dùng thử.</span><NutZalo className="link" chep={xin} chu="Muốn dùng lâu dài, nhắn Tuấn Anh" /></p>
      : <div className="han het"><BT id="u-khoa" /><p><b>Đã hết hạn dùng thử.</b> Kế hoạch của bạn còn nguyên: vẫn xem, in và tải Excel được. Muốn sửa và lập tiếp thì nhắn Tuấn Anh, bấm nút là chép sẵn lời nhắn để dán vào Zalo.</p><NutZalo className="btn" chep={xin} chu="Nhắn Zalo để dùng tiếp" /></div>}
    {children}</Ctx.Provider>;
}
