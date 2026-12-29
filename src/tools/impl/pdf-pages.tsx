'use client';
import { useEffect, useRef, useState } from 'react';
import type { PDFDocument, PDFEmbeddedPage } from '@cantoo/pdf-lib';
import { baseOf, extOf, pdfBlob, size, type Out } from '@/lib/file';
import { ALL_PAGES, bytes, embedAll, imageForPdf, inkBox, lib, loadDoc, MM, openDoc, PAPER, parsePages, rasterDoc, renderPage, shrinkImages, takePages, tidyPages } from '@/lib/pdf';
import { Chk, Drop, Fld, I, Icon, Msg, Outs, Reset, Seg, Sel, SortList, Status, useTask } from '../ui';

/** Chọn một file PDF, kiểm tra mở được, trả về số trang */
export function usePdf() {
  const [file, setFile] = useState<File | null>(null), [n, setN] = useState(0), t = useTask(), [outs, setOuts] = useState<Out[]>([]);
  const pick = (f: File[]) => t.run(async () => { setOuts([]); const d = await openDoc(f[0]); setN(d.numPages); setFile(f[0]); await d.loadingTask.destroy(); });
  return { file, n, t, outs, setOuts, pick, reset: () => { setFile(null); setOuts([]); t.clear(); } };
}
type P = ReturnType<typeof usePdf>;
export const Pick = ({ p }: { p: P }) => <div className="stack"><Drop ext={['pdf']} onFiles={p.pick} label="Chọn file PDF hoặc kéo thả vào đây" /><Status t={p.t} /></div>;
export const Head = ({ p }: { p: P }) => <div className="bar"><b className="b" style={{ overflowWrap: 'anywhere' }}>{p.file!.name}</b><span className="soft small">{p.n} trang, {size(p.file!.size)}</span><Reset on={p.reset} /></div>;
const copyAll = async (to: PDFDocument, from: PDFDocument, idx: number[]) => { for (const pg of await takePages(to, from, idx, { toc: true })) to.addPage(pg); };
const name = (f: File, tail: string, ext = 'pdf') => `${baseOf(f.name)}-${tail}.${ext}`;

