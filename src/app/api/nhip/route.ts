/** Vercel gọi mỗi ngày một lần: dọn dữ liệu cũ và giữ cơ sở dữ liệu miễn phí không bị tạm dừng vì ít người dùng */
export const dynamic = 'force-dynamic';
export const maxDuration = 30;
export async function GET(r: Request) {
  const k = process.env.CRON_SECRET; if (k && r.headers.get('authorization') !== `Bearer ${k}`) return Response.json({ loi: 'Không được phép' }, { status: 401 });
  const u = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_KEY; if (!u || !key) return Response.json({ ok: true, co_so_du_lieu: 'chưa nối' });
  const h = { apikey: key, 'Content-Type': 'application/json' }, one = (p: string, body?: string) => fetch(`${u}/rest/v1/${p}`, { method: body ? 'POST' : 'GET', headers: h, body, cache: 'no-store', signal: AbortSignal.timeout(20000) });
  try { const n = await one('rpc/nhip', '{}'); if (!n.ok) throw new Error(`${n.status} ${(await n.text()).slice(0, 200)}`); for (let i = 0; i < 4; i++) await (await one(`thong_bao?select=id&limit=1&offset=${i}`)).text(); return Response.json({ ok: true, ...(await n.json()) }); }
  catch (e) { console.error('nhip', e); return Response.json({ ok: false }, { status: 502 }); }
}
