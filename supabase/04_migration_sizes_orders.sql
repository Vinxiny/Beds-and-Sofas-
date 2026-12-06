-- Run in SQL Editor after schema is live

alter table public.products
  add column if not exists sizes text[] default '{}';

-- Allow anonymous/authenticated clients to create pending orders (WhatsApp flow)
-- Prices are still read from products table server-side in the app function.
drop policy if exists "orders_insert_public" on public.orders;
create policy "orders_insert_public"
  on public.orders for insert
  with check (status = 'pending');

drop policy if exists "order_items_insert_public" on public.order_items;
create policy "order_items_insert_public"
  on public.order_items for insert
  with check (
    exists (
      select 1 from public.orders o
      where o.id = order_id and o.status = 'pending'
    )
  );

-- Allow stock decrement from same flow (prefer edge function later)
drop policy if exists "products_stock_update_public" on public.products;
-- Stock updates should remain staff-only in production.
-- Client createVerifiedOrder may fail stock update without staff JWT — order still saves.
