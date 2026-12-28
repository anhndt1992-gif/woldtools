// node tests/trinh-duyet/chay.mjs [lọc theo tên]. Cần web đang chạy ở BASE (mặc định http://localhost:4123).
import { readdirSync } from 'node:fs';
import { chay } from './khung.mjs';
for (const f of readdirSync(new URL('.', import.meta.url)).filter((x) => /^thu-.*\.mjs$/.test(x)).sort()) await import(`./${f}`);
process.exit((await chay(process.argv[2])) ? 1 : 0);
