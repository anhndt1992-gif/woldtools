// Máy chủ giả cho phần tài khoản: có phiên đăng nhập và bảng sổ tay, tất cả nằm trong bộ nhớ của phép thử. Không đụng cơ sở dữ liệu thật.
const ID = '11111111-1111-4111-8111-111111111111', b64 = (x) => Buffer.from(JSON.stringify(x)).toString('base64url');
export async function mayGia(ctx, { muc = [] } = {}) {
  const may = { muc: new Map(muc.map((x, i) => [x.id, { xoa: false, sua_luc: new Date(Date.now() - 6e4).toISOString(), nhan_luc: new Date(Date.now() - 6e4 + i).toISOString(), ...x }])), goi: [], ngat: false, /** máy chủ lặng lẽ không nhận dự án */ tuChoi: false };
  const user = { id: ID, aud: 'authenticated', role: 'authenticated', email: 'thu.gantt@example.com', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() }, exp = Math.floor(Date.now() / 1000) + 36000;
  const phien = { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: ID, exp, role: 'authenticated', session_id: ID })}.x`, refresh_token: 'x', token_type: 'bearer', expires_in: 36000, expires_at: exp, user };
  await ctx.addInitScript((p) => { if (!localStorage.getItem('thu:da-vao')) { localStorage.setItem('thu:da-vao', '1'); localStorage.setItem('wt-phien', p); } }, JSON.stringify(phien));
  await ctx.route(/\/(rest|auth|functions)\/v1\//, async (r) => {
    const q = r.request(), u = new URL(q.url()), j = (x, status = 200) => r.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, body: JSON.stringify(x) }); if (q.method() === 'OPTIONS') return j({});
    if (may.ngat) return r.abort(); may.goi.push(`${q.method()} ${u.pathname}`);
    if (u.pathname.endsWith('/auth/v1/user')) return j(user);
    if (u.pathname.endsWith('/muc_luu')) {
      if (q.method() === 'GET') { const s = Date.parse(u.searchParams.get('nhan_luc')?.replace(/^gt\./, '') ?? 0) || 0; return j([...may.muc.values()].filter((x) => Date.parse(x.nhan_luc) > s).sort((a, b) => a.nhan_luc.localeCompare(b.nhan_luc))); }
      const l = q.postDataJSON(), nhan = []; for (const x of Array.isArray(l) ? l : [l]) { if (may.tuChoi && x.loai === 'du_an' && !x.xoa) continue; const c = may.muc.get(x.id); if (c && c.sua_luc > x.sua_luc) continue; may.muc.set(x.id, { ...x, du_lieu: x.xoa ? {} : x.du_lieu, nhan_luc: new Date().toISOString() }); nhan.push({ id: x.id }); } return j(nhan, 201);
    }
    if (u.pathname.endsWith('/ho_so')) return j({ ten: 'Người Thử', vai_tro: 'nguoi_dung', khoa: false }); return j([]);
  });
  may.duAn = () => [...may.muc.values()].filter((x) => x.loai === 'du_an' && !x.xoa); return may;
}
