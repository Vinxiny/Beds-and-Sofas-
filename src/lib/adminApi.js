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

/**
 * Atomic order status transition: commits reserved stock on confirmation,
 * releases reserved stock or restores committed stock on cancellation.
 * Falls back to direct status update ONLY if Migration 09 RPC is not yet installed.
 */
export async function updateOrderStatus(orderId, status) {
  const { data, error: rpcErr } = await supabase.rpc('update_order_status_atomic', {
    p_order_id: orderId,
    p_status: status,
  })
  if (!rpcErr) return data
  if (rpcErr.code === 'PGRST202') {
    const { error } = await supabase.from('orders').update({ status }).eq('id', orderId)
    if (error) throw error
    return { order_id: orderId, status, stock_state: 'none' }
  }
  throw rpcErr
}

export async function releaseExpiredReservations() {
  const { data, error } = await supabase.rpc('release_expired_reservations')
  if (error) {
    if (error.code === 'PGRST202') {
      throw new Error('Ejecuta supabase/09_final_completion.sql en Supabase para habilitar la liberación automática de reservas.')
    }
    throw error
  }
  return Number(data || 0)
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

export async function manageOwnership(targetUserId, action, demoteTo = 'staff') {
  const { data, error } = await supabase.rpc('manage_ownership', {
    p_target_user_id: targetUserId,
    p_action: action,
    p_demote_to: demoteTo,
  })
  if (error) {
    if (error.code === 'PGRST202') {
      throw new Error('Ejecuta supabase/09_final_completion.sql en Supabase para habilitar la transferencia segura de propiedad.')
    }
    throw error
  }
  return data
}

export async function removeProfileAdmin(targetUserId) {
  const { data, error } = await supabase.rpc('remove_profile_admin', {
    p_target_user_id: targetUserId,
  })
  if (error) {
    if (error.code === 'PGRST202') {
      throw new Error('Ejecuta supabase/09_final_completion.sql en Supabase para eliminar perfiles desde Equipo.')
    }
    throw error
  }
  return data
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

export async function fetchQuotations({ limit = 100 } = {}) {
  const { data, error } = await supabase
    .from('quotations')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw error
  return data || []
}

export async function updateQuotation(id, patch) {
  const clean = {}
  if (patch.status !== undefined) clean.status = patch.status
  if (patch.internal_notes !== undefined) clean.internal_notes = patch.internal_notes?.trim() || null
  if (patch.total_cents !== undefined) clean.total_cents = Math.max(0, parseInt(patch.total_cents, 10) || 0)

  const { error } = await supabase.from('quotations').update(clean).eq('id', id)
  if (error) {
    if ((error.code === '42703' || error.code === 'PGRST204') && clean.internal_notes !== undefined) {
      const { error: retryErr } = await supabase
        .from('quotations')
        .update({ status: clean.status })
        .eq('id', id)
      if (retryErr) throw retryErr
      throw new Error(
        'Estado actualizado, pero ejecuta supabase/10_quotations_and_business_info.sql para guardar notas internas de presupuestos.'
      )
    }
    throw error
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
  const baseClean = {
    business_name: patch.business_name?.trim() || 'Beds & Sofas Spain',
    whatsapp_number: String(patch.whatsapp_number || '').replace(/\D/g, '') || '34693477440',
    email: patch.email?.trim() || null,
    address_line: patch.address_line?.trim() || null,
    city: patch.city?.trim() || null,
    postal_code: patch.postal_code?.trim() || null,
    default_locale: patch.default_locale === 'en' ? 'en' : 'es',
    updated_at: new Date().toISOString(),
  }

  const extended09Clean = {
    ...baseClean,
    logo_url: patch.logo_url?.trim() || null,
    description_es: patch.description_es?.trim() || null,
    description_en: patch.description_en?.trim() || null,
    opening_hours_es: patch.opening_hours_es?.trim() || null,
    opening_hours_en: patch.opening_hours_en?.trim() || null,
    instagram_url: patch.instagram_url?.trim() || null,
    facebook_url: patch.facebook_url?.trim() || null,
    maps_url: patch.maps_url?.trim() || null,
    reservation_minutes: Math.max(5, Math.min(10080, parseInt(patch.reservation_minutes, 10) || 120)),
  }

  const fullClean = {
    ...extended09Clean,
    phone: patch.phone?.trim() || null,
    directions_url: patch.directions_url?.trim() || null,
  }

  const { error } = await supabase
    .from('business_settings')
    .upsert({ id: 1, ...fullClean })

  if (error) {
    const msg = String(error.message || '')
    if (error.code === '42703' || error.code === 'PGRST204' || msg.includes('column')) {
      const { error: midErr } = await supabase
        .from('business_settings')
        .upsert({ id: 1, ...extended09Clean })
      if (!midErr) {
        throw new Error(
          'Ajustes guardados, pero ejecuta supabase/10_quotations_and_business_info.sql para guardar teléfono fijo y enlace directo de cómo llegar.'
        )
      }

      const { error: baseErr } = await supabase
        .from('business_settings')
        .upsert({ id: 1, ...baseClean })
      if (baseErr) throw baseErr
      throw new Error(
        'Datos básicos guardados, pero ejecuta supabase/09_final_completion.sql y 10_quotations_and_business_info.sql en Supabase para guardar todos los campos.'
      )
    }
    throw error
  }
  return fullClean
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
