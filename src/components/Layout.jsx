import { Link, NavLink, useLocation } from 'react-router-dom'
import { ShoppingBag, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { useStore } from '../lib/store'
import InstallCTA from './InstallCTA'

const nav = [
  { to: '/', label: 'Home', labelEs: 'Inicio', end: true },
  { to: '/shop', label: 'Shop', labelEs: 'Tienda' },
  { to: '/about', label: 'About', labelEs: 'Nosotros' },
]

export default function Layout({ children }) {
  const { cartCount, lang, setLang } = useStore()
  const [open, setOpen] = useState(false)
  const loc = useLocation()

  const label = (item) => (lang === 'es' ? item.labelEs : item.label)

  return (
    <div className="min-h-screen flex flex-col bg-linen-100">
      <header className="sticky top-0 z-50 bg-linen-50/95 backdrop-blur border-b border-oak-100">
        <div className="max-w-6xl mx-auto px-4 h-14 sm:h-16 flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <img src="/logo-store.png" alt="Beds & Sofas" className="h-9 w-9 rounded-xl object-cover" />
            <span className="font-display font-semibold text-lg text-oak-900 hidden xs:inline">
              Beds & Sofas
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1 ml-6">
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-full text-sm font-medium min-h-[44px] flex items-center ${
                    isActive ? 'bg-oak-800 text-white' : 'text-oak-700 hover:bg-oak-100'
                  }`
                }
              >
                {label(item)}
              </NavLink>
            ))}
          </nav>

          <div className="flex-1" />

          {/* Clear language tiles */}
          <div className="flex rounded-full border border-oak-200 bg-white p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setLang('es')}
              className={`px-2.5 py-1.5 rounded-full min-h-[36px] ${
                lang === 'es' ? 'bg-oak-800 text-white' : 'text-oak-600'
              }`}
            >
              🇪🇸 ES
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2.5 py-1.5 rounded-full min-h-[36px] ${
                lang === 'en' ? 'bg-oak-800 text-white' : 'text-oak-600'
              }`}
            >
              🇬🇧 EN
            </button>
          </div>

          <Link
            to="/cart"
            className="relative p-2.5 rounded-full hover:bg-oak-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Cart"
          >
            <ShoppingBag className="w-5 h-5 text-oak-800" />
            {cartCount > 0 && (
              <span className="absolute top-1 right-1 h-4 min-w-[16px] px-1 rounded-full bg-brand-500 text-white text-[10px] font-bold flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            className="md:hidden p-2.5 rounded-full hover:bg-oak-100 min-h-[44px] min-w-[44px]"
            onClick={() => setOpen((v) => !v)}
            aria-label="Menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {open && (
          <div className="md:hidden border-t border-oak-100 bg-white px-4 py-3 space-y-1">
            {nav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={`block px-3 py-3 rounded-xl text-sm font-medium ${
                  loc.pathname === item.to ? 'bg-oak-100 text-oak-900' : 'text-oak-700'
                }`}
              >
                {label(item)}
              </Link>
            ))}
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-oak-100 bg-white mt-12">
        <div className="max-w-6xl mx-auto px-4 py-10 grid sm:grid-cols-3 gap-8 text-sm">
          <div>
            <p className="font-display text-lg font-semibold text-oak-900 mb-2">Beds & Sofas</p>
            <p className="text-oak-600 leading-relaxed">
              {lang === 'es'
                ? 'Camas, colchones y sofás en La Zenia, Alicante.'
                : 'Beds, mattresses and sofas in La Zenia, Alicante.'}
            </p>
          </div>
          <div>
            <p className="font-semibold text-oak-800 mb-2">{lang === 'es' ? 'Contacto' : 'Contact'}</p>
            <a href="https://wa.me/34693477440" className="text-oak-600 hover:text-oak-900 block">
              WhatsApp +34 693 47 74 40
            </a>
          </div>
          <div>
            <p className="font-semibold text-oak-800 mb-2">{lang === 'es' ? 'Enlaces' : 'Links'}</p>
            <Link to="/shop" className="block text-oak-600 hover:text-oak-900 mb-1">
              {lang === 'es' ? 'Tienda' : 'Shop'}
            </Link>
            <Link to="/about" className="block text-oak-600 hover:text-oak-900">
              {lang === 'es' ? 'Nosotros' : 'About'}
            </Link>
          </div>
        </div>
        <div className="text-center text-xs text-oak-400 pb-6">
          © {new Date().getFullYear()} Beds & Sofas Spain
        </div>
      </footer>

      <InstallCTA />
    </div>
  )
}
