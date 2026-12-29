import { describe, expect, it } from 'vitest';
import { gonMa, thuDatLai, thuThu } from '../supabase/functions/tai-khoan/thu';
describe('thư quên mật khẩu', () => {
  it('nhận mã ứng dụng Gmail chép kiểu nào cũng được, sai dạng thì coi như chưa có', () => {
    expect(gonMa(' abcd efgh ijkl mnop\n')).toBe('abcdefghijklmnop'); expect(gonMa('abcdefghijklmnop')).toBe('abcdefghijklmnop'); expect(gonMa('"ABCD-efgh-ijkl-mnop"')).toBe('abcdefghijklmnop'); expect(gonMa('abcd\u00a0efgh\u00a0ijkl\u00a0mnop')).toBe('abcdefghijklmnop');
    for (const x of [undefined, '', 'matkhau123', 'abcd efgh ijkl']) expect(gonMa(x)).toBe('');
  });
  it('liên kết đặt mã sau dấu # và trang đăng nhập đọc được', () => {
    const ma = 'a1'.repeat(28), t = thuDatLai(ma, 'Lan'), link = `https://woldtools.vercel.app/dang-nhap#dat-lai=${ma}`;
    expect(t.text).toContain(link); expect(t.html).toContain(`href="${link}"`); expect(new URL(link).hash).toMatch(/^#dat-lai=([\w-]{20,200})$/); expect(t.text).toContain('Chào Lan,'); expect(thuDatLai(ma, '  ').text).toContain('Chào bạn,');
  });
  it('tên khách gõ không chèn được thẻ HTML vào thư', () => { const t = thuDatLai('x'.repeat(30), '<img src=x onerror=1>"'); expect(t.html).not.toContain('<img'); expect(t.html).toContain('&#60;img'); });
  it('không nêu tên người hay hộp thư quản trị', () => { for (const t of [thuDatLai('x'.repeat(30)), thuThu()]) expect(t.html + t.text + t.subject).not.toMatch(/@gmail|Claude/i); });
});
