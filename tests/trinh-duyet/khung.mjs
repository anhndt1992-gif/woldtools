// Khung thử trên Chrome thật. Mỗi phép thử mở đúng trang công cụ, thả file thật, tải kết quả về rồi mở lại để kiểm.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import E from 'exceljs';
import mammoth from 'mammoth';
import JSZip from 'jszip';
import sharp from 'sharp';
import { chromium } from 'playwright-core';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { soiMau } from './soi-mau.mjs';

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '..', '..'), req = createRequire(import.meta.url);
export const TAM = join(HERE, '.tam'), ANH = join(TAM, 'anh'); mkdirSync(ANH, { recursive: true });
export const BASE = process.env.BASE ?? 'http://localhost:4123';
export const F = (...n) => n.map((x) => join(TAM, x));
const list = []; export const thu = (path, name, fn, o = {}) => list.push({ path: path.startsWith('/') ? path : `/cong-cu/${path}`, slug: path, name, fn, ...o });
export const ok = (c, m) => { if (!c) throw new Error(m); };
export const eq = (a, b, m = 'khác mong đợi') => ok(Object.is(a, b), `${m}: nhận ${JSON.stringify(a)?.slice(0, 300)}, cần ${JSON.stringify(b)?.slice(0, 300)}`);
export const has = (s, x, m = '') => ok(String(s).normalize('NFC').includes(x.normalize('NFC')), `${m} thiếu "${x}" trong: ${String(s).slice(0, 400)}`);
export const near = (a, b, e, m = 'lệch') => ok(Math.abs(a - b) <= e, `${m}: nhận ${a}, cần ${b} ± ${e}`);

export async function pdf(buf, password) {
  const dir = pathToFileURL(join(ROOT, 'node_modules/pdfjs-dist') + '/').href, d = await pdfjs.getDocument({ data: new Uint8Array(buf), password, verbosity: 0, standardFontDataUrl: join(ROOT, 'node_modules/pdfjs-dist/standard_fonts/').replace(/\\/g, '/'), cMapUrl: `${dir}cmaps/`, cMapPacked: true }).promise, text = [], size = [], items = [];
  for (let i = 1; i <= d.numPages; i++) { const p = await d.getPage(i), v = p.getViewport({ scale: 1 }), c = await p.getTextContent(); text.push(c.items.map((x) => x.str + (x.hasEOL ? '\n' : '')).join('').normalize('NFC')); items.push(c.items); size.push([Math.round(v.width), Math.round(v.height)]); }
  return { n: d.numPages, text, size, items, doc: d, perm: await d.getPermissions(), meta: await d.getMetadata(), img: async (i = 1, w = 700, name) => { const { createCanvas } = req('@napi-rs/canvas'), p = await d.getPage(i), v = p.getViewport({ scale: w / p.getViewport({ scale: 1 }).width }), c = createCanvas(Math.round(v.width), Math.round(v.height)); await p.render({ canvas: c, canvasContext: c.getContext('2d'), viewport: v }).promise; const b = c.toBuffer('image/png'); if (name) writeFileSync(join(ANH, `${name}.png`), b); return b; } };
}
export const xlsx = async (buf) => { const w = new E.Workbook(); await w.xlsx.load(buf); return w.worksheets.map((s) => ({ name: s.name, rows: Array.from({ length: s.rowCount }, (_, i) => Array.from({ length: s.columnCount }, (_, j) => { const v = s.getRow(i + 1).getCell(j + 1).value; return v && typeof v === 'object' && !(v instanceof Date) ? v.result ?? v.text ?? v.richText?.map((x) => x.text).join('') ?? null : v; })), ws: s })); };
export const docx = async (buf) => (await mammoth.extractRawText({ buffer: Buffer.from(buf) })).value.normalize('NFC');
export const zip = async (buf) => { const z = await JSZip.loadAsync(buf), o = {}; for (const n of Object.keys(z.files)) if (!z.files[n].dir) o[n] = await z.files[n].async('nodebuffer'); return o; };
export const img = async (buf) => ({ ...(await sharp(buf).metadata()), len: buf.length, raw: () => sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true }) });
/** Điểm ảnh tại vị trí tỉ lệ 0..1 */
export const px = async (buf, x, y) => { const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), o = (Math.min(info.height - 1, Math.round(y * info.height)) * info.width + Math.min(info.width - 1, Math.round(x * info.width))) * 4; return [...data.subarray(o, o + 4)]; };
/** Tỉ lệ điểm ảnh thoả điều kiện trong một ô (tỉ lệ 0..1) */
export const share = async (buf, [x0, y0, x1, y1], f) => { const { data, info: { width: w, height: h } } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); let n = 0, t = 0; for (let y = Math.floor(y0 * h); y < y1 * h; y++) for (let x = Math.floor(x0 * w); x < x1 * w; x++) { const o = (y * w + x) * 4; t++; if (f(data[o], data[o + 1], data[o + 2], data[o + 3])) n++; } return n / t; };

