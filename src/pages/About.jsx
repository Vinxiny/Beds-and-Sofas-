import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, MessageCircle, Clock, ExternalLink, Phone, Navigation, Star, Map } from 'lucide-react'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'
import {
  LANDLINE_NUMBER,
  VERIFIED_MAPS_URL,
  VERIFIED_DIRECTIONS_URL,
  VERIFIED_MAPS_EMBED_URL,
} from '../lib/config'
import { usePageSeo, buildFurnitureStoreSchema } from '../lib/seo'

function safeHttpUrl(url) {
  const trimmed = String(url || '').trim()
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return null
}

export default function About() {
  const { lang, business, whatsappNumber } = useStore()
  const [showMap, setShowMap] = useState(false)

  const desc =
    (lang === 'es' ? business?.description_es : business?.description_en) ||
    (lang === 'es'
      ? 'Atención cercana, piezas seleccionadas con criterio y entrega local desde nuestro showroom en Centro Comercial Zeniamar.'
      : 'Personal service, carefully selected pieces and local delivery from our showroom at Centro Comercial Zeniamar.')
  const openingHours =
    (lang === 'es' ? business?.opening_hours_es : business?.opening_hours_en) ||
    (lang === 'es'
      ? 'Lun–Vie 09:00 – 18:00 · Sáb 10:00 – 14:00 · Dom Cerrado'
      : 'Mon–Fri 09:00 – 18:00 · Sat 10:00 – 14:00 · Sun Closed')
  const mapsHref = safeHttpUrl(business?.maps_url) || VERIFIED_MAPS_URL
  const directionsHref = safeHttpUrl(business?.directions_url) || VERIFIED_DIRECTIONS_URL
  const instagramHref = safeHttpUrl(business?.instagram_url)
  const facebookHref = safeHttpUrl(business?.facebook_url)
  const landline = business?.phone || LANDLINE_NUMBER

  const schema = useMemo(() => buildFurnitureStoreSchema(business), [business])

  usePageSeo({
    title:
      lang === 'es'
        ? 'Showroom La Zenia · Beds & Sofas Spain'
        : 'La Zenia Showroom · Beds & Sofas Spain',
    description: desc,
    canonicalPath: '/about',
    jsonLd: schema,
  })

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-16">
      <div className="max-w-2xl space-y-3 pb-8 border-b border-oak-200/80">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-oak-500">
          {business?.city || 'La Zenia, Orihuela Costa · Alicante'}
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-oak-900">
          {t(lang, 'aboutTitle')}
        </h1>
        <p className="text-oak-600 text-base leading-relaxed">{desc}</p>
      </div>

      <div className="grid md:grid-cols-2 gap-8 sm:gap-12 items-stretch">
        <div className="rounded-lg overflow-hidden border border-oak-200/80 aspect-[4/3] md:aspect-auto bg-linen-200">
          <img
            src="/about-couple.jpg"
            alt={lang === 'es' ? 'Propietarios de Beds & Sofas' : 'Beds & Sofas owners'}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="flex flex-col justify-center space-y-4">
          <h2 className="font-display text-3xl font-semibold text-oak-900">
            {lang === 'es' ? 'De nuestra familia a la tuya' : 'From our family to yours'}
          </h2>
          <p className="text-oak-600 leading-relaxed">
            {lang === 'es'
              ? 'En Beds & Sofas Spain ayudamos a elegir camas, canapés, colchones ergonómicos, cabeceros y sofás a medida con tejidos antimanchas pensados para durar.'
              : 'At Beds & Sofas Spain we help you choose beds, ottoman bases, ergonomic mattresses, headboards and made-to-order sofas in durable, stain-repellent fabrics.'}
          </p>
          <p className="text-oak-600 leading-relaxed">
            {lang === 'es'
              ? 'Ofrecemos entrega local en La Zenia, Orihuela Costa y alrededores, montaje en domicilio y retirada de mobiliario antiguo bajo consulta.'
              : 'We coordinate local delivery across La Zenia, Orihuela Costa and nearby towns, with room assembly and old-furniture removal on request.'}
          </p>
          <div className="pt-1">
            <Link to="/delivery" className="text-sm font-medium text-oak-800 underline underline-offset-4">
              {lang === 'es' ? 'Ver condiciones de entrega y montaje' : 'View local delivery & assembly details'}
            </Link>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-8 sm:gap-12 items-stretch">
        <div className="order-2 md:order-1 flex flex-col justify-center space-y-5">
          <h2 className="font-display text-3xl font-semibold text-oak-900">
            {lang === 'es' ? 'Atención personal en español e inglés' : 'Personal guidance in Spanish & English'}
          </h2>
          <p className="text-oak-600 leading-relaxed">
            {lang === 'es'
              ? 'Medidas, firmezas, tapicerías y presupuestos — sin prisas y con atención directa en tienda, por teléfono fijo o WhatsApp.'
              : 'Dimensions, mattress support, upholstery options and custom quotes — unhurried service in store, by landline or on WhatsApp.'}
          </p>
          <div className="flex flex-wrap gap-3 items-center">
            <a
              href={`https://wa.me/${whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-flex"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp · +{whatsappNumber}
            </a>
            <a
              href={`tel:${landline.replace(/\s+/g, '')}`}
              className="btn-secondary inline-flex"
            >
              <Phone className="w-4 h-4" />
              {landline}
            </a>
            {instagramHref && (
              <a href={instagramHref} target="_blank" rel="noopener noreferrer" className="btn-secondary">
                Instagram
              </a>
            )}
            {facebookHref && (
              <a href={facebookHref} target="_blank" rel="noopener noreferrer" className="btn-secondary">
                Facebook
              </a>
            )}
          </div>
        </div>
        <div className="order-1 md:order-2 rounded-lg overflow-hidden border border-oak-200/80 aspect-[4/3] md:aspect-auto bg-linen-200">
          <img
            src="/about-staff.jpg"
            alt={lang === 'es' ? 'Equipo de tienda Beds & Sofas' : 'Beds & Sofas store team'}
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Location, Directions & Lightweight Map Card */}
      <div className="plate p-6 sm:p-10 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-oak-500 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              {t(lang, 'visitUs')}
            </p>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-oak-900">
              {business?.business_name || 'Beds & Sofas Spain'}
            </p>
            <p className="text-oak-700 text-sm sm:text-base">
              {business?.address_line || 'C. Maestro Torralba, Local 3 & 9 · Centro Comercial Zeniamar'},{' '}
              {business?.postal_code || '03189'} {business?.city || 'La Zenia, Orihuela Costa, Alicante'}
            </p>
            <div className="flex flex-wrap gap-x-5 gap-y-1.5 pt-1 text-xs sm:text-sm text-oak-600">
              <p className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-oak-700 shrink-0" />
                <span>{openingHours}</span>
              </p>
              <a href={`tel:${landline.replace(/\s+/g, '')}`} className="flex items-center gap-1.5 hover:text-oak-900 font-medium">
                <Phone className="w-3.5 h-3.5 text-oak-700 shrink-0" />
                <span>{landline}</span>
              </a>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <a
              href={mapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary inline-flex"
            >
              <ExternalLink className="w-4 h-4" />
              {lang === 'es' ? 'Ver en Google Maps' : 'View on Google Maps'}
            </a>
            <a
              href={directionsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-flex"
            >
              <Navigation className="w-4 h-4" />
              {lang === 'es' ? 'Cómo llegar' : 'Get directions'}
            </a>
          </div>
        </div>

        <div className="pt-4 border-t border-oak-200/80 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setShowMap((v) => !v)}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-oak-800 hover:text-oak-950 underline underline-offset-4"
            >
              <Map className="w-4 h-4" />
              {showMap
                ? lang === 'es'
                  ? 'Ocultar mapa interactivo'
                  : 'Hide interactive map'
                : lang === 'es'
                  ? 'Cargar mapa interactivo de Zeniamar'
                  : 'Load interactive Zeniamar map'}
            </button>

            <a
              href={mapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-oak-800 hover:text-oak-950 underline underline-offset-4"
            >
              <Star className="w-4 h-4 text-walnut-500" />
              {lang === 'es' ? 'Leer reseñas en Google' : 'Read our Google reviews'}
            </a>
          </div>

          {showMap && (
            <div className="rounded-lg overflow-hidden border border-oak-200 bg-linen-100 aspect-[16/9] max-h-[380px] w-full">
              <iframe
                title={lang === 'es' ? 'Mapa Beds & Sofas Spain La Zenia' : 'Beds & Sofas Spain La Zenia Map'}
                src={VERIFIED_MAPS_EMBED_URL}
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
