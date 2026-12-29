create table public.user_data(
  user_id uuid primary key references auth.users(id) on delete cascade,
  meds jsonb not null default '[]',
  log jsonb not null default '[]',
  updated_at timestamptz not null default now()
);
alter table public.user_data enable row level security;
create policy "own data only" on public.user_data for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on public.user_data to authenticated;

create function public.delete_my_account() returns void
language sql security definer set search_path = '' as
$$ delete from auth.users where id = auth.uid(); $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
