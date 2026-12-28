-- WoldTools: tài khoản, sổ tay, góp ý, thông báo, đếm lượt dùng.
-- Hàm chạy quyền cao nằm hết trong lược đồ "rieng" (không mở ra Data API); ở "public" chỉ có vỏ gọi.

create schema if not exists rieng;
revoke all on schema rieng from public;
grant usage on schema rieng to anon, authenticated, service_role;

-- ───────── Hồ sơ người dùng ─────────
create table public.ho_so (
  id uuid primary key references auth.users (id) on delete cascade,
  ten text not null default '' check (char_length(ten) <= 80),
  vai_tro text not null default 'nguoi_dung' check (vai_tro in ('nguoi_dung', 'quan_tri')),
  khoa boolean not null default false,
  tao_luc timestamptz not null default now()
);

create function rieng.la_quan_tri() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.ho_so where id = auth.uid() and vai_tro = 'quan_tri' and not khoa) $$;

create function rieng.dang_mo() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.ho_so where id = auth.uid() and not khoa) $$;

alter table public.ho_so enable row level security;
create policy "xem hồ sơ của mình" on public.ho_so for select to authenticated
  using (id = (select auth.uid()) or (select rieng.la_quan_tri()));
create policy "sửa tên của mình" on public.ho_so for update to authenticated
  using (id = (select auth.uid()) and not khoa) with check (id = (select auth.uid()));

create function rieng.nguoi_moi() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.ho_so (id, ten)
  values (new.id, left(coalesce(nullif(btrim(new.raw_user_meta_data ->> 'ten'), ''), split_part(coalesce(new.email, ''), '@', 1)), 80))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger woldtools_nguoi_moi after insert on auth.users for each row execute function rieng.nguoi_moi();

-- ───────── Sổ tay ─────────
create table public.muc_luu (
  chu uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 40),
  loai text not null check (loai in ('viec', 'ghi_chu', 'danh_ba', 'thu_chi', 'cai_dat')),
  du_lieu jsonb not null default '{}' check (jsonb_typeof(du_lieu) = 'object' and octet_length(du_lieu::text) <= 90000),
  xoa boolean not null default false,
  sua_luc timestamptz not null,
  nhan_luc timestamptz not null default clock_timestamp(),
  primary key (chu, id)
);
create index muc_luu_nhan on public.muc_luu (chu, nhan_luc);
alter table public.muc_luu enable row level security;
create policy "xem mục của mình" on public.muc_luu for select to authenticated
  using (chu = (select auth.uid()) and (select rieng.dang_mo()));
create policy "thêm mục của mình" on public.muc_luu for insert to authenticated
  with check (chu = (select auth.uid()) and (select rieng.dang_mo()));
create policy "sửa mục của mình" on public.muc_luu for update to authenticated
  using (chu = (select auth.uid()) and (select rieng.dang_mo())) with check (chu = (select auth.uid()));

-- Máy chủ tự ghi giờ nhận; bản cũ hơn không được đè bản mới
create function rieng.truoc_muc_luu() returns trigger language plpgsql set search_path = '' as $$
begin
  new.sua_luc := least(new.sua_luc, clock_timestamp() + interval '10 minutes');
  if tg_op = 'UPDATE' and old.sua_luc > new.sua_luc then return null; end if;
  new.nhan_luc := clock_timestamp();
  if new.xoa then new.du_lieu := '{}'; end if;
  return new;
end $$;
create trigger truoc_muc_luu before insert or update on public.muc_luu for each row execute function rieng.truoc_muc_luu();

