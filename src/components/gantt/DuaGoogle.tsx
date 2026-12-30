'use client';
import { useState } from 'react';
import { save, safeName } from '@/lib/file';
import { LEN_GG, MOI_GG, TRANG_GG, VE_GG, type Buoc } from '@/lib/gantt-google';
import { Drop, friendly, Msg } from '@/tools/ui';
import { BT } from '../BT';
import { Hop } from './chung';
type P = { ten: string; lam: () => Promise<Blob>; nhanFile: (f: File) => Promise<string>; dong: () => void };
const Cac = ({ l }: { l: Buoc[] }) => <ol className="gt-buoc">{l.map((b) => <li key={b.ten}><p><b className="b">{b.link ? <a href={b.link} target="_blank" rel="noopener">{b.ten}</a> : b.ten}</b></p><p>{b.lam}</p></li>)}</ol>;
/** Chỉ cách tự đưa kế hoạch lên Google Trang tính, và nhận lại file mọi người đã sửa */
export default function DuaGoogle({ ten, lam, nhanFile, dong }: P) {
  const [ban, setBan] = useState(''), [loi, setLoi] = useState(''), [ok, setOk] = useState('');
  const chay = async (viec: string, f: () => Promise<void>) => { setBan(viec); setLoi(''); setOk(''); try { await f(); } catch (e) { setLoi(friendly(e)); } finally { setBan(''); } };
  return <Hop ten="Đưa kế hoạch lên Google Trang tính" dong={dong} rong><p>Cả công ty mở chung một đường dẫn, sửa số ngày hay phần trăm là sơ đồ tự chạy. Các bước này có sẵn trong file Excel, ở trang <b className="b">{TRANG_GG}</b>, nên bạn gửi file cho người khác làm cũng được.</p>
    <button type="button" className="btn" disabled={!!ban} onClick={() => chay('Đang tạo file…', async () => save(await lam(), `${safeName(ten)}.xlsx`))}><BT id="u-tai" />Tải file Excel</button>
    <Cac l={LEN_GG} />
    <section className="goc"><h3>Khi kế hoạch có bản mới</h3><Cac l={MOI_GG} /></section>
    <section className="goc"><h3>Lấy phần mọi người đã sửa về WoldTools</h3><p>{VE_GG[0].lam} Rồi chọn file đó ở đây, dự án cũ sẽ được cập nhật.</p><Drop slim take={false} ext={['xlsx']} onFiles={(f) => chay('Đang đọc file…', async () => setOk(await nhanFile(f[0])))} label="Chọn file vừa tải từ Google" />{ban && <p role="status" className="soft">{ban}</p>}{ok && <Msg kind="ok">{ok}</Msg>}{loi && <Msg kind="err">{loi}</Msg>}</section></Hop>;
}
