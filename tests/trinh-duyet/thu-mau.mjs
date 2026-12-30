// Nền sáng, nền tối: bật tắt, nhớ lựa chọn, theo máy, không loá lúc mở trang, giấy và bản in vẫn trắng.
import { eq, ok, thu } from './khung.mjs';
const MAU = (t) => t.page.evaluate(() => ({ mau: document.documentElement.dataset.mau ?? '', nen: getComputedStyle(document.body).backgroundColor, thanh: document.querySelector('meta[name=theme-color]')?.content, luu: localStorage.getItem('wt:mau') }));
const sang = (rgb) => { const [r, g, b] = rgb.match(/[\d.]+/g).map(Number); return (r * 299 + g * 587 + b * 114) / 1000; };
const nut = (t) => t.page.locator('header .nut-mau'), chan = (t, n) => t.page.locator('footer .chon-mau').getByRole('button', { name: n, exact: true });
thu('/', 'nền tối: bật một chạm, sang trang khác và tải lại vẫn tối, tắt được', async (t) => {
  eq((await MAU(t)).mau, '', 'mới vào đã tối'); ok(sang((await MAU(t)).nen) > 230, 'nền sáng mà không sáng'); eq(await nut(t).getAttribute('aria-pressed'), 'false');
  await nut(t).click(); let m = await MAU(t); eq(m.mau, 'toi'); eq(m.luu, 'toi'); eq(m.thanh, '#16213f'); ok(sang(m.nen) < 40, `nền ${m.nen}`); eq(await nut(t).getAttribute('aria-pressed'), 'true'); eq(await chan(t, 'Tối').getAttribute('aria-pressed'), 'true');
  await t.page.goto(new URL('/cong-cu/dem-chu', t.page.url()).href); eq((await MAU(t)).mau, 'toi', 'sang trang khác thì mất'); await t.page.reload(); m = await MAU(t); eq(m.mau, 'toi', 'tải lại thì mất'); await t.page.waitForFunction(() => document.querySelector('meta[name=theme-color]').content === '#16213f');
  await t.page.locator('footer').getByRole('link', { name: 'Yêu thích' }).click(); await t.page.waitForURL(/yeu-thich/); await t.page.waitForTimeout(400); eq((await MAU(t)).thanh, '#16213f', 'bấm sang trang khác thì thanh trình duyệt sáng lại'); eq(await t.page.locator('meta[name=theme-color]').count(), 1); await t.page.goBack(); await t.page.waitForURL(/dem-chu/);
  const o = t.main.locator('textarea').first(); ok(sang(await o.evaluate((e) => getComputedStyle(e).backgroundColor)) < 50, 'ô nhập vẫn trắng'); ok(sang(await o.evaluate((e) => getComputedStyle(e).color)) > 180, 'chữ trong ô bị chìm');
  await nut(t).click(); m = await MAU(t); eq(m.mau, ''); eq(m.luu, null); eq(m.thanh, '#1f3fae');
});
thu('/', 'nền tối: theo máy thì đổi theo máy, chọn hẳn Sáng thì thôi', async (t) => {
  await t.page.emulateMedia({ colorScheme: 'dark' }); eq((await MAU(t)).mau, '', 'chưa chọn mà tự tối'); await chan(t, 'Theo máy').click(); eq((await MAU(t)).mau, 'toi'); eq((await MAU(t)).luu, 'may');
  await t.page.emulateMedia({ colorScheme: 'light' }); await t.page.waitForFunction(() => !document.documentElement.dataset.mau); await t.page.emulateMedia({ colorScheme: 'dark' }); await t.page.waitForFunction(() => document.documentElement.dataset.mau === 'toi'); await t.page.reload(); eq((await MAU(t)).mau, 'toi');
  await chan(t, 'Sáng').click(); eq((await MAU(t)).mau, ''); await t.page.reload(); eq((await MAU(t)).mau, '', 'chọn Sáng mà mở lại vẫn tối');
});
thu('/', 'nền tối: có màu tối ngay từ lúc trang chưa chạy xong mã', async (t) => {
  await t.page.evaluate(() => localStorage.setItem('wt:mau', 'toi')); await t.page.route(/_next\/static\/.*\.js/, (r) => r.abort()); await t.page.goto(t.page.url(), { waitUntil: 'commit' }); await t.page.waitForSelector('main h1'); const m = await MAU(t); eq(m.mau, 'toi'); ok(sang(m.nen) < 40, `nền ${m.nen}`);
}, { loi: /ERR_FAILED/ });
thu('/', 'nền tối: mở hai thẻ, đổi một thẻ thì thẻ kia đổi theo', async (t) => { const p = await t.page.context().newPage(); await p.goto(t.page.url()); await p.locator('header .nut-mau').click(); await t.page.waitForFunction(() => document.documentElement.dataset.mau === 'toi'); eq(await nut(t).getAttribute('aria-pressed'), 'true'); await p.close(); });
thu('ky-pdf', 'nền tối: chữ ký vừa tạo mực đen vẫn nhìn rõ', async (t) => {
  await nut(t).click(); await t.up('Hợp đồng 5 trang.pdf'); await t.main.locator('.face canvas').waitFor(); await t.btn('Tạo chữ ký'); const c = t.main.locator('canvas.pad'); await c.scrollIntoViewIfNeeded(); const r = await c.boundingBox(); await t.page.mouse.move(r.x + 40, r.y + 60); await t.page.mouse.down(); await t.page.mouse.move(r.x + 160, r.y + 90, { steps: 8 }); await t.page.mouse.up(); await t.btn('Dùng chữ ký này'); const o = t.main.locator('.thumbs button').first(); await o.waitFor(); const [nen, chu] = await o.evaluate((e) => { const s = getComputedStyle(e); return [s.backgroundColor, s.color]; }); ok(sang(nen) > 250, 'ô chữ ký bị tối'); ok(sang(chu) < 60, `chữ trong ô trắng quá nhạt: ${chu}`);
});
thu('/mau/don-xin-nghi-phep', 'nền tối: tờ giấy xem trước vẫn trắng chữ đen, bản in không dính nền tối', async (t) => {
  await nut(t).click(); const g = t.main.locator('.a4').first(); await g.waitFor(); const s = await g.evaluate((e) => { const c = getComputedStyle(e); return [c.backgroundColor, c.color]; }); ok(sang(s[0]) > 250, `giấy ${s[0]}`); ok(sang(s[1]) < 60, `chữ ${s[1]}`);
  await t.page.emulateMedia({ media: 'print' }); const n = await t.page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--paper').trim()); eq(n, '#fff', 'in ra bị nền tối'); await t.page.emulateMedia({ media: null });
});

