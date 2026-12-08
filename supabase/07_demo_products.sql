-- Demo catalogue for Beds & Sofas (Spain)
-- Safe to re-run: on conflict do nothing on slug
-- Owner can archive/delete from Admin after go-live

insert into public.categories (slug, name_es, name_en, sort_order) values
  ('camas', 'Camas', 'Beds', 1),
  ('colchones', 'Colchones', 'Mattresses', 2),
  ('sofas', 'Sofás', 'Sofas', 3),
  ('muebles', 'Muebles', 'Furniture', 4)
on conflict (slug) do nothing;

-- Helper: insert product + images by category slug
-- 1 Sofa linen
insert into public.products (
  slug, name_es, name_en, description_es, description_en,
  category_id, price_cents, compare_at_cents, stock, colors, sizes, materials, dimensions,
  is_published, is_featured, is_archived, sku
)
select
  'sofa-lino-3-plazas',
  'Sofá de lino 3 plazas',
  'Linen 3-seater sofa',
  'Cojines profundos, estructura de roble y fundas desenfundables. Ideal para uso diario.',
  'Deep cushions, oak frame and removable covers. Built for everyday living.',
  c.id, 129000, 149000, 6,
  array['Lino natural','Gris cálido','Arena'],
  array['3 plazas'],
  'Lino, roble, espuma de alta densidad',
  '220 × 95 × 85 cm',
  true, true, false, 'SF-LIN-3'
from public.categories c where c.slug = 'sofas'
on conflict (slug) do nothing;

-- 2 Corner sofa
insert into public.products (
  slug, name_es, name_en, description_es, description_en,
  category_id, price_cents, compare_at_cents, stock, colors, sizes, materials, dimensions,
  is_published, is_featured, is_archived, sku
)
select
  'sofa-rinconera-nube',
  'Sofá rinconera Nube',
  'Nube corner sofa',
  'Rinconera modular con chaise longue. Tejido antimanchas y patas de madera.',
  'Modular corner sofa with chaise. Stain-resistant fabric and wooden legs.',
  c.id, 189000, null, 4,
  array['Beige','Grafito'],
  array['Rinconera'],
  'Tejido performance, madera',
  '280 × 180 × 82 cm',
  true, true, false, 'SF-NUB-C'
from public.categories c where c.slug = 'sofas'
on conflict (slug) do nothing;

-- 3 Oak platform bed
insert into public.products (
  slug, name_es, name_en, description_es, description_en,
  category_id, price_cents, compare_at_cents, stock, colors, sizes, materials, dimensions,
  is_published, is_featured, is_archived, sku
)
select
  'cama-plataforma-roble',
  'Cama plataforma de roble',
  'Oak platform bed',
  'Líneas limpias en roble europeo macizo. No necesita somier.',
  'Clean lines in solid European oak. No box spring required.',
  c.id, 89000, 99000, 5,
  array['Roble natural','Roble ahumado'],
  array['150×190','180×200'],
  'Roble macizo',
  'Según medida',
  true, true, false, 'BD-OAK-P'
from public.categories c where c.slug = 'camas'
on conflict (slug) do nothing;

-- 4 Upholstered bed
insert into public.products (
  slug, name_es, name_en, description_es, description_en,
  category_id, price_cents, compare_at_cents, stock, colors, sizes, materials, dimensions,
  is_published, is_featured, is_archived, sku
)
select
  'cama-tapizada-serena',
  'Cama tapizada Serena',
  'Serena upholstered bed',
  'Cabecero acolchado y estructura tapizada. Elegante y fácil de combinar.',
  'Padded headboard and fully upholstered frame. Elegant and easy to style.',
  c.id, 75000, null, 7,
  array['Gris perla','Verde oliva','Arena'],
  array['150×190','180×200'],
  'Tejido bouclé, madera',
  'Según medida',
  true, false, false, 'BD-SER-U'
from public.categories c where c.slug = 'camas'
on conflict (slug) do nothing;

-- 5 Memory mattress
insert into public.products (
  slug, name_es, name_en, description_es, description_en,
  category_id, price_cents, compare_at_cents, stock, colors, sizes, materials, dimensions,
  is_published, is_featured, is_archived, sku
)
select
  'colchon-memory-cloud',
  'Colchón Memory Cloud',
  'Cloud memory mattress',
  'Viscoelástica en capas, firmeza media. Transpirable y con funda lavable.',
  'Layered memory foam, medium firm. Breathable with washable cover.',
  c.id, 54900, 64900, 12,
  array['Blanco'],
  array['90×190','135×190','150×190','180×200'],
  'Viscoelástica, espuma HR',
  'Altura 25 cm',
  true, true, false, 'MT-CLD-25'
from public.categories c where c.slug = 'colchones'
on conflict (slug) do nothing;

-- 6 Hybrid mattress
insert into public.products (
  slug, name_es, name_en, description_es, description_en,
  category_id, price_cents, compare_at_cents, stock, colors, sizes, materials, dimensions,
  is_published, is_featured, is_archived, sku
)
select
  'colchon-hibrido-zen',
  'Colchón híbrido Zen',
  'Zen hybrid mattress',
  'Muelles ensacados y capa visco. Soporte zonal y frescura nocturna.',
  'Pocket springs with memory layer. Zoned support and cooler nights.',
  c.id, 69900, null, 9,
  array['Blanco'],
  array['150×190','180×200'],
  'Muelles ensacados, visco',
  'Altura 28 cm',
  true, false, false, 'MT-ZEN-28'
