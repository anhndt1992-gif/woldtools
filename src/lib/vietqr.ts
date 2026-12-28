import banks from './banks.json';
import { deaccent } from './text';
export const BANKS = banks as [string, string, string][];
const f = (id: string, v: string) => id + String(v.length).padStart(2, '0') + v;
export function crc16(s: string) {
  let c = 0xffff;
  for (let i = 0; i < s.length; i++) { c ^= s.charCodeAt(i) << 8; for (let j = 0; j < 8; j++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff; }
  return c.toString(16).toUpperCase().padStart(4, '0');
}
/** Chuỗi VietQR chuẩn NAPAS/EMVCo, mọi app ngân hàng Việt Nam quét được */
export function vietQR(o: { bin: string; account: string; amount?: number; note?: string }) {
  const note = deaccent(o.note ?? '').replace(/[^A-Za-z0-9 .,\-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 50);
  const acc = o.account.replace(/\s/g, '');
  const amount = Math.round(o.amount || 0);
  const s = f('00', '01') + f('01', amount ? '12' : '11')
    + f('38', f('00', 'A000000727') + f('01', f('00', o.bin) + f('01', acc)) + f('02', 'QRIBFTTA'))
    + f('53', '704') + (amount ? f('54', String(amount)) : '') + f('58', 'VN') + (note ? f('62', f('08', note)) : '') + '6304';
  return s + crc16(s);
}
/** QR trên căn cước: số|CMND cũ|họ tên|ngày sinh|giới tính|địa chỉ|ngày cấp */
export function parseCCCD(s: string) {
  const p = s.split('|');
  if (p.length < 6 || !/^\d{12}$/.test(p[0])) return null;
  const d = (x = '') => (/^\d{8}$/.test(x) ? `${x.slice(0, 2)}/${x.slice(2, 4)}/${x.slice(4)}` : x);
  return { so: p[0], cmnd: p[1], ten: p[2], sinh: d(p[3]), gioi: p[4], diachi: p[5], cap: d(p[6]) };
}
