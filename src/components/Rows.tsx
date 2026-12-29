import Link from 'next/link';
export const Crumb = ({ items }: { items: [string, string?][] }) => <nav className="crumb" aria-label="Đường dẫn">{items.map(([n, h], i) => <span key={i}>{i > 0 && <span aria-hidden="true">/ </span>}{h ? <Link href={h} prefetch={false}>{n}</Link> : n}</span>)}</nav>;
