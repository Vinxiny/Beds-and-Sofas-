import { Link } from 'react-router-dom'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import ProductCard from '../components/ProductCard'

export default function Home() {
  const { products, lang } = useStore()
  const featured = products.filter((p) => p.featured).slice(0, 4)

  return (
    <div>
      {/* Hero — video slot: put public/hero-sofa.mp4 (portrait ~26s) */}
      <section className="relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 pt-10 pb-16 lg:pt-16 lg:pb-24 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 order-2 lg:order-1">
            <p className="text-oak-500 text-xs font-semibold tracking-[0.2em] uppercase mb-4">
              La Zenia · Alicante
            </p>
            <h1 className="font-display text-[2.75rem] sm:text-5xl lg:text-[3.4rem] font-semibold text-oak-900 leading-[1.08] tracking-tightest">
              {lang === 'es'
                ? 'Muebles que invitan a quedarse'
                : 'Furniture that invites you to stay'}
            </h1>
            <p className="mt-5 text-oak-500 text-base leading-relaxed max-w-md">
              {lang === 'es'
                ? 'Camas, colchones y sofás elegidos con cuidado. Entrega local y atención personal en nuestro showroom.'
                : 'Beds, mattresses and sofas chosen with care. Local delivery and personal service from our showroom.'}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/shop" className="btn-primary">
                {t(lang, 'shopAll')}
              </Link>
              <Link to="/about" className="btn-secondary">
                {t(lang, 'about')}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 order-1 lg:order-2">
            <div className="relative aspect-[3/4] sm:aspect-[4/5] lg:aspect-[5/4] rounded-[2rem] overflow-hidden bg-oak-200 shadow-lift">
              {/* Portrait video — place file at public/hero-sofa.mp4 */}
              <video
                className="absolute inset-0 w-full h-full object-cover"
                autoPlay
                muted
                loop
                playsInline
                poster="https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=1200&q=80"
              >
                <source src="/hero-sofa.mp4" type="video/mp4" />
              </video>
              {/* Fallback image if video missing */}
              <img
                src="https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=1200&q=80"
                alt=""
                className="absolute inset-0 w-full h-full object-cover -z-10"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 pb-20">
        <div className="flex items-end justify-between mb-8">
          <h2 className="font-display text-3xl font-semibold text-oak-900">
            {t(lang, 'featured')}
          </h2>
          <Link
            to="/shop"
            className="text-sm font-medium text-oak-600 hover:text-oak-900"
          >
            {t(lang, 'shopAll')} →
          </Link>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
          {featured.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      <section className="bg-oak-800 text-linen-100">
        <div className="max-w-6xl mx-auto px-4 py-12 grid sm:grid-cols-3 gap-8 text-center">
          <div>
            <p className="font-display text-2xl font-semibold">4.8</p>
            <p className="text-sm text-linen-200/70 mt-1">Google reviews</p>
          </div>
          <div>
            <p className="font-display text-2xl font-semibold">
              {t(lang, 'freeDelivery')}
            </p>
            <p className="text-sm text-linen-200/70 mt-1">Costa Blanca</p>
          </div>
          <div>
            <p className="font-display text-2xl font-semibold">
              {lang === 'es' ? 'Showroom' : 'Showroom'}
            </p>
            <p className="text-sm text-linen-200/70 mt-1">Zeniamar, La Zenia</p>
          </div>
        </div>
      </section>
    </div>
  )
}
