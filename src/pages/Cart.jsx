import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Minus,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  MessageCircle,
  ArrowLeft,
  WifiOff,
  Copy,
  Check,
  ShoppingCart,
} from 'lucide-react'
import { useStore } from '../lib/store'
import { formatPrice } from '../lib/products'
import { formatSupabaseError } from '../lib/supabase'
import { usePageSeo } from '../lib/seo'
import FurniturePlaceholder from '../components/FurniturePlaceholder'

export default function Cart() {
  const {
    cart,
    updateQty,
    removeFromCart,
    cartTotal,
    lang,
    isOnline,
    revalidateCart,
    placeWhatsAppOrder,
    priceNotices,
    clearPriceNotices,
  } = useStore()

  usePageSeo({
    title: lang === 'es' ? 'Carrito · Beds & Sofas Spain' : 'Cart · Beds & Sofas Spain',
    description:
      lang === 'es'
        ? 'Revisa tu carrito con precios verificados y finaliza tu solicitud por WhatsApp.'
        : 'Review your cart with verified live prices and complete your order request via WhatsApp.',
    canonicalPath: '/cart',
  })

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    notes: '',
  })
  const [sending, setSending] = useState(false)
  const [err, setErr] = useState('')
  const [confirmUpdatedPrices, setConfirmUpdatedPrices] = useState(false)
  const [orderDone, setOrderDone] = useState(null)
  const [copiedMsg, setCopiedMsg] = useState(false)

  const valid = form.name.trim() && form.phone.trim() && form.address.trim()

  const handleCopySummary = async () => {
    if (!orderDone?.message) return
    try {
      await navigator.clipboard?.writeText(orderDone.message)
      setCopiedMsg(true)
      setTimeout(() => setCopiedMsg(false), 2400)
    } catch {
      // ignore clipboard errors
    }
  }

  const onCheckout = async (e) => {
    e.preventDefault()
    if (sending) return
    setErr('')

    if (!isOnline) {
      setErr(
        lang === 'es'
          ? 'Sin conexión a internet. Conéctate para verificar precios, stock y registrar tu pedido.'
          : 'No internet connection. Reconnect to verify live prices, stock and register your order.'
      )
      return
    }

    if (!valid) {
      setErr(
        lang === 'es'
          ? 'Completa nombre, teléfono y dirección de entrega.'
          : 'Name, phone and delivery address are required.'
      )
      return
    }
    if (!/^[+0-9\s()-]{8,20}$/.test(form.phone.trim())) {
      setErr(lang === 'es' ? 'Teléfono no válido.' : 'Invalid phone number.')
      return
    }

    try {
      setSending(true)

      const check = await revalidateCart()
      if (check.needsConfirmation) {
        setConfirmUpdatedPrices(true)
        setSending(false)
        return
      }
      if (check.emptyAfterSync) {
        setSending(false)
        return
      }

      const result = await placeWhatsAppOrder(form)
      setConfirmUpdatedPrices(false)
      setOrderDone(result)
    } catch (ex) {
      setErr(
        formatSupabaseError(
          ex,
          lang === 'es' ? 'No se pudo registrar el pedido.' : 'Could not create order.',
          lang
        )
      )
    } finally {
      setSending(false)
    }
  }

  if (orderDone) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12">
        <div className="plate p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-oak-900">
                {lang === 'es' ? 'Solicitud registrada en tienda' : 'Order request saved in store'}
              </h1>
              <p className="text-sm text-oak-600 mt-1">
                {lang === 'es' ? 'Referencia:' : 'Reference:'}{' '}
                <strong className="text-oak-900 tabular-nums">{orderDone.orderNumber}</strong>
              </p>
              {orderDone.stockState === 'reserved' && (
                <p className="text-xs text-oak-500 mt-1">
                  {lang === 'es'
                    ? 'Stock reservado temporalmente. Falta enviar el mensaje en WhatsApp para que nuestro equipo lo confirme.'
                    : 'Stock is temporarily reserved. Send the WhatsApp message below so our showroom team can confirm.'}
                </p>
              )}
            </div>
          </div>

          <div className="border-t border-b border-oak-200/80 py-4 space-y-2 text-sm">
            {orderDone.items?.map((item, idx) => (
              <div key={idx} className="flex justify-between gap-3">
                <span className="text-oak-700">
                  {item.name}
                  {[item.color, item.size].filter(Boolean).length > 0 &&
                    ` (${[item.color, item.size].filter(Boolean).join(', ')})`}
                  {' ×'}
                  {item.qty}
                </span>
                <span className="font-medium text-oak-900 tabular-nums">
                  {formatPrice(item.lineEuros)}
                </span>
              </div>
            ))}
            <div className="flex justify-between items-center pt-2 border-t border-oak-200/80 font-semibold text-base tabular-nums">
              <span>{lang === 'es' ? 'Total verificado' : 'Verified total'}</span>
              <span>{formatPrice(orderDone.totalEuros)}</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <a
              href={orderDone.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary w-full"
            >
              <MessageCircle className="w-4 h-4" />
              {lang === 'es' ? 'Finalizar pedido por WhatsApp' : 'Checkout with WhatsApp'}
            </a>

            <button
              type="button"
              onClick={handleCopySummary}
              className="btn-secondary w-full text-xs sm:text-sm"
            >
              {copiedMsg ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
              {copiedMsg
                ? lang === 'es'
                  ? 'Resumen copiado al portapapeles'
                  : 'Order summary copied'
                : lang === 'es'
                  ? 'Copiar resumen por si no se abre WhatsApp'
                  : 'Copy message if WhatsApp does not open'}
            </button>
          </div>

          <div className="text-center pt-2">
            <Link to="/shop" className="text-sm text-oak-700 hover:text-oak-900 underline underline-offset-4">
              {lang === 'es' ? 'Seguir comprando' : 'Continue shopping'}
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (!cart.length) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="plate p-10 space-y-4">
          <div className="w-12 h-12 rounded-md bg-linen-200 mx-auto flex items-center justify-center text-oak-600">
            <ShoppingCart className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-oak-900">
            {lang === 'es' ? 'Tu carrito está vacío' : 'Your cart is empty'}
          </h1>
          <p className="text-sm text-oak-500">
            {lang === 'es'
              ? 'Explora nuestras camas, colchones y sofás para empezar.'
              : 'Browse our beds, mattresses and sofas to get started.'}
          </p>
          {priceNotices?.length > 0 && (
            <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 text-left">
              {priceNotices.map((n, i) => (
                <p key={i}>
                  {n.name}:{' '}
                  {n.type === 'oos'
                    ? lang === 'es'
                      ? 'agotado'
                      : 'out of stock'
                    : lang === 'es'
                      ? 'no disponible'
                      : 'unavailable'}
                </p>
              ))}
            </div>
          )}
          <Link to="/shop" className="btn-primary inline-flex">
            {lang === 'es' ? 'Explorar catálogo' : 'Explore catalogue'}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-oak-200/80">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-oak-500 mb-1">
            {lang === 'es' ? 'Tramitación segura' : 'Verified Checkout'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-oak-900">
            {lang === 'es' ? 'Carrito y pedido' : 'Cart & checkout'}
          </h1>
        </div>
        <Link
          to="/shop"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-oak-700 hover:text-oak-950 underline underline-offset-4"
        >
          <ArrowLeft className="w-4 h-4" />
          {lang === 'es' ? 'Seguir comprando' : 'Continue shopping'}
        </Link>
      </div>

      {!isOnline && (
        <div className="plate border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 flex items-start gap-2.5">
          <WifiOff className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">
              {lang === 'es' ? 'Sin conexión a internet' : 'Offline mode'}
            </p>
            <p className="text-xs sm:text-sm text-amber-900 mt-0.5">
              {lang === 'es'
                ? 'Tu carrito se conserva guardado, pero debes reconectarte para verificar precios actualizados, disponibilidad real y enviar el pedido.'
                : 'Your cart is saved locally, but you must reconnect to verify current prices, live stock and place your order.'}
            </p>
          </div>
        </div>
      )}

      {(priceNotices?.length > 0 || confirmUpdatedPrices) && (
        <div className="plate border-amber-300 bg-amber-50 p-4 sm:p-5 text-sm text-amber-950 space-y-2">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1 flex-1">
              <p className="font-semibold">
                {lang === 'es'
                  ? 'Hemos actualizado tu carrito con precios y stock oficiales'
                  : 'We updated your cart with current store prices and stock'}
              </p>
              <ul className="list-disc pl-4 space-y-1 text-xs sm:text-sm">
                {priceNotices.map((n, i) => (
                  <li key={i}>
                    <strong>{n.name}</strong>:{' '}
                    {n.type === 'price' && `${formatPrice(n.from)} → ${formatPrice(n.to)}`}
                    {n.type === 'stock' &&
                      (lang === 'es'
                        ? `cantidad ajustada al stock disponible (${n.max})`
                        : `quantity adjusted to available stock (${n.max})`)}
                    {n.type === 'oos' && (lang === 'es' ? 'agotado (retirado)' : 'out of stock (removed)')}
                    {n.type === 'gone' && (lang === 'es' ? 'ya no disponible (retirado)' : 'no longer available (removed)')}
                  </li>
                ))}
              </ul>
              <p className="text-xs text-amber-900 pt-1">
                {lang === 'es'
                  ? 'Revisa el nuevo total y pulsa confirmar para continuar con el pedido.'
                  : 'Please review the updated total and click confirm to continue.'}
              </p>
            </div>
          </div>
          {!confirmUpdatedPrices && (
            <button type="button" onClick={clearPriceNotices} className="text-xs font-medium underline">
              {lang === 'es' ? 'Entendido' : 'Dismiss'}
            </button>
          )}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left: Itemized Cart List */}
        <div className="lg:col-span-7 bg-white border border-oak-200/80 rounded-lg divide-y divide-oak-100">
          {cart.map((item) => (
            <div key={item.key} className="p-4 sm:p-5 flex gap-4 items-start sm:items-center">
              <Link
                to={`/product/${item.id}`}
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-md bg-linen-200 overflow-hidden shrink-0 flex items-center justify-center border border-oak-100"
              >
                {item.image ? (
                  <img
                    src={item.image}
                    alt={lang === 'es' && item.nameEs ? item.nameEs : item.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <FurniturePlaceholder className="!p-2" />
                )}
              </Link>
              <div className="flex-1 min-w-0">
                <Link
                  to={`/product/${item.id}`}
                  className="font-display text-lg sm:text-xl font-semibold text-oak-900 truncate block hover:underline"
                >
                  {lang === 'es' && item.nameEs ? item.nameEs : item.name}
                </Link>
                {(item.color || item.size) && (
                  <p className="text-xs text-oak-500 mt-0.5">
                    {[item.color, item.size].filter(Boolean).join(' · ')}
                  </p>
                )}
                <div className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 tabular-nums">
                  <p className="text-sm font-semibold text-oak-900">
                    {isOnline
                      ? formatPrice(item.price * item.qty)
                      : lang === 'es'
                        ? 'Precio por verificar online'
                        : 'Price verified when online'}
                  </p>
                  {isOnline && (
                    <span className="text-xs text-oak-500">
                      {lang === 'es'
                        ? `Precio unitario: ${formatPrice(item.price)}`
                        : `Unit price: ${formatPrice(item.price)}`}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 mt-3">
                  <div className="inline-flex items-center border border-oak-200 rounded-md bg-white">
                    <button
                      type="button"
                      className="p-2 min-h-[38px] min-w-[38px] flex items-center justify-center hover:bg-linen-100"
                      onClick={() => {
                        setConfirmUpdatedPrices(false)
                        updateQty(item.key, item.qty - 1)
                      }}
                      aria-label={lang === 'es' ? 'Reducir cantidad' : 'Decrease quantity'}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-sm w-8 text-center font-medium tabular-nums">{item.qty}</span>
                    <button
                      type="button"
                      className="p-2 min-h-[38px] min-w-[38px] flex items-center justify-center hover:bg-linen-100"
                      onClick={() => {
                        setConfirmUpdatedPrices(false)
                        updateQty(item.key, item.qty + 1)
                      }}
                      aria-label={lang === 'es' ? 'Aumentar cantidad' : 'Increase quantity'}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    className="ml-auto inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-oak-500 hover:text-red-700 rounded-md min-h-[38px]"
                    onClick={() => {
                      setConfirmUpdatedPrices(false)
                      removeFromCart(item.key)
                    }}
                    aria-label={lang === 'es' ? 'Eliminar producto' : 'Remove item'}
                  >
                    <Trash2 className="w-4 h-4" />
                    <span className="hidden sm:inline">{lang === 'es' ? 'Eliminar' : 'Remove'}</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Right: Sticky Verified Summary & Delivery Form */}
        <div className="lg:col-span-5 bg-white border border-oak-200/80 rounded-lg p-6 sm:p-7 lg:sticky lg:top-24 space-y-4">
          <div className="space-y-2 pb-4 border-b border-oak-200/80">
            <div className="flex justify-between text-xs text-oak-500 tabular-nums">
              <span>{lang === 'es' ? 'Subtotal productos' : 'Items subtotal'}</span>
              <span>{isOnline ? formatPrice(cartTotal) : '—'}</span>
            </div>
            <div className="flex justify-between text-xs text-oak-500">
              <span>{lang === 'es' ? 'Entrega y montaje local' : 'Local delivery & assembly'}</span>
              <span>{lang === 'es' ? 'Confirmado en WhatsApp' : 'Confirmed via WhatsApp'}</span>
            </div>
            <div className="flex justify-between items-baseline pt-2">
              <span className="text-sm text-oak-700 font-semibold">
                {lang === 'es' ? 'Total verificado' : 'Verified total'}
              </span>
              <span className="font-display text-3xl font-semibold text-oak-900 tabular-nums">
                {isOnline ? formatPrice(cartTotal) : '—'}
              </span>
            </div>
          </div>

          <form onSubmit={onCheckout} className="space-y-3.5">
            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className="label">{lang === 'es' ? 'Nombre completo' : 'Full name'} *</label>
                <input
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="label">{lang === 'es' ? 'Teléfono / WhatsApp' : 'Phone / WhatsApp'} *</label>
                <input
                  className="input"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  required
                />
              </div>
            </div>
            <div>
              <label className="label">{lang === 'es' ? 'Dirección de entrega' : 'Delivery address'} *</label>
              <input
                className="input"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">{lang === 'es' ? 'Email (opcional)' : 'Email (optional)'}</label>
              <input
                className="input"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div>
              <label className="label">{lang === 'es' ? 'Notas de entrega o acceso' : 'Delivery notes'}</label>
              <textarea
                className="input min-h-[80px]"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>

            {err && (
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3.5 py-2.5">
                {err}
              </p>
            )}

            <button
              type="submit"
              disabled={sending || !isOnline}
              className="btn-primary w-full disabled:opacity-50"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              {sending
                ? lang === 'es'
                  ? 'Verificando precios y reservando…'
                  : 'Verifying prices & reserving…'
                : confirmUpdatedPrices
                  ? lang === 'es'
                    ? 'Confirmar precios y finalizar por WhatsApp'
                    : 'Confirm updated prices & checkout with WhatsApp'
                  : lang === 'es'
                    ? 'Finalizar pedido por WhatsApp'
                    : 'Checkout with WhatsApp'}
            </button>

            <p className="text-xs text-oak-500 text-center leading-relaxed">
              {lang === 'es'
                ? 'Los precios y el stock se comprueban directamente en nuestra base de datos antes de abrir WhatsApp.'
                : 'Prices and stock are checked directly against our live database before opening WhatsApp.'}
            </p>
          </form>
        </div>
      </div>
    </div>
  )
}