-- Mỗi người tối đa 5.000 mục đang dùng, 6 MB
create table rieng.dung_luong (
  chu uuid primary key references auth.users (id) on delete cascade,
  so integer not null default 0,
  tong integer not null default 0,
  byte bigint not null default 0
);
create function rieng.dem_muc() returns trigger language plpgsql security definer set search_path = '' as $$
declare r record; d rieng.dung_luong;
begin
  if tg_op = 'DELETE' then
    update rieng.dung_luong t set so = t.so - x.so, tong = t.tong - x.tong, byte = t.byte - x.byte
      from (select chu, count(*) filter (where not xoa)::int so, count(*)::int tong, sum(octet_length(du_lieu::text))::bigint byte from cu group by chu) x where t.chu = x.chu;
    return null;
  end if;
  if tg_op = 'INSERT' then
    for r in select chu, count(*) filter (where not xoa)::int so, count(*)::int tong, sum(octet_length(du_lieu::text))::bigint byte from moi group by chu loop
      insert into rieng.dung_luong as t (chu, so, tong, byte) values (r.chu, r.so, r.tong, r.byte)
        on conflict (chu) do update set so = t.so + r.so, tong = t.tong + r.tong, byte = t.byte + r.byte returning t.* into d;
      if d.so > 5000 or d.tong > 20000 or d.byte > 6291456 then raise exception 'day_so_tay'; end if;
    end loop;
  else
    for r in select chu, sum(so)::int so, sum(byte)::bigint byte from (
        select chu, (not xoa)::int so, octet_length(du_lieu::text) byte from moi
        union all select chu, -(not xoa)::int, -octet_length(du_lieu::text) from cu) x group by chu loop
      update rieng.dung_luong t set so = t.so + r.so, byte = t.byte + r.byte where t.chu = r.chu returning t.* into d;
      if (r.so > 0 or r.byte > 0) and (d.so > 5000 or d.byte > 6291456) then raise exception 'day_so_tay'; end if;
    end loop;
  end if;
  return null;
end $$;
create trigger dem_them after insert on public.muc_luu referencing new table as moi for each statement execute function rieng.dem_muc();
create trigger dem_sua after update on public.muc_luu referencing new table as moi old table as cu for each statement execute function rieng.dem_muc();
create trigger dem_xoa after delete on public.muc_luu referencing old table as cu for each statement execute function rieng.dem_muc();

-- ───────── Chặn gửi dồn dập (địa chỉ mạng chỉ lưu dạng băm, tự xoá sau 2 ngày) ─────────
create table rieng.han_muc (khoa text not null, luc timestamptz not null default clock_timestamp());
create index han_muc_khoa on rieng.han_muc (khoa, luc);
create function rieng.qua_han(p_khoa text, p_so integer, p_phut integer) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(p_khoa, 0));
  if (select count(*) from rieng.han_muc where khoa = p_khoa and luc > clock_timestamp() - make_interval(mins => p_phut)) >= p_so then return true; end if;
  insert into rieng.han_muc (khoa) values (p_khoa);
  return false;
end $$;
create function rieng.may_goi() returns text language sql stable set search_path = '' as
$$ select md5(coalesce(h ->> 'cf-connecting-ip', btrim(split_part(h ->> 'x-forwarded-for', ',', 1)), '')) from (select nullif(current_setting('request.headers', true), '')::jsonb as h) x $$;

-- ───────── Góp ý, báo lỗi ─────────
create table public.gop_y (
  id bigint generated always as identity primary key,
  chu uuid references auth.users (id) on delete set null,
  loai text not null default 'gop_y' check (loai in ('gop_y', 'loi', 'cong_cu', 'quen_mat_khau')),
  noi_dung text not null check (char_length(btrim(noi_dung)) between 1 and 4000),
  lien_he text not null default '' check (char_length(lien_he) <= 200),
  trang text not null default '' check (char_length(trang) <= 200),
  xong boolean not null default false,
  tao_luc timestamptz not null default now()
);
create index gop_y_chu on public.gop_y (chu);
alter table public.gop_y enable row level security;
create policy "ai cũng gửi được" on public.gop_y for insert to anon, authenticated with check (chu is not distinct from (select auth.uid()) and not xong);
create policy "quản trị xem góp ý" on public.gop_y for select to authenticated using ((select rieng.la_quan_tri()));
create policy "quản trị đánh dấu góp ý" on public.gop_y for update to authenticated using ((select rieng.la_quan_tri())) with check ((select rieng.la_quan_tri()));
create policy "quản trị xoá góp ý" on public.gop_y for delete to authenticated using ((select rieng.la_quan_tri()));
create function rieng.truoc_gop_y() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.chu := auth.uid(); new.xong := false; new.tao_luc := now();
  if rieng.qua_han('gop_y:' || rieng.may_goi(), 6, 60) or rieng.qua_han('gop_y', 400, 1440) then raise exception 'gui_qua_nhieu'; end if;
  return new;
end $$;
create trigger truoc_gop_y before insert on public.gop_y for each row execute function rieng.truoc_gop_y();

