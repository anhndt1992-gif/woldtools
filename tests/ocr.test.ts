import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fixOcr } from '../src/lib/ocrfix';
import { WORD } from '../src/templates/word';
import { TOOLS } from '../src/tools/registry';
describe('sửa dấu sau khi đọc chữ', () => {
  it.each([
    ['GIẦY ĐỀ NGHỊ THANH TOÁN', 'GIẤY ĐỀ NGHỊ THANH TOÁN'], ['GIÁY ĐÈ NGHỊ THANH TOÁN', 'GIẤY ĐỀ NGHỊ THANH TOÁN'], ['HỢP ĐÒNG LAO ĐỘNG', 'HỢP ĐỒNG LAO ĐỘNG'], ['HỢP ĐÓNG LAO ĐỘNG', 'HỢP ĐỒNG LAO ĐỘNG'],
    ['Bằng chữ: Bồn triệu năm trăm sáu mươi nghìn đồng', 'Bằng chữ: Bốn triệu năm trăm sáu mươi nghìn đồng'], ['Công ty Cồ phần Hoàng Long', 'Công ty Cổ phần Hoàng Long'], ['mua cồ phiếu', 'mua cổ phiếu'], ['qua chuyền khoản.', 'qua chuyển khoản.'],
    ['Email: hoa.nguyen(@Ø)minhphat.vn, web', 'Email: hoa.nguyen@minhphat.vn, web'], ['hoa.nguyen(©minhphat.vn', 'hoa.nguyen@minhphat.vn'],
  ])('%s', (a, b) => expect(fixOcr(a)).toBe(b));
  it.each(['Nguyễn Thị Hòa', 'chu kỳ thanh toán', 'đã có phiếu thu kèm theo', 'chưa có phiếu xuất kho', 'số lương tháng này', 'tại sân bay', 'đông y gia truyền', 'thu hái cà phê', 'bạn hàng lâu năm', 'văn phong trang trọng', 'Lê Thu Hà và Trần Thanh Hoá'])('không sửa bậy: %s', (s) => expect(fixOcr(s)).toBe(s));
  it('văn bản đúng thì giữ nguyên', () => {
    const all = [JSON.stringify(WORD), ...TOOLS.map((t) => `${t.name}. ${t.desc} ${t.how.join(' ')}`)], dir = join(__dirname, '../src'); const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : /\.tsx?$/.test(e.name) && e.name !== 'ocrfix.ts' ? [readFileSync(join(d, e.name), 'utf8')] : []));
    all.push(...walk(dir)); const bad: string[] = []; for (const s of all) { const a = s.normalize('NFC').match(/\p{L}+/gu) ?? [], b = fixOcr(s).match(/\p{L}+/gu) ?? []; a.forEach((x, i) => { if (b[i] !== x) bad.push(`${a.slice(i - 2, i + 3).join(' ')} -> ${b[i]}`); }); } expect(bad).toEqual([]);
  });
});
