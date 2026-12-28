// Chép phần chạy nền của pdf.js ra public để trình duyệt tự tải khi cần.
// Tên thư mục có số phiên bản: nâng cấp pdf.js là đổi địa chỉ, máy khách không dùng nhầm bản cũ đang nhớ.
import fs from 'node:fs';
import path from 'node:path';
const src = path.resolve('node_modules/pdfjs-dist'), root = path.resolve('public/vendor');
const { version } = JSON.parse(fs.readFileSync(path.join(src, 'package.json'), 'utf8')), out = path.join(root, `pdfjs-${version}`);
fs.rmSync(root, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.copyFileSync(path.join(src, 'legacy/build/pdf.worker.min.mjs'), path.join(out, 'pdf.worker.min.mjs'));
for (const d of ['cmaps', 'standard_fonts', 'wasm', 'iccs']) fs.cpSync(path.join(src, d), path.join(out, d), { recursive: true });
console.log(`pdf.js ${version} da chep vao public/vendor`);
