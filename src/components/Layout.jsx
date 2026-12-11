import { Link, NavLink, useLocation } from 'react-router-dom'
import { ShoppingCart, Menu, X, Check, MapPin, Phone, Download, Clock, ExternalLink, Truck } from 'lucide-react'
import { useState } from 'react'
import { useStore } from '../lib/store'
import { LANDLINE_NUMBER, VERIFIED_DIRECTIONS_URL, VERIFIED_MAPS_URL } from '../lib/config'
import InstallCTA from './InstallCTA'
import CartDrawer from './CartDrawer'
import CompareBar from './CompareBar'

const NAV_ITEMS = [
  { to: '/', label: 'Home', labelEs: 'Inicio', end: true },
  { to: '/shop', label: 'Collection', labelEs: 'Tienda' },
  { to: '/shop?cat=camas', label: 'Beds', labelEs: 'Camas', matchCat: 'camas' },
  { to: '/shop?cat=sofas', label: 'Sofas', labelEs: 'Sofás', matchCat: 'sofas' },
  { to: '/about', label: 'Showroom', labelEs: 'Showroom' },
]

function formatDisplayPhone(num) {
  const digits = String(num || '').replace(/\D/g, '')
  if (digits.startsWith('34') && digits.length === 11) {
    return `+34 ${digits.slice(2, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`
  }
  return digits ? `+${digits}` : '+34 693 477 440'
}

function safeHttpUrl(url) {
  const trimmed = String(url || '').trim()
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return null
}

function LanguageSwitch({ lang, setLang }) {
  return (
    <div
      className="inline-flex items-center rounded-md border border-oak-200 bg-linen-100 p-0.5 text-[10px] sm:text-[11px] font-semibold tracking-wide shrink-0"
      role="group"
      aria-label={lang === 'es' ? 'Seleccionar idioma' : 'Select language'}
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={`px-1.5 sm:px-2 py-1 rounded-[4px] min-h-[30px] whitespace-nowrap transition-colors ${
          lang === 'en' ? 'bg-oak-800 text-white' : 'text-oak-700 hover:text-oak-900'
        }`}
      >
        ENGLISH
      </button>
      <button
        type="button"
        onClick={() => setLang('es')}
        aria-pressed={lang === 'es'}
        className={`px-1.5 sm:px-2 py-1 rounded-[4px] min-h-[30px] whitespace-nowrap transition-colors ${
          lang === 'es' ? 'bg-oak-800 text-white' : 'text-oak-700 hover:text-oak-900'
        }`}
      >
        ESPAÑOL
      </button>
    </div>
  )
}