from public.categories c where c.slug = 'colchones'
on conflict (slug) do nothing;

-- 7 Dining table
insert into public.products (
  slug, name_es, name_en, description_es, description_en,
  category_id, price_cents, compare_at_cents, stock, colors, sizes, materials, dimensions,
  is_published, is_featured, is_archived, sku
)
select
  'mesa-comedor-roble',
  'Mesa de comedor de roble',
  'Oak dining table',
  'Tablero de roble macizo y patas sólidas. Capacidad 6–8 personas.',
  'Solid oak top and sturdy legs. Seats 6–8 people.',
  c.id, 98000, 110000, 3,
  array['Roble natural'],
  array['180 cm','200 cm'],
  'Roble macizo',
  '180/200 × 90 × 75 cm',
  true, true, false, 'TB-OAK-D'
from public.categories c where c.slug = 'muebles'
on conflict (slug) do nothing;

-- 8 Sideboard
insert into public.products (
  slug, name_es, name_en, description_es, description_en,
  category_id, price_cents, compare_at_cents, stock, colors, sizes, materials, dimensions,
  is_published, is_featured, is_archived, sku
)
select
  'aparador-nordico',
  'Aparador nórdico',
  'Nordic sideboard',
  'Tres puertas, estantes interiores y acabado natural. Almacenaje elegante.',
  'Three doors, interior shelves and natural finish. Elegant storage.',
  c.id, 62000, null, 4,
  array['Roble','Blanco roble'],
  array['160 cm'],
  'Madera, chapa de roble',
  '160 × 40 × 80 cm',
  true, false, false, 'SB-NOR-160'
from public.categories c where c.slug = 'muebles'
on conflict (slug) do nothing;

-- 9 Armchair
insert into public.products (
  slug, name_es, name_en, description_es, description_en,
  category_id, price_cents, compare_at_cents, stock, colors, sizes, materials, dimensions,
  is_published, is_featured, is_archived, sku
)
select
  'sillon-lectura-porto',
  'Sillón de lectura Porto',
  'Porto reading armchair',
  'Asiento ancho, respaldo alto y reposabrazos suaves. Perfecto junto a la ventana.',
  'Wide seat, high back and soft arms. Perfect by the window.',
  c.id, 45900, 52000, 8,
  array['Mostaza','Verde bosque','Gris'],
  array['Unitario'],
  'Tejido, madera',
  '85 × 90 × 95 cm',
  true, true, false, 'CH-POR-1'
from public.categories c where c.slug = 'muebles'
on conflict (slug) do nothing;

-- 10 Coffee table
insert into public.products (
  slug, name_es, name_en, description_es, description_en,
  category_id, price_cents, compare_at_cents, stock, colors, sizes, materials, dimensions,
  is_published, is_featured, is_archived, sku
)
select
  'mesa-centro-piedra',
  'Mesa de centro Piedra',
  'Piedra coffee table',
  'Sobre de aspecto piedra y base de metal mate. Pieza escultórica para el salón.',
  'Stone-look top and matte metal base. A sculptural piece for the living room.',
  c.id, 32000, null, 10,
  array['Travertino','Negro'],
  array['110 cm'],
  'Composite, metal',
  '110 × 60 × 40 cm',
  true, false, false, 'CT-PIE-110'
from public.categories c where c.slug = 'muebles'
on conflict (slug) do nothing;

-- Images (Unsplash — demo only; replace with real photos later)
-- Map by product slug
with imgs(slug, url, sort_order) as (
  values
  ('sofa-lino-3-plazas', 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=1200&q=85', 0),
  ('sofa-lino-3-plazas', 'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?w=1200&q=85', 1),
  ('sofa-rinconera-nube', 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=1200&q=85', 0),
  ('sofa-rinconera-nube', 'https://images.unsplash.com/photo-1506439773649-6e0eb8d19f51?w=1200&q=85', 1),
  ('cama-plataforma-roble', 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=1200&q=85', 0),
  ('cama-plataforma-roble', 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=1200&q=85', 1),
  ('cama-tapizada-serena', 'https://images.unsplash.com/photo-1631889993959-41b4e9c6e3c5?w=1200&q=85', 0),
  ('colchon-memory-cloud', 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=1200&q=85', 0),
  ('colchon-hibrido-zen', 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=1200&q=85', 0),
  ('mesa-comedor-roble', 'https://images.unsplash.com/photo-1617806118233-18e1de247200?w=1200&q=85', 0),
  ('aparador-nordico', 'https://images.unsplash.com/photo-1595428774223-ef52624120d2?w=1200&q=85', 0),
  ('sillon-lectura-porto', 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=1200&q=85', 0),
  ('mesa-centro-piedra', 'https://images.unsplash.com/photo-1532372320572-cda25653a26d?w=1200&q=85', 0)
)
insert into public.product_images (product_id, url, sort_order)
select p.id, i.url, i.sort_order
from imgs i
join public.products p on p.slug = i.slug
where not exists (
  select 1 from public.product_images pi
  where pi.product_id = p.id and pi.url = i.url
);
