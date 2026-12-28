'use client';
import { useEffect, useState } from 'react';
import { leave } from '@/lib/notebook';
import { cloud } from '@/lib/supabase';
export type Me = { id: string; mail: string; ten: string; quanTri: boolean };
/** Lỗi đăng nhập viết theo cách người dùng hiểu */
export function authErr(e: unknown) {
  const x = e as { code?: string; message?: string; status?: number }, m = `${x?.code ?? ''} ${x?.message ?? ''}`;
  if (/invalid_credentials|Invalid login/i.test(m)) return 'Email hoặc mật khẩu chưa đúng.'; if (/banned/i.test(m)) return 'Tài khoản đang bị khoá. Nếu bạn nghĩ đây là nhầm lẫn, hãy gửi góp ý.';
  if (/rate|429/i.test(m) || x?.status === 429) return 'Thử nhiều lần quá. Đợi vài phút rồi làm lại nhé.'; if (/same_password/i.test(m)) return 'Mật khẩu mới đang giống mật khẩu cũ.'; if (/weak_password/i.test(m)) return 'Mật khẩu này dễ đoán quá, chọn mật khẩu khác giúp nhé.';
  if (/session|jwt|refresh/i.test(m)) return 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.'; if (/fetch|network|load failed/i.test(m)) return 'Mạng chập chờn. Kiểm tra mạng rồi thử lại.'; if (e instanceof Error && /[à-ỹ]/i.test(e.message)) return e.message; return 'Chưa làm được. Thử lại sau ít phút.';
}
/** null: đang hỏi; false: chưa đăng nhập; 'loi': có phiên nhưng máy chủ chưa trả lời, không được đẩy qua trang Đăng nhập kẻo nhảy vòng tròn */
export function useMe(): [Me | null | false | 'loi', (m: Me) => void] {
  const [me, setMe] = useState<Me | null | false | 'loi'>(null), co = () => !!localStorage.getItem('wt-phien');
  useEffect(() => {
    let on = true; const xong = (x: Me | false | 'loi') => { if (on) setMe(x); };
    (async () => {
      if (!co()) return xong(false); const s = await cloud(), { data } = await s.auth.getUser(); if (!data.user) return xong(co() ? 'loi' : false);
      const { data: h, error } = await s.from('ho_so').select('ten,vai_tro,khoa').eq('id', data.user.id).maybeSingle(); if (error) return xong('loi');
      if (!h || h.khoa) { await leave(true); return xong(false); } xong({ id: data.user.id, mail: data.user.email ?? '', ten: h.ten, quanTri: h.vai_tro === 'quan_tri' });
    })().catch(() => xong(co() ? 'loi' : false)); return () => { on = false; };
  }, []);
  return [me, setMe];
}
