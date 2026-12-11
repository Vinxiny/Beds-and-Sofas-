import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config'

let clerkTokenGetter = null
let skipSupabaseTemplate = false

async function resolveClerkToken() {
  if (typeof clerkTokenGetter !== 'function') return null
  try {
    let token = null
    if (!skipSupabaseTemplate) {
      try {
        token = await clerkTokenGetter({ template: 'supabase' })
      } catch (tplErr) {
        const msg = String(tplErr?.message || '').toLowerCase()
        if (tplErr?.status === 404 || msg.includes('not found') || msg.includes('template')) {
          skipSupabaseTemplate = true
        }
        token = await clerkTokenGetter()
      }
    } else {
      token = await clerkTokenGetter()
    }
    return token || null
  } catch (err) {
    console.warn('Clerk token fetch failed:', err)
    return null
  }
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  accessToken: resolveClerkToken,
  realtime: {
    params: {
      eventsPerSecond: 4,
    },
  },
})

/**
 * Register Clerk's getToken function so every Supabase REST, Storage,
 * and Realtime call automatically receives a fresh Clerk JWT.
 */
export async function setSupabaseClerkToken(getToken) {
  clerkTokenGetter = typeof getToken === 'function' ? getToken : null
  skipSupabaseTemplate = false
  const token = await resolveClerkToken()
  try {
    await supabase.realtime.setAuth(token)
  } catch (err) {
    console.warn('Supabase realtime auth sync failed:', err)
  }
  return token
}

export function clearSupabaseClerkToken() {
  clerkTokenGetter = null
  try {
    supabase.realtime.setAuth(null)
  } catch {
    // ignore
  }
}

export function formatSupabaseError(err, fallback = 'Database error', lang = 'es') {
  if (!err) return fallback
  const msg = err.message || fallback
  if (err.code === '42703' || msg.includes('products.sizes')) {
    if (msg.includes('reserved_stock') || msg.includes('business_settings')) {
      return lang === 'es'
        ? 'Faltan columnas de la migración SQL pendiente (09_final_completion.sql) en Supabase.'
        : 'Pending database migration columns (09_final_completion.sql) are not yet applied in Supabase.'
    }
    return lang === 'es'
      ? 'Falta una columna esperada en Supabase. Ejecuta la migración SQL pendiente.'
      : 'An expected database column is missing in Supabase. Run the pending SQL migration.'
  }
  if (err.code === '42501' || msg.includes('permission denied')) {
    return lang === 'es'
      ? 'Permisos insuficientes o sesión no autorizada en Supabase.'
      : 'Insufficient permissions or unauthorised session in Supabase.'
  }
  return msg
}

export function mapProduct(row, images = []) {
  if (!row) return null
  const sorted = [...images].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
  const physicalStock = Math.max(0, row.stock ?? 0)
  const reservedStock = Math.max(0, row.reserved_stock ?? 0)
  const availableStock = Math.max(0, physicalStock - reservedStock)

  return {
    id: row.id,
    slug: row.slug,
    name: row.name_en || row.name_es || '',
    nameEs: row.name_es || row.name_en || '',
    description: row.description_en || row.description_es || '',
    descriptionEs: row.description_es || row.description_en || '',
    price: (row.price_cents ?? 0) / 100,
    priceCents: row.price_cents ?? 0,
    compareAt: row.compare_at_cents != null ? row.compare_at_cents / 100 : null,
    compareAtCents: row.compare_at_cents ?? null,
    category: row.category_slug || row.categories?.slug || 'muebles',
    categoryId: row.category_id || null,
    colors: Array.isArray(row.colors) ? row.colors : [],
    sizes: Array.isArray(row.sizes) ? row.sizes : [],
    materials: row.materials || '',
    dimensions: row.dimensions || '',
    sku: row.sku || '',
    physicalStock,
    reservedStock,
    stock: availableStock,
    featured: !!row.is_featured,
    published: !!row.is_published,
    archived: !!row.is_archived,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
    images: sorted.map((img) => img.url).filter(Boolean),
    imageRecords: sorted,
  }
}

