'use client';
/**
 * Mở file Word thành các trang giấy để xem và in.
 * docx-preview lo vẽ chữ, bảng, ảnh. Ở đây lo những gì nó bỏ qua: ngắt trang đúng chỗ Word đã ngắt,
 * chia trang khi chữ dài hơn một tờ, số trang ở đầu và chân trang, lặp dòng tiêu đề của bảng.
 */
import type JSZip from 'jszip';

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
/** Ký hiệu thay cho trường số trang, tổng số trang, số trang của phần */
const PG = '\uE000P\uE001', NP = '\uE000N\uE001', SP = '\uE000S\uE001';
/** Dấu gài vào file trước khi vẽ: chỗ Word đã ngắt trang, đoạn đi liền đoạn sau, dòng tiêu đề bảng, dòng không được cắt đôi */
const M = { cut: 'wt-ngat', next: 'wt-lien', head: 'wt-tieude', whole: 'wt-nguyen' };

const kids = (e: Element | Document, n: string) => [...e.getElementsByTagNameNS(W, n)];
const child = (e: Element | null | undefined, n: string) => [...(e?.children ?? [])].find((c) => c.localName === n && c.namespaceURI === W) ?? null;
const val = (e: Element | null, a = 'val') => e?.getAttributeNS(W, a) ?? null;
const yes = (e: Element | null) => !!e && !/^(0|false|off)$/.test(val(e) ?? '1');

type Sec = { title: boolean; start: number | null; fmt: string };
type Group = { sec: number; first: boolean };
type Plan = { groups: Group[]; secs: Sec[]; evenOdd: boolean; saved: boolean };

/** Đổi trường PAGE, NUMPAGES thành ký hiệu riêng, vì docx-preview bỏ qua nên chân trang chỉ còn chữ "Trang" */
function markFields(doc: Document) {
  const sign = (s: string) => (/^\s*PAGE\b/i.test(s) ? PG : /^\s*NUMPAGES\b/i.test(s) ? NP : /^\s*SECTIONPAGES\b/i.test(s) ? SP : '');
  const mk = (t: string) => { const x = doc.createElementNS(W, 'w:t'); x.textContent = t; return x; };
  for (const f of kids(doc, 'fldSimple')) {
    const s = sign(val(f, 'instr') ?? ''); if (!s) continue;
    const r = kids(f, 'r')[0] ?? doc.createElementNS(W, 'w:r'); kids(f, 't').forEach((t) => t.remove()); r.append(mk(s)); f.before(r); f.remove();
  }
  for (const p of kids(doc, 'p')) {
    let on = false, code = '', first: Element | null = null, shown = false, drop: Element[] = [];
    for (const r of kids(p, 'r')) for (const c of [...r.children]) {
      const k = c.localName, ty = k === 'fldChar' ? val(c, 'fldCharType') : '';
      if (ty === 'begin') { on = true; code = ''; first = r; shown = false; drop = [c]; }
      else if (on && k === 'instrText') { code += c.textContent; drop.push(c); }
      else if (on && ty === 'separate') { shown = true; drop.push(c); }
      else if (on && ty === 'end') { on = false; const s = sign(code); if (s) { drop.push(c); drop.forEach((x) => x.remove()); first!.append(mk(s)); } }
      else if (on && shown && k === 't') drop.push(c);
    }
  }
}

/** Các style có bật một thuộc tính đoạn, tính cả style được thừa kế */
function stylesWith(styles: Document | null, prop: string) {
  const all = new Map(styles ? kids(styles, 'style').map((s) => [val(s, 'styleId') ?? '', s]) : []), out = new Set<string>();
  const get = (id: string, deep = 0): boolean => {
    const s = all.get(id); if (!s || deep > 12) return false;
    const p = child(child(s, 'pPr'), prop); if (p) return yes(p);
    const b = val(child(s, 'basedOn')); return !!b && get(b, deep + 1);
  };
  for (const id of all.keys()) if (get(id)) out.add(id);
  return out;
}

