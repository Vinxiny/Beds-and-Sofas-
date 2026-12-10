import { useEffect } from 'react'
import { WifiOff, RefreshCw, ArrowUpCircle } from 'lucide-react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { useStore } from '../lib/store'

export default function PWAStatus() {
  const { lang, isOnline, refreshProducts } = useStore()

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return
      // Periodically check for updated builds (every 30 minutes)
      const interval = setInterval(() => {
        registration.update().catch(() => {})
      }, 30 * 60 * 1000)
      return () => clearInterval(interval)
    },
    onRegisterError(err) {
      console.warn('Service worker registration error:', err)
    },
  })

  // Also check for updates when app becomes visible again (installed PWA reopen)
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'visible' && navigator.serviceWorker?.getRegistration) {
        navigator.serviceWorker
          .getRegistration()
          .then((reg) => reg?.update().catch(() => {}))
          .catch(() => {})
      }
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  return (
    <>
      {!isOnline && (
        <div
          role="status"
          className="bg-amber-900 text-amber-50 px-4 py-2.5 text-xs sm:text-sm border-b border-amber-800"
        >
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0 text-amber-200" />
              <span>
                {lang === 'es'
                  ? 'Sin conexión a internet. Los precios, el stock en vivo y los pedidos por WhatsApp requieren conexión para evitar datos desactualizados.'
                  : 'You are offline. Live prices, stock counts and WhatsApp orders require an internet connection to avoid outdated data.'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                if (navigator.onLine) refreshProducts()
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-amber-100 text-amber-950 px-3 py-1 text-xs font-semibold hover:bg-white shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {lang === 'es' ? 'Reintentar' : 'Retry'}
            </button>
          </div>
        </div>
      )}

      {needRefresh && (
        <div
          role="alert"
          className="fixed bottom-4 left-4 right-4 sm:left-6 sm:right-auto sm:max-w-md z-50 rounded-lg bg-oak-900 text-white px-4 py-3.5 shadow-lift border border-oak-700 flex items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <ArrowUpCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm">
              <p className="font-semibold">
                {lang === 'es' ? 'Nueva versión disponible' : 'New version available'}
              </p>
              <p className="text-oak-200 text-xs">
                {lang === 'es'
                  ? 'Actualiza para ver los últimos cambios de la tienda.'
                  : 'Refresh to load the latest store update.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => updateServiceWorker(true)}
              className="rounded-md bg-white text-oak-900 px-3.5 py-1.5 text-xs font-semibold hover:bg-linen-100 whitespace-nowrap"
            >
              {lang === 'es' ? 'Actualizar' : 'Update'}
            </button>
            <button
              type="button"
              onClick={() => setNeedRefresh(false)}
              className="text-xs text-oak-300 hover:text-white px-1.5 py-1"
            >
              {lang === 'es' ? 'Luego' : 'Later'}
            </button>
          </div>
        </div>
      )}
    </>
  )
}
