-- Số liệu cho trang quản trị: chỉ là số cộng dồn theo ngày, không gắn với ai.
-- Trình duyệt tự xếp loại ngay trên máy rồi gửi tên nhóm ("khách mới", "điện thoại", "tới từ Google");
-- không có mã định danh, tên file hay nội dung nào của người dùng đi kèm.
create table public.so_lieu (
  ngay date not null,
  loai text not null check (loai in ('khach', 'may', 'nguon', 'gio', 'xong', 'loi', 'tim', 'ca_phe', 'cai_app')),
  khoa text not null check (char_length(khoa) between 1 and 60),
  so integer not null default 0,
  primary key (ngay, loai, khoa)
);
alter table public.so_lieu enable row level security;
create policy "quản trị xem số liệu" on public.so_lieu for select to authenticated using ((select rieng.la_quan_tri()));

-- Khoá nào được ghi. Từ khoá tìm chỉ nhận chữ tiếng Việt viết thường, bỏ mọi chuỗi có từ 4 chữ số (điện thoại, căn cước)
create function rieng.khoa_dung(l text, k text) returns boolean language sql immutable set search_path = '' as $$
  select coalesce(case l
    when 'khach' then k in ('moi', 'quay_lai')
    when 'may' then k in ('dien_thoai', 'may_tinh_bang', 'may_tinh')
    when 'nguon' then k in ('google', 'facebook', 'zalo', 'tiktok', 'youtube', 'coc_coc', 'bing', 'truc_tiep', 'khac')
    when 'gio' then k ~ '^([01][0-9]|2[0-3])$'
    when 'ca_phe' then k in ('mo', 'chep', 'tai_ma')
    when 'cai_app' then k in ('bam', 'xong')
    when 'xong' then k ~ '^[a-z0-9-]{2,60}$'
    when 'loi' then k ~ '^[a-z0-9-]{2,60}$'
    when 'tim' then k ~ '^[a-z0-9àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ][a-z0-9àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ %+&./-]{1,39}$'
      and char_length(regexp_replace(k, '[^0-9]', '', 'g')) < 4
  end, false)
$$;

