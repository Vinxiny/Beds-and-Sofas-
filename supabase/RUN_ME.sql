-- ============================================================
-- BEDS & SOFAS — FULL SUPABASE SETUP (idempotent)
-- Run in SQL Editor as one script OR section by section.
-- Safe to re-run: uses IF NOT EXISTS / DROP IF EXISTS.
-- ============================================================

-- ---------- EXTENSIONS ----------
create extension if not exists "pgcrypto";

-- ---------- TABLES ----------
create table if not exists public.profiles (
  id text primary key,
  email text,
  full_name text,
  role text not null default 'customer'
    check (role in ('owner', 'staff', 'customer')),
  locale text default 'es',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists profiles_one_owner
  on public.profiles (role)
  where (role = 'owner');

create table if not exists public.staff_permissions (
  user_id text primary key references public.profiles(id) on delete cascade,
  products boolean not null default false,
  inventory boolean not null default false,
  customers boolean not null default false,
  orders boolean not null default false,
  deliveries boolean not null default false,
  website boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by text references public.profiles(id)
);

create table if not exists public.business_settings (
  id int primary key default 1 check (id = 1),
  business_name text not null default 'Beds & Sofas Spain',
  whatsapp_number text not null default '34693477440',
  email text,
  address_line text,
  city text,
  postal_code text,
  country text default 'ES',
  currency text default 'EUR',
  default_locale text default 'es',
  updated_at timestamptz not null default now()
);

insert into public.business_settings (id) values (1)
  on conflict (id) do nothing;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_es text not null,
  name_en text not null,
  sort_order int default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_es text not null,
  name_en text not null,
  description_es text,
  description_en text,
  category_id uuid references public.categories(id) on delete set null,
  price_cents int not null check (price_cents >= 0),
  compare_at_cents int,
  sku text,
  stock int not null default 0 check (stock >= 0),
  colors text[] default '{}',
  sizes text[] default '{}',
  materials text,
  dimensions text,
  is_published boolean not null default false,
  is_featured boolean not null default false,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text references public.profiles(id)
);

-- sizes may already exist from earlier migration
alter table public.products add column if not exists sizes text[] default '{}';

create index if not exists products_published_idx
  on public.products (is_published, is_archived)
  where is_published and not is_archived;

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  alt_es text,
  alt_en text,
  sort_order int default 0,
  created_at timestamptz not null default now()
);

create index if not exists product_images_product_idx
  on public.product_images (product_id, sort_order);

create table if not exists public.customer_profiles (
  user_id text primary key references public.profiles(id) on delete cascade,
  phone text,
  created_at timestamptz not null default now()
);

create table if not exists public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references public.profiles(id) on delete cascade,
  label text,
  line1 text not null,
  line2 text,
  city text not null,
  postal_code text not null,
  country text default 'ES',
  is_default boolean default false,
  created_at timestamptz not null default now()
);

-- ENUM: create only if missing (no $$ block — mobile-safe)
do $enum$
begin
  if not exists (select 1 from pg_type where typname = 'order_status') then
    create type public.order_status as enum (
      'pending',
      'confirmed',
      'processing',
      'ready_for_delivery',
      'dispatched',
      'completed',
      'cancelled',
      'awaiting_payment',
      'paid'
    );
  end if;
end
$enum$;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_user_id text references public.profiles(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  delivery_address text not null,
  notes text,
  status public.order_status not null default 'pending',
  total_cents int not null default 0,
  source text default 'whatsapp',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  product_sku text,
  unit_price_cents int not null,
  quantity int not null check (quantity > 0),
  color text,
  line_total_cents int not null
);

