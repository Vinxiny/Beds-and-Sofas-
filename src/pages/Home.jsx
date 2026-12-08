import { Link } from 'react-router-dom'
import { useStore } from '../lib/store'
import ProductCard from '../components/ProductCard'

export default function Home() {
  const { products, categories, loading, lang } = useStore()
  const featured = products.filter((p) => p.featured).slice(0, 8)
  const recent = products.slice(0, 8)
  const show = featured.length ? featured : recent

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8 space-y-10">
      {/* Compact identity strip — not a giant hero */}
      <section className="plate p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-oak-500 mb-1">
            La Zenia · Alicante
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-oak-900">
            {lang === 'es' ? 'Muebles para vivir bien' : 'Furniture made for real life'}
          </h1>
          <p className="text-sm text-oak-600 mt-2 max-w-xl">
            {lang === 'es'
              ? 'Camas, colchones y sofás. Consulta y pedido por WhatsApp con precio verificado.'
              : 'Beds, mattresses and sofas. Enquire and order on WhatsApp with verified pricing.'}
          </p>
        </div>
        <Link to="/shop" className="btn-primary shrink-0">
          {lang === 'es' ? 'Ver tienda' : 'Browse shop'}
        </Link>
      </section>

      {/* Category plates */}
      <section>
        <h2 className="font-display text-xl font-semibold text-oak-900 mb-4">
          {lang === 'es' ? 'Categorías' : 'Categories'}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(categories?.length
            ? categories
            : [
                { slug: 'sofas', name_es: 'Sofás', name_en: 'Sofas' },
                { slug: 'camas', name_es: 'Camas', name_en: 'Beds' },
                { slug: 'colchones', name_es: 'Colchones', name_en: 'Mattresses' },
                { slug: 'muebles', name_es: 'Muebles', name_en: 'Furniture' },
              ]
          ).map((c) => (
            <Link
              key={c.slug}
              to={`/shop?cat=${c.slug}`}
              className="plate-hover p-4 text-center min-h-[88px] flex flex-col items-center justify-center"
            >
              <span className="font-display text-lg font-semibold text-oak-900">
                {lang === 'es' ? c.name_es : c.name_en}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Product plates */}
      <section>
        <div className="flex items-end justify-between gap-3 mb-4">
          <h2 className="font-display text-xl font-semibold text-oak-900">
            {lang === 'es' ? 'Destacados' : 'Featured'}
          </h2>
          <Link to="/shop" className="text-sm font-medium text-oak-600 hover:text-oak-900">
            {lang === 'es' ? 'Ver todo' : 'View all'}
          </Link>
        </div>
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="plate aspect-[3/4] animate-pulse bg-oak-50" />
            ))}
          </div>
        ) : show.length === 0 ? (
          <div className="plate p-10 text-center text-oak-500 text-sm">
            {lang === 'es'
              ? 'Aún no hay productos publicados. El administrador puede añadirlos desde /admin.'
              : 'No published products yet. Add them from /admin.'}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {show.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* Trust plates */}
      <section className="grid sm:grid-cols-3 gap-3">
        {[
          {
            t: lang === 'es' ? 'Precio verificado' : 'Verified price',
            d:
              lang === 'es'
                ? 'El total oficial se calcula en el sistema, no solo en WhatsApp.'
                : 'Official totals are calculated in the system, not only in WhatsApp.',
          },
          {
            t: lang === 'es' ? 'Pedido por WhatsApp' : 'Order via WhatsApp',
            d:
              lang === 'es'
                ? 'Fácil de confirmar con el equipo en La Zenia.'
                : 'Easy to confirm with the team in La Zenia.',
          },
          {
            t: lang === 'es' ? 'Entrega local' : 'Local delivery',
            d:
              lang === 'es'
                ? 'Consulta disponibilidad y entrega en la zona.'
                : 'Ask about availability and delivery in the area.',
          },
        ].map((x) => (
          <div key={x.t} className="plate p-5">
            <p className="font-semibold text-oak-900 mb-1">{x.t}</p>
            <p className="text-sm text-oak-600 leading-relaxed">{x.d}</p>
          </div>
        ))}
      </section>
    </div>
  )
}
