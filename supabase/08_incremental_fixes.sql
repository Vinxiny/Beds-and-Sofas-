-- ============================================================================
-- INCREMENTAL MIGRATION 08 — SAFE, ADDITIVE, IDEMPOTENT FIXES
-- Run in Supabase -> SQL Editor -> New query
-- Does NOT drop tables, truncate rows, or delete existing data.
-- ============================================================================

-- 1. Missing columns needed by live storefront & order line variants
alter table public.products
  add column if not exists sizes text[] default '{}';

alter table public.order_items
  add column if not exists size text;

-- 2. Explicit schema & table GRANT privileges (fixes HTTP 401 / 42501 permission denied)
grant usage on schema public to anon, authenticated;

-- Public catalog + business settings read access (row visibility still governed by RLS)
grant select on public.categories to anon, authenticated;
grant select on public.products to anon, authenticated;
grant select on public.product_images to anon, authenticated;
grant select on public.business_settings to anon, authenticated;

-- Authenticated staff / owner / customer operational grants (strictly enforced by RLS)
grant insert, update, delete on public.categories to authenticated;
grant insert, update, delete on public.products to authenticated;
grant insert, update, delete on public.product_images to authenticated;
grant insert, update on public.business_settings to authenticated;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.staff_permissions to authenticated;
grant select, insert, update on public.orders to authenticated;
grant select, insert, update on public.order_items to authenticated;
grant select, insert, update, delete on public.deliveries to authenticated;
grant select, insert, update, delete on public.quotations to authenticated;
grant select, insert, update, delete on public.customer_profiles to authenticated;
grant select, insert, update, delete on public.customer_addresses to authenticated;
grant select, insert on public.activity_log to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- 3. Default categories (safe no-op if already present)
insert into public.categories (slug, name_es, name_en, sort_order) values
  ('camas', 'Camas', 'Beds', 1),
  ('colchones', 'Colchones', 'Mattresses', 2),
  ('sofas', 'Sofás', 'Sofas', 3),
  ('muebles', 'Muebles y Canapés', 'Furniture & Storage', 4)
on conflict (slug) do nothing;

-- 4. Targeted RLS policy hardening
-- 4a. Users may only insert their own profile row as 'customer' (never self-promote)
drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self"
  on public.profiles for insert
  with check (
    id = public.clerk_user_id()
    and role = 'customer'
  );

-- 4b. Staff with 'customers' permission can view customer rows, not staff/owner profiles
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select"
  on public.profiles for select
  using (
    id = public.clerk_user_id()
    or public.is_owner()
    or (public.has_staff_perm('customers') and role = 'customer')
  );

-- 4c. Business settings editable by owner OR staff with 'website' permission
drop policy if exists "business_settings_owner_update" on public.business_settings;
drop policy if exists "business_settings_owner_insert" on public.business_settings;
create policy "business_settings_owner_update"
  on public.business_settings for update
  using (public.is_owner() or public.has_staff_perm('website'))
  with check (public.is_owner() or public.has_staff_perm('website'));

create policy "business_settings_owner_insert"
  on public.business_settings for insert
  with check (public.is_owner() or public.has_staff_perm('website'));

-- 4d. Restrict direct table UPDATE on products to full 'products' editors
--     (inventory-only staff use public.update_product_stock RPC below)
drop policy if exists "products_update" on public.products;
create policy "products_update"
  on public.products for update
  using (public.has_staff_perm('products'))
  with check (public.has_staff_perm('products'));

-- 4e. Require matching actor_id (or null) on activity_log inserts
drop policy if exists "activity_insert" on public.activity_log;
create policy "activity_insert"
  on public.activity_log for insert
  with check (
    public.clerk_user_id() is not null
    and (actor_id is null or actor_id = public.clerk_user_id())
  );

-- 4f. Remove unsafe open anon INSERT policies on orders/order_items
--     Orders must go through create_whatsapp_order() so prices & stock are server-verified.
drop policy if exists "orders_insert_public" on public.orders;
drop policy if exists "orders_insert_pending" on public.orders;
drop policy if exists "order_items_insert_public" on public.order_items;
drop policy if exists "order_items_insert_pending" on public.order_items;