create table if not exists public.quotations (
  id uuid primary key default gen_random_uuid(),
  customer_name text,
  customer_phone text,
  customer_email text,
  notes text,
  status text default 'draft',
  total_cents int default 0,
  created_by text references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.deliveries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete set null,
  address text,
  status text default 'scheduled',
  notes text,
  scheduled_for date,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_log (
  id bigint generated always as identity primary key,
  actor_id text references public.profiles(id) on delete set null,
  actor_email text,
  action text not null,
  entity_type text,
  entity_id text,
  meta jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists activity_log_created_idx
  on public.activity_log (created_at desc);

-- ---------- FUNCTIONS ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $fn$
begin
  new.updated_at = now();
  return new;
end;
$fn$;

drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.clerk_user_id()
returns text
language sql
stable
as $fn$
  select coalesce(nullif(auth.jwt() ->> 'sub', ''), auth.uid()::text);
$fn$;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $fn$
  select exists (
    select 1 from public.profiles p
    where p.id = public.clerk_user_id() and p.role = 'owner'
  );
$fn$;

create or replace function public.has_staff_perm(perm text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $fn$
declare
  ok boolean := false;
begin
  if public.is_owner() then
    return true;
  end if;
  select case perm
    when 'products' then sp.products
    when 'inventory' then sp.inventory
    when 'customers' then sp.customers
    when 'orders' then sp.orders
    when 'deliveries' then sp.deliveries
    when 'website' then sp.website
    else false
  end into ok
  from public.staff_permissions sp
  where sp.user_id = public.clerk_user_id();
  return coalesce(ok, false);
end;
$fn$;

-- ---------- RLS ON ----------
alter table public.profiles enable row level security;
alter table public.staff_permissions enable row level security;
alter table public.business_settings enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.customer_profiles enable row level security;
alter table public.customer_addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.quotations enable row level security;
alter table public.deliveries enable row level security;
alter table public.activity_log enable row level security;

-- Drop existing policies then recreate (clean slate)
do $pol$
declare
  r record;
begin
  for r in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
      and tablename in (
        'profiles','staff_permissions','business_settings','categories',
        'products','product_images','customer_profiles','customer_addresses',
        'orders','order_items','quotations','deliveries','activity_log'
      )
  loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end
$pol$;

-- PROFILES
create policy "profiles_select"
  on public.profiles for select
  using (
    id = public.clerk_user_id()
    or public.is_owner()
    or public.has_staff_perm('customers')
  );

create policy "profiles_insert_self"
  on public.profiles for insert
  with check (id = public.clerk_user_id());

create policy "profiles_update_own"
  on public.profiles for update
  using (id = public.clerk_user_id())
  with check (
    id = public.clerk_user_id()
    and role = (select p.role from public.profiles p where p.id = public.clerk_user_id())
  );

create policy "profiles_owner_all"
  on public.profiles for all
  using (public.is_owner())
  with check (public.is_owner());

-- STAFF PERMISSIONS
create policy "staff_perm_select"
  on public.staff_permissions for select
  using (user_id = public.clerk_user_id() or public.is_owner());

create policy "staff_perm_owner_all"
  on public.staff_permissions for all
  using (public.is_owner())
  with check (public.is_owner());

-- BUSINESS SETTINGS
create policy "business_settings_select"
  on public.business_settings for select
  using (true);

create policy "business_settings_owner_update"
  on public.business_settings for update
  using (public.is_owner());

-- CATEGORIES
create policy "categories_select"
  on public.categories for select
  using (true);

create policy "categories_staff_all"
  on public.categories for all
  using (public.has_staff_perm('products'))
  with check (public.has_staff_perm('products'));

-- PRODUCTS (public read published; staff manage)
create policy "products_select"
  on public.products for select
  using (
    (is_published and not is_archived)
    or public.has_staff_perm('products')
    or public.has_staff_perm('inventory')
  );

create policy "products_insert"
  on public.products for insert
  with check (public.has_staff_perm('products'));

create policy "products_update"
  on public.products for update
  using (
    public.has_staff_perm('products')
    or public.has_staff_perm('inventory')
  );

create policy "products_delete"
  on public.products for delete
  using (public.has_staff_perm('products'));

-- PRODUCT IMAGES
create policy "product_images_select"
  on public.product_images for select
  using (true);

create policy "product_images_staff_all"
  on public.product_images for all
  using (public.has_staff_perm('products'))
  with check (public.has_staff_perm('products'));

-- CUSTOMERS
create policy "customer_profiles_select"
  on public.customer_profiles for select
  using (user_id = public.clerk_user_id() or public.has_staff_perm('customers'));

create policy "customer_profiles_insert"
  on public.customer_profiles for insert
  with check (user_id = public.clerk_user_id());

create policy "customer_profiles_update"
  on public.customer_profiles for update
  using (user_id = public.clerk_user_id());

create policy "customer_addresses_all"
  on public.customer_addresses for all
  using (user_id = public.clerk_user_id() or public.has_staff_perm('customers'))
  with check (user_id = public.clerk_user_id() or public.has_staff_perm('customers'));

-- ORDERS: staff manage; anyone can insert pending (WhatsApp flow)
create policy "orders_select"
  on public.orders for select
  using (
    customer_user_id = public.clerk_user_id()
    or public.has_staff_perm('orders')
  );

create policy "orders_insert_pending"
  on public.orders for insert
  with check (status = 'pending');

create policy "orders_staff_update"
  on public.orders for update
  using (public.has_staff_perm('orders'));

create policy "order_items_select"
  on public.order_items for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and (
          o.customer_user_id = public.clerk_user_id()
          or public.has_staff_perm('orders')
        )
    )
  );

create policy "order_items_insert_pending"
  on public.order_items for insert
  with check (
    exists (
      select 1 from public.orders o
      where o.id = order_id and o.status = 'pending'
    )
  );

create policy "order_items_staff_all"
  on public.order_items for all
  using (public.has_staff_perm('orders'))
  with check (public.has_staff_perm('orders'));

-- QUOTATIONS / DELIVERIES
create policy "quotations_staff"
  on public.quotations for all
  using (public.has_staff_perm('orders') or public.is_owner())
  with check (public.has_staff_perm('orders') or public.is_owner());

create policy "deliveries_staff"
  on public.deliveries for all
  using (public.has_staff_perm('deliveries'))
  with check (public.has_staff_perm('deliveries'));

-- ACTIVITY
create policy "activity_select"
  on public.activity_log for select
  using (
    public.is_owner()
    or exists (
      select 1 from public.staff_permissions sp
      where sp.user_id = public.clerk_user_id()
    )
  );

create policy "activity_insert"
  on public.activity_log for insert
  with check (true);

-- ---------- REALTIME (optional, ignore error if already added) ----------
do $rt$
begin
  execute 'alter publication supabase_realtime add table public.products';
exception when duplicate_object then null;
when others then null;
end
$rt$;

do $rt2$
begin
  execute 'alter publication supabase_realtime add table public.product_images';
exception when duplicate_object then null;
when others then null;
end
$rt2$;

-- ---------- DONE ----------
-- Next: set owner manually if app bootstrap fails:
-- insert into public.profiles (id, email, full_name, role)
-- values ('user_CLERK_ID', 'email@example.com', 'Owner Name', 'owner')
-- on conflict (id) do update set role = 'owner';

-- Product images bucket + policies
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

-- Public read
drop policy if exists "product_images_public_read" on storage.objects;
create policy "product_images_public_read"
  on storage.objects for select
  using (bucket_id = 'product-images');

-- Authenticated staff/owner upload (JWT must be Clerk-linked)
drop policy if exists "product_images_staff_upload" on storage.objects;
create policy "product_images_staff_upload"
  on storage.objects for insert
  with check (
    bucket_id = 'product-images'
    and (
      public.is_owner()
      or public.has_staff_perm('products')
    )
  );

drop policy if exists "product_images_staff_update" on storage.objects;
create policy "product_images_staff_update"
  on storage.objects for update
  using (
    bucket_id = 'product-images'
    and (public.is_owner() or public.has_staff_perm('products'))
  );

drop policy if exists "product_images_staff_delete" on storage.objects;
create policy "product_images_staff_delete"
  on storage.objects for delete
  using (
    bucket_id = 'product-images'
    and (public.is_owner() or public.has_staff_perm('products'))
  );

-- Safer: block non-owners from setting role to owner via update
-- (profiles_update_own already freezes role; owner_all still needed for owner)


-- Optional seed categories if empty
insert into public.categories (slug, name_es, name_en, sort_order) values
  ('camas', 'Camas', 'Beds', 1),
  ('colchones', 'Colchones', 'Mattresses', 2),
  ('sofas', 'Sofás', 'Sofas', 3),
  ('muebles', 'Muebles', 'Furniture', 4)
on conflict (slug) do nothing;
