import { useEffect, useState } from 'react'
import { Download, X, Share, Smartphone, Monitor, CheckCircle2 } from 'lucide-react'
import { useStore } from '../lib/store'

function detectPlatform() {
  if (typeof window === 'undefined') {
    return { isStandalone: false, isIOS: false, isAndroid: false, isDesktopSafari: false }
  }
  const ua = window.navigator.userAgent.toLowerCase()
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  const isIOS = /iphone|ipad|ipod/.test(ua) || (ua.includes('macintosh') && 'ontouchend' in document)
  const isAndroid = /android/.test(ua)
  const isDesktopSafari =
    !isIOS && !isAndroid && ua.includes('safari') && !ua.includes('chrome') && !ua.includes('chromium') && !ua.includes('edg')
  return { isStandalone, isIOS, isAndroid, isDesktopSafari }
}

export default function InstallCTA() {
  const { lang, installModalOpen, setInstallModalOpen } = useStore()
  const [deferred, setDeferred] = useState(null)
  const [hidden, setHidden] = useState(false)
  const [platform, setPlatform] = useState(() => detectPlatform())
  const [installOutcome, setInstallOutcome] = useState(null) // 'accepted' | 'dismissed' | null

  useEffect(() => {
    setPlatform(detectPlatform())
    if (localStorage.getItem('bs_hide_install') === '1') {
      setHidden(true)
    }

    const mq = window.matchMedia('(display-mode: standalone)')
    const onMqChange = () => setPlatform(detectPlatform())
    mq.addEventListener?.('change', onMqChange)

    const onPrompt = (e) => {
      e.preventDefault()
      setDeferred(e)
    }
    const onInstalled = () => {
      setPlatform((prev) => ({ ...prev, isStandalone: true }))
      setDeferred(null)
      setInstallOutcome('accepted')
      setHidden(true)
    }

    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      mq.removeEventListener?.('change', onMqChange)
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const triggerInstall = async () => {
    setInstallOutcome(null)
    if (deferred) {
      await deferred.prompt()
      const { outcome } = await deferred.userChoice
      setInstallOutcome(outcome)
      if (outcome === 'accepted') {
        setHidden(true)
        setInstallModalOpen(false)
      }
      setDeferred(null)
      return
    }
    setInstallModalOpen(true)
  }

  const dismissFloating = () => {
    setHidden(true)
    localStorage.setItem('bs_hide_install', '1')
  }

  const showFloating = !hidden && !platform.isStandalone && (Boolean(deferred) || platform.isIOS)

  return (
    <>
      {showFloating && (
        <div className="fixed bottom-4 right-4 z-40 flex items-center gap-1.5">
          <button
            type="button"
            onClick={triggerInstall}
            className="flex items-center gap-2 rounded-md bg-oak-800 text-white px-4 py-2.5 shadow-lift text-xs font-medium min-h-[40px] whitespace-nowrap hover:bg-oak-900 transition"
          >
            <Download className="w-3.5 h-3.5" />
            {lang === 'es' ? 'Instalar app' : 'Install app'}
          </button>
          <button
            type="button"
            onClick={dismissFloating}
            className="rounded-md bg-white/95 border border-oak-200 p-2 shadow-soft text-oak-600 hover:text-oak-900 min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label={lang === 'es' ? 'Ocultar aviso de instalación' : 'Dismiss install prompt'}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {installModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-oak-900/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
        >
          <div className="w-full max-w-md rounded-lg bg-white border border-oak-200 p-6 shadow-lift space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="pwa-install-title" className="font-display text-2xl font-semibold text-oak-900">
                  {platform.isStandalone
                    ? lang === 'es'
                      ? 'Aplicación ya instalada'
                      : 'App already installed'
                    : lang === 'es'
                      ? 'Instalar Beds & Sofas'
                      : 'Install Beds & Sofas'}
                </h3>
                <p className="text-xs text-oak-500 mt-0.5">
                  {lang === 'es'
                    ? 'Acceso directo sin navegador ni descarga de APK.'
                    : 'Direct home-screen launch without a browser bar or APK.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInstallModalOpen(false)}
                className="p-2 rounded-md hover:bg-linen-200 text-oak-600"
                aria-label={lang === 'es' ? 'Cerrar' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {platform.isStandalone || installOutcome === 'accepted' ? (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-3 text-sm text-emerald-900">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                <span>
                  {lang === 'es'
                    ? 'Beds & Sofas ya está instalado en este dispositivo.'
                    : 'Beds & Sofas is already installed on this device.'}
                </span>
              </div>
            ) : deferred ? (
              <div className="space-y-3">
                <p className="text-sm text-oak-600 leading-relaxed">
                  {lang === 'es'
                    ? 'Tu navegador permite instalar la aplicación directamente con un toque.'
                    : 'Your browser supports direct one-tap installation for this web app.'}
                </p>
                <button
                  type="button"
                  onClick={triggerInstall}
                  className="btn-primary w-full"
                >
                  <Download className="w-4 h-4" />
                  {lang === 'es' ? 'Instalar ahora' : 'Install now'}
                </button>
              </div>
            ) : platform.isIOS ? (
              <div className="rounded-2xl bg-linen-50 border border-oak-100 p-4 space-y-2.5 text-sm text-oak-700">
                <p className="font-semibold text-oak-900 flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-oak-700" />
                  {lang === 'es' ? 'Cómo instalar en iPhone o iPad (Safari)' : 'How to install on iPhone or iPad (Safari)'}
                </p>
                <ol className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <Share className="w-4 h-4 text-oak-700 shrink-0 mt-0.5" />
                    <span>
                      {lang === 'es'
                        ? '1. Abre esta página en Safari y pulsa el icono Compartir.'
                        : '1. Open this page in Safari and tap the Share icon.'}
                    </span>
                  </li>
                  <li>
                    {lang === 'es'
                      ? '2. Desliza hacia abajo y elige «Añadir a pantalla de inicio».'
                      : '2. Scroll down and choose «Add to Home Screen».'}
                  </li>
                  <li>
                    {lang === 'es'
                      ? '3. Pulsa «Añadir» arriba a la derecha.'
                      : '3. Tap «Add» in the top-right corner.'}
                  </li>
                </ol>
              </div>
            ) : (
              <div className="rounded-2xl bg-linen-50 border border-oak-100 p-4 space-y-2 text-sm text-oak-700">
                <p className="font-semibold text-oak-900 flex items-center gap-2">
                  <Monitor className="w-4 h-4 text-oak-700" />
                  {lang === 'es'
                    ? 'Cómo instalar desde este navegador'
                    : 'How to install from this browser'}
                </p>
                <p className="leading-relaxed">
                  {platform.isDesktopSafari
                    ? lang === 'es'
                      ? 'En Safari para Mac, abre Archivo → «Añadir al Dock…».'
                      : 'In Safari on Mac, open File → «Add to Dock…».'
                    : platform.isAndroid
                      ? lang === 'es'
                        ? 'En Chrome o Edge para Android, abre el menú ⋮ del navegador y pulsa «Instalar aplicación» o «Añadir a pantalla de inicio».'
                        : 'In Chrome or Edge on Android, open the browser menu ⋮ and tap «Install app» or «Add to Home screen».'
                      : lang === 'es'
                        ? 'En Chrome o Edge de escritorio, pulsa el icono de instalación en la barra de direcciones o abre el menú ⋮ → «Instalar Beds & Sofas».'
                        : 'In Chrome or Edge on desktop, click the install icon in the address bar or open menu ⋮ → «Install Beds & Sofas».'}
                </p>
                {installOutcome === 'dismissed' && (
                  <p className="text-xs text-oak-500">
                    {lang === 'es'
                      ? 'Has cancelado el aviso anterior. Puedes instalar cuando quieras desde el menú del navegador.'
                      : 'You dismissed the previous prompt. You can install anytime from your browser menu.'}
                  </p>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setInstallModalOpen(false)}
              className="btn-secondary w-full"
            >
              {lang === 'es' ? 'Cerrar' : 'Close'}
            </button>
          </div>
        </div>
      )}
    </>
  )
}
