'use client';
import { useEffect, useMemo, useState } from 'react';
import { CALCS } from './calc';
import { copy } from '@/lib/file';
import { today } from '@/lib/dates';
import { parseNum } from '@/lib/number';
import { BT } from '@/components/BT';
import type { Field, Vals } from './calc/types';
import { MoneyInput, Msg, Table } from './ui';
/** Ô ngắn thì trên điện thoại nhãn và ô nằm cùng hàng, để kết quả không bị đẩy xuống quá xa */
const gon = (f: Field) => f.label.length <= 32 && (['money', 'number', 'percent', 'date'].includes(f.type) || (f.type === 'select' && f.options!.every(([, n]) => n.length <= 16)));
export default function CalcTool({ slug }: { slug: string }) {
  const calc = CALCS[slug], [raw, setRaw] = useState<Record<string, string> | null>(null);
  useEffect(() => { setRaw(Object.fromEntries(calc.fields.map((f) => [f.id, f.def === 'today' ? today() : f.def ?? '']))); }, [calc]);
  const vals = useMemo(() => { const v: Vals = {}; if (raw) for (const f of calc.fields) v[f.id] = ['money', 'number', 'percent'].includes(f.type) ? parseNum(raw[f.id]) : raw[f.id]; return v; }, [raw, calc]);
  const r = useMemo(() => { if (!raw) return null; for (const f of calc.fields) if (['money', 'number', 'percent'].includes(f.type) && !f.optional && (!f.show || f.show(vals)) && !Number.isFinite(vals[f.id])) return `Nhập số cho ô "${f.label}".`; return calc.compute(vals); }, [vals, raw, calc]);
  if (!raw || !r) return <p className="dang-mo">Đang mở…</p>;
  const set = (k: string, x: string) => setRaw({ ...raw, [k]: x });
  const text = typeof r === 'string' ? '' : [`${r.main.label}: ${r.main.value}`, ...(r.words ? [`Bằng chữ: ${r.words}`] : []), ...(r.rows ?? []).map((x) => `${x.label}: ${x.value}`)].join('\n');
  return <div className="two tinh" data-calc={slug}>
    <div className="stack o-nhap">{calc.fields.filter((f) => !f.show || f.show(vals)).map((f) => f.type === 'check'
      ? <label className="chk" key={f.id}><input type="checkbox" checked={!!raw[f.id]} onChange={(e) => set(f.id, e.target.checked ? '1' : '')} /><span>{f.label}</span></label>
      : <label key={f.id} className={`fld ${gon(f) ? 'hang' : ''}`}><span>{f.label}</span>{f.type === 'select' ? <select value={raw[f.id]} onChange={(e) => set(f.id, e.target.value)}>{f.options!.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
        : f.type === 'area' ? <textarea rows={6} value={raw[f.id]} onChange={(e) => set(f.id, e.target.value)} />
          : f.type === 'date' ? <input type="date" value={raw[f.id]} min="1900-01-01" max="2199-12-31" onChange={(e) => set(f.id, e.target.value)} />
            : <span className={`unit ${raw[f.id].length > 11 ? 'dai' : ''}`}>{f.type === 'money' ? <MoneyInput value={raw[f.id]} set={(x) => set(f.id, x)} /> : <input inputMode="decimal" autoComplete="off" value={raw[f.id]} onChange={(e) => set(f.id, e.target.value)} />}{(f.unit || f.type === 'money') && <i>{f.unit ?? 'đồng'}</i>}</span>}{f.hint && <span className="hint">{f.hint}</span>}</label>)}</div>
    <div className="result stack">{typeof r === 'string' ? <Msg>{r}</Msg> : <>
      <div className="kq"><div className="main" aria-live="polite"><span>{r.main.label}</span><b className={r.main.value.length > 26 ? 'long' : ''}>{r.main.value}</b>{r.words && <span className="small">Bằng chữ: {r.words}</span>}</div>
        {!!r.rows?.length && <ul className="lines">{r.rows.map((x, i) => <li key={i} className={`${x.strong ? 'strong' : ''} ${x.sub ? 'sub' : ''} ${x.value.length > 30 ? 'long' : ''}`}><span>{x.label}</span><span>{x.value}</span></li>)}</ul>}</div>
      <div className="bar"><button type="button" className="btn alt sm" onClick={() => copy(text)}><BT id="u-chep" />Chép kết quả</button>{!!r.table?.rows.length && <button type="button" className="btn alt sm" onClick={async () => { const { saveSheet } = await import('@/lib/sheet'); await saveSheet([{ name: 'Bảng', head: r.table!.head, rows: r.table!.rows }], `${r.table!.file}.xlsx`); }}><BT id="u-tai" />Tải bảng Excel</button>}</div>
      {!!r.table?.rows.length && <Table head={r.table.head} rows={r.table.rows} right={(i) => i > 1} />}
      {r.note && <p className="note">{r.note}</p>}
      {calc.src && <p className="can-cu">Căn cứ: {calc.src}. Số liệu đối chiếu ngày 28/12/2026, dùng để ước tính, không thay cho ý kiến của cơ quan thuế, bảo hiểm.</p>}</>}</div>
  </div>;
}