-- 5. Restricted Stock-Only RPC for inventory staff & full product managers
create or replace function public.update_product_stock(
  p_product_id uuid,
  p_stock int
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not (public.has_staff_perm('inventory') or public.has_staff_perm('products')) then
    raise exception 'Permission denied: inventory or products role required'
      using errcode = '42501';
  end if;

  update public.products
  set stock = greatest(0, coalesce(p_stock, 0)),
      updated_at = now()
  where id = p_product_id;

  if not found then
    raise exception 'Product not found';
  end if;
end;
$$;

revoke all on function public.update_product_stock(uuid, int) from public;
grant execute on function public.update_product_stock(uuid, int) to authenticated;

-- 6. Atomic Server-Verified WhatsApp Order RPC (prevents price tampering & overselling)
create or replace function public.create_whatsapp_order(
  p_items jsonb,
  p_customer jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item jsonb;
  v_prod record;
  v_qty int;
  v_color text;
  v_size text;
  v_order_id uuid;
  v_order_number text;
  v_total_cents int := 0;
  v_line_cents int;
  v_items_out jsonb := '[]'::jsonb;
  v_name text;
  v_phone text;
  v_address text;
  v_email text;
  v_notes text;
  v_customer_uid text;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Empty cart';
  end if;

  v_name := nullif(trim(coalesce(p_customer->>'name', '')), '');
  v_phone := nullif(trim(coalesce(p_customer->>'phone', '')), '');
  v_address := nullif(trim(coalesce(p_customer->>'address', '')), '');
  v_email := nullif(trim(coalesce(p_customer->>'email', '')), '');
  v_notes := nullif(trim(coalesce(p_customer->>'notes', '')), '');

  if v_name is null or v_phone is null or v_address is null then
    raise exception 'Customer name, phone and delivery address are required';
  end if;

  select p.id into v_customer_uid
    from public.profiles p
   where p.id = public.clerk_user_id()
   limit 1;

  v_order_number := 'BS-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  insert into public.orders (
    order_number,
    customer_user_id,
    customer_name,
    customer_phone,
    customer_email,
    delivery_address,
    notes,
    status,
    total_cents,
    source
  )
  values (
    v_order_number,
    v_customer_uid,
    v_name,
    v_phone,
    v_email,
    v_address,
    v_notes,
    'pending',
    0,
    'whatsapp'
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := greatest(1, coalesce((v_item->>'qty')::int, 1));
    v_color := nullif(trim(coalesce(v_item->>'color', '')), '');
    v_size := nullif(trim(coalesce(v_item->>'size', '')), '');

    select id, name_es, name_en, sku, price_cents, stock, is_published, is_archived
      into v_prod
      from public.products
     where id = (v_item->>'id')::uuid
       for update;

    if not found or not v_prod.is_published or v_prod.is_archived then
      raise exception 'Producto no disponible en tienda';
    end if;

    if coalesce(v_prod.stock, 0) < v_qty then
      raise exception 'Stock insuficiente para %', coalesce(v_prod.name_es, v_prod.name_en);
    end if;

    v_line_cents := v_prod.price_cents * v_qty;
    v_total_cents := v_total_cents + v_line_cents;

    insert into public.order_items (
      order_id,
      product_id,
      product_name,
      product_sku,
      unit_price_cents,
      quantity,
      color,
      size,
      line_total_cents
    )
    values (
      v_order_id,
      v_prod.id,
      coalesce(nullif(v_prod.name_es, ''), v_prod.name_en),
      v_prod.sku,
      v_prod.price_cents,
      v_qty,
      v_color,
      v_size,
      v_line_cents
    );

    update public.products
       set stock = stock - v_qty,
           updated_at = now()
     where id = v_prod.id;

    v_items_out := v_items_out || jsonb_build_object(
      'product_name', coalesce(nullif(v_prod.name_es, ''), v_prod.name_en),
      'quantity', v_qty,
      'color', v_color,
      'size', v_size,
      'unit_price_cents', v_prod.price_cents,
      'line_total_cents', v_line_cents
    );
  end loop;

  update public.orders
     set total_cents = v_total_cents,
         updated_at = now()
   where id = v_order_id;

  return jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'total_cents', v_total_cents,
    'items', v_items_out
  );
end;
$$;

revoke all on function public.create_whatsapp_order(jsonb, jsonb) from public;
grant execute on function public.create_whatsapp_order(jsonb, jsonb) to anon, authenticated;

-- 7. Ensure Storage bucket + RLS policies exist idempotently
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "product_images_public_read" on storage.objects;
create policy "product_images_public_read"
  on storage.objects for select
  using (bucket_id = 'product-images');

drop policy if exists "product_images_staff_upload" on storage.objects;
create policy "product_images_staff_upload"
  on storage.objects for insert
  with check (
    bucket_id = 'product-images'
    and (public.is_owner() or public.has_staff_perm('products'))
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

-- 8. Ensure Realtime publication covers products and product_images
do $$
begin
  alter publication supabase_realtime add table public.products;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.product_images;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;
