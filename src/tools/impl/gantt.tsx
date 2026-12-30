'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BT } from '@/components/BT';
import BangViec from '@/components/gantt/BangViec';
import CaiDat from '@/components/gantt/CaiDat';
import CanY from '@/components/gantt/CanY';
import { pt, Thanh, TinhTrang } from '@/components/gantt/chung';
import DuaGoogle from '@/components/gantt/DuaGoogle';
import SoDo, { PHONG, phongDau, useBoMau, type Phong } from '@/components/gantt/SoDo';
import SuaViec, { themGiaiDoan, themViec } from '@/components/gantt/SuaViec';
import TaoMoi, { type NhoCty } from '@/components/gantt/TaoMoi';
import TongQuan from '@/components/gantt/TongQuan';
import { useSua } from '@/components/KhoaThu';
import { today } from '@/lib/dates';
import { printHTML, save, toast } from '@/lib/file';
import { canY, goi, maMoi, mo, ngayVN, SO_KE_HOACH, xep, type DuAn, type KQ } from '@/lib/gantt';
import { docExcel, ghepFile, ghiExcel } from '@/lib/gantt-excel';
import { chuThich, veTo, type ToMau } from '@/lib/gantt-ve';
import { del, put, useNotebook, type Data } from '@/lib/notebook';
import { friendly, Msg, Seg, useRemember } from '../ui';

const nhoDa = new WeakMap<object, DuAn>(), docDa = (x: Data) => { let d = nhoDa.get(x); if (!d) nhoDa.set(x, (d = mo(x))); return d; };
/** Một mục trong tài khoản chỉ chứa được 90 KB, chừa lại một ít */
const NANG = 88_000;
const ghiDa = (d: DuAn, id?: string): string => { const g = goi(d); if (new Blob([JSON.stringify(g)]).size > NANG) { toast('Dự án này dài quá mức lưu được. Bớt ghi chú hoặc tách sang dự án khác giúp nhé.'); return ''; } return put('du_an', g, id); };
const xemNho = (): string => { try { return localStorage.getItem('wt:gantt-mo') ?? ''; } catch { return ''; } }, nhoXem = (s: string) => { try { localStorage.setItem('wt:gantt-mo', s); } catch { /* máy chặn lưu */ } };

