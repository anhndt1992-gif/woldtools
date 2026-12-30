import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BT } from '@/components/BT';
import { Crumb } from '@/components/Rows';
import { MAU } from '@/templates/list';
import { GROUPS, ROLES, TOOL_MAP, TOOLS } from '@/tools/registry';
import CachCai from './CachCai';
import LuuSan from './LuuSan';
export const dynamic = 'force-static';
export const metadata: Metadata = { title: 'Tải app WoldTools cho điện thoại, máy tính', description: 'Cài WoldTools như một app trên Android, iPhone, Windows và Mac. Mở nhanh, dùng được khi mất mạng, nhận file từ Zalo.', alternates: { canonical: '/tai-app' } };
/** File tĩnh mà công cụ cần, đọc lúc dựng trang. Bỏ bảng chữ Trung, Nhật, Hàn của PDF (1,1 MB, ít người cần) */
const tep = (d: string) => (readdirSync(join(/* turbopackIgnore: true */ process.cwd(), 'public', d), { recursive: true }) as string[]).map((f) => `/${d}/${f.replace(/\\/g, '/')}`).filter((f) => /\.(mjs|js|wasm|icc|pfb|ttf|woff2|svg|png|webp|jpg|xlsx)$/.test(f) && !/cmaps|nowasm/.test(f));
const DS = [...['vendor', 'fonts', 'icon', 'mau'].flatMap(tep), '/', '/cong-cu', '/yeu-thich', '/mau', '/so-tay', '/tai-app', '/gioi-thieu', '/ung-ho', ...GROUPS.map((g) => `/nhom/${g.id}`), ...ROLES.map((r) => `/viec/${r.id}`), ...TOOLS.map((t) => `/cong-cu/${t.slug}`), ...MAU.map((m) => `/mau/${m.slug}`)];
/** Dùng mẫu nhận chữ, mẫu tách người khá nặng, chỉ tải khi dùng tới */
const CAN_MANG = ['ocr-anh', 'ocr-pdf', 'anh-the', 'xoa-nen-anh'].map((s) => TOOL_MAP[s]);
const DUOC: [string, string, string][] = [
  ['u-nha', 'Mở như app', 'Có biểu tượng riêng, cửa sổ riêng, không phải nhớ địa chỉ web.'],
  ['u-khien', 'Mất mạng vẫn làm được', 'Công cụ đã dùng qua vẫn mở được. Muốn có đủ thì bấm lưu sẵn ở dưới.'],
  ['u-dien-thoai', 'Nhận file từ Zalo (Android)', 'Trong Zalo, Drive, bấm Chia sẻ file rồi chọn WoldTools.'],
  ['u-may', 'Mở file bằng chuột phải (Windows)', 'Bấm chuột phải vào file, chọn Mở bằng, rồi chọn WoldTools. Cần cài bằng Chrome hoặc Edge.'],
];
export default function Page() {
  return <div className="wrap tai-app"><Crumb items={[['Trang chủ', '/'], ['Tải app']]} />
    <div className="ta-dau"><h1>Tải app WoldTools</h1><p>Dùng được trên Android, iPhone, Windows và Mac. Cài một lần, mở bằng biểu tượng như mọi app khác. Không cần CH Play hay App Store, không phải tải bản cập nhật.</p></div>
    <div className="ta-luoi"><CachCai />
      <aside className="ta-duoc panel"><h2>Cài rồi thì được gì</h2><ul>{DUOC.map(([id, a, b]) => <li key={a}><BT id={id} /><div><b className="b">{a}</b><span className="soft">{b}</span></div></li>)}</ul></aside>
      <div className="ta-mang"><LuuSan ds={DS} mb="23" chu={`Tải trước ${TOOLS.length} công cụ và ${MAU.length} mẫu Word, Excel vào máy.`} />
        <p className="note">Riêng {CAN_MANG.map((t, i) => <span key={t.slug}>{i > 0 && (i === CAN_MANG.length - 1 ? ' và ' : ', ')}<Link href={`/cong-cu/${t.slug}`} prefetch={false}>{t.name}</Link></span>)} cần mạng ở lần dùng đầu tiên, vì phải tải thêm bộ nhận dạng. Trên iPhone, hãy cài app trước rồi mở app và bấm lưu sẵn trong đó, vì app và Safari cất dữ liệu riêng.</p></div>
      <section className="ta-go"><h2>Muốn gỡ app</h2><p>Điện thoại: giữ biểu tượng WoldTools rồi chọn gỡ hoặc xoá. Máy tính: mở app, bấm nút ba chấm trên thanh tiêu đề rồi chọn gỡ cài đặt. File bạn đã tải về không bị ảnh hưởng.</p></section></div>
  </div>;
}
