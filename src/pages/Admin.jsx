import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  SignedIn,
  SignedOut,
  SignInButton,
  UserButton,
  useUser,
  useAuth,
} from '@clerk/clerk-react'
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  Settings,
  AlertTriangle,
  Plus,
  Search,
  Pencil,
  Trash2,
  RefreshCw,
  Store,
  ClipboardList,
} from 'lucide-react'
import { CLERK_PUBLISHABLE_KEY } from '../lib/config'
import { setSupabaseClerkToken } from '../lib/supabase'
import { uploadProductImages } from '../lib/upload'
import { formatPrice } from '../lib/products'
import {
  fetchAllProductsAdmin,
  createProduct,
  updateProduct,
  archiveProduct,
} from '../lib/supabase'
import {
  getProfile,
  tryBootstrapOwner,
  getStaffPermissions,
  fetchDashboardStats,
  fetchOrders,
  updateOrderStatus,
  fetchStaffList,
  upsertStaffPermissions,
  fetchRecentActivity,
  fetchBusinessSettings,
  updateBusinessSettings,
  logActivity,
} from '../lib/adminApi'
import { useStore } from '../lib/store'

const hasClerk = Boolean(CLERK_PUBLISHABLE_KEY && !String(CLERK_PUBLISHABLE_KEY).includes('YOUR_'))

const NAV = [
  { id: 'overview', label: 'Overview', labelEs: 'Resumen', icon: LayoutDashboard, need: null },
  { id: 'products', label: 'Products', labelEs: 'Productos', icon: Package, need: 'products' },
  { id: 'orders', label: 'Orders', labelEs: 'Pedidos', icon: ShoppingBag, need: 'orders' },
  { id: 'employees', label: 'Employees', labelEs: 'Empleados', icon: Users, need: 'owner' },
  { id: 'settings', label: 'Settings', labelEs: 'Ajustes', icon: Settings, need: 'owner' },
]

function canAccess(need, { isOwner, perms }) {
  if (!need) return true
  if (need === 'owner') return isOwner
  if (isOwner) return true
  return !!(perms && perms[need])
}

function Shell({ children, tab, setTab, isOwner, perms, lang }) {
  const items = NAV.filter((n) => canAccess(n.need, { isOwner, perms }))
  return (
    <div className="min-h-screen bg-[#F4F1EC] text-oak-900 flex flex-col md:flex-row">
      <aside className="md:w-60 bg-white border-b md:border-b-0 md:border-r border-oak-100 md:min-h-screen shrink-0">
        <div className="h-14 px-4 flex items-center gap-2 border-b border-oak-100">
          <div className="h-8 w-8 rounded-lg bg-oak-700 text-white text-xs font-bold flex items-center justify-center">
            BS
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">Beds & Sofas</p>
            <p className="text-[10px] text-oak-500 uppercase tracking-wide">
              {isOwner ? (lang === 'es' ? 'Propietario' : 'Owner') : lang === 'es' ? 'Equipo' : 'Staff'}
            </p>
          </div>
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
                className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium min-h-[44px] whitespace-nowrap ${
                  active ? 'bg-oak-800 text-white' : 'text-oak-700 hover:bg-oak-50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {lang === 'es' ? n.labelEs : n.label}
              </button>
            )
          })}
        </nav>
        <div className="hidden md:block p-3 mt-auto border-t border-oak-100 space-y-2">
          <Link to="/" className="flex items-center gap-2 text-xs text-oak-500 hover:text-oak-800 px-2 py-2">
            <Store className="w-3.5 h-3.5" />
            {lang === 'es' ? 'Ver tienda' : 'View store'}
          </Link>
          {hasClerk && <UserButton afterSignOutUrl="/admin" />}
        </div>
      </aside>
      <div className="flex-1 min-w-0">
        <header className="h-14 bg-white/90 backdrop-blur border-b border-oak-100 px-4 flex items-center justify-between md:hidden">
          <span className="text-sm font-semibold">Admin</span>
          {hasClerk && <UserButton afterSignOutUrl="/admin" />}
        </header>
        <div className="p-4 sm:p-6 max-w-5xl mx-auto">{children}</div>
      </div>
    </div>
  )
}

