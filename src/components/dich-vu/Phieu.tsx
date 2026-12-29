'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { BT } from '@/components/BT';
import { today, vn } from '@/lib/dates';
import { boHoiTrong, cauViec, chuanSdt, DV, LOAI_VIEC, loiNgay, tenViec, themHoi, tuViet, VIEC, type LoaiViec } from '@/lib/dich-vu';
import { copy } from '@/lib/file';
import { ghi } from '@/lib/so-lieu';
import { goi, hasCloud } from '@/lib/supabase';
import { Chk, Msg } from '@/tools/ui';
import { NutZalo } from './NutZalo';
const NHAP = 'wt:excel-nhap', MA = 'wt:excel-ma', TOI_DA = 4000;
const LOI: Record<string, string> = { gui_qua_nhieu: 'Máy này đã gửi 5 phiếu trong một giờ.', web_het_luot: 'Hôm nay web đã nhận đủ số phiếu trong ngày.', ngay_sai: 'Ngày cần chưa hợp lý.' };
const nho = (k: string, v: string) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* máy chặn lưu */ } };
type Sai = Partial<Record<'loai' | 'nd' | 'ten' | 'sdt' | 'ngay' | 'dongY', string>>;
const Chon = ({ x, on, set }: { x: LoaiViec; on: boolean; set: () => void }) => <label className="o-viec"><input type="radio" name="loai" value={x.id} checked={on} onChange={set} /><BT id={x.bt} /><span>{x.ten}</span></label>;
/** Phiếu yêu cầu. san: tên các công cụ, mẫu miễn phí theo đường dẫn, trang tĩnh tra sẵn để khỏi nạp cả danh sách */
export default function Phieu({ san }: { san: Record<string, string> }) {
  const [loai, setLoai] = useState(''), [nd, setNd] = useState(''), [ten, setTen] = useState(''), [sdt, setSdt] = useState(''), [ngay, setNgay] = useState(''), [file, setFile] = useState(false), [dongY, setDongY] = useState(false);
  const [sai, setSai] = useState<Sai>({}), [dang, setDang] = useState(false), [err, setErr] = useState(''), [ma, setMa] = useState(''), f = useRef<HTMLFormElement>(null), xong = useRef<HTMLDivElement>(null), o = useRef<HTMLTextAreaElement>(null), /** khách đã tự bấm ô có file */ tay = useRef(false), v = VIEC[loai];
  useEffect(() => {
    ghi('dich_vu', 'mo'); let d: { nd?: unknown; loai?: string } = {}; try { d = JSON.parse(localStorage.getItem(NHAP) ?? '{}') ?? {}; } catch { /* nháp hỏng hoặc máy chặn lưu */ }
    // Mạng chậm: khách có thể đã chọn, đã gõ trước khi trang chạy xong. Phần đó được ưu tiên hơn đường dẫn và nháp cũ
    const g = f.current, chu = (s: string) => g?.querySelector<HTMLInputElement>(s)?.value ?? '', id = [chu('[name=loai]:checked'), new URLSearchParams(location.search).get('loai') ?? '', d.loai ?? ''].find((x) => VIEC[x]), nay = chu('#ke-viec') || (typeof d.nd === 'string' ? d.nd.slice(0, 2 * TOI_DA) : '');
    if (nay) setNd(nay); if (id) { setLoai(id); setFile(VIEC[id]!.nhom === 'sua'); } if (chu('[autocomplete=name]')) setTen(chu('[autocomplete=name]')); if (chu('[type=tel]')) setSdt(chu('[type=tel]')); if (chu('[type=date]')) setNgay(chu('[type=date]'));
    const [coFile, dy] = [...(g?.querySelectorAll<HTMLInputElement>('.chk input') ?? [])]; if (coFile?.checked) { tay.current = true; setFile(true); } if (dy?.checked) setDongY(true);
  }, []);
  // Giữ lại phần đang viết dở, lỡ tắt trang vẫn còn. Không giữ tên và số điện thoại
  useEffect(() => { if (loai || nd) nho(NHAP, JSON.stringify({ loai, nd })); }, [loai, nd]);
  useEffect(() => { if (ma) { xong.current?.focus({ preventScroll: true }); xong.current?.scrollIntoView({ block: 'start' }); } }, [ma]);
  // Đổi loại việc: câu hỏi cũ chưa điền thì thay bằng câu hỏi của việc mới, câu đã điền thì giữ. Ô có file đi theo loại việc cho tới khi khách tự bấm
  const chon = (id: string) => { const m = VIEC[id]!; setLoai(id); setSai((s) => ({ ...s, loai: undefined })); setNd((s) => { const g = boHoiTrong(s); return g === s.trim() ? s : themHoi(g, m.hoi); }); if (!tay.current) setFile(m.nhom === 'sua'); };
  const chen = () => { setNd((s) => themHoi(s, v!.hoi)); o.current?.focus(); };
  const so = chuanSdt(sdt), sach = boHoiTrong(nd), du = sach.length - TOI_DA;
  const tomTat = [`Loại việc: ${loai ? tenViec(loai) : 'chưa chọn'}`, sach, ten.trim() && `Tên: ${ten.trim()}`, sdt.trim() && `Điện thoại: ${sdt.trim()}`, ngay && `Cần trước: ${vn(ngay)}`].filter(Boolean).join('\n');
  const loiNhan = `Chào ${DV.nguoi}, mình vừa gửi phiếu ${ma} trên WoldTools, nhờ ${cauViec(loai)}.${file ? ' Mình gửi file đang dùng ở đây.' : ''}`;
  // Đưa khách tới chỗ sai đầu tiên sao cho đọc được cả câu báo, kể cả trên điện thoại
  const toiLoi = () => { const b = f.current?.querySelector('.sai[id]'), k = b?.closest('.xl-hang') as HTMLElement | null, lon = !!b?.hasAttribute('data-dau'), e = lon ? k?.querySelector<HTMLElement>('input, textarea') : f.current?.querySelector<HTMLElement>('.o-ba [aria-invalid=true], .chk [aria-invalid=true]'); e?.focus({ preventScroll: true }); (lon ? k : e?.closest('.fld, .chk')?.parentElement ?? e)?.scrollIntoView({ block: lon ? 'start' : 'center' }); };
  const gui = async () => {
    const s: Sai = {}; if (!loai) s.loai = 'Bạn chọn một việc gần đúng nhất.'; if (tuViet(nd).length < 10) s.nd = nd.trim() ? 'Bạn kể thêm một chút, ít nhất một câu.' : 'Bạn kể việc cần làm ở đây.'; else if (du > 0) s.nd = `Dài quá ${du.toLocaleString('vi-VN')} chữ cái. Bạn bớt lại, phần còn lại gửi qua Zalo.`; if (!ten.trim()) s.ten = 'Bạn cho biết tên để tiện xưng hô.'; if (!so) s.sdt = sdt.trim() ? 'Số này chưa đúng. Số di động có 10 chữ số, bắt đầu bằng 0.' : 'Cần số Zalo để gửi báo giá cho bạn.'; const ln = loiNgay(ngay, today()); if (ln) s.ngay = ln; if (!dongY) s.dongY = 'Bạn đánh dấu ô này thì phiếu mới gửi được.';
    setSai(s); setErr(''); if (Object.keys(s).length) { setTimeout(toiLoi, 0); return; }
    if (!hasCloud) { setErr('Trang này chưa nối máy chủ.'); return; }
    setDang(true); try { const m = await goi<string>('gui_yeu_cau_excel', { p_loai: loai, p_noi_dung: sach, p_ten: ten.trim(), p_dien_thoai: so, p_can_truoc: ngay || null, p_co_file: file }); setMa(m); nho(MA, m); nho(NHAP, ''); ghi('dich_vu', 'gui'); dispatchEvent(new Event('wt-phieu')); } catch (e) { const m = (e as Error).message; setErr(LOI[m] ?? m); } finally { setDang(false); }
  };
  const Loi = ({ k, dau }: { k: keyof Sai; /** nằm ngay dưới tiêu đề của phần đó */ dau?: boolean }) => sai[k] ? <span className="sai" id={`sai-${k}`} role="alert" data-dau={dau || undefined}>{sai[k]}</span> : null, bao = (k: keyof Sai) => ({ 'aria-invalid': sai[k] ? true : undefined, 'aria-describedby': sai[k] ? `sai-${k}` : undefined });
  if (ma) return <div className="xl-to da-gui" ref={xong} tabIndex={-1}><div className="xl-hang"><i aria-hidden="true"><BT id="u-xong" /></i><div><h2>Đã nhận phiếu của bạn</h2><p className="xl-ma"><span>Mã phiếu</span><b className="num">{ma}</b><button type="button" className="btn alt sm" onClick={() => copy(ma)}><BT id="u-chep" />Chép mã</button></p></div></div>
    <div className="xl-hang"><i aria-hidden="true">1</i><div><h3>Nhắn Zalo để được trả lời nhanh hơn</h3><p className="soft">Bấm nút bên dưới, lời nhắn này được chép sẵn. Trong Zalo bạn chỉ việc dán vào{file ? ' rồi gửi kèm file' : ''}.</p><blockquote>{loiNhan}</blockquote><NutZalo className="btn" chu="Chép lời nhắn và mở Zalo" chep={loiNhan} /></div></div>
    <div className="xl-hang"><i aria-hidden="true">2</i><div><h3>Theo dõi phiếu</h3><p className="soft">Bạn giữ mã này. Lúc nào cần thì nhập vào mục <a href="#tien-do">Xem tiến độ</a> bên dưới.</p><button type="button" className="link" onClick={() => { setMa(''); setNd(''); setLoai(''); setNgay(''); setFile(false); tay.current = false; }}>Gửi phiếu khác</button></div></div></div>;
  return <form ref={f} className="xl-to" noValidate onSubmit={(e) => { e.preventDefault(); if (!dang) gui(); }}>
    <fieldset className="xl-hang"><i aria-hidden="true">1</i><div><legend><h3>Bạn cần làm gì?</h3></legend><Loi k="loai" dau />
      <div className="nhom-viec"><div><p>Làm file mới</p><div className="o-luoi">{LOAI_VIEC.filter((x) => x.nhom === 'moi').map((x) => <Chon key={x.id} x={x} on={loai === x.id} set={() => chon(x.id)} />)}</div></div><div><p>Sửa file đang có</p><div className="o-luoi">{LOAI_VIEC.filter((x) => x.nhom === 'sua').map((x) => <Chon key={x.id} x={x} on={loai === x.id} set={() => chon(x.id)} />)}</div></div></div>
      {!!v?.san?.length && <p className="thu-truoc"><BT id="u-tai" /><span>Có thể bạn chưa cần thuê. Thử bản miễn phí trước: {v.san.map((h, i) => <span key={h}>{i > 0 && ', '}<Link href={h} prefetch={false}>{san[h]}</Link></span>)}.</span></p>}
    </div></fieldset>
    <div className="xl-hang"><i aria-hidden="true">2</i><div><h3><label htmlFor="ke-viec">Kể việc cần làm</label></h3><Loi k="nd" dau />
      <div className="ke"><textarea id="ke-viec" ref={o} rows={8} value={nd} onChange={(e) => { setNd(e.target.value); if (sai.nd) setSai((s) => ({ ...s, nd: undefined })); }} placeholder="Viết như đang nói với đồng nghiệp, không cần từ chuyên môn." {...bao('nd')} />
        <div className="nen-ghi"><p>Nên có</p><ul>{(v?.hoi ?? ['Đang làm việc này bằng cách nào', 'Cần tính ra những con số nào', 'Ai nhập, ai xem']).map((h) => <li key={h}>{h}</li>)}</ul>{v && <button type="button" className="btn alt sm" onClick={chen}>Chèn vào ô để điền</button>}</div></div>{du > -500 && !sai.nd && <p className={`small ${du > 0 ? 'sai' : 'soft'}`} role="status">{du > 0 ? `Dài quá ${du.toLocaleString('vi-VN')} chữ cái. Bạn bớt lại, phần còn lại gửi qua Zalo.` : `Còn viết được ${(-du).toLocaleString('vi-VN')} chữ cái.`}</p>}</div></div>
    <div className="xl-hang"><i aria-hidden="true">3</i><div><h3>Trả lời bạn ở đâu?</h3>
      <div className="o-ba"><div><label className="fld"><span>Tên bạn</span><input value={ten} maxLength={80} autoComplete="name" onChange={(e) => { setTen(e.target.value); if (sai.ten) setSai((s) => ({ ...s, ten: undefined })); }} {...bao('ten')} /></label><Loi k="ten" /></div>
        <div><label className="fld"><span>Số Zalo</span><input type="tel" inputMode="tel" autoComplete="tel" value={sdt} maxLength={24} onChange={(e) => { setSdt(e.target.value); if (sai.sdt) setSai((s) => ({ ...s, sdt: undefined })); }} {...bao('sdt')} /></label><Loi k="sdt" /></div>
        <div><label className="fld"><span>Cần trước ngày <span className="soft">(nếu có)</span></span><input type="date" value={ngay} min={today()} onChange={(e) => { setNgay(e.target.value); if (sai.ngay) setSai((s) => ({ ...s, ngay: undefined })); }} {...bao('ngay')} /></label><Loi k="ngay" /></div></div>
      <Chk label="Tôi có file hoặc ảnh chụp bảng, sẽ gửi qua Zalo" on={file} set={(b) => { tay.current = true; setFile(b); }} />
      <label className="chk"><input type="checkbox" checked={dongY} onChange={(e) => { setDongY(e.target.checked); setSai((s) => ({ ...s, dongY: undefined })); }} {...bao('dongY')} /><span>Tôi đồng ý để WoldTools lưu tên, số Zalo và nội dung phiếu để liên hệ làm file. Trợ lý AI có thể đọc phần nội dung, không đọc tên và số Zalo ghi ở đây. <Link href="/gioi-thieu#phieu-excel" prefetch={false} target="_blank">Lưu gì, ai đọc, bao lâu</Link></span></label><Loi k="dongY" />
      {err && <Msg kind="err">{err} Bạn vẫn gửi được qua Zalo, nội dung vừa viết sẽ được chép sẵn. <span className="bar" style={{ marginTop: 8 }}><NutZalo chu="Chép phiếu và mở Zalo" chep={tomTat} className="btn alt sm" /></span></Msg>}
      <div className="bar"><button className="btn" disabled={dang}>{dang ? 'Đang gửi…' : 'Gửi yêu cầu'}</button><span className="small soft">Gửi phiếu và nhận báo giá không mất tiền. Làm file thì có phí.</span></div></div></div>
  </form>;
}
