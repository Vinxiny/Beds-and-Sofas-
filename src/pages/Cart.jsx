import { useState,  Link } from 'react-router-dom'
import { useState,  useState } from 'react'
import { useState,  useStore } from '../lib/store'
import { useState,  formatPrice } from '../lib/products'
import { useState,  t } from '../lib/i18n'
import { useState,  Trash2 } from 'lucide-react'

export default function Cart() {
  const { cart, priceNotices, clearPriceNotices, updateQty, removeFromCart, cartTotal, lang, placeWhatsAppOrder } =
    useStore()
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    notes: '',
  })

  if (cart.length === 0) {
    return (
      <div className="max-w-md mx-auto px-4 py-24 text-center">
        <p className="text-oak-500 text-lg mb-6">{t(lang, 'emptyCart')}</p>
        <Link to="/shop" className="btn-primary">
          {t(lang, 'continueShopping')}
        </Link>
      </div>
    )
  }

  const valid = form.name.trim() && form.phone.trim() && form.address.trim()
  const [sending, setSending] = useState(false)
  const [ok, setOk] = useState('')
  const [err, setErr] = useState('')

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

  const checkout = () => {
    if (!valid) return
    const url = placeWhatsAppOrder(form)
    window.open(url, '_blank', 'noopener')
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <h1 className="font-display text-3xl font-semibold mb-8">
        {t(lang, 'cart')}
      </h1>

      <div className="space-y-3 mb-10">
        {cart.map((item) => {
          const label =
            lang === 'es' && item.nameEs ? item.nameEs : item.name
          return (
            <div key={item.key} className="card p-4 flex gap-4 items-center">
              <div className="w-18 h-18 w-[4.5rem] h-[4.5rem] rounded-2xl overflow-hidden bg-oak-100 shrink-0">
                {item.image && (
                  <img
                    src={item.image}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{label}</p>
                {item.color && (
                  <p className="text-xs text-oak-500">{item.color}</p>
                )}
                <p className="text-sm font-medium mt-0.5 tabular-nums">
                  {formatPrice(item.price)}
                </p>
              </div>
              <div className="flex items-center rounded-full border border-oak-700/12 overflow-hidden">
                <button
                  className="px-2.5 py-1.5 hover:bg-oak-50"
                  onClick={() => updateQty(item.key, item.qty - 1)}
                >
                  −
                </button>
                <span className="w-7 text-center text-sm">{item.qty}</span>
                <button
                  className="px-2.5 py-1.5 hover:bg-oak-50"
                  onClick={() => updateQty(item.key, item.qty + 1)}
                >
                  +
                </button>
              </div>
              <button
                onClick={() => removeFromCart(item.key)}
                className="p-2 text-oak-300 hover:text-red-600"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )
        })}
      </div>

      <div className="card p-6 space-y-4">
        <div className="flex justify-between text-lg font-semibold tabular-nums">
          <span>{t(lang, 'total')}</span>
          <span>{formatPrice(cartTotal)}</span>
        </div>

        <div className="grid gap-3 pt-2">
          <div>
            <label className="label">{t(lang, 'name')} *</label>
            <input
              className="input-field"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="label">{t(lang, 'phone')} *</label>
            <input
              className="input-field"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="label">{t(lang, 'address')} *</label>
            <textarea
              className="input-field min-h-[80px]"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              required
              placeholder={
                lang === 'es'
                  ? 'Calle, número, ciudad, código postal'
                  : 'Street, number, city, postcode'
              }
            />
          </div>
          <div>
            <label className="label">{t(lang, 'email')}</label>
            <input
              type="email"
              className="input-field"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div>
            <label className="label">{t(lang, 'notes')}</label>
            <input
              className="input-field"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
        </div>

        <button
          onClick={checkout}
          disabled={!valid}
          className="btn-primary w-full !py-4 text-base mt-2"
        >
          {t(lang, 'checkout')}
        </button>
        <p className="text-[11px] text-oak-400 text-center">
          {lang === 'es'
            ? 'Se abrirá WhatsApp con tu pedido y dirección listos para enviar'
            : 'Opens WhatsApp with your order and address ready to send'}
        </p>
      </div>
    </div>
  )
}
