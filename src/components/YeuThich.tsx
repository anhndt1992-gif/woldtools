'use client';
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { search } from '@/lib/search';
import { coPhien, hasCloud } from '@/lib/supabase';
import { xepLai } from '@/lib/thich';
import { datThich, doiThich, thich } from '@/lib/usage';
import { GROUPS, HOT, ROLES, TOOL_MAP, TOOLS } from '@/tools/registry';
import { BT, O } from './BT';
import { baoThich, nutDau, useSan, useThich, useVuaDung } from './Sao';
import { ToolCards } from './The';
const NHOM = Object.fromEntries(GROUPS.map((g) => [g.id, g.name])) as Record<string, string>;
/** Bộ gợi ý theo nghề, bấm một lần là có đủ */
const BO_NGHE = ROLES.map((r) => ({ id: r.id, ten: r.name, l: [...new Set(r.tasks.flatMap(([, x]) => x))] }));

/** Trang Yêu thích: thẻ công cụ, xếp lại thứ tự, tìm và thêm, lấy sẵn cả bộ theo nghề */
export default function YeuThich() {
  const san = useSan(), l = useThich(), [cach, setCach] = useState<'xem' | 'xep'>('xem'), [mo, setMo] = useState(false), [vao, setVao] = useState(false), [cho, setCho] = useState(false), them = useRef<HTMLElement>(null), xep = cach === 'xep' && l.length > 1, trong = san && !cho && !l.length;
  // Vừa đăng nhập thì chờ lấy danh sách trên tài khoản về, kẻo tưởng là chưa có gì. Mạng chậm thì chờ tối đa 8 giây
  useEffect(() => { if (!coPhien()) return; let con = true; const xong = () => { if (con) setCho(false); }, h = setTimeout(xong, 8000); setVao(true); setCho(true); import('@/lib/notebook').then((m) => { m.start(); return m.dangLuu(); }).then(xong, xong); return () => { con = false; clearTimeout(h); }; }, []);
  // Danh sách trống thì mở sẵn phần chọn, và giữ nó mở khi đã thêm công cụ đầu tiên
  useEffect(() => { if (trong) setMo(true); }, [trong]);
  if (!san || (cho && !l.length)) return <p className="soft" role="status">Đang mở danh sách của bạn…</p>;
  return <><div className="yt-dau"><p className="soft" role="status">{trong ? 'Chưa có công cụ nào.' : <><b className="b num">{l.length}</b> công cụ</>}</p><div className="bar">{l.length > 1 && <button type="button" className="btn alt sm" aria-pressed={xep} onClick={() => { setCach(xep ? 'xem' : 'xep'); setMo(false); }}><BT id={xep ? 'u-xong' : 'u-sua'} />{xep ? 'Xong' : 'Sắp xếp'}</button>}{!mo && !trong && <button type="button" className="btn sm" onClick={() => { setCach('xem'); setMo(true); setTimeout(() => them.current?.querySelector('input')?.focus(), 0); }}><BT id="u-them" />Thêm công cụ</button>}</div></div>
    {(mo || trong) && <Them l={l} khung={them} dong={trong ? undefined : () => { setMo(false); setTimeout(() => nutDau()?.focus({ preventScroll: true }), 0); }} />}
    {xep ? <Xep l={l} /> : <ToolCards list={l} />}
    {hasCloud && <p className="note yt-cuoi">{vao ? 'Danh sách này đi theo tài khoản, bạn mở máy nào cũng có.' : <>Danh sách được nhớ trên máy này. <Link href="/dang-nhap?ve=/yeu-thich" prefetch={false}>Đăng nhập</Link> thì mở máy nào cũng có.</>}</p>}</>;
}

