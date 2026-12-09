import { MapPin, MessageCircle } from 'lucide-react'
import { useStore } from '../lib/store'
import { t } from '../lib/i18n'

export default function About() {
  const { lang, business, whatsappNumber } = useStore()

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 sm:py-14 space-y-14">
      <div className="text-center max-w-2xl mx-auto">
        <p className="text-xs font-medium uppercase tracking-wider text-oak-500 mb-2">
          La Zenia · Alicante
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-oak-900 mb-3">
          {t(lang, 'aboutTitle')}
        </h1>
        <p className="text-oak-600 leading-relaxed">
          {lang === 'es'
            ? 'Atención cercana, piezas seleccionadas con criterio y entrega local desde nuestro showroom en Centro Comercial Zeniamar.'
            : 'Personal service, carefully selected pieces and local delivery from our showroom at Centro Comercial Zeniamar.'}
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8 sm:gap-10 items-center">
        <div className="rounded-3xl overflow-hidden shadow-soft aspect-[4/5] bg-oak-100">
          <img
            src="/about-couple.jpg"
            alt={lang === 'es' ? 'Propietarios de Beds & Sofas' : 'Beds & Sofas owners'}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="space-y-4">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-oak-900">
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

      <div className="grid md:grid-cols-2 gap-8 sm:gap-10 items-center">
        <div className="order-2 md:order-1 space-y-5">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-oak-900">
            {lang === 'es' ? 'Estamos para ayudarte' : 'Here to help'}
          </h2>
          <p className="text-oak-600 leading-relaxed">
            {lang === 'es'
              ? 'Medidas, firmezas, tejidos y presupuestos — sin prisas y con asesoramiento honesto.'
              : 'Sizes, firmness, fabrics and quotes — no pressure, just honest advice.'}
          </p>
          <a
            href={`https://wa.me/${whatsappNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary inline-flex"
          >
            <MessageCircle className="w-4 h-4" />
            {t(lang, 'whatsapp')} · +{whatsappNumber}
          </a>
        </div>
        <div className="order-1 md:order-2 rounded-3xl overflow-hidden shadow-soft aspect-[4/3] bg-oak-100">
          <img
            src="/about-staff.jpg"
            alt={lang === 'es' ? 'Equipo de tienda Beds & Sofas' : 'Beds & Sofas store team'}
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="plate p-6 sm:p-8 text-center space-y-2">
        <p className="text-xs font-medium uppercase tracking-wider text-oak-500 flex items-center justify-center gap-1.5">
          <MapPin className="w-3.5 h-3.5" />
          {t(lang, 'visitUs')}
        </p>
        <p className="font-display text-xl font-semibold text-oak-900">
          {business?.business_name || 'Beds & Sofas Spain'}
        </p>
        <p className="text-oak-600 text-sm">
          {business?.address_line || 'C. Maestro Torralba, Local 3 & 9 · Centro Comercial Zeniamar'}
          <br />
          {business?.postal_code || '03189'} {business?.city || 'La Zenia, Alicante'}
        </p>
      </div>
    </div>
  )
}