export default function Layout({ children }) {
  const {
    cartCount,
    cartToast,
    setCartToast,
    setCartDrawerOpen,
    compareIds,
    lang,
    setLang,
    business,
    whatsappNumber,
    setInstallModalOpen,
  } = useStore()
  const [open, setOpen] = useState(false)
  const loc = useLocation()

  const label = (item) => (lang === 'es' ? item.labelEs : item.label)
  const displayPhone = formatDisplayPhone(whatsappNumber)
  const landline = business?.phone || LANDLINE_NUMBER
  const brandName = business?.business_name || 'Beds & Sofas Spain'
  const logoSrc = business?.logo_url || '/logo-store.png'
  const bizDesc =
    (lang === 'es' ? business?.description_es : business?.description_en) ||
    (lang === 'es'
      ? 'Showroom de camas, colchones y sofás en La Zenia, Alicante.'
      : 'Showroom for beds, mattresses and sofas in La Zenia, Alicante.')
  const openingHours = lang === 'es' ? business?.opening_hours_es : business?.opening_hours_en
  const mapsHref = safeHttpUrl(business?.maps_url) || VERIFIED_MAPS_URL
  const directionsHref = safeHttpUrl(business?.directions_url) || VERIFIED_DIRECTIONS_URL
  const instagramHref = safeHttpUrl(business?.instagram_url)
  const facebookHref = safeHttpUrl(business?.facebook_url)

  const currentCat = new URLSearchParams(loc.search).get('cat')

  return (
    <div className="min-h-screen flex flex-col bg-linen-100 text-oak-900">
      <header className="sticky top-0 z-40 bg-linen-50/95 backdrop-blur border-b border-oak-200/80">
        <div className="max-w-7xl mx-auto px-2.5 sm:px-6 h-16 flex items-center justify-between gap-1.5 sm:gap-4 md:gap-8">
          {/* Zone 1: Wordmark */}
          <Link to="/" className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink">
            <img
              src={logoSrc}
              alt={brandName}
              className="h-7 w-7 sm:h-8 sm:w-8 rounded-md object-cover border border-oak-200/80 shrink-0 bg-white"
              onError={(e) => {
                if (e.currentTarget.src !== `${window.location.origin}/logo-store.png`) {
                  e.currentTarget.src = '/logo-store.png'
                }
              }}
            />
            <span className="font-display font-semibold text-sm sm:text-xl text-oak-900 truncate">
              <span className="sm:hidden">Beds &amp; Sofas</span>
              <span className="hidden sm:inline">{brandName}</span>
            </span>
          </Link>

          {/* Zone 2: Navigation */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Main">
            {NAV_ITEMS.map((item) => {
              const isItemActive = item.matchCat
                ? loc.pathname === '/shop' && currentCat === item.matchCat
                : item.to === '/shop'
                  ? loc.pathname === '/shop' && !currentCat
                  : loc.pathname === item.to

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={() =>
                    `py-2 text-sm font-medium whitespace-nowrap shrink-0 border-b-[1.5px] transition-colors ${
                      isItemActive
                        ? 'border-oak-900 text-oak-900'
                        : 'border-transparent text-oak-600 hover:text-oak-900 hover:border-oak-300'
                    }`
                  }
                >
                  {label(item)}
                </NavLink>
              )
            })}
          </nav>

          {/* Zone 3: Language selector (ENGLISH | ESPAÑOL) + CART / CARRITO */}
          <div className="flex items-center gap-1 sm:gap-3 shrink-0">
            <LanguageSwitch lang={lang} setLang={setLang} />

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              className="inline-flex items-center gap-1 sm:gap-1.5 rounded-md bg-oak-800 text-white px-2 sm:px-3.5 py-2 hover:bg-oak-900 min-h-[36px] sm:min-h-[38px] text-[10px] sm:text-xs font-semibold tracking-wide transition-colors shrink-0"
              aria-label={lang === 'es' ? `Abrir carrito (${cartCount})` : `Open cart (${cartCount})`}
            >
              <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="whitespace-nowrap">
                {lang === 'es' ? 'CARRITO' : 'CART'}
              </span>
              <span className="tabular-nums text-oak-200">
                ({cartCount})
              </span>
            </button>

            <button
              type="button"
              className="lg:hidden p-1.5 sm:p-2 rounded-md hover:bg-linen-200 min-h-[36px] min-w-[36px] sm:min-h-[38px] sm:min-w-[38px] flex items-center justify-center text-oak-800"
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? (lang === 'es' ? 'Cerrar menú' : 'Close menu') : (lang === 'es' ? 'Abrir menú' : 'Open menu')}
              aria-expanded={open}
            >
              {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {open && (
          <nav className="lg:hidden border-t border-oak-200 bg-white px-4 py-3 space-y-1" aria-label="Mobile">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={`flex items-center px-3 py-3 rounded-md text-sm font-medium min-h-[44px] ${
                  loc.pathname === item.to ? 'bg-linen-200 text-oak-900' : 'text-oak-700 hover:bg-linen-100'
                }`}
              >
                {label(item)}
              </Link>
            ))}
            <Link
              to="/delivery"
              onClick={() => setOpen(false)}
              className={`flex items-center gap-2 px-3 py-3 rounded-md text-sm font-medium min-h-[44px] ${
                loc.pathname === '/delivery' ? 'bg-linen-200 text-oak-900' : 'text-oak-700 hover:bg-linen-100'
              }`}
            >
              <Truck className="w-4 h-4 text-oak-600" />
              {lang === 'es' ? 'Entrega y montaje' : 'Delivery & assembly'}
            </Link>
            <Link
              to="/cart"
              onClick={() => setOpen(false)}
              className={`flex items-center justify-between px-3 py-3 rounded-md text-sm font-medium min-h-[44px] ${
                loc.pathname === '/cart' ? 'bg-linen-200 text-oak-900' : 'text-oak-700 hover:bg-linen-100'
              }`}
            >
              <span>{lang === 'es' ? 'Carrito y pedido' : 'Cart & checkout'}</span>
              <span className="text-xs font-semibold tabular-nums">{cartCount}</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                setInstallModalOpen(true)
              }}
              className="w-full flex items-center gap-2 px-3 py-3 rounded-md text-sm font-medium text-oak-700 hover:bg-linen-100 min-h-[44px] text-left"
            >
              <Download className="w-4 h-4 text-oak-600" />
              {lang === 'es' ? 'Instalar aplicación' : 'Install App'}
            </button>
            <a
              href={`https://wa.me/${whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-3 py-3 rounded-md text-sm font-medium text-oak-700 hover:bg-linen-100 min-h-[44px]"
            >
              <Phone className="w-4 h-4 text-oak-600" />
              WhatsApp {displayPhone}
            </a>
          </nav>
        )}
      </header>

      {cartToast && (
        <div
          className={`fixed left-4 right-4 sm:left-auto sm:right-6 z-40 sm:max-w-sm ${
            compareIds.length > 0 ? 'bottom-20 sm:bottom-6' : 'bottom-4 sm:bottom-6'
          }`}
        >
          <div className="rounded-md bg-oak-900 text-white px-4 py-3 shadow-lift flex items-center gap-3 border border-oak-700">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <p className="text-sm flex-1 min-w-0 truncate">
              {lang === 'es'
                ? `Añadido: ${cartToast.name}`
                : `Added: ${cartToast.nameEn || cartToast.name}`}
            </p>
            <button
              type="button"
              onClick={() => {
                setCartToast(null)
                setCartDrawerOpen(true)
              }}
              className="text-xs font-semibold underline underline-offset-2 whitespace-nowrap shrink-0 text-oak-200 hover:text-white"
            >
              {lang === 'es' ? 'Ver carrito' : 'View cart'}
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">{children}</main>

      <footer className="border-t border-oak-200 bg-white mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
          <div>
            <p className="font-display text-2xl font-semibold text-oak-900 mb-2">
              {brandName}
            </p>
            <p className="text-oak-600 leading-relaxed mb-4 max-w-sm">{bizDesc}</p>
            <p className="text-xs text-oak-600 flex items-start gap-2 mb-2">
              <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-oak-500" />
              <span>
                {business?.address_line || 'C. Maestro Torralba, Local 3 & 9 · C.C. Zeniamar'}
                {business?.city ? `, ${business.postal_code || '03189'} ${business.city}` : ', 03189 La Zenia, Alicante'}
              </span>
            </p>
            {openingHours && (
              <p className="text-xs text-oak-600 flex items-start gap-2 mb-3">
                <Clock className="w-3.5 h-3.5 mt-0.5 shrink-0 text-oak-500" />
                <span>{openingHours}</span>
              </p>
            )}
            <div className="flex flex-wrap gap-3 text-xs font-medium">
              <a
                href={mapsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-oak-800 hover:text-oak-950 underline underline-offset-4"
              >
                {lang === 'es' ? 'Ver en Maps' : 'View on Maps'}
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href={directionsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-oak-800 hover:text-oak-950 underline underline-offset-4"
              >
                {lang === 'es' ? 'Cómo llegar' : 'Get directions'}
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-oak-500 mb-3">
              {lang === 'es' ? 'Atención directa' : 'Direct contact'}
            </p>
            <a
              href={`https://wa.me/${whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-oak-800 hover:text-oak-950 underline underline-offset-4 block mb-2 font-medium"
            >
              WhatsApp · {displayPhone}
            </a>
            <a
              href={`tel:${landline.replace(/\s+/g, '')}`}
              className="text-oak-700 hover:text-oak-950 underline underline-offset-4 block mb-2"
            >
              {lang === 'es' ? 'Tel. showroom' : 'Showroom tel.'} · {landline}
            </a>
            {business?.email && (
              <a
                href={`mailto:${business.email}`}
                className="text-oak-600 hover:text-oak-900 block mb-2"
              >
                {business.email}
              </a>
            )}
            {(instagramHref || facebookHref) && (
              <div className="flex flex-wrap gap-4 pt-1 pb-2 text-xs font-medium text-oak-700">
                {instagramHref && (
                  <a href={instagramHref} target="_blank" rel="noopener noreferrer" className="hover:text-oak-950 underline underline-offset-4">
                    Instagram
                  </a>
                )}
                {facebookHref && (
                  <a href={facebookHref} target="_blank" rel="noopener noreferrer" className="hover:text-oak-950 underline underline-offset-4">
                    Facebook
                  </a>
                )}
              </div>
            )}
            <a
              href={mapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block text-xs font-medium text-oak-700 hover:text-oak-950 underline underline-offset-4 mt-2"
            >
              {lang === 'es' ? 'Leer reseñas en Google' : 'Read our Google reviews'}
            </a>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-oak-500 mb-3">
              {lang === 'es' ? 'Tienda y aplicación' : 'Shop & app'}
            </p>
            <div className="space-y-2">
              <Link to="/" className="block text-oak-700 hover:text-oak-950">
                {lang === 'es' ? 'Inicio' : 'Home'}
              </Link>
              <Link to="/shop" className="block text-oak-700 hover:text-oak-950">
                {lang === 'es' ? 'Catálogo completo' : 'Full catalogue'}
              </Link>
              <Link to="/cart" className="block text-oak-700 hover:text-oak-950">
                {lang === 'es' ? 'Carrito' : 'Cart'} ({cartCount})
              </Link>
              <Link to="/about" className="block text-oak-700 hover:text-oak-950">
                {lang === 'es' ? 'Nuestro showroom' : 'Our showroom'}
              </Link>
              <button
                type="button"
                onClick={() => setInstallModalOpen(true)}
                className="inline-flex items-center gap-1.5 text-oak-900 hover:text-oak-700 font-medium pt-1 underline underline-offset-4"
              >
                <Download className="w-3.5 h-3.5" />
                {lang === 'es' ? 'Instalar app en tu dispositivo' : 'Install app on your device'}
              </button>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-oak-500 mb-3">
              {lang === 'es' ? 'Información al cliente' : 'Customer info'}
            </p>
            <div className="space-y-2">
              <Link to="/delivery" className="block text-oak-700 hover:text-oak-950">
                {lang === 'es' ? 'Entrega local y montaje' : 'Local delivery & assembly'}
              </Link>
              <Link to="/legal/returns" className="block text-oak-700 hover:text-oak-950">
                {lang === 'es' ? 'Cambios y devoluciones' : 'Returns & cancellations'}
              </Link>
              <Link to="/legal/terms" className="block text-oak-700 hover:text-oak-950">
                {lang === 'es' ? 'Condiciones generales' : 'Terms & conditions'}
              </Link>
              <Link to="/legal/privacy" className="block text-oak-700 hover:text-oak-950">
                {lang === 'es' ? 'Política de privacidad' : 'Privacy policy'}
              </Link>
            </div>
          </div>
        </div>
        <div className="border-t border-oak-200/80 px-4 sm:px-6 py-4 max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-oak-500">
          <span>© {new Date().getFullYear()} {brandName} · La Zenia, Alicante</span>
          <Link to="/admin" className="hover:text-oak-900">
            {lang === 'es' ? 'Acceso tienda' : 'Store admin'}
          </Link>
        </div>
      </footer>

      <CompareBar />
      <CartDrawer />
      <InstallCTA />
    </div>
  )
}
