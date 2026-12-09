import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Minus, Plus, Trash2, CheckCircle2, AlertTriangle, MessageCircle } from 'lucide-react'
import { useStore } from '../lib/store'
import { formatPrice } from '../lib/products'
import { formatSupabaseError } from '../lib/supabase'

export default function Cart() {
  const {
    cart,
    updateQty,
    removeFromCart,
    cartTotal,
    lang,
    revalidateCart,
    placeWhatsAppOrder,
    priceNotices,
    clearPriceNotices,
  } = useStore()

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

  const valid = form.name.trim() && form.phone.trim() && form.address.trim()

  const onCheckout = async (e) => {
    e.preventDefault()
    if (sending) return
    setErr('')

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

      // 1. Revalidate authoritative Supabase prices & stock before placing order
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

      // 2. Create verified order atomically in Supabase and clear cart
      const result = await placeWhatsAppOrder(form)
      setConfirmUpdatedPrices(false)
      setOrderDone(result)
    } catch (ex) {
      setErr(formatSupabaseError(ex, lang === 'es' ? 'No se pudo registrar el pedido.' : 'Could not create order.'))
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
                {lang === 'es' ? 'Solicitud de pedido registrada' : 'Order request registered'}
              </h1>
              <p className="text-sm text-oak-600 mt-1">
                {lang === 'es' ? 'Referencia:' : 'Reference:'}{' '}
                <strong className="text-oak-900 tabular-nums">{orderDone.orderNumber}</strong>
              </p>
            </div>
          </div>

          <div className="border-t border-b border-oak-100 py-4 space-y-2 text-sm">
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
            <div className="flex justify-between items-center pt-2 border-t border-oak-100 font-semibold text-base tabular-nums">
              <span>{lang === 'es' ? 'Total verificado' : 'Verified total'}</span>
              <span>{formatPrice(orderDone.totalEuros)}</span>
            </div>
          </div>

          <a
            href={orderDone.url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary w-full"
          >
            <MessageCircle className="w-4 h-4" />
            {lang === 'es' ? 'Enviar confirmación por WhatsApp' : 'Send confirmation on WhatsApp'}
          </a>

          <p className="text-xs text-oak-500 text-center">
            {lang === 'es'
              ? 'Si WhatsApp no se abrió automáticamente, pulsa el botón superior para enviar tu referencia al equipo de La Zenia.'
              : 'If WhatsApp did not open automatically, tap the button above to send your reference to our La Zenia team.'}
          </p>

          <div className="text-center pt-2">
            <Link to="/shop" className="text-sm text-oak-700 hover:text-oak-900 underline underline-offset-2">
              {lang === 'es' ? 'Seguir explorando la tienda' : 'Continue browsing shop'}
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
          <h1 className="font-display text-2xl font-semibold text-oak-900">
            {lang === 'es' ? 'Tu carrito está vacío' : 'Your cart is empty'}
          </h1>
          <p className="text-sm text-oak-500">
            {lang === 'es'
              ? 'Explora nuestras camas, colchones y sofás para empezar.'
              : 'Browse our beds, mattresses and sofas to get started.'}
          </p>
          {priceNotices?.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 text-left">
              {priceNotices.map((n, i) => (
                <p key={i}>
                  {n.name}: {n.type === 'oos' ? (lang === 'es' ? 'agotado' : 'out of stock') : (lang === 'es' ? 'no disponible' : 'unavailable')}
                </p>
              ))}
            </div>
          )}
          <Link to="/shop" className="btn-primary inline-flex">
            {lang === 'es' ? 'Ir a la tienda' : 'Go to shop'}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      <h1 className="font-display text-3xl font-semibold text-oak-900">
        {lang === 'es' ? 'Carrito y pedido' : 'Cart & enquiry'}
      </h1>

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

      <div className="space-y-3">
        {cart.map((item) => (
          <div key={item.key} className="plate p-3.5 sm:p-4 flex gap-3.5 items-center">
            <div className="w-20 h-20 rounded-xl bg-oak-50 overflow-hidden shrink-0">
              {item.image && (
                <img
                  src={item.image}
                  alt={lang === 'es' && item.nameEs ? item.nameEs : item.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <Link
                to={`/product/${item.id}`}
                className="font-display text-lg font-semibold text-oak-900 truncate block hover:underline"
              >
                {lang === 'es' && item.nameEs ? item.nameEs : item.name}
              </Link>
              {(item.color || item.size) && (
                <p className="text-xs text-oak-500">
                  {[item.color, item.size].filter(Boolean).join(' · ')}
                </p>
              )}
              <p className="text-sm font-semibold text-oak-800 mt-1 tabular-nums">
                {formatPrice(item.price * item.qty)}
                {item.qty > 1 && (
                  <span className="text-xs font-normal text-oak-500 ml-1.5">
                    ({formatPrice(item.price)} c/u)
                  </span>
                )}
              </p>
              <div className="flex items-center gap-2 mt-2.5">
                <button
                  type="button"
                  className="p-2 rounded-lg border border-oak-200 min-h-[40px] min-w-[40px] flex items-center justify-center hover:bg-oak-50"
                  onClick={() => updateQty(item.key, item.qty - 1)}
                  aria-label={lang === 'es' ? 'Reducir cantidad' : 'Decrease quantity'}
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="text-sm w-7 text-center font-medium tabular-nums">{item.qty}</span>
                <button
                  type="button"
                  className="p-2 rounded-lg border border-oak-200 min-h-[40px] min-w-[40px] flex items-center justify-center hover:bg-oak-50"
                  onClick={() => updateQty(item.key, item.qty + 1)}
                  aria-label={lang === 'es' ? 'Aumentar cantidad' : 'Increase quantity'}
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  className="ml-auto p-2 text-red-700 hover:bg-red-50 rounded-lg min-h-[40px] min-w-[40px] flex items-center justify-center"
                  onClick={() => removeFromCart(item.key)}
                  aria-label={lang === 'es' ? 'Eliminar producto' : 'Remove item'}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="plate p-5 sm:p-6">
        <div className="flex justify-between items-center mb-5 pb-4 border-b border-oak-100">
          <span className="text-oak-600 font-medium">
            {lang === 'es' ? 'Total estimado (verificado al enviar)' : 'Estimated total (verified on submit)'}
          </span>
          <span className="font-display text-2xl sm:text-3xl font-semibold text-oak-900 tabular-nums">
            {formatPrice(cartTotal)}
          </span>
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
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
              {err}
            </p>
          )}

          <button type="submit" disabled={sending} className="btn-primary w-full disabled:opacity-50">
            {sending
              ? lang === 'es'
                ? 'Verificando precios y registrando pedido…'
                : 'Verifying prices & creating order…'
              : confirmUpdatedPrices
                ? lang === 'es'
                  ? 'Confirmar precios actualizados y enviar por WhatsApp'
                  : 'Confirm updated prices & send on WhatsApp'
                : lang === 'es'
                  ? 'Pedir por WhatsApp'
                  : 'Order via WhatsApp'}
          </button>

          <p className="text-xs text-oak-500 text-center">
            {lang === 'es'
              ? 'El importe final se valida en el servidor antes de registrar tu referencia. No realiza ningún cobro automático.'
              : 'Final totals are validated on the server before saving your order reference. No automatic payment is charged.'}
          </p>
        </form>
      </div>
    </div>
  )
}
