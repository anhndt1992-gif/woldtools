'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { boMayNay } from '@/lib/so-lieu';
import { cloud } from '@/lib/supabase';
import { Msg } from '@/tools/ui';
import CongCu from '../quan-tri/CongCu';
import DungThu from '../quan-tri/DungThu';
import NguoiDung from '../quan-tri/NguoiDung';
import PhieuExcel from '../quan-tri/PhieuExcel';
import { KY, type SoLieu } from '../quan-tri/phan-tich';
import { GopY, Nguoi, ThongBao } from '../quan-tri/QuanLy';
import TongQuan from '../quan-tri/TongQuan';
import { authErr, useMe } from './api';
const TABS = [['tong-quan', 'Tổng quan'], ['excel', 'Phiếu dịch vụ'], ['cong-cu', 'Công cụ'], ['nguoi-dung', 'Người dùng web'], ['gop-y', 'Góp ý'], ['tai-khoan', 'Tài khoản'], ['dung-thu', 'Dùng thử'], ['thong-bao', 'Thông báo']] as const, SO = ['tong-quan', 'cong-cu', 'nguoi-dung'];
export default function Admin() {
  const [me] = useMe(), [tab, setTab] = useState('tong-quan'), [ky, setKy] = useState(30), [d, setD] = useState<SoLieu | null>(null), [luc, setLuc] = useState(''), [cho, setCho] = useState(false), [err, setErr] = useState(''), [loi, setLoi] = useState(''), [moi, setMoi] = useState(0), lan = useRef(0), dau = useRef<HTMLDivElement>(null);
  // Đổi kỳ liên tiếp thì chỉ nhận câu trả lời của lần bấm cuối
  const load = useCallback(async () => { const n = ++lan.current; setCho(true); setLoi(''); try { const { data, error } = await (await cloud()).rpc('phan_tich', { p_ngay: ky }); if (n !== lan.current) return; if (error) throw error; setD(data as SoLieu); setLuc(new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })); } catch (e) { if (n === lan.current) setLoi((e as { code?: string })?.code === 'PGRST202' ? 'Máy chủ chưa bật phần số liệu. Cần chạy file so_lieu.sql trong thư mục supabase/migrations, rồi tải lại trang.' : authErr(e)); } finally { if (n === lan.current) setCho(false); } }, [ky]);
  const demMoi = useCallback(async () => { try { const { count } = await (await cloud()).from('yeu_cau_excel').select('id', { count: 'exact', head: true }).eq('trang_thai', 'moi'); setMoi(count ?? 0); } catch { /* chỉ là con số nhắc việc */ } }, []);
  const vao = !!me && me !== 'loi' && me.quanTri; useEffect(() => { if (vao) { boMayNay(); load(); } }, [vao, load]); useEffect(() => { if (vao) demMoi(); }, [vao, demMoi]);
  const sang = (t: string) => { setTab(t); setErr(''); dau.current?.scrollIntoView({ block: 'nearest' }); };
  if (me === null) return <p className="soft">Đang mở…</p>; if (me === 'loi') return <div className="stack narrow"><h1>Quản trị</h1><Msg kind="err">Chưa nối được với máy chủ. <button type="button" className="btn alt sm" onClick={() => location.reload()}>Thử lại</button></Msg></div>; if (!me || !me.quanTri) return <div className="stack narrow"><h1>Quản trị</h1><Msg>Trang này dành cho quản trị viên. {!me && <Link href="/dang-nhap?ve=/quan-tri" prefetch={false}>Đăng nhập</Link>}</Msg></div>;
  return <div ref={dau}><h1 style={{ marginBottom: 14 }}>Quản trị</h1>{err && <Msg kind="err">{err}</Msg>}<div className="tabs" role="tablist">{TABS.map(([k, n]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => sang(k)}>{n}{k === 'excel' && moi > 0 && <span className="num"> ({moi})</span>}{k === 'gop-y' && !!d?.tong.gop_y && <span className="num"> ({d.tong.gop_y})</span>}</button>)}</div><div className="sheet">
    {SO.includes(tab) ? <><div className="ky"><div className="seg" role="group" aria-label="Chọn kỳ xem">{KY.map(([k, n]) => <button key={k} type="button" aria-pressed={ky === k} onClick={() => setKy(k)}>{n}</button>)}</div><span className="small soft" role="status">{cho ? 'Đang lấy số…' : luc && `Cập nhật lúc ${luc}`}</span><button type="button" className="btn alt sm" disabled={cho} onClick={load}>Lấy số mới</button></div>
      {loi && <Msg kind="err">{loi} <button type="button" className="btn alt sm" onClick={load}>Thử lại</button></Msg>}
      {d ? <div className={cho ? 'cho' : ''} aria-busy={cho}>{tab === 'tong-quan' ? <TongQuan d={d} sang={sang} phieu={moi} /> : tab === 'cong-cu' ? <CongCu d={d} /> : <NguoiDung d={d} />}</div> : !loi && <p className="soft">Đang mở…</p>}</>
      : tab === 'excel' ? <PhieuExcel fail={setErr} again={demMoi} d={d} /> : tab === 'gop-y' ? <GopY fail={setErr} again={load} /> : tab === 'tai-khoan' ? <Nguoi fail={setErr} /> : tab === 'dung-thu' ? <DungThu fail={setErr} /> : <ThongBao fail={setErr} />}</div></div>;
}