async function attachImages(products) {
  if (!products?.length) return []
  const ids = products.map((p) => p.id)
  const { data: images, error } = await supabase
    .from('product_images')
    .select('id, product_id, url, sort_order, alt_es, alt_en')
    .in('product_id', ids)
  if (error) throw error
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

const PRODUCT_SELECT_EXT = `id, slug, name_es, name_en, description_es, description_en,
  price_cents, compare_at_cents, sku, stock, reserved_stock, colors, sizes, materials, dimensions,
  is_published, is_featured, is_archived, category_id, created_at, updated_at,
  categories ( slug )`

const PRODUCT_SELECT_BASE = `id, slug, name_es, name_en, description_es, description_en,
  price_cents, compare_at_cents, sku, stock, colors, sizes, materials, dimensions,
  is_published, is_featured, is_archived, category_id, created_at, updated_at,
  categories ( slug )`

let reservedColumnMissing = false

function isMissingReservedColumn(err) {
  const msg = String(err?.message || '')
  return (err?.code === '42703' || err?.code === 'PGRST204') && msg.includes('reserved_stock')
}

export async function fetchPublishedProducts() {
  const cols = reservedColumnMissing ? PRODUCT_SELECT_BASE : PRODUCT_SELECT_EXT
  let { data, error } = await supabase
    .from('products')
    .select(cols)
    .eq('is_published', true)
    .eq('is_archived', false)
    .order('created_at', { ascending: false })

  if (error && isMissingReservedColumn(error)) {
    reservedColumnMissing = true
    const retry = await supabase
      .from('products')
      .select(PRODUCT_SELECT_BASE)
      .eq('is_published', true)
      .eq('is_archived', false)
      .order('created_at', { ascending: false })
    data = retry.data
    error = retry.error
  }

  if (error) throw error
  return attachImages(data || [])
}

export async function fetchAllProductsAdmin() {
  const cols = reservedColumnMissing ? PRODUCT_SELECT_BASE : PRODUCT_SELECT_EXT
  let { data, error } = await supabase
    .from('products')
    .select(cols)
    .order('updated_at', { ascending: false })

  if (error && isMissingReservedColumn(error)) {
    reservedColumnMissing = true
    const retry = await supabase
      .from('products')
      .select(PRODUCT_SELECT_BASE)
      .order('updated_at', { ascending: false })
    data = retry.data
    error = retry.error
  }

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

async function syncProductImages(productId, imageUrls = []) {
  const cleanUrls = (imageUrls || []).map((u) => String(u || '').trim()).filter(Boolean)

  const { error: delErr } = await supabase
    .from('product_images')
    .delete()
    .eq('product_id', productId)
  if (delErr) throw delErr

  if (cleanUrls.length > 0) {
    const rows = cleanUrls.map((url, idx) => ({
      product_id: productId,
      url,
      sort_order: idx,
    }))
    const { error: insErr } = await supabase.from('product_images').insert(rows)
    if (insErr) throw insErr
  }
}

export async function createProduct(input) {
  const baseSlug = slugify(input.slug || input.nameEs || input.name) || 'producto'
  const slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`
  const priceCents = Math.max(0, Math.round(Number(input.price || 0) * 100))
  const compareAtCents =
    input.compareAt != null && input.compareAt !== '' && Number(input.compareAt) > 0
      ? Math.round(Number(input.compareAt) * 100)
      : null

  const row = {
    slug,
    name_es: (input.nameEs || input.name || '').trim(),
    name_en: (input.name || input.nameEs || '').trim(),
    description_es: (input.descriptionEs || input.description || '').trim() || null,
    description_en: (input.description || input.descriptionEs || '').trim() || null,
    category_id: input.categoryId || null,
    price_cents: priceCents,
    compare_at_cents: compareAtCents,
    sku: input.sku?.trim() || null,
    stock: Math.max(0, Number(input.stock) || 0),
    colors: Array.isArray(input.colors) ? input.colors : [],
    sizes: Array.isArray(input.sizes) ? input.sizes : [],
    materials: input.materials?.trim() || null,
    dimensions: input.dimensions?.trim() || null,
    is_published: input.published !== false,
    is_featured: !!input.featured,
    is_archived: false,
    created_by: input.createdBy || null,
  }

  const { data, error } = await supabase.from('products').insert(row).select().single()
  if (error) throw error

  if (Array.isArray(input.images) && input.images.length > 0) {
    await syncProductImages(data.id, input.images)
  }
  return data
}

export async function updateProduct(id, input) {
  const row = {}
  if (input.name != null || input.nameEs != null) {
    row.name_en = (input.name ?? input.nameEs ?? '').trim()
    row.name_es = (input.nameEs ?? input.name ?? '').trim()
  }
  if (input.description != null || input.descriptionEs != null) {
    row.description_en = (input.description ?? input.descriptionEs ?? '').trim() || null
    row.description_es = (input.descriptionEs ?? input.description ?? '').trim() || null
  }
  if (input.categoryId !== undefined) row.category_id = input.categoryId || null
  if (input.price != null) row.price_cents = Math.max(0, Math.round(Number(input.price) * 100))
  if (input.compareAt !== undefined) {
    row.compare_at_cents =
      input.compareAt != null && input.compareAt !== '' && Number(input.compareAt) > 0
        ? Math.round(Number(input.compareAt) * 100)
        : null
  }
  if (input.sku !== undefined) row.sku = input.sku?.trim() || null
  if (input.stock != null) row.stock = Math.max(0, Number(input.stock) || 0)
  if (input.colors !== undefined) row.colors = Array.isArray(input.colors) ? input.colors : []
  if (input.sizes !== undefined) row.sizes = Array.isArray(input.sizes) ? input.sizes : []
  if (input.materials !== undefined) row.materials = input.materials?.trim() || null
  if (input.dimensions !== undefined) row.dimensions = input.dimensions?.trim() || null
  if (input.published != null) row.is_published = !!input.published
  if (input.featured != null) row.is_featured = !!input.featured
  if (input.archived != null) row.is_archived = !!input.archived

  let data = null
  if (Object.keys(row).length > 0) {
    const res = await supabase.from('products').update(row).eq('id', id).select().maybeSingle()
    if (res.error) throw res.error
    if (!res.data) {
      const permErr = new Error('permission denied for product update')
      permErr.code = '42501'
      throw permErr
    }
    data = res.data
  }

  if (Array.isArray(input.images)) {
    await syncProductImages(id, input.images)
  }
  return data
}

/**
 * Stock-only update: uses restricted RPC when available so inventory-only staff
 * can update physical stock safely without unrestricted product table write access.
 */
export async function updateProductStock(id, stock) {
  const cleanStock = Math.max(0, parseInt(stock, 10) || 0)
  const { error: rpcErr } = await supabase.rpc('update_product_stock', {
    p_product_id: id,
    p_stock: cleanStock,
  })
  if (!rpcErr) return { id, stock: cleanStock }
  if (rpcErr.code === 'PGRST202') {
    const { data, error } = await supabase
      .from('products')
      .update({ stock: cleanStock })
      .eq('id', id)
      .select('id, stock')
      .maybeSingle()
    if (error) throw error
    if (!data) {
      const permErr = new Error('permission denied for stock update')
      permErr.code = '42501'
      throw permErr
    }
    return data
  }
  throw rpcErr
}

export async function archiveProduct(id) {
  return updateProduct(id, { archived: true, published: false })
}

export async function restoreProduct(id) {
  return updateProduct(id, { archived: false })
}

export async function deleteProduct(id) {
  const { error: imgErr } = await supabase.from('product_images').delete().eq('product_id', id)
  if (imgErr) throw imgErr
  const { data, error } = await supabase.from('products').delete().eq('id', id).select('id')
  if (error) throw error
  if (!data || data.length === 0) {
    const permErr = new Error('permission denied for product delete')
    permErr.code = '42501'
    throw permErr
  }
}

/**
 * Revalidate browser cart against authoritative Supabase prices and available stock.
 */
export async function revalidateCartItems(cartItems) {
  if (!cartItems?.length) return { changed: false, notices: [], items: [] }

  const ids = [...new Set(cartItems.map((i) => i.id))]
  const cols = reservedColumnMissing
    ? 'id, name_es, name_en, sku, price_cents, stock, is_published, is_archived'
    : 'id, name_es, name_en, sku, price_cents, stock, reserved_stock, is_published, is_archived'

  let { data: products, error } = await supabase.from('products').select(cols).in('id', ids)
  if (error && isMissingReservedColumn(error)) {
    reservedColumnMissing = true
    const retry = await supabase
      .from('products')
      .select('id, name_es, name_en, sku, price_cents, stock, is_published, is_archived')
      .in('id', ids)
    products = retry.data
    error = retry.error
  }
  if (error) throw error

  const byId = Object.fromEntries((products || []).map((p) => [p.id, p]))
  const notices = []
  const updatedItems = []
  const allocatedByProduct = {}

  for (const item of cartItems) {
    const p = byId[item.id]
    const label = p?.name_es || p?.name_en || item.nameEs || item.name
    if (!p || !p.is_published || p.is_archived) {
      notices.push({ type: 'gone', name: label })
      continue
    }
    const availableStock = Math.max(0, (p.stock || 0) - (p.reserved_stock || 0))
    const alreadyAllocated = allocatedByProduct[item.id] || 0
    const remainingStock = Math.max(0, availableStock - alreadyAllocated)
    if (remainingStock < 1) {
      notices.push({ type: 'oos', name: label })
      continue
    }
    const dbPrice = (p.price_cents ?? 0) / 100
    const prevCents = Math.round(Number(item.price || 0) * 100)
    if (prevCents !== p.price_cents) {
      notices.push({
        type: 'price',
        name: label,
        from: item.price,
        to: dbPrice,
      })
    }
    const clampedQty = Math.min(item.qty, remainingStock)
    if (clampedQty < item.qty) {
      notices.push({
        type: 'stock',
        name: label,
        from: item.qty,
        max: remainingStock,
      })
    }
    allocatedByProduct[item.id] = alreadyAllocated + clampedQty
    updatedItems.push({
      ...item,
      name: p.name_en || p.name_es,
      nameEs: p.name_es || p.name_en,
      price: dbPrice,
      priceCents: p.price_cents,
      maxStock: availableStock,
      qty: Math.max(1, clampedQty),
    })
  }

  return {
    changed: notices.length > 0,
    notices,
    items: updatedItems,
  }
}

/**
 * Create order using atomic Postgres RPC `create_whatsapp_order` (server-trusted prices & stock reservation).
 * Falls back safely to direct validated insert ONLY if the RPC is not yet installed (PGRST202).
 */
export async function createVerifiedOrder({ items, customer }) {
  if (!items?.length) throw new Error('Empty cart')

  const cleanItems = items.map((i) => ({
    id: i.id,
    qty: Math.max(1, parseInt(i.qty, 10) || 1),
    color: i.color || null,
    size: i.size || null,
  }))

  const cleanCustomer = {
    name: String(customer.name || '').trim(),
    phone: String(customer.phone || '').trim(),
    email: String(customer.email || '').trim() || null,
    address: String(customer.address || '').trim(),
    notes: String(customer.notes || '').trim() || null,
  }

  const { data: rpcData, error: rpcErr } = await supabase.rpc('create_whatsapp_order', {
    p_items: cleanItems,
    p_customer: cleanCustomer,
  })

  if (!rpcErr && rpcData) {
    return {
      orderNumber: rpcData.order_number,
      totalCents: rpcData.total_cents,
      totalEuros: (rpcData.total_cents ?? 0) / 100,
      stockState: rpcData.stock_state || 'none',
      expiresAt: rpcData.expires_at || null,
      items: (rpcData.items || []).map((oi) => ({
        name: oi.product_name,
        qty: oi.quantity,
        color: oi.color,
        size: oi.size,
        unitEuros: (oi.unit_price_cents ?? 0) / 100,
        lineEuros: (oi.line_total_cents ?? 0) / 100,
      })),
      stockUpdated: true,
    }
  }

  if (rpcErr && rpcErr.code !== 'PGRST202') {
    throw rpcErr
  }

  // Fallback path if RPC is not yet created in Supabase (PGRST202)
  const ids = cleanItems.map((i) => i.id)
  const { data: products, error: pErr } = await supabase
    .from('products')
    .select('id, name_es, name_en, sku, price_cents, stock, is_published, is_archived')
    .in('id', ids)
  if (pErr) throw pErr

  const byId = Object.fromEntries((products || []).map((p) => [p.id, p]))
  const orderItems = []
  let total = 0

  for (const line of cleanItems) {
    const p = byId[line.id]
    if (!p || !p.is_published || p.is_archived) {
      throw new Error('Producto no disponible')
    }
    if ((p.stock || 0) < line.qty) {
      throw new Error(`Stock insuficiente para ${p.name_es || p.name_en}`)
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
      size: line.size || null,
      line_total_cents: lineTotal,
    })
  }

  const orderNumber = `BS-${Date.now().toString(36).toUpperCase()}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`

  const { data: order, error: oErr } = await supabase
    .from('orders')
    .insert({
      order_number: orderNumber,
      customer_name: cleanCustomer.name,
      customer_phone: cleanCustomer.phone,
      customer_email: cleanCustomer.email,
      delivery_address: cleanCustomer.address,
      notes: cleanCustomer.notes,
      status: 'pending',
      total_cents: total,
      source: 'whatsapp',
    })
    .select()
    .single()
  if (oErr) throw oErr

  const { error: iErr } = await supabase
    .from('order_items')
    .insert(orderItems.map((oi) => ({ ...oi, order_id: order.id })))
  if (iErr) {
    await supabase.from('orders').delete().eq('id', order.id)
    throw iErr
  }

  return {
    orderNumber: order.order_number,
    totalCents: total,
    totalEuros: total / 100,
    stockState: 'none',
    expiresAt: null,
    items: orderItems.map((oi) => ({
      name: oi.product_name,
      qty: oi.quantity,
      color: oi.color,
      size: oi.size || null,
      unitEuros: oi.unit_price_cents / 100,
      lineEuros: oi.line_total_cents / 100,
    })),
    stockUpdated: false,
  }
}

export async function createQuotationRequest(payload) {
  const clean = {
    product_id: payload.productId || null,
    product_name: String(payload.productName || '').trim() || null,
    selected_color: payload.color ? String(payload.color).trim() : null,
    selected_size: payload.size ? String(payload.size).trim() : null,
    quantity: Math.max(1, parseInt(payload.quantity, 10) || 1),
    customer_name: String(payload.name || '').trim(),
    customer_phone: String(payload.phone || '').trim(),
    customer_email: String(payload.email || '').trim() || null,
    notes: String(payload.notes || '').trim() || null,
  }

  if (!clean.customer_name || !clean.customer_phone) {
    throw new Error('Customer name and phone are required')
  }

  const { data, error } = await supabase.rpc('create_quotation', {
    p_payload: clean,
  })

  if (!error && data) {
    return {
      saved: true,
      quoteNumber: data.quote_number || data.id,
      id: data.id,
    }
  }

  if (error && error.code !== 'PGRST202' && error.code !== '42501') {
    throw error
  }

  // If Migration 10 RPC is not yet installed, return fallback marker so WhatsApp quote handoff still works
  return {
    saved: false,
    quoteNumber: `QT-${Date.now().toString(36).slice(-5).toUpperCase()}`,
    id: null,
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
