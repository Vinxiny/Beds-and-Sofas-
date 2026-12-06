import { useStore } from '../lib/store'
import { t } from '../lib/i18n'

export default function About() {
  const { lang } = useStore()

  return (
    <div className="max-w-4xl mx-auto px-4 py-14">
      <h1 className="font-display text-4xl font-semibold text-center text-oak-900 mb-3">
        {t(lang, 'aboutTitle')}
      </h1>
      <p className="text-center text-oak-500 max-w-xl mx-auto mb-14 leading-relaxed">
        {lang === 'es'
          ? 'Atención cercana, piezas de calidad y entrega local desde nuestro showroom en Centro Comercial Zeniamar.'
          : 'Personal service, quality pieces and local delivery from our showroom at Centro Comercial Zeniamar.'}
      </p>

      <div className="grid md:grid-cols-2 gap-10 items-center mb-16">
        <div className="rounded-[2rem] overflow-hidden shadow-soft aspect-[4/5] bg-oak-100">
          <img
            src="/about-couple.jpg"
            alt="Owners"
            className="w-full h-full object-cover"
          />
        </div>
        <div>
          <h2 className="font-display text-2xl font-semibold mb-4">
            {lang === 'es' ? 'De nuestra familia a la tuya' : 'From our family to yours'}
          </h2>
          <p className="text-oak-500 leading-relaxed mb-4">
            {lang === 'es'
              ? 'En Beds & Sofas ayudamos a encontrar el descanso y el confort que mereces. Camas, colchones, sofás y muebles elegidos con cuidado.'
              : 'At Beds & Sofas we help you find the rest and comfort you deserve. Beds, mattresses, sofas and furniture chosen with care.'}
          </p>
          <p className="text-oak-500 leading-relaxed">
            {lang === 'es'
              ? 'Entrega local gratuita, montaje y retirada de mobiliario antiguo cuando lo necesites.'
              : 'Free local delivery, assembly, and removal of old furniture when you need it.'}
          </p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-10 items-center">
        <div className="order-2 md:order-1">
          <h2 className="font-display text-2xl font-semibold mb-4">
            {lang === 'es' ? 'Estamos para ayudarte' : 'Here to help'}
          </h2>
          <p className="text-oak-500 leading-relaxed mb-6">
            {lang === 'es'
              ? 'Medidas, firmezas, tejidos y presupuestos — sin prisas y con honestidad.'
              : 'Sizes, firmness, fabrics and quotes — no pressure, just honest advice.'}
          </p>
          <a href="https://wa.me/34693477440" className="btn-primary">
            {t(lang, 'whatsapp')} · +34 693 47 74 40
          </a>
        </div>
        <div className="order-1 md:order-2 rounded-[2rem] overflow-hidden shadow-soft aspect-[4/3] bg-oak-100">
          <img
            src="/about-staff.jpg"
            alt="Team"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="mt-16 card p-8 text-center">
        <p className="label justify-center">{t(lang, 'visitUs')}</p>
        <p className="text-oak-600 mt-2">
          C. Maestro Torralba, Local 3 & 9 · Centro Comercial Zeniamar
          <br />
          03189 La Zenia, Alicante
        </p>
      </div>
    </div>
  )
}
