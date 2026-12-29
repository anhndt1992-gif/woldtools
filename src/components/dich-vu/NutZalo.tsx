'use client';
import { BT } from '@/components/BT';
import { DV } from '@/lib/dich-vu';
import { copy } from '@/lib/file';
import { ghi } from '@/lib/so-lieu';
/** Mở Zalo của người làm file. Zalo không nhận chữ soạn sẵn qua đường dẫn nên chép vào bộ nhớ tạm trước, khách chỉ việc dán */
export const NutZalo = ({ chu = `Nhắn Zalo ${DV.so}`, chep, className = 'btn alt' }: { chu?: string; chep?: string; className?: string }) => <a className={className} href={DV.link} target="_blank" rel="noopener" onClick={() => { ghi('dich_vu', 'zalo'); if (chep) copy(chep); }}><BT id="u-gop-y" />{chu}</a>;
