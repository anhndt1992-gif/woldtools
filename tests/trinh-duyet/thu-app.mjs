// App cài được: manifest, phần chạy nền (sw.js), dùng khi mất mạng, nhận file chia sẻ, trang /tai-app. Phần sw.js chỉ thử được trên bản dựng (next start).
import http from 'node:http';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { BASE, eq, F, has, ok, tranNgang, thu } from './khung.mjs';
/** Lỗi mạng do chính phép thử gây ra */
const LOI = /Failed to load resource|Failed to fetch|net::ERR|HTTP 503|network error|Load failed|RSC payload/i;

/** Cửa trung gian đứng trước web: cắt mạng, làm chậm, đổi nội dung sw.js, giả bản web mới */
async function cua(fn) {
  const c = { mang: 'co', sw: (s) => s, html: (s) => s, /** đặt mã trong static/immutable/ như trên Vercel */ vercel: false, dem: 0 }, g = new URL(BASE);
  const s = http.createServer((q, r) => {
    if (c.mang === 'dut' || (c.mang === 'chap' && ++c.dem % 25 === 0)) return q.socket.destroy();
    const di = () => { const p = http.request({ host: g.hostname, port: g.port, path: c.vercel ? q.url.replace('/static/immutable/', '/static/') : q.url, method: q.method, headers: { ...q.headers, host: g.host, 'accept-encoding': 'identity', 'if-none-match': '', 'if-modified-since': '' } }, (x) => {
      const vc = (f) => (s) => f(s).replace(/static\/(chunks|media)\//g, 'static/immutable/$1/'), laMa = c.vercel && /javascript|css|x-component/.test(x.headers['content-type']) && q.url !== '/sw.js', sua = q.url === '/sw.js' ? c.sw : /text\/html/.test(x.headers['content-type']) ? (c.vercel ? vc(c.html) : c.html) : laMa ? vc((s) => s) : null; if (!sua) { r.writeHead(x.statusCode, x.headers); x.pipe(r); return; }
      const b = []; x.on('data', (d) => b.push(d)).on('end', () => { const h = { ...x.headers }; delete h['content-length']; delete h.etag; r.writeHead(x.statusCode, h); r.end(sua(Buffer.concat(b).toString('utf8'))); });
    }); p.on('error', () => q.socket.destroy()); q.pipe(p); };
    if (c.mang === 'cham' && !/^\/_next|\.\w+$/.test(q.url)) setTimeout(di, 12000); else di();
  });
  await new Promise((xong) => { s.listen(0, 'localhost', xong); }); c.url = `http://localhost:${s.address().port}`;
  try { await fn(c); } finally { s.closeAllConnections(); s.close(); }
}
/** Mở trang, chờ sw.js nắm quyền và cất xong những gì trang vừa dùng */
async function san(p, url) {
  await p.goto(url); await p.evaluate(async () => { localStorage.setItem('wt:sw', '1'); await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }); await navigator.serviceWorker.ready; });
  await p.waitForFunction(() => !!navigator.serviceWorker.controller); await p.reload({ waitUntil: 'networkidle' });
}
const kho = (p) => p.evaluate(async () => { const o = {}; for (const n of await caches.keys()) o[n] = (await (await caches.open(n)).keys()).map((q) => new URL(q.url).pathname); return o; });
const cho = async (f, m, ms = 15000) => { const t = Date.now(); while (!(await f())) { ok(Date.now() - t < ms, `quá ${ms} mili giây: ${m}`); await new Promise((r) => { setTimeout(r, 150); }); } };

