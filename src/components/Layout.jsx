import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Search, ShoppingBag, Menu, X, Globe } from 'lucide-react'
import { useState } from 'react'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import InstallCTA from './InstallCTA'

export default function Layout({ children }) {
  const { cartCount, lang, setLang, setSearch } = useStore()
  const [menuOpen, setMenuOpen] = useState(false)
  const [q, setQ] = useState('')
  const navigate = useNavigate()

  const nav = [
    { to: '/', label: t(lang, 'home') },
    { to: '/shop', label: t(lang, 'shop') },
    { to: '/about', label: t(lang, 'about') },
  ]

  const submitSearch = (e) => {
    e.preventDefault()
    setSearch(q)
    navigate('/shop')
    setMenuOpen(false)
  }

  return (
    <div className="min-h-screen flex flex-col">
      <div className="bg-oak-800 text-linen-100 text-center text-[11px] sm:text-xs tracking-wide py-2 px-4">
        {t(lang, 'freeDelivery')} · La Zenia, Alicante · WhatsApp +34 693 47 74 40
      </div>

      <header className="sticky top-0 z-40 bg-linen-100/90 backdrop-blur-md border-b border-oak-700/8">
        <div className="max-w-6xl mx-auto px-4 h-[4.25rem] flex items-center gap-3">
          <button
            className="lg:hidden p-2 -ml-2 text-oak-700"
            onClick={() => setMenuOpen(true)}
            aria-label="Menu"
          >
            <Menu className="w-6 h-6" />
          </button>

          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <img
              src="/logo-store.png"
              alt="Beds & Sofas"
              className="h-9 w-auto rounded-lg"
            />
          </Link>

          <nav className="hidden lg:flex items-center gap-7 ml-10">
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `text-[13px] font-medium tracking-wide transition ${
                    isActive
                      ? 'text-oak-900'
                      : 'text-oak-500 hover:text-oak-800'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex-1" />

          <form
            onSubmit={submitSearch}
            className="hidden md:flex items-center relative max-w-[220px]"
          >
            <Search className="absolute left-3 w-3.5 h-3.5 text-oak-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t(lang, 'search')}
              className="w-full rounded-full border border-oak-700/10 bg-white/80 pl-9 pr-3 py-2 text-xs outline-none focus:border-oak-500"
            />
          </form>

          <button
            className="p-2 text-oak-600 hover:text-oak-900 text-xs font-semibold"
            onClick={() => setLang(lang === 'en' ? 'es' : 'en')}
            title="Language"
          >
            <Globe className="w-4 h-4 sm:hidden" />
            <span className="hidden sm:inline tracking-wider">
              {lang === 'en' ? 'ES' : 'EN'}
            </span>
          </button>

          <Link
            to="/cart"
            className="relative p-2 text-oak-700 hover:text-oak-900"
          >
            <ShoppingBag className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 rounded-full bg-oak-700 text-linen-50 text-[10px] font-bold flex items-center justify-center px-1">
                {cartCount}
              </span>
            )}
          </Link>
        </div>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-oak-900/40"
            onClick={() => setMenuOpen(false)}
          />
          <div className="absolute left-0 top-0 bottom-0 w-[min(300px,85vw)] bg-linen-50 shadow-lift p-6 flex flex-col">
            <div className="flex items-center justify-between mb-8">
              <img src="/logo-store.png" alt="" className="h-8 rounded-lg" />
              <button onClick={() => setMenuOpen(false)} className="p-2">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={submitSearch} className="mb-6">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t(lang, 'search')}
                className="input-field"
              />
            </form>
            <nav className="flex flex-col gap-1">
              {nav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `rounded-2xl px-4 py-3 text-base font-medium ${
                      isActive
                        ? 'bg-oak-100 text-oak-900'
                        : 'text-oak-600'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
      )}

      <main className="flex-1">{children}</main>

      <footer className="mt-20 border-t border-oak-700/8 bg-white">
        <div className="max-w-6xl mx-auto px-4 py-14 grid sm:grid-cols-3 gap-10">
          <div>
            <img src="/logo-store.png" alt="" className="h-9 rounded-lg mb-4" />
            <p className="text-sm text-oak-500 leading-relaxed max-w-xs">
              {lang === 'es'
                ? 'Showroom familiar en La Zenia. Camas, colchones y sofás con entrega local.'
                : 'Family showroom in La Zenia. Beds, mattresses and sofas with local delivery.'}
            </p>
          </div>
          <div>
            <p className="label">{t(lang, 'visitUs')}</p>
            <p className="text-sm text-oak-600 leading-relaxed">
              C. Maestro Torralba, Local 3 & 9
              <br />
              Centro Comercial Zeniamar
              <br />
              03189 La Zenia, Alicante
            </p>
          </div>
          <div>
            <p className="label">{t(lang, 'whatsapp')}</p>
            <a
              href="https://wa.me/34693477440"
              className="text-sm font-medium text-oak-800 hover:underline"
            >
              +34 693 47 74 40
            </a>
            <p className="text-sm text-oak-500 mt-2">bedsysofas@gmail.com</p>
          </div>
        </div>
        <div className="border-t border-oak-700/8 py-4 text-center text-[11px] text-oak-400 tracking-wide">
          © {new Date().getFullYear()} Beds & Sofas Spain
        </div>
      </footer>

      <InstallCTA />
    </div>
  )
}
