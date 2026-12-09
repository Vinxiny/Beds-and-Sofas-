import { Link, NavLink, useLocation } from 'react-router-dom'
import { ShoppingBag, Menu, X, Check, MapPin, Phone } from 'lucide-react'
import { useState } from 'react'
import { useStore } from '../lib/store'
import InstallCTA from './InstallCTA'

const NAV_ITEMS = [
  { to: '/', label: 'Home', labelEs: 'Inicio', end: true },
  { to: '/shop', label: 'Shop', labelEs: 'Tienda' },
  { to: '/about', label: 'About', labelEs: 'Nosotros' },
]

function formatDisplayPhone(num) {
  const digits = String(num || '').replace(/\D/g, '')
  if (digits.startsWith('34') && digits.length === 11) {
    return `+34 ${digits.slice(2, 5)} ${digits.slice(5, 7)} ${digits.slice(7, 9)} ${digits.slice(9)}`
  }
  return digits ? `+${digits}` : '+34 693 47 74 40'
}

export default function Layout({ children }) {
  const { cartCount, cartToast, setCartToast, lang, setLang, business, whatsappNumber } = useStore()
  const [open, setOpen] = useState(false)
  const loc = useLocation()

  const label = (item) => (lang === 'es' ? item.labelEs : item.label)
  const displayPhone = formatDisplayPhone(whatsappNumber)

  return (
    <div className="min-h-screen flex flex-col bg-linen-100 text-oak-900">
      <header className="sticky top-0 z-50 bg-linen-50/95 backdrop-blur border-b border-oak-100">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Brand wordmark */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <img
              src="/logo-store.png"
              alt={business?.business_name || 'Beds & Sofas'}
              className="h-9 w-9 rounded-xl object-cover border border-oak-100"
            />
            <span className="font-display font-semibold text-lg sm:text-xl text-oak-900 whitespace-nowrap">
              Beds & Sofas
            </span>
          </Link>

          {/* Zone 2: Clean single-line typography navigation */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Main">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `py-2 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    isActive
                      ? 'border-oak-800 text-oak-900'
                      : 'border-transparent text-oak-600 hover:text-oak-900 hover:border-oak-300'
                  }`
                }
              >
                {label(item)}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: Language toggle, Cart & Mobile Menu */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              className="flex items-center rounded-full border border-oak-200 bg-white p-0.5 text-xs font-semibold"
              role="group"
              aria-label={lang === 'es' ? 'Idioma' : 'Language'}
            >
              <button
                type="button"
                onClick={() => setLang('es')}
                className={`px-2.5 py-1.5 rounded-full min-h-[34px] whitespace-nowrap transition-colors ${
                  lang === 'es' ? 'bg-oak-800 text-white' : 'text-oak-600 hover:text-oak-900'
                }`}
              >
                ES
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1.5 rounded-full min-h-[34px] whitespace-nowrap transition-colors ${
                  lang === 'en' ? 'bg-oak-800 text-white' : 'text-oak-600 hover:text-oak-900'
                }`}
              >
                EN
              </button>
            </div>

            <Link
              to="/cart"
              className="relative p-2.5 rounded-full hover:bg-oak-100 min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors"
              aria-label={lang === 'es' ? `Carrito (${cartCount})` : `Cart (${cartCount})`}
            >
              <ShoppingBag className="w-5 h-5 text-oak-800" />
              {cartCount > 0 && (
                <span className="absolute top-1 right-1 h-4 min-w-[16px] px-1 rounded-full bg-brand-500 text-white text-[10px] font-bold tabular-nums flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              className="md:hidden p-2.5 rounded-full hover:bg-oak-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? (lang === 'es' ? 'Cerrar menú' : 'Close menu') : (lang === 'es' ? 'Abrir menú' : 'Open menu')}
              aria-expanded={open}
            >
              {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {open && (
          <nav className="md:hidden border-t border-oak-100 bg-white px-4 py-3 space-y-1" aria-label="Mobile">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={`flex items-center px-3 py-3 rounded-xl text-sm font-medium min-h-[44px] ${
                  loc.pathname === item.to ? 'bg-oak-100 text-oak-900' : 'text-oak-700 hover:bg-oak-50'
                }`}
              >
                {label(item)}
              </Link>
            ))}
            <Link
              to="/cart"
              onClick={() => setOpen(false)}
              className={`flex items-center justify-between px-3 py-3 rounded-xl text-sm font-medium min-h-[44px] ${
                loc.pathname === '/cart' ? 'bg-oak-100 text-oak-900' : 'text-oak-700 hover:bg-oak-50'
              }`}
            >
              <span>{lang === 'es' ? 'Carrito' : 'Cart'}</span>
              {cartCount > 0 && <span className="text-xs font-semibold tabular-nums">{cartCount}</span>}
            </Link>
            <a
              href={`https://wa.me/${whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-3 py-3 rounded-xl text-sm font-medium text-oak-700 hover:bg-oak-50 min-h-[44px]"
            >
              <Phone className="w-4 h-4 text-oak-600" />
              WhatsApp {displayPhone}
            </a>
          </nav>
        )}
      </header>

      {cartToast && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-50 sm:max-w-sm">
          <div className="rounded-2xl bg-oak-900 text-white px-4 py-3 shadow-lift flex items-center gap-3">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <p className="text-sm flex-1 min-w-0 truncate">
              {lang === 'es'
                ? `Añadido: ${cartToast.name}`
                : `Added: ${cartToast.nameEn || cartToast.name}`}
            </p>
            <Link
              to="/cart"
              onClick={() => setCartToast(null)}
              className="text-xs font-semibold underline underline-offset-2 whitespace-nowrap shrink-0 text-oak-200 hover:text-white"
            >
              {lang === 'es' ? 'Ver carrito' : 'View cart'}
            </Link>
          </div>
        </div>
      )}

      <main className="flex-1">{children}</main>

      <footer className="border-t border-oak-100 bg-white mt-14">
        <div className="max-w-6xl mx-auto px-4 py-10 grid sm:grid-cols-3 gap-8 text-sm">
          <div>
            <p className="font-display text-xl font-semibold text-oak-900 mb-2">
              {business?.business_name || 'Beds & Sofas Spain'}
            </p>
            <p className="text-oak-600 leading-relaxed mb-3">
              {lang === 'es'
                ? 'Showroom familiar de camas, colchones y sofás en La Zenia, Alicante.'
                : 'Family showroom for beds, mattresses and sofas in La Zenia, Alicante.'}
            </p>
            <p className="text-xs text-oak-500 flex items-start gap-1.5">
              <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-oak-500" />
              <span>
                {business?.address_line || 'C. Maestro Torralba, Local 3 & 9 · C.C. Zeniamar'}
                {business?.city ? `, ${business.postal_code || '03189'} ${business.city}` : ', 03189 La Zenia, Alicante'}
              </span>
            </p>
          </div>

          <div>
            <p className="font-semibold text-oak-900 mb-2">
              {lang === 'es' ? 'Atención directa' : 'Direct contact'}
            </p>
            <a
              href={`https://wa.me/${whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-oak-700 hover:text-oak-900 underline underline-offset-2 block mb-1.5"
            >
              WhatsApp · {displayPhone}
            </a>
            {business?.email && (
              <a
                href={`mailto:${business.email}`}
                className="text-oak-600 hover:text-oak-900 block mb-1.5"
              >
                {business.email}
              </a>
            )}
            <p className="text-xs text-oak-500">
              {lang === 'es'
                ? 'Entrega local, montaje y retirada bajo consulta.'
                : 'Local delivery, assembly and old-item removal available.'}
            </p>
          </div>

          <div>
            <p className="font-semibold text-oak-900 mb-2">
              {lang === 'es' ? 'Navegación' : 'Explore'}
            </p>
            <div className="space-y-1.5">
              <Link to="/" className="block text-oak-600 hover:text-oak-900">
                {lang === 'es' ? 'Inicio' : 'Home'}
              </Link>
              <Link to="/shop" className="block text-oak-600 hover:text-oak-900">
                {lang === 'es' ? 'Tienda' : 'Shop'}
              </Link>
              <Link to="/cart" className="block text-oak-600 hover:text-oak-900">
                {lang === 'es' ? 'Carrito' : 'Cart'}
              </Link>
              <Link to="/about" className="block text-oak-600 hover:text-oak-900">
                {lang === 'es' ? 'Nosotros' : 'About'}
              </Link>
            </div>
          </div>
        </div>
        <div className="border-t border-oak-100 px-4 py-4 max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-oak-500">
          <span>© {new Date().getFullYear()} {business?.business_name || 'Beds & Sofas Spain'}</span>
          <Link to="/admin" className="hover:text-oak-800">
            {lang === 'es' ? 'Acceso tienda' : 'Store admin'}
          </Link>
        </div>
      </footer>

      <InstallCTA />
    </div>
  )
}
