/* Phần chạy nền của app WoldTools: giữ bản sao để mất mạng vẫn mở được, và nhận file được chia sẻ từ app khác.
   - Trang luôn lấy từ mạng trước, nên web cập nhật là thấy ngay. Bản sao chỉ dùng khi mất mạng hoặc mạng quá chậm.
   - Mã, phông chữ có tên đổi theo nội dung nên lấy từ bộ nhớ trước, không sợ cũ.
   - Không đụng tới Supabase, /api, trang tài khoản và trang quản trị.
   Sửa file này thì không cần làm gì thêm. Chỉ đổi PHIEN_BAN khi đổi cách cất giữ: mọi bản sao cũ sẽ bị xoá.
   Muốn gỡ hẳn khỏi mọi máy, thay cả file bằng ba dòng sau rồi đưa lên web:
     addEventListener('install', () => skipWaiting());
     addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((n) => n.startsWith('wt-')).map((n) => caches.delete(n))))
       .then(() => registration.unregister()))); */
const PHIEN_BAN = 'v1';
const TRANG = `wt-trang-${PHIEN_BAN}`, MA = `wt-ma-${PHIEN_BAN}`, NGOAI = `wt-ngoai-${PHIEN_BAN}`, NHAN = 'wt-nhan';
const GOC = self.location.origin, SO = `${GOC}/__wt`, CDN = 'https://cdn.jsdelivr.net';
const CHO = 4000, TOI_DA = 320, TOI_DA_NGOAI = 40, SAU_GIO = 6 * 36e5;
/** Tên file đã gắn với nội dung hoặc phiên bản */
const CO_DINH = /^\/(_next\/static|vendor|fonts|models)\/|^\/icon\/bo-/;
/** File lẻ có thể đổi nội dung mà giữ nguyên tên */
const TEP_LE = /^\/(icon|mau|ung-ho)\/.+\.\w+$|^\/(favicon\.ico|icon\.svg|apple-icon\.png|manifest\.webmanifest)$/;
const RIENG = /^\/(quan-tri|tai-khoan|dang-nhap)(\/|$)/;

const mo = (ten) => caches.open(ten).catch(() => null);
const tim = async (ten, k) => { try { return await (await caches.open(ten)).match(k, { ignoreVary: true }); } catch { return undefined; } };
const cat = async (ten, k, r) => { try { await (await caches.open(ten)).put(k, r); return true; } catch { return false; /* hết chỗ: web vẫn chạy bằng mạng */ } };
const khoa = (u) => u.origin + (u.pathname.replace(/\/+$/, '') || '/');
const json = (o) => new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json' } });
const laHtml = (r) => /text\/html/.test(r.headers.get('content-type') ?? '');
const tot = (r) => r.status === 200 && !r.redirected && (r.type === 'basic' || r.type === 'cors');
/** Mã, phông, kiểu chữ mà một đoạn HTML, JS hay CSS nhắc tới. Trên Vercel các file này nằm trong static/immutable/, chạy ở máy thì nằm thẳng trong static/ */
const quet = (s, tu = GOC) => new Set(Array.from(s.replace(/<script[^>]*nomodule[^>]*>/gi, '').matchAll(/(static\/|\.\.\/)((?:[\w-]+\/)?(?:chunks|css|media)\/[\w.~-]+\.\w+)/g), (m) => (m[1] === '../' ? new URL(m[0], tu).href : `${GOC}/_next/static/${m[2]}`)));
/** Mã bản dựng Next ghi ở cuối gói dữ liệu gốc của trang */
const banDung = (s) => /\\"b\\":\\"([\w-]{6,40})\\"\}\\n"/.exec(s)?.[1] ?? '';

/** Sổ ghi nhỏ: đang ở bản web nào, đã "lưu sẵn" lúc nào */
const doc = async () => { try { return (await (await tim(TRANG, SO))?.json()) ?? {}; } catch { return {}; } };
const ghiSo = async (o) => cat(TRANG, SO, new Response(JSON.stringify({ ...(await doc()), ...o })));

