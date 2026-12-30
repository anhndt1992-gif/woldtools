import type { DataValidation, Worksheet } from 'exceljs';
import { nganh } from './gantt-mau';
import { boChot, buoc, canY, chu, chuanCap, chuSau, dem, doi, doiViec, donSau, duAnMoi, goi, goVong, lich as lichCua, maMoi, mo, ngayOn, ngayVN, so, tachMa, TEN_TT, TOI_DA, tron, viecMoi, xep, type DuAn, type KQ, type Lich, type Luu, type Viec } from './gantt';
import { docNgay, today } from './dates';
import { LEN_GG, MOI_GG, NHO_GG, TRANG_GG, VE_GG, type Buoc } from './gantt-google';
import { fromPaste, headerAt, readBook, sheetName, tableOf, text, toD, toNum, type Cell, type Sheet } from './sheet';
import { key } from './text';

/* Ghi kế hoạch ra Excel với công thức sống: đổi số ngày, đổi % xong thì ngày của việc sau và thanh Gantt tự chạy, trong Excel lẫn Google Trang tính.
   Thanh Gantt là định dạng có điều kiện, không phải ô tô tay. File đọc ngược lại được: cột ẩn giữ mã việc, trang ẩn "_wt" giữ phần còn lại. */
const MAU = ['257DE0', 'F47230', '00B894', 'F2A600', 'EE7FAC', '008A17', '6A4CE2'], NHAT = ['B7D5F6', 'FBCEB7', 'ADE8DC', 'FAE0A6', 'F9D5E3', 'ADD8B3', 'CDC3F5'], MUC = '12235F', NEN = 'E9EEFB', VANG = 'FFF7CF';
const COT = ['Mã', 'Việc', 'Người làm', 'Bắt đầu', 'Số ngày', 'Kết thúc', '% xong', 'Sau việc', 'Chờ thêm', 'Tình trạng', 'Ghi chú', 'Hạn gốc', 'Lệch (ngày)', 'Kế hoạch', '_nhom', '_id', '_goc'], W = [7, 40, 17, 12, 8, 13, 8, 13, 9, 13, 24, 12, 10, 9, 3, 3, 3], G0 = 19, H0 = 6;
const TUAN_XL = { 'mon-fri': '"0000011"', 'mon-sat': '"0000001"', all: '"0000000"' } as const, NGHI = 'Ngày nghỉ', DONG_NGHI = 200;
export const cotChu = (n: number): string => (n > 26 ? cotChu(Math.floor((n - 1) / 26)) : '') + String.fromCharCode(65 + ((n - 1) % 26));
const ngay = (n: number) => new Date(n * 864e5), to = (c: string) => ({ type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: `FF${c}` }, bgColor: { argb: `FF${c}` } }), vien = { style: 'thin' as const, color: { argb: 'FFD5DCE8' } };
export type Muc = { id: string; d: DuAn };