function Xep({ l }: { l: string[] }) {
  /** Đang kéo: công cụ nào, sẽ nằm ở đâu, ngón tay hay chuột đang ở chỗ nào */
  const keo = useRef<{ s: string; toi: number; y: number; y0: number; di: boolean; h: number } | null>(null), [ve, setVe] = useState<{ s: string; toi: number } | null>(null), ds = useRef<HTMLUListElement>(null), [noi, setNoi] = useState('');
  const hang = (s: string) => ds.current?.querySelector<HTMLElement>(`[data-s="${s}"]`);
  /** Dời một công cụ, con trỏ bàn phím đi theo công cụ vừa dời */
  const doi = (s: string, toi: number, nut?: string) => {
    const x = l.filter((y) => y !== s); if (!l.includes(s) || toi < 0 || toi > x.length || l.indexOf(s) === toi) return; x.splice(toi, 0, s); datThich(xepLai(thich(), x)); setNoi(`${TOOL_MAP[s].name}: vị trí ${toi + 1}`);
    if (nut) setTimeout(() => { const h = hang(s), b = h?.querySelector<HTMLButtonElement>(`[data-n=${nut}]`); (b && !b.disabled ? b : h?.querySelector<HTMLButtonElement>('button:not(:disabled)'))?.focus(); h?.scrollIntoView({ block: 'nearest' }); }, 0);
  };
  /** Bỏ xong thì con trỏ bàn phím sang hàng kế bên, không nhảy về đầu trang */
  const bo = (s: string, i: number) => { const ke = l[i + 1] ?? l[i - 1]; baoThich(s, doiThich(s)); setTimeout(() => (hang(ke)?.querySelector<HTMLButtonElement>('[data-n=bo]') ?? nutDau())?.focus({ preventScroll: true }), 0); };
  /** Chỗ sẽ rơi xuống: qua khoảng một phần tư hàng bên cạnh là đổi chỗ với hàng đó */
  const tinh = () => { const k = keo.current; if (!k || !ds.current) return; if (!k.di && Math.abs(k.y - k.y0) < 6) return; k.di = true; const tu = l.indexOf(k.s); let toi = 0; [...ds.current.children].forEach((h, i) => { if (i === tu) return; const b = h.getBoundingClientRect(), giua = b.top + b.height / 2; if (k.y > giua + (i < tu ? b.height / 4 : -b.height / 4)) toi++; }); k.toi = toi; setVe((v) => (v?.s === k.s && v.toi === toi ? v : { s: k.s, toi })); };
  const tha = (dat: boolean) => { const k = keo.current; if (!k) return; clearInterval(k.h); keo.current = null; setVe(null); if (dat && k.di) doi(k.s, k.toi); };
  useEffect(() => { const phim = (e: KeyboardEvent) => { const k = keo.current; if (e.key !== 'Escape' || !k) return; clearInterval(k.h); keo.current = null; setVe(null); }; addEventListener('keydown', phim); return () => { removeEventListener('keydown', phim); clearInterval(keo.current?.h); }; }, []);
  const bat = (e: React.PointerEvent<HTMLUListElement>) => {
    const t = e.target as HTMLElement, h = t.closest<HTMLElement>('li[data-s]'); if (keo.current || e.button || !h || t.closest('button') || (e.pointerType !== 'mouse' && !t.closest('.grab'))) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId);
    // Kéo tới sát mép trên, mép dưới màn hình thì trang tự cuộn theo. Mới bấm vào chứ chưa kéo thì đứng yên
    keo.current = { s: h.dataset.s!, toi: l.indexOf(h.dataset.s!), y: e.clientY, y0: e.clientY, di: false, h: window.setInterval(() => { const k = keo.current; if (!k?.di) return; const d = k.y < 130 ? -14 : k.y > innerHeight - 130 ? 14 : 0; if (d) { scrollBy({ top: d, behavior: 'instant' }); tinh(); } }, 16) };
  };
  const tu = ve ? l.indexOf(ve.s) : -1;
  return <><p className="note">Giữ ở số thứ tự rồi kéo, hoặc bấm mũi tên. Trang chủ hiện theo thứ tự này.</p><p className="sr" role="status">{noi}</p>
    <ul className="files yt-xep" ref={ds} onPointerDown={bat} onPointerMove={(e) => { if (keo.current) { keo.current.y = e.clientY; tinh(); } }} onPointerUp={() => tha(true)} onPointerCancel={() => tha(false)}>{l.map((s, i) => { const n = TOOL_MAP[s].name; return <li key={s} data-s={s} className={ve?.s === s ? 'dang' : ve && i === ve.toi ? (ve.toi < tu ? 'tren' : 'duoi') : undefined}>
      <span className="grab num" aria-hidden="true">{i + 1}</span><BT id={s} /><span className="n">{n}</span>
      <span className="nut"><button type="button" className="btn alt sm" data-n="dau" disabled={!i} aria-label={`Đưa ${n} lên đầu`} onClick={() => doi(s, 0, 'dau')}><BT id="u-len-dau" /><span>Lên đầu</span></button><button type="button" className="icon" data-n="len" disabled={!i} aria-label={`Đưa ${n} lên`} onClick={() => doi(s, i - 1, 'len')}><BT id="u-mui-len" /></button><button type="button" className="icon" data-n="xuong" disabled={i === l.length - 1} aria-label={`Đưa ${n} xuống`} onClick={() => doi(s, i + 1, 'xuong')}><BT id="u-mui-xuong" /></button><button type="button" className="icon" data-n="bo" aria-label={`Bỏ ${n} khỏi Yêu thích`} onClick={() => bo(s, i)}><BT id="u-dong" /></button></span></li>; })}</ul></>;
}

