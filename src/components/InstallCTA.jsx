import { useEffect, useState } from 'react'
import { Download, X } from 'lucide-react'
import { useStore } from '../lib/store'

export default function InstallCTA() {
  const { lang } = useStore()
  const [deferred, setDeferred] = useState(null)
  const [hidden, setHidden] = useState(false)
  const [isStandalone, setIsStandalone] = useState(false)

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    setIsStandalone(standalone)
    if (standalone || localStorage.getItem('bs_hide_install') === '1') {
      setHidden(true)
    }
    const onPrompt = (e) => {
      e.preventDefault()
      setDeferred(e)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])

  if (hidden || isStandalone) return null

  const install = async () => {
    if (deferred) {
      deferred.prompt()
      const { outcome } = await deferred.userChoice
      if (outcome === 'accepted') setHidden(true)
      setDeferred(null)
    } else {
      // iOS / unsupported: show short tip
      alert(
        lang === 'es'
          ? 'En iPhone: Compartir → Añadir a pantalla de inicio'
          : 'On iPhone: Share → Add to Home Screen'
      )
    }
  }

  const dismiss = () => {
    setHidden(true)
    localStorage.setItem('bs_hide_install', '1')
  }

  return (
    <div className="fixed bottom-20 right-4 z-40 flex flex-col items-end gap-2 sm:bottom-6">
      <button
        type="button"
        onClick={dismiss}
        className="rounded-full bg-white/90 border border-oak-200 p-1.5 shadow-soft text-oak-500"
        aria-label="Dismiss"
      >
        <X className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={install}
        className="flex items-center gap-2 rounded-full bg-oak-800 text-white pl-3 pr-4 py-2.5 shadow-lift text-sm font-medium min-h-[44px]"
      >
        <Download className="w-4 h-4" />
        {lang === 'es' ? 'Instalar app' : 'Install app'}
      </button>
    </div>
  )
}
