import { key } from './text';
/** Cụm từ hay gặp trong giấy tờ, viết đúng dấu. Dùng để sửa lỗi nhận nhầm dấu của bộ đọc chữ, ví dụ "giầy đề nghị" thành "giấy đề nghị". */
const CUM = `họ và tên, họ tên, và tên người, tên người đề nghị, giấy đề nghị, giấy tờ, giấy phép, giấy phép kinh doanh, giấy chứng nhận, giấy uỷ quyền, giấy ủy quyền, giấy giới thiệu, giấy khám, giấy nộp tiền, giấy khai sinh, giấy báo, trên giấy, tờ giấy, hoá đơn giấy
đề nghị, đề nghị thanh toán, đề nghị tạm ứng, đề xuất, đề nghị giám đốc, thanh toán, tạm ứng, hoàn ứng, kính gửi, kính đề nghị, kính mong, kính trình, trân trọng, trân trọng cảm ơn, chân thành cảm ơn, xin chân thành
hợp đồng, hợp đồng lao động, hợp đồng mua bán, hợp đồng thuê, hợp đồng kinh tế, phụ lục hợp đồng, thanh lý hợp đồng, ký hợp đồng, số hợp đồng, hội đồng, đồng ý, đồng thời, đồng/tháng, nghìn đồng, triệu đồng, tỷ đồng, trăm đồng, mươi đồng, đồng chẵn, tiền đồng, cộng đồng
lao động, người lao động, sử dụng lao động, bộ luật lao động, luật lao động, tai nạn lao động, an toàn lao động, bảo hộ lao động, động sản, hoạt động, tự động, chủ động
cổ phần, cổ đông, cổ phiếu, trách nhiệm hữu hạn, trách nhiệm, chịu trách nhiệm, chi nhánh, văn phòng đại diện, phòng hành chính, hành chính nhân sự, phòng kế toán, kế toán trưởng, kế toán, kế hoạch, kế từng, thống kê, phòng kinh doanh, kinh doanh, sản xuất kinh doanh
cộng hoà xã hội chủ nghĩa việt nam, cộng hòa xã hội chủ nghĩa việt nam, xã hội, bảo hiểm xã hội, bảo hiểm y tế, bảo hiểm thất nghiệp, độc lập, hạnh phúc, quyết định, quyết toán, nghị quyết, nghị định, thông tư, căn cứ, chính phủ, thủ tướng chính phủ, uỷ ban nhân dân, ủy ban nhân dân
một triệu, hai triệu, ba triệu, bốn triệu, năm triệu, sáu triệu, bảy triệu, tám triệu, chín triệu, mười triệu, bốn trăm, bảy trăm, bốn nghìn, bảy nghìn, bốn mươi, bảy mươi, hai mươi bốn, mươi bốn, mươi bảy, bốn tỷ, bảy tỷ, bốn đồng, bằng chữ bốn, bằng chữ bảy, số tiền, tổng số tiền, tổng tiền, tổng cộng, tổng số, tổng giám đốc, bằng chữ, tiền mặt, viết bằng chữ, nhận tiền, nộp tiền
chuyển khoản, chuyển tiền, vận chuyển, chuyển nhượng, luân chuyển, tài khoản, số tài khoản, ngân hàng, điều khoản, điều kiện, điều chỉnh, điều này, điều lệ, điều động, các điều, khoản tiền, thời hạn, kể từ ngày, kể từ, cụ thể, thể hiện, tập thể
số thuế, mã số thuế, thuế giá trị gia tăng, thuế thu nhập, cá nhân, tiền thuế, thuế suất, trước thuế, sau thuế, nộp thuế, cục thuế, chi cục thuế, hoá đơn, hóa đơn, chứng từ, phiếu thu, phiếu chi, phiếu xuất kho, phiếu nhập kho, xuất kho, nhập kho, biên bản, biên bản họp, nghiệm thu, đối chiếu công nợ, công nợ
giám đốc, phó giám đốc, tổ trưởng, tổ chức, quản lý, quản trị, phòng ban, bộ phận, chức vụ, chức danh, trưởng phòng, nhân viên, cán bộ, thủ trưởng, thủ quỹ, thủ kho, thủ tục, bảo vệ, bảo đảm, đảm bảo, bảo hành, bảo mật, bảo quản
ngày sinh, nơi sinh, quê quán, địa chỉ, số điện thoại, điện thoại, nơi cấp, ngày cấp, căn cước công dân, chứng minh nhân dân, hộ khẩu thường trú, thường trú, quốc tịch, dân tộc, trình độ, chuyên môn, kinh nghiệm, bằng cấp, tốt nghiệp, đại học
quyền và nghĩa vụ, quyền lợi, nghĩa vụ, quy định, theo quy định, thực hiện, phê duyệt, xem xét, giải quyết, tranh chấp, thoả thuận, thỏa thuận, cam kết, hiệu lực, có hiệu lực, chấm dứt, bổ sung, sửa đổi, đính kèm, kèm theo, số lượng, đơn giá, thành tiền, đơn vị tính, ghi chú, diễn giải, nội dung, lý do, thời gian, địa điểm, thời gian làm việc, nghỉ phép, nghỉ việc, nghỉ lễ, tiền lương, mức lương, bảng lương, phụ cấp, tiền thưởng, khấu trừ, thử việc, tuyển dụng
xác nhận, chữ ký, ký tên, ghi rõ họ tên, người lập, người nhận, người giao, người mua, người bán, bên mua, bên bán, đại diện, khách hàng, quý khách, quý công ty, sản phẩm, dịch vụ, hàng hoá, hàng hóa, vật tư, thiết bị, văn phòng phẩm, giao hàng, giảm giá, chiết khấu, khuyến mại, báo giá, chất lượng, số lượng và chất lượng, kiểm tra, kiểm kê, kiểm soát, thẩm quyền, uỷ quyền, ủy quyền, cơ quan, đơn vị, tỉnh, thành phố, thành phố hồ chí minh, hồ chí minh, đà nẵng, hải phòng, cần thơ, phường, quận, huyện, đường số, tầng, toà nhà, tòa nhà, hồ sơ, sổ sách, sổ hộ khẩu, sổ bảo hiểm, chế độ, chế tài, tuân thủ, đầy đủ, nhận đủ, thủ đô, xử lý, xử phạt, vi phạm, phạt vi phạm, bồi thường, thiệt hại, tổn thất, rủi ro, bất khả kháng, giá trị, có giá trị, bản chính, bản sao, bản gốc
có phần, có phiếu, hợp nhất, bảng chữ, làm chủ, chủ kỳ, bên bàn, phóng đại, để xem, để thể, toàn trường, bản chỉnh sửa, số báo`;
type Mark = { base: string; hat: string; tone: string };
const TONE = '\u0300\u0301\u0309\u0303\u0323', split = (c: string): Mark => { const d = c.normalize('NFD'); let hat = '', tone = ''; for (const x of d.slice(1)) if (TONE.includes(x)) tone = x; else hat = x; const b = d[0]; return { base: b === 'đ' ? 'd' : b, hat: b === 'đ' ? 'đ' : hat, tone }; };
/** Hai chữ chỉ khác nhau ở kiểu nhầm hay gặp khi đọc ảnh: nhầm dấu thanh phía trên, mất dấu mũ. Dấu nặng và chữ không dấu thì không đoán. Trả về số chỗ khác, Infinity là không phải nhầm. */
function near(a: string, b: string): number {
  const x = [...a], y = [...b]; if (x.length !== y.length) return Infinity; let n = 0;
  for (const [i, c] of x.entries()) { if (c === y[i]) continue; const p = split(c), q = split(y[i]); if (p.base !== q.base) return Infinity; if (p.base === 'd') { n++; continue; } if (!p.tone !== !q.tone || (p.tone === '\u0323') !== (q.tone === '\u0323') || (p.hat !== q.hat && !p.tone)) return Infinity; n += (p.tone !== q.tone ? 1 : 0) + (p.hat !== q.hat ? 1 : 0); }
  return n;
}
function table(src: string[]) {
  const m = new Map<string, Set<string>>();
  for (const s of src) for (const part of s.toLocaleLowerCase('vi').normalize('NFC').split(/[^\p{L} ]+/u)) { const w = part.split(' ').filter(Boolean); for (let i = 0; i + 1 < w.length; i++) { const p = `${w[i]} ${w[i + 1]}`, k = key(p); if (k !== p) (m.get(k) ?? m.set(k, new Set()).get(k)!).add(p); } }
  return m;
}
let T: Map<string, Set<string>> | null = null;
const like = (from: string, to: string) => (from.length > 1 && from === from.toLocaleUpperCase('vi') ? to.toLocaleUpperCase('vi') : from[0] !== from[0].toLocaleLowerCase('vi') ? to[0].toLocaleUpperCase('vi') + to.slice(1) : to);
const isName = (w: string) => w.length > 1 && w[0] !== w[0].toLocaleLowerCase('vi') && w.slice(1) === w.slice(1).toLocaleLowerCase('vi');
/** Sửa dấu tiếng Việt và địa chỉ email bị đọc nhầm. Không đụng tới tên riêng, số, và cụm từ không chắc. */
export function fixOcr(text: string): string {
  T ??= table(CUM.split(/[,\n]/)); const s = text.normalize('NFC').replace(/([\w.+-]{2,})[([{]?(?:@[ØOo0]?|[©®])[)\]}]?(?=[\w-]+(?:\.[\w-]+)*\.(?:com|vn|net|org|edu|gov|info|biz|io|co)\b)/g, '$1@');
  const re = /\p{L}+/gu, w: { t: string; i: number }[] = []; for (const m of s.matchAll(re)) w.push({ t: m[0], i: m.index });
  for (let i = 0; i + 1 < w.length; i++) { const a = w[i], b = w[i + 1], gap = s.slice(a.i + a.t.length, b.i); if (!/^[ \t]+$/.test(gap) || (isName(a.t) && isName(b.t))) continue; const lo = `${a.t} ${b.t}`.toLocaleLowerCase('vi'), ok = T.get(key(lo)); if (!ok || ok.has(lo)) continue; const [x, y] = lo.split(' '), hit = [...ok].map((o) => { const [p, q] = o.split(' '); return { p, q, n: near(x, p) + near(y, q) }; }).filter((h) => h.n < Infinity).sort((g, h) => g.n - h.n); if (!hit.length || hit[1]?.n === hit[0].n) continue; const { p, q } = hit[0]; a.t = like(a.t, p); b.t = like(b.t, q); }
  let o = '', at = 0; for (const x of w) { o += s.slice(at, x.i) + x.t; at = x.i + x.t.length; } return o + s.slice(at);
}
