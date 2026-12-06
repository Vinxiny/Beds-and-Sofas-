-- ============================================================
-- QUERY 3 of 3 — SEED (optional sample data)
-- Run after Query 2 if you want demo products
-- ============================================================

insert into public.categories (slug, name_es, name_en, sort_order) values
  ('camas', 'Camas', 'Beds', 1),
  ('colchones', 'Colchones', 'Mattresses', 2),
  ('sofas', 'Sofás', 'Sofas', 3),
  ('muebles', 'Muebles', 'Furniture', 4)
on conflict (slug) do nothing;

insert into public.products (
  slug, name_es, name_en, description_es, description_en,
  category_id, price_cents, stock, colors, is_published, is_featured
)
select
  'sofa-lino-3-plazas',
  'Sofá de lino 3 plazas',
  'Linen 3-seater sofa',
  'Cojines profundos, estructura de roble, fundas desenfundables.',
  'Deep cushions, oak frame, removable covers.',
  c.id, 129000, 6,
  array['Lino natural', 'Gris cálido', 'Arena'],
  true, true
from public.categories c where c.slug = 'sofas'
on conflict (slug) do nothing;

insert into public.products (
  slug, name_es, name_en, description_es, description_en,
  category_id, price_cents, stock, colors, is_published, is_featured
)
select
  'cama-plataforma-roble',
  'Cama plataforma de roble',
  'Oak platform bed',
  'Líneas limpias, roble europeo macizo.',
  'Clean lines, solid European oak.',
  c.id, 89000, 4,
  array['Roble natural', 'Roble ahumado'],
  true, true
from public.categories c where c.slug = 'camas'
on conflict (slug) do nothing;

insert into public.products (
  slug, name_es, name_en, description_es, description_en,
  category_id, price_cents, stock, colors, is_published, is_featured
)
select
  'colchon-memory-cloud',
  'Colchón Memory Cloud',
  'Cloud memory mattress',
  'Viscoelástica en capas, firmeza media, garantía 10 años.',
  'Layered memory foam, medium firm, 10-year guarantee.',
  c.id, 54900, 12,
  array['Blanco'],
  true, true
from public.categories c where c.slug = 'colchones'
on conflict (slug) do nothing;
