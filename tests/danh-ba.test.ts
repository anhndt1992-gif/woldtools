import { describe, expect, it } from 'vitest';
import { pickContacts } from '@/components/so-tay/shared';
import { tableOf } from '@/lib/sheet';
describe('nhập danh bạ từ Excel', () => {
  it('bỏ qua dòng tên công ty, tên bảng ở trên và trang tính bìa', () => {
    const { t, m } = pickContacts([{ name: 'Bìa', rows: [['Công ty ABC'], ['Danh sách tên khách hàng']] }, { name: 'KH', rows: [['CÔNG TY ABC', '', '', ''], ['Danh sách tên khách hàng năm 2026', '', '', ''], ['', '', '', ''], ['STT', 'Họ và tên', 'Số điện thoại', 'Email'], [1, 'Lê Hoa', '0903123456', 'hoa@vidu.vn']] }], tableOf);
    expect(t.rows).toHaveLength(1); expect(t.rows[0][m.ten]).toBe('Lê Hoa'); expect(t.rows[0][m.sdt]).toBe('0903123456'); expect(t.rows[0][m.mail]).toBe('hoa@vidu.vn');
  });
  it('không có cột tên hay điện thoại thì báo rõ', () => { expect(() => pickContacts([{ name: 'A', rows: [['Mã', 'Giá'], [1, 2]] }], tableOf)).toThrow(/Họ tên hoặc Điện thoại/); });
});
