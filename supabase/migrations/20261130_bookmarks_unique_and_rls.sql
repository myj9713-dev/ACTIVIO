-- ──────────────────────────────────────────────
-- 북마크(bookmarks) 유니크 제약 및 RLS 정책 정비
-- ──────────────────────────────────────────────

-- 1. (user_id, post_id) 중복 저장 방지 유니크 제약 추가
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.bookmarks'::regclass
      and conname = 'bookmarks_user_id_post_id_key'
  ) then
    alter table public.bookmarks
      add constraint bookmarks_user_id_post_id_key unique (user_id, post_id);
  end if;
end $$;

-- 2. RLS 활성화
alter table public.bookmarks enable row level security;

-- 3. 기존 중복 개별 정책 제거 및 본인 행 관리 정책 일원화
drop policy if exists "bookmarks_select_own" on public.bookmarks;
drop policy if exists "bookmarks_insert_own" on public.bookmarks;
drop policy if exists "bookmarks_delete_own" on public.bookmarks;
drop policy if exists "Users manage own bookmarks" on public.bookmarks;

create policy "Users manage own bookmarks"
  on public.bookmarks
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);