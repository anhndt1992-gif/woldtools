import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as D from 'docx';
import { DOMParser, XMLSerializer } from '@xmldom/xmldom';
import { docxText, listNo } from '@/lib/ooxml';
// Bản mammoth cho Node nhận buffer, bản cho trình duyệt nhận arrayBuffer
vi.mock('mammoth', async (goc) => { const m = (await goc()) as { default: { extractRawText: (o: { buffer: Buffer }) => unknown } }; return { extractRawText: (o: { arrayBuffer: ArrayBuffer }) => m.default.extractRawText({ buffer: Buffer.from(o.arrayBuffer) }) }; });
beforeAll(() => { Object.assign(globalThis, { DOMParser, XMLSerializer }); });
const { LevelFormat: F } = D, lv = (level: number, format: (typeof F)[keyof typeof F], text: string, start = 1) => ({ level, format, text, start });
const make = async (rows: [string, string?, number?, number?][]) => {
  const doc = new D.Document({ numbering: { config: [{ reference: 'dieu', levels: [lv(0, F.DECIMAL, 'Điều %1.'), lv(1, F.DECIMAL, '%1.%2.'), lv(2, F.LOWER_LETTER, '%3)')] }, { reference: 'cham', levels: [lv(0, F.BULLET, '\u2022')] }, { reference: 'la', levels: [lv(0, F.UPPER_ROMAN, '%1.', 3)] }] },
    sections: [{ children: rows.map(([t, reference, level = 0, instance = 0]) => new D.Paragraph({ text: t, ...(reference && { numbering: { reference, level, instance } }) })) }] });
  return new Blob([(await D.Packer.toBuffer(doc)) as unknown as BlobPart]);
};
describe('số tự động của Word', { timeout: 30000 }, () => {
  it('Điều, khoản, điểm đánh đúng và đếm lại khi sang điều mới', async () => {
    const f = await make([['HỢP ĐỒNG'], ['Phạm vi', 'dieu'], ['Bên A giao', 'dieu', 1], ['Đúng hạn', 'dieu', 2], ['Đủ số', 'dieu', 2], ['Bên B nhận', 'dieu', 1], ['Giá trị', 'dieu'], ['Tổng tiền', 'dieu', 1], ['Đã gồm thuế', 'dieu', 2], ['Hết']]);
    expect((await docxText(f, true)).split('\n')).toEqual(['HỢP ĐỒNG', 'Điều 1. Phạm vi', '1.1. Bên A giao', 'a) Đúng hạn', 'b) Đủ số', '1.2. Bên B nhận', 'Điều 2. Giá trị', '2.1. Tổng tiền', 'a) Đã gồm thuế', 'Hết']);
  });
  it('gạch đầu dòng, số La Mã, bắt đầu từ số khác 1', async () => { const f = await make([['Một', 'cham'], ['Hai', 'cham'], ['Chương', 'la'], ['Chương sau', 'la']]); expect((await docxText(f, true)).split('\n')).toEqual(['- Một', '- Hai', 'III. Chương', 'IV. Chương sau']); });
  it('so hai bản thì không kèm số', async () => { const f = await make([['Phạm vi', 'dieu']]); expect(await docxText(f)).toBe('Phạm vi'); });
  it('đổi số', () => { expect([1, 26, 27].map((n) => listNo(n, 'lowerLetter'))).toEqual(['a', 'z', 'aa']); expect(listNo(1994, 'upperRoman')).toBe('MCMXCIV'); expect(listNo(7, 'decimalZero')).toBe('07'); });
});
