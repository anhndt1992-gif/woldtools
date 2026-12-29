// Chạy sau khi đưa lên web: BASE=https://woldtools.vercel.app node tests/trinh-duyet/ngoai-tuyen.mjs
// Bấm "Lưu sẵn vào máy", ngắt mạng thật của trình duyệt rồi mở các công cụ. Vercel đặt file mã khác máy ở nhà nên phải thử trên web thật.
import { chromium } from 'playwright-core';
const B = process.env.BASE, br = await chromium.launch({ channel: 'chrome', headless: true }), c = await br.newContext({ locale: 'vi-VN', acceptDownloads: true }), p = await c.newPage(); const er = []; p.on('pageerror', (e) => er.push(e.message));
await p.goto(B + '/tai-app'); await p.evaluate(() => localStorage.setItem('wt:sw', '1')); await p.reload(); await p.getByRole('button', { name: 'Lưu sẵn vào máy' }).click(); await p.getByText(/Đã lưu xong/).waitFor({ timeout: 180000 });
const l = await p.evaluate(async () => { const o = []; for (const k of await caches.keys()) { const x = await caches.open(k); for (const q of await x.keys()) { const r = await x.match(q); o.push([k, new URL(q.url).host.includes('jsdelivr') ? q.url : new URL(q.url).pathname, (await r.blob()).size, r.type]); } } return o; });
 const g = {}; for (const [k, , s] of l) { g[k] ??= [0, 0]; g[k][0]++; g[k][1] += s / 1048576; } console.log(B, g);
await c.setOffline(true);
for (const s of ['pdf-sang-anh', 'nen-pdf', 'word-sang-pdf', 'gop-excel', 'luong-gross-net', 'anh-the', 'ocr-anh', 'tron-thu', 'in-tem-nhan']) { try { await p.goto(`${B}/cong-cu/${s}`, { timeout: 20000 }); await p.waitForTimeout(700); const t = await p.locator('main').innerText(); console.log(s, /Đang mở|Không tải được|mất mạng/i.test(t) ? 'CHUA ' + t.slice(0, 120).replace(/\n/g, ' ') : 'mo duoc'); } catch (e) { console.log(s, 'HONG', e.message.slice(0, 120)); } }
await p.goto(`${B}/cong-cu/pdf-sang-anh`); await p.locator('input[type=file]').first().setInputFiles('tests/trinh-duyet/.tam/Hợp đồng 5 trang.pdf'); await p.getByRole('button', { name: 'Xuất ảnh' }).click(); await p.locator('.xong').waitFor({ timeout: 40000 }); console.log('pdf sang anh khi mat mang: ra', await p.locator('.xong').getAttribute('data-outs'), 'file; loi js:', er.slice(0, 2).join(' | ') || 'khong');
await br.close();
