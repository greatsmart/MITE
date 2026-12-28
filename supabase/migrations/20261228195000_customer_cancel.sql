-- Customers can cancel their own order until the owner marks it paid.
-- Stock only moves at payment, so there is none to give back here.

alter table public.orders add column cancelled_by_customer boolean not null default false;

create function private.cancel_my_order(p_number text) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.orders;
begin
  if auth.uid() is null then raise exception 'SIGN_IN'; end if;
  -- The row lock means a cancel and a "mark as paid" at the same moment can't both win.
  select * into v from public.orders where number = p_number and user_id = auth.uid() for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if v.status <> 'new' then raise exception 'BAD_STEP'; end if;
  update public.orders set status = 'cancelled', cancelled_at = now(), cancelled_by_customer = true where id = v.id;
end $$;
create function public.cancel_my_order(p_number text) returns void
language sql security invoker set search_path = '' as $$ select private.cancel_my_order(p_number) $$;

revoke execute on function private.cancel_my_order(text), public.cancel_my_order(text) from public, anon, authenticated;
grant execute on function private.cancel_my_order(text), public.cancel_my_order(text) to authenticated;
