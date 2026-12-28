-- Bảng nội bộ vốn không cấp quyền cho ai; bật thêm RLS cho chắc
alter table rieng.dung_luong enable row level security;
alter table rieng.han_muc enable row level security;
alter table rieng.lan_don enable row level security;

-- Gộp hai quyền xem thông báo làm một, đỡ phải xét hai lần mỗi dòng
drop policy "ai cũng xem thông báo đang hiện" on public.thong_bao;
drop policy "quản trị xem mọi thông báo" on public.thong_bao;
create policy "khách xem thông báo đang hiện" on public.thong_bao for select to anon using (hien);
create policy "xem thông báo" on public.thong_bao for select to authenticated using (hien or (select rieng.la_quan_tri()));
