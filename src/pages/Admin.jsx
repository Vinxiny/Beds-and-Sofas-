import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ClerkProvider,
  ClerkLoading,
  ClerkLoaded,
  ClerkFailed,
  Show,
  SignInButton,
  SignOutButton,
  UserButton,
  useUser,
  useAuth,
} from '@clerk/react'
import { Clerk } from '@clerk/clerk-js'
import { ui } from '@clerk/ui'
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  Truck,
  UserCog,
  Settings,
  AlertTriangle,
  Plus,
  Search,
  Pencil,
  Trash2,
  Archive,
  RotateCcw,
  RefreshCw,
  Store,
  ClipboardList,
  ArrowLeft,
  ArrowRight,
  ImageOff,
  Upload,
  Check,
  Copy,
  X,
  Phone,
  ShieldAlert,
  Clock,
  FileText,
} from 'lucide-react'
import {
  CLERK_PUBLISHABLE_KEY,
  LANDLINE_NUMBER,
  VERIFIED_DIRECTIONS_URL,
  VERIFIED_MAPS_URL,
} from '../lib/config'
import {
  setSupabaseClerkToken,
  clearSupabaseClerkToken,
  formatSupabaseError,
  fetchAllProductsAdmin,
  createProduct,
  updateProduct,
  updateProductStock,
  archiveProduct,
  restoreProduct,
  deleteProduct,
} from '../lib/supabase'
import { fetchCategories } from '../lib/categories'
import { uploadProductImages, uploadBrandLogo, removeUnusedStorageImage } from '../lib/upload'
import { formatPrice, DEFAULT_CATEGORIES } from '../lib/products'
import {
  getProfile,
  ensureCustomerProfile,
  getStaffPermissions,
  fetchDashboardStats,
  fetchOrders,
  updateOrderStatus,
  releaseExpiredReservations,
  fetchAllProfilesForAdmin,
  upsertStaffPermissions,
  setStaffRole,
  manageOwnership,
  removeProfileAdmin,
  fetchCustomersOverview,
  fetchDeliveries,
  createDelivery,
  updateDelivery,
  fetchRecentActivity,
  fetchQuotations,
  updateQuotation,
  fetchBusinessSettings,
  updateBusinessSettings,
  createCategory,
  deleteCategory,
  logActivity,
} from '../lib/adminApi'
import { useStore } from '../lib/store'

const hasClerk = Boolean(CLERK_PUBLISHABLE_KEY && !String(CLERK_PUBLISHABLE_KEY).includes('YOUR_'))

const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'processing',
  'ready_for_delivery',
  'dispatched',
  'completed',
  'cancelled',
]

const STATUS_LABELS = {
  pending: { es: 'Pendiente', en: 'Pending', cls: 'bg-amber-100 text-amber-900' },
  confirmed: { es: 'Confirmado', en: 'Confirmed', cls: 'bg-sky-100 text-sky-900' },
  processing: { es: 'En preparación', en: 'Processing', cls: 'bg-indigo-100 text-indigo-900' },
  ready_for_delivery: { es: 'Listo para entrega', en: 'Ready for delivery', cls: 'bg-teal-100 text-teal-900' },
  dispatched: { es: 'En reparto', en: 'Dispatched', cls: 'bg-blue-100 text-blue-900' },
  completed: { es: 'Completado', en: 'Completed', cls: 'bg-emerald-100 text-emerald-900' },
  cancelled: { es: 'Cancelado', en: 'Cancelled', cls: 'bg-red-100 text-red-800' },
}

const DELIVERY_STATUSES = ['scheduled', 'in_transit', 'delivered', 'cancelled']

const DELIVERY_LABELS = {
  scheduled: { es: 'Programada', en: 'Scheduled' },
  in_transit: { es: 'En camino', en: 'In transit' },
  delivered: { es: 'Entregada', en: 'Delivered' },
  cancelled: { es: 'Cancelada', en: 'Cancelled' },
}

const NAV = [
  { id: 'overview', label: 'Overview', labelEs: 'Resumen', icon: LayoutDashboard, need: null },
  { id: 'products', label: 'Products', labelEs: 'Productos', icon: Package, need: 'productsOrInventory' },
  { id: 'orders', label: 'Orders', labelEs: 'Pedidos', icon: ShoppingBag, need: 'orders' },
  { id: 'quotations', label: 'Quotations', labelEs: 'Presupuestos', icon: FileText, need: 'orders' },
  { id: 'customers', label: 'Customers', labelEs: 'Clientes', icon: Users, need: 'customers' },
  { id: 'deliveries', label: 'Deliveries', labelEs: 'Entregas', icon: Truck, need: 'deliveries' },
  { id: 'employees', label: 'Team', labelEs: 'Equipo', icon: UserCog, need: 'owner' },
  { id: 'settings', label: 'Settings', labelEs: 'Ajustes', icon: Settings, need: 'website' },
]

function canAccess(need, { isOwner, perms }) {
  if (!need) return true
  if (isOwner) return true
  if (need === 'owner') return false
  if (need === 'productsOrInventory') return !!(perms?.products || perms?.inventory)
  return !!(perms && perms[need])
}

function AdminThumb({ src, alt }) {
  const [broken, setBroken] = useState(false)
  useEffect(() => {
    setBroken(false)
  }, [src])

  if (!src || broken) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-oak-50 text-oak-300">
        <ImageOff className="w-4 h-4" />
      </div>
    )
  }
  return (
    <img
      src={src}
      alt={alt || ''}
      referrerPolicy="no-referrer"
      onError={() => setBroken(true)}
      className="w-full h-full object-cover"
    />
  )
}

function AdminLangSwitch({ lang, setLang }) {
  return (
    <div
      className="inline-flex items-center rounded-full border border-oak-200 bg-linen-50 p-0.5 text-[11px] font-semibold shrink-0"
      role="group"
      aria-label={lang === 'es' ? 'Idioma' : 'Language'}
    >
      <button
        type="button"
        onClick={() => setLang('es')}
        className={`px-2 py-1 rounded-full transition-colors ${
          lang === 'es' ? 'bg-oak-800 text-white' : 'text-oak-700 hover:text-oak-900'
        }`}
      >
        ESPAÑOL
      </button>
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`px-2 py-1 rounded-full transition-colors ${
          lang === 'en' ? 'bg-oak-800 text-white' : 'text-oak-700 hover:text-oak-900'
        }`}
      >
        ENGLISH
      </button>
    </div>
  )
}

function Shell({ children, tab, setTab, isOwner, perms, lang, setLang, business }) {
  const items = NAV.filter((n) => canAccess(n.need, { isOwner, perms }))
  const logoSrc = business?.logo_url || '/logo-store.png'
  const brandName = business?.business_name || 'Beds & Sofas'
  return (
    <div className="min-h-screen bg-[#F4F1EC] text-oak-900 flex flex-col md:flex-row">
      <aside className="md:w-64 bg-white border-b md:border-b-0 md:border-r border-oak-100 md:min-h-screen md:flex md:flex-col shrink-0">
        <div className="h-14 px-3.5 flex items-center justify-between gap-2 border-b border-oak-100">
          <div className="flex items-center gap-2 min-w-0">
            <img src={logoSrc} alt={brandName} className="h-8 w-8 rounded-lg object-cover shrink-0 border border-oak-100" />
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">{brandName}</p>
              <p className="text-[10px] text-oak-500 uppercase tracking-wide">
                {isOwner ? (lang === 'es' ? 'Propietario' : 'Owner') : lang === 'es' ? 'Equipo' : 'Staff'}
              </p>
            </div>
          </div>
          <div className="md:hidden">
            <AdminLangSwitch lang={lang} setLang={setLang} />
          </div>
        </div>
        <div className="hidden md:flex justify-center px-3 py-2 border-b border-oak-50">
          <AdminLangSwitch lang={lang} setLang={setLang} />
        </div>

        <nav className="p-2 flex md:flex-col gap-1 overflow-x-auto">
          {items.map((n) => {
            const Icon = n.icon
            const active = tab === n.id
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => setTab(n.id)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium min-h-[44px] whitespace-nowrap shrink-0 transition ${
                  active ? 'bg-oak-800 text-white' : 'text-oak-700 hover:bg-oak-50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {lang === 'es' ? n.labelEs : n.label}
              </button>
            )
          })}
        </nav>

        <div className="hidden md:flex items-center justify-between p-3 mt-auto border-t border-oak-100">
          <Link to="/" className="flex items-center gap-2 text-xs font-medium text-oak-600 hover:text-oak-900 px-2 py-2">
            <Store className="w-4 h-4" />
            {lang === 'es' ? 'Ver tienda' : 'View store'}
          </Link>
          {hasClerk && <UserButton />}
        </div>
      </aside>

      <div className="flex-1 min-w-0">
        <header className="h-14 bg-white/95 backdrop-blur border-b border-oak-100 px-4 flex items-center justify-between md:hidden">
          <Link to="/" className="text-xs font-medium text-oak-600 flex items-center gap-1.5">
            <Store className="w-4 h-4" />
            {lang === 'es' ? 'Tienda' : 'Store'}
          </Link>
          {hasClerk && <UserButton />}
        </header>
        <main className="p-4 sm:p-6 max-w-6xl mx-auto">{children}</main>
      </div>
    </div>
  )
}

function StatCard({ label, value, tone = 'default' }) {
  const tones = {
    default: 'bg-white border-oak-100',
    warn: 'bg-amber-50 border-amber-200',
    danger: 'bg-red-50 border-red-200',
    ok: 'bg-emerald-50 border-emerald-200',
  }
  return (
    <div className={`rounded-2xl border shadow-card p-4 ${tones[tone] || tones.default}`}>
      <p className="text-xs font-medium text-oak-500 mb-1">{label}</p>
      <p className="font-display text-2xl font-semibold text-oak-900 tabular-nums">{value}</p>
    </div>
  )
}

