-- Đổi mật khẩu, bị khoá hay đăng xuất từ máy khác thì phiên cũ mất hiệu lực ngay,
-- không đợi thẻ truy cập hết hạn (tối đa một giờ)
create function rieng.con_phien() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from auth.sessions where id = nullif(auth.jwt() ->> 'session_id', '')::uuid and user_id = auth.uid()) $$;
revoke execute on function rieng.con_phien() from public, anon, authenticated;

create or replace function rieng.la_quan_tri() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.ho_so where id = auth.uid() and vai_tro = 'quan_tri' and not khoa) and rieng.con_phien() $$;

create or replace function rieng.dang_mo() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.ho_so where id = auth.uid() and not khoa) and rieng.con_phien() $$;

alter policy "sửa tên của mình" on public.ho_so
  using (id = (select auth.uid()) and (select rieng.dang_mo())) with check (id = (select auth.uid()));
