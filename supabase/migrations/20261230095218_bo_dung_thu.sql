-- Bỏ hạn dùng thử: có tài khoản là lập kế hoạch dự án được, không giới hạn ngày.
create or replace function rieng.truoc_muc_luu() returns trigger language plpgsql set search_path = '' as $$
begin
  new.sua_luc := least(new.sua_luc, clock_timestamp() + interval '10 minutes');
  if tg_op = 'UPDATE' and old.sua_luc > new.sua_luc then return null; end if;
  new.nhan_luc := clock_timestamp();
  if new.xoa then new.du_lieu := '{}'; end if;
  return new;
end $$;

-- Web không hỏi hàm này nữa. Trang mở sẵn từ bản cũ vẫn hỏi, nên luôn trả lời là dùng được.
-- Bảng dung_thu và các hàm cấp ngày còn để đó, không ai dùng, dọn sau.
create or replace function public.quyen_dung(p_cong_cu text) returns jsonb language sql stable set search_path = '' as
$$ select jsonb_build_object('quan_tri', false, 'con', true, 'bat_dau', null, 'den', null, 'luc', now()) $$;