function Overview({ lang, isOwner, perms }) {
  const [stats, setStats] = useState(null)
  const [activity, setActivity] = useState([])
  const [err, setErr] = useState('')

  const load = useCallback(async () => {
    try {
      setErr('')
      const [s, a] = await Promise.all([fetchDashboardStats(), fetchRecentActivity(15)])
      setStats(s)
      setActivity(a)
    } catch (e) {
      setErr(formatSupabaseError(e))
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  if (err) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        <p>{err}</p>
        <button type="button" onClick={load} className="btn-secondary mt-3 text-xs">
          {lang === 'es' ? 'Reintentar' : 'Retry'}
        </button>
      </div>
    )
  }

  if (!stats) {
    return <p className="text-oak-500 text-sm">{lang === 'es' ? 'Cargando panel…' : 'Loading dashboard…'}</p>
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold">
            {lang === 'es' ? 'Resumen del negocio' : 'Business overview'}
          </h1>
          <p className="text-sm text-oak-500 mt-0.5">
            {lang === 'es' ? 'Pedidos, catálogo y stock en tiempo real.' : 'Orders, catalog and stock at a glance.'}
          </p>
        </div>
        <button type="button" onClick={load} className="btn-secondary text-sm">
          <RefreshCw className="w-4 h-4" />
          {lang === 'es' ? 'Actualizar' : 'Refresh'}
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {(isOwner || perms?.orders) && (
          <>
            <StatCard label={lang === 'es' ? 'Pedidos totales' : 'Total orders'} value={stats.totalOrders} />
            <StatCard
              label={lang === 'es' ? 'Pendientes' : 'Pending'}
              value={stats.pendingOrders}
              tone={stats.pendingOrders ? 'warn' : 'default'}
            />
            <StatCard label={lang === 'es' ? 'Completados' : 'Completed'} value={stats.completedOrders} tone="ok" />
            <StatCard
              label={lang === 'es' ? 'Ingresos (completados)' : 'Revenue (completed)'}
              value={formatPrice(stats.revenueCents / 100)}
            />
          </>
        )}
        {(isOwner || perms?.products || perms?.inventory) && (
          <>
            <StatCard label={lang === 'es' ? 'Productos activos' : 'Active products'} value={stats.totalProducts} />
            <StatCard label={lang === 'es' ? 'Publicados' : 'Published'} value={stats.publishedProducts} />
            <StatCard
              label={lang === 'es' ? 'Stock bajo (<3)' : 'Low stock (<3)'}
              value={stats.lowStock}
              tone={stats.lowStock ? 'warn' : 'default'}
            />
            <StatCard
              label={lang === 'es' ? 'Agotados' : 'Out of stock'}
              value={stats.outOfStock}
              tone={stats.outOfStock ? 'danger' : 'default'}
            />
          </>
        )}
      </div>

      {(((isOwner || perms?.orders) && stats.pendingOrders > 0) ||
        ((isOwner || perms?.products || perms?.inventory) && (stats.lowStock > 0 || stats.outOfStock > 0))) && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-sm text-amber-900">
            <p className="font-semibold mb-1">{lang === 'es' ? 'Requiere atención' : 'Needs attention'}</p>
            <ul className="list-disc pl-4 space-y-0.5">
              {(isOwner || perms?.orders) && stats.pendingOrders > 0 && (
                <li>
                  {stats.pendingOrders} {lang === 'es' ? 'pedidos pendientes de confirmar' : 'pending orders to confirm'}
                </li>
              )}
              {(isOwner || perms?.products || perms?.inventory) && stats.lowStock > 0 && (
                <li>
                  {stats.lowStock} {lang === 'es' ? 'productos con stock bajo' : 'low-stock products'}
                </li>
              )}
              {(isOwner || perms?.products || perms?.inventory) && stats.outOfStock > 0 && (
                <li>
                  {stats.outOfStock} {lang === 'es' ? 'productos agotados' : 'out-of-stock products'}
                </li>
              )}
            </ul>
          </div>
        </div>
      )}

      {!isOwner && (
        <div className="rounded-2xl border border-oak-100 bg-white p-4 shadow-card">
          <h2 className="font-semibold text-sm mb-2">{lang === 'es' ? 'Tu trabajo hoy' : 'Your work today'}</h2>
          <ul className="text-sm text-oak-600 space-y-1">
            {perms?.orders && (
              <li>
                • {stats.pendingOrders} {lang === 'es' ? 'pedidos pendientes' : 'pending orders'}
              </li>
            )}
            {(perms?.products || perms?.inventory) && (
              <li>
                • {stats.lowStock} {lang === 'es' ? 'stock bajo' : 'low stock'} · {stats.outOfStock}{' '}
                {lang === 'es' ? 'agotados' : 'out of stock'}
              </li>
            )}
            {!perms?.orders && !perms?.products && !perms?.inventory && !perms?.customers && !perms?.deliveries && (
              <li>
                {lang === 'es'
                  ? 'Sin módulos asignados aún — pide permisos al propietario.'
                  : 'No modules assigned yet — ask the owner for permissions.'}
              </li>
            )}
          </ul>
        </div>
      )}

      <div className="rounded-2xl border border-oak-100 bg-white p-4 shadow-card">
        <h2 className="font-semibold text-sm flex items-center gap-2 mb-3">
          <ClipboardList className="w-4 h-4 text-oak-600" />
          {lang === 'es' ? 'Actividad reciente' : 'Recent activity'}
        </h2>
        {activity.length === 0 ? (
          <p className="text-sm text-oak-400">
            {lang === 'es' ? 'Sin actividad registrada aún.' : 'No activity logged yet.'}
          </p>
        ) : (
          <ul className="divide-y divide-oak-50">
            {activity.map((a) => (
              <li key={a.id} className="text-sm flex flex-wrap justify-between gap-2 py-2">
                <span>
                  <span className="font-medium text-oak-900">{a.action}</span>
                  {a.actor_email && <span className="text-oak-400"> · {a.actor_email}</span>}
                </span>
                <span className="text-xs text-oak-400 tabular-nums shrink-0">
                  {new Date(a.created_at).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function emptyProductForm(defaultCatId = '') {
  return {
    name: '',
    nameEs: '',
    categoryId: defaultCatId,
    price: '',
    compareAt: '',
    stock: '5',
    sku: '',
    colors: '',
    sizes: '',
    materials: '',
    dimensions: '',
    description: '',
    descriptionEs: '',
    images: [],
    featured: false,
    published: true,
  }
}

function ProductsPanel({ lang, user, canEditFull, refreshStore }) {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [q, setQ] = useState('')
  const [statusFilter, setStatusFilter] = useState('active')
  const [editing, setEditing] = useState(null)
  const [originalImages, setOriginalImages] = useState([])
  const [urlDraft, setUrlDraft] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [stockDrafts, setStockDrafts] = useState({})
  const [showCats, setShowCats] = useState(false)
  const [catDraft, setCatDraft] = useState({ nameEs: '', nameEn: '' })
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [form, setForm] = useState(() => emptyProductForm())

  const actorEmail = user?.primaryEmailAddress?.emailAddress || user?.emailAddresses?.[0]?.emailAddress || null

  const load = useCallback(async () => {
    setLoading(true)
    setErr('')
    try {
      const [prods, cats] = await Promise.all([
        fetchAllProductsAdmin(),
        fetchCategories().catch(() => []),
      ])
      setProducts(prods)
      setCategories(cats.length ? cats : DEFAULT_CATEGORIES.map((c) => ({ ...c, id: '' })))
    } catch (e) {
      setErr(formatSupabaseError(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const catLabel = (catId, slug) => {
    const c = categories.find((x) => (catId && x.id === catId) || x.slug === slug)
    if (!c) return slug || '—'
    return lang === 'es' ? c.name_es : c.name_en
  }

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (statusFilter === 'active' && p.archived) return false
      if (statusFilter === 'published' && (p.archived || !p.published)) return false
      if (statusFilter === 'draft' && (p.archived || p.published)) return false
      if (statusFilter === 'low' && (p.archived || (p.stock || 0) >= 3)) return false
      if (statusFilter === 'archived' && !p.archived) return false
      if (!q.trim()) return true
      const s = q.toLowerCase()
      return [p.name, p.nameEs, p.sku, p.category, ...(p.colors || []), ...(p.sizes || [])]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(s)
    })
  }, [products, q, statusFilter])

  const startNew = () => {
    setErr('')
    setMsg('')
    setEditing('new')
    setOriginalImages([])
    setUrlDraft('')
    setForm(emptyProductForm(categories[0]?.id || ''))
  }

  const startEdit = (p) => {
    setErr('')
    setMsg('')
    setEditing(p.id)
    const imgs = Array.isArray(p.images) ? [...p.images] : []
    setOriginalImages(imgs)
    setUrlDraft('')
    setForm({
      name: p.name || '',
      nameEs: p.nameEs || '',
      categoryId: p.categoryId || categories[0]?.id || '',
      price: String(p.price ?? ''),
      compareAt: p.compareAt != null ? String(p.compareAt) : '',
      stock: String(p.physicalStock ?? p.stock ?? 0),
      sku: p.sku || '',
      colors: (p.colors || []).join(', '),
      sizes: (p.sizes || []).join(', '),
      materials: p.materials || '',
      dimensions: p.dimensions || '',
      description: p.description || '',
      descriptionEs: p.descriptionEs || '',
      images: imgs,
      featured: !!p.featured,
      published: p.published !== false,
    })
  }

  const moveImage = (idx, dir) => {
    const target = idx + dir
    if (target < 0 || target >= form.images.length) return
    const next = [...form.images]
    const [item] = next.splice(idx, 1)
    next.splice(target, 0, item)
    setForm((prev) => ({ ...prev, images: next }))
  }

  const replaceImageAt = async (idx, file) => {
    if (!file) return
    setUploading(true)
    setErr('')
    try {
      const { urls, errors } = await uploadProductImages([file], editing === 'new' ? 'new' : editing)
      if (errors.length) throw new Error(errors[0].error)
      if (urls[0]) {
        const next = [...form.images]
        next[idx] = urls[0]
        setForm((prev) => ({ ...prev, images: next }))
      }
    } catch (ex) {
      setErr(ex.message)
    } finally {
      setUploading(false)
    }
  }

  const removeImageAt = (idx) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, j) => j !== idx),
    }))
  }

  const addImageUrl = () => {
    const clean = urlDraft.trim()
    if (!clean) return
    setForm((prev) => ({ ...prev, images: [...prev.images, clean] }))
    setUrlDraft('')
  }

  const save = async (e) => {
    e.preventDefault()
    if (!canEditFull) return
    setMsg('')
    setErr('')

    if (!form.nameEs.trim() && !form.name.trim()) {
      setErr(lang === 'es' ? 'Introduce al menos un nombre de producto' : 'Please enter a product name')
      return
    }
    const priceNum = Number(form.price)
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setErr(lang === 'es' ? 'Precio inválido' : 'Invalid price')
      return
    }

    const compareNum = form.compareAt !== '' ? Number(form.compareAt) : null
    if (compareNum != null && (!Number.isFinite(compareNum) || compareNum < 0)) {
      setErr(lang === 'es' ? 'Precio anterior inválido' : 'Invalid compare-at price')
      return
    }

    const payload = {
      name: (form.name || form.nameEs).trim(),
      nameEs: (form.nameEs || form.name).trim(),
      categoryId: form.categoryId || null,
      price: priceNum,
      compareAt: compareNum,
      stock: Math.max(0, parseInt(form.stock, 10) || 0),
      sku: form.sku.trim(),
      colors: form.colors.split(',').map((c) => c.trim()).filter(Boolean),
      sizes: form.sizes.split(',').map((s) => s.trim()).filter(Boolean),
      materials: form.materials.trim(),
      dimensions: form.dimensions.trim(),
      description: form.description.trim(),
      descriptionEs: form.descriptionEs.trim(),
      images: form.images,
      featured: form.featured,
      published: form.published,
      createdBy: user?.id || null,
    }

    setSaving(true)
    try {
      if (editing === 'new') {
        const row = await createProduct(payload)
        await logActivity({
          actorId: user?.id,
          actorEmail,
          action: 'product.created',
          entityType: 'product',
          entityId: row?.id,
        })
        setMsg(lang === 'es' ? 'Producto creado' : 'Product created')
      } else {
        await updateProduct(editing, payload)
        // Best-effort cleanup of removed bucket files that are no longer referenced
        const removed = originalImages.filter((url) => !form.images.includes(url))
        await Promise.allSettled(removed.map((url) => removeUnusedStorageImage(url)))
        await logActivity({
          actorId: user?.id,
          actorEmail,
          action: 'product.updated',
          entityType: 'product',
          entityId: editing,
        })
        setMsg(lang === 'es' ? 'Producto actualizado' : 'Product updated')
      }
      setEditing(null)
      await load()
      refreshStore?.()
    } catch (ex) {
      setErr(formatSupabaseError(ex, lang === 'es' ? 'No se pudo guardar' : 'Save failed', lang))
    } finally {
      setSaving(false)
    }
  }

  const applyStock = async (p, nextStock) => {
    setErr('')
    setMsg('')
    try {
      const clean = Math.max(0, parseInt(nextStock, 10) || 0)
      await updateProductStock(p.id, clean)
      await logActivity({
        actorId: user?.id,
        actorEmail,
        action: 'product.stock_updated',
        entityType: 'product',
        entityId: p.id,
        meta: { stock: clean },
      })
      setStockDrafts((prev) => {
        const next = { ...prev }
        delete next[p.id]
        return next
      })
      setMsg(`${p.nameEs || p.name}: stock → ${clean}`)
      await load()
      refreshStore?.()
    } catch (ex) {
      setErr(formatSupabaseError(ex, 'Database error', lang))
    }
  }

  const toggleArchive = async (p) => {
    setErr('')
    try {
      if (p.archived) {
        await restoreProduct(p.id)
        await logActivity({ actorId: user?.id, actorEmail, action: 'product.restored', entityType: 'product', entityId: p.id })
        setMsg(lang === 'es' ? 'Producto restaurado (en borrador)' : 'Product restored (as draft)')
      } else {
        await archiveProduct(p.id)
        await logActivity({ actorId: user?.id, actorEmail, action: 'product.archived', entityType: 'product', entityId: p.id })
        setMsg(lang === 'es' ? 'Producto archivado' : 'Product archived')
      }
      await load()
      refreshStore?.()
    } catch (ex) {
      setErr(formatSupabaseError(ex, 'Database error', lang))
    }
  }

  const handleDelete = async (p) => {
    setErr('')
    try {
      const imgs = Array.isArray(p.images) ? [...p.images] : []
      await deleteProduct(p.id)
      await Promise.allSettled(imgs.map((url) => removeUnusedStorageImage(url)))
      await logActivity({ actorId: user?.id, actorEmail, action: 'product.deleted', entityType: 'product', entityId: p.id })
      setConfirmDeleteId(null)
      setMsg(lang === 'es' ? 'Producto eliminado definitivamente' : 'Product permanently deleted')
      await load()
      refreshStore?.()
    } catch (ex) {
      setErr(formatSupabaseError(ex, 'Database error', lang))
    }
  }

  const filterTabs = [
    { id: 'active', es: 'Activos', en: 'Active' },
    { id: 'published', es: 'Publicados', en: 'Published' },
    { id: 'draft', es: 'Borradores', en: 'Drafts' },
    { id: 'low', es: 'Stock bajo', en: 'Low stock' },
    { id: 'archived', es: 'Archivados', en: 'Archived' },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[180px]">
          <h1 className="font-display text-2xl font-semibold">
            {lang === 'es' ? 'Productos e inventario' : 'Products & Inventory'}
          </h1>
          {!canEditFull && (
            <p className="text-xs text-oak-500 mt-0.5">
              {lang === 'es'
                ? 'Modo inventario: puedes actualizar stock o marcar agotado. Para editar o eliminar productos, pide el permiso Productos al propietario.'
                : 'Inventory mode: you can update stock or mark out of stock. Ask the owner for Products permission to edit or delete items.'}
            </p>
          )}
        </div>
        {canEditFull && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setShowCats((v) => !v)} className="btn-secondary text-sm">
              {lang === 'es' ? 'Categorías' : 'Categories'}
            </button>
            <button type="button" onClick={startNew} className="btn-primary text-sm">
              <Plus className="w-4 h-4" />
              {lang === 'es' ? 'Añadir producto' : 'Add product'}
            </button>
          </div>
        )}
      </div>

      {showCats && canEditFull && (
        <div className="rounded-2xl border border-oak-200 bg-white p-4 shadow-card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-sm">{lang === 'es' ? 'Gestionar categorías' : 'Manage categories'}</h2>
            <button type="button" onClick={() => setShowCats(false)} className="p-1 text-oak-500"><X className="w-4 h-4" /></button>
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <span key={c.id || c.slug} className="inline-flex items-center gap-1.5 rounded-full border border-oak-200 bg-linen-50 px-3 py-1 text-xs">
                <span>{lang === 'es' ? c.name_es : c.name_en}</span>
                {c.id && (
                  <button
                    type="button"
                    className="text-red-600 hover:text-red-800 ml-0.5"
                    onClick={async () => {
                      setErr('')
                      try {
                        await deleteCategory(c.id)
                        await load()
                        refreshStore?.()
                      } catch (ex) {
                        setErr(formatSupabaseError(ex))
                      }
                    }}
                    title={lang === 'es' ? 'Eliminar categoría' : 'Delete category'}
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </span>
            ))}
          </div>
          <form
            className="flex flex-wrap gap-2"
            onSubmit={async (e) => {
              e.preventDefault()
              if (!catDraft.nameEs.trim() && !catDraft.nameEn.trim()) return
              setErr('')
              try {
                await createCategory({
                  nameEs: catDraft.nameEs || catDraft.nameEn,
                  nameEn: catDraft.nameEn || catDraft.nameEs,
                  sortOrder: categories.length + 1,
                })
                setCatDraft({ nameEs: '', nameEn: '' })
                await load()
                refreshStore?.()
              } catch (ex) {
                setErr(formatSupabaseError(ex))
              }
            }}
          >
            <input
              className="input flex-1 min-w-[140px]"
              placeholder={lang === 'es' ? 'Nombre ES (ej. Cabeceros)' : 'Name ES'}
              value={catDraft.nameEs}
              onChange={(e) => setCatDraft({ ...catDraft, nameEs: e.target.value })}
            />
            <input
              className="input flex-1 min-w-[140px]"
              placeholder={lang === 'es' ? 'Nombre EN (ej. Headboards)' : 'Name EN'}
              value={catDraft.nameEn}
              onChange={(e) => setCatDraft({ ...catDraft, nameEn: e.target.value })}
            />
            <button type="submit" className="btn-primary text-sm">
              <Plus className="w-4 h-4" />
              {lang === 'es' ? 'Crear' : 'Add'}
            </button>
          </form>
        </div>
      )}

      {msg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-sm text-emerald-800 flex items-center justify-between">
          <span>{msg}</span>
          <button type="button" onClick={() => setMsg('')} className="p-1 text-emerald-600"><X className="w-4 h-4" /></button>
        </div>
      )}
      {err && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-800">
          {err}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-oak-400" />
          <input
            className="input pl-10"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={lang === 'es' ? 'Buscar por nombre, SKU, color…' : 'Search by name, SKU, colour…'}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {filterTabs.map((ft) => (
            <button
              key={ft.id}
              type="button"
              onClick={() => setStatusFilter(ft.id)}
              className={`px-3 py-2 rounded-xl text-xs font-medium min-h-[40px] border transition ${
                statusFilter === ft.id
                  ? 'bg-oak-800 text-white border-oak-800'
                  : 'bg-white text-oak-700 border-oak-200 hover:bg-oak-50'
              }`}
            >
              {lang === 'es' ? ft.es : ft.en}
            </button>
          ))}
        </div>
      </div>

      {editing && canEditFull && (
        <form onSubmit={save} className="rounded-2xl border border-oak-200 bg-white p-5 space-y-4 shadow-card">
          <div className="flex items-center justify-between border-b border-oak-100 pb-3">
            <h2 className="font-display text-lg font-semibold">
              {editing === 'new'
                ? lang === 'es' ? 'Nuevo producto' : 'New product'
                : lang === 'es' ? 'Editar producto' : 'Edit product'}
            </h2>
            <button type="button" onClick={() => setEditing(null)} className="p-1.5 rounded-lg hover:bg-oak-50">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="label">{lang === 'es' ? 'Nombre (Español)' : 'Name (Spanish)'} *</label>
              <input
                className="input"
                required
                placeholder="Cama Canapé Roble 150"
                value={form.nameEs}
                onChange={(e) => setForm({ ...form, nameEs: e.target.value })}
              />
            </div>
            <div>
              <label className="label">{lang === 'es' ? 'Nombre (Inglés)' : 'Name (English)'}</label>
              <input
                className="input"
                placeholder="Oak Storage Bed 150"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div>
              <label className="label">{lang === 'es' ? 'Categoría' : 'Category'}</label>
              <select
                className="input"
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              >
                <option value="">{lang === 'es' ? 'Sin categoría' : 'No category'}</option>
                {categories.map((c) => (
                  <option key={c.id || c.slug} value={c.id}>
                    {lang === 'es' ? c.name_es : c.name_en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">SKU</label>
              <input
                className="input"
                placeholder="BS-CAMA-150"
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
              />
            </div>

            <div>
              <label className="label">{lang === 'es' ? 'Precio (€)' : 'Price (€)'} *</label>
              <input
                className="input tabular-nums"
                required
                type="number"
                step="0.01"
                min="0"
                placeholder="890"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>
            <div>
              <label className="label">{lang === 'es' ? 'Precio anterior (€ opcional)' : 'Compare-at price (€ optional)'}</label>
              <input
                className="input tabular-nums"
                type="number"
                step="0.01"
                min="0"
                placeholder="1050"
                value={form.compareAt}
                onChange={(e) => setForm({ ...form, compareAt: e.target.value })}
              />
            </div>

            <div>
              <label className="label">{lang === 'es' ? 'Stock disponible' : 'Stock'}</label>
              <input
                className="input tabular-nums"
                type="number"
                min="0"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
              />
            </div>
            <div>
              <label className="label">{lang === 'es' ? 'Dimensiones' : 'Dimensions'}</label>
              <input
                className="input"
                placeholder="200 × 150 × 40 cm"
                value={form.dimensions}
                onChange={(e) => setForm({ ...form, dimensions: e.target.value })}
              />
            </div>

            <div>
              <label className="label">{lang === 'es' ? 'Colores (separados por comas)' : 'Colours (comma-separated)'}</label>
              <input
                className="input"
                placeholder="Roble, Arena, Grafito"
                value={form.colors}
                onChange={(e) => setForm({ ...form, colors: e.target.value })}
              />
            </div>
            <div>
              <label className="label">{lang === 'es' ? 'Medidas / Tallas (comas)' : 'Sizes (comma-separated)'}</label>
              <input
                className="input"
                placeholder="135x190, 150x190, 180x200"
                value={form.sizes}
                onChange={(e) => setForm({ ...form, sizes: e.target.value })}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="label">{lang === 'es' ? 'Materiales' : 'Materials'}</label>
              <input
                className="input"
                placeholder="Madera maciza de roble, tejido antimanchas"
                value={form.materials}
                onChange={(e) => setForm({ ...form, materials: e.target.value })}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="label">{lang === 'es' ? 'Descripción (Español)' : 'Description (Spanish)'}</label>
              <textarea
                className="input min-h-[80px]"
                value={form.descriptionEs}
                onChange={(e) => setForm({ ...form, descriptionEs: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label">{lang === 'es' ? 'Descripción (Inglés)' : 'Description (English)'}</label>
              <textarea
                className="input min-h-[80px]"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div className="sm:col-span-2 space-y-3">
              <label className="label">
                {lang === 'es'
                  ? 'Galería de fotos (la primera es la portada)'
                  : 'Photo gallery (first photo is the cover)'}
              </label>

              <label className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-oak-200 bg-oak-50/60 px-4 py-5 cursor-pointer hover:border-oak-400">
                <Upload className="w-5 h-5 text-oak-600" />
                <span className="text-sm font-medium text-oak-800">
                  {uploading
                    ? lang === 'es' ? 'Subiendo imágenes…' : 'Uploading images…'
                    : lang === 'es' ? 'Subir fotos desde tu dispositivo' : 'Upload photos from your device'}
                </span>
                <span className="text-xs text-oak-500">JPG, PNG, WebP · Máx 5 MB</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={uploading}
                  className="hidden"
                  onChange={async (e) => {
                    const files = e.target.files
                    if (!files?.length) return
                    setErr('')
                    setUploading(true)
                    try {
                      const { urls, errors } = await uploadProductImages(files, editing === 'new' ? 'new' : editing)
                      setForm((prev) => ({ ...prev, images: [...prev.images, ...urls] }))
                      if (errors.length) setErr(errors.map((x) => `${x.name}: ${x.error}`).join('; '))
                    } catch (ex) {
                      setErr(formatSupabaseError(ex))
                    } finally {
                      setUploading(false)
                      e.target.value = ''
                    }
                  }}
                />
              </label>

              <div className="flex gap-2">
                <input
                  type="url"
                  className="input flex-1"
                  value={urlDraft}
                  onChange={(e) => setUrlDraft(e.target.value)}
                  placeholder={lang === 'es' ? 'O pega una URL de imagen https://…' : 'Or paste an image URL https://…'}
                />
                <button type="button" onClick={addImageUrl} className="btn-secondary text-sm">
                  {lang === 'es' ? 'Añadir URL' : 'Add URL'}
                </button>
              </div>

              {form.images.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {form.images.map((url, idx) => (
                    <div key={`${url}-${idx}`} className="rounded-xl border border-oak-200 bg-linen-50 overflow-hidden">
                      <div className="relative aspect-[4/3] bg-oak-50">
                        <AdminThumb src={url} alt={`Foto ${idx + 1}`} />
                        {idx === 0 && (
                          <span className="absolute top-1.5 left-1.5 bg-oak-900/85 text-white text-[10px] font-medium px-2 py-0.5 rounded-full">
                            {lang === 'es' ? 'Portada' : 'Cover'}
                          </span>
                        )}
                      </div>
                      <div className="p-1.5 flex items-center justify-between gap-1 bg-white border-t border-oak-100">
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveImage(idx, -1)}
                            className="p-1 rounded hover:bg-oak-50 disabled:opacity-30"
                            title={lang === 'es' ? 'Mover a la izquierda' : 'Move left'}
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === form.images.length - 1}
                            onClick={() => moveImage(idx, 1)}
                            className="p-1 rounded hover:bg-oak-50 disabled:opacity-30"
                            title={lang === 'es' ? 'Mover a la derecha' : 'Move right'}
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <label className="text-[11px] font-medium text-oak-700 hover:text-oak-900 cursor-pointer px-1.5 py-0.5 rounded hover:bg-oak-50">
                          {lang === 'es' ? 'Cambiar' : 'Replace'}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0]
                              replaceImageAt(idx, file)
                              e.target.value = ''
                            }}
                          />
                        </label>

                        <button
                          type="button"
                          onClick={() => removeImageAt(idx)}
                          className="p-1 rounded text-red-600 hover:bg-red-50"
                          title={lang === 'es' ? 'Quitar imagen' : 'Remove image'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-1 text-sm">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
              />
              {lang === 'es' ? 'Publicado en tienda' : 'Published in store'}
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
              />
              {lang === 'es' ? 'Destacado en portada' : 'Featured on homepage'}
            </label>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <button type="submit" disabled={saving || uploading} className="btn-primary text-sm">
              <Check className="w-4 h-4" />
              {saving
                ? lang === 'es' ? 'Guardando…' : 'Saving…'
                : lang === 'es' ? 'Guardar producto' : 'Save product'}
            </button>
            <button type="button" className="btn-secondary text-sm" onClick={() => setEditing(null)}>
              {lang === 'es' ? 'Cancelar' : 'Cancel'}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2.5">
        {loading && <p className="text-sm text-oak-400">{lang === 'es' ? 'Cargando catálogo…' : 'Loading catalog…'}</p>}

        {filtered.map((p) => {
          const physStock = p.physicalStock ?? p.stock ?? 0
          const resStock = p.reservedStock ?? 0
          const draftVal = stockDrafts[p.id] !== undefined ? stockDrafts[p.id] : physStock
          const isLow = p.stock > 0 && p.stock < 3
          return (
            <div
              key={p.id}
              className="rounded-2xl border border-oak-100 bg-white p-3.5 flex flex-wrap items-center gap-3.5 shadow-card"
            >
              <div className="w-14 h-14 rounded-xl bg-oak-50 overflow-hidden shrink-0 border border-oak-100">
                <AdminThumb src={p.images?.[0]} alt={p.nameEs || p.name} />
              </div>

              <div className="flex-1 min-w-[180px]">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-sm text-oak-900">{lang === 'es' ? p.nameEs || p.name : p.name || p.nameEs}</p>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-oak-100 text-oak-700">
                    {catLabel(p.categoryId, p.category)}
                  </span>
                  {p.archived ? (
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-stone-200 text-stone-700">
                      {lang === 'es' ? 'Archivado' : 'Archived'}
                    </span>
                  ) : p.published ? (
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      {lang === 'es' ? 'Publicado' : 'Live'}
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                      {lang === 'es' ? 'Borrador' : 'Draft'}
                    </span>
                  )}
                </div>
                <p className="text-xs text-oak-500 mt-1 tabular-nums">
                  {formatPrice(p.price)}
                  {p.compareAt && p.compareAt > p.price && (
                    <span className="line-through ml-1.5 text-oak-400">{formatPrice(p.compareAt)}</span>
                  )}
                  {' · '}
                  {lang === 'es' ? 'Disponible' : 'Available'}:{' '}
                  <span className={p.stock === 0 ? 'text-red-600 font-semibold' : isLow ? 'text-amber-700 font-semibold' : ''}>
                    {p.stock}
                  </span>
                  {resStock > 0 && (
                    <span className="text-amber-700 ml-1">
                      ({physStock} {lang === 'es' ? 'físico' : 'physical'} · {resStock} {lang === 'es' ? 'reservado' : 'reserved'})
                    </span>
                  )}
                  {p.sku ? ` · SKU ${p.sku}` : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="0"
                    aria-label={lang === 'es' ? 'Stock físico' : 'Physical stock'}
                    className="w-20 input py-1.5 tabular-nums text-center"
                    value={draftVal}
                    onChange={(e) => setStockDrafts({ ...stockDrafts, [p.id]: e.target.value })}
                  />
                  {String(draftVal) !== String(physStock) && (
                    <button
                      type="button"
                      onClick={() => applyStock(p, draftVal)}
                      className="btn-primary text-xs px-3 py-1.5 min-h-[38px]"
                    >
                      OK
                    </button>
                  )}
                </div>

                {physStock > 0 && (
                  <button
                    type="button"
                    onClick={() => applyStock(p, 0)}
                    className="btn-secondary text-xs px-3 py-1.5 min-h-[38px]"
                  >
                    {lang === 'es' ? 'Agotado' : 'Set 0'}
                  </button>
                )}

                {canEditFull && (
                  <>
                    <button
                      type="button"
                      className="p-2.5 rounded-xl border border-oak-200 hover:bg-oak-50"
                      onClick={() => startEdit(p)}
                      title={lang === 'es' ? 'Editar' : 'Edit'}
                    >
                      <Pencil className="w-4 h-4 text-oak-700" />
                    </button>

                    <button
                      type="button"
                      className="p-2.5 rounded-xl border border-oak-200 hover:bg-oak-50"
                      onClick={() => toggleArchive(p)}
                      title={p.archived ? (lang === 'es' ? 'Restaurar' : 'Restore') : lang === 'es' ? 'Archivar' : 'Archive'}
                    >
                      {p.archived ? <RotateCcw className="w-4 h-4 text-oak-700" /> : <Archive className="w-4 h-4 text-oak-700" />}
                    </button>

                    {confirmDeleteId === p.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDelete(p)}
                          className="px-2.5 py-2 rounded-xl bg-red-600 text-white text-xs font-medium hover:bg-red-700"
                        >
                          {lang === 'es' ? 'Confirmar' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-2 rounded-xl border border-oak-200 text-xs"
                        >
                          {lang === 'es' ? 'No' : 'No'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="p-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50"
                        onClick={() => setConfirmDeleteId(p.id)}
                        title={lang === 'es' ? 'Eliminar definitivamente' : 'Delete permanently'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          )
        })}

        {!loading && !filtered.length && (
          <div className="rounded-2xl border border-oak-100 bg-white p-10 text-center text-sm text-oak-500">
            {lang === 'es'
              ? 'No hay productos en esta vista.'
              : 'No products in this view.'}
          </div>
        )}
      </div>
    </div>
  )
}

function OrdersPanel({ lang, user, refreshStore }) {
  const [orders, setOrders] = useState([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [err, setErr] = useState('')
  const [msg, setMsg] = useState('')
  const [loading, setLoading] = useState(true)
  const [releasing, setReleasing] = useState(false)

  const actorEmail = user?.primaryEmailAddress?.emailAddress || user?.emailAddresses?.[0]?.emailAddress || null

  const load = useCallback(async () => {
    setLoading(true)
    setErr('')
    try {
      setOrders(await fetchOrders())
    } catch (e) {
      setErr(formatSupabaseError(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const filtered = useMemo(
    () => (statusFilter === 'all' ? orders : orders.filter((o) => o.status === statusFilter)),
    [orders, statusFilter]
  )

  const setStatus = async (order, status) => {
    setErr('')
    setMsg('')
    try {
      await updateOrderStatus(order.id, status)
      await logActivity({
        actorId: user?.id,
        actorEmail,
        action: 'order.status_updated',
        entityType: 'order',
        entityId: order.id,
        meta: { order_number: order.order_number, status },
      })
      await load()
      refreshStore?.()
    } catch (e) {
      setErr(formatSupabaseError(e))
    }
  }

  const handleReleaseExpired = async () => {
    setErr('')
    setMsg('')
    setReleasing(true)
    try {
      const count = await releaseExpiredReservations()
      setMsg(
        lang === 'es'
          ? count > 0
            ? `Se han liberado ${count} reservas caducadas.`
            : 'No hay reservas caducadas pendientes.'
          : count > 0
            ? `Released ${count} expired reservation(s).`
            : 'No expired pending reservations found.'
      )
      await load()
      refreshStore?.()
    } catch (e) {
      setErr(formatSupabaseError(e))
    } finally {
      setReleasing(false)
    }
  }

  const stockStateBadge = (o) => {
    if (!o.stock_state || o.stock_state === 'none') return null
    if (o.stock_state === 'reserved') {
      return (
        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900">
          {lang === 'es' ? 'Reserva temporal' : 'Stock reserved'}
        </span>
      )
    }
    if (o.stock_state === 'committed') {
      return (
        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900">
          {lang === 'es' ? 'Stock descontado' : 'Stock committed'}
        </span>
      )
    }
    return (
      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-stone-100 border border-stone-200 text-stone-700">
        {lang === 'es' ? 'Reserva liberada' : 'Stock released'}
      </span>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <h1 className="font-display text-2xl font-semibold flex-1">
          {lang === 'es' ? 'Pedidos' : 'Orders'}
        </h1>
        <button
          type="button"
          onClick={handleReleaseExpired}
          disabled={releasing}
          className="btn-secondary text-xs sm:text-sm"
        >
          <Clock className="w-4 h-4" />
          {releasing
            ? lang === 'es'
              ? 'Liberando…'
              : 'Releasing…'
            : lang === 'es'
              ? 'Liberar reservas caducadas'
              : 'Release expired holds'}
        </button>
        <button type="button" onClick={load} className="btn-secondary text-xs sm:text-sm">
          <RefreshCw className="w-4 h-4" />
          {lang === 'es' ? 'Actualizar' : 'Refresh'}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
            statusFilter === 'all' ? 'bg-oak-800 text-white border-oak-800' : 'bg-white text-oak-700 border-oak-200'
          }`}
        >
          {lang === 'es' ? 'Todos' : 'All'} ({orders.length})
        </button>
        {ORDER_STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
              statusFilter === s ? 'bg-oak-800 text-white border-oak-800' : 'bg-white text-oak-700 border-oak-200'
            }`}
          >
            {lang === 'es' ? STATUS_LABELS[s].es : STATUS_LABELS[s].en}
          </button>
        ))}
      </div>

      {msg && <p className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2">{msg}</p>}
      {err && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2">{err}</p>}
      {loading && <p className="text-sm text-oak-400">{lang === 'es' ? 'Cargando pedidos…' : 'Loading orders…'}</p>}

      <div className="space-y-3">
        {filtered.map((o) => {
          const badge = STATUS_LABELS[o.status] || { es: o.status, en: o.status, cls: 'bg-oak-100 text-oak-700' }
          return (
            <div key={o.id} className="rounded-2xl border border-oak-100 bg-white p-4 shadow-card space-y-3">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-sm text-oak-900">{o.order_number}</p>
                    <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full ${badge.cls}`}>
                      {lang === 'es' ? badge.es : badge.en}
                    </span>
                    {stockStateBadge(o)}
                  </div>
                  <p className="text-xs text-oak-600 mt-1">
                    {o.customer_name} · {o.customer_phone}
                    {o.customer_email ? ` · ${o.customer_email}` : ''}
                  </p>
                  <p className="text-xs text-oak-500 mt-0.5">{o.delivery_address}</p>
                  {o.expires_at && o.stock_state === 'reserved' && (
                    <p className="text-[11px] text-amber-800 mt-0.5 tabular-nums">
                      {lang === 'es' ? 'Reserva válida hasta:' : 'Hold expires:'}{' '}
                      {new Date(o.expires_at).toLocaleString()}
                    </p>
                  )}
                  {o.notes && <p className="text-xs text-oak-500 italic mt-0.5">“{o.notes}”</p>}
                </div>
                <div className="text-right">
                  <p className="font-display text-xl font-semibold text-oak-900 tabular-nums">
                    {formatPrice((o.total_cents || 0) / 100)}
                  </p>
                  <p className="text-xs text-oak-400 tabular-nums mt-0.5">
                    {new Date(o.created_at).toLocaleString()}
                  </p>
                </div>
              </div>

              <ul className="text-xs text-oak-700 bg-linen-50 rounded-xl p-3 space-y-1">
                {(o.order_items || []).map((it) => {
                  const opts = [it.color, it.size].filter(Boolean).join(' · ')
                  return (
                    <li key={it.id} className="flex justify-between gap-2">
                      <span>
                        {it.product_name} ×{it.quantity}
                        {opts ? ` (${opts})` : ''}
                      </span>
                      <span className="font-medium tabular-nums">{formatPrice((it.line_total_cents || 0) / 100)}</span>
                    </li>
                  )
                })}
              </ul>

              <div className="flex flex-wrap gap-3 items-center pt-1">
                <select
                  className="input py-1.5 text-sm w-auto"
                  value={o.status}
                  onChange={(e) => setStatus(o, e.target.value)}
                >
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {lang === 'es' ? STATUS_LABELS[s].es : STATUS_LABELS[s].en}
                    </option>
                  ))}
                </select>
                <a
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-oak-700 hover:text-oak-900 underline"
                  href={`https://wa.me/${String(o.customer_phone || '').replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Phone className="w-3.5 h-3.5" />
                  WhatsApp
                </a>
              </div>
            </div>
          )
        })}

        {!loading && !filtered.length && (
          <div className="rounded-2xl border border-oak-100 bg-white p-10 text-center text-sm text-oak-500">
            {lang === 'es' ? 'Aún no hay pedidos en esta vista.' : 'No orders in this view yet.'}
          </div>
        )}
      </div>
    </div>
  )
}

const QUOTE_STATUSES = ['new', 'draft', 'contacted', 'quoted', 'accepted', 'rejected', 'closed']

const QUOTE_STATUS_LABELS = {
  new: { es: 'Nuevo', en: 'New', cls: 'bg-amber-100 text-amber-900' },
  draft: { es: 'Borrador', en: 'Draft', cls: 'bg-stone-100 text-stone-800' },
  contacted: { es: 'Contactado', en: 'Contacted', cls: 'bg-sky-100 text-sky-900' },
  quoted: { es: 'Presupuestado', en: 'Quoted', cls: 'bg-indigo-100 text-indigo-900' },
  accepted: { es: 'Aceptado', en: 'Accepted', cls: 'bg-emerald-100 text-emerald-900' },
  rejected: { es: 'Rechazado', en: 'Rejected', cls: 'bg-red-100 text-red-800' },
  closed: { es: 'Cerrado', en: 'Closed', cls: 'bg-oak-100 text-oak-700' },
}

function QuotationsPanel({ lang, user }) {
  const [quotes, setQuotes] = useState([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [notesDrafts, setNotesDrafts] = useState({})
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const [msg, setMsg] = useState('')

  const actorEmail = user?.primaryEmailAddress?.emailAddress || user?.emailAddresses?.[0]?.emailAddress || null

  const langRef = useRef(lang)
  langRef.current = lang

  const load = useCallback(async () => {
    setLoading(true)
    setErr('')
    try {
      setQuotes(await fetchQuotations())
    } catch (e) {
      setErr(formatSupabaseError(e, 'Database error', langRef.current))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const filtered = useMemo(
    () => (statusFilter === 'all' ? quotes : quotes.filter((q) => (q.status || 'new') === statusFilter)),
    [quotes, statusFilter]
  )

  const saveQuote = async (q, patch) => {
    setErr('')
    setMsg('')
    try {
      await updateQuotation(q.id, patch)
      await logActivity({
        actorId: user?.id,
        actorEmail,
        action: 'quotation.updated',
        entityType: 'quotation',
        entityId: q.id,
        meta: { status: patch.status || q.status },
      })
      setMsg(lang === 'es' ? 'Presupuesto actualizado' : 'Quotation updated')
      await load()
    } catch (e) {
      setErr(formatSupabaseError(e, 'Database error', lang))
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h1 className="font-display text-2xl font-semibold">
            {lang === 'es' ? 'Solicitudes de presupuesto' : 'Quotation requests'}
          </h1>
          <p className="text-xs text-oak-500 mt-0.5">
            {lang === 'es'
              ? 'Consultas de medidas especiales, tapizados y presupuestos enviadas desde las fichas de producto.'
              : 'Custom size, upholstery and pricing quote requests submitted from product pages.'}
          </p>
        </div>
        <button type="button" onClick={load} className="btn-secondary text-xs sm:text-sm">
          <RefreshCw className="w-4 h-4" />
          {lang === 'es' ? 'Actualizar' : 'Refresh'}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium border ${
            statusFilter === 'all' ? 'bg-oak-800 text-white border-oak-800' : 'bg-white text-oak-700 border-oak-200'
          }`}
        >
          {lang === 'es' ? 'Todos' : 'All'} ({quotes.length})
        </button>
        {QUOTE_STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium border ${
              statusFilter === s ? 'bg-oak-800 text-white border-oak-800' : 'bg-white text-oak-700 border-oak-200'
            }`}
          >
            {lang === 'es' ? QUOTE_STATUS_LABELS[s].es : QUOTE_STATUS_LABELS[s].en}
          </button>
        ))}
      </div>

      {msg && <p className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2">{msg}</p>}
      {err && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2">{err}</p>}
      {loading && <p className="text-sm text-oak-400">{lang === 'es' ? 'Cargando presupuestos…' : 'Loading quotations…'}</p>}

      <div className="space-y-3">
        {filtered.map((q) => {
          const st = q.status || 'new'
          const badge = QUOTE_STATUS_LABELS[st] || { es: st, en: st, cls: 'bg-oak-100 text-oak-700' }
          const noteDraft = notesDrafts[q.id] !== undefined ? notesDrafts[q.id] : q.internal_notes || ''
          const opts = [q.selected_color, q.selected_size].filter(Boolean).join(' · ')
          return (
            <div key={q.id} className="rounded-2xl border border-oak-100 bg-white p-4 shadow-card space-y-3">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-sm text-oak-900">
                      {q.quote_number || q.id.slice(0, 8).toUpperCase()}
                    </p>
                    <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-md ${badge.cls}`}>
                      {lang === 'es' ? badge.es : badge.en}
                    </span>
                  </div>
                  <p className="text-xs text-oak-700 font-medium mt-1">
                    {q.product_name || (lang === 'es' ? 'Consulta general' : 'General enquiry')}
                    {opts ? ` (${opts})` : ''}
                    {q.quantity ? ` ×${q.quantity}` : ''}
                  </p>
                  <p className="text-xs text-oak-600 mt-0.5">
                    {q.customer_name || '—'} · {q.customer_phone || '—'}
                    {q.customer_email ? ` · ${q.customer_email}` : ''}
                  </p>
                  {q.notes && <p className="text-xs text-oak-500 italic mt-1">“{q.notes}”</p>}
                </div>
                <div className="text-right tabular-nums">
                  {q.total_cents > 0 && (
                    <p className="font-display text-lg font-semibold text-oak-900">
                      {formatPrice(q.total_cents / 100)}
                    </p>
                  )}
                  <p className="text-xs text-oak-400 mt-0.5">
                    {new Date(q.created_at).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="grid sm:grid-cols-12 gap-2.5 items-center pt-1">
                <div className="sm:col-span-3">
                  <select
                    className="input py-1.5 text-sm"
                    value={st}
                    onChange={(e) => saveQuote(q, { status: e.target.value })}
                  >
                    {QUOTE_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {lang === 'es' ? QUOTE_STATUS_LABELS[s].es : QUOTE_STATUS_LABELS[s].en}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-6 flex gap-2">
                  <input
                    className="input py-1.5 text-xs flex-1"
                    value={noteDraft}
                    onChange={(e) => setNotesDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder={lang === 'es' ? 'Notas internas de seguimiento…' : 'Internal follow-up notes…'}
                  />
                  {noteDraft !== (q.internal_notes || '') && (
                    <button
                      type="button"
                      onClick={() => saveQuote(q, { status: st, internal_notes: noteDraft })}
                      className="btn-primary text-xs px-3 py-1.5 min-h-[38px]"
                    >
                      {lang === 'es' ? 'Guardar' : 'Save'}
                    </button>
                  )}
                </div>
                <div className="sm:col-span-3 flex sm:justify-end">
                  {q.customer_phone && (
                    <a
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-oak-700 hover:text-oak-900 underline"
                      href={`https://wa.me/${String(q.customer_phone || '').replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      WhatsApp
                    </a>
                  )}
                </div>
              </div>
            </div>
          )
        })}

        {!loading && !filtered.length && (
          <div className="rounded-2xl border border-oak-100 bg-white p-10 text-center text-sm text-oak-500">
            {lang === 'es' ? 'Aún no hay solicitudes de presupuesto.' : 'No quotation requests yet.'}
          </div>
        )}
      </div>
    </div>
  )
}

function CustomersPanel({ lang }) {
  const [data, setData] = useState({ customersFromOrders: [], registeredProfiles: [] })
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setErr('')
    try {
      setData(await fetchCustomersOverview())
    } catch (e) {
      setErr(formatSupabaseError(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold">{lang === 'es' ? 'Clientes' : 'Customers'}</h1>
        <button type="button" onClick={load} className="btn-secondary text-sm">
          <RefreshCw className="w-4 h-4" />
          {lang === 'es' ? 'Actualizar' : 'Refresh'}
        </button>
      </div>

      {err && <p className="text-sm text-red-600">{err}</p>}
      {loading && <p className="text-sm text-oak-400">{lang === 'es' ? 'Cargando clientes…' : 'Loading customers…'}</p>}

      <div className="space-y-3">
        {data.customersFromOrders.map((c) => (
          <div key={c.key} className="rounded-2xl border border-oak-100 bg-white p-4 shadow-card flex flex-wrap justify-between gap-3">
            <div>
              <p className="font-semibold text-sm text-oak-900">{c.name}</p>
              <p className="text-xs text-oak-600 mt-0.5">
                {c.phone}
                {c.email ? ` · ${c.email}` : ''}
              </p>
              {c.address && <p className="text-xs text-oak-500 mt-0.5">{c.address}</p>}
            </div>
            <div className="text-right tabular-nums">
              <p className="font-semibold text-sm text-oak-900">{formatPrice(c.totalCents / 100)}</p>
              <p className="text-xs text-oak-500">
                {c.ordersCount} {lang === 'es' ? (c.ordersCount === 1 ? 'pedido' : 'pedidos') : c.ordersCount === 1 ? 'order' : 'orders'} · {c.lastOrderNumber}
              </p>
            </div>
          </div>
        ))}
        {!loading && data.customersFromOrders.length === 0 && (
          <div className="rounded-2xl border border-oak-100 bg-white p-10 text-center text-sm text-oak-500">
            {lang === 'es' ? 'Aún no hay clientes registrados en pedidos.' : 'No order customers recorded yet.'}
          </div>
        )}
      </div>
    </div>
  )
}

function DeliveriesPanel({ lang, user }) {
  const [deliveries, setDeliveries] = useState([])
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const [msg, setMsg] = useState('')
  const [form, setForm] = useState({
    orderId: '',
    address: '',
    scheduledFor: '',
    notes: '',
  })

  const actorEmail = user?.primaryEmailAddress?.emailAddress || user?.emailAddresses?.[0]?.emailAddress || null

  const load = useCallback(async () => {
    setLoading(true)
    setErr('')
    try {
      const [d, o] = await Promise.all([fetchDeliveries(), fetchOrders({ limit: 50 })])
      setDeliveries(d)
      setOrders(o)
    } catch (e) {
      setErr(formatSupabaseError(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const onOrderSelect = (orderId) => {
    const found = orders.find((o) => o.id === orderId)
    setForm((prev) => ({
      ...prev,
      orderId,
      address: found?.delivery_address || prev.address,
    }))
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    setErr('')
    setMsg('')
    try {
      const created = await createDelivery(form)
      await logActivity({
        actorId: user?.id,
        actorEmail,
        action: 'delivery.created',
        entityType: 'delivery',
        entityId: created?.id,
      })
      setForm({ orderId: '', address: '', scheduledFor: '', notes: '' })
      setMsg(lang === 'es' ? 'Entrega programada' : 'Delivery scheduled')
      await load()
    } catch (ex) {
      setErr(formatSupabaseError(ex))
    }
  }

  const handleStatus = async (delivery, status) => {
    setErr('')
    try {
      await updateDelivery(delivery.id, { status })
      await logActivity({
        actorId: user?.id,
        actorEmail,
        action: 'delivery.status_updated',
        entityType: 'delivery',
        entityId: delivery.id,
        meta: { status },
      })
      await load()
    } catch (ex) {
      setErr(formatSupabaseError(ex))
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold">{lang === 'es' ? 'Entregas locales' : 'Local deliveries'}</h1>
        <button type="button" onClick={load} className="btn-secondary text-sm">
          <RefreshCw className="w-4 h-4" />
          {lang === 'es' ? 'Actualizar' : 'Refresh'}
        </button>
      </div>

      {err && <p className="text-sm text-red-600">{err}</p>}
      {msg && <p className="text-sm text-emerald-700">{msg}</p>}

      <form onSubmit={handleCreate} className="rounded-2xl border border-oak-100 bg-white p-4 shadow-card space-y-3">
        <h2 className="font-semibold text-sm">{lang === 'es' ? 'Programar nueva entrega' : 'Schedule new delivery'}</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="label">{lang === 'es' ? 'Pedido asociado (opcional)' : 'Linked order (optional)'}</label>
            <select
              className="input"
              value={form.orderId}
              onChange={(e) => onOrderSelect(e.target.value)}
            >
              <option value="">{lang === 'es' ? 'Seleccionar pedido…' : 'Select order…'}</option>
              {orders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.order_number} · {o.customer_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">{lang === 'es' ? 'Fecha prevista' : 'Scheduled date'}</label>
            <input
              type="date"
              className="input"
              value={form.scheduledFor}
              onChange={(e) => setForm({ ...form, scheduledFor: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label">{lang === 'es' ? 'Dirección de entrega' : 'Delivery address'} *</label>
            <input
              required
              className="input"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="C/ Ejemplo 14, Orihuela Costa"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label">{lang === 'es' ? 'Notas de reparto' : 'Delivery notes'}</label>
            <input
              className="input"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder={lang === 'es' ? 'Llamar 30 min antes · montaje incluido' : 'Call 30m before · assembly included'}
            />
          </div>
        </div>
        <button type="submit" className="btn-primary text-sm">
          <Plus className="w-4 h-4" />
          {lang === 'es' ? 'Programar entrega' : 'Schedule delivery'}
        </button>
      </form>

      {loading && <p className="text-sm text-oak-400">{lang === 'es' ? 'Cargando entregas…' : 'Loading deliveries…'}</p>}

      <div className="space-y-3">
        {deliveries.map((d) => (
          <div key={d.id} className="rounded-2xl border border-oak-100 bg-white p-4 shadow-card flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-sm text-oak-900">
                {d.orders?.order_number ? `${d.orders.order_number} · ${d.orders.customer_name}` : lang === 'es' ? 'Entrega directa' : 'Direct delivery'}
              </p>
              <p className="text-xs text-oak-600 mt-0.5">{d.address}</p>
              <p className="text-xs text-oak-500 mt-0.5">
                {d.scheduled_for ? `${lang === 'es' ? 'Fecha' : 'Date'}: ${d.scheduled_for}` : lang === 'es' ? 'Sin fecha asignada' : 'No date set'}
                {d.notes ? ` · ${d.notes}` : ''}
              </p>
            </div>
            <select
              className="input py-1.5 text-sm w-auto"
              value={d.status || 'scheduled'}
              onChange={(e) => handleStatus(d, e.target.value)}
            >
              {DELIVERY_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {lang === 'es' ? DELIVERY_LABELS[s].es : DELIVERY_LABELS[s].en}
                </option>
              ))}
            </select>
          </div>
        ))}
        {!loading && deliveries.length === 0 && (
          <div className="rounded-2xl border border-oak-100 bg-white p-10 text-center text-sm text-oak-500">
            {lang === 'es' ? 'Sin entregas programadas todavía.' : 'No deliveries scheduled yet.'}
          </div>
        )}
      </div>
    </div>
  )
}

function EmployeesPanel({ lang, user, reloadAccess, onSelfRemoved }) {
  const [list, setList] = useState([])
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const [confirmAction, setConfirmAction] = useState(null) // { userId, type: 'grant_owner' | 'step_down' | 'remove', label }

  const actorEmail = user?.primaryEmailAddress?.emailAddress || user?.emailAddresses?.[0]?.emailAddress || null

  const load = useCallback(async () => {
    setErr('')
    try {
      setList(await fetchAllProfilesForAdmin())
    } catch (e) {
      setErr(formatSupabaseError(e))
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const ownersCount = useMemo(
    () => list.filter((p) => p.role === 'owner').length,
    [list]
  )

  const changeRole = async (targetUser, newRole) => {
    setErr('')
    setInfo('')
    try {
      await setStaffRole(targetUser.id, newRole)
      await logActivity({
        actorId: user?.id,
        actorEmail,
        action: 'staff.role_updated',
        entityType: 'profile',
        entityId: targetUser.id,
        meta: { role: newRole },
      })
      setInfo(lang === 'es' ? 'Rol actualizado' : 'Role updated')
      await load()
    } catch (e) {
      setErr(formatSupabaseError(e))
    }
  }

  const runOwnershipAction = async (targetUserId, action, demoteTo = 'staff') => {
    setErr('')
    setInfo('')
    try {
      await manageOwnership(targetUserId, action, demoteTo)
      await logActivity({
        actorId: user?.id,
        actorEmail,
        action: action === 'grant_owner' ? 'ownership.granted' : 'ownership.stepped_down',
        entityType: 'profile',
        entityId: targetUserId,
      })
      setConfirmAction(null)
      setInfo(
        action === 'grant_owner'
          ? lang === 'es'
            ? 'Propietario secundario añadido. Pídele que pruebe su acceso antes de ceder tu rol.'
            : 'Co-owner granted. Have them confirm sign-in and dashboard access before stepping down.'
          : lang === 'es'
            ? 'Cambio de propiedad completado.'
            : 'Ownership step-down completed.'
      )
      await load()
      if (targetUserId === user?.id && action === 'step_down') {
        reloadAccess?.()
      }
    } catch (e) {
      setErr(formatSupabaseError(e))
    }
  }

  const runRemoveProfile = async (targetUserId) => {
    setErr('')
    setInfo('')
    try {
      const isSelf = targetUserId === user?.id
      await removeProfileAdmin(targetUserId)
      if (!isSelf) {
        await logActivity({
          actorId: user?.id,
          actorEmail,
          action: 'profile.removed',
          entityType: 'profile',
          entityId: targetUserId,
        })
      }
      setConfirmAction(null)
      if (isSelf) {
        await onSelfRemoved?.()
        return
      }
      setInfo(lang === 'es' ? 'Cuenta eliminada del sistema.' : 'Account removed from store.')
      await load()
    } catch (e) {
      setErr(formatSupabaseError(e))
    }
  }

  const togglePerm = async (userId, key, value) => {
    setErr('')
    setInfo('')
    const row = list.find((x) => x.id === userId)
    const perms = {
      products: row?.permissions?.products,
      inventory: row?.permissions?.inventory,
      customers: row?.permissions?.customers,
      orders: row?.permissions?.orders,
      deliveries: row?.permissions?.deliveries,
      website: row?.permissions?.website,
      [key]: value,
    }
    try {
      await upsertStaffPermissions(userId, perms, user?.id)
      await logActivity({
        actorId: user?.id,
        actorEmail,
        action: 'staff.permissions_updated',
        entityType: 'profile',
        entityId: userId,
        meta: { [key]: value },
      })
      await load()
      setInfo(lang === 'es' ? 'Permisos actualizados' : 'Permissions updated')
    } catch (e) {
      setErr(formatSupabaseError(e))
    }
  }

  const permLabels = {
    products: { es: 'Productos', en: 'Products' },
    inventory: { es: 'Inventario', en: 'Inventory' },
    orders: { es: 'Pedidos', en: 'Orders' },
    customers: { es: 'Clientes', en: 'Customers' },
    deliveries: { es: 'Entregas', en: 'Deliveries' },
    website: { es: 'Ajustes web', en: 'Settings' },
  }

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-semibold">
        {lang === 'es' ? 'Equipo y transferencia de propiedad' : 'Team & ownership'}
      </h1>

      <div className="grid md:grid-cols-2 gap-3">
        <div className="rounded-2xl border border-oak-100 bg-white p-4 text-sm text-oak-600 shadow-card">
          <p className="font-semibold text-oak-900 mb-1.5">
            {lang === 'es' ? 'Cómo añadir un empleado' : 'How to add a staff member'}
          </p>
          <ol className="list-decimal pl-5 space-y-1 text-xs sm:text-sm">
            <li>
              {lang === 'es'
                ? 'Invítale en Clerk o pídele que inicie sesión una vez en /admin.'
                : 'Invite them in Clerk or ask them to sign in once at /admin.'}
            </li>
            <li>
              {lang === 'es'
                ? 'Aparecerá abajo como "customer". Pulsa "Hacer empleado".'
                : 'They appear below as "customer". Click "Make staff".'}
            </li>
            <li>
              {lang === 'es'
                ? 'Activa exactamente los módulos que necesita.'
                : 'Toggle only the exact module permissions they need.'}
            </li>
          </ol>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-oak-700 shadow-card">
          <p className="font-semibold text-oak-900 mb-1.5 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
            {lang === 'es' ? 'Traspaso seguro al propietario real' : 'Safe handoff to business owner'}
          </p>
          <ol className="list-decimal pl-5 space-y-1 text-xs sm:text-sm">
            <li>
              {lang === 'es'
                ? 'Pide al propietario del negocio que inicie sesión en /admin.'
                : 'Ask the business owner to sign in once at /admin.'}
            </li>
            <li>
              {lang === 'es'
                ? 'Pulsa "Conceder propietario" en su fila: ambos tendréis acceso propietario temporalmente para verificarlo.'
                : 'Click "Make owner" on their row — both accounts remain active owners so nothing locks out.'}
            </li>
            <li>
              {lang === 'es'
                ? 'Cuando confirme que su cuenta funciona, puedes pulsar "Ceder rol de propietario" en la tuya (el último propietario está protegido).'
                : 'Once they confirm access works, click "Step down to staff" on your own account (the last active owner cannot be removed).'}
            </li>
          </ol>
        </div>
      </div>

      {err && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2">{err}</p>}
      {info && <p className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2">{info}</p>}

      <div className="space-y-3">
        {list.map((p) => {
          const isSelf = p.id === user?.id
          const canStepDown = p.role === 'owner' && ownersCount >= 2
          const isConfirming = confirmAction?.userId === p.id
          return (
            <div key={p.id} className="rounded-2xl border border-oak-100 bg-white p-4 shadow-card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm text-oak-900">
                    {p.full_name || p.email || p.id}
                    {isSelf && (
                      <span className="ml-2 text-[11px] font-medium text-oak-500">
                        ({lang === 'es' ? 'Tú' : 'You'})
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-oak-500">
                    {p.email || '—'} · <span className="font-mono text-[11px]">{p.id}</span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase chip">{p.role}</span>
                  {p.role === 'customer' && (
                    <button
                      type="button"
                      onClick={() => changeRole(p, 'staff')}
                      className="btn-primary text-xs px-3 py-1.5 min-h-[36px]"
                    >
                      {lang === 'es' ? 'Hacer empleado' : 'Make staff'}
                    </button>
                  )}
                  {p.role === 'staff' && (
                    <button
                      type="button"
                      onClick={() => changeRole(p, 'customer')}
                      className="btn-secondary text-xs px-3 py-1.5 min-h-[36px]"
                    >
                      {lang === 'es' ? 'Revocar acceso' : 'Revoke access'}
                    </button>
                  )}
                  {p.role !== 'owner' && !isConfirming && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmAction({
                          userId: p.id,
                          type: 'grant_owner',
                          label: p.full_name || p.email || p.id,
                        })
                      }
                      className="text-xs font-medium px-3 py-1.5 rounded-full border border-amber-300 text-amber-900 bg-amber-50 hover:bg-amber-100 min-h-[36px]"
                    >
                      {lang === 'es' ? 'Conceder propietario' : 'Make owner'}
                    </button>
                  )}
                  {canStepDown && !isConfirming && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmAction({
                          userId: p.id,
                          type: 'step_down',
                          label: p.full_name || p.email || p.id,
                        })
                      }
                      className="text-xs font-medium px-3 py-1.5 rounded-full border border-oak-300 text-oak-800 hover:bg-oak-50 min-h-[36px]"
                    >
                      {lang === 'es' ? 'Ceder rol de propietario' : 'Step down to staff'}
                    </button>
                  )}
                  {(p.role !== 'owner' || ownersCount >= 2) && !isConfirming && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmAction({
                          userId: p.id,
                          type: 'remove',
                          label: p.full_name || p.email || p.id,
                        })
                      }
                      className="text-xs font-medium px-3 py-1.5 rounded-full border border-red-200 text-red-700 hover:bg-red-50 min-h-[36px] inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {lang === 'es' ? 'Eliminar' : 'Remove'}
                    </button>
                  )}
                </div>
              </div>

              {isConfirming && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-amber-950 font-medium">
                    {confirmAction.type === 'grant_owner'
                      ? lang === 'es'
                        ? `¿Confirmas conceder rol de PROPIETARIO a ${confirmAction.label}?`
                        : `Confirm granting OWNER access to ${confirmAction.label}?`
                      : confirmAction.type === 'remove'
                        ? isSelf
                          ? lang === 'es'
                            ? '¿Confirmas eliminar TU propia cuenta de la tienda y cerrar sesión? (El nuevo propietario quedará activo).'
                            : 'Confirm deleting YOUR own profile from the store and signing out? (The new owner stays active).'
                          : lang === 'es'
                            ? `¿Confirmas eliminar la cuenta de ${confirmAction.label}?`
                            : `Confirm removing ${confirmAction.label} from the store?`
                        : lang === 'es'
                          ? `¿Confirmas pasar a ${confirmAction.label} de Propietario a Empleado?`
                          : `Confirm stepping ${confirmAction.label} down from Owner to Staff?`}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        confirmAction.type === 'remove'
                          ? runRemoveProfile(p.id)
                          : runOwnershipAction(p.id, confirmAction.type, 'staff')
                      }
                      className={`px-3 py-1.5 rounded-full text-white font-semibold ${
                        confirmAction.type === 'remove' ? 'bg-red-700' : 'bg-oak-800'
                      }`}
                    >
                      {lang === 'es' ? 'Confirmar' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAction(null)}
                      className="px-3 py-1.5 rounded-full border border-oak-200 bg-white text-oak-700"
                    >
                      {lang === 'es' ? 'Cancelar' : 'Cancel'}
                    </button>
                  </div>
                </div>
              )}

              {p.role === 'staff' && (
                <div className="flex flex-wrap gap-2 text-xs pt-1 border-t border-oak-50">
                  {Object.keys(permLabels).map((k) => (
                    <label
                      key={k}
                      className="flex items-center gap-1.5 border border-oak-200 rounded-full px-3 py-1.5 cursor-pointer hover:bg-oak-50"
                    >
                      <input
                        type="checkbox"
                        checked={!!p.permissions?.[k]}
                        onChange={(e) => togglePerm(p.id, k, e.target.checked)}
                      />
                      {lang === 'es' ? permLabels[k].es : permLabels[k].en}
                    </label>
                  ))}
                </div>
              )}
            </div>
          )
        })}
        {!list.length && (
          <p className="text-sm text-oak-400">
            {lang === 'es' ? 'No hay perfiles registrados todavía.' : 'No profiles recorded yet.'}
          </p>
        )}
      </div>
    </div>
  )
}

function SettingsPanel({ lang, user, refreshStore }) {
  const [form, setForm] = useState(null)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const actorEmail = user?.primaryEmailAddress?.emailAddress || user?.emailAddresses?.[0]?.emailAddress || null

  const langRef = useRef(lang)
  langRef.current = lang

  useEffect(() => {
    fetchBusinessSettings()
      .then((d) =>
        setForm({
          business_name: 'Beds & Sofas Spain',
          whatsapp_number: '34693477440',
          phone: LANDLINE_NUMBER,
          email: '',
          address_line: 'C. Maestro Torralba, Local 3 & 9 · Centro Comercial Zeniamar',
          city: 'La Zenia, Orihuela Costa, Alicante',
          postal_code: '03189',
          default_locale: 'es',
          logo_url: '/logo-store.png',
          description_es: '',
          description_en: '',
          opening_hours_es: 'Lun–Vie 09:00 – 18:00 · Sáb 10:00 – 14:00 · Dom Cerrado',
          opening_hours_en: 'Mon–Fri 09:00 – 18:00 · Sat 10:00 – 14:00 · Sun Closed',
          instagram_url: '',
          facebook_url: '',
          maps_url: VERIFIED_MAPS_URL,
          directions_url: VERIFIED_DIRECTIONS_URL,
          reservation_minutes: 120,
          ...(d || {}),
        })
      )
      .catch((e) => setErr(formatSupabaseError(e, 'Database error', langRef.current)))
  }, [])

  const save = async (e) => {
    e.preventDefault()
    setMsg('')
    setErr('')
    try {
      await updateBusinessSettings(form)
      await logActivity({
        actorId: user?.id,
        actorEmail,
        action: 'settings.updated',
        entityType: 'business_settings',
        entityId: '1',
      })
      refreshStore?.()
      setMsg(lang === 'es' ? 'Ajustes guardados y aplicados a la tienda' : 'Settings saved and applied to store')
    } catch (ex) {
      setErr(formatSupabaseError(ex, 'Database error', lang))
    }
  }

  if (!form && !err) return <p className="text-sm text-oak-400">{lang === 'es' ? 'Cargando ajustes…' : 'Loading settings…'}</p>

  const fields = [
    { key: 'business_name', es: 'Nombre del negocio', en: 'Business name' },
    { key: 'whatsapp_number', es: 'Teléfono WhatsApp (con prefijo, ej. 34693477440)', en: 'WhatsApp number (with country code)' },
    { key: 'phone', es: 'Teléfono fijo showroom (ej. +34 966 773 250)', en: 'Showroom landline (e.g. +34 966 773 250)' },
    { key: 'email', es: 'Email de contacto', en: 'Contact email' },
    { key: 'address_line', es: 'Dirección del showroom', en: 'Showroom street address' },
    { key: 'city', es: 'Ciudad / Provincia', en: 'City / Province' },
    { key: 'postal_code', es: 'Código postal', en: 'Postal code' },
    { key: 'opening_hours_es', es: 'Horario (Español)', en: 'Opening hours (Spanish)' },
    { key: 'opening_hours_en', es: 'Horario (Inglés)', en: 'Opening hours (English)' },
    { key: 'maps_url', es: 'Enlace de Google Maps (https://…)', en: 'Google Maps URL (https://…)' },
    { key: 'directions_url', es: 'Enlace Cómo llegar (https://…)', en: 'Google Directions URL (https://…)' },
    { key: 'instagram_url', es: 'Enlace de Instagram (https://…)', en: 'Instagram URL (https://…)' },
    { key: 'facebook_url', es: 'Enlace de Facebook (https://…)', en: 'Facebook URL (https://…)' },
  ]

  return (
    <form onSubmit={save} className="space-y-4 max-w-2xl bg-white rounded-2xl border border-oak-100 p-5 shadow-card">
      <h1 className="font-display text-2xl font-semibold">
        {lang === 'es' ? 'Ajustes del negocio y tienda' : 'Business & storefront settings'}
      </h1>
      {form && (
        <>
          <div className="rounded-xl border border-oak-100 bg-linen-50 p-4 flex flex-wrap items-center gap-4">
            <img
              src={form.logo_url || '/logo-store.png'}
              alt="Logo"
              className="h-14 w-14 rounded-xl object-cover border border-oak-200 bg-white shrink-0"
            />
            <div className="flex-1 min-w-[200px] space-y-2">
              <label className="label">{lang === 'es' ? 'Logo de la tienda' : 'Store logo'}</label>
              <div className="flex flex-wrap gap-2">
                <label className="btn-secondary text-xs cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingLogo
                    ? lang === 'es' ? 'Subiendo…' : 'Uploading…'
                    : lang === 'es' ? 'Subir imagen' : 'Upload image'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingLogo}
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0]
                      if (!file) return
                      setUploadingLogo(true)
                      setErr('')
                      try {
                        const url = await uploadBrandLogo(file)
                        setForm((prev) => ({ ...prev, logo_url: url }))
                      } catch (ex) {
                        setErr(formatSupabaseError(ex))
                      } finally {
                        setUploadingLogo(false)
                        e.target.value = ''
                      }
                    }}
                  />
                </label>
                <input
                  className="input flex-1 text-xs"
                  placeholder="https://… o /logo-store.png"
                  value={form.logo_url || ''}
                  onChange={(e) => setForm({ ...form, logo_url: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            {fields.map((f) => (
              <div key={f.key}>
                <label className="label">{lang === 'es' ? f.es : f.en}</label>
                <input
                  className="input"
                  value={form[f.key] || ''}
                  onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                />
              </div>
            ))}
            <div>
              <label className="label">{lang === 'es' ? 'Reserva temporal WhatsApp (minutos)' : 'WhatsApp hold duration (minutes)'}</label>
              <input
                type="number"
                min="5"
                max="10080"
                className="input tabular-nums"
                value={form.reservation_minutes ?? 120}
                onChange={(e) => setForm({ ...form, reservation_minutes: e.target.value })}
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="label">{lang === 'es' ? 'Descripción del showroom (Español)' : 'Showroom description (Spanish)'}</label>
              <textarea
                className="input min-h-[80px]"
                value={form.description_es || ''}
                onChange={(e) => setForm({ ...form, description_es: e.target.value })}
              />
            </div>
            <div>
              <label className="label">{lang === 'es' ? 'Descripción del showroom (Inglés)' : 'Showroom description (English)'}</label>
              <textarea
                className="input min-h-[80px]"
                value={form.description_en || ''}
                onChange={(e) => setForm({ ...form, description_en: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="label">{lang === 'es' ? 'Idioma por defecto' : 'Default language'}</label>
            <select
              className="input max-w-xs"
              value={form.default_locale || 'es'}
              onChange={(e) => setForm({ ...form, default_locale: e.target.value })}
            >
              <option value="es">Español</option>
              <option value="en">English</option>
            </select>
          </div>
        </>
      )}
      {msg && <p className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2">{msg}</p>}
      {err && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2">{err}</p>}
      <button type="submit" className="btn-primary text-sm">
        <Check className="w-4 h-4" />
        {lang === 'es' ? 'Guardar cambios' : 'Save changes'}
      </button>
    </form>
  )
}

function PendingAccessScreen({ user, lang, onRetry }) {
  const [copiedId, setCopiedId] = useState(false)
  const [copiedSql, setCopiedSql] = useState(false)
  const email = user?.primaryEmailAddress?.emailAddress || user?.emailAddresses?.[0]?.emailAddress || ''
  const sqlSnippet = `drop index if exists public.profiles_one_owner;\ninsert into public.profiles (id, email, full_name, role)\nvalues ('${user?.id}', '${email.toLowerCase()}', '${(user?.fullName || '').replace(/'/g, "''")}', 'owner')\non conflict (id) do update set role = 'owner', email = excluded.email, full_name = excluded.full_name;`

  const copyText = async (text, setter) => {
    try {
      await navigator.clipboard?.writeText(text || '')
      setter(true)
      setTimeout(() => setter(false), 2000)
    } catch {
      // ignore
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-[#F4F1EC]">
      <div className="rounded-3xl bg-white border border-oak-100 p-6 sm:p-7 max-w-lg w-full shadow-card space-y-4">
        <h1 className="font-display text-2xl font-semibold text-oak-900">
          {lang === 'es' ? 'Acceso pendiente de activación' : 'Access pending activation'}
        </h1>
        <p className="text-sm text-oak-600">
          {lang === 'es'
            ? 'Tu sesión está iniciada, pero tu cuenta aún tiene rol de cliente. Pide al propietario que te active como empleado en la pestaña Equipo.'
            : 'You are signed in, but your account still has customer role. Ask the store owner to enable your staff access in Team.'}
        </p>

        <div className="rounded-2xl bg-linen-50 border border-oak-100 p-3.5 text-xs space-y-1.5">
          <p><span className="font-semibold">Email:</span> {email || '—'}</p>
          <div className="flex items-center justify-between gap-2">
            <p className="truncate"><span className="font-semibold">Clerk ID:</span> <span className="font-mono">{user?.id}</span></p>
            <button type="button" onClick={() => copyText(user?.id, setCopiedId)} className="btn-secondary text-xs px-2.5 py-1 min-h-[32px]">
              <Copy className="w-3.5 h-3.5" />
              {copiedId ? (lang === 'es' ? 'Copiado' : 'Copied') : 'ID'}
            </button>
          </div>
        </div>

        <details className="text-xs text-oak-500 border border-oak-100 rounded-xl p-3">
          <summary className="cursor-pointer font-medium text-oak-700">
            {lang === 'es'
              ? '¿Eres el propietario inicializando la tienda o cambiando de cuenta?'
              : 'Are you the owner setting up the store or switching accounts?'}
          </summary>
          <div className="mt-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p>
                {lang === 'es'
                  ? 'Ejecuta este SQL en Supabase SQL Editor para asignar rol de propietario a esta cuenta:'
                  : 'Run this SQL in Supabase SQL Editor to grant owner access to this account:'}
              </p>
              <button
                type="button"
                onClick={() => copyText(sqlSnippet, setCopiedSql)}
                className="btn-secondary text-xs px-2.5 py-1 min-h-[32px] shrink-0"
              >
                {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedSql ? (lang === 'es' ? 'Copiado' : 'Copied') : 'SQL'}
              </button>
            </div>
            <pre className="bg-oak-900 text-linen-50 p-3 rounded-lg whitespace-pre-wrap break-all text-[11px] leading-relaxed select-all">
              {sqlSnippet}
            </pre>
          </div>
        </details>

        <div className="flex flex-wrap gap-2 pt-1">
          {onRetry && (
            <button type="button" onClick={onRetry} className="btn-primary text-sm">
              <RefreshCw className="w-4 h-4" />
              {lang === 'es' ? 'Comprobar acceso' : 'Check access'}
            </button>
          )}
          <Link to="/" className="btn-secondary text-sm">
            {lang === 'es' ? 'Ir a la tienda' : 'Go to store'}
          </Link>
          <SignOutButton>
            <button type="button" className="btn-secondary text-sm">
              {lang === 'es' ? 'Cerrar sesión' : 'Sign out'}
            </button>
          </SignOutButton>
        </div>
      </div>
    </div>
  )
}

function AdminApp() {
  const { user, isLoaded: userLoaded } = useUser()
  const { getToken, signOut } = useAuth()
  const { lang, setLang, refreshProducts, business } = useStore()
  const [tab, setTab] = useState('overview')
  const [profile, setProfile] = useState(null)
  const [perms, setPerms] = useState(null)
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [profileErr, setProfileErr] = useState('')

  const userRef = useRef(user)
  const getTokenRef = useRef(getToken)
  const profileRef = useRef(profile)
  const langRef = useRef(lang)

  userRef.current = user
  getTokenRef.current = getToken
  profileRef.current = profile
  langRef.current = lang

  const userId = user?.id || null

  const loadAccess = useCallback(async ({ silent = false } = {}) => {
    const currentUser = userRef.current
    if (!currentUser?.id) return
    if (!silent && !profileRef.current) {
      setLoadingProfile(true)
    }
    setProfileErr('')
    try {
      await setSupabaseClerkToken(() => getTokenRef.current?.())
      let p = await getProfile(currentUser.id)
      if (!p) {
        p = await ensureCustomerProfile(currentUser)
      }
      setProfile(p)
      if (p?.role === 'staff') {
        setPerms(await getStaffPermissions(currentUser.id))
      } else {
        setPerms(null)
      }
    } catch (e) {
      setProfileErr(formatSupabaseError(e, 'Database error', langRef.current))
    } finally {
      setLoadingProfile(false)
    }
  }, [])

  useEffect(() => {
    if (!userLoaded || !userId) return
    loadAccess({ silent: Boolean(profileRef.current) })
    return () => {
      clearSupabaseClerkToken()
    }
  }, [userLoaded, userId, loadAccess])

  if (profileErr && !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F4F1EC]">
        <div className="rounded-2xl bg-white border border-red-200 p-6 max-w-md w-full space-y-3 shadow-card">
          <h1 className="font-display text-lg font-semibold text-red-800">
            {lang === 'es' ? 'Error al conectar con Supabase' : 'Supabase connection error'}
          </h1>
          <p className="text-sm text-oak-700">{profileErr}</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => loadAccess({ silent: false })} className="btn-primary text-sm">
              {lang === 'es' ? 'Reintentar' : 'Retry'}
            </button>
            <SignOutButton>
              <button type="button" className="btn-secondary text-sm">
                {lang === 'es' ? 'Cerrar sesión' : 'Sign out'}
              </button>
            </SignOutButton>
          </div>
        </div>
      </div>
    )
  }

  if (loadingProfile && !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-oak-600 bg-[#F4F1EC]">
        {lang === 'es' ? 'Verificando acceso…' : 'Checking access…'}
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-oak-600 bg-[#F4F1EC]">
        {lang === 'es' ? 'Verificando acceso…' : 'Checking access…'}
      </div>
    )
  }

  const isOwner = profile.role === 'owner'
  const isStaff = profile.role === 'staff' || isOwner

  if (!isStaff) {
    return <PendingAccessScreen user={user} lang={lang} onRetry={() => loadAccess({ silent: false })} />
  }

  return (
    <Shell tab={tab} setTab={setTab} isOwner={isOwner} perms={perms} lang={lang} setLang={setLang} business={business}>
      {tab === 'overview' && <Overview lang={lang} isOwner={isOwner} perms={perms} />}
      {tab === 'products' && canAccess('productsOrInventory', { isOwner, perms }) && (
        <ProductsPanel
          lang={lang}
          user={user}
          canEditFull={isOwner || !!perms?.products}
          refreshStore={refreshProducts}
        />
      )}
      {tab === 'orders' && canAccess('orders', { isOwner, perms }) && (
        <OrdersPanel lang={lang} user={user} refreshStore={refreshProducts} />
      )}
      {tab === 'quotations' && canAccess('orders', { isOwner, perms }) && (
        <QuotationsPanel lang={lang} user={user} />
      )}
      {tab === 'customers' && canAccess('customers', { isOwner, perms }) && (
        <CustomersPanel lang={lang} />
      )}
      {tab === 'deliveries' && canAccess('deliveries', { isOwner, perms }) && (
        <DeliveriesPanel lang={lang} user={user} />
      )}
      {tab === 'employees' && isOwner && (
        <EmployeesPanel
          lang={lang}
          user={user}
          reloadAccess={() => loadAccess({ silent: true })}
          onSelfRemoved={() => signOut({ redirectUrl: '/' })}
        />
      )}
      {tab === 'settings' && canAccess('website', { isOwner, perms }) && (
        <SettingsPanel lang={lang} user={user} refreshStore={refreshProducts} />
      )}
    </Shell>
  )
}

function LoginScreen({ lang, setLang }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#F4F1EC]">
      <div className="rounded-3xl bg-white border border-oak-100 shadow-lift p-8 max-w-sm w-full text-center">
        <div className="flex justify-end mb-3">
          <AdminLangSwitch lang={lang} setLang={setLang} />
        </div>
        <img src="/logo-store.png" alt="Beds & Sofas" className="h-14 w-14 rounded-2xl mx-auto mb-4 object-cover" />
        <h1 className="font-display text-2xl font-semibold mb-1.5">Beds & Sofas Admin</h1>
        <p className="text-sm text-oak-500 mb-6">
          {lang === 'es'
            ? 'Inicia sesión para gestionar el catálogo y los pedidos'
            : 'Sign in to manage catalog and orders'}
        </p>
        <SignInButton mode="modal">
          <button type="button" className="btn-primary w-full">
            {lang === 'es' ? 'Iniciar sesión' : 'Sign in'}
          </button>
        </SignInButton>
        <Link to="/" className="block mt-4 text-xs text-oak-500 hover:text-oak-800">
          ← {lang === 'es' ? 'Volver a la tienda' : 'Back to customer store'}
        </Link>
      </div>
    </div>
  )
}

function SetupScreen({ lang }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#F4F1EC]">
      <div className="rounded-2xl bg-white border border-oak-100 p-8 max-w-md text-center shadow-card space-y-3">
        <h1 className="font-display text-xl font-semibold">
          {lang === 'es' ? 'Falta configuración de Clerk' : 'Clerk configuration missing'}
        </h1>
        <p className="text-sm text-oak-600">
          {lang === 'es'
            ? 'Configura VITE_CLERK_PUBLISHABLE_KEY en tu entorno o en src/lib/config.js.'
            : 'Configure VITE_CLERK_PUBLISHABLE_KEY in your environment or src/lib/config.js.'}
        </p>
        <Link to="/" className="btn-secondary inline-flex text-sm">
          {lang === 'es' ? 'Volver a la tienda' : 'Back to store'}
        </Link>
      </div>
    </div>
  )
}

export default function Admin() {
  const { lang, setLang } = useStore()
  if (!hasClerk) return <SetupScreen lang={lang} />
  return (
    <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY} Clerk={Clerk} ui={ui} afterSignOutUrl="/admin">
      <ClerkLoading>
        <div className="min-h-screen flex items-center justify-center text-sm text-oak-600 bg-[#F4F1EC]">
          {lang === 'es' ? 'Cargando autenticación…' : 'Loading authentication…'}
        </div>
      </ClerkLoading>
      <ClerkFailed>
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F4F1EC]">
          <div className="rounded-2xl bg-white border border-red-200 p-6 max-w-md text-center space-y-3">
            <h1 className="font-display text-lg font-semibold text-red-800">
              {lang === 'es' ? 'No se pudo cargar Clerk' : 'Failed to load Clerk'}
            </h1>
            <p className="text-sm text-oak-600">
              {lang === 'es'
                ? 'Comprueba tu clave VITE_CLERK_PUBLISHABLE_KEY y los dominios permitidos en Clerk.'
                : 'Check VITE_CLERK_PUBLISHABLE_KEY and allowed origins in Clerk.'}
            </p>
            <div className="flex items-center justify-center gap-2 pt-1">
              <button type="button" onClick={() => window.location.reload()} className="btn-primary text-sm">
                {lang === 'es' ? 'Reintentar' : 'Retry'}
              </button>
              <Link to="/" className="btn-secondary inline-flex text-sm">
                {lang === 'es' ? 'Volver a la tienda' : 'Back to store'}
              </Link>
            </div>
          </div>
        </div>
      </ClerkFailed>
      <ClerkLoaded>
        <Show when="signed-out">
          <LoginScreen lang={lang} setLang={setLang} />
        </Show>
        <Show when="signed-in">
          <AdminApp />
        </Show>
      </ClerkLoaded>
    </ClerkProvider>
  )
}