/** Cất một trang HTML. Trang bị cắt giữa chừng thì bỏ */
async function catTrang(k, r, s) {
  if (!s.includes('</html>')) return false;
  const h = new Headers(r.headers); for (const x of ['content-encoding', 'content-length', 'vary', 'link']) h.delete(x);
  const ban = banDung(s); h.set('x-wt-luc', String(Date.now())); h.set('x-wt-ban', ban);
  return cat(TRANG, k, new Response(s, { headers: h }));
}
const giuDuoc = (k) => !RIENG.test(new URL(k).pathname);
async function nhanTrang(k, r) { // gọi khi vừa có trang mới từ mạng
  if (!tot(r) || !laHtml(r) || !giuDuoc(k)) return;
  const s = await r.text(), ban = banDung(s);
  if (await catTrang(k, r, s) && ban && (await doc()).ban !== ban) await banMoi(ban);
}
/** Web vừa cập nhật: máy nào đã "lưu sẵn" thì tải lại các trang đó theo bản mới, rồi bỏ mã không còn trang nào dùng */
let dangDoi = false;
async function banMoi(ban) {
  const c = await mo(TRANG), n = self.navigator.connection, { luc } = await doc(); if (!c || dangDoi || (luc && (n?.saveData || n?.type === 'cellular'))) return; // đang dùng 4G thì để dành tới lúc có Wi-Fi
  dangDoi = true;
  try {
    if (luc) for (const q of await c.keys()) { const r = q.url === SO ? null : await c.match(q); if (r && r.headers.get('x-wt-ban') !== ban) await luuTrang(q.url, ban).catch((x) => { if (/^(200|404|410)$/.test(x.message)) return c.delete(q); throw x; }); } // trang đã dời hay đã bỏ thì xoá bản cũ, đừng để nó chặn các trang sau
    await ghiSo(luc ? { ban, luc: Date.now() } : { ban }); await don();
  } catch { /* mất mạng giữa chừng: chưa ghi bản mới nên lần sau làm tiếp */ } finally { dangDoi = false; }
}

/** Chờ mạng tối đa CHO mili giây; quá thì dùng bản sao, không có bản sao thì chờ tiếp */
async function mangTruoc(mang, saoLuu) {
  let r; try { r = await Promise.race([mang, new Promise((ok) => { setTimeout(ok, CHO); })]); if (r && r.status < 500) return r; } catch { /* mất mạng */ }
  const b = await saoLuu(); if (b) return b;
  return r ?? mang;
}
function trang(e, k) {
  const mang = (async () => (await e.preloadResponse) || fetch(e.request))();
  e.waitUntil(mang.then((r) => nhanTrang(k, r.clone())).catch(() => {}));
  return mangTruoc(mang, () => tim(TRANG, k)).catch(() => ngoaiTuyen());
}
/** Next xin dữ liệu khi bấm liên kết. Dữ liệu này nằm sẵn trong HTML của trang nên lúc mất mạng thì lấy ra từ đó */
function duLieu(e, k) {
  const mang = fetch(e.request);
  e.waitUntil(mang.then(async (r) => {
    if (!r.ok || !giuDuoc(k)) return; const cu = await tim(TRANG, k);
    if (cu && Date.now() - +cu.headers.get('x-wt-luc') < SAU_GIO && cu.headers.get('x-wt-ban') === (await doc()).ban) return;
    await nhanTrang(k, await fetch(k, { headers: { accept: 'text/html' }, cache: 'no-cache' }));
  }).catch(() => {}));
  return mangTruoc(mang, async () => { const r = await tim(TRANG, k), s = r && tuHtml(await r.text()); return s ? new Response(s, { headers: { 'content-type': 'text/x-component' } }) : undefined; }).catch(() => Response.error());
}
function tuHtml(s) {
  let ra = '';
  try { for (const m of s.matchAll(/<script[^>]*>self\.__next_f\.push\((\[[\s\S]*?\])\)<\/script>/g)) { const [loai, chu] = JSON.parse(m[1]); if (loai === 1) ra += chu; else if (loai > 1) return ''; } } catch { return ''; }
  return ra;
}
async function coDinh(e, u) {
  const k = u.origin + u.pathname, cu = await tim(MA, k); if (cu) return cu;
  const r = await fetch(e.request);
  // Máy chủ thử nghiệm không đánh dấu immutable: không giữ, kẻo sửa mã mà không thấy đổi
  if (tot(r) && !laHtml(r) && (/immutable/.test(r.headers.get('cache-control') ?? '') || u.pathname.startsWith('/models/'))) e.waitUntil(cat(MA, k, r.clone()));
  return r;
}
async function thuVienNgoai(e, u) {
  const cu = await tim(NGOAI, u.href); if (cu) return cu;
  let r; try { r = await fetch(u.href, { mode: 'cors', credentials: 'omit' }); } catch { return fetch(e.request); }
  if (tot(r)) { const b = r.clone(); e.waitUntil((async () => { await cat(NGOAI, u.href, b); await gioiHan(NGOAI, TOI_DA_NGOAI); })()); }
  return r;
}
function tepLe(e, k) {
  const mang = fetch(e.request); e.waitUntil(mang.then((r) => (tot(r) && !laHtml(r) ? cat(MA, k, r.clone()) : 0)).catch(() => {}));
  return mangTruoc(mang, () => tim(MA, k)).catch(() => Response.error());
}
async function gioiHan(ten, n) { const c = await mo(ten), l = c ? await c.keys() : []; for (const q of l.filter((x) => x.url !== SO).slice(0, Math.max(0, l.length - n))) await c.delete(q); }