/** Chuẩn hoá mọi kiểu ngắt trang về một dạng, gài dấu ở chỗ Word đã ngắt giữa đoạn hay giữa bảng */
function markBreaks(doc: Document, styles: Document | null, settings: string): Plan {
  const mk = (n: string) => doc.createElementNS(W, `w:${n}`);
  const mark = (name: string) => { const b = mk('bookmarkStart'); b.setAttributeNS(W, 'w:id', '99999'); b.setAttributeNS(W, 'w:name', name); return b; };
  const pageBreak = () => { const r = mk('r'), b = mk('br'); b.setAttributeNS(W, 'w:type', 'page'); r.append(b); return r; };
  const pbb = stylesWith(styles, 'pageBreakBefore'), knx = stylesWith(styles, 'keepNext'); if (styles) kids(styles, 'pageBreakBefore').forEach((x) => x.remove());
  const flat = (e: Element): Element[] => [...e.children].flatMap((c) => (c.localName === 'sdt' ? flat(child(c, 'sdtContent') ?? c) : [c]));
  const top = flat(kids(doc, 'body')[0]), sps = top.flatMap((c) => { const s = c.localName === 'sectPr' ? c : c.localName === 'p' ? child(child(c, 'pPr'), 'sectPr') : null; return s ? [s] : []; });
  const secs = sps.map((s) => { const n = child(s, 'pgNumType'), st = val(n, 'start'); return { title: yes(child(s, 'titlePg')), start: st === null ? null : +st, fmt: val(n, 'fmt') ?? 'decimal' }; });
  const groups: Group[] = [{ sec: 0, first: true }]; let sec = 0, fresh = true, saved = false;
  const open = (first = false) => { groups.push({ sec, first }); fresh = true; };
  /** Thay dấu ngắt của Word bằng dấu của mình, đặt ngay dưới đoạn văn */
  const plant = (l: Element) => {
    const r = l.parentElement!, before = [...r.children].slice(0, [...r.children].indexOf(l)).some((c) => c.localName !== 'rPr'); let at: Element = r;
    if (before && r.parentElement?.localName === 'p') {
      const b = r.cloneNode(false) as Element, pr = child(r, 'rPr'); if (pr) b.append(pr.cloneNode(true));
      for (let n = l.nextSibling; n;) { const x: ChildNode | null = n.nextSibling; b.append(n); n = x; }
      r.after(b); at = b;
    } else while (at.parentElement && at.parentElement.localName !== 'p') at = at.parentElement;
    l.remove(); at.before(mark(M.cut));
  };
  for (const el of top) {
    if (el.localName === 'tbl') {
      const rows = [...el.children].filter((c) => c.localName === 'tr'), old = kids(el, 'lastRenderedPageBreak'); if (old.length) saved = true;
      for (const l of old) if (fresh && rows[0]?.contains(l)) l.remove(); else plant(l);
      for (const r of rows) { const p = kids(r, 'p')[0], pr = child(r, 'trPr'); if (!p) continue; if (yes(child(pr, 'tblHeader'))) p.append(mark(M.head)); if (yes(child(pr, 'cantSplit'))) p.append(mark(M.whole)); }
      fresh = false; continue;
    }
    if (el.localName !== 'p') continue;
    let pr = child(el, 'pPr'); const style = val(child(pr, 'pStyle')) ?? '', own = child(pr, 'pageBreakBefore'), kn = child(pr, 'keepNext');
    let before = own ? yes(own) : pbb.has(style); own?.remove(); if (kn ? yes(kn) : knx.has(style)) el.append(mark(M.next));
    // L: chỗ Word đã ngắt trang, B: ngắt trang do người soạn đặt, x: thứ nhìn thấy được
    const ev: [string, Element][] = [];
    for (const e of kids(el, '*')) {
      if (pr?.contains(e)) continue; const k = e.localName;
      if (k === 'lastRenderedPageBreak') ev.push(['L', e]); else if (k === 'br' && val(e, 'type') === 'page') ev.push(['B', e]); else if ((k === 't' && e.textContent) || /^(drawing|pict|object|sym|tab|br|cr|footnoteReference)$/.test(k)) ev.push(['x', e]);
    }
    if (ev.some(([k]) => k === 'L')) saved = true;
    while (ev[0]?.[0] === 'L') { ev.shift()![1].remove(); before = true; }
    if (before && !fresh) { if (!pr) { pr = mk('pPr'); el.prepend(pr); } pr.append(mk('pageBreakBefore')); open(); }
    let cut = false; fresh = false;
    for (const [k, e] of ev) {
      if (k === 'x') fresh = false; else if (k === 'L') { if (fresh) e.remove(); else plant(e); } else if (!cut) { cut = true; open(); }
    }
    const sp = child(pr, 'sectPr'); if (!sp) continue;
    sec++; if (/^(continuous|nextColumn)$/.test(val(child(sps[sec], 'type')) ?? 'nextPage')) continue;
    if (cut) { const q = mk('p'), qr = mk('pPr'); qr.append(sp); q.append(qr, pageBreak()); el.after(q); } else el.append(pageBreak());
    open(true);
  }
  return { groups, secs, evenOdd: /<w:evenAndOddHeaders(?![^>]*w:val="(0|false|off)")/.test(settings), saved };
}

