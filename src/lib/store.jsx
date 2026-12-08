import { WHATSAPP_NUMBER } from './config'
import { createContext, useContext, useEffect, useMemo, useState, useCallback, useRef } from 'react'
import {
  fetchPublishedProducts,
  createVerifiedOrder,
  subscribeProducts,
} from './supabase'
import { fetchCategories } from './categories'

const Ctx = createContext(null)
const WHATSAPP = WHATSAPP_NUMBER
const CART_KEY = 'bs_cart_v2'
const LANG_KEY = 'bs_lang_v2'

export function StoreProvider({ children }) {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY) || '[]')
    } catch {
      return []
    }
  })
  const [lang, setLang] = useState(() => localStorage.getItem(LANG_KEY) || 'es')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [priceNotices, setPriceNotices] = useState([])
  const prevPrices = useRef({})

  const refreshProducts = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const [list, cats] = await Promise.all([
        fetchPublishedProducts(),
        fetchCategories().catch(() => []),
      ])
      setProducts(Array.isArray(list) ? list : [])
      setCategories(Array.isArray(cats) ? cats : [])
    } catch (e) {
      console.error(e)
      setLoadError(e.message || 'Failed to load products')
      setProducts([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshProducts()
  }, [refreshProducts])

  // Live sync from Supabase
  useEffect(() => {
    const unsub = subscribeProducts(() => {
      refreshProducts()
    })
    return unsub
  }, [refreshProducts])

  // Cart price / stock sync when products change
  useEffect(() => {
    if (!products.length) return
    const byId = Object.fromEntries(products.map((p) => [p.id, p]))
    const notices = []
    setCart((prev) =>
      prev
        .map((item) => {
          const p = byId[item.id]
          if (!p) {
            notices.push({ type: 'gone', name: item.nameEs || item.name })
            return null
          }
          if (p.price !== item.price) {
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
          if (max < 1) {
            notices.push({ type: 'oos', name: item.nameEs || item.name })
            return null
          }
          return {
            ...item,
            price: p.price,
            name: p.name,
            nameEs: p.nameEs,
            image: p.images?.[0] || item.image,
            maxStock: max,
            qty: Math.max(1, qty),
          }
        })
        .filter(Boolean)
    )
    if (notices.length) setPriceNotices(notices)
    prevPrices.current = Object.fromEntries(products.map((p) => [p.id, p.price]))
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

  const addToCart = (product, qty = 1, color = null) => {
    if (!product?.stock || product.stock < 1) return
    setCart((prev) => {
      const key = `${product.id}_${color || 'default'}`
      const existing = prev.find((i) => i.key === key)
      const max = product.stock
      if (existing) {
        const nextQty = Math.min(existing.qty + qty, max)
        return prev.map((i) => (i.key === key ? { ...i, qty: nextQty } : i))
      }
      return [
        ...prev,
        {
          key,
          id: product.id,
          name: product.name,
          nameEs: product.nameEs,
          price: product.price,
          image: product.images?.[0],
          color,
          qty: Math.min(qty, max),
          maxStock: max,
        },
      ]
    })
  }

  const updateQty = (key, qty) => {
    if (qty < 1) {
      setCart((p) => p.filter((i) => i.key !== key))
      return
    }
    setCart((p) =>
      p.map((i) => {
        if (i.key !== key) return i
        const max = i.maxStock ?? 99
        return { ...i, qty: Math.min(qty, max) }
      })
    )
  }

  const removeFromCart = (key) => setCart((p) => p.filter((i) => i.key !== key))
  const clearCart = () => setCart([])
  const clearPriceNotices = () => setPriceNotices([])

  const cartTotal = useMemo(
    () => cart.reduce((s, i) => s + i.price * i.qty, 0),
    [cart]
  )
  const cartCount = useMemo(() => cart.reduce((s, i) => s + i.qty, 0), [cart])

  /**
   * Secure order: verify prices from Supabase, save order, then open WhatsApp
   * with order reference (not client-only prices).
   */
  const placeWhatsAppOrder = async (customer) => {
    if (!cart.length) throw new Error('Empty cart')
    const verified = await createVerifiedOrder({
      items: cart.map((i) => ({ id: i.id, qty: i.qty, color: i.color })),
      customer,
    })

    const lines = verified.items.map((i) => {
      const c = i.color ? ` (${i.color})` : ''
      return `• ${i.name}${c} ×${i.qty} — €${i.lineEuros}`
    })

    const msg = [
      lang === 'es' ? 'Hola, quiero confirmar este pedido:' : 'Hello, I want to confirm this order:',
      '',
      `${lang === 'es' ? 'Referencia' : 'Reference'}: ${verified.orderNumber}`,
      '',
      ...lines,
      '',
      `Total verificado: €${verified.totalEuros}`,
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
        ? 'Importante: el total oficial es el de la referencia en el sistema. Este mensaje es una solicitud, no un pago.'
        : 'Important: the official total is the one stored with this reference. This is a request, not a payment.',
    ]
      .filter(Boolean)
      .join('\n')

    const url = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`
    return { url, orderNumber: verified.orderNumber, totalEuros: verified.totalEuros }
  }

  // legacy helper (prefer placeWhatsAppOrder)
  const buildWhatsAppUrl = (customer) => {
    const lines = cart.map((i) => {
      const label = lang === 'es' && i.nameEs ? i.nameEs : i.name
      const c = i.color ? ` (${i.color})` : ''
      return `• ${label}${c} ×${i.qty}`
    })
    const msg = [
      lang === 'es' ? 'Hola, consulta de pedido:' : 'Hello, order enquiry:',
      ...lines,
      `Total orientativo: €${cartTotal}`,
      `${customer.name} / ${customer.phone}`,
    ].join('\n')
    return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`
  }

  return (
    <Ctx.Provider
      value={{
        products,
        setProducts,
        categories,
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
        lang,
        setLang,
        search,
        setSearch,
        category,
        setCategory,
        buildWhatsAppUrl,
        placeWhatsAppOrder,
        priceNotices,
        clearPriceNotices,
        distats: null,
        WHATSAPP,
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