/* Lưu sẵn: trang /tai-app gửi lần lượt từng địa chỉ kèm header x-wt-viec, nhận lại số byte vừa cất */
let luot = '', dang = new Map();
const mot = (k, viec) => { if (!dang.has(k)) dang.set(k, viec()); return dang.get(k); };
const lay = async (k) => { const r = await fetch(k, { headers: { accept: '*/*' }, cache: 'no-cache' }); if (!tot(r)) throw new Error(String(r.status)); return r; };
const giu = async (ten, k, r) => { if (!(await cat(ten, k, r))) throw new Error('het-cho'); };
/** Cất một file mã, rồi cất tiếp những file mà nó gọi tới */
const luuMa = (k) => mot(k, async () => {
  let r = await tim(MA, k), n = 0;
  if (!r) { r = await fetch(k); if (r.status === 404) return 0; if (!tot(r)) throw new Error(String(r.status)); if (laHtml(r)) return 0; const b = await r.clone().blob(); n = b.size; await giu(MA, k, r.clone()); }
  return /\.(js|css)$/.test(k) ? n + await luuHet(quet(await r.text(), k)) : n;
});
/** Mỗi file chỉ đi một lần; hai file gọi vòng nhau thì không chờ nhau */
async function luuHet(l) { const moi = [...l].filter((k) => !dang.has(k)); return (await Promise.all(moi.map(luuMa))).reduce((a, b) => a + b, 0); }
async function luuTrang(k, l) {
  if (luot !== l) { luot = l; dang = new Map(); }
  const r = await lay(k); if (!laHtml(r)) return luuFile(k);
  const s = await r.text(), ma = quet(s); if (!ma.size) throw new Error('ma'); // thà báo chưa lưu được còn hơn báo xong mà mất mạng không mở nổi
  if (!(await catTrang(k, r, s))) throw new Error('het-cho');
  return s.length + await luuHet(ma);
}
async function luuFile(k) { if (await tim(MA, k)) return 0; const r = await lay(k), n = (await r.clone().blob()).size; await giu(MA, k, r); return n; }
async function viecLuu(q, u) {
  const v = q.headers.get('x-wt-viec'), k = khoa(u);
  try {
    if (v === 'tinh-trang') return json({ ok: true, ...(await doc()) });
    if (v === 'xong') { await ghiSo({ luc: Date.now() }); await don(); return json({ ok: true }); }
    if (v === 'xoa') { await Promise.all([TRANG, MA, NGOAI].map((n) => caches.delete(n))); dang = new Map(); return json({ ok: true }); }
    return json({ ok: true, byte: await (CO_DINH.test(u.pathname) || TEP_LE.test(u.pathname) ? luuFile(k) : luuTrang(k, v)) });
  } catch (x) { dang = new Map(); return json({ ok: false, loi: x?.message === 'het-cho' ? 'het-cho' : 'mang' }); }
}
/** Bỏ mã mà không trang nào đang giữ còn dùng */
async function don() {
  try {
    await gioiHan(TRANG, TOI_DA);
    const t = await caches.open(TRANG), m = await caches.open(MA), can = new Set(), cho = [];
    const them = (s, tu) => { for (const x of quet(s, tu)) if (!can.has(x)) { can.add(x); cho.push(x); } };
    for (const q of await t.keys()) if (q.url !== SO) them(await (await t.match(q)).text());
    while (cho.length) { const x = cho.pop(); if (/\.(js|css)$/.test(x)) { const r = await m.match(x); if (r) them(await r.text(), x); } }
    if (!can.size) return; // không đọc ra file mã nào là do cách đặt tên đã đổi, đừng xoá nhầm
    for (const q of await m.keys()) if (q.url.startsWith(`${GOC}/_next/static/`) && !can.has(q.url)) await m.delete(q);
  } catch { /* lần sau dọn tiếp */ }
}

