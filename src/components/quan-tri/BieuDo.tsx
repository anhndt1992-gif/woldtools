'use client';
import { useId, useState, type ReactNode } from 'react';
import { so, type Cot } from './phan-tich';
/** Đỉnh trục làm tròn lên số chẵn, chia đôi vẫn đẹp */
const dinhTruc = (n: number) => { if (n <= 4) return 4; const p = 10 ** Math.floor(Math.log10(n)); return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map((x) => x * p).find((x) => x >= n && x % 2 === 0)!; };
/** Biểu đồ cột một chuỗi. Rê, chạm hoặc bấm phím mũi tên để xem từng cột; bảng số nằm ngay dưới */
export function BieuCot({ ten, donVi, o, ghi, cao = 170, dong = 'Ngày' }: { ten: string; donVi: string; o: Cot[]; ghi?: string; cao?: number; dong?: string }) {
  const [i, setI] = useState(-1), id = useId(), D = dinhTruc(Math.max(0, ...o.map((x) => x.so ?? 0))), n = o.length, buoc = n <= 7 && o[0].nhan.length < 4 ? 1 : Math.ceil(n / 4), moc = o[n - 1].do ? n - 1 : 0, c = o[i], chu = (x: Cot) => (x.so === null ? 'chưa đếm' : `${so(x.so)} ${donVi}`), max = o.reduce((a, x, k) => ((x.so ?? 0) > (o[a].so ?? 0) ? k : a), 0);
  return <figure className="bdo"><figcaption id={id}><h3>{ten}</h3>{ghi && <span className="small soft">{ghi}</span>}</figcaption>
    <div className="ve" style={{ height: cao }} role="img" aria-labelledby={id} aria-describedby={`${id}-n`} tabIndex={0} onPointerLeave={() => setI(-1)} onBlur={() => setI(-1)} onKeyDown={(e) => { const b = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (b) { e.preventDefault(); setI((x) => Math.max(0, Math.min(n - 1, x < 0 ? (b > 0 ? 0 : n - 1) : x + b))); } if (e.key === 'Escape') setI(-1); }}>
      {[D, D / 2, 0].map((x) => <span key={x} className="luoi" style={{ bottom: `${(x / D) * 100}%` }}><i>{so(x)}</i></span>)}
      <div className="cot">{o.map((x, k) => <span key={k} className={`${k === i ? 'on' : ''}${x.do ? ' do' : ''}`} onPointerEnter={() => setI(k)} onPointerDown={() => setI(k)}><b style={{ height: `${((x.so ?? 0) / D) * 100}%` }} />{i < 0 && k === max && !!x.so && <em style={{ bottom: `${(x.so / D) * 100}%` }}>{so(x.so)}</em>}</span>)}</div>
      {c && <div className="chi" style={{ left: `${((i + 0.5) / n) * 100}%`, translate: `${-((i + 0.5) / n) * 100}% 0` }}><b>{chu(c)}</b><span>{c.dai}{c.do ? ', chưa hết' : ''}</span></div>}
    </div>
    <div className={n > 7 ? 'truc sat' : 'truc'} aria-hidden="true">{o.map((x, k) => <span key={k}>{Math.abs(k - moc) % buoc === 0 && x.nhan}</span>)}</div>
    <p className="sr" id={`${id}-n`} aria-live="polite">{c ? `${c.dai}: ${chu(c)}` : `Cao nhất ${o[max]?.dai}: ${o[max] ? chu(o[max]) : ''}`}</p>
    <details><summary>Xem bảng số</summary><div className="scroll" style={{ maxHeight: 260 }}><table className="t"><thead><tr><th>{dong}</th><th className="r">{donVi[0].toUpperCase() + donVi.slice(1)}</th></tr></thead><tbody>{o.map((x, k) => <tr key={k}><td>{x.dai}</td><td className="r">{x.so === null ? 'chưa đếm' : so(x.so)}</td></tr>)}</tbody></table></div></details>
  </figure>;
}
/** Thanh ngang xếp hạng. phan: ghi kèm phần trăm trên tổng */
export function Thanh({ l, phan, max = 8 }: { l: { k: string; ten: ReactNode; so: number; /** chữ hiện thay cho số */ chu?: string; phu?: string }[]; phan?: boolean; max?: number }) {
  const D = Math.max(...l.map((x) => x.so)) || 1, T = l.reduce((a, x) => a + x.so, 0);
  return <ul className="thanh">{l.slice(0, max).map((x) => <li key={x.k}><span className="n">{x.ten}</span><span className="v num">{x.chu ?? so(x.so)}{phan && T > 0 && <small>{Math.round((x.so / T) * 100)}%</small>}{x.phu && <small>{x.phu}</small>}</span><i><b style={{ width: `${(x.so / D) * 100}%` }} /></i></li>)}</ul>;
}
export const Khoi = ({ ten, nut, children, trong }: { ten: string; nut?: ReactNode; children?: ReactNode; /** chữ hiện khi chưa có gì */ trong?: string | false }) => <section className="khoi"><div className="dau"><h3>{ten}</h3>{nut}</div>{trong ? <p className="soft">{trong}</p> : children}</section>;
