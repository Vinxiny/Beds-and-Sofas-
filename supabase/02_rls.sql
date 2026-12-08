-- ============================================================
-- QUERY 2 of 3 — ROW LEVEL SECURITY
-- Run ONLY after Query 1 succeeds
-- ============================================================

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

-- Drop old policies if re-running
do $$
declare r record;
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
end $$;

-- PROFILES
create policy "profiles_select"
  on public.profiles for select
  using (
    id = public.clerk_user_id()
    or public.is_owner()
    or public.has_staff_perm('customers')
  );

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

-- PRODUCTS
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

-- CUSTOMER PROFILES
create policy "customer_profiles_select"
  on public.customer_profiles for select
  using (
    user_id = public.clerk_user_id()
    or public.has_staff_perm('customers')
  );

create policy "customer_profiles_insert"
  on public.customer_profiles for insert
  with check (user_id = public.clerk_user_id());

create policy "customer_profiles_update"
  on public.customer_profiles for update
  using (user_id = public.clerk_user_id());

-- CUSTOMER ADDRESSES
create policy "customer_addresses_all"
  on public.customer_addresses for all
  using (
    user_id = public.clerk_user_id()
    or public.has_staff_perm('customers')
  )
  with check (
    user_id = public.clerk_user_id()
    or public.has_staff_perm('customers')
  );

-- ORDERS
create policy "orders_select"
  on public.orders for select
  using (
    customer_user_id = public.clerk_user_id()
    or public.has_staff_perm('orders')
  );

create policy "orders_staff_all"
  on public.orders for all
  using (public.has_staff_perm('orders'))
  with check (public.has_staff_perm('orders'));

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

create policy "order_items_staff_all"
  on public.order_items for all
  using (public.has_staff_perm('orders'))
  with check (public.has_staff_perm('orders'));

-- QUOTATIONS
create policy "quotations_staff"
  on public.quotations for all
  using (public.has_staff_perm('orders') or public.is_owner())
  with check (public.has_staff_perm('orders') or public.is_owner());

-- DELIVERIES
create policy "deliveries_staff"
  on public.deliveries for all
  using (public.has_staff_perm('deliveries'))
  with check (public.has_staff_perm('deliveries'));

-- ACTIVITY LOG (append-only)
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
  with check (public.clerk_user_id() is not null);