-- ───────── Thông báo trên trang chủ ─────────
create table public.thong_bao (
  id bigint generated always as identity primary key,
  noi_dung text not null check (char_length(btrim(noi_dung)) between 1 and 300),
  lien_ket text check (lien_ket is null or (char_length(lien_ket) <= 300 and lien_ket ~ '^(https://|/)')),
  hien boolean not null default true,
  tao_luc timestamptz not null default now()
);
alter table public.thong_bao enable row level security;
create policy "ai cũng xem thông báo đang hiện" on public.thong_bao for select to anon, authenticated using (hien);
create policy "quản trị xem mọi thông báo" on public.thong_bao for select to authenticated using ((select rieng.la_quan_tri()));
create policy "quản trị thêm thông báo" on public.thong_bao for insert to authenticated with check ((select rieng.la_quan_tri()));
create policy "quản trị sửa thông báo" on public.thong_bao for update to authenticated using ((select rieng.la_quan_tri())) with check ((select rieng.la_quan_tri()));
create policy "quản trị xoá thông báo" on public.thong_bao for delete to authenticated using ((select rieng.la_quan_tri()));

-- ───────── Đếm lượt mở công cụ: chỉ tên công cụ và ngày, không gắn với ai ─────────
create table public.luot_dung (
  ngay date not null,
  cong_cu text not null check (cong_cu ~ '^[a-z0-9-]{2,60}$'),
  so integer not null default 0,
  primary key (ngay, cong_cu)
);
alter table public.luot_dung enable row level security;
create policy "quản trị xem lượt dùng" on public.luot_dung for select to authenticated using ((select rieng.la_quan_tri()));
create function rieng.hom_nay() returns date language sql stable set search_path = '' as $$ select (now() at time zone 'Asia/Ho_Chi_Minh')::date $$;
create function rieng.dem_luot(p_cong_cu text) returns void language plpgsql security definer set search_path = '' as $$
declare n date := rieng.hom_nay();
begin
  if p_cong_cu is null or p_cong_cu !~ '^[a-z0-9-]{2,60}$' then return; end if;
  update public.luot_dung set so = so + 1 where ngay = n and cong_cu = p_cong_cu;
  if found then return; end if;
  if (select count(*) from public.luot_dung where ngay = n) >= 300 then return; end if;
  insert into public.luot_dung (ngay, cong_cu, so) values (n, p_cong_cu, 1) on conflict (ngay, cong_cu) do update set so = public.luot_dung.so + 1;
end $$;

-- ───────── Trang quản trị ─────────
create function rieng.thong_ke() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare n date := rieng.hom_nay();
begin
  if not rieng.la_quan_tri() then raise exception 'khong_co_quyen' using errcode = '42501'; end if;
  return jsonb_build_object(
    'tai_khoan', (select count(*) from public.ho_so),
    'moi', (select count(*) from public.ho_so where tao_luc > now() - interval '7 days'),
    'muc', (select coalesce(sum(so), 0) from rieng.dung_luong),
    'gop_y', (select count(*) from public.gop_y where not xong),
    'mb', round(pg_database_size(current_database()) / 1048576.0, 1),
    'ngay', (select coalesce(jsonb_agg(jsonb_build_array(ngay, so) order by ngay), '[]') from (select ngay, sum(so) so from public.luot_dung where ngay > n - 30 group by ngay) x),
    'cong_cu', (select coalesce(jsonb_agg(jsonb_build_array(cong_cu, so) order by so desc, cong_cu), '[]') from (select cong_cu, sum(so) so from public.luot_dung where ngay > n - 30 group by cong_cu order by 2 desc, 1 limit 30) x));
