import { useEffect, useState } from 'react'
import { Download, X, Share } from 'lucide-react'
import { useStore } from '../lib/store'

export default function InstallCTA() {
  const { lang } = useStore()
  const [deferred, setDeferred] = useState(null)
  const [hidden, setHidden] = useState(false)
  const [isStandalone, setIsStandalone] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [showIOSGuide, setShowIOSGuide] = useState(false)

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    setIsStandalone(standalone)
    const ios = /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase())
    setIsIOS(ios)

    if (standalone || localStorage.getItem('bs_hide_install') === '1') {
      setHidden(true)
    }

    const onPrompt = (e) => {
      e.preventDefault()
      setDeferred(e)
    }
    const onInstalled = () => {
      setIsStandalone(true)
      setDeferred(null)
    }

    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (hidden || isStandalone) return null
  if (!deferred && !isIOS) return null

  const install = async () => {
    if (deferred) {
      await deferred.prompt()
      const { outcome } = await deferred.userChoice
      if (outcome === 'accepted') setHidden(true)
      setDeferred(null)
    } else if (isIOS) {
      setShowIOSGuide(true)
    }
  }

  const dismiss = () => {
    setHidden(true)
    localStorage.setItem('bs_hide_install', '1')
  }

  return (
    <>
      <div className="fixed bottom-4 right-4 z-40 flex items-center gap-1.5">
        <button
          type="button"
          onClick={install}
          className="flex items-center gap-2 rounded-full bg-oak-800 text-white px-4 py-2.5 shadow-lift text-xs font-medium min-h-[40px] whitespace-nowrap hover:bg-oak-900 transition"
        >
          <Download className="w-3.5 h-3.5" />
          {lang === 'es' ? 'Instalar app' : 'Install app'}
        </button>
        <button
          type="button"
          onClick={dismiss}
          className="rounded-full bg-white/95 border border-oak-200 p-2 shadow-soft text-oak-600 hover:text-oak-900 min-h-[40px] min-w-[40px] flex items-center justify-center"
          aria-label={lang === 'es' ? 'Ocultar' : 'Dismiss'}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 bg-oak-900/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white border border-oak-100 p-6 shadow-lift space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-oak-900">
                {lang === 'es' ? 'Instalar en iPhone o iPad' : 'Install on iPhone or iPad'}
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="p-1.5 rounded-full hover:bg-oak-100 text-oak-600"
                aria-label={lang === 'es' ? 'Cerrar' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ol className="text-sm text-oak-700 space-y-2">
              <li className="flex items-center gap-2">
                <Share className="w-4 h-4 text-oak-700 shrink-0" />
                <span>
                  {lang === 'es'
                    ? '1. Pulsa el botón Compartir en Safari.'
                    : '1. Tap the Share button in Safari.'}
                </span>
              </li>
              <li>
                {lang === 'es'
                  ? '2. Desliza y selecciona «Añadir a pantalla de inicio».'
                  : '2. Scroll down and tap «Add to Home Screen».'}
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="btn-primary w-full"
            >
              {lang === 'es' ? 'Entendido' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </>
  )
}