async function prepare(f: Blob): Promise<{ blob: Blob; plan: Plan; probe: Blob | null }> {
  const Z = (await import('jszip')).default, z: JSZip = await Z.loadAsync(await f.arrayBuffer());
  const read = async (n: string) => { const s = await z.file(n)?.async('string'); if (!s) return null; const d = new DOMParser().parseFromString(s, 'application/xml'); return d.getElementsByTagName('parsererror').length ? null : d; };
  const write = (n: string, d: Document) => z.file(n, new XMLSerializer().serializeToString(d)), pack = () => z.generateAsync({ type: 'blob' });
  for (const n of Object.keys(z.files).filter((x) => /^word\/(header|footer)\d*\.xml$/.test(x))) { const d = await read(n); if (d) { markFields(d); write(n, d); } }
  const doc = await read('word/document.xml'), styles = await read('word/styles.xml'); if (!doc) throw new Error('File Word này bị hỏng phần nội dung, không mở được.');
  markFields(doc); const plan = markBreaks(doc, styles, (await z.file('word/settings.xml')?.async('string')) ?? ''); write('word/document.xml', doc); if (styles) write('word/styles.xml', styles);
  const blob = await pack(); if (!plan.evenOdd && !plan.secs.some((s) => s.title)) return { blob, plan, probe: null };
  // Bản thăm dò: mỗi phần ba trang trống, để lấy sẵn đầu trang và chân trang của trang đầu, trang chẵn, trang lẻ
  const sps = kids(doc, 'sectPr').filter((s) => !s.parentElement?.closest('sectPrChange')), mk = (n: string) => doc.createElementNS(W, `w:${n}`);
  const page = (sp?: Element) => { const p = mk('p'), r = mk('r'), b = mk('br'); b.setAttributeNS(W, 'w:type', 'page'); r.append(b); if (sp) { const q = mk('pPr'); q.append(sp); p.append(q); } p.append(r); return p; };
  kids(doc, 'body')[0].replaceChildren(...sps.flatMap((s, i) => (i === sps.length - 1 ? [page(), page(), mk('p'), s] : [page(), page(), page(s)]))); write('word/document.xml', doc);
  return { blob, plan, probe: await pack() };
}

/** Cắt theo dấu đã gài, hoặc cắt ở chỗ hết giấy */
type By = { mark: Element } | { past: (r: DOMRect) => boolean };
const isText = (e: Element) => /^(P|H\d|LI)$/.test(e.tagName), D = (e: Node) => e.ownerDocument!;
const cutMark = (e: Element) => e.querySelector(`[id="${M.cut}"]`);
const hasBefore = (root: Element, m: Element) => { const g = D(root).createRange(); g.setStart(root, 0); g.setEndBefore(m); const c = g.cloneContents(); return !!c.textContent?.trim() || !!c.querySelector('img,svg'); };

