'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from '@/lib/file';
import { leave, start } from '@/lib/notebook';
import { callFn, cloud, coPhien, rest } from '@/lib/supabase';
import { Fld, Msg } from '@/tools/ui';
import { authErr } from './api';
type Mode = 'vao' | 'moi' | 'quen' | 'dat';
const NAME: Record<Mode, string> = { vao: 'Đăng nhập', moi: 'Mở tài khoản', quen: 'Quên mật khẩu', dat: 'Đặt mật khẩu mới' };
const LOI: Record<Mode, string> = { vao: 'Có tài khoản thì sổ tay và công cụ yêu thích mở được trên mọi máy.', moi: 'Mở tài khoản không mất tiền. Sổ tay và công cụ yêu thích mở được trên mọi máy, dùng thử được công cụ Tiến độ dự án.', quen: 'Nhập email bạn đã dùng để mở tài khoản.', dat: 'Đặt xong là vào luôn tài khoản. Các máy khác sẽ phải đăng nhập lại bằng mật khẩu mới.' };
export default function Login() {
  const [mode, setMode] = useState<Mode>('vao'), [mail, setMail] = useState(''), [pw, setPw] = useState(''), [ten, setTen] = useState(''), [see, setSee] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [sent, setSent] = useState<'' | 'thu' | 'quan-tri'>(''), [ma, setMa] = useState(''), [back, setBack] = useState('/so-tay'), r = useRouter();
  useEffect(() => {
    const s = new URLSearchParams(location.search), v = s.get('ve') ?? '', ok = /^\/[a-z0-9]/.test(v); if (ok) setBack(v); if (s.has('moi')) setMode('moi');
    // Mở từ thư đặt lại mật khẩu: mã nằm sau dấu #, không đi lên máy chủ web
    const doc = () => { const m = /^#dat-lai=([\w-]{20,200})$/.exec(location.hash)?.[1]; if (m) { setMa(m); setMode('dat'); setErr(''); setSent(''); setPw(''); } return !!m; };
    addEventListener('hashchange', doc); const thoi = () => removeEventListener('hashchange', doc); if (doc()) return thoi;
    // Hỏi máy chủ trước: phiên cũ có thể đã bị thu hồi, chuyển trang ngay sẽ lạc mất chỗ định tới
    if (coPhien()) cloud().then((s) => s.auth.getUser()).then(({ data }) => { if (data.user) r.replace(ok ? v : '/tai-khoan'); }).catch(() => {});
    return thoi;
  }, [r]);
  const go = async () => {
    setBusy(true); setErr('');
    try {
      let email = mail.trim().toLowerCase();
      if (mode === 'quen') { if ((await callFn<{ thu: boolean }>('tai-khoan', { viec: 'quen_mat_khau', email })).thu) { setSent('thu'); return; } const x = await rest('gop_y', { loai: 'quen_mat_khau', noi_dung: 'Xin đặt lại mật khẩu', lien_he: email, trang: '/dang-nhap' }); if (!x?.ok) throw new Error(/gui_qua_nhieu/.test(await x!.text()) ? 'Bạn đã gửi nhiều lần. Đợi một giờ rồi gửi lại nhé.' : 'Chưa gửi được. Thử lại sau ít phút.'); setSent('quan-tri'); return; }
      if (mode === 'dat') { email = (await callFn<{ email: string }>('tai-khoan', { viec: 'dat_mat_khau_moi', ma, mat_khau: pw })).email; history.replaceState(null, '', location.pathname); setMail(email); setMode('vao'); if (coPhien()) await leave().catch(() => 0); toast('Đã đặt mật khẩu mới'); }
      if (mode === 'moi') await callFn('tai-khoan', { viec: 'dang_ky', email, mat_khau: pw, ten });
      const { error } = await (await cloud()).auth.signInWithPassword({ email, password: pw }); if (error) throw error; dispatchEvent(new Event('wt-phien')); start(); /* dọn ngay Yêu thích của người dùng trước, nếu có */ r.push(back);
    } catch (e) { setErr(authErr(e)); } finally { setBusy(false); }
  };
  const pick = (m: Mode) => { setMode(m); setErr(''); setSent(''); }, moiMk = mode === 'moi' || mode === 'dat';
  return <div className="narrow login"><h1>{NAME[mode]}</h1><p className="soft">{LOI[mode]}</p>
    {sent === 'thu' ? <Msg kind="ok">Nếu {mail.trim()} đã có tài khoản thì thư đang tới. Mở thư, bấm “Đặt mật khẩu mới” là xong. Vài phút chưa thấy thì xem mục Thư rác, hoặc xem lại email gõ đúng chưa. <button type="button" className="btn alt sm" onClick={() => setSent('')}>Gõ lại email</button></Msg> : sent ? <Msg kind="ok">Đã nhận yêu cầu cho {mail.trim()}. Quản trị viên sẽ gửi mật khẩu tạm vào đúng email đó, bạn đăng nhập rồi đổi lại trong trang Tài khoản.</Msg> : <form className="tool stack" onSubmit={(e) => { e.preventDefault(); if (!busy) go(); }}>
      {mode === 'moi' && <Fld label="Tên của bạn"><input value={ten} onChange={(e) => setTen(e.target.value)} autoComplete="name" maxLength={80} required /></Fld>}
      {mode !== 'dat' && <Fld label="Email"><input type="email" value={mail} onChange={(e) => setMail(e.target.value)} autoComplete="email" inputMode="email" maxLength={200} required /></Fld>}
      {mode !== 'quen' && <Fld label={mode === 'dat' ? 'Mật khẩu mới' : 'Mật khẩu'} hint={moiMk ? 'Ít nhất 8 ký tự.' : undefined}><input type={see ? 'text' : 'password'} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete={moiMk ? 'new-password' : 'current-password'} minLength={moiMk ? 8 : 1} maxLength={72} required /></Fld>}
      {mode !== 'quen' && <label className="chk small"><input type="checkbox" checked={see} onChange={(e) => setSee(e.target.checked)} /><span>Hiện mật khẩu</span></label>}
      {err && <Msg kind="err">{err}</Msg>}<button className="btn" disabled={busy}>{busy ? 'Đang gửi…' : mode === 'quen' ? 'Gửi' : NAME[mode]}</button></form>}
    <p className="bar small">{(Object.keys(NAME) as Mode[]).filter((m) => m !== mode && m !== 'dat').map((m) => <button key={m} type="button" className="link" onClick={() => pick(m)}>{m === 'vao' ? 'Đã có tài khoản, đăng nhập' : m === 'moi' ? 'Chưa có tài khoản, mở mới' : 'Quên mật khẩu'}</button>)}</p></div>;
}