let khoa = Promise.resolve();
/** Bộ nhớ tạm của máy dùng chung cho mọi cửa sổ, nên chép rồi đọc (hoặc ghi rồi dán) phải làm liền một mạch, không chen ngang */
export const motMach = (fn) => { const r = khoa.then(fn); khoa = r.catch(() => {}); return r; };
export const chep = (t, fn) => motMach(async () => { await fn(); await t.page.waitForTimeout(80); return (await t.page.evaluate(() => navigator.clipboard.readText())).normalize('NFC').replace(/\r/g, ''); });

class T {
  constructor(page) { this.page = page; this.main = page.locator('main'); }
  up(files, i = 0) { return this.main.locator('input[type=file]').nth(i).setInputFiles(typeof files === 'string' || files.name ? (typeof files === 'string' ? F(files)[0] : files) : files.map((x) => (typeof x === 'string' ? F(x)[0] : x))); }
  b(name, exact = false) { return this.main.getByRole('button', { name, exact }).first(); }
  async btn(name, exact) { await this.b(name, exact).click(); }
  seg(name) { return this.main.locator('.seg button', { hasText: name }).first().click(); }
  fill(label, v) { return this.main.getByLabel(label).first().fill(String(v)); }
  sel(label, v) { return this.main.getByLabel(label).first().selectOption(v); }
  chk(label, on = true) { return this.main.getByLabel(label).first().setChecked(on); }
  val(label) { return this.main.getByLabel(label).first().inputValue(); }
  text() { return this.main.innerText().then((s) => s.normalize('NFC')); }
  async see(s, ms = 15000) { await this.main.getByText(s).filter({ visible: true }).first().waitFor({ timeout: ms }); }
  async down(fn, ms = 30000) { const [d] = await Promise.all([this.page.waitForEvent('download', { timeout: ms }), fn()]); return { name: d.suggestedFilename().normalize('NFC'), buf: readFileSync(await d.path()) }; }
  async outs(ms = 60000) { const o = this.main.locator('[data-outs]').first(), bad = this.main.locator('.msg.err').first(); await o.or(bad).first().waitFor({ timeout: ms }); if (!(await o.count())) throw new Error(`Báo lỗi: ${await bad.innerText()}`); const r = []; for (const x of await o.locator('li').all()) r.push({ ...(await this.down(() => x.getByRole('button', { name: 'Tải về' }).click())), note: await x.locator('.n small').innerText({ timeout: 300 }).catch(() => '') }); return r; }
  async out(ms) { return (await this.outs(ms))[0]; }
  async err(ms = 30000) { const e = this.main.locator('.msg.err').first(); await e.waitFor({ timeout: ms }); return (await e.innerText()).normalize('NFC'); }
  /** Bấm nút in, trả về nội dung HTML và PDF mà trình duyệt sẽ in ra */
  async print(fn, name) {
    await this.page.evaluate(() => { window.__in = 0; const mo = new MutationObserver((l) => l.forEach((m) => m.addedNodes.forEach((n) => { if (n.tagName === 'IFRAME') { const w = n.contentWindow; const hook = () => { try { n.contentWindow.print = () => { window.__in = 1; }; } catch {} }; hook(); n.addEventListener('load', hook); setTimeout(hook, 5); setTimeout(hook, 30); void w; } }))); mo.observe(document.body, { childList: true }); });
    await fn(); await this.page.waitForFunction(() => window.__in === 1, null, { timeout: 20000 });
    const html = await this.page.evaluate(() => { const f = [...document.querySelectorAll('iframe')].at(-1); return '<!doctype html>' + f.contentDocument.documentElement.outerHTML; });
    const p = await this.page.context().newPage(); await p.goto(`${BASE}/robots.txt`); await p.setContent(html, { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready); const b = await p.pdf({ preferCSSPageSize: true, printBackground: true }); await p.close(); if (name) writeFileSync(join(ANH, `${name}.pdf`), b); return { html, buf: b, pdf: await pdf(b) };
  }
  shot(name, full = true) { return this.page.screenshot({ path: join(ANH, `${name}.png`), fullPage: full }); }
}
/** Lỗi bảng điều khiển được phép có (đã báo cho người dùng bằng câu tiếng Việt) */
/** Dòng vô hại: ảnh có sẵn số đo lạ của jpeg, thông báo khởi động của bộ tách nền */
const QUIET = [/Failed to load resource.*404.*favicon/i, /Parameter not found/, /XNNPACK|^INFO:/];
/** RONG=360 thì chạy mọi phép thử ở khổ điện thoại; phép thử xong mà trang tràn ngang thì tính là hỏng */
const RONG = +(process.env.RONG ?? 0);
/** MAU=toi hoặc MAU=sang thì sau mỗi phép thử đo thêm độ tương phản của chữ, lúc trang đã có file và kết quả */
const MAU = process.env.MAU;
export const tranNgang = (page) => page.evaluate(() => { const w = document.documentElement.clientWidth; if (document.documentElement.scrollWidth <= w + 1) return ''; const kin = (e) => { for (let p = e.parentElement; p && p !== document.documentElement; p = p.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX)) return true; return false; }; const l = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > w + 1 && !kin(e); }).slice(0, 4).map((e) => `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).split(' ').join('.')} (${Math.round(e.getBoundingClientRect().right)})`); return `rộng ${document.documentElement.scrollWidth}/${w}: ${l.join(', ')}`; });
export async function chay(filter) {
  const re = filter ? new RegExp(filter) : null, todo = list.filter((x) => !re || re.test(x.slug) || re.test(x.name)), browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--auto-accept-this-tab-capture', '--font-render-hinting=none'] });
  const bad = []; let done = 0; const N = Math.min(+(process.env.LUONG ?? 4), todo.length), next = todo[Symbol.iterator]();
  const worker = async () => { for (const x of next) {
    const ctx = await browser.newContext({ locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh', viewport: x.vp ?? (RONG ? { width: RONG, height: 780 } : { width: 1280, height: 900 }), acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write', 'microphone', 'camera'], ...(x.ctx ?? {}) }), page = await ctx.newPage(), er = []; page.setDefaultTimeout(15000); if (MAU === 'toi' && !/nền tối/.test(x.name)) await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('dat-mau')) { sessionStorage.setItem('dat-mau', '1'); localStorage.setItem('wt:mau', 'toi'); } } catch { /* khung con không có chỗ lưu */ } });
    page.on('console', (m) => { if (m.type() === 'error') er.push(m.text()); }); page.on('pageerror', (e) => er.push(`pageerror ${e.message}`)); page.on('response', (r) => { if (r.status() >= 400) er.push(`HTTP ${r.status()} ${r.url()}`); });
    const t0 = Date.now(); try { await page.goto(BASE + x.path, { waitUntil: 'load' }); await page.waitForFunction(() => !/Đang mở công cụ…|Đang mở…/.test(document.querySelector('main')?.innerText ?? ''), null, { timeout: 20000 }); const t = new T(page); await Promise.race([x.fn(t), new Promise((_, no) => setTimeout(() => no(new Error('quá 150 giây')), x.ms ?? 150000))]); const tr = await tranNgang(page); if (RONG) await page.screenshot({ path: join(ANH, `dt-${x.slug.replace(/\W+/g, '-')}.png`), fullPage: true }).catch(() => {}); if (tr) throw new Error(`Tràn ngang, ${tr}`); if (MAU && !/nền tối/.test(x.name)) { const l = await page.evaluate(soiMau, MAU === 'toi' && (await page.evaluate(() => document.documentElement.dataset.mau === 'toi'))); if (l.length) throw new Error(`Khó đọc: ${l.slice(0, 6).map((v) => v.join(' ')).join(' || ')}`); } const e = er.filter((s) => !QUIET.some((q) => q.test(s)) && !(x.loi && x.loi.test(s))); if (e.length) throw new Error(`Lỗi bảng điều khiển: ${[...new Set(e)].slice(0, 4).join(' || ').slice(0, 700)}`); done++; console.log(`  đạt  ${x.slug} · ${x.name} (${((Date.now() - t0) / 1000).toFixed(1)}s)`); }
    catch (e) { bad.push(x); console.log(`✗ HỎNG ${x.slug} · ${x.name}\n       ${String(e?.message ?? e).split('\n').slice(0, 6).join('\n       ').slice(0, 900)}${er.length ? `\n       bảng điều khiển: ${[...new Set(er)].slice(0, 3).join(' || ').slice(0, 500)}` : ''}`); await page.screenshot({ path: join(ANH, `hong-${x.slug.replace(/\W+/g, '-')}-${bad.length}.png`), fullPage: true }).catch(() => {}); }
    await ctx.close().catch(() => {}); } };
  await Promise.all(Array.from({ length: N }, worker)); await browser.close(); console.log(`\n${done}/${todo.length} phép thử đạt, ${new Set(todo.map((x) => x.slug)).size} trang.${bad.length ? ` Hỏng: ${bad.map((x) => `${x.slug} (${x.name})`).join('; ')}` : ''}`); return bad.length;
}