export function Merge() {
  const [fs, set] = useState<File[]>([]), t = useTask(), [outs, setOuts] = useState<Out[]>([]);
  const go = () => t.run(async (p) => {
    const { PDFDocument } = await lib(), out = await PDFDocument.create(); setOuts([]);
    for (let i = 0; i < fs.length; i++) { const f = fs[i]; p(i, fs.length, `Đang ghép ${f.name}`); if (extOf(f.name) === 'pdf') { let d; try { d = await loadDoc(f); } catch (e) { throw /encrypt|password/i.test(String(e)) ? new Error(`File ${f.name} có mật khẩu. Dùng công cụ Gỡ mật khẩu PDF trước rồi gộp lại.`) : new Error(`Không đọc được ${f.name}. File có thể bị hỏng.`); } await copyAll(out, d, d.getPageIndices()); } else { const im = await imageForPdf(out, f), land = im.width > im.height, [w, h] = land ? [PAPER.A4[1], PAPER.A4[0]] : PAPER.A4, s = Math.min((w - 40) / im.width, (h - 40) / im.height); out.addPage([w, h]).drawImage(im, { x: (w - im.width * s) / 2, y: (h - im.height * s) / 2, width: im.width * s, height: im.height * s }); } }
    setOuts([{ name: `${baseOf(fs[0].name)}-gop.pdf`, blob: pdfBlob(await out.save()), note: `${out.getPageCount()} trang` }]);
  });
  return <div className="stack"><Drop ext={['pdf', 'jpg', 'jpeg', 'png']} multiple slim={!!fs.length} label={fs.length ? 'Thêm file' : 'Chọn các file PDF, ảnh hoặc kéo thả vào đây'} onFiles={(f) => { set((x) => [...x, ...f]); setOuts([]); }} />
    {!!fs.length && <><SortList items={fs} set={(x) => { set(x); setOuts([]); }} view={(f) => ({ name: f.name, side: size(f.size) })} /><div className="bar"><button type="button" className="btn" disabled={fs.length < 2 || t.busy} onClick={go}>Gộp {fs.length} file</button>{fs.length < 2 && <span className="soft small">Thêm ít nhất một file nữa.</span>}{fs.length > 2 && <button type="button" className="btn alt sm" onClick={() => set([...fs].sort((a, b) => a.name.localeCompare(b.name, 'vi', { numeric: true })))}>Xếp theo tên</button>}<Reset on={() => { set([]); setOuts([]); }} label="Làm lại" /></div></>}
    <Status t={t} /><Outs outs={outs} /></div>;
}
export function Split() {
  const p = usePdf(), [m, setM] = useState<'pick' | 'each' | 'every'>('pick'), [r, setR] = useState('1'), [k, setK] = useState('5');
  if (!p.file) return <Pick p={p} />;
  const go = () => p.t.run(async (s) => {
    const { PDFDocument } = await lib(), src = await loadDoc(p.file!), n = src.getPageCount(); let sets: number[][]; let names: string[];
    if (m === 'pick') { sets = [parsePages(r, n)]; names = [ALL_PAGES.test(r) ? 'tat-ca-trang' : `trang-${tidyPages(r).replace(/,/g, '_').slice(0, 40)}`]; } else { const c = m === 'each' ? 1 : Math.max(1, Math.floor(+k || 0)); if (m === 'every' && !(+k >= 1)) throw new Error('Nhập số trang mỗi phần từ 1 trở lên.'); sets = []; for (let i = 0; i < n; i += c) sets.push([...Array(Math.min(c, n - i)).keys()].map((x) => x + i)); const w = String(n).length; names = sets.map((x) => `trang-${String(x[0] + 1).padStart(w, '0')}${x.length > 1 ? `-${String(x.at(-1)! + 1).padStart(w, '0')}` : ''}`); }
    const o: Out[] = []; for (let i = 0; i < sets.length; i++) { s(i, sets.length, 'Đang tách'); const d = await PDFDocument.create(); await copyAll(d, src, sets[i]); o.push({ name: name(p.file!, names[i]), blob: pdfBlob(await d.save()) }); } p.setOuts(o);
  });
  return <div className="stack"><Head p={p} /><Seg value={m} set={(x) => { setM(x); p.setOuts([]); }} items={[['pick', 'Lấy vài trang'], ['each', 'Mỗi trang một file'], ['every', 'Chia đều']]} />
    {m === 'pick' && <Fld label="Các trang cần lấy" hint={`Ví dụ 1-3, 7. File có ${p.n} trang.`}><input value={r} onChange={(e) => setR(e.target.value)} /></Fld>}{m === 'every' && <Fld label="Số trang mỗi phần"><input inputMode="numeric" value={k} onChange={(e) => setK(e.target.value)} /></Fld>}
    <div><button type="button" className="btn" disabled={p.t.busy} onClick={go}>Tách file</button></div><Status t={p.t} /><Outs outs={p.outs} zip={name(p.file, 'tach', 'zip')} /></div>;
}
export function Compress() {
  const p = usePdf(), [m, setM] = useState<'keep' | 'small' | 'tiny'>('keep');
  if (!p.file) return <Pick p={p} />;
  const go = () => p.t.run(async (s) => {
    p.setOuts([]); let b: Uint8Array;
    if (m === 'tiny') { const d = await openDoc(p.file!); b = await rasterDoc(d, { dpi: 110, quality: 0.55, onStep: (i, n) => s(i, n, `Đang nén trang ${i + 1}`) }); await d.loadingTask.destroy(); }
    else { const d = await loadDoc(p.file!); await shrinkImages(d, { maxPx: m === 'keep' ? 1700 : 1100, quality: m === 'keep' ? 0.72 : 0.5, onStep: (i, n) => s(i, n, 'Đang nén ảnh trong file') }); b = await d.save({ useObjectStreams: true }); }
    const better = b.length < p.file!.size * 0.98; p.setOuts([{ name: name(p.file!, 'nen'), blob: better ? pdfBlob(b) : p.file!, note: better ? undefined : m === 'tiny' ? 'File gốc đã nhỏ sẵn, không nén thêm được.' : 'Mức này không giảm thêm được vì file chủ yếu là chữ. Thử mức Nhỏ nhất nếu là bản scan.' }]);
  });
  return <div className="stack"><Head p={p} /><Seg value={m} set={(x) => { setM(x); p.setOuts([]); }} items={[['keep', 'Giữ chữ, ảnh nét'], ['small', 'Giữ chữ, ảnh vừa'], ['tiny', 'Nhỏ nhất']]} /><p className="note">{m === 'tiny' ? 'Cả trang được chuyển thành ảnh. Nhỏ nhất với bản scan, nhưng chữ không chọn, không chép được nữa.' : 'Chỉ nén ảnh bên trong. Chữ, bảng và đường nét giữ nguyên.'}</p><div><button type="button" className="btn" disabled={p.t.busy} onClick={go}>Nén file</button></div><Status t={p.t} /><Outs outs={p.outs} from={p.file.size} /></div>;
}
type Pg = { id: number; src: number; rot: number };
export function Organize() {
  const p = usePdf(), [pages, setPages] = useState<Pg[]>([]), [im, setIm] = useState<Record<number, string>>({}), [blank, setBlank] = useState<number[]>([]), drag = useRef<number | null>(null), [over, setOver] = useState(-1), id = useRef(0);
  useEffect(() => { if (!p.file) return; let on = true; setIm({}); setBlank([]); setPages([...Array(p.n).keys()].map((i) => ({ id: id.current++, src: i, rot: 0 }))); (async () => { const d = await openDoc(p.file!); for (let i = 1; i <= d.numPages && on; i++) { const c = await renderPage(await d.getPage(i), { width: 260, max: 420 }); if (!on) break; if (inkBox(c).ink < 0.0006) setBlank((x) => [...x, i - 1]); const u = c.toDataURL('image/jpeg', 0.75); setIm((x) => ({ ...x, [i - 1]: u })); } d.loadingTask.destroy(); })().catch(console.error); return () => { on = false; }; }, [p.file, p.n]);
  if (!p.file) return <Pick p={p} />;
  const ch = (x: Pg[]) => { setPages(x); p.setOuts([]); }, mv = (a: number, b: number) => { if (b < 0 || b >= pages.length) return; const x = [...pages]; x.splice(b, 0, x.splice(a, 1)[0]); ch(x); }, rot = (i: number, d = 90) => ch(pages.map((q, j) => (j === i ? { ...q, rot: (q.rot + d) % 360 } : q))), hasBlank = pages.some((q) => blank.includes(q.src));
  const go = () => p.t.run(async () => { const { PDFDocument, degrees } = await lib(), src = await loadDoc(p.file!), d = await PDFDocument.create(), cp = await takePages(d, src, pages.map((q) => q.src)); cp.forEach((pg, i) => { if (pages[i].rot) pg.setRotation(degrees((pg.getRotation().angle + pages[i].rot) % 360)); d.addPage(pg); }); p.setOuts([{ name: name(p.file!, 'sap-xep'), blob: pdfBlob(await d.save()), note: `${pages.length} trang` }]); });
  return <div className="stack"><Head p={p} /><div className="bar"><button type="button" className="btn alt sm" onClick={() => ch(pages.map((q) => ({ ...q, rot: (q.rot + 90) % 360 })))}>Xoay tất cả</button><button type="button" className="btn alt sm" onClick={() => ch([...pages].reverse())}>Đảo ngược thứ tự</button>{hasBlank && <button type="button" className="btn alt sm" onClick={() => ch(pages.filter((q) => !blank.includes(q.src)))}>Xoá {pages.filter((q) => blank.includes(q.src)).length} trang trắng</button>}{pages.length !== p.n && <button type="button" className="btn alt sm" onClick={() => ch([...Array(p.n).keys()].map((i) => ({ id: id.current++, src: i, rot: 0 })))}>Lấy lại đủ trang</button>}</div>
    <div className="pages">{pages.map((q, i) => <div key={q.id} className={`pg ${over === i ? 'over' : ''}`} draggable onDragStart={() => { drag.current = i; }} onDragOver={(e) => { e.preventDefault(); setOver(i); }} onDragEnd={() => setOver(-1)} onDrop={(e) => { e.preventDefault(); if (drag.current !== null) mv(drag.current, i); drag.current = null; setOver(-1); }}><div className="im">{im[q.src] ? <img src={im[q.src]} alt={`Trang ${q.src + 1}`} draggable={false} style={{ rotate: `${q.rot}deg`, scale: q.rot % 180 ? '.72' : '1' }} /> : <span className="soft small">Đang tải</span>}</div><small>Trang {q.src + 1}</small><div className="acts"><button type="button" className="icon" aria-label="Sang trái" disabled={!i} onClick={() => mv(i, i - 1)}><Icon d={I.left} /></button><button type="button" className="icon" aria-label="Xoay" onClick={() => rot(i)}><Icon d={I.rot} /></button><button type="button" className="icon" aria-label="Xoá trang" onClick={() => ch(pages.filter((_, j) => j !== i))}><Icon d={I.trash} /></button><button type="button" className="icon" aria-label="Sang phải" disabled={i === pages.length - 1} onClick={() => mv(i, i + 1)}><Icon d={I.right} /></button></div></div>)}</div>
    <div><button type="button" className="btn" disabled={!pages.length || p.t.busy} onClick={go}>Lưu file mới ({pages.length} trang)</button></div><Status t={p.t} /><Outs outs={p.outs} /></div>;
}
export function Interleave() {
  const [a, setA] = useState<File | null>(null), [b, setB] = useState<File | null>(null), [rev, setRev] = useState(true), t = useTask(), [outs, setOuts] = useState<Out[]>([]);
  const go = () => t.run(async () => { const { PDFDocument } = await lib(), x = await loadDoc(a!), y = await loadDoc(b!), o = await PDFDocument.create(), nx = x.getPageCount(), ny = y.getPageCount(); if (Math.abs(nx - ny) > 1) throw new Error(`Số trang lệch nhiều: mặt trước ${nx} trang, mặt sau ${ny} trang. Kiểm tra lại có thiếu tờ nào không.`); const px = await takePages(o, x, x.getPageIndices()), py = await takePages(o, y, rev ? y.getPageIndices().reverse() : y.getPageIndices()); for (let i = 0; i < Math.max(nx, ny); i++) { if (px[i]) o.addPage(px[i]); if (py[i]) o.addPage(py[i]); } setOuts([{ name: `${baseOf(a!.name)}-2-mat.pdf`, blob: pdfBlob(await o.save()), note: `${o.getPageCount()} trang` }]); });
  return <div className="stack"><div className="two">{([['Các mặt trước (trang 1, 3, 5)', a, setA], ['Các mặt sau (trang 2, 4, 6)', b, setB]] as const).map(([l, f, s], i) => <div key={l} className="stack" style={{ gap: 8 }}><span className="lbl">{l}</span>{f ? <div className="bar"><span style={{ overflowWrap: 'anywhere' }}>{f.name}</span><Reset on={() => { s(null); setOuts([]); }} label="Đổi" /></div> : <Drop ext={['pdf']} take={i === 0} onFiles={(x) => s(x[0])} slim />}</div>)}</div><Chk label="Mặt sau bị ngược thứ tự (do lật cả chồng giấy khi scan)" on={rev} set={setRev} /><div><button type="button" className="btn" disabled={!a || !b || t.busy} onClick={go}>Trộn trang</button></div><Status t={t} /><Outs outs={outs} /></div>;
}
export function Lock() {
  const p = usePdf(), [pw, setPw] = useState(''), [show, setShow] = useState(false), [print, setPrint] = useState(true), [cp, setCp] = useState(true);
  if (!p.file) return <Pick p={p} />;
  const go = () => p.t.run(async () => { if (pw.length < 4) throw new Error('Mật khẩu cần ít nhất 4 ký tự.'); if (/[^\x20-\x7e]/.test(pw)) throw new Error('Mật khẩu chỉ dùng chữ không dấu, số và ký hiệu, để máy nào cũng gõ được.'); const d = await loadDoc(p.file!); const owner = Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, '0')).join(''); d.encrypt({ userPassword: pw, ownerPassword: print && cp ? pw : owner, permissions: { printing: print ? 'highResolution' : false, copying: cp, modifying: false, annotating: true, fillingForms: true, contentAccessibility: true, documentAssembly: false } }); p.setOuts([{ name: name(p.file!, 'khoa'), blob: pdfBlob(await d.save()), note: 'Ghi lại mật khẩu trước khi gửi. Quên là không mở được.' }]); });
  return <div className="stack"><Head p={p} /><Fld label="Mật khẩu mở file"><input type={show ? 'text' : 'password'} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Fld><Chk label="Hiện mật khẩu" on={show} set={setShow} /><Chk label="Cho in" on={print} set={setPrint} /><Chk label="Cho chép chữ" on={cp} set={setCp} /><div><button type="button" className="btn" disabled={p.t.busy || !pw} onClick={go}>Khoá file</button></div><Status t={p.t} /><Outs outs={p.outs} /></div>;
}
export function Unlock() {
  const [f, setF] = useState<File | null>(null), [pw, setPw] = useState(''), t = useTask(), [outs, setOuts] = useState<Out[]>([]);
  const go = () => t.run(async (s) => {
    let d; try { d = await openDoc(f!, pw); } catch (e) { throw /password/i.test(String(e) + (e as Error).name) ? new Error(pw ? 'Mật khẩu chưa đúng.' : 'File này cần mật khẩu để mở. Nhập mật khẩu rồi bấm lại.') : e; }
    let b: Uint8Array, note: string | undefined;
    try { const { PDFDocument } = await lib(), src = await loadDoc(f!, pw), o = await PDFDocument.create(); await copyAll(o, src, src.getPageIndices()); b = await o.save(); const chk = await openDoc(pdfBlob(b)); if (chk.numPages !== d.numPages) throw new Error('lệch trang'); await chk.loadingTask.destroy(); }
    catch (e) { console.warn(e); b = await rasterDoc(d, { dpi: 170, quality: 0.85, onStep: (i, n) => s(i, n, 'Kiểu khoá này cần dựng lại từng trang') }); note = 'Kiểu mã hoá của file không gỡ trực tiếp được nên các trang đã chuyển thành ảnh.'; }
    await d.loadingTask.destroy(); setOuts([{ name: name(f!, 'mo-khoa'), blob: pdfBlob(b), note }]);
  });
  if (!f) return <Drop ext={['pdf']} onFiles={(x) => { setF(x[0]); setOuts([]); t.clear(); }} label="Chọn file PDF đang bị khoá" hint="Chỉ gỡ được khi bạn biết mật khẩu" />;
  return <form className="stack" onSubmit={(e) => { e.preventDefault(); go(); }}><div className="bar"><b className="b" style={{ overflowWrap: 'anywhere' }}>{f.name}</b><Reset on={() => { setF(null); setPw(''); setOuts([]); t.clear(); }} /></div><Fld label="Mật khẩu của file" hint="Nếu file mở được nhưng không cho in, chép thì để trống ô này."><input type="password" autoComplete="off" value={pw} onChange={(e) => setPw(e.target.value)} /></Fld><div><button className="btn" disabled={t.busy}>Gỡ mật khẩu</button></div><Status t={t} /><Outs outs={outs} /></form>;
}
export function Crop() {
  const p = usePdf(), [m, setM] = useState<'auto' | 'hand'>('auto'), [v, setV] = useState({ t: '10', r: '10', b: '10', l: '10' });
  if (!p.file) return <Pick p={p} />;
  const go = () => p.t.run(async (s) => {
    const d = await loadDoc(p.file!), pj = m === 'auto' ? await openDoc(p.file!) : null, ps = d.getPages();
    for (let i = 0; i < ps.length; i++) { s(i, ps.length, 'Đang cắt lề'); const pg = ps[i], c = pg.getCropBox(), rot = ((pg.getRotation().angle % 360) + 360) % 360; let mt: number, mr: number, mb: number, ml: number;
      if (pj) { const cv = await renderPage(await pj.getPage(i + 1), { width: 500 }), k = inkBox(cv); if (k.x1 < 0) continue; const vw = rot % 180 ? c.height : c.width, f = vw / cv.width, grow = (a: number, b: number, full: number) => { const less = Math.max(0, 60 - (full - a - b)) / 2; return [Math.max(0, a - less), Math.max(0, b - less)]; }, pad = 8; [ml, mr] = grow(Math.max(0, k.x0 * f - pad), Math.max(0, (cv.width - k.x1) * f - pad), vw); [mt, mb] = grow(Math.max(0, k.y0 * f - pad), Math.max(0, (cv.height - k.y1) * f - pad), rot % 180 ? c.width : c.height); } else [mt, mr, mb, ml] = [v.t, v.r, v.b, v.l].map((x) => Math.max(0, parseFloat(x.replace(',', '.')) || 0) * MM);
      const q = rot / 90; [mt, mr, mb, ml] = q === 1 ? [mr, mb, ml, mt] : q === 2 ? [mb, ml, mt, mr] : q === 3 ? [ml, mt, mr, mb] : [mt, mr, mb, ml]; const w = c.width - ml - mr, h = c.height - mt - mb; if (w < 40 || h < 40) throw new Error('Cắt quá sâu, trang không còn nội dung.'); pg.setCropBox(c.x + ml, c.y + mb, w, h); pg.setMediaBox(c.x + ml, c.y + mb, w, h); }
    await pj?.loadingTask.destroy(); p.setOuts([{ name: name(p.file!, 'cat-le'), blob: pdfBlob(await d.save()) }]);
  });
  return <div className="stack"><Head p={p} /><Seg value={m} set={setM} items={[['auto', 'Tự dò lề trắng'], ['hand', 'Nhập số milimét']]} />{m === 'hand' && <div className="two">{([['t', 'Trên'], ['b', 'Dưới'], ['l', 'Trái'], ['r', 'Phải']] as const).map(([k, l]) => <Fld key={k} label={`${l} (mm)`}><input inputMode="decimal" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></Fld>)}</div>}<div><button type="button" className="btn" disabled={p.t.busy} onClick={go}>Cắt lề</button></div><Status t={p.t} /><Outs outs={p.outs} /></div>;
}
const fit = (e: PDFEmbeddedPage, x: number, y: number, w: number, h: number) => { const s = Math.min(w / e.width, h / e.height); return { x: x + (w - e.width * s) / 2, y: y + (h - e.height * s) / 2, width: e.width * s, height: e.height * s }; };
/** Làm phẳng góc xoay để ghép trang không bị nằm ngang */
async function upright(f: File) { const { PDFDocument, degrees } = await lib(), s = await loadDoc(f); if (s.getPages().every((q) => !(q.getRotation().angle % 360))) return s; const o = await PDFDocument.create(), es = await embedAll(o, s.getPages()); for (const [i, q] of s.getPages().entries()) { const a = ((q.getRotation().angle % 360) + 360) % 360, e = es[i], w = e.width, h = e.height, t = a % 180 ? [h, w] : [w, h], n = o.addPage(t as [number, number]); n.drawPage(e, { x: a === 90 ? 0 : a === 180 ? w : a === 270 ? h : 0, y: a === 90 ? w : a === 180 ? h : 0, rotate: degrees(-a) }); } return PDFDocument.load(await o.save()); }
export function NUp() {
  const p = usePdf(), [k, setK] = useState('2'), [line, setLine] = useState(true);
  if (!p.file) return <Pick p={p} />;
  const go = () => p.t.run(async () => { const { PDFDocument, rgb } = await lib(), src = await upright(p.file!), o = await PDFDocument.create(), es = await embedAll(o, src.getPages()), n = +k, port = es[0].height >= es[0].width; const [c, r, land] = n === 2 ? (port ? [2, 1, true] : [1, 2, false]) : n === 4 ? [2, 2, !port] : n === 6 ? (port ? [3, 2, true] : [2, 3, false]) : [3, 3, !port]; const [W, H] = land ? [PAPER.A4[1], PAPER.A4[0]] : PAPER.A4, g = 18, cw = (W - g * (c + 1)) / c, chh = (H - g * (r + 1)) / r; for (let i = 0; i < es.length; i += n) { const pg = o.addPage([W, H]); for (let j = 0; j < n && i + j < es.length; j++) { const at = fit(es[i + j], g + (j % c) * (cw + g), H - g - chh - Math.floor(j / c) * (chh + g), cw, chh); pg.drawPage(es[i + j], at); if (line) pg.drawRectangle({ x: at.x, y: at.y, width: at.width, height: at.height, borderWidth: 0.6, borderColor: rgb(0.6, 0.6, 0.6) }); } } p.setOuts([{ name: name(p.file!, `${n}-trang-1-to`), blob: pdfBlob(await o.save()), note: `${o.getPageCount()} tờ A4` }]); });
  return <div className="stack"><Head p={p} /><Seg value={k} set={setK} items={[['2', '2 trang'], ['4', '4 trang'], ['6', '6 trang'], ['9', '9 trang']]} label="Số trang trên một tờ" /><Chk label="Kẻ khung quanh từng trang" on={line} set={setLine} /><div><button type="button" className="btn" disabled={p.t.busy} onClick={go}>Xếp trang</button></div><Status t={p.t} /><Outs outs={p.outs} /></div>;
}
export const bookletOrder = (n: number) => { const t = Math.ceil(n / 4) * 4, o: (number | null)[][] = []; for (let i = 0; i < t / 2; i++) { const a = i % 2 === 0 ? [t - 1 - i, i] : [i, t - 1 - i]; o.push(a.map((x) => (x < n ? x : null))); } return o; };
export function Booklet() {
  const p = usePdf(); if (!p.file) return <Pick p={p} />;
  const go = () => p.t.run(async () => { const { PDFDocument } = await lib(), src = await upright(p.file!), o = await PDFDocument.create(), es = await embedAll(o, src.getPages()), [H, W] = PAPER.A4; for (const pair of bookletOrder(es.length)) { const pg = o.addPage([W, H]); pair.forEach((x, j) => { if (x !== null) pg.drawPage(es[x], fit(es[x], (j * W) / 2 + 12, 12, W / 2 - 24, H - 24)); }); } p.setOuts([{ name: name(p.file!, 'sach-nho'), blob: pdfBlob(await o.save()), note: `${o.getPageCount() / 2} tờ A4 in hai mặt. Khi in chọn hai mặt, lật theo cạnh ngắn.` }]); });
  return <div className="stack"><Head p={p} /><p className="note">Mỗi tờ A4 chứa 4 trang sách khổ A5. Số trang lẻ sẽ được thêm trang trắng ở cuối.</p><div><button type="button" className="btn" disabled={p.t.busy} onClick={go}>Tạo bản in sách</button></div><Status t={p.t} /><Outs outs={p.outs} /></div>;
}
export function Resize() {
  const p = usePdf(), [k, setK] = useState('A4'), [mg, setMg] = useState('0'); if (!p.file) return <Pick p={p} />;
  const go = () => p.t.run(async () => { const { PDFDocument } = await lib(), src = await upright(p.file!), o = await PDFDocument.create(), es = await embedAll(o, src.getPages()), m = Math.max(0, parseFloat(mg.replace(',', '.')) || 0) * MM; if (m > 150) throw new Error('Lề quá lớn, trang không còn chỗ cho nội dung.'); for (const e of es) { const [a, b] = PAPER[k], [W, H] = e.width > e.height ? [b, a] : [a, b]; o.addPage([W, H]).drawPage(e, fit(e, m, m, W - 2 * m, H - 2 * m)); } p.setOuts([{ name: name(p.file!, k.toLowerCase()), blob: pdfBlob(await o.save()) }]); });
  return <div className="stack"><Head p={p} /><Seg value={k} set={setK} items={Object.keys(PAPER).map((x) => [x, x] as [string, string])} label="Khổ giấy" /><Fld label="Lề (mm)"><input inputMode="decimal" value={mg} onChange={(e) => setMg(e.target.value)} /></Fld><div><button type="button" className="btn" disabled={p.t.busy} onClick={go}>Đổi khổ giấy</button></div><Status t={p.t} /><Outs outs={p.outs} /></div>;
}
export function Metadata() {
  const p = usePdf(), [m, setM] = useState<Record<string, string>>({}), F = [['title', 'Tiêu đề'], ['author', 'Tác giả'], ['subject', 'Chủ đề'], ['keywords', 'Từ khoá'], ['creator', 'Soạn bằng'], ['producer', 'Phần mềm tạo PDF']] as const;
  const [dates, setDates] = useState('');
  useEffect(() => { if (p.file) loadDoc(p.file).then((d) => { const s = (f: () => unknown) => { try { return String(f() ?? ''); } catch { return ''; } }; setM({ title: s(() => d.getTitle()), author: s(() => d.getAuthor()), subject: s(() => d.getSubject()), keywords: s(() => d.getKeywords()), creator: s(() => d.getCreator()), producer: s(() => d.getProducer()) }); const dt = (f: () => Date | undefined) => { try { return f()?.toLocaleString('vi-VN') ?? 'không ghi'; } catch { return 'không ghi'; } }; setDates(`Tạo lúc: ${dt(() => d.getCreationDate())}. Sửa lần cuối: ${dt(() => d.getModificationDate())}.`); }, () => p.t.fail('Không đọc được thông tin của file này.')); }, [p.file]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!p.file) return <Pick p={p} />;
  const go = (wipe: boolean) => p.t.run(async () => { const { PDFDocument, PDFName } = await lib(), src = await loadDoc(p.file!); let d = src; if (wipe) { d = await PDFDocument.create({ updateMetadata: false }); await copyAll(d, src, src.getPageIndices()); } else { d.setTitle(m.title); d.setAuthor(m.author); d.setSubject(m.subject); d.setKeywords(m.keywords ? [m.keywords] : []); d.setCreator(m.creator); d.setProducer(m.producer); d.setModificationDate(new Date()); d.catalog.delete(PDFName.of('Metadata')); } p.setOuts([{ name: name(p.file!, wipe ? 'da-xoa-thong-tin' : 'da-sua'), blob: pdfBlob(await d.save()) }]); });
  return <div className="stack"><Head p={p} /><p className="note">{dates}</p><div className="two">{F.map(([k, l]) => <Fld key={k} label={l}><input value={m[k] ?? ''} onChange={(e) => setM({ ...m, [k]: e.target.value })} /></Fld>)}</div><div className="bar"><button type="button" className="btn" disabled={p.t.busy} onClick={() => go(true)}>Xoá hết thông tin ẩn</button><button type="button" className="btn alt" disabled={p.t.busy} onClick={() => go(false)}>Lưu thông tin đã sửa</button></div><Status t={p.t} /><Outs outs={p.outs} /></div>;
}
void Msg; void Sel; void bytes;
