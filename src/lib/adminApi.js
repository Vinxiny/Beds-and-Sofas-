import { ALLOWED_OWNER_EMAIL } from './config'
import { supabase } from './supabase'

export async function getProfile(userId) {
  if (!userId) return null
  const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  return data
}

export async function ensureCustomerProfile(user) {
  if (!user?.id) return
  await supabase.from('profiles').upsert(
    {
      id: user.id,
      email: user.primaryEmailAddress?.emailAddress || user.emailAddresses?.[0]?.emailAddress,
      full_name: user.fullName || user.firstName || '',
      role: 'customer',
    },
    { onConflict: 'id', ignoreDuplicates: true }
  )
}

/** Bootstrap: if no owner exists, promote this user (run once by first admin) */
export async function tryBootstrapOwner(user) {
  if (!user?.id) return { ok: false, reason: 'no-user' }
  const { data: owners } = await supabase.from('profiles').select('id').eq('role', 'owner').limit(1)
  if (owners?.length) return { ok: false, reason: 'owner-exists' }
  const email = (user.primaryEmailAddress?.emailAddress || '').toLowerCase()
  if (ALLOWED_OWNER_EMAIL && email !== ALLOWED_OWNER_EMAIL.toLowerCase()) {
    return { ok: false, reason: 'not-allowed-owner-email' }
  }
  // If ALLOWED_OWNER_EMAIL empty, still only first user — set env in production
  const { error } = await supabase.from('profiles').upsert({
    id: user.id,
    email,
    full_name: user.fullName || '',
    role: 'owner',
  })
  if (error) return { ok: false, reason: error.message }
  return { ok: true }
}

export async function getStaffPermissions(userId) {
  const { data } = await supabase.from('staff_permissions').select('*').eq('user_id', userId).maybeSingle()
  return data
}

export async function fetchDashboardStats() {
  const [products, orders] = await Promise.all([
    supabase.from('products').select('id, stock, is_published, is_archived'),
    supabase.from('orders').select('id, status, total_cents, created_at'),
  ])
  const prods = products.data || []
  const ords = orders.data || []
  const published = prods.filter((p) => p.is_published && !p.is_archived)
  const oos = published.filter((p) => (p.stock || 0) < 1)
  const low = published.filter((p) => (p.stock || 0) > 0 && (p.stock || 0) < 3)
  const pending = ords.filter((o) => o.status === 'pending')
  const completed = ords.filter((o) => o.status === 'completed')
  return {
    totalProducts: prods.length,
    publishedProducts: published.length,
    outOfStock: oos.length,
    lowStock: low.length,
    totalOrders: ords.length,
    pendingOrders: pending.length,
    completedOrders: completed.length,
    revenueCents: completed.reduce((s, o) => s + (o.total_cents || 0), 0),
  }
}

export async function fetchOrders({ limit = 50 } = {}) {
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

export async function fetchStaffList() {
  const { data: profiles } = await supabase
    .from('profiles')
    .select('*')
    .in('role', ['owner', 'staff'])
    .order('created_at', { ascending: false })
  const { data: perms } = await supabase.from('staff_permissions').select('*')
  const permBy = Object.fromEntries((perms || []).map((p) => [p.user_id, p]))
  return (profiles || []).map((p) => ({ ...p, permissions: permBy[p.id] || null }))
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
    updated_by: updatedBy,
    updated_at: new Date().toISOString(),
  })
  if (error) throw error
}

export async function setStaffRole(userId, role) {
  const { error } = await supabase.from('profiles').update({ role }).eq('id', userId)
  if (error) throw error
}

export async function fetchRecentActivity(limit = 20) {
  const { data } = await supabase
    .from('activity_log')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit)
  return data || []
}

export async function logActivity({ actorId, actorEmail, action, entityType, entityId, meta }) {
  await supabase.from('activity_log').insert({
    actor_id: actorId,
    actor_email: actorEmail,
    action,
    entity_type: entityType,
    entity_id: entityId,
    meta: meta || {},
  })
}

export async function fetchBusinessSettings() {
  const { data } = await supabase.from('business_settings').select('*').eq('id', 1).maybeSingle()
  return data
}

export async function updateBusinessSettings(patch) {
  const { error } = await supabase.from('business_settings').update(patch).eq('id', 1)
  if (error) throw error
}
