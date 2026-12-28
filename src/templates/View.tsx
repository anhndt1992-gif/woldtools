import type { Out } from './fill';
import { runs } from './fill';
const R = ({ t }: { t: string }) => <>{runs(t).map((r, i) => (r.b ? <b key={i}>{r.t}</b> : <span key={i}>{r.t}</span>))}</>;
const QH = () => <><div className="d-b">CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM</div><div className="d-b d-tn">Độc lập - Tự do - Hạnh phúc</div></>;
/** Bản xem trước, cùng dữ liệu với file Word */
export default function View({ doc }: { doc: Out[] }) {
  return <div className="doc">{doc.map((b, i) => {
    switch (b.k) {
      case 'qh': return <div key={i} className="d-c"><QH /></div>;
      case 'cq': return <div key={i} className="d-cq"><div><div className="d-b d-org">{b.org}</div>{b.so && <div>{b.so}</div>}{b.vv && <div className="d-s">{b.vv}</div>}</div><div><QH /><div className="d-i">{b.place}</div></div></div>;
      case 'h': return <div key={i} className="d-h"><div>{b.t}</div>{b.sub && <span>{b.sub}</span>}</div>;
      case 'p': return <p key={i} className={`${b.al === 'c' ? 'd-c' : b.al === 'r' ? 'd-r' : ''} ${b.in ? 'd-in' : ''} ${b.b ? 'd-b' : ''} ${b.i ? 'd-i' : ''}`}><R t={b.t} /></p>;
      case 'li': return <p key={i} className="d-li"><span>-</span><span><R t={b.t} /></span></p>;
      case 'info': return <dl key={i}>{b.rows.map(([a, t], j) => <div key={j}><dt>{a}:</dt><dd><R t={t} /></dd></div>)}</dl>;
      case 'tb': return <table key={i}><colgroup>{b.w.map((w, j) => <col key={j} style={{ width: `${w}%` }} />)}</colgroup><thead><tr>{b.head.map((h, j) => <th key={j}>{h}</th>)}</tr></thead><tbody>{b.rows.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k} colSpan={c.span} className={`${c.r ? 'd-r' : c.c ? 'd-c' : ''} ${c.b ? 'd-b' : ''}`}>{c.t || '\u00a0'}</td>)}</tr>)}</tbody></table>;
      case 'sign': return <div key={i} className="d-sign" style={{ gridTemplateColumns: `repeat(${b.cols.length}, 1fr)` }}>{b.cols.map(([a, n, h], j) => j === 0 && b.nn.length ? <div key={j} className="d-nn"><b><i>Nơi nhận:</i></b>{b.nn.map((x, k) => <div key={k}>{x}</div>)}</div> : <div key={j}>{a && <><b>{a}</b><i>{h}</i><b className="d-n">{n || '\u00a0'}</b></>}</div>)}</div>;
    }
  })}</div>;
}
/** Kiểu chữ của bản xem trước, dùng chung cho màn hình và khi in */
export const DOC_CSS = `.doc p.d-b,.doc .d-h,.doc>:has(+ .d-sign),.doc>:has(+ p + .d-sign){break-after:avoid}.doc p{orphans:2;widows:2;break-inside:avoid}.doc{font:13pt/1.42 Tinos,"Times New Roman",serif;color:#000}.doc p{margin:0 0 5pt;text-align:justify}.doc .d-in{text-indent:1cm}.doc .d-c{text-align:center}.doc .d-r{text-align:right}.doc .d-b{font-weight:700}.doc .d-i{font-style:italic}.doc p.d-b{text-align:left;margin-top:4pt}.doc p.d-c{text-align:center}.doc .d-s{font-size:12pt}.doc .d-tn{display:inline-block;border-bottom:1px solid #000;margin-bottom:6pt;padding-bottom:1pt}.doc .d-cq{display:grid;grid-template-columns:43% 57%;text-align:center;font-size:12.5pt;margin-bottom:6pt}.doc .d-org::after{content:"";display:block;width:34%;border-bottom:1px solid #000;margin:2pt auto 5pt}.doc .d-h{text-align:center;font-weight:700;margin:12pt 0 9pt}.doc .d-h div{font-size:15pt}.doc .d-li{display:grid;grid-template-columns:.5cm 1fr;padding-left:.5cm}.doc dl{margin:0 0 5pt}.doc dl div{display:grid;grid-template-columns:5cm 1fr;margin-bottom:3pt}.doc dt,.doc dd{margin:0}.doc table{width:100%;border-collapse:collapse;margin:3pt 0 8pt;font-size:12.5pt;table-layout:fixed}.doc th,.doc td{border:1px solid #000;padding:3pt 5pt;overflow-wrap:anywhere}.doc th{background:#edf0f5;text-align:center}.doc .d-sign{display:grid;margin-top:14pt;text-align:center;break-inside:avoid}.doc .d-sign b,.doc .d-sign i{display:block}.doc .d-sign .d-n{margin-top:58pt}.doc .d-sign .d-nn{text-align:left;font-size:11pt}`;
