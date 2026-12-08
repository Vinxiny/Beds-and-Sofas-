import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { useStore } from '../lib/store'
import { formatPrice } from '../lib/products'

export default function Cart() {
  const {
    cart,
    updateQty,
    removeFromCart,
    cartTotal,
    lang,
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
  const [ok, setOk] = useState('')

  const valid = form.name.trim() && form.phone.trim() && form.address.trim()

  const onCheckout = async (e) => {
    e.preventDefault()
    setErr('')
    setOk('')
    if (!valid) {
      setErr(lang === 'es' ? 'Completa nombre, teléfono y dirección' : 'Name, phone and address required')
      return
    }
    if (!/^[+0-9\s()-]{8,20}$/.test(form.phone.trim())) {
      setErr(lang === 'es' ? 'Teléfono no válido' : 'Invalid phone number')
      return
    }
    try {
      setSending(true)
      const { url, orderNumber } = await placeWhatsAppOrder(form)
      window.open(url, '_blank')
      setOk(
        lang === 'es'
          ? `Pedido ${orderNumber} registrado. Completa el envío en WhatsApp.`
          : `Order ${orderNumber} saved. Finish sending in WhatsApp.`
      )
    } catch (ex) {
      setErr(ex.message || (lang === 'es' ? 'No se pudo crear el pedido' : 'Could not create order'))
    } finally {
      setSending(false)
    }
  }

  if (!cart.length) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="plate p-10">
          <h1 className="font-display text-2xl font-semibold mb-2">
            {lang === 'es' ? 'Carrito vacío' : 'Cart is empty'}
          </h1>
          <p className="text-sm text-oak-500 mb-6">
            {lang === 'es' ? 'Añade productos desde la tienda.' : 'Add products from the shop.'}
          </p>
          <Link to="/shop" className="btn-primary">
            {lang === 'es' ? 'Ir a la tienda' : 'Go to shop'}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      <h1 className="font-display text-2xl sm:text-3xl font-semibold text-oak-900">
        {lang === 'es' ? 'Carrito' : 'Cart'}
      </h1>

      {priceNotices?.length > 0 && (
        <div className="plate border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold mb-1">
            {lang === 'es' ? 'Actualización de carrito' : 'Cart updated'}
          </p>
          <ul className="list-disc pl-4 space-y-1">
            {priceNotices.map((n, i) => (
              <li key={i}>
                {n.type === 'price' &&
                  `${n.name}: €${n.from} → €${n.to}`}
                {n.type === 'stock' &&
                  `${n.name}: ${lang === 'es' ? 'stock limitado a' : 'stock limited to'} ${n.max}`}
                {n.type === 'oos' && `${n.name}: ${lang === 'es' ? 'agotado' : 'out of stock'}`}
                {n.type === 'gone' && `${n.name}: ${lang === 'es' ? 'ya no disponible' : 'no longer available'}`}
              </li>
            ))}
          </ul>
          <button type="button" onClick={clearPriceNotices} className="mt-2 text-xs underline">
            OK
          </button>
        </div>
      )}

      <div className="space-y-3">
        {cart.map((item) => (
          <div key={item.key} className="plate p-3 sm:p-4 flex gap-3">
            <div className="w-20 h-20 rounded-xl bg-oak-50 overflow-hidden shrink-0">
              {item.image && (
                <img src={item.image} alt="" className="w-full h-full object-cover" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-oak-900 truncate">
                {lang === 'es' && item.nameEs ? item.nameEs : item.name}
              </p>
              {item.color && <p className="text-xs text-oak-500">{item.color}</p>}
              <p className="text-sm font-semibold text-oak-800 mt-1">
                {formatPrice(item.price * item.qty)}
              </p>
              <div className="flex items-center gap-2 mt-2">
                <button
                  type="button"
                  className="p-2 rounded-lg border border-oak-200 min-h-[40px] min-w-[40px]"
                  onClick={() => updateQty(item.key, item.qty - 1)}
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="text-sm w-6 text-center">{item.qty}</span>
                <button
                  type="button"
                  className="p-2 rounded-lg border border-oak-200 min-h-[40px] min-w-[40px]"
                  onClick={() => updateQty(item.key, item.qty + 1)}
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  className="ml-auto p-2 text-red-600"
                  onClick={() => removeFromCart(item.key)}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="plate p-5">
        <div className="flex justify-between items-center mb-4">
          <span className="text-oak-600">{lang === 'es' ? 'Total' : 'Total'}</span>
          <span className="font-display text-2xl font-semibold">{formatPrice(cartTotal)}</span>
        </div>

        <form onSubmit={onCheckout} className="space-y-3">
          <div>
            <label className="label">{lang === 'es' ? 'Nombre' : 'Name'} *</label>
            <input
              className="input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="label">{lang === 'es' ? 'Teléfono' : 'Phone'} *</label>
            <input
              className="input"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="label">{lang === 'es' ? 'Dirección' : 'Address'} *</label>
            <input
              className="input"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="label">Email</label>
            <input
              className="input"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div>
            <label className="label">{lang === 'es' ? 'Notas' : 'Notes'}</label>
            <textarea
              className="input min-h-[80px]"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>

          {err && <p className="text-sm text-red-600">{err}</p>}
          {ok && <p className="text-sm text-emerald-700">{ok}</p>}

          <button type="submit" disabled={sending} className="btn-primary w-full">
            {sending
              ? '…'
              : lang === 'es'
                ? 'Pedir por WhatsApp'
                : 'Order via WhatsApp'}
          </button>
          <p className="text-xs text-oak-500 text-center">
            {lang === 'es'
              ? 'Se crea una referencia de pedido con precios del sistema. No es un pago automático.'
              : 'Creates an order reference with system prices. Not an automatic payment.'}
          </p>
        </form>
      </div>
    </div>
  )
}