thu('/gioi-thieu', 'manifest đủ để cài và nhận file', async (t) => {
  const m = await (await fetch(`${BASE}/manifest.webmanifest`)).json(); eq(m.id, '/'); eq(m.start_url, '/'); eq(m.display, 'standalone'); eq(m.theme_color, '#1f3fae'); eq(m.background_color, '#f1f4f9');
  for (const i of [...m.icons, ...m.shortcuts.flatMap((s) => s.icons ?? [])]) { const r = await fetch(BASE + i.src); eq(r.status, 200, i.src); const d = await sharp(Buffer.from(await r.arrayBuffer())).metadata(); eq(`${d.width}x${d.height}`, i.sizes, i.src); }
  ok(m.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable'), 'thiếu biểu tượng maskable'); for (const s of m.shortcuts) eq((await fetch(BASE + s.url)).status, 200, s.url);
  eq(m.share_target.action, '/nhan-file'); eq(m.share_target.method, 'POST'); const n = m.share_target.params.files[0].accept; for (const x of ['.pdf', '.docx', '.xlsx', 'image/*', '.zip', 'text/plain']) ok(n.includes(x), `chưa nhận ${x}`);
  ok(m.file_handlers[0].accept['application/pdf'].includes('.pdf'), 'chưa mở được PDF bằng chuột phải');
  const cdp = await t.page.context().newCDPSession(t.page), { errors } = await cdp.send('Page.getAppManifest'); eq(errors.length, 0, JSON.stringify(errors));
  const r = await fetch(`${BASE}/sw.js`); has(r.headers.get('cache-control'), 'no-cache', 'sw.js phải luôn hỏi lại máy chủ');
});

thu('/gioi-thieu', 'mất mạng vẫn mở được trang đã xem', (t) => cua(async (c) => {
  const p = t.page; await san(p, c.url + '/'); await p.goto(`${c.url}/cong-cu/gop-pdf`); await t.up(['phu-luc.pdf', 'phong-canh.jpg']); await t.btn('Gộp 2 file'); ok((await t.out()).buf.length > 1000, 'có mạng mà không gộp được');
  await cho(async () => { const k = Object.entries(await kho(p)).find(([n]) => n.startsWith('wt-trang'))?.[1] ?? []; return k.includes('/') && k.includes('/cong-cu/gop-pdf'); }, 'chưa cất trang chủ và trang gộp PDF');
  c.mang = 'dut'; await p.goto(c.url + '/'); ok(await t.main.locator('h1').isVisible(), 'trang chủ không mở');
  await p.evaluate(() => { window.__giu = 1; }); await p.locator('main a[href="/cong-cu/gop-pdf"]').first().click(); await p.waitForURL('**/cong-cu/gop-pdf'); eq(await p.evaluate(() => window.__giu), 1, 'bấm liên kết phải chuyển trang tại chỗ, không tải lại');
  await t.up(['phu-luc.pdf', 'phong-canh.jpg']); await t.btn('Gộp 2 file'); ok((await t.out()).buf.length > 1000, 'mất mạng thì không gộp được');
  await p.goto(`${c.url}/cong-cu/gop-pdf`); has(await t.text(), 'Gộp PDF');
  const r = await p.goto(`${c.url}/cong-cu/tach-pdf`); eq(r.status(), 503); has(await p.locator('body').innerText(), 'Đang mất mạng'); has(await p.locator('ul').innerText(), 'Gộp PDF');
  c.mang = 'co'; await p.getByRole('button', { name: 'Thử lại' }).click(); await p.waitForFunction(() => /Tách/.test(document.querySelector('h1')?.textContent ?? '')); const k = JSON.stringify(await kho(p)); ok(!/supabase|\/api\//.test(k), 'có cất dữ liệu máy chủ');
}), { loi: LOI });

thu('/gioi-thieu', 'có mạng thì luôn thấy bản mới, mạng chậm thì dùng bản đã lưu', (t) => cua(async (c) => {
  const p = t.page; await san(p, `${c.url}/so-tay`); await cho(async () => JSON.stringify(await kho(p)).includes('/so-tay'), 'chưa cất trang');
  c.html = (s) => s.replace('</body>', '<i id="ban-moi"></i></body>'); await p.goto(`${c.url}/so-tay`, { waitUntil: 'commit' }); await p.locator('#ban-moi').waitFor({ state: 'attached' });
  c.mang = 'cham'; const t0 = Date.now(); await p.goto(`${c.url}/so-tay`, { waitUntil: 'commit' }); await p.locator('#ban-moi').waitFor({ state: 'attached' }); const s = Date.now() - t0; ok(s > 3500 && s < 8000, `chờ ${s} mili giây`);
}), { loi: /.*/ });

thu('/gioi-thieu', 'nhận file từ nút Chia sẻ của điện thoại', (t) => cua(async (c) => {
  const p = t.page; await san(p, `${c.url}/gioi-thieu`);
  await p.evaluate(() => { const f = document.createElement('form'); f.id = 'cs'; f.method = 'post'; f.action = '/nhan-file'; f.enctype = 'multipart/form-data'; f.innerHTML = '<input type="file" name="file" multiple><input name="chu" value="xem giúp">'; document.body.prepend(f); });
  await p.locator('#cs input[type=file]').setInputFiles(F('phu-luc.pdf', 'Hợp đồng 5 trang.pdf')); await Promise.all([p.waitForURL((u) => u.pathname === '/'), p.evaluate(() => document.querySelector('#cs').submit())]);
  await t.main.locator('.guess').waitFor(); has(await t.main.locator('.guess').innerText(), '2 file PDF'); eq(new URL(p.url()).search, '', 'địa chỉ phải sạch'); await cho(async () => !(await kho(p))['wt-nhan']?.length, 'file tạm chưa xoá');
  await t.main.locator('.guess').getByRole('button', { name: 'Gộp PDF' }).click(); await t.btn('Gộp 2 file'); ok((await t.out()).buf.length > 1000, 'không gộp được file vừa nhận');
}));

thu('/gioi-thieu', 'sw.js mới dọn bản cũ, chỉ nhận quyền khi được phép, và gỡ được', (t) => cua(async (c) => {
  const p = t.page; await san(p, c.url + '/'); ok(Object.keys(await kho(p)).includes('wt-trang-v1'), 'chưa có kho v1');
  c.sw = (s) => s.replace("PHIEN_BAN = 'v1'", "PHIEN_BAN = 'v2'"); await p.evaluate(async () => { await (await navigator.serviceWorker.ready).update(); });
  await cho(() => p.evaluate(async () => !!(await navigator.serviceWorker.ready).waiting), 'chưa thấy bản mới'); ok(Object.keys(await kho(p)).includes('wt-trang-v1'), 'bản mới chen ngang khi người dùng đang mở web');
  await p.evaluate(async () => (await navigator.serviceWorker.ready).waiting.postMessage({ viec: 'nhan-quyen' })); await cho(async () => !Object.keys(await kho(p)).some((n) => n.endsWith('-v1')), 'chưa dọn kho v1');
  const src = readFileSync(new URL('../../public/sw.js', import.meta.url), 'utf8'), go = /addEventListener\('install', \(\) => skipWaiting\(\)\);[\s\S]*?registration\.unregister\(\)\)\)\);/.exec(src)[0]; c.sw = () => go;
  await p.evaluate(async () => { await (await navigator.serviceWorker.ready).update(); }); await cho(async () => !Object.keys(await kho(p)).some((n) => /^wt-(trang|ma)/.test(n)), 'chưa gỡ sạch'); await cho(() => p.evaluate(async () => !(await navigator.serviceWorker.getRegistrations()).length), 'chưa huỷ đăng ký');
}));

