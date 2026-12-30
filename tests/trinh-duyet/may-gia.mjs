// Máy chủ giả cho phần tài khoản: có phiên đăng nhập, bảng sổ tay và hạn dùng thử, tất cả nằm trong bộ nhớ của phép thử. Không đụng cơ sở dữ liệu thật.
const NGAY = 864e5, ID = '11111111-1111-4111-8111-111111111111', b64 = (x) => Buffer.from(JSON.stringify(x)).toString('base64url');
/** han: 'chua' chưa bấm bắt đầu, 'con' còn hạn, 'het' đã hết, 'mo' mở hẳn, 'quan-tri' */
export async function mayGia(ctx, { han = 'con', muc = [], conGio = 53, dungThu = [] } = {}) {
  const may = { muc: new Map(muc.map((x, i) => [x.id, { xoa: false, sua_luc: new Date(Date.now() - 6e4).toISOString(), nhan_luc: new Date(Date.now() - 6e4 + i).toISOString(), ...x }])), han, goi: [], cap: [], ngat: false, /** quá hạn hơn một ngày: máy chủ thật lặng lẽ không nhận dự án */ tuChoi: false, denLuc: Date.now() + conGio * 36e5 };
  const user = { id: ID, aud: 'authenticated', role: 'authenticated', email: 'thu.gantt@example.com', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() }, exp = Math.floor(Date.now() / 1000) + 36000;
  const phien = { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: ID, exp, role: 'authenticated', session_id: ID })}.x`, refresh_token: 'x', token_type: 'bearer', expires_in: 36000, expires_at: exp, user };
  await ctx.addInitScript((p) => { if (!localStorage.getItem('thu:da-vao')) { localStorage.setItem('thu:da-vao', '1'); localStorage.setItem('wt-phien', p); } }, JSON.stringify(phien));
  const quyen = () => { const h = may.han; return { quan_tri: h === 'quan-tri', con: h === 'quan-tri' || h === 'mo' || (h === 'con' && may.denLuc > Date.now()), bat_dau: h === 'chua' || h === 'quan-tri' ? null : new Date(Date.now() - 19 * 36e5).toISOString(), den: h === 'con' ? new Date(may.denLuc).toISOString() : h === 'het' ? new Date(Date.now() - 36e5).toISOString() : null, luc: new Date().toISOString() }; };
  await ctx.route(/\/(rest|auth|functions)\/v1\//, async (r) => {
    const q = r.request(), u = new URL(q.url()), j = (x, status = 200) => r.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, body: JSON.stringify(x) }); if (q.method() === 'OPTIONS') return j({});
    if (may.ngat) return r.abort(); may.goi.push(`${q.method()} ${u.pathname}`);
    if (u.pathname.endsWith('/auth/v1/user')) return j(user); if (u.pathname.endsWith('/rpc/quyen_dung')) return j(quyen()); if (u.pathname.endsWith('/rpc/bat_dau_dung_thu')) { if (may.han === 'chua') { may.han = 'con'; may.denLuc = Date.now() + 3 * NGAY; } return j(quyen()); }
    if (u.pathname.endsWith('/muc_luu')) {
      if (q.method() === 'GET') { const s = Date.parse(u.searchParams.get('nhan_luc')?.replace(/^gt\./, '') ?? 0) || 0; return j([...may.muc.values()].filter((x) => Date.parse(x.nhan_luc) > s).sort((a, b) => a.nhan_luc.localeCompare(b.nhan_luc))); }
      const l = q.postDataJSON(), nhan = []; for (const x of Array.isArray(l) ? l : [l]) { if (may.tuChoi && x.loai === 'du_an' && !x.xoa) continue; const c = may.muc.get(x.id); if (c && c.sua_luc > x.sua_luc) continue; may.muc.set(x.id, { ...x, du_lieu: x.xoa ? {} : x.du_lieu, nhan_luc: new Date().toISOString() }); nhan.push({ id: x.id }); } return j(nhan, 201);
    }
    if (u.pathname.endsWith('/rpc/ds_dung_thu')) return j(dungThu); if (u.pathname.endsWith('/rpc/cap_quyen')) { may.cap.push(q.postDataJSON()); return j(null); } if (u.pathname.endsWith('/rpc/phan_tich')) return j({ code: 'PGRST202', message: 'không có trong máy giả' }, 404);
    if (u.pathname.endsWith('/ho_so')) return j({ ten: 'Người Thử', vai_tro: may.han === 'quan-tri' ? 'quan_tri' : 'nguoi_dung', khoa: false }); return j([]);
  });
  may.duAn = () => [...may.muc.values()].filter((x) => x.loai === 'du_an' && !x.xoa); return may;
}
