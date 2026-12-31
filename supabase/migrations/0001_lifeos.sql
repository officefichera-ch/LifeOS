-- LifeOS: one private row per item. Row level security means a signed-in
-- person can only ever read or change rows that carry their own user id.
create table public.lifeos_records (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  coll text not null check (coll in ('tasks', 'events', 'checks', 'goals', 'chats', 'settings')),
  id text not null check (length(id) between 1 and 100),
  data jsonb not null check (pg_column_size(data) < 1000000),
  updated_at timestamptz not null default now(),
  primary key (user_id, coll, id)
);
alter table public.lifeos_records enable row level security;
alter table public.lifeos_records force row level security;
revoke all on public.lifeos_records from anon, public;
grant select, insert, update, delete on public.lifeos_records to authenticated;

create policy "read own" on public.lifeos_records for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own" on public.lifeos_records for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "change own" on public.lifeos_records for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own" on public.lifeos_records for delete to authenticated using ((select auth.uid()) = user_id);

-- Lets a person delete their own account; their rows go with it.
create function public.lifeos_delete_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.lifeos_delete_account() from public, anon;
grant execute on function public.lifeos_delete_account() to authenticated;
