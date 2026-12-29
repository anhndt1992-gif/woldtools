import { describe, expect, it } from 'vitest';
import { chonTrung, ghepSua, moiSua, oDaSua, oTrung, phanGui, type SuaDo } from '@/lib/phieu-nhap';
const y0 = { gia: null, hen_giao: null, loi_nhan: '', ghi_chu: '' }, go = (d: SuaDo, o: Partial<SuaDo['nay']>): SuaDo => ({ goc: d.goc, nay: { ...d.nay, ...o } });
describe('sửa dở phiếu Excel trên hai máy', () => {
  const may2 = { gia: 2000000, hen_giao: '2027-01-05', loi_nhan: 'Mai gửi nhé', ghi_chu: '' };
  it('máy này gõ dở ghi chú, máy kia đặt giá, hẹn, lời nhắn: không ô nào bị xoá', () => { const d = ghepSua(go(moiSua(y0), { ghi_chu: 'dở' }), may2); expect(d.nay).toMatchObject({ gia: '2.000.000', hen_giao: '2027-01-05', loi_nhan: 'Mai gửi nhé', ghi_chu: 'dở' }); expect(phanGui(d)).toEqual({ ghi_chu: 'dở' }); expect(oTrung(d, may2)).toEqual([]); });
  it('hai máy cùng sửa một ô: báo trùng, chọn giữ hay lấy bản mới đều được', () => { const d = ghepSua(go(moiSua(y0), { gia: '1tr5', ghi_chu: 'dở' }), may2); expect(oTrung(d, may2)).toEqual(['gia']); const lay = chonTrung(d, may2, false), giu = chonTrung(d, may2, true); expect(phanGui(lay)).toEqual({ ghi_chu: 'dở' }); expect(phanGui(giu)).toEqual({ gia: 1500000, ghi_chu: 'dở' }); expect(oTrung(lay, may2)).toEqual([]); expect(oTrung(giu, may2)).toEqual([]); });
  it('lưu xong, máy chủ trả về đúng phần vừa sửa thì hết dở', () => { const d = go(moiSua(y0), { gia: '1.500.000,4', ghi_chu: ' xong ' }); expect(phanGui(d)).toEqual({ gia: 1500000, ghi_chu: 'xong' }); const s = ghepSua(d, { ...y0, gia: 1500000, ghi_chu: 'xong' }); expect(oDaSua(s)).toEqual([]); expect(oTrung(s, { ...y0, gia: 1500000, ghi_chu: 'xong' })).toEqual([]); });
  it('xoá trắng giá và ngày cũng là có sửa', () => expect(phanGui(go(moiSua(may2), { gia: '', hen_giao: '' }))).toEqual({ gia: null, hen_giao: null }));
  it('không đụng gì thì theo máy chủ, không gửi gì', () => { const d = ghepSua(moiSua(y0), may2); expect(phanGui(d)).toEqual({}); expect(d).toEqual(moiSua(may2)); });
});
