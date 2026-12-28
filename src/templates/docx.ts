import type { Out } from './fill';
import { runs } from './fill';
/** Dựng file Word theo thể thức văn bản: A4, lề trái 3 cm, Times New Roman 13 */
export async function toDocx(doc: Out[], title: string): Promise<Blob> {
  const D = await import('docx'), { AlignmentType: A, BorderStyle, Document, Footer, Packer, PageNumber, Paragraph, Table, TableCell, TableLayoutType, TableRow, TabStopType, TextRun, VerticalAlign, WidthType } = D;
  const W = 9354, none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, nb = { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none }, line = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
  type R = { b?: boolean; i?: boolean; s?: number; u?: boolean };
  const rt = (t: string, o: R = {}) => runs(t).map((r) => new TextRun({ text: r.t, bold: o.b || r.b, italics: o.i, size: o.s ?? 26 }));
  const para = (t: string, o: R & { al?: (typeof A)[keyof typeof A]; ind?: number; a?: number; bf?: number; keep?: boolean } = {}) => new Paragraph({ children: rt(t, o), alignment: o.al, spacing: { after: o.a ?? 100, before: o.bf ?? 0, line: 300 }, indent: o.ind ? { firstLine: o.ind } : undefined, keepNext: o.keep });
  const rule = (w: number) => new Paragraph({ children: [new TextRun({ text: '_'.repeat(w), size: 14 })], alignment: A.CENTER, spacing: { after: 120, before: 0, line: 160 } });
  const cell = (c: InstanceType<typeof Paragraph>[], w: number) => new TableCell({ children: c, width: { size: w, type: WidthType.DXA }, borders: nb, margins: { left: 60, right: 60 } });
  const grid = (cells: InstanceType<typeof TableCell>[], w: number[]) => new Table({ rows: [new TableRow({ children: cells, cantSplit: true })], width: { size: W, type: WidthType.DXA }, columnWidths: w, layout: TableLayoutType.FIXED, borders: nb });
  const kids: (InstanceType<typeof Paragraph> | InstanceType<typeof Table>)[] = [];
  const QH = () => [para('CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM', { b: true, s: 25, al: A.CENTER, a: 0 }), para('Độc lập - Tự do - Hạnh phúc', { b: true, s: 27, al: A.CENTER, a: 0 }), rule(34)];
  /** Đoạn cuối đi cùng khối chữ ký, để chữ ký không đứng một mình sang trang mới */
  const last = (i: number) => doc[i + 1]?.k === 'sign' || (doc[i + 2]?.k === 'sign' && doc[i + 1]?.k === 'p');
  for (const [at, b] of doc.entries()) {
    if (b.k === 'qh') kids.push(...QH());
    else if (b.k === 'cq') { const w = [4000, 5354]; kids.push(grid([cell([para(b.org, { b: true, s: 25, al: A.CENTER, a: 0 }), rule(14), ...(b.so ? [para(b.so, { al: A.CENTER, a: 40 })] : []), ...(b.vv ? [para(b.vv, { s: 24, al: A.CENTER, a: 60 })] : [])], w[0]), cell([...QH(), para(b.place, { i: true, al: A.CENTER, a: 60 })], w[1])], w)); }
    else if (b.k === 'h') { kids.push(para(b.t, { b: true, s: 30, al: A.CENTER, bf: 240, a: b.sub ? 20 : 200, keep: true })); if (b.sub) kids.push(para(b.sub, { b: true, al: A.CENTER, a: 200 })); }
    else if (b.k === 'p') kids.push(para(b.t, { b: b.b, i: b.i, al: b.al === 'c' ? A.CENTER : b.al === 'r' ? A.RIGHT : b.b ? A.LEFT : A.JUSTIFIED, ind: b.in ? 567 : undefined, keep: b.b || last(at), bf: b.b || b.al ? 80 : 0 }));
    else if (b.k === 'li') kids.push(new Paragraph({ children: rt(`-\t${b.t}`), keepNext: last(at), alignment: A.JUSTIFIED, spacing: { after: 80, line: 300 }, indent: { left: 567, hanging: 283 }, tabStops: [{ type: TabStopType.LEFT, position: 567 }] }));
    else if (b.k === 'info') for (const [a, t] of b.rows) kids.push(new Paragraph({ children: [new TextRun({ text: `${a}:\t`, size: 26 }), ...rt(t)], spacing: { after: 70, line: 300 }, indent: { left: 2835, hanging: 2835 }, tabStops: [{ type: TabStopType.LEFT, position: 2835 }] }));
    else if (b.k === 'tb') { const cw = b.w.map((x) => Math.round((x / 100) * W)), bd = { top: line, bottom: line, left: line, right: line }, mk = (t: string, w: number, o: R & { al?: (typeof A)[keyof typeof A]; span?: number; h?: boolean }) => new TableCell({ children: [new Paragraph({ children: rt(t, { ...o, s: 25 }), alignment: o.al, spacing: { before: 50, after: 50 } })], width: { size: w, type: WidthType.DXA }, columnSpan: o.span, verticalAlign: VerticalAlign.CENTER, borders: bd, margins: { left: 80, right: 80 }, shading: o.h ? { fill: 'EDF0F5' } : undefined });
      kids.push(new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: cw, layout: TableLayoutType.FIXED, rows: [new TableRow({ tableHeader: true, cantSplit: true, children: b.head.map((h, i) => mk(h, cw[i], { b: true, al: A.CENTER, h: true })) }), ...b.rows.map((r) => { let at = 0; return new TableRow({ cantSplit: true, children: r.map((c) => { const n = c.span ?? 1, w = cw.slice(at, at + n).reduce((x, y) => x + y, 0); at += n; return mk(c.t, w, { b: c.b, al: c.r ? A.RIGHT : c.c ? A.CENTER : A.LEFT, span: n > 1 ? n : undefined }); }) }); })] }), new Paragraph({ children: [], spacing: { after: 60 } })); }
    else if (b.k === 'sign') { const n = b.cols.length, w = b.cols.map(() => Math.floor(W / n)); kids.push(new Paragraph({ children: [], keepNext: true, spacing: { after: 120 } }), grid(b.cols.map(([a, name, h], i) => cell(i === 0 && b.nn.length ? [para('Nơi nhận:', { b: true, i: true, s: 24, a: 0 }), ...b.nn.map((x) => para(x, { s: 22, a: 0 }))] : a ? [para(a, { b: true, al: A.CENTER, a: 0 }), para(h, { i: true, s: 24, al: A.CENTER, a: 0 }), ...[0, 1, 2].map(() => para('', { a: 60 })), para(name, { b: true, al: A.CENTER })] : [para('')], w[i])), w)); }
  }
  const pages = new Footer({ children: [new Paragraph({ alignment: A.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 22 })] })] });
  return Packer.toBlob(new Document({ creator: 'WoldTools', title, styles: { default: { document: { run: { font: 'Times New Roman', size: 26 } } } }, sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1701, right: 851, footer: 500 } } }, footers: { default: pages }, children: kids }] }));
}
