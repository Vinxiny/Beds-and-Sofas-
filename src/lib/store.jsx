import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react'
import { DEFAULT_BUSINESS } from './config'
import {
  fetchPublishedProducts,
  createVerifiedOrder,
  revalidateCartItems,
  subscribeProducts,
  formatSupabaseError,
} from './supabase'
import { fetchCategories } from './categories'
import { fetchBusinessSettings } from './adminApi'

const Ctx = createContext(null)
const CART_KEY = 'bs_cart_v2'
const LANG_KEY = 'bs_lang_v2'

export function StoreProvider({ children }) {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [business, setBusiness] = useState(DEFAULT_BUSINESS)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [cart, setCart] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(CART_KEY) || '[]')
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  })
  const [lang, setLang] = useState(() => localStorage.getItem(LANG_KEY) || 'es')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [priceNotices, setPriceNotices] = useState([])
  const [cartToast, setCartToast] = useState(null)

  const refreshProducts = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const [list, cats, biz] = await Promise.all([
        fetchPublishedProducts(),
        fetchCategories().catch(() => []),
        fetchBusinessSettings().catch(() => null),
      ])
      setProducts(Array.isArray(list) ? list : [])
      setCategories(Array.isArray(cats) ? cats : [])
      if (biz) setBusiness((prev) => ({ ...prev, ...biz }))
    } catch (e) {
      console.error('Storefront load failed:', e)
      setLoadError(formatSupabaseError(e, 'No se pudo cargar el catálogo'))
      setProducts([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshProducts()
  }, [refreshProducts])

  useEffect(() => {
    const unsub = subscribeProducts(() => {
      refreshProducts()
    })
    return unsub
  }, [refreshProducts])

  // Sync cart prices / stock whenever live product catalog updates
  useEffect(() => {
    if (!products.length) return
    const byId = Object.fromEntries(products.map((p) => [p.id, p]))
    const notices = []

    setCart((prev) => {
      if (!prev.length) return prev
      const next = []
      for (const item of prev) {
        const p = byId[item.id]
        if (!p) {
          notices.push({ type: 'gone', name: item.nameEs || item.name })
          continue
        }
        if ((p.stock || 0) < 1) {
          notices.push({ type: 'oos', name: item.nameEs || item.name })
          continue
        }
        if (Math.round(Number(item.price) * 100) !== Math.round(Number(p.price) * 100)) {
          notices.push({
            type: 'price',
            name: item.nameEs || item.name,
            from: item.price,
            to: p.price,
          })
        }
        const max = p.stock
        const qty = Math.min(item.qty, max)
        if (qty < item.qty) {
          notices.push({ type: 'stock', name: item.nameEs || item.name, max })
        }
        next.push({
          ...item,
          price: p.price,
          priceCents: p.priceCents,
          name: p.name,
          nameEs: p.nameEs,
          image: p.images?.[0] || item.image,
          maxStock: max,
          qty: Math.max(1, qty),
        })
      }
      return next
    })

    if (notices.length) setPriceNotices(notices)
  }, [products])

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart))
  }, [cart])

  useEffect(() => {
    localStorage.setItem(LANG_KEY, lang)
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang === 'es' ? 'es' : 'en'
    }
  }, [lang])

  useEffect(() => {
    if (!cartToast) return
    const id = setTimeout(() => setCartToast(null), 2600)
    return () => clearTimeout(id)
  }, [cartToast])

  const addToCart = useCallback((product, qty = 1, color = null, size = null) => {
    if (!product?.stock || product.stock < 1) return false
    const cleanQty = Math.max(1, parseInt(qty, 10) || 1)
    let addedOk = false
    setCart((prev) => {
      const key = `${product.id}_${color || 'default'}_${size || 'default'}`
      const max = product.stock
      const otherVariantsQty = prev
        .filter((i) => i.id === product.id && i.key !== key)
        .reduce((s, i) => s + i.qty, 0)
      const allowedForLine = Math.max(0, max - otherVariantsQty)
      if (allowedForLine < 1) return prev

      addedOk = true
      const existing = prev.find((i) => i.key === key)
      if (existing) {
        const nextQty = Math.min(existing.qty + cleanQty, allowedForLine)
        return prev.map((i) => (i.key === key ? { ...i, qty: nextQty, maxStock: max } : i))
      }
      return [
        ...prev,
        {
          key,
          id: product.id,
          name: product.name,
          nameEs: product.nameEs,
          price: product.price,
          priceCents: product.priceCents,
          image: product.images?.[0] || null,
          color: color || null,
          size: size || null,
          qty: Math.min(cleanQty, allowedForLine),
          maxStock: max,
        },
      ]
    })
    if (addedOk) {
      setCartToast({
        name: product.nameEs || product.name,
        nameEn: product.name || product.nameEs,
      })
    }
    return addedOk
  }, [])

  const updateQty = useCallback((key, qty) => {
    if (qty < 1) {
      setCart((p) => p.filter((i) => i.key !== key))
      return
    }
    setCart((p) => {
      const target = p.find((i) => i.key === key)
      if (!target) return p
      const otherVariantsQty = p
        .filter((i) => i.id === target.id && i.key !== key)
        .reduce((s, i) => s + i.qty, 0)
      const maxForLine = Math.max(1, (target.maxStock ?? 99) - otherVariantsQty)
      return p.map((i) => (i.key === key ? { ...i, qty: Math.min(qty, maxForLine) } : i))
    })
  }, [])

  const removeFromCart = useCallback((key) => setCart((p) => p.filter((i) => i.key !== key)), [])
  const clearCart = useCallback(() => setCart([]), [])
  const clearPriceNotices = useCallback(() => setPriceNotices([]), [])

  const cartTotal = useMemo(
    () => cart.reduce((s, i) => s + Number(i.price || 0) * i.qty, 0),
    [cart]
  )
  const cartCount = useMemo(() => cart.reduce((s, i) => s + i.qty, 0), [cart])

  const whatsappNumber = useMemo(() => {
    const num = String(business?.whatsapp_number || DEFAULT_BUSINESS.whatsapp_number).replace(/\D/g, '')
    return num || DEFAULT_BUSINESS.whatsapp_number
  }, [business])

  /**
   * Revalidate cart against authoritative DB prices before creating order.
   * Returns { needsConfirmation, notices, emptyAfterSync }
   */
  const revalidateCart = useCallback(async () => {
    if (!cart.length) return { needsConfirmation: false, notices: [], emptyAfterSync: true }
    const res = await revalidateCartItems(cart)
    if (res.changed) {
      setCart(res.items)
      setPriceNotices(res.notices)
      return {
        needsConfirmation: true,
        notices: res.notices,
        emptyAfterSync: res.items.length === 0,
      }
    }
    return { needsConfirmation: false, notices: [], emptyAfterSync: false }
  }, [cart])

  /**
   * Secure checkout: creates order with server-reverified prices in Supabase,
   * clears cart on success, and builds a clickable WhatsApp confirmation URL.
   */
  const placeWhatsAppOrder = useCallback(
    async (customer) => {
      if (!cart.length) throw new Error(lang === 'es' ? 'El carrito está vacío' : 'Empty cart')

      const verified = await createVerifiedOrder({
        items: cart.map((i) => ({
          id: i.id,
          qty: i.qty,
          color: i.color || null,
          size: i.size || null,
        })),
        customer,
      })

      const fmtEuro = (val) =>
        new Intl.NumberFormat('es-ES', {
          style: 'currency',
          currency: 'EUR',
          minimumFractionDigits: Number.isInteger(val) ? 0 : 2,
          maximumFractionDigits: 2,
        }).format(val)

      const lines = verified.items.map((i) => {
        const opts = [i.color, i.size].filter(Boolean).join(', ')
        const suffix = opts ? ` (${opts})` : ''
        return `• ${i.name}${suffix} ×${i.qty} — ${fmtEuro(i.lineEuros)}`
      })

      const msg = [
        lang === 'es'
          ? 'Hola, quiero confirmar este pedido en Beds & Sofas:'
          : 'Hello, I want to confirm this order with Beds & Sofas:',
        '',
        `${lang === 'es' ? 'Referencia' : 'Reference'}: ${verified.orderNumber}`,
        '',
        ...lines,
        '',
        `${lang === 'es' ? 'Total verificado' : 'Verified total'}: ${fmtEuro(verified.totalEuros)}`,
        '',
        `${lang === 'es' ? 'Nombre' : 'Name'}: ${customer.name}`,
        `${lang === 'es' ? 'Teléfono' : 'Phone'}: ${customer.phone}`,
        customer.address
          ? `${lang === 'es' ? 'Dirección' : 'Address'}: ${customer.address}`
          : '',
        customer.email ? `Email: ${customer.email}` : '',
        customer.notes
          ? `${lang === 'es' ? 'Notas' : 'Notes'}: ${customer.notes}`
          : '',
        '',
        lang === 'es'
          ? 'Nota: El importe oficial corresponde a los precios verificados en tienda. Solicitud de pedido sujeta a confirmación.'
          : 'Note: Official total reflects verified store prices. Order request pending confirmation.',
      ]
        .filter(Boolean)
        .join('\n')

      const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`
      clearCart()
      clearPriceNotices()
      refreshProducts()

      return {
        url,
        orderNumber: verified.orderNumber,
        totalEuros: verified.totalEuros,
        items: verified.items,
        stockUpdated: verified.stockUpdated,
      }
    },
    [cart, lang, whatsappNumber, clearCart, clearPriceNotices, refreshProducts]
  )

  return (
    <Ctx.Provider
      value={{
        products,
        setProducts,
        categories,
        business,
        whatsappNumber,
        loading,
        loadError,
        refreshProducts,
        cart,
        addToCart,
        updateQty,
        removeFromCart,
        clearCart,
        cartTotal,
        cartCount,
        cartToast,
        setCartToast,
        lang,
        setLang,
        search,
        setSearch,
        category,
        setCategory,
        revalidateCart,
        placeWhatsAppOrder,
        priceNotices,
        clearPriceNotices,
      }}
    >
      {children}
    </Ctx.Provider>
  )
}

export function useStore() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStore outside provider')
  return v
}