/* Nhận file từ nút Chia sẻ của điện thoại: cất tạm rồi về trang chủ, trang chủ lấy ra và xoá ngay (xem src/lib/nhan-file.ts) */
async function nhanFile(q) {
  let n = 0;
  try {
    const f = await q.formData(), c = await caches.open(NHAN), l = f.getAll('file').filter((x) => x instanceof File && x.size);
    if (!l.length) { const chu = ['tieu_de', 'chu', 'lien_ket'].map((x) => f.get(x)).filter((x, i, a) => typeof x === 'string' && x.trim() && a.indexOf(x) === i).join('\n'); if (chu) l.push(new File([chu], 'noi-dung-chia-se.txt', { type: 'text/plain' })); }
    for (const x of await c.keys()) await c.delete(x);
    for (const x of l) await c.put(`${GOC}/nhan-file/${n++}`, new Response(x, { headers: { 'content-type': x.type || 'application/octet-stream', 'x-ten': encodeURIComponent(x.name) } }));
  } catch { n = 0; }
  return Response.redirect(`${GOC}/?nhan=${n}`, 303);
}

/** Trang hiện ra khi mất mạng mà chưa có bản sao */
async function ngoaiTuyen() {
  const an = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), l = []; let nha = false;
  try { const c = await caches.open(TRANG); for (const q of await c.keys()) { const p = new URL(q.url).pathname; if (p === '/') nha = true; else if (p.startsWith('/cong-cu/') && l.length < 12) { const t = /<h1[^>]*>([^<]+)</.exec(await (await c.match(q)).text())?.[1]; if (t) l.push(`<li><a href="${an(p)}">${t}</a></li>`); } } } catch { /* chưa có gì */ }
  const s = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Đang mất mạng | WoldTools</title><script>try{var m=localStorage.getItem('wt:mau');if(m==='toi'||(m==='may'&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.dataset.mau='toi'}catch(e){}</script><style>
*{box-sizing:border-box}body{margin:0;background:#f1f4f9;color:#18213a;font:400 16px/1.55 "Segoe UI",system-ui,sans-serif}main{max-width:560px;margin:0 auto;padding:48px 20px}
h1{font-size:1.5rem;line-height:1.25;margin:20px 0 8px}h2{font-size:1.05rem;margin:28px 0 8px}p{margin:0;color:#525d75}.nut{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}
button,.nut a{font:600 1rem/1.25 inherit;font-family:inherit;min-height:44px;padding:10px 20px;border-radius:8px;border:1px solid #1f3fae;background:#1f3fae;color:#fff;cursor:pointer;text-decoration:none}.nut a{background:#fff;color:#1f3fae;border-color:#b3bed3}
ul{margin:0;padding:0;list-style:none;background:#fff;border:1px solid #d5dce8;border-radius:8px}li+li{border-top:1px solid #e6ebf3}li a{display:block;padding:11px 14px;color:#1f3fae;text-decoration:none}svg{width:44px;height:44px;display:block}:focus-visible{outline:3px solid #4f6fd6;outline-offset:2px}
[data-mau=toi]{color-scheme:dark}[data-mau=toi] body{background:#10172a;color:#e7ebf5}[data-mau=toi] p{color:#a9b4cd}[data-mau=toi] button{background:#3559d8;border-color:#3559d8}[data-mau=toi] .nut a{background:#1a2338;color:#9db4ff;border-color:#475784}[data-mau=toi] ul{background:#1a2338;border-color:#2f3b5a}[data-mau=toi] li+li{border-color:#27324d}[data-mau=toi] li a{color:#9db4ff}
</style></head><body><main><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M2 5.5h10.500l3.500 4.500h14v18H2z" fill="#1f3fae"/><path d="M6.700 14.500l3 9 3.700-8.500 3.700 8.500 3-9" fill="none" stroke="#fff" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"/><circle cx="24.700" cy="22.200" r="2" fill="#ffe45c"/></svg>
<h1>Đang mất mạng</h1><p>Trang này chưa được lưu trong máy nên cần có mạng để mở lần đầu.</p><div class="nut"><button type="button" onclick="location.reload()">Thử lại</button>${nha ? '<a href="/">Về trang chủ</a>' : ''}</div>${l.length ? `<h2>Vẫn mở được khi mất mạng</h2><ul>${l.join('')}</ul>` : ''}</main><script>addEventListener('online',function(){location.reload()})</script></body></html>`;
  return new Response(s, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'" } });
}

self.addEventListener('install', () => {}); // bản mới đứng chờ, không chen vào lúc người dùng đang làm dở
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith('wt-') && ![TRANG, MA, NGOAI, NHAN].includes(n)) await caches.delete(n);
  await self.registration.navigationPreload?.enable().catch(() => {});
  await self.clients.claim(); await don();
})()));
self.addEventListener('message', (e) => {
  const d = e.data ?? {};
  if (d.viec === 'nhan-quyen') self.skipWaiting();
  // Lần đầu vào web, trang tải xong trước khi có phần chạy nền này: cất bù những gì trang đã dùng
  if (d.viec === 'giu' && Array.isArray(d.ma)) e.waitUntil((async () => {
    for (const k of new Set([`${GOC}/`, khoa(new URL(String(d.trang), GOC))])) if (k.startsWith(GOC)) await fetch(k, { headers: { accept: 'text/html' } }).then((r) => nhanTrang(k, r)).catch(() => {});
    for (const x of d.ma.slice(0, 200)) { const u = new URL(String(x), GOC); if (u.origin === GOC && CO_DINH.test(u.pathname) && !(await tim(MA, GOC + u.pathname))) await fetch(u).then((r) => (tot(r) && !laHtml(r) && /immutable/.test(r.headers.get('cache-control') ?? '') ? cat(MA, GOC + u.pathname, r) : 0)).catch(() => {}); }
  })());
});
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url), nha = u.origin === GOC;
  if (nha && q.method === 'POST' && u.pathname === '/nhan-file') return e.respondWith(nhanFile(q));
  if (q.method !== 'GET' || q.headers.has('range')) return;
  if (u.origin === CDN) { if (!/traineddata/.test(u.pathname)) e.respondWith(thuVienNgoai(e, u)); return; } // mẫu nhận chữ do Tesseract tự cất
  if (!nha || /^\/(api\/|_vercel\/|sw\.js$)/.test(u.pathname)) return;
  if (q.headers.has('x-wt-viec')) return e.respondWith(viecLuu(q, u));
  if (q.mode === 'navigate') return e.respondWith(trang(e, khoa(u)));
  if (q.headers.get('rsc') === '1') { if (!q.headers.has('next-router-prefetch')) e.respondWith(duLieu(e, khoa(u))); return; }
  if (CO_DINH.test(u.pathname)) return e.respondWith(coDinh(e, u));
  if (TEP_LE.test(u.pathname)) e.respondWith(tepLe(e, khoa(u)));
});