/** Nửa sau của đoạn bị cắt: giữ lề, bỏ số thứ tự và thụt đầu dòng */
function tailOf(p: HTMLElement, from: Range): HTMLElement {
  const st = getComputedStyle(p), c = p.cloneNode(false) as HTMLElement, keep = { marginLeft: st.marginLeft, paddingLeft: st.paddingLeft, textIndent: '0', marginTop: '0' };
  from.setEndAfter(p.lastChild!); c.append(from.extractContents()); [...c.classList].filter((x) => /-num-/.test(x)).forEach((x) => c.classList.remove(x)); Object.assign(c.style, keep);
  if (st.textAlign === 'justify') p.style.textAlignLast = 'justify'; p.style.marginBottom = '0'; return c;
}
/** Cắt đoạn văn ở dòng đầu tiên không còn chỗ, giữ ít nhất hai dòng ở mỗi bên như Word */
function cutText(p: HTMLElement, past: (r: DOMRect) => boolean): HTMLElement | null {
  const g = D(p).createRange(), rows: { l: number; r: number; b: number; h: number; past: boolean }[] = [], lh = parseFloat(getComputedStyle(p).lineHeight) || 0; g.selectNodeContents(p);
  for (const r of g.getClientRects()) {
    if (r.height < 2) continue; const q = rows.at(-1), out = past(new DOMRect(r.left, r.top, r.width, r.height + Math.max(0, (lh - r.height) / 2)));
    if (q && Math.abs(q.b - r.bottom) < Math.max(q.h, r.height) * 0.5 && r.left >= q.l - 2) { q.r = Math.max(q.r, r.right); q.b = Math.max(q.b, r.bottom); q.h = Math.max(q.h, r.height); q.past ||= out; } else rows.push({ l: r.left, r: r.right, b: r.bottom, h: r.height, past: out });
  }
  let fit = rows.findIndex((r) => r.past); if (fit < 0) return null; if (rows.length - fit < 2) fit = rows.length - 2; if (fit < 2) return null;
  const line = (r: DOMRect) => rows.findIndex((q) => Math.abs(q.b - r.bottom) < q.h * 0.6 && r.left >= q.l - 3 && r.left <= q.r + 3), w = D(p).createTreeWalker(p, NodeFilter.SHOW_TEXT); let t: Text | null;
  while ((t = w.nextNode() as Text | null)) {
    const L = t.data.length, low = (i: number) => { for (let j = i; j < L; j++) { g.setStart(t!, j); g.setEnd(t!, j + 1); const r = g.getBoundingClientRect(); if (r.height > 0) return line(r) >= fit; } return null; };
    let end = L - 1; while (end >= 0 && low(end) === null) end--; if (end < 0 || !low(end)) continue;
    let a = 0, b = end; while (a < b) { const m = (a + b) >> 1; if (low(m)) b = m; else a = m + 1; }
    g.setStart(t, a); return tailOf(p, g);
  }
  return null;
}

