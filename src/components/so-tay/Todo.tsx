'use client';
import { useState } from 'react';
import { toast } from '@/lib/file';
import { today, vn } from '@/lib/dates';
import { del, put } from '@/lib/notebook';
import { I, Icon } from '@/tools/ui';
import type { Pane } from './Notebook';
import { byTime, dueGroup, GROUPS_DUE, nextDue, S, when } from './shared';
const LAP: [string, string][] = [['', 'Không lặp'], ['tuan', 'Hằng tuần'], ['thang', 'Hằng tháng']];
export default function Todo({ items }: Pane) {
  const [viec, setViec] = useState(''), [han, setHan] = useState(''), [lap, setLap] = useState(''), [edit, setEdit] = useState(''), T = today(), open = items.filter((x) => !x.du_lieu.xong), done = items.filter((x) => x.du_lieu.xong).sort(byTime);
  const add = () => { const s = viec.trim(); if (!s) return; const h = lap && !han ? T : han; put('viec', { viec: s, han: h, lap, goc: h, xong: false, tao: new Date().toISOString() }); setViec(''); setHan(''); setLap(''); };
  const tick = (id: string, d: Pane['items'][number]['du_lieu']) => { const x = !d.xong; put('viec', { ...d, xong: x }, id); if (x && S(d, 'lap') && S(d, 'han')) { const h = nextDue(S(d, 'goc') || S(d, 'han'), S(d, 'han'), S(d, 'lap')); put('viec', { ...d, xong: false, han: h, tao: new Date().toISOString() }); put('viec', { ...d, xong: true, lap: '' }, id); toast(`Xong. Lần tới: ${vn(h)}`); } };
  const rm = (ids: string[]) => { const undo = del(ids); toast(ids.length > 1 ? `Đã xoá ${ids.length} việc` : 'Đã xoá việc', ['Hoàn tác', undo]); };
  const row = (x: Pane['items'][number]) => { const d = x.du_lieu, h = S(d, 'han'); return <li key={x.id} className={d.xong ? 'done' : ''}><input type="checkbox" checked={!!d.xong} aria-label={`Xong: ${S(d, 'viec')}`} onChange={() => tick(x.id, d)} />
    {edit === x.id ? <form className="edit" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget), s = String(f.get('viec')).trim(), nh = String(f.get('han')), nl = String(f.get('lap')); if (s) put('viec', { ...d, viec: s, han: nl && !nh ? T : nh, goc: nl && !nh ? T : nh, lap: nl }, x.id); setEdit(''); }}><input className="inp" name="viec" defaultValue={S(d, 'viec')} aria-label="Việc" maxLength={500} autoFocus /><input className="inp" type="date" name="han" defaultValue={h} aria-label="Hạn" /><select className="inp" name="lap" defaultValue={S(d, 'lap')} aria-label="Lặp lại">{LAP.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select><button className="btn sm">Lưu</button><button type="button" className="btn alt sm" onClick={() => setEdit('')}>Thôi</button></form>
      : <button type="button" className="txt" title="Bấm để sửa" onClick={() => setEdit(x.id)}>{S(d, 'viec')}</button>}
    {edit !== x.id && <>{!d.xong && h && <span className={`due ${h < T ? 'late' : h === T ? 'now' : ''}`} title={vn(h)}>{when(h, T)}{S(d, 'lap') && `, ${S(d, 'lap') === 'tuan' ? 'hằng tuần' : 'hằng tháng'}`}</span>}<button type="button" className="icon" aria-label={`Xoá việc ${S(d, 'viec')}`} onClick={() => rm([x.id])}><Icon d={I.x} /></button></>}</li>; };
  return <div className="stack"><form className="addrow todo" onSubmit={(e) => { e.preventDefault(); add(); }}><input className="inp" value={viec} onChange={(e) => setViec(e.target.value)} placeholder="Việc cần làm, ví dụ: nộp báo cáo quý" aria-label="Việc cần làm" maxLength={500} /><input className="inp" type="date" value={han} onChange={(e) => setHan(e.target.value)} aria-label="Hạn" /><select className="inp" value={lap} onChange={(e) => setLap(e.target.value)} aria-label="Lặp lại">{LAP.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select><button className="btn">Thêm</button></form>
    {!items.length && <p className="soft">Chưa có việc nào. Ghi việc đầu tiên ở ô trên, có thể đặt hạn và cho lặp lại hằng tuần, hằng tháng.</p>}
    {GROUPS_DUE.map((g, i) => { const l = open.filter((x) => dueGroup(S(x.du_lieu, 'han'), T) === i).sort((a, b) => S(a.du_lieu, 'han').localeCompare(S(b.du_lieu, 'han')) || S(a.du_lieu, 'tao').localeCompare(S(b.du_lieu, 'tao'))); return l.length ? <section key={g}><h3 className={i === 0 ? 'late' : ''}>{g}</h3><ul className="todo">{l.map(row)}</ul></section> : null; })}
    {!!done.length && <details><summary>Đã xong ({done.length})</summary><ul className="todo">{done.slice(0, 100).map(row)}</ul><button type="button" className="btn alt sm" onClick={() => rm(done.map((x) => x.id))}>Xoá hết việc đã xong</button></details>}</div>;
}
