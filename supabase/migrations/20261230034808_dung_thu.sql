-- Công cụ có hạn dùng thử: ai được dùng tới bao giờ. Máy chủ giữ ngày giờ, trình duyệt chỉ hỏi và làm theo.
create table public.dung_thu (
  chu uuid not null references auth.users (id) on delete cascade,
  cong_cu text not null check (cong_cu in ('tien-do-du-an')),
  bat_dau timestamptz not null default now(),
  -- để trống là mở hẳn, không giới hạn ngày
  den timestamptz,
  primary key (chu, cong_cu)
);
alter table public.dung_thu enable row level security;
revoke all on public.dung_thu from public, anon, authenticated;
grant select on public.dung_thu to authenticated;
create policy "xem hạn dùng của mình" on public.dung_thu for select to authenticated
  using ((chu = (select auth.uid()) and (select rieng.dang_mo())) or (select rieng.la_quan_tri()));

-- Người đang gọi còn dùng được không. p_them: nới thêm một khoảng cho phần sửa lúc mất mạng
create function rieng.con_han(p_cong_cu text, p_them interval default interval '0') returns boolean
language sql stable security definer set search_path = '' as
$$ select rieng.la_quan_tri() or (rieng.dang_mo() and exists (select 1 from public.dung_thu where chu = auth.uid() and cong_cu = p_cong_cu and (den is null or den + p_them > now()))) $$;

create function rieng.quyen_dung(p_cong_cu text) returns jsonb
language sql stable security definer set search_path = '' as
$$ select jsonb_build_object('quan_tri', rieng.la_quan_tri(), 'con', rieng.con_han(p_cong_cu), 'bat_dau', t.bat_dau, 'den', t.den, 'luc', now())
   from (select 1) x left join public.dung_thu t on t.chu = auth.uid() and t.cong_cu = p_cong_cu $$;

-- Ba ngày tính từ lúc bấm bắt đầu. Bấm lại lần nữa không được thêm ngày
create function rieng.bat_dau_dung_thu(p_cong_cu text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not rieng.dang_mo() then raise exception 'khong_co_quyen' using errcode = '42501'; end if;
  insert into public.dung_thu (chu, cong_cu, den) values (auth.uid(), p_cong_cu, now() + interval '3 days') on conflict do nothing;
  return rieng.quyen_dung(p_cong_cu);
end $$;

-- Quản trị: cộng thêm ngày, mở hẳn, hoặc khoá lại (0 ngày)
create function rieng.cap_quyen(p_id uuid, p_cong_cu text, p_ngay integer, p_mo_han boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not rieng.la_quan_tri() then raise exception 'khong_co_quyen' using errcode = '42501'; end if;
  if not coalesce(p_mo_han, false) and (p_ngay is null or p_ngay < 0 or p_ngay > 3660) then raise exception 'ngay_sai'; end if;
  insert into public.dung_thu as t (chu, cong_cu, den) values (p_id, p_cong_cu, case when p_mo_han then null else now() + make_interval(days => p_ngay) end)
    on conflict (chu, cong_cu) do update set den = case when p_mo_han then null when p_ngay = 0 then now() else greatest(coalesce(t.den, now()), now()) + make_interval(days => p_ngay) end;
end $$;

create function rieng.ds_dung_thu(p_cong_cu text)
returns table (id uuid, email text, ten text, bat_dau timestamptz, den timestamptz, so integer, sua_luc timestamptz, luc timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not rieng.la_quan_tri() then raise exception 'khong_co_quyen' using errcode = '42501'; end if;
  return query select h.id, u.email::text, h.ten, t.bat_dau, t.den, coalesce(m.so, 0), m.luc, now()
    from public.dung_thu t join public.ho_so h on h.id = t.chu join auth.users u on u.id = t.chu
    left join lateral (select count(*)::int so, max(x.nhan_luc) luc from public.muc_luu x where x.chu = t.chu and x.loai = 'du_an' and not x.xoa) m on true
    where t.cong_cu = p_cong_cu order by t.bat_dau desc limit 500;
end $$;

create function public.quyen_dung(p_cong_cu text) returns jsonb language sql stable set search_path = '' as $$ select rieng.quyen_dung(p_cong_cu) $$;
create function public.bat_dau_dung_thu(p_cong_cu text) returns jsonb language sql set search_path = '' as $$ select rieng.bat_dau_dung_thu(p_cong_cu) $$;
create function public.cap_quyen(p_id uuid, p_cong_cu text, p_ngay integer default 0, p_mo_han boolean default false) returns void language sql set search_path = '' as $$ select rieng.cap_quyen(p_id, p_cong_cu, p_ngay, p_mo_han) $$;
create function public.ds_dung_thu(p_cong_cu text) returns table (id uuid, email text, ten text, bat_dau timestamptz, den timestamptz, so integer, sua_luc timestamptz, luc timestamptz)
language sql stable set search_path = '' as $$ select * from rieng.ds_dung_thu(p_cong_cu) $$;
revoke execute on function rieng.con_han(text, interval), rieng.quyen_dung(text), rieng.bat_dau_dung_thu(text), rieng.cap_quyen(uuid, text, integer, boolean), rieng.ds_dung_thu(text),
  public.quyen_dung(text), public.bat_dau_dung_thu(text), public.cap_quyen(uuid, text, integer, boolean), public.ds_dung_thu(text) from public, anon, authenticated;
grant execute on function rieng.con_han(text, interval), rieng.quyen_dung(text), rieng.bat_dau_dung_thu(text), rieng.cap_quyen(uuid, text, integer, boolean), rieng.ds_dung_thu(text),
  public.quyen_dung(text), public.bat_dau_dung_thu(text), public.cap_quyen(uuid, text, integer, boolean), public.ds_dung_thu(text) to authenticated;

-- Kế hoạch dự án nằm chung bảng với sổ tay
alter table public.muc_luu drop constraint muc_luu_loai_check;
alter table public.muc_luu add constraint muc_luu_loai_check check (loai in ('viec', 'ghi_chu', 'danh_ba', 'thu_chi', 'cai_dat', 'du_an'));
create index muc_luu_du_an on public.muc_luu (chu) where loai = 'du_an' and not xoa;

-- Hết hạn thì kế hoạch chỉ còn xem và xoá. Nới một ngày cho phần sửa lúc mất mạng chưa kịp đưa lên
create or replace function rieng.truoc_muc_luu() returns trigger language plpgsql set search_path = '' as $$
begin
  new.sua_luc := least(new.sua_luc, clock_timestamp() + interval '10 minutes');
  if tg_op = 'UPDATE' and old.sua_luc > new.sua_luc then return null; end if;
  if new.loai = 'du_an' and not new.xoa and rieng.dang_mo() and not rieng.con_han('tien-do-du-an', interval '1 day') then return null; end if;
  new.nhan_luc := clock_timestamp();
  if new.xoa then new.du_lieu := '{}'; end if;
  return new;
end $$;
