import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, MapPin, Truck, ShieldCheck, MessageCircle, Clock, Star, Compass } from 'lucide-react'
import { useStore } from '../lib/store'
import { DEFAULT_CATEGORIES } from '../lib/products'
import { VERIFIED_MAPS_URL, LANDLINE_NUMBER } from '../lib/config'
import { usePageSeo, buildFurnitureStoreSchema } from '../lib/seo'
import ProductCard from '../components/ProductCard'
import heroShowroom from '../assets/images/hero_showroom_lazenia_1796819645125.jpg'
import catBedsImg from '../assets/images/cat_beds_oak_1796904659641.jpg'
import catMattressesImg from '../assets/images/cat_mattresses_cloud_1796904660334.jpg'
import catSofasImg from '../assets/images/cat_sofas_linen_1796904660446.jpg'
import catFurnitureImg from '../assets/images/cat_furniture_sideboard_1796904661004.jpg'

const CATEGORY_PHOTOS = {
  camas: catBedsImg,
  colchones: catMattressesImg,
  sofas: catSofasImg,
  muebles: catFurnitureImg,
}

export default function Home() {
  const { products, categories, business, whatsappNumber, loading, loadError, lang, isOnline } = useStore()
  const [activeCat, setActiveCat] = useState('all')

  const catList = categories?.length ? categories : DEFAULT_CATEGORIES

  const featuredList = useMemo(() => {
    let base = products.filter((p) => p.featured)
    if (!base.length) base = products
    if (activeCat !== 'all') {
      return products.filter((p) => p.category === activeCat).slice(0, 8)
    }
    return base.slice(0, 8)
  }, [products, activeCat])

  const countsByCat = useMemo(() => {
    const map = {}
    for (const p of products) {
      map[p.category] = (map[p.category] || 0) + 1
    }
    return map
  }, [products])

  const locationLine = business?.city || 'La Zenia, Alicante'
  const introDesc =
    (lang === 'es' ? business?.description_es : business?.description_en) ||
    (lang === 'es'
      ? 'Camas, canapés, colchones ergonómicos y sofás tapizados seleccionados en nuestro showroom de C.C. Zeniamar. Disponibilidad real y confirmación por WhatsApp.'
      : 'Beds, storage bases, ergonomic mattresses and upholstered sofas from our Zeniamar showroom. Real stock and direct WhatsApp confirmation.')
  const openingHours =
    (lang === 'es' ? business?.opening_hours_es : business?.opening_hours_en) ||
    (lang === 'es'
      ? 'Lun–Vie 09:00 – 18:00 · Sáb 10:00 – 14:00'
      : 'Mon–Fri 09:00 – 18:00 · Sat 10:00 – 14:00')
  const mapsHref = business?.maps_url || VERIFIED_MAPS_URL
  const landline = business?.phone || LANDLINE_NUMBER

  const schema = useMemo(() => buildFurnitureStoreSchema(business), [business])

  usePageSeo({
    title:
      lang === 'es'
        ? `${business?.business_name || 'Beds & Sofas Spain'} · Camas, Colchones y Sofás en La Zenia`
        : `${business?.business_name || 'Beds & Sofas Spain'} · Beds, Mattresses & Sofas in La Zenia`,
    description: introDesc,
    canonicalPath: '/',
    jsonLd: schema,
  })

  return (
    <div>
      {/* Section 1: Architectural Showroom Hero + Service Strip */}
      <section className="bg-white border-b border-oak-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 lg:py-14">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between gap-8 py-2">
              <div className="space-y-4">
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-oak-500">
                  {locationLine} · C.C. Zeniamar
                </p>
                <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.25rem] font-semibold text-oak-900 leading-[1.08]">
                  {lang === 'es'
                    ? 'Descanso y mobiliario para vivir con calma'
                    : 'Bespoke rest and timeless Mediterranean furniture'}
                </h1>
                <p className="text-base text-oak-600 leading-relaxed max-w-md">
                  {introDesc}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link to="/shop" className="btn-primary">
                  {lang === 'es' ? 'Explorar colección' : 'Explore collection'}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link to="/shop?finder=1" className="btn-secondary">
                  <Compass className="w-4 h-4" />
                  {lang === 'es' ? 'Asistente de elección' : 'Guided finder'}
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-lg overflow-hidden bg-linen-200 aspect-[16/10] lg:aspect-auto lg:min-h-[430px] border border-oak-200/70 isolate">
              <img
                src={heroShowroom}
                width={1200}
                height={896}
                decoding="async"
                alt={
                  lang === 'es'
                    ? 'Showroom Beds & Sofas en La Zenia con sofá de lino y mesa de roble'
                    : 'Beds & Sofas La Zenia showroom featuring linen sofa and oak table'
                }
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* 4-column Trust Strip */}
          <div className="mt-10 pt-8 border-t border-oak-200/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-oak-700 shrink-0 mt-1" />
              <div>
                <p className="text-sm font-semibold text-oak-900">
                  {lang === 'es' ? 'Showroom en La Zenia' : 'La Zenia showroom'}
                </p>
                <p className="text-xs text-oak-500 mt-0.5">
                  {lang === 'es'
                    ? 'Prueba firmezas, telas antimanchas y acabados en C.C. Zeniamar.'
                    : 'Test firmness, stain-repellent fabrics and finishes in person.'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Truck className="w-4 h-4 text-oak-700 shrink-0 mt-1" />
              <div>
                <p className="text-sm font-semibold text-oak-900">
                  {lang === 'es' ? 'Entrega y montaje local' : 'Local delivery & assembly'}
                </p>
                <p className="text-xs text-oak-500 mt-0.5">
                  {lang === 'es'
                    ? 'Servicio en Orihuela Costa y Vega Baja con montaje en estancia.'
                    : 'Orihuela Costa & Vega Baja delivery with room assembly.'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-oak-700 shrink-0 mt-1" />
              <div>
                <p className="text-sm font-semibold text-oak-900">
                  {lang === 'es' ? 'Precios verificados' : 'Verified live pricing'}
                </p>
                <p className="text-xs text-oak-500 mt-0.5">
                  {lang === 'es'
                    ? 'Stock e importes confirmados directamente en tienda.'
                    : 'Authoritative store stock and server-checked totals.'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MessageCircle className="w-4 h-4 text-oak-700 shrink-0 mt-1" />
              <div>
                <p className="text-sm font-semibold text-oak-900">
                  {lang === 'es' ? 'Atención ES / EN directa' : 'Direct ES / EN service'}
                </p>
                <p className="text-xs text-oak-500 mt-0.5">
                  {lang === 'es'
                    ? `WhatsApp y teléfono showroom (${landline}).`
                    : `WhatsApp & showroom landline (${landline}).`}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-16 sm:space-y-20">
        {/* Section 2: Curated Collections */}
        <section>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-oak-500 mb-1">
                {lang === 'es' ? 'Por estancia' : 'By room'}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-oak-900">
                {lang === 'es' ? 'Colecciones principales' : 'Curated collections'}
              </h2>
            </div>
            <Link
              to="/shop"
              className="text-sm font-medium text-oak-800 hover:text-oak-950 underline underline-offset-4 whitespace-nowrap"
            >
              {lang === 'es' ? 'Explorar todas las categorías' : 'Explore all categories'}
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {catList.slice(0, 4).map((c) => {
              const photo = CATEGORY_PHOTOS[c.slug] || catFurnitureImg
              const count = countsByCat[c.slug] || 0
              return (
                <Link
                  key={c.slug}
                  to={`/shop?cat=${c.slug}`}
                  className="group relative aspect-[4/3] rounded-lg overflow-hidden bg-linen-200 border border-oak-200/80 block isolate"
                >
                  <img
                    src={photo}
                    width={720}
                    height={538}
                    decoding="async"
                    alt={lang === 'es' ? c.name_es : c.name_en}
                    className="w-full h-full object-cover md:transition md:duration-300 md:group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent pointer-events-none" />
                  <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 text-white flex items-end justify-between gap-2">
                    <div>
                      <h3 className="font-display text-xl sm:text-2xl font-semibold text-white leading-tight">
                        {lang === 'es' ? c.name_es : c.name_en}
                      </h3>
                      {count > 0 && isOnline && (
                        <p className="text-xs text-white/80 tabular-nums mt-0.5">
                          {count} {lang === 'es' ? (count === 1 ? 'pieza' : 'piezas') : count === 1 ? 'piece' : 'pieces'}
                        </p>
                      )}
                    </div>
                    <ArrowRight className="w-4 h-4 text-white/90 transition-transform group-hover:translate-x-0.5 shrink-0 mb-1" />
                  </div>
                </Link>
              )
            })}
          </div>
        </section>

        {/* Section 3: Featured Catalogue with Live Filter Tabs */}
        <section>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 pb-4 border-b border-oak-200/80">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-oak-500 mb-1">
                {isOnline
                  ? lang === 'es'
                    ? 'Catálogo en vivo'
                    : 'Live showroom stock'
                  : lang === 'es'
                    ? 'Modo sin conexión'
                    : 'Offline mode'}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-oak-900">
                {lang === 'es' ? 'Piezas destacadas' : 'Featured pieces'}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-1 p-1 bg-linen-200/80 rounded-md overflow-x-auto max-w-full">
                <button
                  type="button"
                  onClick={() => setActiveCat('all')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-[4px] whitespace-nowrap transition-colors ${
                    activeCat === 'all'
                      ? 'bg-white text-oak-900 shadow-card'
                      : 'text-oak-600 hover:text-oak-900'
                  }`}
                >
                  {lang === 'es' ? 'Destacados' : 'Featured'}
                </button>
                {catList.slice(0, 4).map((c) => (
                  <button
                    key={c.slug}
                    type="button"
                    onClick={() => setActiveCat(c.slug)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-[4px] whitespace-nowrap transition-colors ${
                      activeCat === c.slug
                        ? 'bg-white text-oak-900 shadow-card'
                        : 'text-oak-600 hover:text-oak-900'
                    }`}
                  >
                    {lang === 'es' ? c.name_es : c.name_en}
                  </button>
                ))}
              </div>

              <Link
                to="/shop"
                className="text-sm font-medium text-oak-800 hover:text-oak-950 whitespace-nowrap underline underline-offset-4 ml-auto md:ml-2"
              >
                {lang === 'es' ? 'Ver todo' : 'View all'}
              </Link>
            </div>
          </div>

          {!isOnline && featuredList.length === 0 ? (
            <div className="plate p-10 text-center space-y-3">
              <h3 className="font-display text-2xl font-semibold text-oak-900">
                {lang === 'es' ? 'Modo sin conexión' : 'You are offline'}
              </h3>
              <p className="text-sm text-oak-600 max-w-md mx-auto">
                {lang === 'es'
                  ? 'Necesitas conexión a internet para consultar precios actualizados y disponibilidad real.'
                  : 'An internet connection is required to view current prices and live stock.'}
              </p>
            </div>
          ) : loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="plate aspect-[4/5] animate-pulse bg-linen-200" />
              ))}
            </div>
          ) : loadError ? (
            <div className="plate p-8 text-center space-y-2">
              <p className="text-sm text-red-700 font-medium">{loadError}</p>
            </div>
          ) : featuredList.length === 0 ? (
            <div className="plate p-10 text-center space-y-4">
              <h3 className="font-display text-2xl font-semibold text-oak-900">
                {activeCat === 'all'
                  ? lang === 'es'
                    ? 'El catálogo se está preparando'
                    : 'Catalogue is being prepared'
                  : lang === 'es'
                    ? 'Sin piezas en esta categoría'
                    : 'No pieces in this category yet'}
              </h3>
              <div className="flex flex-wrap justify-center gap-3">
                {activeCat !== 'all' ? (
                  <button type="button" onClick={() => setActiveCat('all')} className="btn-secondary text-sm">
                    {lang === 'es' ? 'Ver destacados' : 'Show featured'}
                  </button>
                ) : (
                  <>
                    <a
                      href={`https://wa.me/${whatsappNumber}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary text-sm"
                    >
                      <MessageCircle className="w-4 h-4" />
                      {lang === 'es' ? 'Consultar por WhatsApp' : 'Ask on WhatsApp'}
                    </a>
                    <Link to="/about" className="btn-secondary text-sm">
                      {lang === 'es' ? 'Visitar showroom' : 'Visit showroom'}
                    </Link>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {featuredList.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </section>

        {/* Section 4: Family Showroom Story, Verified Google Listing & Consultation */}
        <section className="bg-white border border-oak-200/80 rounded-lg overflow-hidden">
          <div className="grid lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 aspect-[4/3] lg:aspect-auto bg-linen-200 overflow-hidden">
              <img
                src="/about-couple.jpg"
                alt={lang === 'es' ? 'Propietarios del showroom Beds & Sofas en La Zenia' : 'Beds & Sofas La Zenia showroom owners'}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-oak-500">
                  {lang === 'es' ? 'Showroom físico y reseñas verificadas' : 'Physical showroom & verified reviews'}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-oak-900 leading-tight">
                  {lang === 'es'
                    ? 'Visítanos en Centro Comercial Zeniamar'
                    : 'Visit us at Centro Comercial Zeniamar'}
                </h2>
                <p className="text-sm sm:text-base text-oak-600 leading-relaxed">
                  {lang === 'es'
                    ? 'Te asesoramos sobre medidas exactas, firmezas de colchón y tapicerías pensadas para el hogar mediterráneo. También puedes consultar directamente opiniones de clientes en nuestro perfil verificado de Google.'
                    : 'We advise on exact dimensions, mattress support and upholstery made for Mediterranean homes. You can also read customer feedback directly on our verified Google listing.'}
                </p>

                <div className="pt-2 space-y-1.5 text-xs text-oak-600 border-t border-oak-100">
                  <p className="flex items-center gap-2 pt-2">
                    <MapPin className="w-3.5 h-3.5 text-oak-700 shrink-0" />
                    <span>{business?.address_line || 'C. Maestro Torralba, Local 3 & 9 · C.C. Zeniamar'}, {locationLine}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-oak-700 shrink-0" />
                    <span>{openingHours}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={`https://wa.me/${whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                >
                  <MessageCircle className="w-4 h-4" />
                  {lang === 'es' ? 'Consultar por WhatsApp' : 'Message on WhatsApp'}
                </a>
                <a
                  href={mapsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary"
                >
                  <Star className="w-4 h-4 text-walnut-500" />
                  {lang === 'es' ? 'Leer reseñas en Google' : 'Read our Google reviews'}
                </a>
                <Link to="/about" className="text-sm font-medium text-oak-800 hover:text-oak-950 underline underline-offset-4 px-2 py-2">
                  {lang === 'es' ? 'Cómo llegar' : 'Showroom & map'}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
