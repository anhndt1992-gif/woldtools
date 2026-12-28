'use client';
import { useEffect, useRef, useState } from 'react';
import { copy, safeName, save, toast } from '@/lib/file';
import { del, put } from '@/lib/notebook';
import { key } from '@/lib/text';
import { I, Icon } from '@/tools/ui';
import type { Pane } from './Notebook';
import { byTime, S } from './shared';
const title = (s: string) => s.split('\n').find((x) => x.trim())?.trim() || 'Ghi chú trống', day = (s: string) => new Date(s).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export default function Notes({ items }: Pane) {
  const [q, setQ] = useState(''), [id, setId] = useState(''), [draft, setDraft] = useState(false), ta = useRef<HTMLTextAreaElement>(null), k = key(q), sorted = [...items].sort((a, b) => +!!b.du_lieu.ghim - +!!a.du_lieu.ghim || byTime(a, b)), list = k ? sorted.filter((x) => key(S(x.du_lieu, 'nd')).includes(k)) : sorted, cur = items.find((x) => x.id === id), text = cur ? S(cur.du_lieu, 'nd') : '';
  useEffect(() => { if (id || draft) ta.current?.focus({ preventScroll: matchMedia('(min-width: 761px)').matches }); }, [id, draft]);
  const tidy = () => { if (cur && !text.trim()) del([cur.id]); }, pick = (x: string) => { tidy(); setDraft(false); setId(x); }, fresh = () => { tidy(); setId(''); setDraft(true); };
  const type = (s: string) => { if (cur) put('ghi_chu', { ...cur.du_lieu, nd: s }, cur.id); else if (s) { setId(put('ghi_chu', { nd: s, ghim: false })); setDraft(false); } };
  const rm = () => { if (!cur) return; const undo = del([cur.id]), was = cur.id; setId(''); toast('Đã xoá ghi chú', ['Hoàn tác', () => { undo(); setId(was); }]); }, show = !!cur || draft;
  return <div className={`notes ${show ? 'open' : ''}`}><div className="nlist"><div className="bar"><button type="button" className="btn sm" onClick={fresh}>Ghi chú mới</button></div>{items.length > 4 && <input className="inp" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm trong ghi chú" aria-label="Tìm trong ghi chú" />}
    {!items.length ? <p className="soft small">Chưa có ghi chú nào.</p> : !list.length ? <p className="soft small">Không có ghi chú chứa “{q}”.</p> : <ul>{list.map((x) => <li key={x.id}><button type="button" aria-pressed={x.id === id} onClick={() => pick(x.id)}><b>{!!x.du_lieu.ghim && <Icon d={I.pin} />}{title(S(x.du_lieu, 'nd')).slice(0, 80)}</b><span>{day(x.sua_luc)}</span></button></li>)}</ul>}</div>
    <div className="nedit">{show ? <><div className="bar"><button type="button" className="btn alt sm only-m" onClick={() => { tidy(); setId(''); setDraft(false); }}>Về danh sách</button>{cur && <><button type="button" className="btn alt sm" aria-pressed={!!cur.du_lieu.ghim} onClick={() => put('ghi_chu', { ...cur.du_lieu, ghim: !cur.du_lieu.ghim }, cur.id)}>{cur.du_lieu.ghim ? 'Bỏ ghim' : 'Ghim lên đầu'}</button><button type="button" className="btn alt sm" onClick={() => copy(text)}>Chép</button><button type="button" className="btn alt sm" onClick={() => save(new Blob([`\ufeff${text.replace(/\n/g, '\r\n')}`], { type: 'text/plain' }), `${safeName(title(text)).slice(0, 60)}.txt`)}>Tải .txt</button><button type="button" className="btn red sm" onClick={rm}>Xoá</button></>}</div><textarea ref={ta} className="inp" value={text} maxLength={20000} onChange={(e) => type(e.target.value)} placeholder="Gõ ghi chú ở đây. Dòng đầu là tiêu đề, web tự lưu." aria-label="Nội dung ghi chú" />{text.length > 18000 && <p className="small soft">Còn {(20000 - text.length).toLocaleString('vi-VN')} ký tự.</p>}</> : <p className="soft">Chọn một ghi chú bên trái, hoặc tạo ghi chú mới.</p>}</div></div>;
}
