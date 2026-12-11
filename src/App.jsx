import { lazy, Suspense } from 'react'
import { Routes, Route, Link } from 'react-router-dom'
import Layout from './components/Layout'
import PWAStatus from './components/PWAStatus'
import Home from './pages/Home'
import Shop from './pages/Shop'
import Product from './pages/Product'
import Cart from './pages/Cart'
import About from './pages/About'
import { DeliveryPage, PrivacyPage, TermsPage, ReturnsPage } from './pages/InfoPages'
import { useStore } from './lib/store'
import { isChunkLoadError, recoverFromStaleChunk } from './lib/chunkRecovery'

function lazyWithRetry(importer) {
  return lazy(async () => {
    try {
      return await importer()
    } catch (firstErr) {
      if (!isChunkLoadError(firstErr)) throw firstErr
      await new Promise((r) => setTimeout(r, 300))
      try {
        return await importer()
      } catch (secondErr) {
        if (isChunkLoadError(secondErr)) {
          const reloaded = await recoverFromStaleChunk()
          if (reloaded) {
            return new Promise(() => {})
          }
        }
        throw secondErr
      }
    }
  })
}

const Admin = lazyWithRetry(() => import('./pages/Admin'))

function AdminRouteFallback() {
  const { lang } = useStore()
  return (
    <div className="min-h-screen flex items-center justify-center text-sm text-oak-600 bg-[#F4F1EC]">
      {lang === 'es' ? 'Cargando panel…' : 'Loading admin…'}
    </div>
  )
}

function NotFound() {
  const { lang } = useStore()
  return (
    <div className="max-w-lg mx-auto px-4 py-16 text-center">
      <div className="plate p-10 space-y-4">
        <h1 className="font-display text-2xl font-semibold text-oak-900">
          {lang === 'es' ? 'Página no encontrada' : 'Page not found'}
        </h1>
        <p className="text-sm text-oak-500">
          {lang === 'es'
            ? 'La dirección que buscas no existe en nuestra tienda.'
            : 'The page you are looking for does not exist.'}
        </p>
        <Link to="/" className="btn-primary inline-flex">
          {lang === 'es' ? 'Volver al inicio' : 'Back to home'}
        </Link>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <>
      <PWAStatus />
      <Routes>
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={<AdminRouteFallback />}>
              <Admin />
            </Suspense>
          }
        />
        <Route
          path="/*"
          element={
            <Layout>
              <Routes>
                <Route index element={<Home />} />
                <Route path="shop" element={<Shop />} />
                <Route path="product/:id" element={<Product />} />
                <Route path="cart" element={<Cart />} />
                <Route path="about" element={<About />} />
                <Route path="showroom" element={<About />} />
                <Route path="delivery" element={<DeliveryPage />} />
                <Route path="legal/privacy" element={<PrivacyPage />} />
                <Route path="legal/terms" element={<TermsPage />} />
                <Route path="legal/returns" element={<ReturnsPage />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Layout>
          }
        />
      </Routes>
    </>
  )
}
