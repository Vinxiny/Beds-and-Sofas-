-- ============================================================
-- QUERY 1 of 3 — SCHEMA
-- Supabase → SQL Editor → New query → Paste all → Run
-- Safe to run once on a new project
-- ============================================================

create extension if not exists "pgcrypto";

-- PROFILES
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

-- STAFF PERMISSIONS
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

-- BUSINESS SETTINGS (single row)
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

-- CATEGORIES
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_es text not null,
  name_en text not null,
  sort_order int default 0,
  created_at timestamptz not null default now()
);

-- PRODUCTS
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
  materials text,
  dimensions text,
  is_published boolean not null default false,
  is_featured boolean not null default false,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text references public.profiles(id)
);

create index if not exists products_published_idx
  on public.products (is_published, is_archived)
  where is_published and not is_archived;

-- PRODUCT IMAGES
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

-- CUSTOMER PROFILES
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

-- ORDER STATUS ENUM (idempotent)
do $$ begin
  create type public.order_status as enum (
    'pending',
    'confirmed',
    'processing',
    'ready_for_delivery',
    'dispatched',
    'completed',
    'cancelled'
  );
exception
  when duplicate_object then null;
end $$;

-- ORDERS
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

-- QUOTATIONS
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

-- DELIVERIES
create table if not exists public.deliveries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete set null,
  address text,
  status text default 'scheduled',
  notes text,
  scheduled_for date,
  created_at timestamptz not null default now()
);

-- ACTIVITY LOG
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

-- UPDATED_AT TRIGGER
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_updated_at on public.products;
create trigger products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- AUTH HELPERS (Clerk user id from JWT sub)
create or replace function public.clerk_user_id()
returns text
language sql
stable
as $$
  select coalesce(
    nullif(auth.jwt() ->> 'sub', ''),
    auth.uid()::text
  );
$$;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = public.clerk_user_id()
      and p.role = 'owner'
  );
$$;

create or replace function public.has_staff_perm(perm text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  ok boolean := false;
begin
  if public.is_owner() then
    return true;
  end if;

  select case perm
    when 'products'   then sp.products
    when 'inventory'  then sp.inventory
    when 'customers'  then sp.customers
    when 'orders'     then sp.orders
    when 'deliveries' then sp.deliveries
    when 'website'    then sp.website
    else false
  end
  into ok
  from public.staff_permissions sp
  where sp.user_id = public.clerk_user_id();

  return coalesce(ok, false);
end;
$$;
