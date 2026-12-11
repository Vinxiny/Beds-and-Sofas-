const RELOAD_KEY = 'bs_chunk_reload_at'
const RELOAD_WINDOW_MS = 30_000

export function isChunkLoadError(err) {
  const msg = String(err?.message || err || '').toLowerCase()
  return (
    msg.includes('dynamically imported module') ||
    msg.includes('importing a module script failed') ||
    msg.includes('loading chunk') ||
    msg.includes('loading css chunk') ||
    err?.name === 'ChunkLoadError'
  )
}

export function cleanChunkReloadUrl() {
  if (typeof window === 'undefined') return
  try {
    const url = new URL(window.location.href)
    if (url.searchParams.has('_r')) {
      url.searchParams.delete('_r')
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
    }
  } catch {
    // ignore URL errors
  }
}

export async function recoverFromStaleChunk({ force = false } = {}) {
  if (typeof window === 'undefined') return false

  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0)
    if (!force && last && Date.now() - last < RELOAD_WINDOW_MS) {
      return false
    }
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
  } catch {
    if (!force) return false
  }

  try {
    if ('serviceWorker' in navigator && navigator.serviceWorker.getRegistrations) {
      const regs = await navigator.serviceWorker.getRegistrations()
      await Promise.allSettled(
        regs.map(async (reg) => {
          if (reg.waiting) {
            reg.waiting.postMessage({ type: 'SKIP_WAITING' })
          }
          await reg.unregister().catch(() => {})
        })
      )
    }
  } catch {
    // ignore SW errors
  }

  try {
    if ('caches' in window && caches.keys) {
      const keys = await caches.keys()
      await Promise.allSettled(
        keys
          .filter(
            (k) =>
              k.includes('workbox') ||
              k.includes('precache') ||
              k.includes('vite') ||
              k.includes('pages-cache')
          )
          .map((k) => caches.delete(k))
      )
    }
  } catch {
    // ignore cache errors
  }

  try {
    const nextUrl = new URL(window.location.href)
    nextUrl.searchParams.set('_r', String(Date.now()))
    window.location.replace(nextUrl.toString())
  } catch {
    window.location.reload()
  }
  return true
}
