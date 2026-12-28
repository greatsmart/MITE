-- MITE ORIGINALS store.
-- Rules that matter live here, not in the browser: who sees which pieces,
-- what an order costs, and when stock goes down.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

-- Tables ---------------------------------------------------------------

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 80),
  type text not null check (type in ('T-shirts','Sweats','Shirts','Outerwear','Trousers','Shorts','Accessories')),
  colour text not null check (char_length(colour) between 1 and 40),
  colour_hex text not null default '#888888' check (colour_hex ~ '^#[0-9a-fA-F]{6}$'),
  price integer not null check (price > 0),               -- whole naira
  description text not null default '',
  details text not null default '',                       -- one per line
  care text not null default '',
  images text[] not null default '{}',
  is_preview boolean not null default false,              -- open to visitors
  is_published boolean not null default false,
  released_at timestamptz not null default now(),
  position integer not null default 100,
  created_at timestamptz not null default now()
);
create index products_listing_idx on public.products (is_published, position, released_at desc);

create table public.variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products on delete cascade,
  size text not null check (char_length(size) between 1 and 20),
  stock integer not null default 0 check (stock >= 0),
  position integer not null default 0,
  unique (product_id, size)
);

create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  states text[] not null default '{}',
  fee integer not null check (fee >= 0),
  eta text not null default '',
  position integer not null default 0
);

