-- Dịch vụ làm file Excel: khách gửi phiếu, quản trị viên xử lý, khách xem tiến độ bằng mã phiếu.
-- Khách không đọc hay ghi thẳng vào bảng được, chỉ gọi hai hàm gui_yeu_cau_excel và xem_yeu_cau_excel.
create table public.yeu_cau_excel (
  id bigint generated always as identity primary key,
  -- Bỏ 0, 1, I, L, O cho khỏi đọc nhầm khi khách chép tay
  ma text not null unique check (ma ~ '^EX-[2-9A-HJKMNP-Z]{5}$'),
  loai text not null check (loai ~ '^[a-z-]{2,30}$'),
  noi_dung text not null check (char_length(btrim(noi_dung)) between 10 and 4000),
  ten text not null check (char_length(btrim(ten)) between 1 and 80),
  dien_thoai text not null check (dien_thoai ~ '^(0[0-9]{9,10}|\+[1-9][0-9]{7,14})$'),
  can_truoc date,
  co_file boolean not null default false,
  trang_thai text not null default 'moi' check (trang_thai in ('moi', 'trao_doi', 'bao_gia', 'dang_lam', 'cho_thu', 'xong', 'huy')),
  gia bigint check (gia between 0 and 10000000000),
  hen_giao date,
  -- Khách đọc được khi xem tiến độ
  loi_nhan text not null default '' check (char_length(loi_nhan) <= 500),
  -- Chỉ quản trị viên đọc được
  ghi_chu text not null default '' check (char_length(ghi_chu) <= 4000),
  tao_luc timestamptz not null default now(),
  doi_luc timestamptz not null default now()
);
alter table public.yeu_cau_excel enable row level security;
create policy "quản trị xem phiếu excel" on public.yeu_cau_excel for select to authenticated using ((select rieng.la_quan_tri()));
create policy "quản trị sửa phiếu excel" on public.yeu_cau_excel for update to authenticated using ((select rieng.la_quan_tri())) with check ((select rieng.la_quan_tri()));
create policy "quản trị xoá phiếu excel" on public.yeu_cau_excel for delete to authenticated using ((select rieng.la_quan_tri()));

-- Giờ đổi trạng thái do máy chủ ghi
create function rieng.truoc_yeu_cau_excel() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.trang_thai is distinct from old.trang_thai then new.doi_luc := now(); end if;
  return new;
end $$;
create trigger truoc_yeu_cau_excel before update on public.yeu_cau_excel for each row execute function rieng.truoc_yeu_cau_excel();

-- Gửi phiếu, trả về mã. Mỗi máy 5 phiếu một giờ, cả web 200 phiếu một ngày
create function rieng.gui_yeu_cau_excel(p_loai text, p_noi_dung text, p_ten text, p_dien_thoai text, p_can_truoc date, p_co_file boolean)
returns text language plpgsql security definer set search_path = '' as $$
declare m text; b bytea; chu constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
begin
  if rieng.qua_han('excel:' || rieng.may_goi(), 5, 60) or rieng.qua_han('excel', 200, 1440) then raise exception 'gui_qua_nhieu'; end if;
  for lan in 1..10 loop
    b := uuid_send(gen_random_uuid());
    select 'EX-' || string_agg(substr(chu, get_byte(b, i) % 31 + 1, 1), '' order by i) into m from generate_series(0, 4) i;
    continue when exists (select 1 from public.yeu_cau_excel where ma = m);
    insert into public.yeu_cau_excel (ma, loai, noi_dung, ten, dien_thoai, can_truoc, co_file)
      values (m, p_loai, btrim(p_noi_dung), btrim(p_ten), p_dien_thoai, p_can_truoc, coalesce(p_co_file, false));
    return m;
  end loop;
  raise exception 'thu_lai';
end $$;