const rowsOf = (t: HTMLElement) => [...(t as HTMLTableElement).rows].filter((r) => r.closest('table') === t);
const colOf = (c: HTMLTableCellElement) => { let n = 0; for (let x = c.previousElementSibling as HTMLTableCellElement | null; x; x = x.previousElementSibling as HTMLTableCellElement | null) n += x.colSpan; return n; };
/** Giữ nguyên bề rộng cột khi bảng bị chia, để hai nửa thẳng cột với nhau */
function freeze(t: HTMLElement) {
  if (t.dataset.fix) return; t.dataset.fix = '1'; const w: number[] = [], rows = rowsOf(t), wide = t.offsetWidth;
  for (const r of rows) for (const c of r.cells) if (c.colSpan === 1 && c.style.display !== 'none') w[colOf(c)] ??= c.getBoundingClientRect().width;
  const n = Math.max(...rows.map((r) => [...r.cells].reduce((a, c) => a + c.colSpan, 0))); for (let i = 0; i < n; i++) if (!w[i]) return;
  t.querySelector(':scope > colgroup')?.remove(); const g = D(t).createElement('colgroup'); g.append(...w.map((x) => { const c = D(t).createElement('col'); c.style.width = `${x}px`; return c; }));
  t.prepend(g); t.style.width = `${wide}px`; t.style.tableLayout = 'fixed';
}
/** Lấy ra phần của một ô nằm sau chỗ cắt */
function cutCell(c: HTMLElement, by: By): Element[] {
  const ch = [...c.children] as HTMLElement[], m = 'mark' in by ? cutMark(c) : null; if ('mark' in by && !m) return [];
  const b: By = m ? { mark: m } : by, i = 'mark' in b ? ch.findIndex((x) => x.contains(b.mark)) : ch.findIndex((x) => b.past(x.getBoundingClientRect())); if (i < 0) return [];
  const rest = split(ch[i], b); m?.remove(); return rest ? [rest, ...ch.slice(i + 1)] : ch.slice(i);
}
/** Dòng chữ đầu tiên trong ô còn chỗ trên trang này không */
function starts(c: HTMLElement, past: (r: DOMRect) => boolean) {
  const w = D(c).createTreeWalker(c, NodeFilter.SHOW_TEXT), g = D(c).createRange(); let t: Text | null;
  while ((t = w.nextNode() as Text | null)) if (t.data.trim()) { g.selectNodeContents(t); const r = g.getClientRects()[0]; return !r || !past(r); }
  const im = c.querySelector('img,svg'); return !im || !past(im.getBoundingClientRect());
}
function cutTable(t: HTMLElement, by: By, force: boolean): HTMLElement | null {
  freeze(t); const rows = rowsOf(t); let i = 'mark' in by ? rows.findIndex((r) => [...r.cells].some((c) => c.rowSpan === 1 && cutMark(c))) : rows.findIndex((r) => by.past(r.getBoundingClientRect()));
  if (i < 0 && 'mark' in by) i = rows.findIndex((r) => r.contains(by.mark)); if (i < 0) return null;
  const row = rows[i], cells = [...row.cells].filter((c) => c.style.display !== 'none'), body = rows.findIndex((r) => !r.dataset.head), H = Math.max(0, body); let halve: boolean, half: HTMLTableRowElement | null = null;
  if ('mark' in by) { const own = cells.filter(cutMark); halve = own.some((c) => hasBefore(c, cutMark(c)!)); if (!halve) own.forEach((c) => cutMark(c)!.remove()); }
  else halve = force || (!row.dataset.whole && cells.every((c) => starts(c, by.past)));
  if (halve) {
    const parts = new Map(cells.map((c) => [c, cutCell(c, by)]));
    if ([...parts.values()].some((p) => p.length)) { half = row.cloneNode(false) as HTMLTableRowElement; for (const c of row.cells) { const d = c.cloneNode(false) as HTMLTableCellElement; d.append(...(parts.get(c) ?? [])); half.append(d); } cells.forEach((c) => { c.rowSpan = 1; }); half.style.height = ''; }
  }
  if (!half && i <= H) return null;
  const next = half ? [half, ...rows.slice(i + 1)] : rows.slice(i);
  // Ô gộp dọc chạy qua chỗ cắt: cắt đôi, nửa dưới hiện lại ở trang sau
  rows.slice(0, i).forEach((r, ri) => {
    for (const c of r.cells) {
      if (c.style.display === 'none' || ri + c.rowSpan - 1 < i) continue; const k = c.rowSpan, h = [...next[0].cells].find((x) => colOf(x) === colOf(c)), more = cutCell(c, by);
      c.rowSpan = i - ri + (half ? 1 : 0); if (!h) continue; h.style.display = ''; h.rowSpan = k - (i - ri); if (more.length) h.replaceChildren(...more);
    }
  });
  const c = t.cloneNode(false) as HTMLElement, cg = t.querySelector(':scope > colgroup'), tb = D(t).createElement('tbody'); if (cg) c.append(cg.cloneNode(true));
  tb.append(...rows.slice(0, H).map((r) => r.cloneNode(true)), ...next); c.append(tb); return c;
}
/** Tách phần nằm sau chỗ cắt ra một phần tử mới. Trả null khi phải chuyển nguyên khối sang trang sau */
function split(el: HTMLElement, by: By, force = false): HTMLElement | null {
  if (el.tagName === 'TABLE') return cutTable(el, by, force);
  if (isText(el)) {
    if ('past' in by) return el.querySelector('img,svg') ? null : cutText(el, by.past);
    if (!el.contains(by.mark) || !hasBefore(el, by.mark)) return null; const g = D(el).createRange(); g.setStartAfter(by.mark); return tailOf(el, g);
  }
  const ch = [...el.children] as HTMLElement[], i = 'mark' in by ? ch.findIndex((x) => x.contains(by.mark)) : ch.findIndex((x) => by.past(x.getBoundingClientRect())); if (i < 0) return null;
  const rest = split(ch[i], by, force && !i); let from = rest ? i + 1 : i; if (!rest && 'past' in by) { let k = i; while (k > 0 && ch[k - 1].dataset.lien) k--; if (k > 0) from = k; } if (!rest && !from) return null;
  const c = el.cloneNode(false) as HTMLElement; if (rest) c.append(rest); c.append(...ch.slice(from)); return c;
}

