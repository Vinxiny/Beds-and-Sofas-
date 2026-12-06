import { useEffect, useState } from 'react'
import { Download, X } from 'lucide-react'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'

/**
 * Non-popup install control.
 * Lives in the page (footer area / sticky bar).
 * Uses beforeinstallprompt when available; on iOS shows "Add to Home Screen" tip.
 */
export default function InstallCTA() {
  const { lang } = useStore()
  const [deferred, setDeferred] = useState(null)
  const [show, setShow] = useState(false)
  const [iosTip, setIosTip] = useState(false)

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    if (isStandalone) return
    if (sessionStorage.getItem('bs_install_dismissed')) return

    const ua = navigator.userAgent || ''
    const isIOS = /iPad|iPhone|iPod/.test(ua)

    const onBip = (e) => {
      e.preventDefault()
      setDeferred(e)
      setShow(true)
    }
    window.addEventListener('beforeinstallprompt', onBip)

    // iOS never fires beforeinstallprompt — show manual tip
    if (isIOS) {
      setIosTip(true)
      setShow(true)
    } else {
      // Android / desktop Chromium — wait for event; also show soft CTA after delay
      const t = setTimeout(() => setShow(true), 2500)
      return () => {
        clearTimeout(t)
        window.removeEventListener('beforeinstallprompt', onBip)
      }
    }

    return () => window.removeEventListener('beforeinstallprompt', onBip)
  }, [])

  const install = async () => {
    if (deferred) {
      deferred.prompt()
      const { outcome } = await deferred.userChoice
      if (outcome === 'accepted') setShow(false)
      setDeferred(null)
      return
    }
    if (iosTip) {
      // Keep visible — user follows Share → Add to Home Screen
      return
    }
  }

  const dismiss = () => {
    setShow(false)
    sessionStorage.setItem('bs_install_dismissed', '1')
  }

  if (!show) return null

  return (
    <div className="install-cta fixed bottom-0 inset-x-0 z-40 p-4 pointer-events-none">
      <div className="max-w-lg mx-auto pointer-events-auto">
        <div className="flex items-center gap-3 rounded-2xl border border-oak-700/10 bg-white/95 backdrop-blur-md p-3.5 shadow-lift">
          <img
            src="/logo-store.png"
            alt=""
            className="h-11 w-11 rounded-xl object-cover shrink-0"
          />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-oak-900 leading-tight">
              {t(lang, 'installTitle')}
            </p>
            <p className="text-xs text-oak-500 mt-0.5 leading-snug">
              {iosTip
                ? lang === 'es'
                  ? 'Toca Compartir → Añadir a pantalla de inicio'
                  : 'Tap Share → Add to Home Screen'
                : t(lang, 'installDesc')}
            </p>
          </div>
          {!iosTip && (
            <button onClick={install} className="btn-primary !py-2.5 !px-4 text-xs shrink-0">
              <Download className="w-3.5 h-3.5" />
              {t(lang, 'installBtn')}
            </button>
          )}
          <button
            onClick={dismiss}
            className="p-1.5 text-oak-400 hover:text-oak-700 shrink-0"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
