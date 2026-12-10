import { MapPin, MessageCircle, Clock, ExternalLink } from 'lucide-react'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'

function safeHttpUrl(url) {
  const trimmed = String(url || '').trim()
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return null
}

export default function About() {
  const { lang, business, whatsappNumber } = useStore()
  const desc =
    (lang === 'es' ? business?.description_es : business?.description_en) ||
    (lang === 'es'
      ? 'Atención cercana, piezas seleccionadas con criterio y entrega local desde nuestro showroom en Centro Comercial Zeniamar.'
      : 'Personal service, carefully selected pieces and local delivery from our showroom at Centro Comercial Zeniamar.')
  const openingHours =
    (lang === 'es' ? business?.opening_hours_es : business?.opening_hours_en) ||
    (lang === 'es' ? 'Lun–Sáb · 10:00 – 19:00' : 'Mon–Sat · 10:00 – 19:00')
  const mapsHref = safeHttpUrl(business?.maps_url)
  const instagramHref = safeHttpUrl(business?.instagram_url)
  const facebookHref = safeHttpUrl(business?.facebook_url)

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-16">
      <div className="max-w-2xl space-y-3 pb-8 border-b border-oak-200/80">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-oak-500">
          {business?.city || 'La Zenia · Alicante'}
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
              ? 'En Beds & Sofas ayudamos a encontrar el descanso y el confort que tu hogar merece. Camas, colchones, sofás y muebles elegidos para durar.'
              : 'At Beds & Sofas we help you find the rest and comfort your home deserves. Beds, mattresses, sofas and furniture chosen to last.'}
          </p>
          <p className="text-oak-600 leading-relaxed">
            {lang === 'es'
              ? 'Ofrecemos entrega local, montaje en domicilio y retirada de mobiliario antiguo cuando lo necesites.'
              : 'We provide local delivery, home assembly, and removal of old furniture when you need it.'}
          </p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-8 sm:gap-12 items-stretch">
        <div className="order-2 md:order-1 flex flex-col justify-center space-y-5">
          <h2 className="font-display text-3xl font-semibold text-oak-900">
            {lang === 'es' ? 'Estamos para ayudarte' : 'Here to help'}
          </h2>
          <p className="text-oak-600 leading-relaxed">
            {lang === 'es'
              ? 'Medidas, firmezas, tejidos y presupuestos — sin prisas y con asesoramiento honesto.'
              : 'Sizes, firmness, fabrics and quotes — no pressure, just honest advice.'}
          </p>
          <div className="flex flex-wrap gap-3 items-center">
            <a
              href={`https://wa.me/${whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-flex"
            >
              <MessageCircle className="w-4 h-4" />
              {t(lang, 'whatsapp')} · +{whatsappNumber}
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

      <div className="plate p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-oak-500 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" />
            {t(lang, 'visitUs')}
          </p>
          <p className="font-display text-2xl font-semibold text-oak-900">
            {business?.business_name || 'Beds & Sofas Spain'}
          </p>
          <p className="text-oak-600 text-sm">
            {business?.address_line || 'C. Maestro Torralba, Local 3 & 9 · Centro Comercial Zeniamar'} ·{' '}
            {business?.postal_code || '03189'} {business?.city || 'La Zenia, Alicante'}
          </p>
          {openingHours && (
            <p className="text-xs text-oak-500 flex items-center gap-1.5 pt-1">
              <Clock className="w-3.5 h-3.5" />
              <span>{openingHours}</span>
            </p>
          )}
        </div>

        {mapsHref && (
          <a
            href={mapsHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary inline-flex shrink-0"
          >
            {lang === 'es' ? 'Abrir en Google Maps' : 'Open in Google Maps'}
            <ExternalLink className="w-4 h-4" />
          </a>
        )}
      </div>
    </div>
  )
}