function StatCard({ label, value, tone = 'default' }) {
  const tones = {
    default: 'bg-white',
    warn: 'bg-amber-50 border-amber-200',
    danger: 'bg-red-50 border-red-200',
    ok: 'bg-emerald-50 border-emerald-200',
  }
  return (
    <div className={`rounded-2xl border border-oak-100 shadow-card p-4 ${tones[tone] || tones.default}`}>
      <p className="text-xs font-medium text-oak-500 mb-1">{label}</p>
      <p className="font-display text-2xl font-semibold text-oak-900">{value}</p>
    </div>
  )
}

function Overview({ lang, isOwner, perms }) {
  const [stats, setStats] = useState(null)
  const [activity, setActivity] = useState([])
  const [err, setErr] = useState('')

  const load = async () => {
    try {
      setErr('')
      const [s, a] = await Promise.all([fetchDashboardStats(), fetchRecentActivity(12)])
      setStats(s)
      setActivity(a)
    } catch (e) {
      setErr(e.message)
    }
  }

  useEffect(() => {
    load()
  }, [])

  if (err) return <p className="text-red-600 text-sm">{err}</p>
  if (!stats) return <p className="text-oak-500 text-sm">Loading…</p>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">
          {lang === 'es' ? 'Resumen del negocio' : 'Business overview'}
        </h1>
        <p className="text-sm text-oak-500 mt-1">
          {lang === 'es'
            ? 'Lo importante de la tienda, de un vistazo.'
            : 'What matters in your store, at a glance.'}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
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
        <StatCard label={lang === 'es' ? 'Productos' : 'Products'} value={stats.totalProducts} />
        <StatCard label={lang === 'es' ? 'Publicados' : 'Published'} value={stats.publishedProducts} />
        <StatCard
          label={lang === 'es' ? 'Stock bajo' : 'Low stock'}
          value={stats.lowStock}
          tone={stats.lowStock ? 'warn' : 'default'}
        />
        <StatCard
          label={lang === 'es' ? 'Agotados' : 'Out of stock'}
          value={stats.outOfStock}
          tone={stats.outOfStock ? 'danger' : 'default'}
        />
      </div>

      {(stats.lowStock > 0 || stats.pendingOrders > 0) && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0" />
          <div className="text-sm text-amber-900">
            <p className="font-semibold mb-1">{lang === 'es' ? 'Requiere atención' : 'Needs attention'}</p>
            <ul className="list-disc pl-4 space-y-0.5">
              {stats.pendingOrders > 0 && (
                <li>
                  {stats.pendingOrders} {lang === 'es' ? 'pedidos pendientes' : 'pending orders'}
                </li>
              )}
              {stats.lowStock > 0 && (
                <li>
                  {stats.lowStock} {lang === 'es' ? 'productos con stock bajo' : 'low-stock products'}
                </li>
              )}
              {stats.outOfStock > 0 && (
                <li>
                  {stats.outOfStock} {lang === 'es' ? 'productos agotados' : 'out-of-stock products'}
                </li>
              )}
            </ul>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-oak-100 bg-white p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-sm flex items-center gap-2">
            <ClipboardList className="w-4 h-4" />
            {lang === 'es' ? 'Actividad reciente' : 'Recent activity'}
          </h2>
          <button type="button" onClick={load} className="text-xs text-oak-500 flex items-center gap-1">
            <RefreshCw className="w-3 h-3" /> Refresh
          </button>
        </div>
        {activity.length === 0 ? (
          <p className="text-sm text-oak-400">
            {lang === 'es' ? 'Sin actividad registrada aún.' : 'No activity logged yet.'}
          </p>
        ) : (
          <ul className="space-y-2">
            {activity.map((a) => (
              <li key={a.id} className="text-sm flex justify-between gap-2 border-b border-oak-50 pb-2">
                <span>
                  <span className="font-medium">{a.action}</span>
                  {a.actor_email && <span className="text-oak-400"> · {a.actor_email}</span>}
                </span>
                <span className="text-xs text-oak-400 shrink-0">
                  {new Date(a.created_at).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
        {!isOwner && (
        <div className="rounded-2xl border border-oak-100 bg-white p-4 shadow-card mb-4">
          <h2 className="font-semibold text-sm mb-2">
            {lang === 'es' ? 'Tu trabajo hoy' : 'Your work today'}
          </h2>
          <ul className="text-sm text-oak-600 space-y-1">
            {(perms?.orders || isOwner) && (
              <li>• {stats.pendingOrders} {lang === 'es' ? 'pedidos pendientes' : 'pending orders'}</li>
            )}
            {(perms?.products || perms?.inventory || isOwner) && (
              <li>• {stats.lowStock} {lang === 'es' ? 'stock bajo' : 'low stock'} · {stats.outOfStock} {lang === 'es' ? 'agotados' : 'out of stock'}</li>
            )}
            {!perms?.orders && !perms?.products && !perms?.inventory && (
              <li>{lang === 'es' ? 'Sin módulos asignados aún — pide permisos al propietario.' : 'No modules assigned yet — ask the owner for permissions.'}</li>
            )}
          </ul>
        </div>
      )}

      {!isOwner && (
          <p className="text-xs text-oak-400 mt-3">
            {lang === 'es'
              ? 'Tu panel muestra solo lo que tu rol permite.'
              : 'Your dashboard shows only what your role allows.'}
          </p>
        )}
      </div>
    </div>
  )
}

function ProductsPanel({ lang, user, refreshStore }) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(null)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [form, setForm] = useState({
    name: '',
    nameEs: '',
    price: '',
    stock: '10',
    colors: '',
    description: '',
    descriptionEs: '',
    images: '',
    featured: false,
    published: true,
  })

  const load = async () => {
    setLoading(true)
    try {
      setProducts(await fetchAllProductsAdmin())
    } catch (e) {
      setErr(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    if (!q.trim()) return products
    const s = q.toLowerCase()
    return products.filter((p) =>
      [p.name, p.nameEs, p.sku, ...(p.colors || [])].filter(Boolean).join(' ').toLowerCase().includes(s)
    )
  }, [products, q])

  const startNew = () => {
    setEditing('new')
    setForm({
      name: '',
      nameEs: '',
      price: '',
      stock: '10',
      colors: '',
      description: '',
      descriptionEs: '',
      images: '',
      featured: false,
      published: true,
    })
  }

  const startEdit = (p) => {
    setEditing(p.id)
    setForm({
      name: p.name || '',
      nameEs: p.nameEs || '',
      price: String(p.price ?? ''),
      stock: String(p.stock ?? 0),
      colors: (p.colors || []).join(', '),
      description: p.description || '',
      descriptionEs: p.descriptionEs || '',
      images: (p.images || []).join('\n'),
      featured: !!p.featured,
      published: p.published !== false,
    })
  }

  const save = async (e) => {
    e.preventDefault()
    setMsg('')
    setErr('')
    const payload = {
      name: form.name.trim(),
      nameEs: form.nameEs.trim(),
      price: Number(form.price) || 0,
      stock: Math.max(0, parseInt(form.stock, 10) || 0),
      colors: form.colors.split(',').map((c) => c.trim()).filter(Boolean),
      description: form.description.trim(),
      descriptionEs: form.descriptionEs.trim(),
      images: form.images.split('\n').map((u) => u.trim()).filter(Boolean),
      featured: form.featured,
      published: form.published,
    }
    try {
      if (editing === 'new') {
        const row = await createProduct(payload)
        await logActivity({
          actorId: user?.id,
          actorEmail: user?.primaryEmailAddress?.emailAddress,
          action: 'product.created',
          entityType: 'product',
          entityId: row?.id,
        })
        setMsg(lang === 'es' ? 'Producto creado' : 'Product created')
      } else {
        await updateProduct(editing, payload)
        await logActivity({
          actorId: user?.id,
          actorEmail: user?.primaryEmailAddress?.emailAddress,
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
      setErr(ex.message || 'Save failed — check owner role / RLS')
    }
  }

  const setStock = async (id, stock) => {
    try {
      await updateProduct(id, { stock: Math.max(0, stock) })
      await load()
      refreshStore?.()
    } catch (ex) {
      setErr(ex.message)
    }
  }

  const remove = async (id) => {
    if (!confirm(lang === 'es' ? '¿Archivar producto?' : 'Archive product?')) return
    try {
      await archiveProduct(id)
      await load()
      refreshStore?.()
    } catch (ex) {
      setErr(ex.message)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-semibold flex-1">
          {lang === 'es' ? 'Productos' : 'Products'}
        </h1>
        <button type="button" onClick={startNew} className="btn-primary text-sm">
          <Plus className="w-4 h-4" />
          {lang === 'es' ? 'Añadir' : 'Add product'}
        </button>
      </div>

      {msg && <p className="text-sm text-emerald-700">{msg}</p>}
      {err && <p className="text-sm text-red-600">{err}</p>}

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-oak-400" />
        <input
          className="input pl-10"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={lang === 'es' ? 'Buscar…' : 'Search…'}
        />
      </div>

      {editing && (
        <form onSubmit={save} className="rounded-2xl border border-oak-100 bg-white p-4 space-y-3 shadow-card">
          <div className="grid sm:grid-cols-2 gap-3">
            <input className="input" required placeholder="Name EN" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className="input" placeholder="Nombre ES" value={form.nameEs} onChange={(e) => setForm({ ...form, nameEs: e.target.value })} />
            <input className="input" required type="number" placeholder="Price €" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            <input className="input" type="number" placeholder="Stock" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
            <input className="input sm:col-span-2" placeholder="Colors (comma)" value={form.colors} onChange={(e) => setForm({ ...form, colors: e.target.value })} />
            <textarea className="input sm:col-span-2 min-h-[70px]" placeholder="Description EN" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <textarea className="input sm:col-span-2 min-h-[70px]" placeholder="Descripción ES" value={form.descriptionEs} onChange={(e) => setForm({ ...form, descriptionEs: e.target.value })} />
            <div className="sm:col-span-2 space-y-2">
              <label className="label">{lang === 'es' ? 'Fotos del producto' : 'Product photos'}</label>
              <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-oak-200 bg-oak-50/50 px-4 py-6 cursor-pointer hover:border-oak-400 min-h-[100px]">
                <span className="text-sm font-medium text-oak-800">+ {lang === 'es' ? 'Añadir fotos' : 'Add photos'}</span>
                <span className="text-xs text-oak-500">{lang === 'es' ? 'Varias a la vez · JPG/PNG/WebP' : 'Multiple · JPG/PNG/WebP'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={async (e) => {
                    const files = e.target.files
                    if (!files?.length) return
                    setErr('')
                    setMsg(lang === 'es' ? 'Subiendo…' : 'Uploading…')
                    try {
                      const { urls, errors } = await uploadProductImages(files, editing === 'new' ? 'new' : editing)
                      const prev = form.images ? form.images.split('\n').filter(Boolean) : []
                      setForm({ ...form, images: [...prev, ...urls].join('\n') })
                      if (errors.length) setErr(errors.map((x) => x.name + ': ' + x.error).join('; '))
                      else setMsg(lang === 'es' ? 'Fotos subidas' : 'Photos uploaded')
                    } catch (ex) {
                      setErr(ex.message)
                    }
                    e.target.value = ''
                  }}
                />
              </label>
              {form.images && (
                <div className="flex flex-wrap gap-2">
                  {form.images.split('\n').filter(Boolean).map((url, i) => (
                    <div key={url + i} className="relative w-16 h-16 rounded-lg overflow-hidden border border-oak-100">
                      <img src={url} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        className="absolute top-0 right-0 bg-black/60 text-white text-[10px] px-1"
                        onClick={() => {
                          const list = form.images.split('\n').filter(Boolean).filter((_, j) => j !== i)
                          setForm({ ...form, images: list.join('\n') })
                        }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="flex gap-4 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} /> Featured</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} /> Published</label>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary text-sm">{lang === 'es' ? 'Guardar' : 'Save'}</button>
            <button type="button" className="btn-secondary text-sm" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="space-y-2">
        {loading && <p className="text-sm text-oak-400">Loading…</p>}
        {filtered.map((p) => (
          <div key={p.id} className="rounded-2xl border border-oak-100 bg-white p-3 flex flex-wrap items-center gap-3 shadow-card">
            <div className="w-12 h-12 rounded-lg bg-oak-50 overflow-hidden shrink-0">
              {p.images?.[0] && <img src={p.images[0]} alt="" className="w-full h-full object-cover" />}
            </div>
            <div className="flex-1 min-w-[120px]">
              <p className="font-medium text-sm">{p.nameEs || p.name}</p>
              <p className="text-xs text-oak-500">
                {formatPrice(p.price)} · stock {p.stock}
                {p.stock < 3 ? ' ⚠' : ''} · {p.published ? 'live' : 'hidden'}
              </p>
            </div>
            <input
              type="number"
              className="w-20 input py-1"
              value={p.stock}
              onChange={(e) => setStock(p.id, parseInt(e.target.value, 10) || 0)}
            />
            <button type="button" className="p-2 rounded-lg hover:bg-oak-50" onClick={() => startEdit(p)}>
              <Pencil className="w-4 h-4" />
            </button>
            <button type="button" className="p-2 rounded-lg hover:bg-red-50 text-red-600" onClick={() => remove(p.id)}>
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
        {!loading && !filtered.length && (
          <p className="text-center text-sm text-oak-400 py-10">
            {lang === 'es' ? 'Sin productos. Añade el primero.' : 'No products. Add the first one.'}
          </p>
        )}
      </div>
    </div>
  )
}

function OrdersPanel({ lang }) {
  const [orders, setOrders] = useState([])
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      setOrders(await fetchOrders())
    } catch (e) {
      setErr(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const setStatus = async (id, status) => {
    try {
      await updateOrderStatus(id, status)
      await load()
    } catch (e) {
      setErr(e.message)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <h1 className="font-display text-2xl font-semibold flex-1">
          {lang === 'es' ? 'Pedidos' : 'Orders'}
        </h1>
        <button type="button" onClick={load} className="btn-secondary text-sm">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>
      {err && <p className="text-sm text-red-600">{err}</p>}
      {loading && <p className="text-sm text-oak-400">Loading…</p>}
      <div className="space-y-3">
        {orders.map((o) => (
          <div key={o.id} className="rounded-2xl border border-oak-100 bg-white p-4 shadow-card">
            <div className="flex flex-wrap justify-between gap-2 mb-2">
              <div>
                <p className="font-semibold text-sm">{o.order_number}</p>
                <p className="text-xs text-oak-500">
                  {o.customer_name} · {o.customer_phone}
                </p>
              </div>
              <p className="font-semibold">{formatPrice((o.total_cents || 0) / 100)}</p>
            </div>
            <p className="text-xs text-oak-500 mb-2">{o.delivery_address}</p>
            <ul className="text-xs text-oak-600 mb-3 space-y-0.5">
              {(o.order_items || []).map((it) => (
                <li key={it.id}>
                  {it.product_name} ×{it.quantity}
                  {it.color ? ` (${it.color})` : ''} — {formatPrice((it.line_total_cents || 0) / 100)}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2 items-center">
              <select
                className="input py-1.5 text-sm w-auto"
                value={o.status}
                onChange={(e) => setStatus(o.id, e.target.value)}
              >
                {['pending', 'confirmed', 'processing', 'ready_for_delivery', 'dispatched', 'completed', 'cancelled'].map(
                  (s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  )
                )}
              </select>
              <a
                className="text-sm text-oak-700 underline"
                href={`https://wa.me/${String(o.customer_phone || '').replace(/\D/g, '')}`}
                target="_blank"
                rel="noreferrer"
              >
                WhatsApp
              </a>
              <span className="text-xs text-oak-400 ml-auto">
                {new Date(o.created_at).toLocaleString()}
              </span>
            </div>
          </div>
        ))}
        {!loading && !orders.length && (
          <p className="text-sm text-oak-400 text-center py-10">
            {lang === 'es' ? 'Aún no hay pedidos.' : 'No orders yet.'}
          </p>
        )}
      </div>
    </div>
  )
}

function EmployeesPanel({ lang, user }) {
  const [list, setList] = useState([])
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')

  const load = async () => {
    try {
      setList(await fetchStaffList())
    } catch (e) {
      setErr(e.message)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const togglePerm = async (userId, key, value) => {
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
      await load()
      setInfo(lang === 'es' ? 'Permisos actualizados' : 'Permissions updated')
    } catch (e) {
      setErr(e.message + ' — owner profile + RLS required')
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-semibold">
        {lang === 'es' ? 'Empleados' : 'Employees'}
      </h1>
      <div className="rounded-2xl border border-oak-100 bg-white p-4 text-sm text-oak-600 shadow-card">
        <p className="font-medium text-oak-900 mb-1">
          {lang === 'es' ? 'Cómo invitar (Clerk)' : 'How to invite (Clerk)'}
        </p>
        <ol className="list-decimal pl-4 space-y-1">
          <li>{lang === 'es' ? 'Dashboard Clerk → Users → Invite' : 'Clerk Dashboard → Users → Invite'}</li>
          <li>{lang === 'es' ? 'El empleado acepta y entra en /admin' : 'Employee accepts and opens /admin'}</li>
          <li>
            {lang === 'es'
              ? 'Aquí el propietario marca permisos (products, orders…)'
              : 'Here the owner toggles permissions (products, orders…)'}
          </li>
        </ol>
        <p className="mt-2 text-xs text-oak-400">
          {lang === 'es'
            ? 'Invitaciones por email usan la API de Clerk (sin secret key en el navegador).'
            : 'Email invites use Clerk’s dashboard/API (no secret key in the browser).'}
        </p>
      </div>
      {err && <p className="text-sm text-red-600">{err}</p>}
      {info && <p className="text-sm text-emerald-700">{info}</p>}
      <div className="space-y-3">
        {list.map((p) => (
          <div key={p.id} className="rounded-2xl border border-oak-100 bg-white p-4 shadow-card">
            <div className="flex justify-between gap-2 mb-2">
              <div>
                <p className="font-semibold text-sm">{p.full_name || p.email || p.id}</p>
                <p className="text-xs text-oak-500">{p.email}</p>
              </div>
              <span className="text-xs font-semibold uppercase chip">{p.role}</span>
            </div>
            {p.role === 'staff' && (
              <div className="flex flex-wrap gap-2 text-xs">
                {['products', 'inventory', 'orders', 'customers', 'deliveries', 'website'].map((k) => (
                  <label key={k} className="flex items-center gap-1 border border-oak-100 rounded-full px-2 py-1">
                    <input
                      type="checkbox"
                      checked={!!p.permissions?.[k]}
                      onChange={(e) => togglePerm(p.id, k, e.target.checked)}
                    />
                    {k}
                  </label>
                ))}
              </div>
            )}
          </div>
        ))}
        {!list.length && (
          <p className="text-sm text-oak-400">
            {lang === 'es'
              ? 'Nadie en profiles aún. Entra como propietario primero.'
              : 'No profiles yet. Sign in as owner first.'}
          </p>
        )}
      </div>
    </div>
  )
}

function SettingsPanel({ lang }) {
  const [form, setForm] = useState(null)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    fetchBusinessSettings().then((d) =>
      setForm(
        d || {
          business_name: 'Beds & Sofas Spain',
          whatsapp_number: '34693477440',
          email: '',
          address_line: '',
          city: '',
        }
      )
    )
  }, [])

  const save = async (e) => {
    e.preventDefault()
    try {
      await updateBusinessSettings(form)
      setMsg(lang === 'es' ? 'Guardado' : 'Saved')
    } catch (ex) {
      setErr(ex.message)
    }
  }

  if (!form) return <p className="text-sm text-oak-400">Loading…</p>

  return (
    <form onSubmit={save} className="space-y-4 max-w-lg">
      <h1 className="font-display text-2xl font-semibold">
        {lang === 'es' ? 'Ajustes del negocio' : 'Business settings'}
      </h1>
      {['business_name', 'whatsapp_number', 'email', 'address_line', 'city'].map((k) => (
        <div key={k}>
          <label className="label">{k}</label>
          <input
            className="input"
            value={form[k] || ''}
            onChange={(e) => setForm({ ...form, [k]: e.target.value })}
          />
        </div>
      ))}
      {msg && <p className="text-sm text-emerald-700">{msg}</p>}
      {err && <p className="text-sm text-red-600">{err}</p>}
      <button type="submit" className="btn-primary">
        {lang === 'es' ? 'Guardar' : 'Save'}
      </button>
    </form>
  )
}

function AdminApp() {
  const { user } = useUser()
  const { getToken } = useAuth()
  const { lang, refreshProducts } = useStore()
  const [tab, setTab] = useState('overview')
  const [profile, setProfile] = useState(null)
  const [perms, setPerms] = useState(null)
  const [bootMsg, setBootMsg] = useState('')

  useEffect(() => {
    if (!user?.id) return
    setSupabaseClerkToken(getToken)
  }, [user?.id, getToken])

  useEffect(() => {
    if (!user?.id) return
    ;(async () => {
      let p = await getProfile(user.id)
      if (!p || p.role === 'customer') {
        const boot = await tryBootstrapOwner(user)
        if (boot.ok) setBootMsg(lang === 'es' ? 'Cuenta propietaria creada' : 'Owner account created')
        p = await getProfile(user.id)
      }
      setProfile(p)
      if (p?.role === 'staff') setPerms(await getStaffPermissions(user.id))
    })()
  }, [user, lang])

  const isOwner = profile?.role === 'owner'
  const isStaff = profile?.role === 'staff' || isOwner

  if (!isStaff && profile) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F4F1EC]">
        <div className="rounded-2xl bg-white border border-oak-100 p-8 max-w-md text-center shadow-card">
          <h1 className="font-display text-xl font-semibold mb-2">
            {lang === 'es' ? 'Sin acceso de administración' : 'No admin access'}
          </h1>
          <p className="text-sm text-oak-600 mb-4">
            {lang === 'es'
              ? 'Tu cuenta no es propietario ni personal. Pide una invitación al dueño.'
              : 'Your account is not owner or staff. Ask the owner for an invite.'}
          </p>
          <Link to="/" className="btn-primary">
            Store
          </Link>
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-oak-500 bg-[#F4F1EC]">
        Loading profile…
      </div>
    )
  }

  return (
    <Shell tab={tab} setTab={setTab} isOwner={isOwner} perms={perms} lang={lang}>
      {bootMsg && <p className="text-sm text-emerald-700 mb-3">{bootMsg}</p>}
      {tab === 'overview' && <Overview lang={lang} isOwner={isOwner} perms={perms} />}
      {tab === 'products' && canAccess('products', { isOwner, perms }) && (
        <ProductsPanel lang={lang} user={user} refreshStore={refreshProducts} />
      )}
      {tab === 'orders' && canAccess('orders', { isOwner, perms }) && <OrdersPanel lang={lang} />}
      {tab === 'employees' && isOwner && <EmployeesPanel lang={lang} user={user} />}
      {tab === 'settings' && isOwner && <SettingsPanel lang={lang} />}
    </Shell>
  )
}

function LoginScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#F4F1EC]">
      <div className="rounded-3xl bg-white border border-oak-100 shadow-lift p-8 max-w-sm w-full text-center">
        <div className="h-14 w-14 rounded-2xl bg-oak-700 text-white mx-auto mb-4 flex items-center justify-center font-bold">
          BS
        </div>
        <h1 className="font-display text-xl font-semibold mb-2">Beds & Sofas Admin</h1>
        <p className="text-sm text-oak-500 mb-6">Sign in with Google to manage the store</p>
        <SignInButton mode="modal">
          <button type="button" className="btn-primary w-full">
            Continue with Google
          </button>
        </SignInButton>
        <Link to="/" className="block mt-4 text-xs text-oak-400 hover:text-oak-700">
          ← Customer store
        </Link>
      </div>
    </div>
  )
}

function SetupScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#F4F1EC]">
      <div className="rounded-2xl bg-white border p-8 max-w-md text-center">
        <h1 className="font-semibold mb-2">Clerk key missing</h1>
        <p className="text-sm text-oak-500">Set VITE_CLERK_PUBLISHABLE_KEY in Vercel / .env</p>
      </div>
    </div>
  )
}

export default function Admin() {
  if (!hasClerk) return <SetupScreen />
  return (
    <>
      <SignedOut>
        <LoginScreen />
      </SignedOut>
      <SignedIn>
        <AdminApp />
      </SignedIn>
    </>
  )
}
