-- Phiếu làm file Excel: tên khách luôn nằm trên một dòng, ngày cần phải hợp lý,
-- và cả web hết lượt trong ngày thì báo khác với một máy gửi dồn.
alter table public.yeu_cau_excel add constraint yeu_cau_excel_ten_mot_dong check (ten !~ '[[:cntrl:]\u2028\u2029]');

create or replace function rieng.gui_yeu_cau_excel(p_loai text, p_noi_dung text, p_ten text, p_dien_thoai text, p_can_truoc date, p_co_file boolean)
returns text language plpgsql security definer set search_path = '' as $$
declare m text; b bytea; chu constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
begin
  if rieng.qua_han('excel:' || rieng.may_goi(), 5, 60) then raise exception 'gui_qua_nhieu'; end if;
  if rieng.qua_han('excel', 200, 1440) then raise exception 'web_het_luot'; end if;
  -- Máy chủ tính theo giờ quốc tế, chậm hơn Việt Nam 7 giờ, nên nới một ngày
  if p_can_truoc < current_date - 1 or p_can_truoc > current_date + 732 then raise exception 'ngay_sai'; end if;
  for lan in 1..10 loop
    b := uuid_send(gen_random_uuid());
    select 'EX-' || string_agg(substr(chu, get_byte(b, i) % 31 + 1, 1), '' order by i) into m from generate_series(0, 4) i;
    continue when exists (select 1 from public.yeu_cau_excel where ma = m);
    insert into public.yeu_cau_excel (ma, loai, noi_dung, ten, dien_thoai, can_truoc, co_file)
      values (m, p_loai, btrim(p_noi_dung), btrim(regexp_replace(p_ten, '[[:cntrl:][:space:]\u2028\u2029]+', ' ', 'g')), p_dien_thoai, p_can_truoc, coalesce(p_co_file, false));
    return m;
  end loop;
  raise exception 'thu_lai';
end $$;