function Them({ l, khung, dong }: { l: string[]; khung: React.RefObject<HTMLElement | null>; dong?: () => void }) {
  const [q, setQ] = useState(''), dq = useDeferredValue(q), id = useId(), vua = useVuaDung(), [dauTien] = useState(vua), co = !!dq.trim();
  const ds = useMemo(() => { if (!co) return [...new Set([...dauTien, ...HOT.map((t) => t.slug)])].slice(0, 12); const ra = search(dq, 60), nhom = ra.filter((x) => x.href.startsWith('/nhom/')).map((x) => x.href.slice(6)); return [...new Set([...ra.filter((x) => x.href.startsWith('/cong-cu/')).map((x) => x.id), ...nhom.flatMap((g) => TOOLS.filter((t) => t.group === g).map((t) => t.slug))])].slice(0, 24); }, [co, dq, dauTien]);
  const layBo = (ten: string, bo: string[]) => { const cu = thich(), moi = bo.filter((s) => !cu.includes(s)); if (!moi.length) return; datThich([...cu, ...moi]); import('@/lib/file').then((m) => m.toast(`Đã thêm ${moi.length} công cụ của ${ten}`, ['Hoàn tác', () => datThich(thich().filter((s) => !moi.includes(s)))])); };
  return <section className="panel yt-them" ref={khung} aria-labelledby={id}><div className="head"><h2 id={id}>Chọn công cụ bạn hay dùng</h2>{dong && <button type="button" className="btn sm" onClick={dong}>Xong</button>}</div>
    <div><h3>Lấy sẵn theo nghề</h3><ul className="chips">{BO_NGHE.map((b) => { const du = b.l.every((s) => l.includes(s)); return <li key={b.id}><button type="button" className="btn alt sm" aria-disabled={du || undefined} onClick={() => layBo(b.ten, b.l)}><BT id={du ? 'u-xong' : `r-${b.id}`} />{b.ten}<span className="soft num">{b.l.length}</span></button></li>; })}</ul></div>
    <div><label className="fld"><span className="lbl">Hoặc chọn từng công cụ</span><input type="search" className="inp" value={q} autoComplete="off" spellCheck={false} placeholder="Gõ việc cần làm: gộp pdf, tính lương" onChange={(e) => setQ(e.target.value)} /></label>
      {ds.length ? <ul className="yt-chon" aria-label={co ? 'Công cụ tìm thấy' : 'Công cụ hay dùng'}>{ds.map((s) => { const on = l.includes(s); return <li key={s}><button type="button" aria-pressed={on} onClick={() => { const cu = doiThich(s); if (cu.includes(s) || !thich().includes(s)) baoThich(s, cu); }}><O id={s} /><span><b>{TOOL_MAP[s].name}</b><span>{NHOM[TOOL_MAP[s].group]}</span></span><span className="tt"><BT id={on ? 'u-xong' : 'u-them'} />{on ? 'Đã có' : 'Thêm'}</span></button></li>; })}</ul> : <p className="soft" role="status">Chưa có công cụ khớp với “{q.trim()}”. Thử từ ngắn hơn, ví dụ “pdf”, “lương”, “ảnh”.</p>}</div></section>;
}
