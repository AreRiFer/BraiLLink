create table public.ai_usage(
  user_id uuid references auth.users(id) on delete cascade,
  day date default current_date,
  n int not null default 0,
  primary key(user_id,day)
);
alter table public.ai_usage enable row level security;
create function public.use_ai() returns boolean language plpgsql security definer set search_path='' as $$
declare c int;
begin
  if auth.uid() is null then return false; end if;
  insert into public.ai_usage as a(user_id,n) values(auth.uid(),1)
  on conflict(user_id,day) do update set n=a.n+1 returning n into c;
  return c<=30;
end $$;
revoke execute on function public.use_ai() from public, anon;
grant execute on function public.use_ai() to authenticated;
