'use client';
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { extOf, save, saveZip, size, takeOver, type Out } from '@/lib/file';
import { parseNum } from '@/lib/number';
import { dangMo, ghi } from '@/lib/so-lieu';
import { BT } from '@/components/BT';

export const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
export const I = {
  find: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4', x: 'M6 6l12 12M18 6L6 18', up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6', left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7',
  rot: 'M20 11a8 8 0 1 0-2 6M20 4v7h-7', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3', pin: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z', plus: 'M12 5v14M5 12h14', copy: 'M8 8h12v12H8zM4 16V4h12',
};
export const Fld = ({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) => <label className="fld"><span>{label}</span>{children}{hint && <span className="hint">{hint}</span>}</label>;
export const Chk = ({ label, on, set }: { label: ReactNode; on: boolean; set: (b: boolean) => void }) => <label className="chk"><input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} /><span>{label}</span></label>;
export const Seg = <T extends string>({ value, set, items, label }: { value: T; set: (v: T) => void; items: [T, string][]; label?: string }) => <div className="seg" role="group" aria-label={label}>{items.map(([k, n]) => <button type="button" key={k} aria-pressed={k === value} onClick={() => set(k)}>{n}</button>)}</div>;
export const Sel = ({ label, value, set, items, hint }: { label: string; value: string; set: (v: string) => void; items: [string, string][]; hint?: string }) => <Fld label={label} hint={hint}><select value={value} onChange={(e) => set(e.target.value)}>{items.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Fld>;
export const Msg = ({ kind, children }: { kind?: 'err' | 'ok'; children: ReactNode }) => <div className={`msg ${kind ?? ''} co-bt`} role={kind === 'err' ? 'alert' : 'status'}>{kind && <BT id={kind === 'err' ? 'u-canh-bao' : 'u-xong'} />}<div>{children}</div></div>;

/** Ô số tiền: tự chấm hàng nghìn khi gõ, vẫn nhận 15tr, 1,2 tỷ */
export function groupDigits(s: string) {
  if (!/^-?[\d.]*(,\d*)?$/.test(s) || /^-?0?\.\d/.test(s)) return s;
  const [a, b] = s.split(','), neg = a.startsWith('-') ? '-' : '', d = a.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  return neg + d.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (b !== undefined ? `,${b}` : '');
}
/** Đang gõ "12.5tr" thì dấu chấm vừa gõ là dấu thập phân, chưa được chấm lại hàng nghìn. Xoá lùi từ 12.345 thì vẫn chấm lại thành 1.234 */
const LE = /^-?\d+(\.\d{3})*\.\d{0,2}$/, NHOM = /^-?\d{1,3}(\.\d{3})+$/;
export const goTien = (cu: string, moi: string) => (LE.test(moi) && !(NHOM.test(cu) && moi.length < cu.length) ? moi : groupDigits(moi));
/** Rời ô: 12.5tr thành 12.500.000, còn 12.5 không có đơn vị thì ghi rõ là 12,5 */
export function roiTien(s: string) { const n = parseNum(s); if (/[a-zỷỉ]/i.test(s) && Number.isFinite(n)) return groupDigits(String(Math.round(n))); return LE.test(s) ? groupDigits(s.replace(/\.$/, '').replace(/\.(\d{1,2})$/, ',$1')) : s; }
export function MoneyInput({ value, set, id, name, placeholder, onBlur }: { value: string; set: (v: string) => void; id?: string; name?: string; placeholder?: string; onBlur?: () => void }) {
  const ref = useRef<HTMLInputElement>(null), caret = useRef<number | null>(null);
  useEffect(() => { if (caret.current === null || !ref.current || document.activeElement !== ref.current) return; let n = caret.current, i = 0; const v = ref.current.value; while (i < v.length && n > 0) { if (/[^.]/.test(v[i])) n--; i++; } ref.current.setSelectionRange(i, i); caret.current = null; }, [value]);
  return <input ref={ref} id={id} aria-label={name} inputMode="text" autoComplete="off" value={value} placeholder={placeholder} onBlur={() => { const v = roiTien(value); if (v !== value) set(v); onBlur?.(); }}
    onChange={(e) => { const el = e.target, v = goTien(value, el.value); caret.current = v === el.value ? null : el.value.slice(0, el.selectionStart ?? 0).replace(/\./g, '').length; set(v); }} />;
}

const okExt = (f: File, ext?: string[]) => !ext?.length || ext.includes(extOf(f.name)) || (ext.includes('jpg') && f.type.startsWith('image/'));
const hold = (e: TouchEvent) => { const a = getComputedStyle(e.currentTarget as Element).touchAction; if (e.cancelable && (a === 'none' || (a !== 'auto' && e.touches.length === 1))) e.preventDefault(); };
/** Gắn cho mọi vùng vẽ, kéo bằng ngón tay. Vuốt nhanh rồi nhấc tay thì Chrome tưởng trang còn trôi theo đà và nuốt cú chạm kế tiếp, tới 2-3 giây sau; chặn touchmove là hết. Phải gắn qua ref vì onTouchMove của React không chặn được. */
export const noFling = (el: HTMLElement | null) => { el?.addEventListener('touchmove', hold, { passive: false }); };
const TEN: Record<string, string> = { pdf: 'PDF', docx: 'Word (.docx)', xlsx: 'Excel (.xlsx, .xls)', xls: 'Excel (.xlsx, .xls)', csv: 'CSV', ods: 'ODS', jpg: 'JPG', jpeg: 'JPG', png: 'PNG', webp: 'WebP', heic: 'HEIC của iPhone', heif: 'HEIC của iPhone', zip: 'ZIP', xml: 'XML', json: 'JSON', txt: 'TXT', html: 'HTML' };
/** Biểu tượng và màu theo loại file: PDF đỏ, Word xanh, Excel lục, ảnh nâu */
export const Loai = ({ ext }: { ext?: string }) => { const k = ext === 'pdf' ? 'pdf' : /^docx?$/.test(ext ?? '') ? 'word' : /^(xlsx?|csv|ods)$/.test(ext ?? '') ? 'excel' : /^(jpe?g|png|webp|heic|heif|bmp|gif|avif|svg)$/.test(ext ?? '') ? 'anh' : 'tep'; return <span className={`loai ${k}`}><BT id={{ pdf: 'g-pdf', word: 'm-word', excel: 'm-excel', anh: 'g-anh', tep: ext === 'zip' ? 'nen-zip' : ext === 'xml' ? 'doc-hoa-don-xml' : ext ? 'g-pdf' : 'g-tep' }[k]} /></span>; };
/** Vùng thả file. Nhận file kéo thả, bấm chọn, dán (Ctrl+V) và file chuyển từ trang chủ. */
export function Drop({ ext, multiple, onFiles, label = 'Chọn file hoặc kéo thả vào đây', cham, nut, hinh, hint, slim, take = true, capture }: { ext?: string[]; multiple?: boolean; onFiles: (f: File[]) => void; label?: string; /** chữ thay thế trên điện thoại, nơi không kéo thả được */ cham?: string; /** thêm một nút trông như nút thật bên trong vùng thả */ nut?: string; hinh?: ReactNode; hint?: string; slim?: boolean; take?: boolean; capture?: boolean }) {
  const [over, setOver] = useState(false), [bad, setBad] = useState(''), id = useId(), cb = useRef(onFiles); cb.current = onFiles;
  const got = useCallback((list: FileList | File[] | null) => {
    const all = [...(list ?? [])], ok = all.filter((f) => okExt(f, ext)); setBad(all.length > ok.length ? `Bỏ qua ${all.filter((f) => !okExt(f, ext)).map((f) => f.name).slice(0, 3).join(', ')}: chỗ này chỉ nhận ${ext!.map((x) => `.${x}`).join(', ')}` : '');
    const empty = ok.filter((f) => f.size === 0); if (empty.length) setBad(`File ${empty[0].name} rỗng (0 KB).`); const use = ok.filter((f) => f.size > 0); if (use.length) cb.current(multiple ? use : use.slice(0, 1));
  }, [ext?.join(), multiple]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (take) { const w = takeOver(); if (w.length) got(w); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!take) return; const p = (e: ClipboardEvent) => { const f = [...(e.clipboardData?.files ?? [])]; if (f.length && !(e.target instanceof HTMLTextAreaElement)) { e.preventDefault(); got(f); } }; addEventListener('paste', p); return () => removeEventListener('paste', p); }, [got, take]);
  const [lam, keo] = label.split(/(?= hoặc kéo thả)/), nhan = hint ?? (ext?.length ? `Nhận file ${[...new Set(ext.map((x) => TEN[x]).filter(Boolean))].slice(0, 5).join(', ')}` : 'Nhận mọi loại file'), rieng = !!(nut || hinh || cham), them = /^(Thêm|Đổi|Chèn|Kiểm thêm|Mở file ZIP khác|Đã)/.test(label);
  return <div>
    <label htmlFor={id} className={`dropzone ${over ? 'over' : ''} ${slim ? 'slim' : ''} ${rieng ? '' : 'co-bt'}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); got(e.dataTransfer.files); }}>
      {rieng ? <><b>{cham ? <><span className="chuot">{label}</span><span className="cham">{cham}</span></> : label}</b><span>{nhan}</span>{nut && <span className="btn">{nut}</span>}{hinh}</>
        : slim ? <>{them ? <span className="loai them"><BT id="u-them" /></span> : <Loai ext={ext?.[0]} />}<span className="chu"><b>{lam}</b>{keo && <span className="chuot">{keo}</span>}{!them && <small>{nhan}</small>}</span></>
          : <><Loai ext={ext?.[0]} /><b><span className="btn">{lam}</span>{keo && <span className="chuot">{keo}</span>}</b><small>{nhan}</small></>}
      <input id={id} className="sr" type="file" multiple={multiple} accept={ext?.length ? ext.map((x) => `.${x}`).join(',') + (ext.includes('jpg') ? ',image/*' : '') : undefined} {...(capture ? { capture: 'environment' as const } : {})} onChange={(e) => { got(e.target.files); e.target.value = ''; }} />
    </label>
    {bad && <div style={{ marginTop: 8 }}><Msg kind="err">{bad}</Msg></div>}
  </div>;
}

/** Đổi lỗi máy thành câu dễ hiểu. Mọi lỗi công cụ báo ra đều đi qua đây nên đây cũng là chỗ duy nhất đếm lỗi */
export function friendly(e: unknown): string {
  ghi('loi', dangMo());
  const m = e instanceof Error ? e.message : String(e), n = e instanceof Error ? e.name : '';
  if (/^[A-ZĐÂĂÊÔƠƯ].*[ạảãàáâậầấẩẫăắằặẳẵđêệềếểễôộồốổỗơợờớởỡưựừứửữ]/iu.test(m)) return m;
  if (/password|encrypted/i.test(n + m)) return 'File PDF này có mật khẩu. Dùng công cụ Gỡ mật khẩu PDF trước.';
  if (/InvalidPDF|No PDF header|Failed to parse|Invalid PDF|startxref|PDFDocument/i.test(n + m)) return 'Không đọc được file PDF. File có thể bị hỏng hoặc không phải PDF thật.';
  if (/zip|central directory|corrupt/i.test(m)) return 'Không mở được file. File có thể bị hỏng, hoặc là định dạng cũ (.doc, .ppt). Mở bằng Office rồi lưu lại dạng mới.';
  if (/memory|allocation|Array buffer|too large|Invalid array length/i.test(m)) return 'File quá lớn so với bộ nhớ của máy. Thử tách nhỏ file.';
  if (/NotAllowed|Permission/i.test(n + m)) return 'Trình duyệt chưa được phép. Bấm biểu tượng ổ khoá cạnh địa chỉ web để cho phép rồi thử lại.';
  if (/NotFoundError/i.test(n)) return 'Không tìm thấy camera hoặc micro trên máy này.';
  if (/chunk|dynamically imported|module script/i.test(n + m)) return 'Chưa tải được phần xử lý: mạng chập chờn, hoặc web vừa cập nhật bản mới. Tải lại trang rồi làm lại bước này.';
  if (/fetch|network|import/i.test(m)) return 'Mạng chập chờn nên chưa tải được phần xử lý. Kiểm tra mạng rồi thử lại.';
  if (/decode|image/i.test(m)) return 'Không mở được ảnh này. Ảnh có thể bị hỏng hoặc định dạng lạ.';
  return 'Có lỗi khi xử lý file. Thử lại, nếu vẫn lỗi hãy gửi góp ý kèm tên công cụ.';
}
export type Task = { busy: boolean; pct: number; step: string; err: string; run: (f: (p: (done: number, total: number, label?: string) => void) => Promise<void>) => Promise<void>; clear: () => void; fail: (s: string) => void };
export function useTask(): Task {
  const [s, set] = useState({ busy: false, pct: 0, step: '', err: '' }), lock = useRef(false);
  const run = useCallback(async (f: (p: (d: number, t: number, l?: string) => void) => Promise<void>) => {
    if (lock.current) return; lock.current = true; set({ busy: true, pct: 0, step: '', err: '' });
    try { await new Promise((r) => setTimeout(r, 20)); await f((d, t, l) => set((x) => ({ ...x, pct: t ? Math.round((d / t) * 100) : 0, step: l ?? x.step }))); set({ busy: false, pct: 100, step: '', err: '' }); }
    catch (e) { console.error(e); set({ busy: false, pct: 0, step: '', err: friendly(e) }); } finally { lock.current = false; }
  }, []);
  return { ...s, run, clear: useCallback(() => set({ busy: false, pct: 0, step: '', err: '' }), []), fail: useCallback((err: string) => set({ busy: false, pct: 0, step: '', err }), []) };
}
export const Status = ({ t }: { t: Task }) => <>{t.busy && <div className="dang" role="status"><p><span>{t.step || 'Đang xử lý'}</span>{t.pct > 0 && <b className="num">{t.pct}%</b>}</p><div className={`prog ${t.pct > 0 ? '' : 'cho'}`}><i style={{ width: `${t.pct > 0 ? Math.max(6, t.pct) : 30}%` }} /></div></div>}{t.err && <Msg kind="err">{t.err}</Msg>}</>;

/** Danh sách file kết quả */
export function Outs({ outs, zip = 'woldtools.zip', from }: { outs: Out[]; zip?: string; from?: number }) {
  const ref = useRef<HTMLDivElement>(null), n = outs.length, [da, setDa] = useState(false); useEffect(() => { setDa(false); if (n) ref.current?.scrollIntoView({ block: 'nearest' }); }, [outs, n]);
  if (!n) return null; const total = outs.reduce((s, o) => s + o.blob.size, 0);
  return <div ref={ref} className="xong" data-outs={n}>
    <div className="dau"><BT id="u-xong" /><p><b>{n === 1 ? 'File đã xong' : `${n} file đã xong`}</b>{from ? <span>{size(from)} còn {size(total)}{total < from ? `, giảm ${Math.round((1 - total / from) * 100)}%` : ''}</span> : null}</p>{n > 1 && <button type="button" className="btn" onClick={() => { saveZip(outs, zip); setDa(true); }}><BT id="u-tai" />Tải tất cả (ZIP)</button>}</div>
    <ul className="files">{outs.map((o, i) => <li key={i}><Loai ext={extOf(o.name)} /><span className="n">{o.name}{o.note && <small className="soft">{o.note}</small>}</span><span className="s">{size(o.blob.size)}</span><button type="button" className={`btn ${n > 1 ? 'alt sm' : ''}`} onClick={() => { save(o.blob, o.name); setDa(true); }}>{n === 1 && <BT id="u-tai" />}Tải về</button></li>)}</ul>
    {da && <p className="moi">Đã tải về máy. Đỡ được việc cho bạn thì <button type="button" className="link" onClick={() => dispatchEvent(new Event('wt-ca-phe'))}>mời mình ly cà phê</button> nhé.</p>}
  </div>;
}
export const Reset = ({ on, label = 'Chọn file khác' }: { on: () => void; label?: string }) => <button type="button" className="btn alt sm" onClick={on}>{label}</button>;

/** Danh sách file kéo đổi thứ tự được, có nút lên xuống cho điện thoại và bàn phím */
export function SortList<T>({ items, set, view }: { items: T[]; set: (x: T[]) => void; view: (x: T, i: number) => { name: ReactNode; side?: ReactNode } }) {
  const drag = useRef<number | null>(null), [over, setOver] = useState(-1);
  const move = (a: number, b: number) => { if (b < 0 || b >= items.length || a === b) return; const x = [...items]; x.splice(b, 0, x.splice(a, 1)[0]); set(x); };
  return <ul className="files">{items.map((it, i) => { const v = view(it, i); return <li key={i} draggable className={over === i ? 'over' : ''} onDragStart={(e) => { drag.current = i; e.dataTransfer.effectAllowed = 'move'; }} onDragOver={(e) => { e.preventDefault(); setOver(i); }} onDragEnd={() => setOver(-1)} onDrop={(e) => { e.preventDefault(); e.stopPropagation(); if (drag.current !== null) move(drag.current, i); drag.current = null; setOver(-1); }}>
    <span className="grab num" aria-hidden="true">{i + 1}</span><span className="n">{v.name}</span><span className="s">{v.side}</span>
    <button type="button" className="icon" aria-label="Lên" disabled={!i} onClick={() => move(i, i - 1)}><Icon d={I.up} /></button><button type="button" className="icon" aria-label="Xuống" disabled={i === items.length - 1} onClick={() => move(i, i + 1)}><Icon d={I.down} /></button><button type="button" className="icon" aria-label="Bỏ" onClick={() => set(items.filter((_, j) => j !== i))}><Icon d={I.x} /></button></li>; })}</ul>;
}
/** Bảng xem trước */
export const Table = ({ head, rows, max = 200, right }: { head: string[]; rows: (string | number | null | undefined)[][]; max?: number; right?: (i: number) => boolean }) => <div className="scroll" tabIndex={0}><table className="t"><thead><tr>{head.map((h, i) => <th key={i} className={right?.(i) ? 'r' : ''}>{h}</th>)}</tr></thead><tbody>{rows.slice(0, max).map((r, i) => <tr key={i}>{head.map((_, j) => { const v = r[j]; return <td key={j} className={right?.(j) || typeof v === 'number' ? 'r' : ''}>{typeof v === 'number' ? v.toLocaleString('vi-VN', { maximumFractionDigits: 6 }) : v ?? ''}</td>; })}</tr>)}</tbody></table>{rows.length > max && <p className="small soft" style={{ padding: 10 }}>Đang hiện {max} trên {rows.length.toLocaleString('vi-VN')} dòng. File tải về có đủ.</p>}</div>;
/** Nhớ thiết lập trên máy này */
export function useRemember<T>(key: string, init: T): [T, (v: T) => void] {
  const [v, set] = useState<T>(init); useEffect(() => { try { const s = localStorage.getItem(`wt:${key}`); if (s) set({ ...init, ...JSON.parse(s) }); } catch {} }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return [v, useCallback((x: T) => { set(x); try { localStorage.setItem(`wt:${key}`, JSON.stringify(x)); } catch {} }, [key])];
}
export { size, extOf };
