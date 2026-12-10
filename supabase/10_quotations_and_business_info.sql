-- ============================================================================
-- INCREMENTAL MIGRATION 10 — QUOTATIONS & VERIFIED SHOWROOM DETAILS
-- Run in Supabase -> SQL Editor -> New query (after 09_final_completion.sql)
-- Strictly additive & idempotent. Does NOT drop tables, truncate rows, or
-- overwrite custom non-empty owner values.
-- ============================================================================

-- 1. Add landline phone and directions_url to business_settings
alter table public.business_settings
  add column if not exists phone text,
  add column if not exists directions_url text;

-- Backfill verified showroom defaults ONLY where columns are currently NULL or empty
update public.business_settings
   set phone = coalesce(nullif(phone, ''), '+34 966 773 250'),
       address_line = coalesce(nullif(address_line, ''), 'C. Maestro Torralba, Local 3 & 9 · Centro Comercial Zeniamar'),
       city = coalesce(nullif(city, ''), 'La Zenia, Orihuela Costa, Alicante'),
       postal_code = coalesce(nullif(postal_code, ''), '03189'),
       opening_hours_es = coalesce(nullif(opening_hours_es, ''), 'Lun–Vie 09:00 – 18:00 · Sáb 10:00 – 14:00 · Dom Cerrado'),
       opening_hours_en = coalesce(nullif(opening_hours_en, ''), 'Mon–Fri 09:00 – 18:00 · Sat 10:00 – 14:00 · Sun Closed'),
       maps_url = coalesce(nullif(maps_url, ''), 'https://maps.app.goo.gl/p3MQthJxxh91QdzA8'),
       directions_url = coalesce(nullif(directions_url, ''), 'https://www.google.com/maps/dir/?api=1&destination=Beds+%26+Sofas+Spain,+C.+Maestro+Torralba,+Local+3+%26+9,+Centro+Comercial+Zeniamar,+03189+La+Zenia,+Alicante,+Spain'),
       updated_at = now()
 where id = 1;

-- 2. Extend quotations table for customer quote requests & admin tracking
alter table public.quotations
  add column if not exists quote_number text,
  add column if not exists product_id uuid references public.products(id) on delete set null,
  add column if not exists product_name text,
  add column if not exists selected_color text,
  add column if not exists selected_size text,
  add column if not exists quantity int not null default 1,
  add column if not exists internal_notes text,
  add column if not exists updated_at timestamptz not null default now();

create unique index if not exists quotations_quote_number_uidx
  on public.quotations (quote_number)
  where quote_number is not null;

drop trigger if exists quotations_updated_at on public.quotations;
create trigger quotations_updated_at
  before update on public.quotations
  for each row execute function public.set_updated_at();

do $$ begin
  alter table public.quotations
    add constraint quotations_status_check
    check (status in ('new', 'draft', 'contacted', 'quoted', 'accepted', 'rejected', 'closed'));
exception
  when duplicate_object then null;
end $$;

-- 3. Public RPC for submitting customer quotation requests safely (never opens raw table write to anon)
create or replace function public.create_quotation(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_phone text;
  v_email text;
  v_notes text;
  v_prod_id uuid;
  v_prod_name text;
  v_color text;
  v_size text;
  v_qty int;
  v_quote_number text;
  v_id uuid;
  v_unit_cents int := 0;
begin
  v_name := nullif(trim(coalesce(p_payload->>'customer_name', '')), '');
  v_phone := nullif(trim(coalesce(p_payload->>'customer_phone', '')), '');
  v_email := nullif(trim(coalesce(p_payload->>'customer_email', '')), '');
  v_notes := nullif(trim(coalesce(p_payload->>'notes', '')), '');
  v_color := nullif(trim(coalesce(p_payload->>'selected_color', '')), '');
  v_size := nullif(trim(coalesce(p_payload->>'selected_size', '')), '');
  v_qty := greatest(1, least(99, coalesce((p_payload->>'quantity')::int, 1)));

  if v_name is null or v_phone is null then
    raise exception 'Customer name and phone are required';
  end if;

  if nullif(trim(coalesce(p_payload->>'product_id', '')), '') is not null then
    v_prod_id := (p_payload->>'product_id')::uuid;
    select coalesce(nullif(name_es, ''), name_en), coalesce(price_cents, 0)
      into v_prod_name, v_unit_cents
      from public.products
     where id = v_prod_id;
  end if;

  v_prod_name := coalesce(v_prod_name, nullif(trim(coalesce(p_payload->>'product_name', '')), ''), 'Consulta general');
  v_quote_number := 'QT-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 7));

  insert into public.quotations (
    quote_number,
    product_id,
    product_name,
    selected_color,
    selected_size,
    quantity,
    customer_name,
    customer_phone,
    customer_email,
    notes,
    status,
    total_cents
  )
  values (
    v_quote_number,
    v_prod_id,
    v_prod_name,
    v_color,
    v_size,
    v_qty,
    v_name,
    v_phone,
    v_email,
    v_notes,
    'new',
    coalesce(v_unit_cents, 0) * v_qty
  )
  returning id into v_id;

  return jsonb_build_object(
    'id', v_id,
    'quote_number', v_quote_number
  );
end;
$$;

revoke all on function public.create_quotation(jsonb) from public;
grant execute on function public.create_quotation(jsonb) to anon, authenticated;