-- Xem tiến độ: chỉ trả trạng thái, ngày hẹn và lời nhắn cho khách; không trả tên, số điện thoại, nội dung hay giá.
-- Mỗi máy 40 lượt một giờ nên không dò mã được
create function rieng.xem_yeu_cau_excel(p_ma text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if rieng.qua_han('xem_excel:' || rieng.may_goi(), 40, 60) or rieng.qua_han('xem_excel', 2000, 1440) then raise exception 'gui_qua_nhieu'; end if;
  return (select jsonb_build_object('ma', ma, 'loai', loai, 'trang_thai', trang_thai, 'hen_giao', hen_giao, 'loi_nhan', loi_nhan, 'tao_luc', tao_luc, 'doi_luc', doi_luc)
    from public.yeu_cau_excel where ma = upper(btrim(p_ma)));
end $$;

-- Đếm thêm: mở trang dịch vụ, bấm Zalo, gửi phiếu
alter table public.so_lieu drop constraint so_lieu_loai_check;
alter table public.so_lieu add constraint so_lieu_loai_check check (loai in ('khach', 'may', 'nguon', 'gio', 'xong', 'loi', 'tim', 'ca_phe', 'cai_app', 'dich_vu'));
create or replace function rieng.khoa_dung(l text, k text) returns boolean language sql immutable set search_path = '' as $$
  select coalesce(case l
    when 'khach' then k in ('moi', 'quay_lai')
    when 'may' then k in ('dien_thoai', 'may_tinh_bang', 'may_tinh')
    when 'nguon' then k in ('google', 'facebook', 'zalo', 'tiktok', 'youtube', 'coc_coc', 'bing', 'truc_tiep', 'khac')
    when 'gio' then k ~ '^([01][0-9]|2[0-3])$'
    when 'ca_phe' then k in ('mo', 'chep', 'tai_ma')
    when 'cai_app' then k in ('bam', 'xong')
    when 'dich_vu' then k in ('mo', 'zalo', 'gui')
    when 'xong' then k ~ '^[a-z0-9-]{2,60}$'
    when 'loi' then k ~ '^[a-z0-9-]{2,60}$'
    when 'tim' then k ~ '^[a-z0-9àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ][a-z0-9àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ %+&./-]{1,39}$'
      and char_length(regexp_replace(k, '[^0-9]', '', 'g')) < 4
  end, false)
$$;

-- Việc hằng ngày: thêm xoá phiếu đã xong hoặc đã dừng quá một năm, còn lại giữ nguyên
create or replace function rieng.nhip() returns jsonb language plpgsql security definer set search_path = '' as $$
declare a integer := 0; b integer := 0;
begin
  if exists (select 1 from rieng.lan_don where luc > now() - interval '20 hours') then return jsonb_build_object('luc', now(), 'don', false); end if;
  insert into rieng.lan_don (id, luc) values (true, now()) on conflict (id) do update set luc = now();
  delete from public.muc_luu where xoa and nhan_luc < now() - interval '90 days'; get diagnostics a = row_count;
  delete from public.gop_y where xong and tao_luc < now() - interval '1 year'; get diagnostics b = row_count;
  delete from public.yeu_cau_excel where trang_thai in ('xong', 'huy') and doi_luc < now() - interval '1 year';
  delete from public.luot_dung where ngay < current_date - 730;
  delete from public.so_lieu where ngay < current_date - 730;
  delete from rieng.han_muc where luc < now() - interval '2 days';
  return jsonb_build_object('luc', now(), 'don', true, 'muc_xoa', a, 'gop_y_cu', b);
end $$;

-- Vỏ gọi từ bên ngoài
create function public.gui_yeu_cau_excel(p_loai text, p_noi_dung text, p_ten text, p_dien_thoai text, p_can_truoc date default null, p_co_file boolean default false)
returns text language sql set search_path = '' as $$ select rieng.gui_yeu_cau_excel(p_loai, p_noi_dung, p_ten, p_dien_thoai, p_can_truoc, p_co_file) $$;
create function public.xem_yeu_cau_excel(p_ma text) returns jsonb language sql set search_path = '' as $$ select rieng.xem_yeu_cau_excel(p_ma) $$;

-- Quyền: đóng hết rồi mở đúng chỗ cần
revoke all on public.yeu_cau_excel from public, anon, authenticated;
revoke execute on function rieng.truoc_yeu_cau_excel(), rieng.gui_yeu_cau_excel(text, text, text, text, date, boolean), rieng.xem_yeu_cau_excel(text),
  public.gui_yeu_cau_excel(text, text, text, text, date, boolean), public.xem_yeu_cau_excel(text) from public, anon, authenticated;
grant select, delete on public.yeu_cau_excel to authenticated;
grant update (trang_thai, gia, hen_giao, loi_nhan, ghi_chu) on public.yeu_cau_excel to authenticated;
grant all on public.yeu_cau_excel to service_role;
grant execute on function rieng.gui_yeu_cau_excel(text, text, text, text, date, boolean), public.gui_yeu_cau_excel(text, text, text, text, date, boolean),
  rieng.xem_yeu_cau_excel(text), public.xem_yeu_cau_excel(text) to anon, authenticated;
