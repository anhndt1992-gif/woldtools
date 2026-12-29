'use client';
import { Fragment, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { DV } from '@/lib/dich-vu';
import { hasCloud } from '@/lib/supabase';
import { MAU } from '@/templates/list';
import { byGroup, GROUPS, ROLES, TOOL_MAP, TOOLS } from '@/tools/registry';
import { BT } from './BT';
import { NutCaiApp } from './CaiApp';
import { useGhim } from './Sao';
/** Menu trái trên máy tính. Đang ở công cụ nào thì nhóm của nó mở sẵn, để nhảy sang việc kế bên. */
export default function Menu() {
  const p = usePathname(), ghim = useGhim(), box = useRef<HTMLElement>(null), slug = p.startsWith('/cong-cu/') ? p.split('/')[2] : '', nhom = slug ? TOOL_MAP[slug]?.group : p.startsWith('/nhom/') ? p.split('/')[2] : '', [gon, setGon] = useState(false);
  useEffect(() => { setGon(document.documentElement.classList.contains('menu-gon')); }, []);
  useEffect(() => { const m = box.current, a = m?.querySelector<HTMLElement>('.con [aria-current=page]') ?? m?.querySelector<HTMLElement>('[aria-current=page]'); if (m && a) { const y = a.offsetTop; if (y < m.scrollTop + 40 || y > m.scrollTop + m.clientHeight - 80) m.scrollTop = y - m.clientHeight / 3; } }, [p]);
  const M = ({ href, id, name, so, lop }: { href: string; id: string; name: string; so?: number; lop?: string }) => <Link href={href} prefetch={false} className={lop} title={gon ? name : undefined} aria-current={p === href ? 'page' : href === `/nhom/${nhom}` || (href === '/mau' && p.startsWith('/mau/')) ? true : undefined}><BT id={id} /><span>{name}</span>{so !== undefined && <small>{so}</small>}</Link>;
  return <nav className="menu" ref={box} aria-label="Danh mục">
    <M href="/" id="u-nha" name="Trang chủ" /><M href="/cong-cu" id="u-luoi" name="Tất cả công cụ" so={TOOLS.length} /><M href="/mau" id="u-mau" name="Mẫu Word, Excel" so={MAU.length} /><M href="/so-tay" id="u-so-tay" name="Sổ tay" />
    <p className="nhan">Nhờ làm riêng, có phí</p><M href={DV.duong} id="pdf-sang-excel" name={DV.ten} lop="dv" />
    {!!ghim.length && <><p className="nhan">Đã ghim</p>{ghim.map((s) => <M key={s} href={`/cong-cu/${s}`} id={s} name={TOOL_MAP[s].name} />)}</>}
    <p className="nhan">Nhóm công cụ</p>
    {GROUPS.map((g) => <Fragment key={g.id}><M href={`/nhom/${g.id}`} id={`g-${g.id}`} name={g.name} so={byGroup(g.id).length} />{slug && g.id === nhom && <div className="con">{byGroup(g.id).map((t) => <Link key={t.slug} href={`/cong-cu/${t.slug}`} prefetch={false} aria-current={t.slug === slug ? 'page' : undefined}><span>{t.name}</span></Link>)}</div>}</Fragment>)}
    <p className="nhan">Theo nghề</p>{ROLES.map((r) => <M key={r.id} href={`/viec/${r.id}`} id={`r-${r.id}`} name={r.name} />)}
    <p className="nhan">WoldTools</p><NutCaiApp chu="Tải app về máy" />{hasCloud && <M href="/gop-y" id="u-gop-y" name="Góp ý, báo lỗi" />}<M href="/gioi-thieu" id="u-khien" name="Giới thiệu, bảo mật" />
    <button type="button" className="gon" aria-pressed={gon} title={gon ? 'Mở rộng menu' : undefined} onClick={() => { const g = document.documentElement.classList.toggle('menu-gon'); setGon(g); try { localStorage.setItem('wt:menu', g ? 'gon' : ''); } catch { /* máy chặn lưu */ } }}><BT id="u-thu-gon" /><span>Thu gọn menu</span></button>
  </nav>;
}
