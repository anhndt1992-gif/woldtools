'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { callFn, cloud, rest } from '@/lib/supabase';
import { Fld, Msg } from '@/tools/ui';
import { authErr } from './api';
type Mode = 'vao' | 'moi' | 'quen';
const NAME: Record<Mode, string> = { vao: 'Đăng nhập', moi: 'Mở tài khoản', quen: 'Quên mật khẩu' };
export default function Login() {
  const [mode, setMode] = useState<Mode>('vao'), [mail, setMail] = useState(''), [pw, setPw] = useState(''), [ten, setTen] = useState(''), [see, setSee] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [sent, setSent] = useState(false), [back, setBack] = useState('/so-tay'), r = useRouter();
  useEffect(() => {
    const v = new URLSearchParams(location.search).get('ve') ?? '', ok = /^\/[a-z0-9]/.test(v); if (ok) setBack(v);
    // Hỏi máy chủ trước: phiên cũ có thể đã bị thu hồi, chuyển trang ngay sẽ lạc mất chỗ định tới
    if (localStorage.getItem('wt-phien')) cloud().then((s) => s.auth.getUser()).then(({ data }) => { if (data.user) r.replace(ok ? v : '/tai-khoan'); }).catch(() => {});
  }, [r]);
  const go = async () => {
    setBusy(true); setErr('');
    try {
      const email = mail.trim().toLowerCase();
      if (mode === 'quen') { const x = await rest('gop_y', { loai: 'quen_mat_khau', noi_dung: 'Xin đặt lại mật khẩu', lien_he: email, trang: '/dang-nhap' }); if (!x?.ok) throw new Error(/gui_qua_nhieu/.test(await x!.text()) ? 'Bạn đã gửi nhiều lần. Đợi một giờ rồi gửi lại nhé.' : 'Chưa gửi được. Thử lại sau ít phút.'); setSent(true); return; }
      if (mode === 'moi') await callFn('tai-khoan', { viec: 'dang_ky', email, mat_khau: pw, ten });
      const { error } = await (await cloud()).auth.signInWithPassword({ email, password: pw }); if (error) throw error; dispatchEvent(new Event('wt-phien')); r.push(back);
    } catch (e) { setErr(authErr(e)); } finally { setBusy(false); }
  };
  const pick = (m: Mode) => { setMode(m); setErr(''); setSent(false); };
  return <div className="narrow login"><h1>{NAME[mode]}</h1><p className="soft">{mode === 'quen' ? 'Nhập email đã đăng ký. Quản trị viên sẽ đặt mật khẩu tạm và gửi vào đúng email đó.' : 'Có tài khoản thì sổ tay và công cụ đã ghim mở được trên mọi máy. Không có tài khoản vẫn dùng đủ mọi công cụ.'}</p>
    {sent ? <Msg kind="ok">Đã nhận yêu cầu cho {mail.trim()}. Khi có mật khẩu tạm, bạn đăng nhập rồi đổi lại trong trang Tài khoản.</Msg> : <form className="tool stack" onSubmit={(e) => { e.preventDefault(); if (!busy) go(); }}>
      {mode === 'moi' && <Fld label="Tên của bạn"><input value={ten} onChange={(e) => setTen(e.target.value)} autoComplete="name" maxLength={80} required /></Fld>}
      <Fld label="Email"><input type="email" value={mail} onChange={(e) => setMail(e.target.value)} autoComplete="email" inputMode="email" maxLength={200} required /></Fld>
      {mode !== 'quen' && <Fld label="Mật khẩu" hint={mode === 'moi' ? 'Ít nhất 8 ký tự.' : undefined}><input type={see ? 'text' : 'password'} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete={mode === 'moi' ? 'new-password' : 'current-password'} minLength={mode === 'moi' ? 8 : 1} maxLength={72} required /></Fld>}
      {mode !== 'quen' && <label className="chk small"><input type="checkbox" checked={see} onChange={(e) => setSee(e.target.checked)} /><span>Hiện mật khẩu</span></label>}
      {err && <Msg kind="err">{err}</Msg>}<button className="btn" disabled={busy}>{busy ? 'Đang gửi…' : mode === 'quen' ? 'Gửi yêu cầu' : NAME[mode]}</button></form>}
    <p className="bar small">{(Object.keys(NAME) as Mode[]).filter((m) => m !== mode).map((m) => <button key={m} type="button" className="link" onClick={() => pick(m)}>{m === 'vao' ? 'Đã có tài khoản, đăng nhập' : m === 'moi' ? 'Chưa có tài khoản, mở mới' : 'Quên mật khẩu'}</button>)}</p></div>;
}
