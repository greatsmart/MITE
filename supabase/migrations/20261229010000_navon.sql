-- Counts questions to Navon, the AI shop helper, so one member or a busy day can't run up the bill.

create table private.navon_use (
  day date not null,
  user_id uuid not null references auth.users on delete cascade,
  used integer not null default 1,
  primary key (day, user_id)
);
create index navon_use_user_idx on private.navon_use (user_id);
alter table private.navon_use enable row level security;

-- Takes one question from today's allowance: 20 for each member, 300 for the shop.
create function private.ask_navon() returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := (select auth.uid());
  v_day date := (now() at time zone 'Africa/Lagos')::date;
begin
  if v_user is null then raise exception 'SIGN_IN'; end if;
  -- One at a time, so questions sent together can't slip past the limits.
  perform pg_advisory_xact_lock(hashtextextended('ask_navon', 0));
  delete from private.navon_use where day < v_day;
  if (select used from private.navon_use where day = v_day and user_id = v_user) >= 20 then return 'MINE'; end if;
  if (select coalesce(sum(used), 0) from private.navon_use where day = v_day) >= 300 then return 'SHOP'; end if;
  insert into private.navon_use as u (day, user_id) values (v_day, v_user)
  on conflict (day, user_id) do update set used = u.used + 1;
  return 'OK';
end $$;
create function public.ask_navon() returns text
language sql security invoker set search_path = '' as $$ select private.ask_navon() $$;

revoke execute on function private.ask_navon(), public.ask_navon() from public, anon, authenticated;
grant execute on function private.ask_navon(), public.ask_navon() to authenticated;
