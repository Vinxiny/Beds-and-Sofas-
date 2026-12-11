-- ============================================================================
-- INCREMENTAL MIGRATION 09 — SAFE OWNERSHIP TRANSFER, STOCK RESERVATIONS &
-- BUSINESS SETTINGS COMPLETION
-- Run in Supabase -> SQL Editor -> New query
-- Additive & idempotent. Does NOT drop tables, truncate rows, or delete data.
-- Note: drops unique index `profiles_one_owner` (no rows affected) and replaces
-- it with a trigger that allows temporary dual-owner handoff while blocking
-- deletion or demotion of the last active owner.
-- ============================================================================

-- 1. Safe Ownership Transfer (allow temporary 2nd owner during handoff + protect last owner)
drop index if exists public.profiles_one_owner;

create or replace function public.prevent_last_owner_removal()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_remaining_owners int;
begin
  if tg_op = 'DELETE' then
    if old.role = 'owner' then
      select count(*) into v_remaining_owners
        from public.profiles
       where role = 'owner'
         and id <> old.id;
      if v_remaining_owners = 0 then
        raise exception 'Cannot delete the last active store owner';
      end if;
    end if;
    return old;
  end if;

  if tg_op = 'UPDATE' then
    if old.role = 'owner' and new.role <> 'owner' then
      select count(*) into v_remaining_owners
        from public.profiles
       where role = 'owner'
         and id <> old.id;
      if v_remaining_owners = 0 then
        raise exception 'Cannot demote the last active store owner; confirm a second owner first';
      end if;
    end if;
    return new;
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_protect_last_owner on public.profiles;
create trigger profiles_protect_last_owner
  before update or delete on public.profiles
  for each row execute function public.prevent_last_owner_removal();

