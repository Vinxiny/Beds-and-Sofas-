import { supabase } from './supabase'

export async function getProfile(userId) {
  if (!userId) return null
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw error
  return data
}

/**
 * Safely ensure every signed-in Clerk user has a 'customer' profile row.
 * Never elevates role to 'staff' or 'owner'.
 */
export async function ensureCustomerProfile(user) {
  if (!user?.id) return null
  const email =
    user.primaryEmailAddress?.emailAddress ||
    user.emailAddresses?.[0]?.emailAddress ||
    ''
  const fullName = user.fullName || [user.firstName, user.lastName].filter(Boolean).join(' ') || ''

  const { error } = await supabase.from('profiles').upsert(
    {
      id: user.id,
      email: email.toLowerCase() || null,
      full_name: fullName,
      role: 'customer',
    },
    { onConflict: 'id', ignoreDuplicates: true }
  )
  if (error) throw error
  return getProfile(user.id)
}

export async function getStaffPermissions(userId) {
  if (!userId) return null
  const { data, error } = await supabase
    .from('staff_permissions')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function fetchDashboardStats() {
  const [productsRes, ordersRes] = await Promise.all([
    supabase.from('products').select('id, stock, is_published, is_archived'),
    supabase.from('orders').select('id, status, total_cents, created_at'),
  ])
  if (productsRes.error) throw productsRes.error
  if (ordersRes.error) throw ordersRes.error

  const prods = productsRes.data || []
  const ords = ordersRes.data || []
  const active = prods.filter((p) => !p.is_archived)
  const published = active.filter((p) => p.is_published)
  const oos = published.filter((p) => (p.stock || 0) < 1)
  const low = published.filter((p) => (p.stock || 0) > 0 && (p.stock || 0) < 3)
  const pending = ords.filter((o) => o.status === 'pending')
  const completed = ords.filter((o) => o.status === 'completed' || o.status === 'paid')

  return {
    totalProducts: active.length,
    archivedProducts: prods.length - active.length,
    publishedProducts: published.length,
    outOfStock: oos.length,
    lowStock: low.length,
    totalOrders: ords.length,
    pendingOrders: pending.length,
    completedOrders: completed.length,
    revenueCents: completed.reduce((s, o) => s + (o.total_cents || 0), 0),
  }
}

export async function fetchOrders({ limit = 100 } = {}) {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw error
  return data || []
}

export async function updateOrderStatus(orderId, status) {
  const { error } = await supabase.from('orders').update({ status }).eq('id', orderId)
  if (error) throw error
}

export async function fetchAllProfilesForAdmin() {
  const [profilesRes, permsRes] = await Promise.all([
    supabase.from('profiles').select('*').order('created_at', { ascending: false }),
    supabase.from('staff_permissions').select('*'),
  ])
  if (profilesRes.error) throw profilesRes.error
  if (permsRes.error) throw permsRes.error

  const permBy = Object.fromEntries((permsRes.data || []).map((p) => [p.user_id, p]))
  return (profilesRes.data || []).map((p) => ({
    ...p,
    permissions: permBy[p.id] || null,
  }))
}

export async function upsertStaffPermissions(userId, perms, updatedBy) {
  const { error } = await supabase.from('staff_permissions').upsert({
    user_id: userId,
    products: !!perms.products,
    inventory: !!perms.inventory,
    customers: !!perms.customers,
    orders: !!perms.orders,
    deliveries: !!perms.deliveries,
    website: !!perms.website,
    updated_by: updatedBy || null,
    updated_at: new Date().toISOString(),
  })
  if (error) throw error
}

export async function setStaffRole(userId, role) {
  if (!['staff', 'customer'].includes(role)) {
    throw new Error('Role change restricted to staff or customer')
  }
  const { error } = await supabase.from('profiles').update({ role }).eq('id', userId)
  if (error) throw error
}

export async function fetchCustomersOverview() {
  const [ordersRes, profilesRes] = await Promise.all([
    supabase
      .from('orders')
      .select('id, order_number, customer_name, customer_phone, customer_email, delivery_address, total_cents, status, created_at')
      .order('created_at', { ascending: false })
      .limit(200),
    supabase
      .from('profiles')
      .select('id, email, full_name, role, created_at')
      .eq('role', 'customer')
      .order('created_at', { ascending: false }),
  ])

  if (ordersRes.error) throw ordersRes.error

  const byCustomer = new Map()
  for (const o of ordersRes.data || []) {
    const key = (o.customer_phone || o.customer_email || o.customer_name || o.id).trim().toLowerCase()
    const existing = byCustomer.get(key)
    if (!existing) {
      byCustomer.set(key, {
        key,
        name: o.customer_name,
        phone: o.customer_phone,
        email: o.customer_email,
        address: o.delivery_address,
        ordersCount: 1,
        totalCents: o.status === 'cancelled' ? 0 : o.total_cents || 0,
        lastOrderAt: o.created_at,
        lastOrderNumber: o.order_number,
      })
    } else {
      existing.ordersCount += 1
      if (o.status !== 'cancelled') existing.totalCents += o.total_cents || 0
    }
  }

  return {
    customersFromOrders: Array.from(byCustomer.values()),
    registeredProfiles: profilesRes.error ? [] : profilesRes.data || [],
  }
}

export async function fetchDeliveries() {
  const { data, error } = await supabase
    .from('deliveries')
    .select('*, orders ( order_number, customer_name, customer_phone, status )')
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) throw error
  return data || []
}