for (const [ten, vercel, mang] of [['', false, 'co'], [' (mã đặt như trên Vercel)', true, 'co'], [' (mạng chập chờn)', true, 'chap']]) thu('/tai-app', `lưu sẵn rồi mất mạng: công cụ chưa từng mở vẫn chạy${ten}`, (t) => cua(async (c) => {
  const p = t.page; c.vercel = vercel; await p.goto(`${c.url}/tai-app`); await p.evaluate(() => localStorage.setItem('wt:sw', '1')); await p.reload(); await p.waitForLoadState('networkidle'); c.mang = mang; await t.btn('Lưu sẵn vào máy'); await t.see(/Đã lưu xong/, 120000); const mb = await p.evaluate(async () => { let n = 0; for (const k of await caches.keys()) { const o = await caches.open(k); for (const q of await o.keys()) n += (await (await o.match(q)).blob()).size; } return n / 1048576; }); console.log(`        phần lưu sẵn: ${mb.toFixed(1)} MB (số ghi trên trang /tai-app là số tải về đã nén)`);
  c.mang = 'dut'; await p.goto(`${c.url}/cong-cu/pdf-sang-anh`); await t.up('phu-luc.pdf'); await t.btn('Xuất ảnh'); ok((await t.outs()).length > 0, 'không đổi được PDF sang ảnh');
  await p.goto(`${c.url}/mau/hop-dong-lao-dong`); has(await t.text(), 'Hợp đồng');
}), { loi: LOI, ms: 240000 });