export function Gantt() {
  const n = useNotebook(), sua = useSua(), [man, setMan] = useState<string | null>(null), [nay, setNay] = useState(today()), [gg, setGg] = useState(false), daLay = useRef(false);
  if (n.ready && n.sync !== 'busy') daLay.current = true;
  const ds = useMemo(() => n.items.filter((x) => x.loai === 'du_an' && !x.xoa).map((x) => ({ id: x.id, d: docDa(x.du_lieu) })), [n.items]), cd = n.items.find((x) => x.id === 'gantt' && !x.xoa)?.du_lieu ?? {}, chuoi = (k: string) => (typeof cd[k] === 'string' ? (cd[k] as string) : ''), nho: NhoCty = { cty: chuoi('cty'), ql: chuoi('ql'), nganh: chuoi('nganh') };
  const dangMo = !!man && (man === 'moi' ? sua : ds.some((x) => x.id === man)), [xemLai, setXemLai] = useState<string[]>([]);
  // Dự án mở lần trước có thể đã bị xoá ở máy khác: lúc đó hiện danh sách, phải tính đủ
  const mucs = useMemo(() => (dangMo ? [] : ds.map((x) => ({ ...x, k: xep(x.d, nay) })).sort((a, b) => +(a.k.tt === 'xong') - +(b.k.tt === 'xong') || a.k.kt - b.k.kt)), [ds, dangMo, nay]);
  useEffect(() => { const f = () => { if (!document.hidden) setNay(today()); }; document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);
  // Nút lùi của điện thoại đưa về danh sách dự án chứ không thoát khỏi công cụ
  const tuDuong = useCallback(() => { const m = /^#(da-[\w-]{1,40}|moi)$/.exec(location.hash)?.[1]; setMan(m === 'moi' ? 'moi' : m ? m.slice(3) : ''); }, []);
  useEffect(() => { if (location.hash) tuDuong(); else setMan(xemNho()); addEventListener('popstate', tuDuong); return () => removeEventListener('popstate', tuDuong); }, [tuDuong]);
  const di = (m: string) => { setMan(m); setXemLai([]); if (m !== 'moi') nhoXem(m); history.pushState(null, '', m ? `#${m === 'moi' ? 'moi' : `da-${m}`}` : location.pathname + location.search); document.querySelector('.tool')?.scrollIntoView({ block: 'nearest' }); };
  const nhoCd = (x: Data) => put('cai_dat', { ...cd, ...x }, 'gantt');
  const day = () => { if (ds.length < SO_KE_HOACH) return false; toast(`Mỗi tài khoản lưu tối đa ${SO_KE_HOACH} dự án. Xoá bớt dự án cũ rồi tạo tiếp nhé.`); return true; };
  const tao = (d: DuAn, ghiChu: string[] = []) => { if (day()) return; const id = ghiDa(d); if (!id) return; nhoCd({ cty: d.cty, ql: d.ql, nganh: d.nganh }); di(id); setXemLai(ghiChu); };
  /** File đã tải từ đây thì cập nhật đúng dự án cũ, file khác thì thành dự án mới */
  const nhanFile = async (f: File): Promise<string> => {
    const ra = await docExcel(f), lui: (() => void)[] = []; let sua_ = 0, moi = ''; let so = ds.length, them = 0;
    for (const x of ra.ds) { const cu = x.id ? ds.find((y) => y.id === x.id) : undefined; if (cu) { if (ghiDa(ghepFile(cu.d, x, ra.ghiChu), cu.id)) { sua_++; lui.push(() => ghiDa(cu.d, cu.id)); } } else if (so < SO_KE_HOACH) { const id = ghiDa({ ...x.d, gg: '', ggLuc: '' }); if (id) { moi ||= id; so++; them++; lui.push(() => del([id])); } } }
    if (!sua_ && !them) throw new Error(`Mỗi tài khoản lưu tối đa ${SO_KE_HOACH} dự án. Xoá bớt dự án cũ rồi mở lại file.`);
    const loi = [sua_ && `Đã cập nhật ${sua_} dự án`, them && `Đã thêm ${them} dự án`].filter(Boolean).join('. '); toast(loi, ['Hoàn tác', () => { lui.forEach((g) => g()); if (moi) di(''); }]); if (them === 1 && !sua_) di(moi); else if (man === 'moi') di(''); setXemLai(ra.ghiChu); return `${[loi, ...ra.ghiChu].join('. ')}.`;
  };
  const taiHet = async () => { try { save(await ghiExcel(mucs, nay), mucs.length === 1 ? `Tiến độ ${mucs[0].d.ten}.xlsx` : `Tiến độ các dự án ${ngayVN(Date.parse(nay) / 864e5).replace(/\//g, '-')}.xlsx`); } catch (e) { toast(friendly(e)); } };
  if (man === null || !n.ready || (!ds.length && !daLay.current)) return <p className="dang-mo">Đang lấy kế hoạch của bạn…</p>;
  const mot = ds.find((x) => x.id === man), loiLuu = <>{n.err && <Msg kind="err">{n.err}</Msg>}{!!xemLai.length && <Msg><b className="b">Xem lại giúp mấy chỗ này:</b><ul className="gt-xem-lai">{xemLai.map((s) => <li key={s}>{s}.</li>)}</ul><button type="button" className="btn alt sm" onClick={() => setXemLai([])}>Đã xem</button></Msg>}</>;
  if (mot) return <>{loiLuu}<MotDuAn key={mot.id} id={mot.id} d={mot.d} nay={nay} sua={sua} so={ds.length} ve={() => di('')} nhanFile={nhanFile} nhanDoi={(d) => { if (!day()) { const co = new Set<string>(), ma = new Map(d.viec.map((v) => [v.id, maMoi(co)])), id = ghiDa({ ...d, ten: `${d.ten} (bản sao)`.slice(0, 120), gg: '', ggLuc: '', viec: d.viec.map((v) => ({ ...v, id: ma.get(v.id)!, sau: v.sau.map((s) => ma.get(s)!) })) }); if (id) { di(id); toast('Đã nhân bản dự án'); } } }} /></>;
  if (sua && (man === 'moi' || !ds.length)) return <>{loiLuu}<TaoMoi nho={nho} tao={tao} nhanFile={nhanFile} ve={ds.length ? () => di('') : undefined} /></>;
  if (!ds.length) return <p className="trong">Tài khoản này chưa có dự án nào.</p>;
  return <>{loiLuu}<TongQuan ds={mucs} sua={sua} mo={di} taoMoi={() => di('moi')} tai={taiHet} google={() => setGg(true)} />{sua && gg && <DuaGoogle ten={`Tiến độ các dự án${nho.cty ? ` ${nho.cty}` : ''}`} cu={{ id: chuoi('gg'), luc: chuoi('gg_luc') }} lam={() => ghiExcel(mucs, nay)} luu={(id, luc) => nhoCd({ gg: id, gg_luc: luc })} nhanFile={nhanFile} dong={() => setGg(false)} />}</>;
}

type P = { id: string; d: DuAn; nay: string; sua: boolean; so: number; ve: () => void; nhanFile: (f: File) => Promise<string>; nhanDoi: (d: DuAn) => void };
function MotDuAn({ id, d, nay, sua, so, ve, nhanFile, nhanDoi }: P) {
  const k = useMemo(() => xep(d, nay), [d, nay]), m = useBoMau(), [tab, setTab] = useState<'so-do' | 'bang' | 'y'>('so-do'), [kieu, setKieu] = useState<Phong>(() => phongDau(k.kt - k.bd + 1)), [o, setO] = useRemember('gantt-xem', { to: 'gd' as ToMau, noi: true, gang: false }), [chon, setChon] = useState(''), [gap, setGap] = useState<Set<string>>(new Set()), [hop, setHop] = useState<'' | 'cai-dat' | 'google'>(''), [to, setTo] = useState(false);
  const lui = useRef<DuAn[]>([]), toi = useRef<DuAn[]>([]), cuoi = useRef(d), minh = useRef(false), [, nhip] = useState(0), ht = useRef<(n: 1 | -1) => void>(() => {}), menu = useRef<HTMLDetailsElement>(null);
  // Máy khác vừa sửa dự án này: bỏ các bước hoàn tác cũ kẻo ghi đè phần người ta mới sửa
  useEffect(() => { if (cuoi.current !== d && !minh.current && (lui.current.length || toi.current.length)) { lui.current = []; toi.current = []; nhip((x) => x + 1); } minh.current = false; cuoi.current = d; }, [d]);
  const ghi = (x: DuAn) => { if (!ghiDa(x, id)) return false; minh.current = true; return true; };
  const luu = (x: DuAn) => { if (!sua || x === d) return; const truoc = d; lui.current.push(truoc); if (!ghi(x)) { lui.current.pop(); return; } if (lui.current.length > 80) lui.current.shift(); toi.current = []; nhip((y) => y + 1); };
  ht.current = (n) => { const a = n < 0 ? lui : toi, b = n < 0 ? toi : lui, x = a.current.pop(); if (!x || !sua) return; b.current.push(d); ghi(x); nhip((y) => y + 1); };
  useEffect(() => {
    const p = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest?.('input, textarea, select, dialog')) return; if ((e.ctrlKey || e.metaKey) && /^[zy]$/i.test(e.key)) { e.preventDefault(); ht.current(e.key.toLowerCase() === 'y' || e.shiftKey ? 1 : -1); } else if (e.key === 'Escape') setTo(false); }, h = () => ht.current(-1), c = (e: Event) => { const x = menu.current; if (x?.open && !x.contains(e.target as Node)) x.open = false; };
    addEventListener('keydown', p); addEventListener('gt-hoan-tac', h); addEventListener('pointerdown', c); return () => { removeEventListener('keydown', p); removeEventListener('gt-hoan-tac', h); removeEventListener('pointerdown', c); };
  }, []);
  useEffect(() => { document.documentElement.classList.toggle('gt-khoa-cuon', to); return () => document.documentElement.classList.remove('gt-khoa-cuon'); }, [to]);
  const r = k.dong.find((x) => x.v.id === chon), y = useMemo(() => canY(k), [k]), dem = y.tre.length + y.cham.length, hon = Math.floor(k.xong + 1e-9) - Math.floor(k.kh + 1e-9), ten = `Tiến độ ${d.ten}`, excel = () => ghiExcel([{ id, d }], nay), chuGiai = chuThich(k, o.to, m), nhomId = k.dong.filter((x) => x.nhom && x.v.cap === 0).map((x) => x.v.id), veO = { to: o.to, noi: o.noi, gang: o.gang };
  const lat = (x: string) => setGap((s) => { const n = new Set(s); if (!n.delete(x)) n.add(x); return n; }), them = (x: { d: DuAn; id: string } | null) => { if (!x) return; luu(x.d); setChon(x.id); setTimeout(() => { const el = document.querySelector<HTMLInputElement>('.gt-sua [data-ten]'); el?.focus(); el?.select(); }, 60); };
  const chay = async (f: () => Promise<void> | void) => { if (menu.current) menu.current.open = false; try { await f(); } catch (e) { toast(friendly(e)); } };
  const png = async () => { const { svgToPng } = await import('../ChartSvg'), t = veTo(d, k, veO)[0], s = new DOMParser().parseFromString(t.svg, 'image/svg+xml').documentElement as unknown as SVGSVGElement; /* sơ đồ dài thì bớt độ nét để ảnh không vượt mức trình duyệt vẽ được */ save(await svgToPng(s, Math.min(2, Math.sqrt(6e7 / (t.w * t.h)))), `${ten}.png`); };
  const inRa = (kho: 'A4' | 'A3') => printHTML(veTo(d, k, veO, 30).map((t) => `<div class="to">${t.svg}</div>`).join(''), `@page{size:${kho} landscape;margin:8mm}.to{break-after:page}.to:last-child{break-after:auto}svg{display:block;width:100%;height:auto}`, ten);
  return <div className={`gt${to ? ' gt-to' : ''}`}>
    <div className="gt-tren"><div>{!to && <button type="button" className="link lui" onClick={ve}><BT id="u-lui" />{so > 1 ? `Các dự án (${so})` : 'Các dự án'}</button>}<h2>{d.ten} <TinhTrang tt={k.tt} /></h2>{!to && (d.cty || d.ql) && <p className="small soft">{[d.cty, d.ql && `Quản lý: ${d.ql}`].filter(Boolean).join(', ')}</p>}</div>
      <div className="bar">{sua && <button type="button" className="btn" onClick={() => setHop('google')}><BT id="u-dam-may" />Đưa lên Google</button>}<button type="button" className="btn alt" onClick={() => chay(async () => save(await excel(), `${ten}.xlsx`))}><BT id="u-tai" />Tải Excel</button>
        <details ref={menu} className="gt-menu"><summary className="btn alt"><BT id="u-in" />In, tải ảnh</summary><div><button type="button" onClick={() => chay(png)}>Tải ảnh PNG</button><button type="button" onClick={() => chay(() => inRa('A4'))}>In khổ A4 ngang</button><button type="button" onClick={() => chay(() => inRa('A3'))}>In khổ A3 ngang</button></div></details>{sua && <button type="button" className="btn alt" onClick={() => setHop('cai-dat')}><BT id="u-cai-dat" />Cài đặt</button>}</div></div>
    <dl className="gt-so"><div><dt>Đã xong</dt><dd>{pt(k.xong)}</dd><Thanh xong={k.xong} kh={k.kh} /></div><div><dt>Kế hoạch tới hôm nay</dt><dd>{pt(k.kh)}</dd><small>{hon <= -3 ? `Đang chậm ${-hon}%` : hon >= 3 ? `Đang nhanh ${hon}%` : 'Đúng kế hoạch'}</small></div><div><dt>{k.tt === 'xong' ? 'Kết thúc' : 'Dự kiến xong'}</dt><dd>{ngayVN(k.db)}</dd><small title="Phần chưa làm xong được tính từ hôm nay trở đi">{k.lechDb ? `${k.lechDb > 0 ? 'Muộn' : 'Sớm'} ${Math.abs(k.lechDb)} ngày làm việc so với ${k.lech === null ? 'lịch' : 'kế hoạch gốc'}` : d.chot ? 'Đúng như kế hoạch gốc' : `Bắt đầu ${ngayVN(k.bd)}`}</small></div><div><dt>Việc cần để ý</dt><dd className={dem ? 'gt-do' : ''}>{dem}</dd><small>{dem ? `${y.tre.length} trễ hạn, ${y.cham.length} đang chậm` : 'Không có việc trễ hay chậm'}</small></div></dl>
    {!!k.vong.length && <Msg kind="err">Có việc đang chờ lẫn nhau nên ngày tính chưa đúng. Mở Bảng việc, xem lại cột Sau việc.</Msg>}
    <div className="gt-cong"><Seg label="Cách xem" value={tab} set={setTab} items={[['so-do', 'Sơ đồ'], ['bang', 'Bảng việc'], ['y', dem ? `Cần để ý (${dem})` : 'Cần để ý']]} />
      <span className="bar">{sua && <><button type="button" className="icon" aria-label="Hoàn tác" title="Hoàn tác (Ctrl+Z)" disabled={!lui.current.length} onClick={() => ht.current(-1)}><BT id="u-hoan-tac" /></button><button type="button" className="icon" aria-label="Làm lại" title="Làm lại (Ctrl+Y)" disabled={!toi.current.length} onClick={() => ht.current(1)}><BT id="u-lam-lai" /></button></>}<button type="button" className="btn alt sm" aria-pressed={to} onClick={() => setTo(!to)}><BT id={to ? 'u-hep' : 'u-rong'} />{to ? 'Thu nhỏ' : 'Phóng to cả màn hình'}</button></span></div>
    {tab === 'so-do' && <><div className="gt-cong hai"><Seg label="Mức phóng" value={kieu} set={setKieu} items={PHONG} /><label className="bar small">Tô màu theo <select className="inp" value={o.to} onChange={(e) => setO({ ...o, to: e.target.value as ToMau })}><option value="gd">giai đoạn</option><option value="nguoi">{d.cot.toLowerCase()}</option><option value="tt">tình trạng</option></select></label><label className="chk small"><input type="checkbox" checked={o.gang} onChange={(e) => setO({ ...o, gang: e.target.checked })} /><span title="Các việc mà trễ một ngày là cả dự án trễ một ngày">Đường găng</span></label><label className="chk small"><input type="checkbox" checked={o.noi} onChange={(e) => setO({ ...o, noi: e.target.checked })} /><span>Mũi tên nối việc</span></label>{nhomId.length > 1 && <button type="button" className="link small" onClick={() => setGap(gap.size ? new Set() : new Set(nhomId))}>{gap.size ? 'Mở hết giai đoạn' : 'Gập hết giai đoạn'}</button>}</div>
      <SoDo d={d} k={k} kieu={kieu} to={o.to} noi={o.noi} gang={o.gang} chon={chon} setChon={setChon} gap={gap} lat={lat} luu={sua ? luu : undefined} nhan={`Sơ đồ Gantt ${d.ten}`} />
      {(!!chuGiai.length || o.gang) && <ul className="gt-chu-giai">{chuGiai.map(([t, c]) => <li key={t}><i style={{ background: c }} />{t}</li>)}{o.gang && <li><i style={{ boxShadow: `inset 0 0 0 2px ${m.do}` }} />Đường găng: trễ là cả dự án trễ</li>}</ul>}
      {r ? <SuaViec key={r.v.id} d={d} k={k} r={r} sua={sua} luu={luu} chonViec={(x) => them({ d, id: x })} dong={() => setChon('')} /> : sua && <p className="small soft"><span className="chuot">Kéo thanh để dời ngày, kéo mép phải để đổi số ngày làm. Bấm vào một việc để sửa chi tiết.</span><span className="cham">Chạm vào một việc để sửa, rồi kéo thanh của việc đó để dời ngày.</span></p>}
      {sua && <div className="bar"><button type="button" className="btn alt sm" onClick={() => them(themViec(d, k, r ? r.i : null, 'Việc mới'))}><BT id="u-them" />Thêm việc</button><button type="button" className="btn alt sm" onClick={() => them(themGiaiDoan(d, k))}><BT id="u-them" />Thêm giai đoạn</button></div>}</>}
    {tab === 'bang' && <BangViec d={d} k={k} sua={sua} chon={chon} setChon={setChon} luu={luu} />}
    {tab === 'y' && <CanY d={d} k={k} toi={(x) => { setChon(x); setGap(new Set()); setTab('so-do'); }} />}
    {sua && hop === 'cai-dat' && <CaiDat d={d} k={k} luu={luu} dong={() => setHop('')} nhanDoi={(x) => { setHop(''); nhanDoi(x); }} xoa={() => { setHop(''); const lay = del([id]); ve(); toast(`Đã xoá dự án ${d.ten}`, ['Lấy lại', lay]); }} />}
    {sua && hop === 'google' && <DuaGoogle ten={ten} cu={{ id: d.gg, luc: d.ggLuc }} lam={excel} luu={(g, luc) => ghi({ ...cuoi.current, gg: g, ggLuc: luc })} nhanFile={nhanFile} dong={() => setHop('')} />}</div>;
}