export async function createDelivery(payload) {
  const { data, error } = await supabase
    .from('deliveries')
    .insert({
      order_id: payload.orderId || null,
      address: payload.address?.trim() || '',
      status: payload.status || 'scheduled',
      notes: payload.notes?.trim() || null,
      scheduled_for: payload.scheduledFor || null,
    })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateDelivery(id, patch) {
  const { error } = await supabase.from('deliveries').update(patch).eq('id', id)
  if (error) throw error
}

export async function fetchRecentActivity(limit = 30) {
  const { data, error } = await supabase
    .from('activity_log')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw error
  return data || []
}

export async function logActivity({ actorId, actorEmail, action, entityType, entityId, meta }) {
  try {
    await supabase.from('activity_log').insert({
      actor_id: actorId || null,
      actor_email: actorEmail || null,
      action,
      entity_type: entityType || null,
      entity_id: entityId ? String(entityId) : null,
      meta: meta || {},
    })
  } catch (err) {
    console.warn('Activity log skipped:', err?.message)
  }
}

export async function fetchBusinessSettings() {
  const { data, error } = await supabase
    .from('business_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function updateBusinessSettings(patch) {
  const clean = {
    business_name: patch.business_name?.trim() || 'Beds & Sofas Spain',
    whatsapp_number: String(patch.whatsapp_number || '').replace(/\D/g, '') || '34693477440',
    email: patch.email?.trim() || null,
    address_line: patch.address_line?.trim() || null,
    city: patch.city?.trim() || null,
    postal_code: patch.postal_code?.trim() || null,
    default_locale: patch.default_locale === 'en' ? 'en' : 'es',
    updated_at: new Date().toISOString(),
  }
  const { error } = await supabase
    .from('business_settings')
    .upsert({ id: 1, ...clean })
  if (error) throw error
  return clean
}

export async function createCategory({ nameEs, nameEn, sortOrder = 10 }) {
  const base = String(nameEs || nameEn || 'categoria')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50)
  const slug = base || `cat-${Date.now().toString(36)}`
  const { data, error } = await supabase
    .from('categories')
    .insert({
      slug,
      name_es: String(nameEs || nameEn).trim(),
      name_en: String(nameEn || nameEs).trim(),
      sort_order: Number(sortOrder) || 10,
    })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteCategory(id) {
  const { error } = await supabase.from('categories').delete().eq('id', id)
  if (error) throw error
}
