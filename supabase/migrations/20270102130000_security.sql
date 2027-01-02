-- Fixes from the security check of 2 January 2027.

-- An internal table, already closed to the site. Row security as a second lock.
alter table if exists supabase_migrations.schema_migrations enable row level security;

-- A sign-in counts only while its session exists ------------------------
-- An access token stays valid for up to an hour after signing out. Asking for the
-- session too means a copied sign-in dies at once.

create function private.member() returns uuid
language sql stable security definer set search_path = '' as $$
  select s.user_id from auth.sessions s
   where s.id = nullif(auth.jwt()->>'session_id', '')::uuid and s.user_id = (select auth.uid())
     and (s.not_after is null or s.not_after > now());
$$;
create function public.signed_in() returns boolean
language sql stable security invoker set search_path = '' as $$ select private.member() is not null $$;

drop policy "Own addresses" on public.addresses;
drop policy "Add own address" on public.addresses;
drop policy "Remove own address" on public.addresses;
create policy "Own addresses" on public.addresses for select to authenticated using (user_id = (select private.member()));
create policy "Add own address" on public.addresses for insert to authenticated with check (user_id = (select private.member()));
create policy "Remove own address" on public.addresses for delete to authenticated using (user_id = (select private.member()));

drop policy "Own orders, or all for the owner" on public.orders;
create policy "Own orders, or all for the owner" on public.orders for select to authenticated
  using (user_id = (select private.member()) or (select private.is_owner()));
drop policy "Items of visible orders" on public.order_items;
create policy "Items of visible orders" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id
                  and (o.user_id = (select private.member()) or (select private.is_owner()))));

-- Owners need a second step --------------------------------------------
-- The password alone opens nothing. aal2 means a code from an authenticator app was given too.

create or replace function private.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt()->>'aal', '') = 'aal2'
     and exists (select 1 from private.owners where user_id = (select private.member()));
$$;

-- What the owner area should show: OPEN, CODE (enter it), SETUP (no app linked yet), or null for everyone else.
create function private.owner_door() returns text
language sql stable security definer set search_path = '' as $$
  select case when private.is_owner() then 'OPEN'
              when exists (select 1 from auth.mfa_factors f where f.user_id = o.user_id and f.status = 'verified') then 'CODE'
              else 'SETUP' end
    from private.owners o where o.user_id = (select private.member());
$$;
create function public.owner_door() returns text
language sql stable security invoker set search_path = '' as $$ select private.owner_door() $$;