export async function ghiExcel(ds: Muc[], homNay = today()): Promise<Blob> {
  const E = (await import('exceljs')).default, wb = new E.Workbook(), used = new Set([NGHI.toLowerCase(), '_wt', 'cách dùng', 'các dự án', TRANG_GG.toLowerCase()]), nay = so(homNay); wb.creator = 'WoldTools'; wb.calcProperties.fullCalcOnLoad = true;
  const ten = ds.map(({ d }) => sheetName(d.ten || 'Dự án', used)), kq = ds.map(({ d }) => xep(d, homNay)), giay = { orientation: 'landscape' as const, paperSize: 8 as never, fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 } }, tong = ds.length > 1 ? wb.addWorksheet('Các dự án', { views: [{ state: 'frozen', ySplit: 4, xSplit: 1, showGridLines: false }], pageSetup: giay }) : null;
  const cuoiD = ds.map(({ d }, i) => ghiDuAn(wb.addWorksheet(ten[i], { views: [{ state: 'frozen', ySplit: H0, xSplit: 2, showGridLines: false }], pageSetup: { ...giay, printTitlesRow: `${H0 - 1}:${H0}` }, properties: { outlineProperties: { summaryBelow: false, summaryRight: false } } }), d, kq[i], i));
  if (tong) ghiTong(tong, ds, kq, ten, cuoiD, nay);
  const wn = wb.addWorksheet(NGHI), lich: string[] = []; ds.forEach(({ d }, i) => {
    const a = i * 3 + 1, k = kq[i], l = [...Array(new Date(k.kt * 864e5).getUTCFullYear() + 2 - new Date(k.bd * 864e5).getUTCFullYear()).keys()].flatMap((j) => [...k.c.nam(new Date(k.bd * 864e5).getUTCFullYear() + j)]).sort((x, y) => x[0] - y[0]).slice(0, DONG_NGHI - 5);
    lich[i] = l.map((x) => x[0]).join(); wn.getCell(1, a).value = ds.length > 1 ? `Ngày nghỉ: ${d.ten}` : 'Ngày nghỉ (thêm, bớt ở cột ngày thì lịch tự tính lại)'; wn.getCell(1, a).font = { bold: true, color: { argb: `FF${MUC}` } }; ['Ngày', 'Lý do'].forEach((h, j) => { const c = wn.getCell(2, a + j); c.value = h; c.font = { bold: true }; c.fill = to(NEN); });
    l.forEach(([n, t], j) => { wn.getCell(3 + j, a).value = ngay(n); wn.getCell(3 + j, a + 1).value = t; }); for (let r = 3; r < 3 + DONG_NGHI; r++) wn.getCell(r, a).numFmt = 'dd/mm/yyyy'; wn.getColumn(a).width = 13; wn.getColumn(a + 1).width = 34;
  });
  ghiGoogle(wb.addWorksheet(TRANG_GG, { properties: { tabColor: { argb: 'FF1A7547' } }, views: [{ showGridLines: false }], pageSetup: { ...giay, paperSize: 9 as never, fitToHeight: 1 } }));
  const h = wb.addWorksheet('Cách dùng'); h.getColumn(1).width = 110; ['Cách dùng file này', 'Ghi tiến độ: sửa cột "% xong". Thanh Gantt và tình trạng tự đổi theo ngày hôm nay.', 'Đổi số ngày làm: sửa cột "Số ngày". Các việc phía sau tự dời theo.', 'Việc không phải chờ việc nào: gõ thẳng ngày vào cột "Bắt đầu". Việc đang chờ việc khác thì ô này là công thức, muốn dời thì sửa cột "Chờ thêm" (số âm là làm gối đầu).', 'Đổi cột "Sau việc" trong file này thì ngày chưa dời ngay. Mở lại file trong WoldTools, web sẽ xếp lại theo việc phải xong trước.', 'Lỡ gõ đè ngày lên ô có công thức thì ô đó đứng yên. Mở lại file trong WoldTools, web hiểu là bạn muốn dời việc tới ngày đó và lịch tự chạy tiếp.', 'Thêm việc: chèn một dòng giữa giai đoạn, chép nguyên dòng phía trên xuống rồi sửa chữ, số.', 'Xem quãng khác: sửa ô vàng "Xem từ ngày". Muốn nhìn rộng hơn thì sửa ô vàng "Mỗi cột mấy ngày" thành 7 (theo tuần) hoặc 1 (theo ngày).', 'Ngày công ty nghỉ: thêm vào cuối cột ngày ở trang "Ngày nghỉ".', `Muốn cả công ty cùng xem, cùng sửa: làm theo trang "${TRANG_GG}".`, 'Đưa ngược vào WoldTools: mở công cụ Tiến độ dự án, bấm Tạo dự án mới, kéo xuống mục "Đã có file kế hoạch?" rồi chọn file này. Dự án cũ sẽ được cập nhật chứ không thành dự án thứ hai. Đừng xoá các cột ẩn và trang ẩn "_wt" vì web dựa vào đó để nhận lại từng việc.'].forEach((s, i) => { const c = h.getCell(i + 1, 1); c.value = s; c.alignment = { wrapText: true, vertical: 'top' }; if (!i) c.font = { bold: true, size: 14, color: { argb: `FF${MUC}` } }; });
  const x = wb.addWorksheet('_wt', { state: 'hidden' }); ds.forEach(({ id, d }, i) => { x.getCell(i + 1, 1).value = JSON.stringify({ v: 1, id, trang: ten[i], lich: lich[i], ...goi({ ...d, viec: [] }) });
    // Các việc lúc xuất: sau này mở lại thì biết ô nào người ta sửa trong file, ô nào vừa sửa trên web. Một ô Excel chứa được khoảng 32.000 chữ nên chia khúc
    const c = lichCua(d), l = JSON.stringify(goi(chuanHoa(d, (v) => ngayLam(c, v.bd))).viec); for (let j = 0; j * 30000 < l.length; j++) x.getCell(i + 1, j + 2).value = l.slice(j * 30000, (j + 1) * 30000); });
  return new Blob([await xepThe(await wb.xlsx.writeBuffer() as ArrayBuffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
/** Sửa hai chỗ exceljs ghi sai: thẻ co trang đứng trước thẻ gộp dòng, ngược thứ tự Excel bắt buộc nên Excel báo file hỏng; và mọi dòng trong nhóm đều bị ghi là đã gập, Excel bỏ qua nhưng Google Trang tính giấu hết các dòng đó */
async function xepThe(b: ArrayBuffer): Promise<ArrayBuffer> {
  const z = await (await import('jszip')).default.loadAsync(b); for (const n of Object.keys(z.files)) if (/^xl\/worksheets\/sheet\d+\.xml$/.test(n)) { const s = await z.file(n)!.async('string'), cap = Math.max(0, ...[...s.matchAll(/ outlineLevel="(\d)"/g)].map((x) => +x[1])), m = s.replace(/(<pageSetUpPr[^>]*\/>)(<outlinePr[^>]*\/>)/, '$2$1').replace(/(<row [^>]*?) collapsed="1"/g, '$1').replace(/ outlineLevelRow="\d"/, ` outlineLevelRow="${cap}"`); if (m !== s) z.file(n, m); }
  return z.generateAsync({ type: 'arraybuffer', compression: 'DEFLATE' });
}

/** Trang chỉ cách tự đưa file lên Google Trang tính, để khách gửi file cho ai người đó cũng làm được */
function ghiGoogle(ws: Worksheet) {
  [6, 32, 96].forEach((w, i) => { ws.getColumn(i + 1).width = w; }); let r = 1; const cao = (s: string) => Math.max(1, Math.ceil(s.length / 112)) * 17 + 9;
  const dau = (s: string) => { r++; const c = ws.getCell(r, 1); c.value = s; c.font = { bold: true, size: 13, color: { argb: `FF${MUC}` } }; ws.getRow(r).height = 24; r++; };
  const buoc = (l: Buoc[]) => l.forEach((b, i) => { const [a, t, x] = [1, 2, 3].map((c) => ws.getCell(r, c)); a.value = i + 1; a.font = { bold: true, color: { argb: 'FFFFFFFF' } }; a.fill = to(MUC); a.alignment = { horizontal: 'center', vertical: 'middle' }; t.value = b.link ? { text: b.ten, hyperlink: b.link } : b.ten; t.font = b.link ? { bold: true, underline: true, color: { argb: 'FF1F3FAE' } } : { bold: true }; x.value = b.lam; for (const c of [t, x]) { c.alignment = { wrapText: true, vertical: 'middle', indent: 1 }; } for (const c of [a, t, x]) c.border = { bottom: vien }; ws.getRow(r).height = cao(b.lam); r++; });
  ws.getCell('A1').value = TRANG_GG; ws.getCell('A1').font = { bold: true, size: 18, color: { argb: `FF${MUC}` } }; ws.getRow(1).height = 30; ws.getCell('A2').value = 'Cả công ty mở chung một đường dẫn, sửa số ngày hay phần trăm là sơ đồ tự chạy.'; r = 2;
  dau('Lần đầu đưa lên'); buoc(LEN_GG); dau('Khi kế hoạch có bản mới'); buoc(MOI_GG); dau('Lấy phần mọi người đã sửa về WoldTools'); buoc(VE_GG); dau('Cần nhớ'); for (const s of NHO_GG) { ws.getCell(r, 2).value = s; ws.getRow(r).height = 20; r++; }
}

/** Bước nhảy của cột: một ngày, một tuần… sao cho cả dự án nằm gọn */
const buocCot = (n: number, toiDa: number) => [1, 7, 14, 28].find((b) => n / b <= toiDa) ?? 56;
function ghiDuAn(ws: Worksheet, d: DuAn, k: KQ, thu: number): number {
  const n = d.viec.length, R0 = H0 + 1, Rn = Math.max(R0, H0 + n), wk = TUAN_XL[d.tuan], an = cotChu(thu * 3 + 1), H = `'${NGHI}'!$${an}$3:$${an}$${DONG_NGHI + 2}`, N = 'NETWORKDAYS.INTL', hang = (i: number) => R0 + i, coGoc = !!d.chot, nay = k.nay;
  const het = (i: number) => { let j = i + 1; while (j < n && d.viec[j].cap > d.viec[i].cap) j++; return j - 1; }, vung = (c: string, i: number) => `${c}${hang(i) + 1}:${c}${hang(het(i))}`;
  const span = k.kt - k.bd + 1, bc = buocCot(span + 6, 110), dau = bc === 1 ? k.bd : k.bd - ((((k.bd + 3) % 7) + 7) % 7), so_cot = Math.min(140, Math.ceil((k.kt - dau + 1) / bc) + (bc === 1 ? 10 : 4)), S = cotChu(G0), Z = cotChu(G0 + so_cot - 1);
  const F = (r: number, c: number, formula: string, result: number | string | Date, fmt?: string) => { const x = ws.getCell(r, c); x.value = { formula, result: result as never, date1904: false }; if (fmt) x.numFmt = fmt; return x; };
  W.forEach((w, i) => { ws.getColumn(i + 1).width = w; }); for (const c of [14, 15, 16, 17]) ws.getColumn(c).hidden = true; if (!coGoc) { ws.getColumn(12).hidden = true; ws.getColumn(13).hidden = true; } ws.getColumn(18).width = 1.5; for (let j = 0; j < so_cot; j++) ws.getColumn(G0 + j).width = 3.4;
  // Đầu trang: tên, công ty, số tổng
  ws.getCell('A1').value = d.ten; ws.getCell('A1').font = { bold: true, size: 18, color: { argb: `FF${MUC}` } }; ws.getRow(1).height = 28; ws.getCell('A2').value = [d.cty, d.ql && `Quản lý dự án: ${d.ql}`, nganh(d.nganh).ten].filter(Boolean).join('   |   '); ws.getCell('A2').font = { color: { argb: 'FF525D75' } };
  const la = `($O$${R0}:$O$${Rn}<>1)`, cong = (c: string) => `IF(SUMPRODUCT(${la}*$E$${R0}:$E$${Rn})=0,0,ROUNDDOWN(SUMPRODUCT(${la}*$E$${R0}:$E$${Rn}*$${c}$${R0}:$${c}$${Rn})/SUMPRODUCT(${la}*$E$${R0}:$E$${Rn})+1E-11,2))`, pt = (x: number) => Math.floor(x + 1e-9) / 100, tt = (g: string, kt: string, vg: string, bd: string) => `IF(${g}>=1,"Xong",IF($B$4>${kt},"Trễ hạn",IF(COUNTIF(${vg},"Trễ hạn")>0,"Có việc trễ",IF(COUNTIF(${vg},"Đang chậm")>0,"Đang chậm",IF(AND($B$4<${bd},${g}=0),"Chưa tới","Đang làm")))))`;
  ([[2, 'Hôm nay'], [3, 'Đã xong'], [4, 'Kế hoạch'], [6, 'Kết thúc theo lịch'], [8, 'Xem từ ngày'], [9, 'Mỗi cột mấy ngày'], [10, 'Tình trạng']] as const).forEach(([c, s]) => { const x = ws.getCell(3, c); x.value = s; x.font = { size: 9, color: { argb: 'FF525D75' } }; x.alignment = { wrapText: true, vertical: 'bottom', horizontal: 'left' }; }); ws.getRow(3).height = 26;
  F(4, 2, 'TODAY()', ngay(nay), 'dd/mm/yyyy'); F(4, 3, cong('G'), pt(k.xong), '0%'); F(4, 4, cong('N'), pt(k.kh), '0%'); F(4, 6, `MAX(F${R0}:F${Rn})`, ngay(k.kt), 'dd/mm/yyyy'); F(4, 10, tt('$C$4', '$F$4', `$J$${R0}:$J$${Rn}`, `MIN($D$${R0}:$D$${Rn})`), TEN_TT[k.tt]);
  ws.getCell('H4').value = ngay(dau); ws.getCell('H4').numFmt = 'dd/mm/yyyy'; ws.getCell('I4').value = bc; for (const c of ['H4', 'I4']) { ws.getCell(c).fill = to('FFE45C'); ws.getCell(c).border = { top: vien, bottom: vien, left: vien, right: vien }; } for (let c = 2; c <= 10; c++) { ws.getCell(4, c).font = { bold: true, size: c === 8 || c === 9 ? 11 : 12 }; ws.getCell(4, c).alignment = { horizontal: 'left', shrinkToFit: true }; } ws.getRow(4).height = 22;
  // Hàng tiêu đề và trục ngày
  COT.forEach((h, i) => { const x = ws.getCell(H0, i + 1); x.value = i === 2 ? d.cot : h; x.font = { bold: true, color: { argb: 'FFFFFFFF' } }; x.fill = to(MUC); x.alignment = { vertical: 'middle', wrapText: true, horizontal: i > 2 && i < 10 ? 'center' : 'left' }; }); ws.getRow(H0).height = 40;
  for (let j = 0; j < so_cot; j++) {
    const c = G0 + j, A = cotChu(c), t = dau + j * bc, truoc = cotChu(c - 1); F(H0, c, j ? `${truoc}$${H0}+$I$4` : '$H$4', ngay(t), 'dd/mm'); const x = ws.getCell(H0, c); x.alignment = { textRotation: 90, horizontal: 'center', vertical: 'middle' }; x.font = { size: 9, color: { argb: 'FFFFFFFF' } }; x.fill = to(MUC);
    const T = ngay(t).getUTCMonth() + 1, moi = !j || ngay(t - bc).getUTCMonth() + 1 !== T; F(H0 - 1, c, j ? `IF(MONTH(${A}$${H0})<>MONTH(${truoc}$${H0}),"T"&MONTH(${A}$${H0}),"")` : `"T"&MONTH(${A}$${H0})`, moi ? `T${T}` : ''); ws.getCell(H0 - 1, c).font = { bold: true, size: 9, color: { argb: `FF${MUC}` } }; ws.getCell(H0 - 1, c).alignment = { horizontal: 'left' };
    F(H0 - 2, c, `IF($I$4=1,1-${N}(${A}$${H0},${A}$${H0},${wk},${H}),0)`, bc === 1 && !k.c.lam(t) ? 1 : 0, ';;;');
  }
  // Từng việc
  k.dong.forEach((r, i) => {
    const q = hang(i), v = r.v, row = ws.getRow(q), f = (c: number, s: string, kq: number | string | Date, fmt?: string) => F(q, c, s, kq, fmt), p = v.sau.map((s) => k.dong.findIndex((y) => y.v.id === s)).filter((j) => j >= 0); row.height = 19; if (v.cap) row.outlineLevel = v.cap;
    ws.getCell(q, 1).value = r.ma; ws.getCell(q, 1).numFmt = '@'; ws.getCell(q, 1).alignment = { vertical: 'middle' }; for (let j = 0; j < so_cot; j++) ws.getCell(q, G0 + j).border = { bottom: vien }; ws.getCell(q, 2).value = v.ten; ws.getCell(q, 2).alignment = { indent: v.cap, vertical: 'middle' }; ws.getCell(q, 3).value = v.nguoi || null; ws.getCell(q, 8).numFmt = '@'; ws.getCell(q, 9).numFmt = '0'; ws.getCell(q, 11).value = v.ghi || null;
    if (r.nhom) {
      f(4, `MIN(${vung('D', i)})`, ngay(r.bd), 'dd/mm/yyyy'); f(6, `MAX(${vung('F', i)})`, ngay(r.kt), 'dd/mm/yyyy'); f(5, `${N}(D${q},F${q},${wk},${H})`, r.ngay, '0'); const L = `(${vung('O', i)}<>1)`, tb = (c: string) => `IF(SUMPRODUCT(${L}*${vung('E', i)})=0,AVERAGE(${vung(c, i)}),ROUNDDOWN(SUMPRODUCT(${L}*${vung('E', i)}*${vung(c, i)})/SUMPRODUCT(${L}*${vung('E', i)})+1E-11,2))`;
      f(7, tb('G'), pt(r.xong), '0%'); f(14, tb('N'), pt(r.kh), '0%'); f(10, tt(`G${q}`, `F${q}`, vung('J', i), `D${q}`), TEN_TT[r.tt]); ws.getCell(q, 15).value = 1; if (coGoc) f(12, `MAX(${vung('L', i)})`, r.lech === null ? 0 : ngay(Math.max(...k.dong.slice(i + 1, het(i) + 1).map((y) => (y.v.goc ? so(y.v.goc[1]) : 0)))), 'dd/mm/yyyy');
    } else {
      if (p.length) { ws.getCell(q, 8).value = chuSau(k, v); if (v.cho) ws.getCell(q, 9).value = v.cho; f(4, `WORKDAY.INTL(${p.length > 1 ? `MAX(${p.map((j) => `$F$${hang(j)}`).join(',')})` : `$F$${hang(p[0])}`},IF(E${q}=0,0,1)+I${q},${wk},${H})`, ngay(r.bd), 'dd/mm/yyyy'); } else { ws.getCell(q, 4).value = ngay(r.bd); ws.getCell(q, 4).numFmt = 'dd/mm/yyyy'; }
      ws.getCell(q, 5).value = v.ngay; f(6, `IF(E${q}=0,D${q},WORKDAY.INTL(D${q}-1,E${q},${wk},${H}))`, ngay(r.kt), 'dd/mm/yyyy'); ws.getCell(q, 7).value = v.xong / 100; ws.getCell(q, 7).numFmt = '0%'; if (v.goc) { ws.getCell(q, 12).value = ngay(so(v.goc[1])); ws.getCell(q, 12).numFmt = 'dd/mm/yyyy'; }
      const [a, b] = v.goc ? [`DATE(${v.goc[0].split('-').map(Number).join(',')})`, `DATE(${v.goc[1].split('-').map(Number).join(',')})`] : [`D${q}`, `F${q}`]; f(14, `IF($B$4<${a},0,IF($B$4>=${b},1,ROUND(${N}(${a},$B$4,${wk},${H})/MAX(1,${N}(${a},${b},${wk},${H})),2)))`, r.kh / 100, '0%');
      f(10, `IF(G${q}>=1,"Xong",IF($B$4>F${q},"Trễ hạn",IF((N${q}-G${q})*E${q}>1,"Đang chậm",IF(AND($B$4<D${q},G${q}=0),"Chưa tới","Đang làm"))))`, TEN_TT[r.tt]); if (!v.ngay) for (let j = 0; j < so_cot; j++) { const A = cotChu(G0 + j), t = dau + j * bc; f(G0 + j, `IF(AND($D${q}>=${A}$${H0},$D${q}<${A}$${H0}+$I$4),"◆","")`, r.bd >= t && r.bd < t + bc ? '◆' : ''); ws.getCell(q, G0 + j).font = { color: { argb: `FF${MUC}` }, size: 12 }; ws.getCell(q, G0 + j).alignment = { horizontal: 'center', vertical: 'middle' }; }
    }
    if (coGoc && (r.nhom || v.goc)) f(13, `IF(F${q}=L${q},0,IF(F${q}>L${q},${N}(L${q}+1,F${q},${wk},${H}),-${N}(F${q}+1,L${q},${wk},${H})))`, r.lech ?? 0, '+0;-0;0');
    ws.getCell(q, 16).value = `${v.id}|${v.cap}|${r.nhom || p.length ? 'ct' : ''}|${chu(r.bd)}`; if (v.goc) ws.getCell(q, 17).value = v.goc.join('/');
    for (let c = 1; c <= 13; c++) { const x = ws.getCell(q, c); x.border = { bottom: vien }; if (c > 2) x.alignment = { vertical: 'middle', horizontal: c === 3 || c === 11 ? 'left' : 'center' }; if (r.nhom) { x.font = { bold: true, color: { argb: `FF${MUC}` } }; x.fill = to(NEN); } }
  });
  // Thanh Gantt: mỗi giai đoạn một màu, phần đã xong đậm hơn
  const o = `${S}$${H0}`, nam = (q: number) => `$E${q}>0,$F${q}>=${o},$D${q}<${o}+$I$4`; let uu = 1; const dk = (ref: string, rules: [string, string][]) => ws.addConditionalFormatting({ ref, rules: rules.map(([f, m]) => ({ type: 'expression' as const, priority: uu++, formulae: [f], style: { fill: to(m) } })) });
  for (let i = 0; i < n; i++) if (k.dong[i].nhom) dk(`${S}${hang(i)}:${Z}${hang(i)}`, [[`AND($G${hang(i)}>0,${nam(hang(i))},${o}<=$D${hang(i)}+($F${hang(i)}-$D${hang(i)}+1)*$G${hang(i)}-1)`, MUC], [`AND(${nam(hang(i))})`, '9FAFDC']]);
  for (let i = 0; i < n; ) { let j = i; while (j + 1 < n && k.dong[j + 1].gd === k.dong[i].gd) j++; const q = hang(i), m = k.dong[i].gd % MAU.length; dk(`${S}${q}:${Z}${hang(j)}`, [[`AND($G${q}>0,${nam(q)},${o}<=$D${q}+($F${q}-$D${q}+1)*$G${q}-1)`, MAU[m]], [`AND(${nam(q)})`, NHAT[m]]]); i = j + 1; }
  dk(`${S}${R0}:${Z}${Rn}`, [[`AND($B$4>=${o},$B$4<${o}+$I$4)`, 'FFE45C'], [`${S}$${H0 - 2}=1`, 'EEF1F6']]);
  ws.addConditionalFormatting({ ref: `${S}${H0}:${Z}${H0}`, rules: [{ type: 'expression', priority: uu++, formulae: [`AND($B$4>=${o},$B$4<${o}+$I$4)`], style: { fill: to('FFE45C'), font: { bold: true, color: { argb: `FF${MUC}` } } } }] });
  const chuMau = (s: string, m: string) => ({ type: 'expression' as const, priority: uu++, formulae: [`$J${R0}="${s}"`], style: { font: { bold: true, color: { argb: `FF${m}` } } } }); ws.addConditionalFormatting({ ref: `J${R0}:J${Rn}`, rules: [chuMau('Trễ hạn', 'B3261E'), chuMau('Có việc trễ', 'B3261E'), chuMau('Đang chậm', '9A5B00'), chuMau('Xong', '1A7547')] });
  // Khai theo từng vùng liền nhau: khai từng ô thì exceljs tự gộp sai, sinh vùng chồng nhau
  const kiem = (ws as unknown as { dataValidations: { add: (a: string, v: DataValidation) => void } }).dataValidations, chung = { operator: 'between' as const, allowBlank: true, showErrorMessage: true };
  for (let i = 0; i < n; ) { if (k.dong[i].nhom) { i++; continue; } let j = i; while (j + 1 < n && !k.dong[j + 1].nhom) j++; kiem.add(`G${hang(i)}:G${hang(j)}`, { ...chung, type: 'decimal', formulae: [0, 1], errorTitle: '% xong', error: 'Gõ từ 0% tới 100%.' }); kiem.add(`E${hang(i)}:E${hang(j)}`, { ...chung, type: 'whole', formulae: [0, 999], errorTitle: 'Số ngày', error: 'Gõ số ngày làm, từ 0 (mốc) tới 999.' }); i = j + 1; }
  return Rn;
}
/** Trang gộp mọi dự án cho ban giám đốc: mỗi dự án một dòng, lấy số thẳng từ trang của dự án đó */
function ghiTong(ws: Worksheet, ds: Muc[], kq: KQ[], ten: string[], cuoi: number[], nay: number) {
  const cot = ['Dự án', 'Quản lý', 'Bắt đầu', 'Kết thúc', '% xong', 'Kế hoạch', 'Tình trạng', 'Việc trễ', 'Hạn trong 7 ngày'], bd = Math.min(...kq.map((k) => k.bd)), kt = Math.max(...kq.map((k) => k.kt)), dau = bd - ((((bd + 3) % 7) + 7) % 7), bc = Math.max(7, buocCot(kt - bd + 1, 110)), sc = Math.min(120, Math.ceil((kt - dau + 1) / bc) + 3), g = cot.length + 2, S = cotChu(g), Z = cotChu(g + sc - 1), R = 5;
  const F = (r: number, c: number, formula: string, result: number | string | Date, fmt?: string) => { ws.getCell(r, c).value = { formula, result: result as never, date1904: false }; if (fmt) ws.getCell(r, c).numFmt = fmt; };
  [38, 18, 11, 11, 8, 9, 13, 9, 10].forEach((w, i) => { ws.getColumn(i + 1).width = w; }); ws.getColumn(g - 1).width = 1.5; ws.getCell('A1').value = `Tiến độ các dự án${ds[0].d.cty && ds.every((x) => x.d.cty === ds[0].d.cty) ? `: ${ds[0].d.cty}` : ''}`; ws.getCell('A1').font = { bold: true, size: 18, color: { argb: `FF${MUC}` } }; ws.getRow(1).height = 28;
  ws.getCell('A2').value = 'Hôm nay'; ws.getCell('A2').alignment = { horizontal: 'right' }; F(2, 2, 'TODAY()', ngay(nay), 'dd/mm/yyyy'); ws.getCell('B2').font = { bold: true }; ws.getCell('B2').alignment = { horizontal: 'left' };
  cot.forEach((h, i) => { const x = ws.getCell(4, i + 1); x.value = h; x.font = { bold: true, color: { argb: 'FFFFFFFF' } }; x.fill = to(MUC); x.alignment = { vertical: 'middle', wrapText: true, horizontal: i > 1 ? 'center' : 'left' }; }); ws.getRow(4).height = 40;
  for (let j = 0; j < sc; j++) { const x = ws.getCell(4, g + j); x.value = ngay(dau + j * bc); x.numFmt = 'dd/mm'; x.alignment = { textRotation: 90, horizontal: 'center', vertical: 'middle' }; x.font = { size: 9, color: { argb: 'FFFFFFFF' } }; x.fill = to(MUC); ws.getColumn(g + j).width = 3.4; }
  ds.forEach(({ d }, i) => {
    const r = R + i, k = kq[i], T = `'${ten[i]}'!`, v = (c: string) => `${T}$${c}$${H0 + 1}:$${c}$${cuoi[i]}`, y = canY(k); ws.getRow(r).height = 21; ws.getCell(r, 1).value = { text: d.ten, hyperlink: `#'${ten[i]}'!A1` }; ws.getCell(r, 1).font = { bold: true, color: { argb: 'FF1F3FAE' }, underline: true }; ws.getCell(r, 2).value = d.ql || null;
    F(r, 3, `MIN(${v('D')})`, ngay(k.bd), 'dd/mm/yyyy'); F(r, 4, `${T}$F$4`, ngay(k.kt), 'dd/mm/yyyy'); F(r, 5, `${T}$C$4`, Math.floor(k.xong + 1e-9) / 100, '0%'); F(r, 6, `${T}$D$4`, Math.floor(k.kh + 1e-9) / 100, '0%'); F(r, 7, `${T}$J$4`, TEN_TT[k.tt]); F(r, 8, `COUNTIFS(${v('J')},"Trễ hạn",${v('O')},"<>1")`, y.tre.length, '0'); F(r, 9, `SUMPRODUCT((${v('O')}<>1)*(${v('G')}<1)*(${v('F')}>=$B$2)*(${v('F')}<=$B$2+7))`, y.toi.length, '0');
    for (let c = 1; c <= cot.length; c++) { ws.getCell(r, c).border = { bottom: vien }; ws.getCell(r, c).alignment = { vertical: 'middle', horizontal: c > 2 ? 'center' : 'left' }; } for (let j = 0; j < sc; j++) ws.getCell(r, g + j).border = { bottom: vien };
  });
  const o = `${S}$4`, Rn = R + ds.length - 1, nam = `$D${R}>=${o},$C${R}<${o}+${bc}`, st = (f: string, m: string, p: number) => ({ type: 'expression' as const, priority: p, formulae: [f], style: { fill: to(m) } });
  ws.addConditionalFormatting({ ref: `${S}${R}:${Z}${Rn}`, rules: [st(`AND($E${R}>0,${nam},${o}<=$C${R}+($D${R}-$C${R}+1)*$E${R}-1)`, MAU[0], 1), st(`AND(${nam})`, NHAT[0], 2), st(`AND($B$2>=${o},$B$2<${o}+${bc})`, VANG, 3)] }); ws.addConditionalFormatting({ ref: `${S}4:${Z}4`, rules: [{ type: 'expression', priority: 8, formulae: [`AND($B$2>=${o},$B$2<${o}+${bc})`], style: { fill: to('FFE45C'), font: { bold: true, color: { argb: `FF${MUC}` } } } }] });
  const chuMau = (s: string, m: string, p: number) => ({ type: 'expression' as const, priority: p, formulae: [`$G${R}="${s}"`], style: { font: { bold: true, color: { argb: `FF${m}` } } } }); ws.addConditionalFormatting({ ref: `G${R}:G${Rn}`, rules: [chuMau('Trễ hạn', 'B3261E', 4), chuMau('Có việc trễ', 'B3261E', 5), chuMau('Đang chậm', '9A5B00', 6), chuMau('Xong', '1A7547', 7)] });
}

// ───────── Đọc ngược ─────────
const iso = (c: Cell) => { const x = toD(c), s = x ? `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}` : typeof c === 'string' ? docNgay(c) : ''; return ngayOn(s) ? s : ''; }, /** ô có ghi ngày mà không hiểu được, ví dụ thiếu năm */ ngayLa = (c: Cell) => !iso(c) && /\d/.test(text(c)), chuoi = (c: Cell, n = 200) => text(c).replace(/\s+/g, ' ').trim().slice(0, n);
/** % xong gõ 40, 40%, 0,4 đều hiểu */
const pc = (c: Cell) => { const s = typeof c === 'string' ? c.replace('%', '').trim() : c, n = toNum(s); return !Number.isFinite(n) ? 0 : Math.min(100, Math.max(0, Math.round(typeof c === 'string' && c.includes('%') ? n : n <= 1 ? n * 100 : n))); };
const soNgay = (c: Cell) => { const n = c === '' || c === null || c === undefined ? NaN : toNum(typeof c === 'string' ? c.replace(/[^\d.,-]/g, '') : c); return Number.isFinite(n) ? Math.min(999, Math.max(0, Math.round(n))) : NaN; };
const maGon = (c: Cell) => text(c).replace(',', '.').trim().replace(/\.+$/, '');
export type DocRa = { ds: { id?: string; d: DuAn; /** bản lúc xuất file */ luc?: Luu }[]; /** đúng là file do web này xuất ra */ cua: boolean; /** số việc không có ngày, được xếp nối đuôi */ noiDuoi: number; /** chỗ người dùng nên xem lại, mỗi câu một ý */ ghiChu: string[] };
const QUA = (n: number) => new Error(`Bảng này có ${n} dòng việc, mỗi dự án chứa tối đa ${TOI_DA} dòng. Tách thành hai dự án rồi làm từng phần.`);
export async function docExcel(f: File): Promise<DocRa> {
  const l = await readBook(f, false, false, true), wt = l.find((s) => s.name === '_wt'), ds: DocRa['ds'] = [], nghi = l.find((s) => s.name === NGHI), ghiChu: string[] = [];
  for (const [i, r] of (wt?.rows ?? []).entries()) { let m: Record<string, unknown> | null = null; try { m = JSON.parse(String(r[0])); } catch { /* dòng lạ */ } const s = m && l.find((x) => x.name === m!.trang); if (m && s) { const g = mo(m as never), v = docLuc(r), luc = v && { ...goi(g), viec: v }; ds.push({ id: typeof m.id === 'string' ? m.id : undefined, d: docTrang(s, docNghi(nghi, i, m.lich, g, ghiChu), ghiChu, luc ? mo(luc).viec : []), ...(luc && { luc }) }); } }
  if (ds.length) return { ds, cua: true, noiDuoi: 0, ghiChu };
  for (const s of l) { const t = tuBang(s); if (t) { t.d.ten = (/^(sheet|trang tính|trang)\s*\d*$/i.test(s.name) ? f.name.replace(/\.[^.]+$/, '') : s.name).slice(0, 120); return { ds: [{ d: t.d }], cua: false, noiDuoi: t.noiDuoi, ghiChu: t.ghiChu }; } }
  throw new Error('Không thấy cột tên việc trong file. File cần có một dòng tiêu đề như: Công việc, Người phụ trách, Bắt đầu, Kết thúc.');
}
const docLuc = (r: Cell[]): string[] | null => { try { const l = JSON.parse(r.slice(1).map((c) => (typeof c === 'string' ? c : '')).join('')); return Array.isArray(l) && l.every((s) => typeof s === 'string') ? l : null; } catch { return null; } };
/** Ngày của việc đang chờ việc khác là ngày tính ra, không phải thứ ai sửa: thay bằng một ngày chung để khi so không tưởng là có sửa */
const TINH = '2000-01-01';
const chuanHoa = (d: DuAn, bd = (v: Viec) => v.bd): DuAn => { const m = lamSach(d); return { ...m, viec: m.viec.map((v, i) => ({ ...v, ten: chuoi(v.ten), nguoi: chuoi(v.nguoi, 80), ghi: chuoi(v.ghi, 500), bd: v.sau.length || m.viec[i + 1]?.cap > v.cap ? TINH : bd(v) })) }; };
/** Việc đặt đúng ngày nghỉ thì lịch và ô Excel đều lấy ngày làm kế tiếp */
const ngayLam = (c: Lich, s: string) => { const x = so(s); return c.lam(x) ? s : chu(buoc(c, x, 1)); };
/** Mở lại file đã xuất: ghép phần sửa trong file vào bản đang có trên web chứ không đè, kẻo mất phần vừa sửa trên web. Hai bên cùng sửa một ô thì theo file, vì người ta vừa chủ động mở file đó */
export function ghepFile(web: DuAn, x: { d: DuAn; luc?: Luu }, ghiChu: string[] = []): DuAn {
  if (!x.luc) return { ...x.d, nganh: web.nganh };
  // Bản lúc xuất ghi ngày làm kế tiếp, còn trên web có thể vẫn cất đúng ngày nghỉ: so theo lịch lúc xuất, kẻo tưởng một bên đã dời việc
  const luc = mo(x.luc), c = lichCua(luc), cu = new Map(luc.viec.map((v) => [v.id, v.bd])), w = chuanHoa(web, (v) => (ngayLam(c, v.bd) === cu.get(v.id) ? cu.get(v.id)! : v.bd)), bdW = new Map(w.viec.map((v, i) => [v.id, [v.bd, web.viec[i].bd]]));
  const m = mo(tron(x.luc, goi(chuanHoa(x.d)), goi(w))), ngay = new Map([web, x.d].flatMap((d) => xep(d).dong.map((r) => [r.v.id, r.bd] as const))), bo: Viec[] = [];
  const r = lamSach({ ...m, viec: m.viec.map((v) => { const y = bdW.get(v.id); return v.bd === TINH ? { ...v, bd: chu(ngay.get(v.id) ?? so(today())) } : y && y[0] === v.bd ? { ...v, bd: y[1] } : v; }) }, x.d.viec, bo); baoVong(bo, ghiChu); const k = xep(r); return { ...r, viec: r.viec.map((v, i) => (v.sau.length || k.dong[i].nhom ? { ...v, bd: chu(k.dong[i].bd) } : v)) };
}
/** Trang "Ngày nghỉ" người ta đã thêm, bớt ngày: so với danh sách lúc xuất file */
function docNghi(s: Sheet | undefined, i: number, lich: unknown, d: DuAn, ghiChu: string[]): DuAn {
  const cu = new Set(typeof lich === 'string' && lich ? lich.split(',').map(Number) : []), moi = new Set((s?.rows ?? []).map((r) => iso(r[i * 3])).filter(Boolean).map(so)); if (!cu.size || !moi.size) return d;
  const them = [...moi].filter((n) => !cu.has(n)), bo = new Set([...cu].filter((n) => !moi.has(n))), rieng = d.nghi.map(so); if (!them.length && !bo.size) return d;
  // Bỏ một ngày lễ nghĩa là công ty vẫn làm hôm đó: thôi lấy lịch lễ, giữ đúng những ngày còn ghi trong trang
  const boLe = [...bo].some((n) => !rieng.includes(n)), l = boLe && moi.size <= 60 ? [...moi] : [...rieng.filter((n) => !bo.has(n)), ...them]; if (boLe && moi.size > 60) ghiChu.push('Dự án kéo dài nhiều năm nên chưa bỏ riêng được ngày lễ đã xoá ở trang Ngày nghỉ');
  return { ...d, le: d.le && !(boLe && moi.size <= 60), nghi: [...new Set(l)].sort((a, b) => a - b).slice(0, 60).map(chu) };
}
function docTrang(s: Sheet, goc: DuAn, ghiChu: string[], luc: Viec[]): DuAn {
  const h = s.rows.findIndex((r) => chuoi(r[0]) === 'Mã' && r.some((c) => chuoi(c) === 'Số ngày')); if (h < 0) throw new Error(`Trang "${s.name}" không còn dòng tiêu đề Mã, Việc, Bắt đầu. Trả lại dòng đó rồi mở lại file.`);
  const o = s.rows[h].map((c) => chuoi(c)), at = (t: string) => o.indexOf(t), i = { ma: 0, ten: at('Việc'), bd: at('Bắt đầu'), ngay: at('Số ngày'), kt: at('Kết thúc'), xong: at('% xong'), sau: at('Sau việc'), cho: at('Chờ thêm'), ghi: at('Ghi chú'), id: at('_id'), goc: at('_goc') }, nguoi = i.ten + 1, co = new Set<string>(), theo = new Map<string, string>(), sau: string[] = [], de: { id: string; bd: string; kt: string }[] = [], tinh = new Map<string, string>(), hong = new Set<string>();
  const g = (r: Cell[], j: number): Cell => (j < 0 ? '' : r[j]), viec: Viec[] = [], c = xep(goc).c; let cap = 1, ngayHu = '';
  const dong = s.rows.map((r, j) => ({ r, f: s.f?.[j] })).slice(h + 1).filter(({ r }) => chuoi(g(r, i.ten))); if (dong.length > TOI_DA) throw QUA(dong.length);
  for (const { r, f } of dong) {
    const ten = chuoi(g(r, i.ten)), [id, k, kieu, luc] = String(g(r, i.id) ?? '').split('|'); cap = /^[012]$/.test(k ?? '') ? +k : Math.max(1, cap); const ma = id && !co.has(id) ? (co.add(id), id) : maMoi(co), wbs = maGon(r[0]); if (wbs && !theo.has(wbs)) theo.set(wbs, ma);
    const bd = iso(g(r, i.bd)), kt = iso(g(r, i.kt)), n = soNgay(g(r, i.ngay)), gc = String(g(r, i.goc) ?? '').split('/'), noi = text(g(r, i.sau)).trim(); sau.push(noi); for (const j of [i.bd, i.kt]) if (ngayLa(g(r, j))) ngayHu ||= text(g(r, j)).trim();
    // Ô vốn là công thức mà giờ là ngày gõ tay: người ta muốn việc nằm đúng ngày đó. Việc vốn tự do vừa được ghi thêm "Sau việc" mà ngày còn y nguyên thì để lịch tự xếp
    if (f) { const bdT = noi && bd && !f[i.bd] && (kieu === 'ct' || bd !== luc) ? bd : '', ktT = ma === id && kt && !f[i.kt] ? kt : ''; if (bdT || ktT) de.push({ id: ma, bd: bdT, kt: ktT }); else if (bd && noi && f[i.bd]) tinh.set(ma, bd); }
    if (!bd && noi && ngayOn(luc)) hong.add(ma);
    viec.push(viecMoi({ id: ma, ten, cap, nguoi: chuoi(g(r, nguoi), 80), bd: bd || (ngayOn(luc) ? luc : today()), ngay: Number.isFinite(n) ? n : bd && kt ? Math.max(1, dem(c, so(bd), so(kt))) : 1, xong: pc(g(r, i.xong)), cho: Math.min(365, Math.max(-99, Math.round(toNum(g(r, i.cho)) || 0))), ghi: chuoi(g(r, i.ghi), 500), goc: ma === id && ngayOn(gc[0]) && ngayOn(gc[1]) ? [gc[0], gc[1]] : null }));
  }
  const la = new Set<string>(); viec.forEach((v, j) => { v.sau = tachMa(sau[j], (m) => theo.has(m)).flatMap((m) => { const x = theo.get(m); if (!x) la.add(m); return x && x !== v.id ? [x] : []; }); });
  if (la.size) ghiChu.push(`Cột Sau việc có mã không khớp việc nào: ${[...la].slice(0, 3).join(', ')}`); if (ngayHu) ghiChu.push(`Có ô ngày không đọc được, ví dụ "${ngayHu.slice(0, 20)}". Ngày cần đủ ngày, tháng, năm`);
  const mat = viec.filter((v) => hong.has(v.id) && !v.sau.length); if (mat.length) ghiChu.push(`${mat.length} việc mất việc đứng trước vì dòng đó đã bị xoá trong file, web giữ nguyên ngày cũ: ${mat.slice(0, 2).map((v) => v.ten).join(', ')}`);
  const bo: Viec[] = []; let d = lamSach({ ...goc, viec: chuanCap(viec) }, luc, bo); baoVong(bo, ghiChu);
  // Dời việc trước có thể đẩy việc sau, nên đi vài vòng cho tới khi đứng yên
  for (let v = 0, con = !!de.length; con && v < 5; v++) { con = false; for (const x of de) for (const y of ['bd', 'kt'] as const) { const k = xep(d), r = k.dong.find((z) => z.v.id === x.id); if (!x[y] || !r || r.nhom) continue; const n = so(x[y]), moi = y === 'bd' ? doi(d, k, x.id, (k.c.lam(n) ? n : buoc(k.c, n, 1)) - r.bd) : n < r.bd || dem(k.c, r.bd, n) === r.v.ngay ? d : doiViec(d, x.id, { ngay: Math.min(999, Math.max(1, dem(k.c, r.bd, n))) }); if (moi !== d) { d = moi; con = true; } } }
  const khac = xep(d).dong.filter((r) => !r.nhom && tinh.has(r.v.id) && tinh.get(r.v.id) !== chu(r.bd)); if (khac.length) ghiChu.push(`${khac.length} việc có ngày khác với ngày đang hiện trong file, vì web xếp lại theo cột Sau việc. Ví dụ ${khac[0].v.ten}: file ghi ${ngayVN(so(tinh.get(khac[0].v.id)!))}, web xếp ${ngayVN(khac[0].bd)}`);
  return d;
}
/** Giai đoạn không giữ ngày riêng, không chờ ai, không có % riêng: tất cả tính từ các việc bên trong */
function lamSach(d: DuAn, uu?: Viec[], bo?: Viec[]): DuAn { const l = d.viec.map((v, i) => (d.viec[i + 1]?.cap > v.cap ? { ...v, sau: [], cho: 0, xong: 0, ngay: 1, goc: null } : v)), m = donSau({ ...d, viec: l }); return goVong(m, uu, bo); }
const baoVong = (bo: Viec[], ghiChu: string[]) => { if (bo.length) ghiChu.push(`${bo.length} việc có cột Sau việc làm hai việc chờ lẫn nhau, web đã bỏ đúng chỗ đó: ${bo.slice(0, 3).map((v) => v.ten).join(', ')}. Xem lại việc nào phải xong trước`); };

const TEN = /^(ten )?(cong viec|viec|hang muc|nhiem vu|noi dung|dau viec|hoat dong|giai doan|task|activity|muc)\b/, NG = /(nguoi|phu trach|thuc hien|bo phan|\bdoi\b|don vi thi cong|assignee|owner|\bpic\b|nhan su)/, BD = /(bat dau|khoi cong|tu ngay|ngay bd|\bstart|\bbegin)/, KT = /(ket thuc|hoan thanh|den ngay|ngay kt|\bfinish|\bend\b|\bhan\b|deadline)/, SN = /(so ngay|thoi luong|thoi gian|duration|\bdays\b|ngay cong)/, PC = /(%|tien do|ty le|phan tram|progress|complete)/, MA = /^(stt|tt|ma|wbs|so tt|id|no)\b/, LAMA = /^(X{0,3}(IX|IV|V?I{0,3})|[A-H])$/;
/** Bảng kế hoạch tự làm của người dùng: đoán cột theo tên */
export function tuBang(s: Sheet): { d: DuAn; noiDuoi: number; ghiChu: string[] } | null {
  const t = tableOf(s, headerAt(s.rows)), h = t.head.map((x) => key(x).trim()), dung = new Set<number>(), tim = (r: RegExp) => { const j = h.findIndex((x, i) => !dung.has(i) && r.test(x)); if (j >= 0) dung.add(j); return j; }, ten = tim(TEN); if (ten < 0) return null;
  const pcc = h.findIndex((x, i) => i !== ten && PC.test(x) && !/ngay/.test(x)); if (pcc >= 0) dung.add(pcc); const bd = tim(BD), kt = tim(KT), sn = tim(SN), ng = tim(NG), ma = tim(MA), ghi = tim(/ghi chu|note/), co = new Set<string>(), g = (r: Cell[], j: number): Cell => (j < 0 ? '' : r[j]); let noiDuoi = 0, truoc = '';
  const rows = t.rows.filter((r) => /\p{L}/u.test(chuoi(r[ten])) && !/^(tong|cong|tong cong)$/.test(key(chuoi(r[ten])))), trong = (r: Cell[]) => !iso(g(r, bd)) && !iso(g(r, kt)) && !ngayLa(g(r, bd)) && !ngayLa(g(r, kt)) && !Number.isFinite(soNgay(g(r, sn))), coNhom = rows.some((r) => !trong(r)) && rows.some(trong), sau = rows.map((r) => maGon(g(r, ma)));
  if (rows.length > TOI_DA) throw QUA(rows.length);
  // Bảng có việc bắt đầu hay kết thúc vào Chủ nhật thì công ty đó làm cả tuần
  const oNgay = rows.flatMap((r) => [g(r, bd), g(r, kt)]), hu = oNgay.filter(ngayLa), caTuan = oNgay.some((x) => { const s = iso(x); return !!s && new Date(so(s) * 864e5).getUTCDay() === 0; }), nen = duAnMoi({ tuan: caTuan ? 'all' : 'mon-sat' }), c = xep(nen).c;
  const viec = rows.map((r, i): Viec => {
    const a = iso(g(r, bd)), b = iso(g(r, kt)), n = soNgay(g(r, sn)), id = maMoi(co), m = sau[i], cap = /^\d+(\.\d+)+$/.test(m) ? Math.min(2, m.split('.').length - 1) : LAMA.test(m) || (coNhom && trong(r)) || (/^\d+$/.test(m) && sau.some((x) => x.startsWith(`${m}.`))) ? 0 : 1, nho = cap === 0 && coNhom && trong(r);
    const v = viecMoi({ id, ten: chuoi(r[ten]), cap, nguoi: chuoi(g(r, ng), 80), ghi: chuoi(g(r, ghi), 500), xong: pc(g(r, pcc)), bd: a || (b && so(b) ? b : today()), ngay: a && b ? Math.max(1, dem(c, so(a), so(b))) : Number.isFinite(n) ? n : 1 });
    if (b && !a && Number.isFinite(n) && n > 1) { let x = so(b), y = n - 1; while (y > 0) { x--; if (c.lam(x)) y--; } v.bd = chu(x); }
    if (!nho && !a && !b) { if (truoc) v.sau = [truoc]; noiDuoi++; } if (!nho) truoc = id; return v;
  });
  // Việc nằm trước giai đoạn đầu tiên (hoặc bảng không chia giai đoạn) thì đứng riêng, kẻo việc đầu bảng bị coi là giai đoạn chứa các việc sau
  const dauNhom = viec.findIndex((v) => v.cap === 0), het = dauNhom < 0 ? viec.length : dauNhom; for (let i = 0; i < het; i++) viec[i].cap = Math.max(0, viec[i].cap - 1);
  const d = boChot(lamSach({ ...nen, viec: chuanCap(viec) })), k = xep(d), ghiChu: string[] = [], nguoc = rows.filter((r) => { const a = iso(g(r, bd)), b = iso(g(r, kt)); return a && b && a > b; }).length, lechNgay = rows.filter((r, i) => { const a = iso(g(r, bd)), b = iso(g(r, kt)), x = k.dong[i]; return !x.nhom && !(a && b && a > b) && ((a && so(a) !== x.bd) || (a && b && so(b) !== x.kt)); }).length;
  if (hu.length) ghiChu.push(`${hu.length} ô ngày không đọc được, ví dụ "${text(hu[0]).trim().slice(0, 20)}". Ngày cần đủ ngày, tháng, năm`); if (noiDuoi) ghiChu.push(`${noiDuoi} việc chưa có ngày nên được xếp nối tiếp nhau`); if (nguoc) ghiChu.push(`${nguoc} việc ghi ngày kết thúc trước ngày bắt đầu, đang tính là một ngày`);
  if (lechNgay) ghiChu.push(`${lechNgay} việc có ngày rơi vào ngày nghỉ, lịch đã lấy ngày làm gần nhất. Công ty vẫn làm những ngày đó thì đổi trong Cài đặt`); if (caTuan) ghiChu.push('Bảng có việc rơi vào Chủ nhật nên lịch đang tính làm cả tuần, đổi được trong Cài đặt');
  return { d, noiDuoi, ghiChu };
}
export const tuDan = (s: string) => { const rows = fromPaste(s); return tuBang({ name: 'Dán', rows }) ?? (rows.length ? tuBang({ name: 'Dán', rows: [cotDoan(rows), ...rows] }) : null); };
/** Dán thiếu dòng tiêu đề: cột đầu toàn số thứ tự thì tên việc nằm ở cột kế bên */
const cotDoan = (rows: Cell[][]) => { const n = Math.max(...rows.map((r) => r.length)), stt = n > 1 && rows.every((r) => !/\p{L}{2}/u.test(chuoi(r[0]))) ? ['STT'] : [], t = [...stt, 'Công việc', 'Người phụ trách', 'Bắt đầu', 'Kết thúc', 'Số ngày']; return Array.from({ length: n }, (_, i) => t[i] ?? `Cột ${i + 1}`); };
