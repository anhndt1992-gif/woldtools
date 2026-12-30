'use client';
import { useSyncExternalStore } from 'react';
import { dangToi, datMau, mauNay, theoDoiMau, type Mau } from '@/lib/mau';
import { BT } from './BT';
/** Nút một chạm ở đầu trang. Hai hình mặt trăng, mặt trời đều có sẵn, CSS chọn hình theo màu đang bật nên không bị nháy lúc mở trang */
export function NutMau() { const toi = useSyncExternalStore(theoDoiMau, dangToi, () => false); return <button type="button" className="nut-mau" aria-pressed={toi} aria-label="Nền tối" title={toi ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'} onClick={() => datMau(toi ? 'sang' : 'toi')}><BT id="u-toi" /><BT id="u-sang" /></button>; }
const CHON: [Mau, string, string][] = [['sang', 'Sáng', 'u-sang'], ['toi', 'Tối', 'u-toi'], ['may', 'Theo máy', 'u-may']];
/** Ba lựa chọn ở chân trang */
export function ChonMau() { const m = useSyncExternalStore(theoDoiMau, mauNay, () => 'sang' as Mau); return <div className="chon-mau" role="group" aria-label="Màu nền của web"><span>Màu nền</span>{CHON.map(([k, n, bt]) => <button key={k} type="button" aria-pressed={m === k} onClick={() => datMau(k)}><BT id={bt} />{n}</button>)}</div>; }
