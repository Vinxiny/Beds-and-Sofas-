import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './config'

const url = SUPABASE_URL
const key = SUPABASE_PUBLISHABLE_KEY

export const supabase = createClient(url, key, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
})

/**
 * Attach Clerk session token so Supabase RLS sees auth.jwt() / sub.
 * Call when Clerk user is signed in (admin).
 */
export async function setSupabaseClerkToken(getToken) {
  if (!getToken) {
    // clear custom header path — recreate client without token is heavy;
    // for anon browse we just use default client
    return
  }
  try {
    const token = await getToken({ template: 'supabase' }).catch(() => getToken())
    if (token) {
      supabase.realtime.setAuth(token)
      // supabase-js v2: use global headers via rest
      supabase.rest.headers['Authorization'] = `Bearer ${token}`
    }
  } catch (e) {
    console.warn('Clerk→Supabase token', e)
  }
}

export function mapProduct(row, images = []) {
  if (!row) return null
  const sorted = [...images].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
  return {
    id: row.id,
    slug: row.slug,
    name: row.name_en || row.name_es || '',
    nameEs: row.name_es || row.name_en || '',
    description: row.description_en || row.description_es || '',
    descriptionEs: row.description_es || row.description_en || '',
    price: (row.price_cents ?? 0) / 100,
    compareAt: row.compare_at_cents != null ? row.compare_at_cents / 100 : null,
    category: row.category_slug || 'furniture',
    categoryId: row.category_id,
    colors: row.colors || [],
    sizes: row.sizes || [],
    materials: row.materials || '',
    dimensions: row.dimensions || '',
    sku: row.sku || '',
    stock: row.stock ?? 0,
    featured: !!row.is_featured,
    published: !!row.is_published,
    archived: !!row.is_archived,
    images: sorted.map((img) => img.url).filter(Boolean),
  }
}

async function attachImages(products) {
  if (!products?.length) return []
  const ids = products.map((p) => p.id)
  const { data: images } = await supabase
    .from('product_images')
    .select('product_id, url, sort_order')
    .in('product_id', ids)
  const byProduct = {}
  ;(images || []).forEach((img) => {
    if (!byProduct[img.product_id]) byProduct[img.product_id] = []
    byProduct[img.product_id].push(img)
  })
  return products.map((row) =>
    mapProduct(
      { ...row, category_slug: row.categories?.slug },
      byProduct[row.id] || []
    )
  )
}

export async function fetchPublishedProducts() {
  const { data, error } = await supabase
    .from('products')
    .select(
      `id, slug, name_es, name_en, description_es, description_en,
       price_cents, compare_at_cents, sku, stock, colors, sizes, materials, dimensions,
       is_published, is_featured, is_archived, category_id,
       categories ( slug )`
    )
    .eq('is_published', true)
    .eq('is_archived', false)
    .order('created_at', { ascending: false })
  if (error) throw error
  return attachImages(data || [])
}

export async function fetchAllProductsAdmin() {
  const { data, error } = await supabase
    .from('products')
    .select(
      `id, slug, name_es, name_en, description_es, description_en,
       price_cents, compare_at_cents, sku, stock, colors, sizes, materials, dimensions,
       is_published, is_featured, is_archived, category_id,
       categories ( slug )`
    )
    .order('updated_at', { ascending: false })
  if (error) throw error
  return attachImages(data || [])
}

function slugify(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
}

export async function createProduct(input) {
  const slug = input.slug || slugify(input.nameEs || input.name) || `p-${Date.now()}`
  const row = {
    slug,
    name_es: input.nameEs || input.name || '',
    name_en: input.name || input.nameEs || '',
    description_es: input.descriptionEs || input.description || '',
    description_en: input.description || input.descriptionEs || '',
    price_cents: Math.round(Number(input.price || 0) * 100),
    compare_at_cents: input.compareAt != null ? Math.round(Number(input.compareAt) * 100) : null,
    sku: input.sku || null,
    stock: Number(input.stock) || 0,
    colors: input.colors || [],
    sizes: input.sizes || [],
    materials: input.materials || null,
    dimensions: input.dimensions || null,
    is_published: input.published !== false,
    is_featured: !!input.featured,
    is_archived: false,
  }
  const { data, error } = await supabase.from('products').insert(row).select().single()
  if (error) throw error
  if (input.images?.length) {
    await supabase.from('product_images').insert(
      input.images.map((url, i) => ({
        product_id: data.id,
        url,
        sort_order: i,
      }))
    )
  }
  return data
}

