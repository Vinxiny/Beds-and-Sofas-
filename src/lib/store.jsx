import { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react'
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
const COMPARE_KEY = 'bs_compare_v1'

export function StoreProvider({ children }) {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [business, setBusiness] = useState(DEFAULT_BUSINESS)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true
  )
  const [installModalOpen, setInstallModalOpen] = useState(false)
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false)
  const [compareOpen, setCompareOpen] = useState(false)
  const [compareIds, setCompareIds] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(COMPARE_KEY) || '[]')
      return Array.isArray(parsed) ? parsed.slice(0, 3) : []
    } catch {
      return []
    }
  })
  const [cart, setCart] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(CART_KEY) || '[]')
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  })
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY)
      return saved === 'en' || saved === 'es' ? saved : 'es'
    } catch {
      return 'es'
    }
  })
  const langRef = useRef(lang)
  langRef.current = lang
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [priceNotices, setPriceNotices] = useState([])
  const [cartToast, setCartToast] = useState(null)

  const setLang = useCallback((nextLang) => {
    const clean = nextLang === 'en' ? 'en' : 'es'
    setLangState(clean)
    try {
      localStorage.setItem(LANG_KEY, clean)
    } catch {
      // ignore storage failure
    }
  }, [])

  const refreshProducts = useCallback(async () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setLoading(false)
      return
    }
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
      if (biz) {
        setBusiness((prev) => ({
          ...prev,
          ...Object.fromEntries(
            Object.entries(biz).filter(([, v]) => v !== null && v !== undefined && v !== '')
          ),
        }))
        try {
          if (!localStorage.getItem(LANG_KEY) && (biz.default_locale === 'en' || biz.default_locale === 'es')) {
            setLangState(biz.default_locale)
          }
        } catch {
          // ignore
        }
      }
    } catch (e) {
      console.error('Storefront load failed:', e)
      setLoadError(formatSupabaseError(e, 'Could not load catalogue', langRef.current))
      setProducts([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshProducts()
  }, [refreshProducts])

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true)
      refreshProducts()
    }
    const onOffline = () => setIsOnline(false)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [refreshProducts])

  useEffect(() => {
    const unsub = subscribeProducts(() => {
      refreshProducts()
    })
    return unsub
  }, [refreshProducts])

  // Sync cart prices / stock whenever live product catalog updates while online
  useEffect(() => {
    if (!isOnline || loading || loadError) return
    const byId = Object.fromEntries(products.map((p) => [p.id, p]))
    const notices = []

    setCart((prev) => {
      if (!prev.length) return prev
      const next = []
      const allocatedByProduct = {}
      for (const item of prev) {
        const p = byId[item.id]
        if (!p) {
          notices.push({ type: 'gone', name: item.nameEs || item.name })
          continue
        }
        const alreadyAllocated = allocatedByProduct[item.id] || 0
        const remaining = Math.max(0, (p.stock || 0) - alreadyAllocated)
        if (remaining < 1) {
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
        const qty = Math.min(item.qty, remaining)
        if (qty < item.qty) {
          notices.push({ type: 'stock', name: item.nameEs || item.name, max: remaining })
        }
        allocatedByProduct[item.id] = alreadyAllocated + qty
        next.push({
          ...item,
          price: p.price,
          priceCents: p.priceCents,
          name: p.name,
          nameEs: p.nameEs,
          image: p.images?.[0] || item.image,
          maxStock: p.stock,
          qty: Math.max(1, qty),
        })
      }
      return next
    })

    if (notices.length) setPriceNotices(notices)
  }, [products, isOnline, loading, loadError])

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart))
    } catch {
      // ignore storage quota errors
    }
  }, [cart])

  useEffect(() => {
    try {
      localStorage.setItem(COMPARE_KEY, JSON.stringify(compareIds))
    } catch {
      // ignore
    }
  }, [compareIds])

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang === 'es' ? 'es' : 'en'
    }
  }, [lang])

  useEffect(() => {
    if (!cartToast) return
    const id = setTimeout(() => setCartToast(null), 2600)
    return () => clearTimeout(id)
  }, [cartToast])

  const addToCart = useCallback(
    (product, qty = 1, color = null, size = null) => {
      if (!isOnline) return false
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
    },
    [isOnline]
  )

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

  const toggleCompare = useCallback((productId) => {
    if (!productId) return
    setCompareIds((prev) => {
      if (prev.includes(productId)) return prev.filter((id) => id !== productId)
      if (prev.length >= 3) return [...prev.slice(1), productId]
      return [...prev, productId]
    })
  }, [])

  const clearCompare = useCallback(() => {
    setCompareIds([])
    setCompareOpen(false)
  }, [])

  const compareProducts = useMemo(() => {
    const byId = Object.fromEntries(products.map((p) => [p.id, p]))
    return compareIds.map((id) => byId[id]).filter(Boolean)
  }, [products, compareIds])

  const cartTotal = useMemo(
    () => cart.reduce((s, i) => s + Number(i.price || 0) * i.qty, 0),
    [cart]
  )
  const cartCount = useMemo(() => cart.reduce((s, i) => s + i.qty, 0), [cart])

  const whatsappNumber = useMemo(() => {
    const num = String(business?.whatsapp_number || DEFAULT_BUSINESS.whatsapp_number).replace(/\D/g, '')
    return num || DEFAULT_BUSINESS.whatsapp_number
  }, [business])

  const revalidateCart = useCallback(async () => {
    if (!isOnline) {
      throw new Error(
        lang === 'es'
          ? 'Necesitas conexión a internet para verificar precios y stock en vivo.'
          : 'Internet connection required to verify live prices and stock.'
      )
    }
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
  }, [cart, isOnline, lang])

  const placeWhatsAppOrder = useCallback(
    async (customer) => {
      if (!isOnline) {
        throw new Error(
          lang === 'es'
            ? 'Sin conexión. Conéctate antes de enviar tu pedido.'
            : 'Offline. Please reconnect before placing your order.'
        )
      }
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

      const storeLabel = business?.business_name || 'Beds & Sofas Spain'

      const lines = verified.items.map((i) => {
        const opts = [i.color, i.size].filter(Boolean).join(', ')
        const suffix = opts ? ` (${opts})` : ''
        return `• ${i.name}${suffix} ×${i.qty} (${fmtEuro(i.unitEuros)}/ud) — ${fmtEuro(i.lineEuros)}`
      })

      const msg = [
        lang === 'es'
          ? `Hola ${storeLabel}, quiero confirmar esta solicitud de pedido:`
          : `Hello ${storeLabel}, I want to confirm this order request:`,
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
          ? `${lang === 'es' ? 'Dirección de entrega' : 'Delivery address'}: ${customer.address}`
          : '',
        customer.email ? `Email: ${customer.email}` : '',
        customer.notes
          ? `${lang === 'es' ? 'Notas' : 'Notes'}: ${customer.notes}`
          : '',
        '',
        lang === 'es'
          ? 'Nota: El importe oficial corresponde a los precios verificados en tienda. Entrega y pago pendientes de confirmación directa.'
          : 'Note: Official total reflects verified store prices. Delivery schedule and payment pending direct store confirmation.',
      ]
        .filter(Boolean)
        .join('\n')

      const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`
      clearCart()
      clearPriceNotices()
      refreshProducts()

      return {
        url,
        message: msg,
        orderNumber: verified.orderNumber,
        totalEuros: verified.totalEuros,
        items: verified.items,
        stockUpdated: verified.stockUpdated,
        stockState: verified.stockState || 'reserved',
        expiresAt: verified.expiresAt || null,
      }
    },
    [cart, lang, isOnline, whatsappNumber, business?.business_name, clearCart, clearPriceNotices, refreshProducts]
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
        isOnline,
        installModalOpen,
        setInstallModalOpen,
        cartDrawerOpen,
        setCartDrawerOpen,
        compareIds,
        compareProducts,
        compareOpen,
        setCompareOpen,
        toggleCompare,
        clearCompare,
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