create or replace function private.claim_owner(p_code text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := private.member();
begin
  if v_user is null then return false; end if;
  delete from private.owner_codes
   where code_hash = encode(extensions.digest(p_code, 'sha256'), 'hex') and expires_at > now();
  if not found then return false; end if;
  insert into private.owners (user_id) values (v_user) on conflict do nothing;
  return true;
end $$;

-- The same order sent twice counts once --------------------------------

alter table public.orders add column request_id uuid;
create unique index orders_request_idx on public.orders (user_id, request_id);

drop function public.place_order(jsonb, jsonb, text, boolean);
drop function private.place_order(jsonb, jsonb, text, boolean);
create function private.place_order(p_items jsonb, p_address jsonb, p_note text, p_save boolean, p_request uuid default null)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.member();
  v_email text;
  v_zone public.delivery_zones;
  v_order uuid := gen_random_uuid();
  v_number text;
  v_subtotal integer := 0;
  v_item record;
  v_phone text := regexp_replace(coalesce(p_address->>'phone',''), '[\s()-]', '', 'g');
begin
  if v_user is null then raise exception 'SIGN_IN'; end if;
  select email into v_email from auth.users where id = v_user;

  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  -- The same form sent twice, or sent again after a dropped connection, is one order.
  if p_request is not null then
    select number into v_number from public.orders where user_id = v_user and request_id = p_request;
    if found then return v_number; end if;
  end if;
  if (select count(*) from public.orders where user_id = v_user and created_at > now() - interval '1 day') >= 10 then
    raise exception 'TOO_MANY_ORDERS';
  end if;

  if char_length(trim(coalesce(p_address->>'full_name',''))) not between 2 and 100
     or v_phone !~ '^\+?[0-9]{10,15}$'
     or char_length(trim(coalesce(p_address->>'city',''))) not between 1 and 80
     or char_length(trim(coalesce(p_address->>'street',''))) not between 3 and 200
     or char_length(coalesce(p_address->>'landmark','')) > 200
     or char_length(coalesce(p_note,'')) > 500 then
    raise exception 'BAD_ADDRESS';
  end if;

  select * into v_zone from public.delivery_zones where (p_address->>'state') = any (states) limit 1;
  if not found then raise exception 'NO_DELIVERY'; end if;

  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 30 then
    raise exception 'EMPTY_BAG';
  end if;

  -- No ambiguous letters or digits: people read these out in chat.
  loop
    select 'MO-' || string_agg(substr('ACDEFGHJKLMNPQRTUVWXY34679', 1 + floor(random() * 26)::int, 1), '')
      into v_number from generate_series(1, 6);
    exit when not exists (select 1 from public.orders where number = v_number);
  end loop;

  insert into public.orders (id, number, user_id, email, subtotal, delivery_fee, total, zone_name,
                             full_name, phone, state, city, street, landmark, note, request_id)
  values (v_order, v_number, v_user, v_email, 0, v_zone.fee, 0, v_zone.name,
          trim(p_address->>'full_name'), v_phone, p_address->>'state', trim(p_address->>'city'),
          trim(p_address->>'street'), trim(coalesce(p_address->>'landmark','')), trim(coalesce(p_note,'')), p_request);

  for v_item in
    select i.variant_id, sum(i.quantity)::int as quantity
      from jsonb_to_recordset(p_items) as i(variant_id uuid, quantity int)
     group by i.variant_id
  loop
    if v_item.quantity is null or v_item.quantity not between 1 and 10 then raise exception 'BAD_QUANTITY'; end if;
    insert into public.order_items (order_id, variant_id, product_name, product_slug, image, colour, size, unit_price, quantity)
    select v_order, v.id, p.name, p.slug, p.images[1], p.colour, v.size, p.price, v_item.quantity
      from public.variants v join public.products p on p.id = v.product_id
     where v.id = v_item.variant_id and p.is_published and v.stock >= v_item.quantity;
    if not found then raise exception 'OUT_OF_STOCK'; end if;
  end loop;

  select sum(unit_price * quantity) into v_subtotal from public.order_items where order_id = v_order;
  update public.orders set subtotal = v_subtotal, total = v_subtotal + delivery_fee where id = v_order;

  if p_save and (select count(*) from public.addresses where user_id = v_user) < 10 then
    insert into public.addresses (user_id, full_name, phone, state, city, street, landmark)
    select v_user, o.full_name, o.phone, o.state, o.city, o.street, o.landmark from public.orders o
     where o.id = v_order and not exists (
       select 1 from public.addresses a where a.user_id = v_user and a.street = o.street and a.city = o.city
          and a.state = o.state and a.phone = o.phone and a.full_name = o.full_name);
  end if;

  return v_number;
end $$;
create function public.place_order(p_items jsonb, p_address jsonb, p_note text, p_save boolean, p_request uuid default null) returns text
language sql security invoker set search_path = '' as $$
  select private.place_order(p_items, p_address, p_note, p_save, p_request)
$$;

create or replace function private.cancel_my_order(p_number text) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.orders; v_user uuid := private.member();
begin
  if v_user is null then raise exception 'SIGN_IN'; end if;
  -- The row lock means a cancel and a "mark as paid" at the same moment can't both win.
  select * into v from public.orders where number = p_number and user_id = v_user for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if v.status <> 'new' then raise exception 'BAD_STEP'; end if;
  update public.orders set status = 'cancelled', cancelled_at = now(), cancelled_by_customer = true where id = v.id;
end $$;

create or replace function private.ask_navon() returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.member();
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

-- One inbox, one account -----------------------------------------------
-- Gmail ignores dots and anything after a plus, so those spellings are all one person.

create function private.plain_email(p_email text) returns text
language sql immutable set search_path = '' as $$
  select case when split_part(lower(p_email), '@', 2) in ('gmail.com', 'googlemail.com')
    then replace(split_part(split_part(lower(p_email), '@', 1), '+', 1), '.', '') || '@gmail.com'
    else lower(p_email) end;
$$;
create table private.emails (
  plain text primary key,
  user_id uuid not null unique references auth.users on delete cascade
);
alter table private.emails enable row level security;
insert into private.emails (plain, user_id)
  select private.plain_email(email), id from auth.users where email is not null order by created_at
  on conflict do nothing;

create function private.keep_one_email() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email is not null then
    insert into private.emails (plain, user_id) values (private.plain_email(new.email), new.id)
    on conflict (user_id) do update set plain = excluded.plain;
  end if;
  return new;
end $$;
create trigger one_account_per_inbox after insert or update of email on auth.users
  for each row execute function private.keep_one_email();

-- Lets the join function say why an account wasn't made.
create function private.email_taken(p_email text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.emails where plain = private.plain_email(p_email));
$$;
create function public.email_taken(p_email text) returns boolean
language sql stable security invoker set search_path = '' as $$ select private.email_taken(p_email) $$;

-- Many phones share one address on Nigerian networks, so 10 an hour could turn real customers away.
create or replace function private.join_allowed(p_ip_hash text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  delete from private.join_attempts where at < now() - interval '1 day';
  if (select count(*) from private.join_attempts where ip_hash = p_ip_hash and at > now() - interval '1 hour') >= 30
     or (select count(*) from private.join_attempts where at > now() - interval '1 hour') >= 300 then
    return false;
  end if;
  insert into private.join_attempts (ip_hash) values (p_ip_hash);
  return true;
end $$;

-- Members can delete their own account ---------------------------------
-- The sale stays in the books: pieces, prices and dates, with nothing that says who bought them.

create function private.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := private.member();
begin
  if v_user is null then raise exception 'SIGN_IN'; end if;
  -- Someone who finds a phone left signed in can't do this without the password.
  if not exists (select 1 from auth.sessions where id = (auth.jwt()->>'session_id')::uuid and created_at > now() - interval '10 minutes') then
    raise exception 'SIGN_IN_AGAIN';
  end if;
  if exists (select 1 from private.owners where user_id = v_user) then raise exception 'OWNER'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  perform 1 from public.orders where user_id = v_user for update;
  if exists (select 1 from public.orders where user_id = v_user and status in ('paid', 'sent')) then raise exception 'OPEN_ORDER'; end if;
  update public.orders set status = 'cancelled', cancelled_at = now(), cancelled_by_customer = true where user_id = v_user and status = 'new';
  update public.orders set user_id = null, request_id = null, email = '', full_name = 'Deleted account', phone = '',
    city = '', street = '', landmark = '', note = '' where user_id = v_user;
  delete from auth.users where id = v_user;
end $$;
create function public.delete_my_account() returns void
language sql security invoker set search_path = '' as $$ select private.delete_my_account() $$;

-- Permissions ----------------------------------------------------------

revoke execute on function private.member(), public.signed_in(), private.owner_door(), public.owner_door(),
  private.place_order(jsonb,jsonb,text,boolean,uuid), public.place_order(jsonb,jsonb,text,boolean,uuid),
  private.plain_email(text), private.keep_one_email(), private.email_taken(text), public.email_taken(text),
  private.delete_my_account(), public.delete_my_account() from public, anon, authenticated;
grant execute on function private.member(), public.signed_in(), private.owner_door(), public.owner_door(),
  private.place_order(jsonb,jsonb,text,boolean,uuid), public.place_order(jsonb,jsonb,text,boolean,uuid),
  private.delete_my_account(), public.delete_my_account() to authenticated;
grant execute on function private.email_taken(text), public.email_taken(text) to service_role;
