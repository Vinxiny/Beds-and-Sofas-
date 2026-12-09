import { Link } from 'react-router-dom'
import { ArrowRight, MapPin, ShieldCheck, Truck } from 'lucide-react'
import { useStore } from '../lib/store'
import { DEFAULT_CATEGORIES } from '../lib/products'
import ProductCard from '../components/ProductCard'
import heroShowroom from '../assets/images/hero_showroom_lazenia_1796819645125.jpg'

export default function Home() {
  const { products, categories, loading, loadError, lang } = useStore()
  const featured = products.filter((p) => p.featured).slice(0, 8)
  const recent = products.slice(0, 8)
  const show = featured.length ? featured : recent
  const catList = categories?.length ? categories : DEFAULT_CATEGORIES

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 sm:py-10 space-y-12 sm:space-y-16">
      {/* Section 1: Mediterranean Furniture Showroom Hero */}
      <section className="grid lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        <div className="lg:col-span-5 plate p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <p className="text-xs font-medium tracking-wider uppercase text-oak-500 mb-3">
              La Zenia · Alicante
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-oak-900 leading-[1.12]">
              {lang === 'es'
                ? 'Descanso y muebles diseñados para vivir bien'
                : 'Beds, sofas and timeless pieces for calm living'}
            </h1>
            <p className="text-sm sm:text-base text-oak-600 mt-4 leading-relaxed">
              {lang === 'es'
                ? 'Camas, colchones y sofás seleccionados en nuestro showroom de Zeniamar. Consulta disponibilidad y confirma tu pedido por WhatsApp con total claridad.'
                : 'Curated beds, mattresses and sofas from our Zeniamar showroom. Check live availability and confirm your order via WhatsApp with verified pricing.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link to="/shop" className="btn-primary">
              {lang === 'es' ? 'Explorar tienda' : 'Browse collection'}
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/about" className="btn-secondary">
              {lang === 'es' ? 'Visitar showroom' : 'Visit showroom'}
            </Link>
          </div>
        </div>

        <div className="lg:col-span-7 plate overflow-hidden aspect-[4/3] lg:aspect-auto lg:min-h-[380px]">
          <img
            src={heroShowroom}
            alt={
              lang === 'es'
                ? 'Showroom Beds & Sofas en La Zenia con sofá de lino y mesa de roble'
                : 'Beds & Sofas La Zenia showroom featuring linen sofa and oak table'
            }
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* Section 2: Categories */}
      <section>
        <div className="flex items-end justify-between gap-3 mb-5">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-oak-900">
              {lang === 'es' ? 'Categorías' : 'Categories'}
            </h2>
            <p className="text-sm text-oak-500 mt-1">
              {lang === 'es'
                ? 'Explora nuestra colección por estancia.'
                : 'Browse our collection by room and piece.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {catList.map((c) => (
            <Link
              key={c.slug}
              to={`/shop?cat=${c.slug}`}
              className="plate-hover p-5 sm:p-6 min-h-[96px] flex flex-col justify-between group"
            >
              <span className="font-display text-xl font-semibold text-oak-900 group-hover:text-oak-700 transition-colors">
                {lang === 'es' ? c.name_es : c.name_en}
              </span>
              <span className="text-xs text-oak-500 flex items-center gap-1 mt-2">
                {lang === 'es' ? 'Ver piezas' : 'View pieces'}
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Section 3: Featured Products (real Supabase catalog only) */}
      <section>
        <div className="flex items-end justify-between gap-3 mb-5">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-oak-900">
              {lang === 'es' ? 'Piezas destacadas' : 'Featured pieces'}
            </h2>
            <p className="text-sm text-oak-500 mt-1">
              {lang === 'es'
                ? 'Disponibilidad y precios actualizados desde tienda.'
                : 'Live availability and verified store pricing.'}
            </p>
          </div>
          <Link
            to="/shop"
            className="text-sm font-medium text-oak-700 hover:text-oak-900 whitespace-nowrap shrink-0 underline underline-offset-4"
          >
            {lang === 'es' ? 'Ver catálogo completo' : 'View full catalogue'}
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="plate aspect-[3/4] animate-pulse bg-oak-50" />
            ))}
          </div>
        ) : loadError ? (
          <div className="plate p-8 text-center space-y-3">
            <p className="text-sm text-red-700 font-medium">{loadError}</p>
            <p className="text-xs text-oak-500">
              {lang === 'es'
                ? 'Verifica la conexión con Supabase y las migraciones SQL pendientes.'
                : 'Check your Supabase connection and pending SQL migrations.'}
            </p>
          </div>
        ) : show.length === 0 ? (
          <div className="plate p-8 sm:p-10 text-center space-y-4">
            <h3 className="font-display text-2xl font-semibold text-oak-900">
              {lang === 'es'
                ? 'El catálogo se está preparando'
                : 'Catalogue is being prepared'}
            </h3>
            <p className="text-sm text-oak-600 max-w-md mx-auto">
              {lang === 'es'
                ? 'Aún no hay productos publicados en la tienda. El administrador puede añadir piezas desde el panel.'
                : 'There are no published products yet. The store administrator can add products from the dashboard.'}
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <Link to="/admin" className="btn-primary">
                {lang === 'es' ? 'Ir al panel de administración' : 'Open admin dashboard'}
              </Link>
              <Link to="/about" className="btn-secondary">
                {lang === 'es' ? 'Contactar showroom' : 'Contact showroom'}
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {show.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* Section 4: Showroom Service Pillars */}
      <section className="grid sm:grid-cols-3 gap-4">
        <div className="plate p-6 space-y-2">
          <MapPin className="w-5 h-5 text-oak-700" />
          <h3 className="font-display text-xl font-semibold text-oak-900">
            {lang === 'es' ? 'Showroom en La Zenia' : 'La Zenia showroom'}
          </h3>
          <p className="text-sm text-oak-600 leading-relaxed">
            {lang === 'es'
              ? 'Asesoramiento cercano en Centro Comercial Zeniamar para probar firmezas, tejidos y medidas reales.'
              : 'Personal advice at Centro Comercial Zeniamar to test firmness, fabrics and real dimensions.'}
          </p>
        </div>

        <div className="plate p-6 space-y-2">
          <Truck className="w-5 h-5 text-oak-700" />
          <h3 className="font-display text-xl font-semibold text-oak-900">
            {lang === 'es' ? 'Entrega y montaje local' : 'Local delivery & assembly'}
          </h3>
          <p className="text-sm text-oak-600 leading-relaxed">
            {lang === 'es'
              ? 'Servicio de entrega local en Orihuela Costa y alrededores, con montaje y retirada bajo consulta.'
              : 'Local delivery across Orihuela Costa and surrounding areas, with assembly available on request.'}
          </p>
        </div>

        <div className="plate p-6 space-y-2">
          <ShieldCheck className="w-5 h-5 text-oak-700" />
          <h3 className="font-display text-xl font-semibold text-oak-900">
            {lang === 'es' ? 'Precio oficial verificado' : 'Verified store pricing'}
          </h3>
          <p className="text-sm text-oak-600 leading-relaxed">
            {lang === 'es'
              ? 'Cada solicitud genera una referencia con importes recalculados desde nuestro sistema antes de enviar por WhatsApp.'
              : 'Every enquiry generates a reference using live prices verified from our system before WhatsApp confirmation.'}
          </p>
        </div>
      </section>
    </div>
  )
}