create table public.settings (
  id boolean primary key default true check (id),
  whatsapp text not null check (whatsapp ~ '^[0-9]{8,15}$'),
  notice text not null default '',
  payment_note text not null default '',
  returns_note text not null default ''
);

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 100),
  phone text not null check (phone ~ '^\+?[0-9]{10,15}$'),
  state text not null,
  city text not null check (char_length(city) between 1 and 80),
  street text not null check (char_length(street) between 3 and 200),
  landmark text not null default '' check (char_length(landmark) <= 200),
  created_at timestamptz not null default now()
);
create index addresses_user_idx on public.addresses (user_id);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  user_id uuid references auth.users on delete set null,
  email text not null,
  status text not null default 'new' check (status in ('new','paid','sent','delivered','cancelled')),
  subtotal integer not null,
  delivery_fee integer not null,
  total integer not null,
  zone_name text not null,
  full_name text not null,
  phone text not null,
  state text not null,
  city text not null,
  street text not null,
  landmark text not null default '',
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  sent_at timestamptz,
  delivered_at timestamptz,
  cancelled_at timestamptz
);
create index orders_user_idx on public.orders (user_id, created_at desc);
create index orders_status_idx on public.orders (status, created_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders on delete cascade,
  variant_id uuid references public.variants on delete set null,
  product_name text not null,
  product_slug text not null,
  image text,
  colour text not null,
  size text not null,
  unit_price integer not null,
  quantity integer not null check (quantity between 1 and 10)
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_variant_idx on public.order_items (variant_id);

create table private.owners (
  user_id uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
create table private.owner_codes (
  code_hash text primary key,
  expires_at timestamptz not null default now() + interval '30 days'
);
create table private.join_attempts (
  ip_hash text not null,
  at timestamptz not null default now()
);
create index join_attempts_idx on private.join_attempts (at, ip_hash);
alter table private.owners enable row level security;
alter table private.owner_codes enable row level security;
alter table private.join_attempts enable row level security;

-- Who is the owner -----------------------------------------------------

create function private.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.owners where user_id = (select auth.uid()));
$$;

create function public.is_owner() returns boolean
language sql stable security invoker set search_path = '' as $$ select private.is_owner() $$;

-- A one-time code turns a signed-in account into an owner account.
create function private.claim_owner(p_code text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return false; end if;
  delete from private.owner_codes
   where code_hash = encode(extensions.digest(p_code, 'sha256'), 'hex') and expires_at > now();
  if not found then return false; end if;
  insert into private.owners (user_id) values (auth.uid()) on conflict do nothing;
  return true;
end $$;
create function public.claim_owner(p_code text) returns boolean
language sql security invoker set search_path = '' as $$ select private.claim_owner(p_code) $$;

-- Visitors may know how many pieces are behind sign-in, and nothing else.
create function private.members_only_count() returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.products where is_published and not is_preview;
$$;
create function public.members_only_count() returns integer
language sql stable security invoker set search_path = '' as $$ select private.members_only_count() $$;

-- The preview never grows past 8 pieces --------------------------------

create function private.check_preview_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.is_preview then
    perform pg_advisory_xact_lock(8208);
    if (select count(*) from public.products where is_preview and id <> new.id) >= 8 then
      raise exception 'PREVIEW_FULL';
    end if;
  end if;
  return new;
end $$;
create trigger products_preview_limit before insert or update of is_preview on public.products
  for each row execute function private.check_preview_limit();

-- Orders ---------------------------------------------------------------

create function private.place_order(p_items jsonb, p_address jsonb, p_note text, p_save boolean)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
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
                             full_name, phone, state, city, street, landmark, note)
  values (v_order, v_number, v_user, v_email, 0, v_zone.fee, 0, v_zone.name,
          trim(p_address->>'full_name'), v_phone, p_address->>'state', trim(p_address->>'city'),
          trim(p_address->>'street'), trim(coalesce(p_address->>'landmark','')), trim(coalesce(p_note,'')));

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
create function public.place_order(p_items jsonb, p_address jsonb, p_note text, p_save boolean) returns text
language sql security invoker set search_path = '' as $$
  select private.place_order(p_items, p_address, p_note, p_save)
$$;

-- Stock goes down when the owner confirms payment, and comes back if a paid order is cancelled.
create function private.set_order_status(p_number text, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.orders; v_item record;
begin
  if not private.is_owner() then raise exception 'NOT_ALLOWED'; end if;
  select * into v from public.orders where number = p_number for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if not ((v.status = 'new' and p_status in ('paid','cancelled'))
       or (v.status = 'paid' and p_status in ('sent','cancelled'))
       or (v.status = 'sent' and p_status = 'delivered')) then
    raise exception 'BAD_STEP';
  end if;

  if p_status = 'paid' then
    for v_item in select variant_id, quantity from public.order_items where order_id = v.id order by variant_id loop
      update public.variants set stock = stock - v_item.quantity
       where id = v_item.variant_id and stock >= v_item.quantity;
      if not found then raise exception 'OUT_OF_STOCK'; end if;
    end loop;
  elsif p_status = 'cancelled' and v.status = 'paid' then
    update public.variants x set stock = x.stock + i.quantity
      from public.order_items i where i.order_id = v.id and x.id = i.variant_id;
  end if;

  update public.orders set status = p_status,
    paid_at      = case when p_status = 'paid' then now() else paid_at end,
    sent_at      = case when p_status = 'sent' then now() else sent_at end,
    delivered_at = case when p_status = 'delivered' then now() else delivered_at end,
    cancelled_at = case when p_status = 'cancelled' then now() else cancelled_at end
  where id = v.id;
end $$;
create function public.set_order_status(p_number text, p_status text) returns void
language sql security invoker set search_path = '' as $$ select private.set_order_status(p_number, p_status) $$;

-- Account creation limit, called only by the join function -------------

create function private.join_allowed(p_ip_hash text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  delete from private.join_attempts where at < now() - interval '1 day';
  if (select count(*) from private.join_attempts where ip_hash = p_ip_hash and at > now() - interval '1 hour') >= 10
     or (select count(*) from private.join_attempts where at > now() - interval '1 hour') >= 300 then
    return false;
  end if;
  insert into private.join_attempts (ip_hash) values (p_ip_hash);
  return true;
end $$;
create function public.join_allowed(p_ip_hash text) returns boolean
language sql security invoker set search_path = '' as $$ select private.join_allowed(p_ip_hash) $$;

-- Permissions ----------------------------------------------------------

revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.is_owner(), public.claim_owner(text), public.members_only_count(),
  public.place_order(jsonb,jsonb,text,boolean), public.set_order_status(text,text), public.join_allowed(text)
  from public, anon, authenticated;

grant execute on function private.is_owner(), public.is_owner(),
  private.members_only_count(), public.members_only_count() to anon, authenticated;
grant execute on function private.claim_owner(text), public.claim_owner(text),
  private.place_order(jsonb,jsonb,text,boolean), public.place_order(jsonb,jsonb,text,boolean),
  private.set_order_status(text,text), public.set_order_status(text,text) to authenticated;
grant execute on function private.join_allowed(text), public.join_allowed(text) to service_role;

revoke all on public.products, public.variants, public.delivery_zones, public.settings,
  public.addresses, public.orders, public.order_items from anon, authenticated;
grant select on public.products, public.delivery_zones, public.settings to anon, authenticated;
grant select on public.variants, public.orders, public.order_items to authenticated;
grant select, insert, delete on public.addresses to authenticated;
grant insert, update, delete on public.products, public.variants, public.delivery_zones to authenticated;
grant update on public.settings to authenticated;

alter table public.products enable row level security;
alter table public.variants enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.settings enable row level security;
alter table public.addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

create policy "Visitors see the preview" on public.products for select to anon
  using (is_published and is_preview);
create policy "Members see every published piece" on public.products for select to authenticated
  using (is_published or (select private.is_owner()));
create policy "Owner adds pieces" on public.products for insert to authenticated with check ((select private.is_owner()));
create policy "Owner edits pieces" on public.products for update to authenticated
  using ((select private.is_owner())) with check ((select private.is_owner()));
create policy "Owner removes pieces" on public.products for delete to authenticated using ((select private.is_owner()));

create policy "Members see sizes" on public.variants for select to authenticated
  using ((select private.is_owner()) or exists (select 1 from public.products p where p.id = product_id and p.is_published));
create policy "Owner adds sizes" on public.variants for insert to authenticated with check ((select private.is_owner()));
create policy "Owner edits sizes" on public.variants for update to authenticated
  using ((select private.is_owner())) with check ((select private.is_owner()));
create policy "Owner removes sizes" on public.variants for delete to authenticated using ((select private.is_owner()));

create policy "Everyone sees delivery zones" on public.delivery_zones for select to anon, authenticated using (true);
create policy "Owner adds zones" on public.delivery_zones for insert to authenticated with check ((select private.is_owner()));
create policy "Owner edits zones" on public.delivery_zones for update to authenticated
  using ((select private.is_owner())) with check ((select private.is_owner()));
create policy "Owner removes zones" on public.delivery_zones for delete to authenticated using ((select private.is_owner()));

create policy "Everyone sees store settings" on public.settings for select to anon, authenticated using (true);
create policy "Owner edits store settings" on public.settings for update to authenticated
  using ((select private.is_owner())) with check ((select private.is_owner()));

create policy "Own addresses" on public.addresses for select to authenticated using (user_id = (select auth.uid()));
create policy "Add own address" on public.addresses for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Remove own address" on public.addresses for delete to authenticated using (user_id = (select auth.uid()));

create policy "Own orders, or all for the owner" on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_owner()));
create policy "Items of visible orders" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id
                  and (o.user_id = (select auth.uid()) or (select private.is_owner()))));

-- Photos ---------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy "Owner lists photos" on storage.objects for select to authenticated
  using (bucket_id = 'products' and (select private.is_owner()));
create policy "Owner uploads photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'products' and (select private.is_owner()));
create policy "Owner removes photos" on storage.objects for delete to authenticated
  using (bucket_id = 'products' and (select private.is_owner()));
