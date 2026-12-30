// Mở mọi trang ở nền sáng hoặc nền tối, đo độ tương phản của từng chữ với nền ngay sau nó, và tìm mảng trắng sót lại ở nền tối.
// node tests/trinh-duyet/quet-mau.mjs [toi|sang] [lọc theo đường dẫn]
import { chromium } from 'playwright-core';
import { BASE } from './khung.mjs';
import { soiMau } from './soi-mau.mjs';
const MAU = process.argv[2] === 'sang' ? 'sang' : 'toi', re = process.argv[3] ? new RegExp(process.argv[3]) : null, sm = await (await fetch(`${BASE}/sitemap.xml`)).text(), P = [...new Set([...[...sm.matchAll(/<loc>[^<]*?:\/\/[^/<]+([^<]*)<\/loc>/g)].map((m) => m[1] || '/'), '/dang-nhap', '/yeu-thich', '/khong-co-trang-nay'])].filter((x) => !re || re.test(x));
const br = await chromium.launch({ channel: 'chrome', headless: true }), gop = new Map(), it = P[Symbol.iterator](); let n = 0;
await Promise.all(Array.from({ length: +(process.env.LUONG ?? 6) }, async () => { const c = await br.newContext({ locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh', viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' }), p = await c.newPage(); await c.addInitScript((m) => { if (m === 'toi') localStorage.setItem('wt:mau', 'toi'); }, MAU);
  for (const u of it) for (const w of [1280, 360]) { await p.setViewportSize({ width: w, height: 900 }); if (w === 1280) { await p.goto(BASE + u, { waitUntil: 'load' }); await p.waitForFunction(() => !/Đang mở công cụ…|Đang mở…/.test(document.querySelector('main')?.innerText ?? ''), null, { timeout: 20000 }).catch(() => {}); n++; } await p.waitForTimeout(120); for (const [k, v] of await p.evaluate(soiMau, MAU === 'toi')) { const g = gop.get(k) ?? { v, l: new Set() }; g.l.add(u); gop.set(k, g); } }
  await c.close(); }));
await br.close(); for (const [k, { v, l }] of [...gop].sort((a, b) => b[1].l.size - a[1].l.size)) console.log(`✗ ${k}\n     ${v}\n     ${l.size} trang: ${[...l].slice(0, 3).join(' ')}`);
console.log(`\n${n} trang, nền ${MAU}. ${gop.size ? `Còn ${gop.size} chỗ` : 'Không còn chỗ nào khó đọc.'}`); process.exit(gop.size ? 1 : 0);