thu('/gioi-thieu', 'web cập nhật thì phần đã lưu tự đổi theo bản mới, mã thừa bị dọn', (t) => cua(async (c) => {
  const p = t.page, ban = () => p.evaluate(async () => { const k = await caches.open('wt-trang-v1'), o = []; for (const q of await k.keys()) if (!q.url.endsWith('/__wt')) o.push((await k.match(q)).headers.get('x-wt-ban')); return [...new Set(o)].join(); });
  await san(p, c.url + '/'); /* bản cũ của trang đã dời địa chỉ: không được chặn các trang sau nó */ await p.evaluate(async () => { const k = await caches.open('wt-trang-v1'), r = await k.match(location.origin + '/'); await k.put(location.origin + '/lam-file-excel', new Response(await r.text(), { headers: r.headers })); });
  for (const [d, v] of [['/cong-cu/nen-zip', 'l1'], ['/mau', 'l1'], ['/__wt', 'xong']]) eq(await p.evaluate(async ([d, v]) => (await (await fetch(d, { headers: { 'x-wt-viec': v } })).json()).ok, [d, v]), true, d);
  await p.evaluate(async () => (await caches.open('wt-ma-v1')).put('/_next/static/chunks/cu-khong-dung.js', new Response('1'))); const cu = await ban(); ok(cu && !cu.includes(','), `mã bản: ${cu}`);
  c.html = (s) => s.replace(/(\\"b\\":\\")[\w-]+(\\"\}\\n")/, '$1ban-moi-123$2'); await p.goto(`${c.url}/gioi-thieu`); await cho(async () => (await ban()) === 'ban-moi-123', 'trang đã lưu chưa đổi sang bản mới', 30000);
  await cho(async () => !JSON.stringify(await kho(p)).includes('cu-khong-dung'), 'mã thừa chưa dọn'); ok(!JSON.stringify(await kho(p)).includes('/lam-file-excel'), 'bản sao của trang đã dời vẫn còn'); c.mang = 'dut'; await p.goto(`${c.url}/cong-cu/nen-zip`); await t.up('phu-luc.pdf'); await t.main.locator('.btn:not(.alt)').first().click(); ok((await t.outs()).length > 0, 'công cụ đã lưu sẵn mà chưa mở lần nào phải chạy được khi mất mạng');
}), { loi: LOI });

thu('/tai-app', 'trình duyệt cho cài thì có nút cài một chạm', async (t) => {
  await t.main.locator('.ta-chinh').waitFor(); const goi = (kq) => t.page.evaluate((outcome) => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = async () => { window.__hop = (window.__hop ?? 0) + 1; }; e.userChoice = Promise.resolve({ outcome }); dispatchEvent(e); return e.defaultPrevented; }, kq);
  eq(await goi('dismissed'), true, 'phải giữ lời mời lại, không để trình duyệt tự bật'); await t.btn('Cài WoldTools'); await cho(async () => !(await t.b('Cài WoldTools').count()), 'từ chối rồi thì cất nút, chỉ cách làm tay'); has(await t.main.locator('.ta-chinh').innerText(), 'Truyền, lưu và chia sẻ');
  await goi('accepted'); await t.btn('Cài WoldTools'); await t.see('Đã cài xong'); eq(await t.page.evaluate(() => window.__hop), 2);
});

const UA = {
  android: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36',
  samsung: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36',
  zaloAndroid: 'Mozilla/5.0 (Linux; Android 14; SM-A546E Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/149.0.0.0 Mobile Safari/537.36 Zalo android/24110',
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1',
  iphoneChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/149.0.0.0 Mobile/15E148 Safari/604.1',
  facebook: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22H20 [FBAN/FBIOS;FBAV/540.0.0;FBBV/1]',
  chrome: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36',
  edge: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36 Edg/150.0.0.0',
  safari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15',
  firefox: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:145.0) Gecko/20100101 Firefox/145.0',
};
UA.ipad = UA.safari; // iPad tự nhận là máy Mac
const MAY = [['android', 'điện thoại Android', 'Cài đặt và tạo lối tắt'], ['samsung', 'Samsung Internet', 'Màn hình chờ'], ['zaloAndroid', 'Zalo', 'Mở bằng trình duyệt'], ['iphone', 'iPhone', 'Thêm vào Màn hình chính'], ['ipad', 'iPad', 'Thêm vào Màn hình chính'], ['iphoneChrome', 'iPhone', 'Thêm vào Màn hình chính'], ['facebook', 'Facebook', 'Mở trong trình duyệt'], ['chrome', 'Chrome', 'Truyền, lưu và chia sẻ'], ['edge', 'Edge', 'Ứng dụng'], ['safari', 'Safari', 'Thêm vào Dock'], ['firefox', 'Firefox', 'Chrome hoặc Edge']];
for (const [ma, ten, buoc] of MAY) { const dt = /android|samsung|zalo|iphone|ipad|facebook/i.test(ma); thu('/tai-app', `đúng cách cho ${ten} (${ma})`, async (t) => {
  const cham = ma === 'ipad' ? 5 : dt ? undefined : 0; if (cham !== undefined) { await t.page.addInitScript((n) => Object.defineProperty(navigator, 'maxTouchPoints', { get: () => n }), cham); await t.page.reload(); } // máy chạy thử có thể có màn hình cảm ứng
  const d = t.main.locator('.ta-chinh'); await d.waitFor(); has(await d.innerText(), ten); has(await d.innerText(), buoc); eq(await t.main.locator('.ta-chinh').count(), 1); ok(await t.main.locator('details').count() >= 3, 'thiếu cách của máy khác');
  if (dt) { await t.page.setViewportSize({ width: 320, height: 700 }); eq(await tranNgang(t.page), '', 'tràn ngang ở 320'); }
}, { ctx: { userAgent: UA[ma] }, vp: dt ? { width: 390, height: 800 } : { width: 1280, height: 900 } }); }
