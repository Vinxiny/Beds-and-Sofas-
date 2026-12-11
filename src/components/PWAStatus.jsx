import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { WifiOff, RefreshCw, ArrowUpCircle } from 'lucide-react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { useStore } from '../lib/store'

const SW_RELOAD_KEY = 'bs_sw_reloaded_at'

export default function PWAStatus() {
  const { lang, isOnline, refreshProducts } = useStore()
  const location = useLocation()
  const intervalRef = useRef(null)
  const pathnameRef = useRef(location.pathname)
  const [updating, setUpdating] = useState(false)

  pathnameRef.current = location.pathname

  const isBusyFormRoute =
    location.pathname.startsWith('/admin') || location.pathname.startsWith('/cart')

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return
      // Check immediately on boot so returning users receive deploys right away
      registration.update().catch(() => {})
      if (intervalRef.current) clearInterval(intervalRef.current)
      intervalRef.current = setInterval(() => {
        registration.update().catch(() => {})
      }, 5 * 60 * 1000)
    },
    onRegisterError(err) {
      console.warn('Service worker registration error:', err)
    },
  })

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [])

  // Check for new build whenever tab/PWA regains focus or network returns
  useEffect(() => {
    const checkNow = () => {
      if (navigator.onLine === false) return
      if (navigator.serviceWorker?.getRegistration) {
        navigator.serviceWorker
          .getRegistration()
          .then((reg) => reg?.update().catch(() => {}))
          .catch(() => {})
      }
    }
    const onVis = () => {
      if (document.visibilityState === 'visible') checkNow()
    }
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('focus', checkNow)
    window.addEventListener('online', checkNow)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('focus', checkNow)
      window.removeEventListener('online', checkNow)
    }
  }, [])

  // When autoUpdate SW takes over a running page: auto-refresh on storefront (with loop guard),
  // or show non-destructive prompt on /admin & /cart so typed forms are never lost.
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.serviceWorker) return
    const hadController = Boolean(navigator.serviceWorker.controller)
    const onControllerChange = () => {
      if (!hadController) return
      const path = pathnameRef.current
      if (path.startsWith('/admin') || path.startsWith('/cart')) {
        setNeedRefresh(true)
        return
      }
      try {
        const last = Number(sessionStorage.getItem(SW_RELOAD_KEY) || 0)
        if (last && Date.now() - last < 30_000) {
          setNeedRefresh(true)
          return
        }
        sessionStorage.setItem(SW_RELOAD_KEY, String(Date.now()))
      } catch {
        // ignore storage errors
      }
      window.location.reload()
    }
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange)
    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange)
    }
  }, [setNeedRefresh])

  const handleUpdateNow = async () => {
    if (updating) return
    setUpdating(true)
    try {
      await updateServiceWorker(true)
      window.location.reload()
    } catch {
      setUpdating(false)
    }
  }

  return (
    <>
      {!isOnline && (
        <div
          role="status"
          className="bg-amber-900 text-amber-50 px-4 py-2.5 text-xs sm:text-sm border-b border-amber-800"
        >
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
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
                {isBusyFormRoute
                  ? lang === 'es'
                    ? 'Termina de guardar o enviar tu formulario antes de actualizar.'
                    : 'Finish saving or sending your form before updating.'
                  : lang === 'es'
                    ? 'Actualiza para cargar la última versión de la tienda.'
                    : 'Refresh to load the latest store update.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={updating}
              onClick={handleUpdateNow}
              className="rounded-md bg-white text-oak-900 px-3.5 py-1.5 text-xs font-semibold hover:bg-linen-100 whitespace-nowrap disabled:opacity-60"
            >
              {updating
                ? lang === 'es'
                  ? 'Actualizando…'
                  : 'Updating…'
                : lang === 'es'
                  ? 'Actualizar'
                  : 'Update'}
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
