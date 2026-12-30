'use client';
import { useCallback, useEffect, useState } from 'react';
import { toast } from '@/lib/file';
import { conLai } from '@/lib/quyen';
import { cloud } from '@/lib/supabase';
import { authErr } from '../tai-khoan/api';
type N = { id: string; email: string; ten: string; bat_dau: string; den: string | null; so: number; sua_luc: string | null; luc: string };
const CC = 'tien-do-du-an', gio = (s: string | null) => (s ? new Date(s).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' }) : 'chưa lập');
/** Ai đang dùng thử công cụ Tiến độ dự án, mở thêm ngày hoặc mở hẳn cho người đã trả tiền */
export default function DungThu({ fail }: { fail: (s: string) => void }) {
  const [l, setL] = useState<N[] | null>(null), [ban, setBan] = useState('');
  const load = useCallback(async () => { try { const { data, error } = await (await cloud()).rpc('ds_dung_thu', { p_cong_cu: CC }); if (error) throw error; setL(data as N[]); } catch (e) { fail(authErr(e)); } }, [fail]); useEffect(() => { load(); }, [load]);
  const cap = async (n: N, ngay: number, han = false) => { if (!ngay && !han && !confirm(`Khoá công cụ với ${n.email}? Người này vẫn xem và tải kế hoạch được, không sửa được nữa.`)) return; setBan(n.id); fail(''); try { const { error } = await (await cloud()).rpc('cap_quyen', { p_id: n.id, p_cong_cu: CC, p_ngay: ngay, p_mo_han: han }); if (error) throw error; toast(han ? `Đã mở hẳn cho ${n.email}` : ngay ? `Đã thêm ${ngay} ngày cho ${n.email}` : `Đã khoá với ${n.email}`); await load(); } catch (e) { fail(authErr(e)); } finally { setBan(''); } };
  if (!l) return <p className="soft">Đang mở…</p>; const con = (n: N) => (n.den ? Date.parse(n.den) - Date.parse(n.luc) : Infinity), dang = l.filter((n) => con(n) > 0).length;
  return <div className="stack"><p className="soft">Công cụ Tiến độ dự án: {l.length} người đã bấm dùng thử, {dang} người đang còn hạn. Khách nhắn Zalo muốn dùng tiếp thì mở thêm ngày ở đây.</p>{!l.length ? <p className="trong">Chưa có ai dùng thử.</p> : <div className="scroll"><table className="t qt-thu"><thead><tr><th>Email</th><th>Tên</th><th>Bắt đầu</th><th>Còn lại</th><th className="r">Dự án</th><th>Sửa lần cuối</th><th>Mở thêm</th></tr></thead><tbody>{l.map((n) => { const c = con(n); return <tr key={n.id}><td><b className="b">{n.email}</b></td><td>{n.ten}</td><td className="num" data-ten="Bắt đầu">{gio(n.bat_dau)}</td><td data-ten="Còn lại">{c === Infinity ? <b className="b">Mở hẳn</b> : c > 0 ? conLai(c) : <span className="gt-tt tt-tre">Hết hạn</span>}</td><td className="r" data-ten="Dự án">{n.so}</td><td className="num" data-ten="Sửa lần cuối">{gio(n.sua_luc)}</td>
    <td><span className="bar gon">{[7, 30, 365].map((d) => <button key={d} type="button" className="btn alt sm" disabled={!!ban || c === Infinity} onClick={() => cap(n, d)}>{d === 365 ? '1 năm' : `${d} ngày`}</button>)}<button type="button" className="btn alt sm" disabled={!!ban || c === Infinity} onClick={() => cap(n, 0, true)}>Mở hẳn</button><button type="button" className="btn red sm" disabled={!!ban || c <= 0} onClick={() => cap(n, 0)}>Khoá</button></span></td></tr>; })}</tbody></table></div>}</div>;
}