const px = (s: string) => parseFloat(s) || 0;
const arts = (s: HTMLElement) => [...s.querySelectorAll<HTMLElement>(':scope > article')];
const paper = (s: HTMLElement) => px(getComputedStyle(s).minHeight);
const tall = (s: HTMLElement) => paper(s) > 0 && s.offsetHeight > paper(s) + 1.5;
/** Mép dưới của vùng chữ, tính theo toạ độ màn hình */
function floor(s: HTMLElement) { const c = getComputedStyle(s), f = s.querySelector<HTMLElement>(':scope > footer'); return s.getBoundingClientRect().top + px(c.minHeight) - px(c.paddingBottom) - (f ? f.offsetHeight + px(getComputedStyle(f).marginBottom) : 0); }
const columns = (a: HTMLElement) => +getComputedStyle(a).columnCount || 1;
/** Phần chia cột: đổ đầy cột trái rồi mới sang cột phải, như Word */
function pour(s: HTMLElement, a: HTMLElement) { Object.assign(a.style, { columnFill: 'auto', height: `${Math.max(40, floor(s) - a.getBoundingClientRect().top)}px` }); }

type Ends = { head: Element | null; foot: Element | null };
function cutPage(s: HTMLElement, mark: Element | null, ends?: Ends): HTMLElement | null {
  const A = arts(s); let k: number, by: By;
  if (mark) { k = A.findIndex((a) => a.contains(mark)); by = { mark }; }
  else {
    const y = floor(s); k = A.findIndex((a) => a.getBoundingClientRect().bottom > y + 0.5 || a.scrollWidth > a.clientWidth + 2); const a = A[k]; if (!a) return null;
    if (columns(a) > 1) { pour(s, a); const x = a.getBoundingClientRect().right; by = { past: (q) => q.left > x - 2 }; } else by = { past: (q) => q.bottom > y + 0.5 };
  }
  if (k < 0) return null; const rest = split(A[k], by) ?? (k ? null : split(A[k], by, true)); if (!rest && !k) return null;
  const n = s.cloneNode(false) as HTMLElement, h = ends?.head ?? s.querySelector(':scope > header'), f = ends?.foot ?? s.querySelector(':scope > footer');
  if (h) n.append(h.cloneNode(true)); if (rest) n.append(rest); n.append(...A.slice(rest ? k + 1 : k)); s.querySelectorAll(':scope > ol').forEach((o) => n.append(o)); if (f) n.append(f.cloneNode(true)); s.after(n); return n;
}
/** Thu chữ lại một chút cho vừa tờ giấy */
function shrink(s: HTMLElement, min: number) {
  for (let z = 0.99; z >= min; z -= z > 0.9 ? 0.01 : 0.03) { arts(s).forEach((a) => { a.style.zoom = z.toFixed(2); }); if (!tall(s)) return true; }
  arts(s).forEach((a) => { a.style.zoom = ''; }); return false;
}

