'use client';
import { useState } from 'react';
import { docNgay, vn } from '@/lib/dates';
import { toast } from '@/lib/file';
import { boChot, chot, chu, doiCa, NGAY_SAI, ngayOn, O_NGAY, TUAN, xep, type DuAn, type KQ, type Tuan } from '@/lib/gantt';
import { Chk, Fld, Sel } from '@/tools/ui';
import { Hop } from './chung';
type P = { d: DuAn; k: KQ; luu: (d: DuAn) => void; dong: () => void; nhanDoi: (d: DuAn) => void; xoa: () => void };
/** Thông tin dự án, lịch làm việc, kế hoạch gốc */
export default function CaiDat({ d, k, luu, dong, nhanDoi, xoa }: P) {
  const [x, setX] = useState({ ten: d.ten, cty: d.cty, ql: d.ql, cot: d.cot, tuan: d.tuan as Tuan, le: d.le, nghi: d.nghi.map(vn).join(', '), bd: chu(k.bd) }), [hoi, setHoi] = useState(false), o = (f: keyof typeof x) => ({ value: String(x[f]), onChange: (e: React.ChangeEvent<HTMLInputElement>) => setX({ ...x, [f]: e.target.value }) });
  /** Dự án theo những gì đang ghi trong hộp, null là còn chỗ ghi sai */
  const lay = (): DuAn | null => {
    const l = x.nghi.split(/[;,\n]+/).map((s) => s.trim()).filter(Boolean), ng = l.map(docNgay), sai = l.filter((_, i) => !ngayOn(ng[i])); if (sai.length) { toast(`Chưa hiểu ngày nghỉ: ${sai.slice(0, 2).join(', ')}. Ghi kiểu 25/12/2026.`); return null; } if (!ngayOn(x.bd)) { toast(NGAY_SAI); return null; }
    const m = x.bd !== chu(k.bd) ? doiCa(d, k, x.bd) : d; return { ...m, ten: x.ten.trim() || d.ten, cty: x.cty.trim(), ql: x.ql.trim(), cot: x.cot.trim() || 'Người làm', tuan: x.tuan, le: x.le, nghi: [...new Set(ng as string[])].sort().slice(0, 60) };
  };
  /** Nút nào trong hộp cũng lưu luôn phần vừa sửa, kẻo bấm Chốt là mất tên mới gõ */
  const lam = (f: (m: DuAn) => DuAn, bao = '') => { const m = lay(); if (!m) return; luu(f(m)); if (bao) toast(bao); dong(); };
  return <Hop ten="Cài đặt dự án" dong={dong} rong><form className="stack" onSubmit={(e) => { e.preventDefault(); lam((m) => m); }}><div className="gt-o"><Fld label="Tên dự án"><input {...o('ten')} maxLength={120} required /></Fld><Fld label="Công ty"><input {...o('cty')} maxLength={120} /></Fld><Fld label="Quản lý dự án"><input {...o('ql')} maxLength={80} /></Fld><Fld label="Ngày bắt đầu" hint="Đổi ngày này thì cả dự án dời theo."><input {...O_NGAY} {...o('bd')} required /></Fld>
    <Sel label="Ngày làm việc" value={x.tuan} set={(v) => setX({ ...x, tuan: v as Tuan })} items={TUAN} /><Fld label="Tên cột người làm" hint="Ví dụ: Đội thi công, Bộ phận, Phụ trách."><input {...o('cot')} maxLength={30} /></Fld></div>
    <Chk label="Bỏ qua ngày lễ và ngày nghỉ bù của Việt Nam" on={x.le} set={(b) => setX({ ...x, le: b })} /><Fld label="Ngày công ty nghỉ thêm" hint="Cách nhau bằng dấu phẩy, ví dụ 25/12/2026, 02/01/2027."><input {...o('nghi')} maxLength={900} /></Fld><div className="bar"><button className="btn">Lưu cài đặt</button></div></form>
    <section className="goc"><h3>Kế hoạch gốc</h3><p className="small soft">{d.chot ? `Đã chốt ngày ${vn(d.chot)}. Thanh mảnh màu xám dưới mỗi việc là ngày theo kế hoạch gốc, sửa ngày sau đó là thấy sớm hay muộn bao nhiêu.` : 'Kế hoạch được duyệt thì chốt lại. Từ đó sửa ngày là thấy ngay sớm hay muộn bao nhiêu so với bản đã duyệt.'}</p><div className="bar"><button type="button" className="btn alt sm" onClick={() => lam((m) => chot(m, xep(m)), 'Đã chốt kế hoạch gốc')}>{d.chot ? 'Chốt lại theo bản hiện tại' : 'Chốt kế hoạch gốc'}</button>{d.chot && <button type="button" className="btn alt sm" onClick={() => lam(boChot, 'Đã bỏ kế hoạch gốc')}>Bỏ kế hoạch gốc</button>}</div></section>
    {hoi ? <div className="goc" role="alert"><p>Xoá dự án <b className="b">{d.ten}</b> cùng {d.viec.length} dòng việc? File đã tải về hay đã đưa lên Google vẫn còn.</p><div className="bar"><button type="button" className="btn red sm" onClick={xoa}>Xoá hẳn dự án này</button><button type="button" className="btn alt sm" autoFocus onClick={() => setHoi(false)}>Giữ lại</button></div></div>
      : <div className="bar"><button type="button" className="btn alt sm" onClick={() => { const m = lay(); if (m) { luu(m); nhanDoi(m); } }}>Nhân bản dự án</button><button type="button" className="btn red sm" onClick={() => setHoi(true)}>Xoá dự án</button></div>}</Hop>;
}