create or replace function public.manage_ownership(
  p_target_user_id text,
  p_action text,
  p_demote_to text default 'staff'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor text := public.clerk_user_id();
  v_other_owners int;
  v_target record;
  v_next_role text;
begin
  if not public.is_owner() then
    raise exception 'Permission denied: active owner role required'
      using errcode = '42501';
  end if;

  if p_action not in ('grant_owner', 'step_down') then
    raise exception 'Invalid ownership action';
  end if;

  select * into v_target
    from public.profiles
   where id = p_target_user_id
   for update;

  if not found then
    raise exception 'Target profile not found';
  end if;

  if p_action = 'grant_owner' then
    update public.profiles
       set role = 'owner',
           updated_at = now()
     where id = p_target_user_id;

    return jsonb_build_object(
      'user_id', p_target_user_id,
      'role', 'owner',
      'action', 'grant_owner'
    );
  end if;

  -- p_action = 'step_down'
  v_next_role := case when p_demote_to = 'customer' then 'customer' else 'staff' end;

  select count(*) into v_other_owners
    from public.profiles
   where role = 'owner'
     and id <> p_target_user_id;

  if v_other_owners < 1 then
    raise exception 'Cannot step down: another confirmed active owner must exist first';
  end if;

  if v_next_role = 'staff' then
    insert into public.staff_permissions (user_id, updated_by)
    values (p_target_user_id, v_actor)
    on conflict (user_id) do nothing;
  end if;

  update public.profiles
     set role = v_next_role,
         updated_at = now()
   where id = p_target_user_id;

  return jsonb_build_object(
    'user_id', p_target_user_id,
    'role', v_next_role,
    'action', 'step_down'
  );
end;
$$;

revoke all on function public.manage_ownership(text, text, text) from public;
grant execute on function public.manage_ownership(text, text, text) to authenticated;

create or replace function public.remove_profile_admin(p_target_user_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target record;
  v_other_owners int;
begin
  if not public.is_owner() then
    raise exception 'Permission denied: active owner role required'
      using errcode = '42501';
  end if;

  select * into v_target
    from public.profiles
   where id = p_target_user_id
   for update;

  if not found then
    raise exception 'Target profile not found';
  end if;

  if v_target.role = 'owner' then
    select count(*) into v_other_owners
      from public.profiles
     where role = 'owner'
       and id <> p_target_user_id;

    if v_other_owners < 1 then
      raise exception 'Cannot delete the last active store owner; confirm another owner first';
    end if;
  end if;

  update public.staff_permissions set updated_by = null where updated_by = p_target_user_id;
  update public.products set created_by = null where created_by = p_target_user_id;
  update public.quotations set created_by = null where created_by = p_target_user_id;

  delete from public.staff_permissions where user_id = p_target_user_id;
  delete from public.profiles where id = p_target_user_id;

  return jsonb_build_object(
    'deleted_user_id', p_target_user_id,
    'email', v_target.email
  );
end;
$$;

revoke all on function public.remove_profile_admin(text) from public;
grant execute on function public.remove_profile_admin(text) to authenticated;

-- 2. Business Settings Extended Fields (Logo, Descriptions, Hours, Socials, Maps, Reservation Window)
alter table public.business_settings
  add column if not exists logo_url text,
  add column if not exists description_es text,
  add column if not exists description_en text,
  add column if not exists opening_hours_es text,
  add column if not exists opening_hours_en text,
  add column if not exists instagram_url text,
  add column if not exists facebook_url text,
  add column if not exists maps_url text,
  add column if not exists reservation_minutes int not null default 120;

do $$ begin
  alter table public.business_settings
    add constraint business_settings_reservation_minutes_check
    check (reservation_minutes >= 5 and reservation_minutes <= 10080);
exception
  when duplicate_object then null;
end $$;

-- 3. Stock Reservation Columns (prevents permanent stock loss on abandoned WhatsApp orders)
alter table public.products
  add column if not exists reserved_stock int not null default 0;

do $$ begin
  alter table public.products
    add constraint products_reserved_stock_check check (reserved_stock >= 0);
exception
  when duplicate_object then null;
end $$;

alter table public.orders
  add column if not exists stock_state text not null default 'none',
  add column if not exists expires_at timestamptz;

do $$ begin
  alter table public.orders
    add constraint orders_stock_state_check
    check (stock_state in ('none', 'reserved', 'committed', 'released'));
exception
  when duplicate_object then null;
end $$;

-- Internal cleanup helper for expired temporary WhatsApp reservations
create or replace function public._release_expired_reservations_internal()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ord record;
  v_item record;
  v_released_count int := 0;
begin
  for v_ord in
    select id
      from public.orders
     where status = 'pending'
       and stock_state = 'reserved'
       and expires_at is not null
       and expires_at < now()
       for update skip locked
  loop
    for v_item in
      select product_id, quantity
        from public.order_items
       where order_id = v_ord.id
         and product_id is not null
    loop
      update public.products
         set reserved_stock = greatest(0, coalesce(reserved_stock, 0) - v_item.quantity),
             updated_at = now()
       where id = v_item.product_id;
    end loop;

    update public.orders
       set status = 'cancelled',
           stock_state = 'released',
           notes = coalesce(nullif(notes, '') || E'\n', '') || '[Auto] Reserva expirada / Reservation expired',
           updated_at = now()
     where id = v_ord.id;

    v_released_count := v_released_count + 1;
  end loop;

  return v_released_count;
end;
$$;

revoke all on function public._release_expired_reservations_internal() from public;

create or replace function public.release_expired_reservations()
returns int
language plpgsql
security definer
set search_path = public
as $$
begin
  if not (
    public.has_staff_perm('orders')
    or public.has_staff_perm('inventory')
    or public.has_staff_perm('products')
  ) then
    raise exception 'Permission denied: orders, inventory, or products role required'
      using errcode = '42501';
  end if;

  return public._release_expired_reservations_internal();
end;
$$;

revoke all on function public.release_expired_reservations() from public;
grant execute on function public.release_expired_reservations() to authenticated;

-- 4. Update create_whatsapp_order to reserve stock temporarily instead of permanently deducting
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
  v_available int;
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
  v_res_mins int := 120;
  v_expires_at timestamptz;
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

  -- Release expired pending reservations first so stale enquiries never block active buyers
  perform public._release_expired_reservations_internal();

  select coalesce(reservation_minutes, 120)
    into v_res_mins
    from public.business_settings
   where id = 1;

  v_res_mins := greatest(5, least(10080, coalesce(v_res_mins, 120)));
  v_expires_at := now() + make_interval(mins => v_res_mins);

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
    stock_state,
    expires_at,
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
    'reserved',
    v_expires_at,
    0,
    'whatsapp'
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := greatest(1, coalesce((v_item->>'qty')::int, 1));
    v_color := nullif(trim(coalesce(v_item->>'color', '')), '');
    v_size := nullif(trim(coalesce(v_item->>'size', '')), '');

    select id, name_es, name_en, sku, price_cents, stock, reserved_stock, is_published, is_archived
      into v_prod
      from public.products
     where id = (v_item->>'id')::uuid
       for update;

    if not found or not v_prod.is_published or v_prod.is_archived then
      raise exception 'Producto no disponible en tienda';
    end if;

    v_available := greatest(0, coalesce(v_prod.stock, 0) - coalesce(v_prod.reserved_stock, 0));
    if v_available < v_qty then
      raise exception 'Stock disponible insuficiente para %', coalesce(v_prod.name_es, v_prod.name_en);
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

    -- Hold in reserved_stock; permanent stock is only deducted when confirmed by staff
    update public.products
       set reserved_stock = coalesce(reserved_stock, 0) + v_qty,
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
    'stock_state', 'reserved',
    'expires_at', v_expires_at,
    'items', v_items_out
  );
end;
$$;

revoke all on function public.create_whatsapp_order(jsonb, jsonb) from public;
grant execute on function public.create_whatsapp_order(jsonb, jsonb) to anon, authenticated;

-- 5. Atomic Order Status Update RPC (commits stock on confirmation, releases/restores on cancel)
create or replace function public.update_order_status_atomic(
  p_order_id uuid,
  p_status public.order_status
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order record;
  v_item record;
  v_prod record;
  v_next_state text;
  v_is_committed_status boolean := p_status in ('confirmed', 'processing', 'ready_for_delivery', 'dispatched', 'completed');
begin
  if not public.has_staff_perm('orders') then
    raise exception 'Permission denied: orders role required'
      using errcode = '42501';
  end if;

  select * into v_order
    from public.orders
   where id = p_order_id
     for update;

  if not found then
    raise exception 'Order not found';
  end if;

  v_next_state := coalesce(v_order.stock_state, 'none');

  if v_order.stock_state = 'reserved' and v_is_committed_status then
    for v_item in
      select product_id, quantity
        from public.order_items
       where order_id = p_order_id
         and product_id is not null
    loop
      select id, name_es, name_en, stock, reserved_stock into v_prod
        from public.products
       where id = v_item.product_id
         for update;

      if found then
        if coalesce(v_prod.stock, 0) < v_item.quantity then
          raise exception 'Stock físico insuficiente para %', coalesce(v_prod.name_es, v_prod.name_en);
        end if;
        update public.products
           set stock = greatest(0, coalesce(stock, 0) - v_item.quantity),
               reserved_stock = greatest(0, coalesce(reserved_stock, 0) - v_item.quantity),
               updated_at = now()
         where id = v_item.product_id;
      end if;
    end loop;
    v_next_state := 'committed';

  elsif v_order.stock_state = 'reserved' and p_status = 'cancelled' then
    for v_item in
      select product_id, quantity
        from public.order_items
       where order_id = p_order_id
         and product_id is not null
    loop
      update public.products
         set reserved_stock = greatest(0, coalesce(reserved_stock, 0) - v_item.quantity),
             updated_at = now()
       where id = v_item.product_id;
    end loop;
    v_next_state := 'released';

  elsif v_order.stock_state = 'committed' and p_status = 'cancelled' then
    for v_item in
      select product_id, quantity
        from public.order_items
       where order_id = p_order_id
         and product_id is not null
    loop
      update public.products
         set stock = coalesce(stock, 0) + v_item.quantity,
             updated_at = now()
       where id = v_item.product_id;
    end loop;
    v_next_state := 'released';

  elsif v_order.stock_state = 'released' and v_is_committed_status then
    for v_item in
      select product_id, quantity
        from public.order_items
       where order_id = p_order_id
         and product_id is not null
    loop
      select id, name_es, name_en, stock, reserved_stock into v_prod
        from public.products
       where id = v_item.product_id
         for update;

      if found then
        if greatest(0, coalesce(v_prod.stock, 0) - coalesce(v_prod.reserved_stock, 0)) < v_item.quantity then
          raise exception 'Stock insuficiente para reactivar pedido (%)', coalesce(v_prod.name_es, v_prod.name_en);
        end if;
        update public.products
           set stock = greatest(0, coalesce(stock, 0) - v_item.quantity),
               updated_at = now()
         where id = v_item.product_id;
      end if;
    end loop;
    v_next_state := 'committed';
  end if;

  update public.orders
     set status = p_status,
         stock_state = v_next_state,
         expires_at = case when v_next_state in ('committed', 'released') then null else expires_at end,
         updated_at = now()
   where id = p_order_id;

  return jsonb_build_object(
    'order_id', p_order_id,
    'status', p_status,
    'stock_state', v_next_state
  );
end;
$$;

revoke all on function public.update_order_status_atomic(uuid, public.order_status) from public;
grant execute on function public.update_order_status_atomic(uuid, public.order_status) to authenticated;