export async function updateProduct(id, input) {
  const row = {}
  if (input.name != null || input.nameEs != null) {
    row.name_en = input.name ?? input.nameEs
    row.name_es = input.nameEs ?? input.name
  }
  if (input.description != null || input.descriptionEs != null) {
    row.description_en = input.description ?? input.descriptionEs
    row.description_es = input.descriptionEs ?? input.description
  }
  if (input.price != null) row.price_cents = Math.round(Number(input.price) * 100)
  if (input.compareAt !== undefined)
    row.compare_at_cents = input.compareAt != null ? Math.round(Number(input.compareAt) * 100) : null
  if (input.sku !== undefined) row.sku = input.sku
  if (input.stock != null) row.stock = Number(input.stock)
  if (input.colors) row.colors = input.colors
  if (input.sizes) row.sizes = input.sizes
  if (input.materials !== undefined) row.materials = input.materials
  if (input.dimensions !== undefined) row.dimensions = input.dimensions
  if (input.published != null) row.is_published = !!input.published
  if (input.featured != null) row.is_featured = !!input.featured
  if (input.archived != null) row.is_archived = !!input.archived

  const { data, error } = await supabase.from('products').update(row).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function archiveProduct(id) {
  return updateProduct(id, { archived: true, published: false })
}

export async function deleteProduct(id) {
  const { error } = await supabase.from('products').delete().eq('id', id)
  if (error) throw error
}

/** Create order with server-trusted prices (client still sends IDs only; prices re-read from DB) */
export async function createVerifiedOrder({ items, customer }) {
  // items: [{ id, qty, color }]
  if (!items?.length) throw new Error('Empty cart')

  const ids = items.map((i) => i.id)
  const { data: products, error: pErr } = await supabase
    .from('products')
    .select('id, name_es, name_en, sku, price_cents, stock, is_published, is_archived')
    .in('id', ids)
  if (pErr) throw pErr

  const byId = Object.fromEntries((products || []).map((p) => [p.id, p]))
  const orderItems = []
  let total = 0

  for (const line of items) {
    const p = byId[line.id]
    if (!p || !p.is_published || p.is_archived) {
      throw new Error('Product unavailable')
    }
    if (p.stock < line.qty) {
      throw new Error(`Insufficient stock for ${p.name_es || p.name_en}`)
    }
    const unit = p.price_cents
    const lineTotal = unit * line.qty
    total += lineTotal
    orderItems.push({
      product_id: p.id,
      product_name: p.name_es || p.name_en,
      product_sku: p.sku,
      unit_price_cents: unit,
      quantity: line.qty,
      color: line.color || null,
      line_total_cents: lineTotal,
    })
  }

  const orderNumber = `BS-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`

  const { data: order, error: oErr } = await supabase
    .from('orders')
    .insert({
      order_number: orderNumber,
      customer_name: customer.name,
      customer_phone: customer.phone,
      customer_email: customer.email || null,
      delivery_address: customer.address || '',
      notes: customer.notes || null,
      status: 'pending',
      total_cents: total,
      source: 'whatsapp',
    })
    .select()
    .single()
  if (oErr) throw oErr

  const { error: iErr } = await supabase.from('order_items').insert(
    orderItems.map((oi) => ({ ...oi, order_id: order.id }))
  )
  if (iErr) throw iErr

  // best-effort stock decrement (admin should confirm)
  for (const line of items) {
    const p = byId[line.id]
    await supabase
      .from('products')
      .update({ stock: Math.max(0, (p.stock || 0) - line.qty) })
      .eq('id', line.id)
  }

  return {
    orderNumber: order.order_number,
    totalCents: total,
    totalEuros: total / 100,
    items: orderItems.map((oi) => ({
      name: oi.product_name,
      qty: oi.quantity,
      color: oi.color,
      unitEuros: oi.unit_price_cents / 100,
      lineEuros: oi.line_total_cents / 100,
    })),
  }
}

export function subscribeProducts(onChange) {
  const channel = supabase
    .channel('products-live')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'products' },
      () => onChange()
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'product_images' },
      () => onChange()
    )
    .subscribe()
  return () => {
    supabase.removeChannel(channel)
  }
}
