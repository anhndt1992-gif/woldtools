'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { coPhien } from '@/lib/supabase';
import { extOf, handOff, size } from '@/lib/file';
import { ngheFile } from '@/lib/nhan-file';
import { TOOL_MAP, toolsForExt } from '@/tools/registry';
import { Drop } from '@/tools/ui';
import { BT } from './BT';
import { Giay } from './Giay';
import { useSan, useThich, useVuaDung } from './Sao';
/** Thả file ở trang chủ, web gợi ý việc làm được với file đó */
export function HomeDrop() {
  const [f, setF] = useState<File[]>([]), r = useRouter(), e = f[0] ? extOf(f[0].name) : '', l = f.length ? toolsForExt(e) : [], more = ['khoa-file', 'nen-zip', 'doi-ten-file', 'kiem-tra-file'].map((s) => TOOL_MAP[s]), go = (s: string) => { handOff(f); r.push(`/cong-cu/${s}`); };
  useEffect(() => ngheFile(setF), []); // file từ nút Chia sẻ hoặc "Mở bằng" khi đã cài app
  return <div><Drop multiple take={false} label="Thả file vào đây" cham="Có file cần xử lý?" nut="Chọn file trong máy" hinh={<Giay />} hint="WoldTools xem đó là file gì rồi gợi ý việc làm được" onFiles={setF} />{!!f.length && <div className="guess"><p><b className="b">{f.length > 1 ? `${f.length} file ${e.toUpperCase()}` : f[0].name}</b> <span className="soft">{size(f.reduce((a, x) => a + x.size, 0))}</span></p>{!l.length && <p className="soft small">Chưa có công cụ riêng cho loại file này, bạn vẫn có thể:</p>}<ul>{(l.length ? l.slice(0, 14) : more).map((t) => <li key={t.slug}><button type="button" className="btn alt sm" onClick={() => go(t.slug)}>{t.name}</button></li>)}</ul></div>}</div>;
}
/** Trang chủ chỉ hiện chừng này công cụ yêu thích, đủ bộ nằm ở trang Yêu thích */
const HIEN = 8;
export function Mine() { useEffect(() => { if (coPhien()) import('@/lib/notebook').then((m) => m.start()); }, []); const san = useSan(), an = san ? undefined : { visibility: 'hidden' as const }, p = useThich(), r = useVuaDung().filter((x) => !p.includes(x)).slice(0, 6); const L = (l: string[]) => <ul className="chips">{l.map((s) => <li key={s}><Link href={`/cong-cu/${s}`} prefetch={false}><BT id={s} />{TOOL_MAP[s].name}</Link></li>)}</ul>; return <section className="sec mine"><div><h2>Yêu thích</h2>{p.length ? L(p.slice(0, HIEN)) : <p className="soft" style={an}>Bấm ngôi sao ở công cụ hay dùng, lần sau mở web là có ngay ở đây.</p>}<Link href="/yeu-thich" prefetch={false} className="het" style={an}>{p.length > HIEN ? `Xem cả ${p.length}` : p.length ? 'Thêm, sắp xếp' : 'Chọn công cụ'}<BT id="u-tiep" /></Link></div>{!!r.length && <div><h2>Vừa dùng</h2>{L(r)}</div>}</section>; }
export function CopyBtn({ text, label = 'Chép' }: { text: string; label?: string }) { return <button type="button" className="btn alt sm" onClick={() => import('@/lib/file').then((m) => m.copy(text))}>{label}</button>; }
