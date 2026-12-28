// Chép phần chạy nền của pdf.js ra public để trình duyệt tự tải khi cần
import fs from 'node:fs';
import path from 'node:path';
const src = path.resolve('node_modules/pdfjs-dist'), out = path.resolve('public/vendor/pdfjs');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.copyFileSync(path.join(src, 'legacy/build/pdf.worker.min.mjs'), path.join(out, 'pdf.worker.min.mjs'));
for (const d of ['cmaps', 'standard_fonts', 'wasm', 'iccs']) fs.cpSync(path.join(src, d), path.join(out, d), { recursive: true });
console.log('pdf.js da chep vao public/vendor');
