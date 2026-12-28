'use client';
import { useEffect, useState } from 'react';
import { rest } from '@/lib/supabase';
import { Fld, Msg, Sel } from '@/tools/ui';
import { authErr } from './api';
export default function Feedback() {
  const [loai, setLoai] = useState('gop_y'), [nd, setNd] = useState(''), [lh, setLh] = useState(''), [trang, setTrang] = useState(''), [st, setSt] = useState<'' | 'busy' | 'ok'>(''), [err, setErr] = useState('');
  useEffect(() => { const q = new URLSearchParams(location.search).get('tu') ?? ''; try { const u = q || (document.referrer && new URL(document.referrer).origin === location.origin ? new URL(document.referrer).pathname : ''); if (/^\/[a-z0-9/-]*$/.test(u)) setTrang(u.slice(0, 200)); } catch { /* bỏ qua */ } }, []);
  const send = async () => { setSt('busy'); setErr(''); try { const r = await rest('gop_y', { loai, noi_dung: nd.trim(), lien_he: lh.trim(), trang }); if (!r?.ok) throw new Error(/gui_qua_nhieu/.test(await r!.text()) ? 'Bạn đã gửi nhiều góp ý trong một giờ. Đợi chút rồi gửi tiếp nhé.' : 'Chưa gửi được. Thử lại sau ít phút.'); setSt('ok'); setNd(''); } catch (e) { setErr(authErr(e)); setSt(''); } };
  if (st === 'ok') return <div className="stack"><Msg kind="ok">Đã gửi. Cảm ơn bạn đã góp ý.</Msg><div className="bar"><button type="button" className="btn alt" onClick={() => setSt('')}>Gửi góp ý khác</button></div></div>;
  return <form className="tool stack" onSubmit={(e) => { e.preventDefault(); if (nd.trim() && st !== 'busy') send(); }}><Sel label="Loại góp ý" value={loai} set={setLoai} items={[['gop_y', 'Góp ý chung'], ['loi', 'Báo lỗi'], ['cong_cu', 'Muốn có công cụ mới']]} /><Fld label="Nội dung" hint={loai === 'loi' ? 'Ghi tên công cụ, loại file và chuyện gì xảy ra. Đừng gửi thông tin mật.' : undefined}><textarea rows={6} value={nd} onChange={(e) => setNd(e.target.value)} maxLength={4000} required /></Fld><Fld label="Email hoặc số điện thoại để trả lời (không bắt buộc)"><input value={lh} onChange={(e) => setLh(e.target.value)} maxLength={200} /></Fld>{trang && trang !== '/' && <p className="small soft">Gửi kèm trang bạn vừa mở: {trang}</p>}{err && <Msg kind="err">{err}</Msg>}<div className="bar"><button className="btn" disabled={st === 'busy' || !nd.trim()}>{st === 'busy' ? 'Đang gửi…' : 'Gửi'}</button></div></form>;
}