end $$;
create function rieng.ds_tai_khoan(p_tim text, p_trang integer)
returns table (id uuid, email text, ten text, vai_tro text, khoa boolean, tao_luc timestamptz, vao_luc timestamptz, so integer, tong bigint)
language plpgsql stable security definer set search_path = '' as $$
declare t text := '%' || replace(replace(replace(btrim(coalesce(p_tim, '')), '\', '\\'), '%', '\%'), '_', '\_') || '%';
begin
  if not rieng.la_quan_tri() then raise exception 'khong_co_quyen' using errcode = '42501'; end if;
  return query select h.id, u.email::text, h.ten, h.vai_tro, h.khoa, h.tao_luc, u.last_sign_in_at, coalesce(d.so, 0), count(*) over ()
    from public.ho_so h join auth.users u on u.id = h.id left join rieng.dung_luong d on d.chu = h.id
    where u.email ilike t or h.ten ilike t order by h.tao_luc desc, h.id limit 50 offset 50 * greatest(coalesce(p_trang, 0), 0);
end $$;

-- ───────── Việc hằng ngày: giữ cơ sở dữ liệu thức và dọn đồ cũ ─────────
create table rieng.lan_don (id boolean primary key default true check (id), luc timestamptz not null);
create function rieng.nhip() returns jsonb language plpgsql security definer set search_path = '' as $$
declare a integer := 0; b integer := 0;
begin
  if exists (select 1 from rieng.lan_don where luc > now() - interval '20 hours') then return jsonb_build_object('luc', now(), 'don', false); end if;
  insert into rieng.lan_don (id, luc) values (true, now()) on conflict (id) do update set luc = now();
  delete from public.muc_luu where xoa and nhan_luc < now() - interval '90 days'; get diagnostics a = row_count;
  delete from public.gop_y where xong and tao_luc < now() - interval '1 year'; get diagnostics b = row_count;
  delete from public.luot_dung where ngay < current_date - 730;
  delete from rieng.han_muc where luc < now() - interval '2 days';
  return jsonb_build_object('luc', now(), 'don', true, 'muc_xoa', a, 'gop_y_cu', b);
end $$;
create function rieng.dang_xuat_het(p_id uuid) returns boolean language plpgsql security definer set search_path = '' as $$
begin delete from auth.sessions where user_id = p_id; return true; exception when others then return false; end $$;

-- ───────── Vỏ gọi từ bên ngoài ─────────
create function public.dem_luot(p_cong_cu text) returns void language sql set search_path = '' as $$ select rieng.dem_luot(p_cong_cu) $$;
create function public.thong_ke() returns jsonb language sql stable set search_path = '' as $$ select rieng.thong_ke() $$;
create function public.ds_tai_khoan(p_tim text default '', p_trang integer default 0)
returns table (id uuid, email text, ten text, vai_tro text, khoa boolean, tao_luc timestamptz, vao_luc timestamptz, so integer, tong bigint)
language sql stable set search_path = '' as $$ select * from rieng.ds_tai_khoan(p_tim, p_trang) $$;
create function public.nhip() returns jsonb language sql set search_path = '' as $$ select rieng.nhip() $$;
create function public.qua_han(p_khoa text, p_so integer, p_phut integer) returns boolean language sql set search_path = '' as $$ select rieng.qua_han(p_khoa, p_so, p_phut) $$;
create function public.dang_xuat_het(p_id uuid) returns boolean language sql set search_path = '' as $$ select rieng.dang_xuat_het(p_id) $$;

-- ───────── Quyền: đóng hết rồi mở đúng chỗ cần ─────────
revoke all on public.ho_so, public.muc_luu, public.gop_y, public.thong_bao, public.luot_dung from public, anon, authenticated;
revoke all on all tables in schema rieng from public, anon, authenticated;
revoke execute on all functions in schema rieng from public, anon, authenticated;
revoke execute on function public.dem_luot(text), public.thong_ke(), public.ds_tai_khoan(text, integer), public.nhip(), public.qua_han(text, integer, integer), public.dang_xuat_het(uuid) from public, anon, authenticated;

grant select on public.ho_so to authenticated;
grant update (ten) on public.ho_so to authenticated;
grant select, insert, update on public.muc_luu to authenticated;
grant insert (loai, noi_dung, lien_he, trang) on public.gop_y to anon, authenticated;
grant select, delete on public.gop_y to authenticated;
grant update (xong) on public.gop_y to authenticated;
grant select on public.thong_bao to anon, authenticated;
grant insert (noi_dung, lien_ket, hien), update (noi_dung, lien_ket, hien), delete on public.thong_bao to authenticated;
grant select on public.luot_dung to authenticated;
grant all on public.ho_so, public.muc_luu, public.gop_y, public.thong_bao, public.luot_dung to service_role;
grant all on all tables in schema rieng to service_role;

grant execute on function rieng.la_quan_tri(), rieng.dang_mo() to authenticated;
grant execute on function rieng.dem_luot(text), public.dem_luot(text), rieng.nhip(), public.nhip() to anon, authenticated, service_role;
grant execute on function rieng.thong_ke(), public.thong_ke(), rieng.ds_tai_khoan(text, integer), public.ds_tai_khoan(text, integer) to authenticated;
grant execute on function rieng.qua_han(text, integer, integer), public.qua_han(text, integer, integer), rieng.dang_xuat_het(uuid), public.dang_xuat_het(uuid) to service_role;
