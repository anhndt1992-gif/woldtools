import Link from 'next/link';
import { MAU_MAP } from '@/templates/list';
import { TOOL_MAP } from '@/tools/registry';
import { BT, O } from './BT';
import { Sao } from './Sao';
/** Lưới thẻ công cụ, có ngôi sao để thêm vào Yêu thích */
export const ToolCards = ({ list }: { list: string[] }) => <ul className="the">{list.filter((s) => TOOL_MAP[s]).map((s) => <li key={s}><Link href={`/cong-cu/${s}`} prefetch={false}><O id={s} /><span><b>{TOOL_MAP[s].name}</b><span>{TOOL_MAP[s].desc}</span>{TOOL_MAP[s].thu && <small className="nhan-thu"><BT id="u-khoa" />Đăng ký, dùng thử {TOOL_MAP[s].thu} ngày</small>}</span></Link><Sao slug={s} /></li>)}</ul>;
/** Lưới thẻ mẫu Word, Excel */
export const MauCards = ({ list }: { list: string[] }) => <ul className="the">{list.filter((s) => MAU_MAP[s]).map((s) => <li key={s}><Link href={`/mau/${s}`} prefetch={false} className={`mau-${MAU_MAP[s].kind}`}><O id={`m-${MAU_MAP[s].kind}`} /><span><b>{MAU_MAP[s].name}</b><span>{MAU_MAP[s].desc}</span></span></Link></li>)}</ul>;
