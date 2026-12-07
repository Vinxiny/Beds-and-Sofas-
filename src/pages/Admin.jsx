import { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../lib/store'
import { formatPrice } from '../lib/products'
import { fetchAllProductsAdmin, createProduct, updateProduct, archiveProduct } from '../lib/supabase'
import { t } from '../lib/i18n'
import { Plus, Pencil, Trash2, Search, Package } from 'lucide-react'

import { CLERK_PUBLISHABLE_KEY } from '../lib/config'

const CLERK_KEY = CLERK_PUBLISHABLE_KEY
const hasClerk = Boolean(CLERK_KEY && !String(CLERK_KEY).includes('YOUR_'))

// Optional Clerk — only used when key is present (app wrapped in ClerkProvider)
import {
  Show,
  SignInButton,
  UserButton,
  useUser,
} from '@clerk/react'

function AdminShell({ children, showUser }) {
  return (
    <div className="min-h-screen bg-[#1a1614] text-[#F7F3EE]">
      <header className="border-b border-white/10 sticky top-0 z-10 bg-[#1a1614]/95 backdrop-blur">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-[#9A7B4F] flex items-center justify-center text-xs font-bold text-[#1a1614]">
              A
            </div>
            <span className="font-semibold text-sm tracking-wide">
              Beds & Sofas · Admin
            </span>
          </div>
          <div className="flex-1" />
          <Link to="/" className="text-xs text-white/50 hover:text-white transition">
            Customer store →
          </Link>
          {showUser && hasClerk && <UserButton afterSignOutUrl="/admin" />}
        </div>
      </header>
      {children}
    </div>
  )
}

function SetupScreen() {
  return (
    <AdminShell>
      <div className="max-w-md mx-auto px-4 py-24 text-center">
        <Package className="w-10 h-10 mx-auto text-[#9A7B4F] mb-4" />
        <h1 className="text-xl font-semibold mb-2">Clerk setup required</h1>
        <p className="text-sm text-white/50 leading-relaxed mb-6">
          1. Free app at{' '}
          <a href="https://dashboard.clerk.com" target="_blank" rel="noreferrer" className="text-[#D4B896] underline">
            dashboard.clerk.com
          </a>
          <br />
          2. Enable Google
          <br />
          3. Add to <code className="text-[#D4B896]">.env</code>:
          <br />
          <code className="text-[#D4B896] text-xs">VITE_CLERK_PUBLISHABLE_KEY=pk_test_...</code>
          <br />
          4. Restart npm run dev
        </p>
        <p className="text-xs text-white/30 mb-6">Details in ADMIN-SETUP.md</p>
        <Link to="/" className="text-sm text-white/40 hover:text-white">
          ← Back to store
        </Link>
      </div>
    </AdminShell>
  )
}

function LoginScreen() {
  return (
    <AdminShell>
      <div className="max-w-sm mx-auto px-4 py-24 text-center">
        <div className="h-14 w-14 rounded-2xl bg-[#9A7B4F] mx-auto mb-6 flex items-center justify-center">
          <Package className="w-7 h-7 text-[#1a1614]" />
        </div>
        <h1 className="text-xl font-semibold mb-2">Admin access</h1>
        <p className="text-sm text-white/50 mb-8">
          Sign in with Google to manage products and stock
        </p>
        <SignInButton mode="modal">
          <button className="w-full flex items-center justify-center gap-3 rounded-2xl bg-white text-[#1a1614] px-4 py-3.5 text-sm font-semibold hover:bg-[#F7F3EE] transition">
            Continue with Google
          </button>
        </SignInButton>
        <Link to="/" className="inline-block mt-8 text-sm text-white/40 hover:text-white">
          ← Customer store
        </Link>
      </div>
    </AdminShell>
  )
}


function AdminDashboard() {
  const { lang, refreshProducts } = useStore()
  const { user } = useUser()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({
    id: '',
    name: '',
    nameEs: '',
    price: '',
    category: 'furniture',
    colors: '',
    stock: '10',
    description: '',
    descriptionEs: '',
    images: '',
    featured: false,
    published: true,
  })

  const load = async () => {
    setLoading(true)
    setErr('')
    try {
      const list = await fetchAllProductsAdmin()
      setProducts(list)
    } catch (e) {
      setErr(e.message || 'Load failed')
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
    return products.filter((p) => {
      const blob = [p.name, p.nameEs, p.id, p.sku, ...(p.colors || [])]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return blob.includes(s)
    })
  }, [products, q])

  const startEdit = (p) => {
    setEditing(p.id)
    setForm({
      id: p.id,
      name: p.name,
      nameEs: p.nameEs || '',
      price: String(p.price),
      category: p.category,
      colors: (p.colors || []).join(', '),
      stock: String(p.stock ?? 0),
      description: p.description || '',
      descriptionEs: p.descriptionEs || '',
      images: (p.images || []).join('\n'),
      featured: !!p.featured,
      published: p.published !== false,
    })
  }

  const startNew = () => {
    setEditing('new')
    setForm({
      id: '',
      name: '',
      nameEs: '',
      price: '',
      category: 'furniture',
      colors: '',
      stock: '10',
      description: '',
      descriptionEs: '',
      images: '',
      featured: false,
      published: true,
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
      colors: form.colors.split(',').map((c) => c.trim()).filter(Boolean),
      stock: Math.max(0, parseInt(form.stock, 10) || 0),
      description: form.description.trim(),
      descriptionEs: form.descriptionEs.trim(),
      images: form.images.split('\n').map((u) => u.trim()).filter(Boolean),
      featured: form.featured,
      published: form.published,
    }
    try {
      if (editing === 'new') {
        await createProduct(payload)
        setMsg(lang === 'es' ? 'Producto creado' : 'Product created')
      } else {
        await updateProduct(editing, payload)
        setMsg(lang === 'es' ? 'Producto actualizado' : 'Product updated')
      }
      setEditing(null)
      await load()
      refreshProducts()
    } catch (ex) {
      setErr(ex.message || 'Save failed — check owner/staff permissions in Supabase')
    }
  }

  const setStock = async (id, stock) => {
    try {
      await updateProduct(id, { stock: Math.max(0, stock) })
      await load()
      refreshProducts()
    } catch (ex) {
      setErr(ex.message)
    }
  }

  const remove = async (id) => {
    if (!confirm(lang === 'es' ? '¿Eliminar producto?' : 'Delete this product?')) return
    try {
      await archiveProduct(id)
      await load()
      refreshProducts()
      setMsg(lang === 'es' ? 'Producto archivado' : 'Product archived')
    } catch (ex) {
      setErr(ex.message)
    }
  }

  return (
    <AdminShell showUser>
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-xl font-semibold">{t(lang, 'products')} ({products.length})</h1>
            {user && (
              <p className="text-xs text-white/40 mt-0.5">{user.primaryEmailAddress?.emailAddress}</p>
            )}
          </div>
          <div className="flex-1" />
          <button
            type="button"
            onClick={startNew}
            className="inline-flex items-center gap-2 rounded-full bg-[#9A7B4F] hover:bg-[#B8956A] text-[#1a1614] px-5 py-2.5 text-sm font-semibold transition"
          >
            <Plus className="w-4 h-4" />
            {t(lang, 'addProduct')}
          </button>
        </div>

        {msg && <p className="mb-4 text-sm text-emerald-400">{msg}</p>}
        {err && <p className="mb-4 text-sm text-red-400">{err}</p>}
        {loading && <p className="text-white/40 text-sm mb-4">Loading…</p>}

        <div className="relative mb-6">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t(lang, 'searchAdmin')}
            className="w-full rounded-2xl bg-white/5 border border-white/10 pl-11 pr-4 py-3 text-sm outline-none focus:border-[#9A7B4F]"
          />
        </div>

        {editing && (
          <form onSubmit={save} className="rounded-3xl border border-white/10 bg-white/5 p-6 mb-8 space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <input required placeholder="Name (EN)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-xl bg-black/30 border border-white/10 px-3 py-2 text-sm" />
              <input placeholder="Nombre (ES)" value={form.nameEs} onChange={(e) => setForm({ ...form, nameEs: e.target.value })} className="rounded-xl bg-black/30 border border-white/10 px-3 py-2 text-sm" />
              <input required type="number" step="1" placeholder="Price €" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="rounded-xl bg-black/30 border border-white/10 px-3 py-2 text-sm" />
              <input type="number" placeholder="Stock" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="rounded-xl bg-black/30 border border-white/10 px-3 py-2 text-sm" />
              <input placeholder="Colors (comma)" value={form.colors} onChange={(e) => setForm({ ...form, colors: e.target.value })} className="rounded-xl bg-black/30 border border-white/10 px-3 py-2 text-sm sm:col-span-2" />
              <textarea placeholder="Description EN" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="rounded-xl bg-black/30 border border-white/10 px-3 py-2 text-sm sm:col-span-2 min-h-[60px]" />
              <textarea placeholder="Descripción ES" value={form.descriptionEs} onChange={(e) => setForm({ ...form, descriptionEs: e.target.value })} className="rounded-xl bg-black/30 border border-white/10 px-3 py-2 text-sm sm:col-span-2 min-h-[60px]" />
              <textarea placeholder="Image URLs (one per line)" value={form.images} onChange={(e) => setForm({ ...form, images: e.target.value })} className="rounded-xl bg-black/30 border border-white/10 px-3 py-2 text-sm sm:col-span-2 min-h-[60px]" />
            </div>
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} /> Featured</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} /> Published</label>
            </div>
            <div className="flex gap-2">
              <button type="submit" className="rounded-full bg-[#9A7B4F] text-[#1a1614] px-5 py-2 text-sm font-semibold">{t(lang, 'save')}</button>
              <button type="button" onClick={() => setEditing(null)} className="rounded-full border border-white/20 px-5 py-2 text-sm">Cancel</button>
            </div>
          </form>
        )}

        <div className="space-y-2">
          {filtered.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
              <div className="flex-1 min-w-[140px]">
                <p className="font-medium text-sm">{p.nameEs || p.name}</p>
                <p className="text-xs text-white/40">{formatPrice(p.price)} · stock {p.stock}{p.stock < 3 ? ' ⚠' : ''} · {p.published ? 'live' : 'hidden'}</p>
              </div>
              <input
                type="number"
                className="w-20 rounded-lg bg-black/30 border border-white/10 px-2 py-1 text-sm"
                value={p.stock}
                onChange={(e) => setStock(p.id, parseInt(e.target.value, 10) || 0)}
              />
              <button type="button" onClick={() => startEdit(p)} className="p-2 rounded-lg hover:bg-white/10"><Pencil className="w-4 h-4" /></button>
              <button type="button" onClick={() => remove(p.id)} className="p-2 rounded-lg hover:bg-white/10 text-red-300"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
          {!loading && filtered.length === 0 && (
            <p className="text-center text-white/40 py-12 text-sm">No products yet. Add one.</p>
          )}
        </div>
      </div>
    </AdminShell>
  )
}


export default function Admin() {
  if (!hasClerk) return <SetupScreen />

  return (
    <>
      <Show when="signed-out">
        <LoginScreen />
      </Show>

      <Show when="signed-in">
        <AdminDashboard />
      </Show>
    </>
  )
}
