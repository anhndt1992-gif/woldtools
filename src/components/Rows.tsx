import Link from 'next/link';
import { TOOL_MAP } from '@/tools/registry';
export const ToolRows = ({ list }: { list: string[] }) => <ul className="rows">{list.filter((s) => TOOL_MAP[s]).map((s) => <li key={s}><Link href={`/cong-cu/${s}`} prefetch={false}><b>{TOOL_MAP[s].name}</b><span>{TOOL_MAP[s].desc}</span></Link></li>)}</ul>;
export const Crumb = ({ items }: { items: [string, string?][] }) => <nav className="crumb" aria-label="Đường dẫn">{items.map(([n, h], i) => <span key={i}>{i > 0 && <span aria-hidden="true">/ </span>}{h ? <Link href={h} prefetch={false}>{n}</Link> : n}</span>)}</nav>;