const roman = (n: number) => { let s = ''; for (const [v, r] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']] as const) while (n >= v) { s += r; n -= v; } return s; };
const show = (n: number, f: string) => (f === 'lowerRoman' ? roman(n).toLowerCase() : f === 'upperRoman' ? roman(n) : /Letter$/.test(f) ? String.fromCharCode((f === 'lowerLetter' ? 97 : 65) + ((n - 1) % 26)).repeat(Math.ceil(n / 26)) : f === 'numberInDash' ? `- ${n} -` : String(n));

function paginate(host: HTMLElement, plan: Plan, ends: Record<string, Ends>[] | null): number {
  for (const [k, id, sel] of [['lien', M.next, 'p'], ['head', M.head, 'tr'], ['whole', M.whole, 'tr']]) host.querySelectorAll(`[id="${id}"]`).forEach((x) => { const e = x.closest<HTMLElement>(sel); if (e) e.dataset[k] = '1'; x.remove(); });
  const start = [...host.querySelectorAll<HTMLElement>('section.dx')], same = start.length === plan.groups.length, pages: { s: HTMLElement; sec: number; first: boolean }[] = [];
  start.forEach((s0, i) => {
    const g = same ? plan.groups[i] : { sec: 0, first: false }, E = ends?.[g.sec]?.default, mine: HTMLElement[] = [s0];
    for (let m: Element | null; (m = mine.at(-1)!.querySelector(`article [id="${M.cut}"]`));) { const n = cutPage(mine.at(-1)!, m, E); m.remove(); if (n) mine.push(n); }
    for (let j = 0; j < mine.length && j < 900; j++) {
      const s = mine[j], last = arts(s).at(-1); if (last && columns(last) > 1) pour(s, last); else if (tall(s) && last?.lastElementChild) (last.lastElementChild as HTMLElement).style.marginBottom = '0';
      if (!tall(s) && !(last && columns(last) > 1 && last.scrollWidth > last.clientWidth + 2)) continue;
      // File đã được Word chia trang mà lệch vài dòng do khác font: thu nhẹ cho vừa, không đẩy sang tờ mới
      if (plan.saved && s.offsetHeight / paper(s) < 1.12 && shrink(s, 0.92)) continue;
      const n = cutPage(s, null, E); if (n) mine.splice(j + 1, 0, n); if (tall(s)) shrink(s, 0.3);
    }
    mine.forEach((s, j) => pages.push({ s, sec: g.sec, first: g.first && !j }));
  });
  let no = 0; const count: number[] = []; pages.forEach((p) => { count[p.sec] = (count[p.sec] ?? 0) + 1; });
  pages.forEach(({ s, sec, first }, i) => {
    const q = plan.secs[sec]; no = first && q?.start != null ? q.start : no + 1; s.style.height = getComputedStyle(s).minHeight;
    if (plan.evenOdd && same && !(first && q?.title)) { const e = ends?.[sec]?.[i % 2 ? 'even' : 'default']; s.querySelectorAll(':scope > header, :scope > footer').forEach((x) => x.remove()); if (e?.head) s.prepend(e.head.cloneNode(true)); if (e?.foot) s.append(e.foot.cloneNode(true)); }
    const w = D(s).createTreeWalker(s, NodeFilter.SHOW_TEXT); let t: Text | null; while ((t = w.nextNode() as Text | null)) if (t.data.includes('\uE000')) t.data = t.data.replaceAll(PG, show(no, q?.fmt ?? 'decimal')).replaceAll(NP, String(pages.length)).replaceAll(SP, String(count[sec]));
  });
  return pages.length;
}

/** Máy không có Times New Roman (điện thoại Android) thì dùng Tinos, chữ rộng bằng nhau nên không xô dòng */
const FONTS = ([['', 'PSMT', 400, 'normal'], [' Bold', 'PS-BoldMT', 700, 'normal'], [' Italic', 'PS-ItalicMT', 400, 'italic'], [' Bold Italic', 'PS-BoldItalicMT', 700, 'italic']] as const).map(([n, ps, w, st]) => `@font-face{font-family:'Times New Roman';font-weight:${w};font-style:${st};src:local('Times New Roman${n}'),local('TimesNewRoman${ps}'),url(/fonts/Tinos-${w === 700 ? 'Bold' : 'Regular'}.ttf)}`).join('');
/** renderAltChunks phải tắt: file Word có thể nhúng cả một trang HTML, thư viện sẽ mở nó ngay trong web này */
const OPT = { className: 'dx', renderAltChunks: false, inWrapper: true, breakPages: true, ignoreLastRenderedPageBreak: false, experimental: true, useBase64URL: true, renderHeaders: true, renderFooters: true, renderFootnotes: true };

/** File là của người lạ: đường dẫn chỉ giữ loại vô hại, và không để bấm nhầm làm mất trang đang xem */
const safeLinks = (e: HTMLElement | null) => e?.querySelectorAll('a').forEach((a) => { const u = a.getAttribute('href') ?? ''; if (!/^(https?:|mailto:|tel:|#)/i.test(u)) a.removeAttribute('href'); else if (u[0] !== '#') { a.target = '_blank'; a.rel = 'noopener noreferrer'; } });
/** Khung riêng để vẽ file Word, không ăn theo kiểu chữ của web nên xem sao in ra vậy */
export function sheetIn(frame: HTMLIFrameElement): HTMLElement {
  const d = frame.contentDocument!, old = d.getElementById('giay'); if (old) return old;
  d.open(); d.write('<!doctype html><html lang="vi"><head><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;color:#000;background:gray;-webkit-text-size-adjust:100%}</style></head><body><div id="giay"></div></body></html>'); d.close(); return d.getElementById('giay')!;
}
/** Vẽ file Word vào khung, trả về số trang. Trả 0 nếu giữa chừng người dùng đã mở file khác. */
export async function openWord(f: Blob, sheet: HTMLElement, alive = () => true): Promise<number> {
  const { renderAsync } = await import('docx-preview'), { blob, plan, probe } = await prepare(f), doc = sheet.ownerDocument, side = () => { const e = doc.createElement('div'); e.style.cssText = `position:absolute;left:-30000px;top:0;width:${Math.max(1000, sheet.clientWidth)}px;visibility:hidden`; doc.body.append(e); return e; };
  const host = side(), trial = probe ? side() : null; let ends: Record<string, Ends>[] | null = null, n = 0;
  try {
    await renderAsync(blob, host, undefined, OPT); if (trial) await renderAsync(probe, trial, undefined, OPT).catch(() => {}); safeLinks(host); safeLinks(trial);
    const css = doc.createElement('style'); css.textContent = FONTS; host.prepend(css); await Promise.all(['400 16px "Times New Roman"', '700 16px "Times New Roman"'].map((x) => doc.fonts?.load(x).catch(() => {})));
    // docx-preview căn lại các điểm dừng tab sau nửa giây
    if (host.querySelector('.dx-tab-stop') || trial?.querySelector('.dx-tab-stop')) await new Promise((r) => setTimeout(r, 560));
    if (trial) {
      const l = [...trial.querySelectorAll('section.dx')];
      if (l.length === plan.secs.length * 3) ends = plan.secs.map((s, j) => Object.fromEntries([0, 1, 2].map((k) => { const e = l[j * 3 + k]; return [s.title && !k ? 'first' : plan.evenOdd && (j * 3 + k) % 2 ? 'even' : 'default', { head: e.querySelector(':scope > header'), foot: e.querySelector(':scope > footer') }]; })));
    }
    void host.offsetHeight; await doc.fonts?.ready; await Promise.all([...host.querySelectorAll('img')].map((i) => i.decode().catch(() => {}))); if (!alive()) return 0;
    n = paginate(host, plan, ends); if (!n) throw new Error('File Word này không có nội dung nào để xem.');
    const wide = Math.max(1, ...[...host.querySelectorAll<HTMLElement>('section.dx')].map((s) => s.offsetWidth)), wrap = host.querySelector<HTMLElement>('.dx-wrapper'), room = sheet.clientWidth; host.removeAttribute('style'); sheet.replaceChildren(host);
    // Màn hình hẹp: thu cả trang cho vừa bề ngang
    if (wrap && room && wide + 60 > room) { wrap.style.padding = '10px 8px 0'; wrap.style.zoom = String(Math.max(0.3, Math.min(1, room / (wide + 16)))); }
    return n;
  } finally { trial?.remove(); if (host.parentElement !== sheet) host.remove(); }
}
/** Kiểu in: mỗi trang Word là một tờ, giữ đúng khổ và chiều giấy của từng phần */
export function wordPrint(sheet: HTMLElement): { html: string; css: string } {
  const c = sheet.cloneNode(true) as HTMLElement, sizes: string[] = []; c.querySelector('.dx-wrapper')?.removeAttribute('style');
  c.querySelectorAll<HTMLElement>('section.dx').forEach((s) => { const k = `${s.style.width || '595.3pt'} ${s.style.minHeight || '841.9pt'}`; let i = sizes.indexOf(k); if (i < 0) i = sizes.push(k) - 1; s.style.setProperty('page', `kho${i}`); });
  return { html: c.innerHTML, css: `@page{margin:0;size:${sizes[0] ?? 'A4'}}${sizes.map((s, i) => `@page kho${i}{size:${s};margin:0}`).join('')}.dx-wrapper{background:none!important;padding:0!important;display:block!important}.dx-wrapper>section.dx{box-shadow:none!important;margin:0!important;break-after:page;overflow:hidden}.dx-wrapper>section.dx:last-of-type{break-after:auto}` };
}