-- Nhận một lô tối đa 8 mục [{"l": loại, "k": khoá}]. Mục sai thì bỏ qua, không báo lỗi về trình duyệt.
create function rieng.ghi_so(p jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare n date := rieng.hom_nay(); r record;
begin
  if coalesce(jsonb_typeof(p), '') <> 'array' then return; end if;
  if jsonb_array_length(p) > 8 then return; end if;
  -- Luôn ghi theo một thứ tự cố định để hai lượt gọi cùng lúc không khoá chéo nhau
  for r in select x ->> 'l' as l, x ->> 'k' as k, count(*)::int as c from jsonb_array_elements(p) x group by 1, 2 order by 1, 2 loop
    continue when not rieng.khoa_dung(r.l, r.k);
    if r.l = 'tim' then
      -- Chỉ loại này nhận chữ tự do nên mới phải giới hạn theo máy: 20 từ mỗi giờ. Cả web 2.000 lượt mỗi ngày,
      -- nhờ vậy bảng han_muc (tự xoá sau 2 ngày) thêm nhiều nhất 2.000 dòng một ngày. Các loại khác không lưu dấu vết máy gọi.
      r.c := 1;
      continue when (select coalesce(sum(s.so), 0) from public.so_lieu s where s.ngay = n and s.loai = 'tim') >= 2000;
      continue when rieng.qua_han('tim:' || rieng.may_goi(), 20, 60);
    end if;
    update public.so_lieu set so = so + r.c where ngay = n and loai = r.l and khoa = r.k;
    continue when found;
    -- Số khoá khác nhau mỗi ngày có trần, bơm rác cỡ nào bảng cũng không phình
    continue when (select count(*) from public.so_lieu s where s.ngay = n and s.loai = r.l) >= case r.l when 'tim' then 200 else 300 end;
    insert into public.so_lieu (ngay, loai, khoa, so) values (n, r.l, r.k, r.c) on conflict (ngay, loai, khoa) do update set so = public.so_lieu.so + r.c;
  end loop;
end $$;

-- Số liệu của kỳ này và kỳ trước dài bằng nhau. Hôm nay chưa hết ngày nên khi so tăng giảm chỉ lấy những ngày đã trọn:
-- "tron" là kỳ này bỏ hôm nay, "truoc" là kỳ trước bỏ ngày tương ứng. Kỳ 7 ngày nhờ vậy luôn so đúng thứ với thứ.
create function rieng.phan_tich(p_ngay integer) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  n date := rieng.hom_nay(); k integer := least(greatest(coalesce(p_ngay, 30), 1), 365);
  a date := n - k + 1; b date := n - 2 * k + 1; d1 date; d2 date;
begin
  if not rieng.la_quan_tri() then raise exception 'khong_co_quyen' using errcode = '42501'; end if;
  select min(ngay) into d1 from public.luot_dung;
  select min(ngay) into d2 from public.so_lieu where loai = 'khach';
  return jsonb_build_object(
    'hom_nay', n, 'ky', k, 'tu', a, 'dau', jsonb_build_object('mo', d1, 'so', d2),
    -- [ngày, lượt mở công cụ, khách], cả hai kỳ
    'ngay', (select coalesce(jsonb_agg(jsonb_build_array(ngay, mo, khach) order by ngay), '[]') from (
      select ngay, sum(mo) mo, sum(khach) khach from (
        select ngay, so mo, 0 khach from public.luot_dung where ngay between b and n
        union all select ngay, 0, so from public.so_lieu where loai = 'khach' and ngay between b and n) x group by ngay) y),
    -- [công cụ, lượt kỳ này, tron, truoc, lượt mở có đếm kết quả, tải được, báo lỗi]. Ba số cuối tính từ sau ngày đầu tiên có đếm, để tỉ lệ không bị hụt
    'cong_cu', (select coalesce(jsonb_agg(jsonb_build_array(s, so, tron, truoc, mo, xong, loi) order by so desc, s), '[]') from (
      select s, coalesce(sum(so) filter (where g = 0 and ngay >= a), 0) so, coalesce(sum(so) filter (where g = 0 and ngay >= a and ngay < n), 0) tron, coalesce(sum(so) filter (where g = 0 and ngay < a - 1), 0) truoc,
        coalesce(sum(so) filter (where g = 0 and ngay >= a and ngay > d2), 0) mo, coalesce(sum(so) filter (where g = 1 and ngay > d2), 0) xong, coalesce(sum(so) filter (where g = 2 and ngay > d2), 0) loi
      from (select cong_cu s, ngay, so, 0 g from public.luot_dung where ngay between b and n
        union all select khoa, ngay, so, case loai when 'xong' then 1 else 2 end from public.so_lieu where loai in ('xong', 'loi') and ngay between a and n) x
      group by s order by 2 desc, 1 limit 400) y),
    -- [loại, khoá, kỳ này, tron, truoc], mỗi loại lấy 100 khoá đứng đầu
    'nhom', (select coalesce(jsonb_agg(jsonb_build_array(loai, khoa, so, tron, truoc) order by loai, so desc, khoa), '[]') from (
      select *, row_number() over (partition by loai order by so desc, khoa) i from (
        select loai, khoa, coalesce(sum(so) filter (where ngay >= a), 0) so, coalesce(sum(so) filter (where ngay >= a and ngay < n), 0) tron, coalesce(sum(so) filter (where ngay < a - 1), 0) truoc
        from public.so_lieu where loai not in ('xong', 'loi') and ngay between b and n group by loai, khoa) x) y where i <= 100),
    -- [thứ, lượt trung bình], 1 là thứ hai, 7 là chủ nhật; chỉ tính ngày đã trọn kể từ khi có số liệu
    'thu', (select coalesce(jsonb_agg(jsonb_build_array(t, tb) order by t), '[]') from (
      select extract(isodow from d)::int t, round(avg(coalesce(l.so, 0)), 1) tb
      from (select greatest(a, d1) + i as d from generate_series(0, n - 1 - greatest(a, d1)) i where d1 is not null) z
        left join (select ngay, sum(so) so from public.luot_dung where ngay between a and n group by ngay) l on l.ngay = z.d group by 1) y),
    -- [loại góp ý, gửi trong kỳ, chưa đọc]
    'gop_y', (select coalesce(jsonb_agg(jsonb_build_array(loai, so, chua) order by loai), '[]') from (
      select loai, count(*) filter (where (tao_luc at time zone 'Asia/Ho_Chi_Minh')::date >= a) so, count(*) filter (where not xong) chua from public.gop_y group by loai) x),
    -- [ngày, tài khoản mới], cả hai kỳ
    'tai_khoan', (select coalesce(jsonb_agg(jsonb_build_array(ngay, so) order by ngay), '[]') from (
      select (tao_luc at time zone 'Asia/Ho_Chi_Minh')::date ngay, count(*) so from public.ho_so where (tao_luc at time zone 'Asia/Ho_Chi_Minh')::date >= b group by 1) x),
    'tong', rieng.thong_ke() - 'ngay' - 'cong_cu');
end $$;

-- Việc hằng ngày: thêm dọn số liệu quá hai năm, còn lại giữ nguyên
create or replace function rieng.nhip() returns jsonb language plpgsql security definer set search_path = '' as $$
declare a integer := 0; b integer := 0;
begin
  if exists (select 1 from rieng.lan_don where luc > now() - interval '20 hours') then return jsonb_build_object('luc', now(), 'don', false); end if;
  insert into rieng.lan_don (id, luc) values (true, now()) on conflict (id) do update set luc = now();
  delete from public.muc_luu where xoa and nhan_luc < now() - interval '90 days'; get diagnostics a = row_count;
  delete from public.gop_y where xong and tao_luc < now() - interval '1 year'; get diagnostics b = row_count;
  delete from public.luot_dung where ngay < current_date - 730;
  delete from public.so_lieu where ngay < current_date - 730;
  delete from rieng.han_muc where luc < now() - interval '2 days';
  return jsonb_build_object('luc', now(), 'don', true, 'muc_xoa', a, 'gop_y_cu', b);
end $$;

-- Vỏ gọi từ bên ngoài
create function public.ghi_so(p jsonb) returns void language sql set search_path = '' as $$ select rieng.ghi_so(p) $$;
create function public.phan_tich(p_ngay integer default 30) returns jsonb language sql stable set search_path = '' as $$ select rieng.phan_tich(p_ngay) $$;

-- Quyền: đóng hết rồi mở đúng chỗ cần
revoke all on public.so_lieu from public, anon, authenticated;
revoke execute on function rieng.khoa_dung(text, text), rieng.ghi_so(jsonb), rieng.phan_tich(integer), public.ghi_so(jsonb), public.phan_tich(integer) from public, anon, authenticated;
grant select on public.so_lieu to authenticated;
grant all on public.so_lieu to service_role;
grant execute on function rieng.ghi_so(jsonb), public.ghi_so(jsonb) to anon, authenticated;
grant execute on function rieng.phan_tich(integer), public.phan_tich(integer) to authenticated;
