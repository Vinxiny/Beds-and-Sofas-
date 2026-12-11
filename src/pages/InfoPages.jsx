import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Truck, ShieldCheck, MessageCircle, FileText, MapPin, Phone, Info, CheckCircle2 } from 'lucide-react'
import { useStore } from '../lib/store'
import { LANDLINE_NUMBER } from '../lib/config'
import { usePageSeo } from '../lib/seo'

function ShowroomLegalNote({ lang, detailEs, detailEn }) {
  return (
    <div className="rounded-lg border border-oak-200 bg-linen-200/60 p-4 text-xs sm:text-sm text-oak-700 flex items-start gap-2.5">
      <Info className="w-4 h-4 text-oak-700 shrink-0 mt-0.5" />
      <p>{lang === 'es' ? detailEs : detailEn}</p>
    </div>
  )
}

export function DeliveryPage() {
  const { lang, business, whatsappNumber } = useStore()
  const [town, setTown] = useState('')
  const [itemsNote, setItemsNote] = useState('')
  const [accessType, setAccessType] = useState('ground')
  const [removeOld, setRemoveOld] = useState(false)

  usePageSeo({
    title:
      lang === 'es'
        ? 'Entrega y montaje local · Beds & Sofas Spain'
        : 'Local Delivery & Assembly · Beds & Sofas Spain',
    description:
      lang === 'es'
        ? 'Servicio de entrega local y montaje en La Zenia, Orihuela Costa y alrededores desde Centro Comercial Zeniamar.'
        : 'Local delivery and home assembly across La Zenia, Orihuela Costa and surrounding areas from Centro Comercial Zeniamar.',
    canonicalPath: '/delivery',
  })

  const landline = business?.phone || LANDLINE_NUMBER
  const accessLabels = {
    ground: lang === 'es' ? 'Planta baja / chalet' : 'Ground floor / villa',
    lift: lang === 'es' ? 'Piso con ascensor' : 'Apartment with lift',
    stairs: lang === 'es' ? 'Escaleras (sin ascensor)' : 'Stairs (no lift)',
  }

  const waMessage = [
    lang === 'es'
      ? 'Hola, quiero consultar disponibilidad y condiciones de entrega local:'
      : 'Hello, I would like to check local delivery availability and terms:',
    town.trim() ? `${lang === 'es' ? 'Localidad / zona' : 'Town / area'}: ${town.trim()}` : '',
    `${lang === 'es' ? 'Acceso' : 'Access'}: ${accessLabels[accessType]}`,
    removeOld
      ? lang === 'es'
        ? 'Retirada de mueble antiguo: Sí (consultar)'
        : 'Old furniture removal: Yes (enquire)'
      : '',
    itemsNote.trim() ? `${lang === 'es' ? 'Piezas de interés' : 'Items of interest'}: ${itemsNote.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n')

  const waHref = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(waMessage)}`

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
      <div className="space-y-3 pb-6 border-b border-oak-200/80">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-oak-500">
          {lang === 'es' ? 'Logística Showroom La Zenia' : 'La Zenia Showroom Logistics'}
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-oak-900">
          {lang === 'es' ? 'Entrega local y montaje' : 'Local delivery & assembly'}
        </h1>
        <p className="text-base text-oak-600 max-w-2xl leading-relaxed">
          {lang === 'es'
            ? 'Coordinamos entregas y montaje en dormitorio o salón desde nuestro showroom en Centro Comercial Zeniamar para La Zenia, Orihuela Costa y zonas próximas.'
            : 'We coordinate home delivery and room assembly from our Centro Comercial Zeniamar showroom across La Zenia, Orihuela Costa and nearby areas.'}
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        <div className="plate p-6 space-y-2.5">
          <Truck className="w-5 h-5 text-oak-800" />
          <h2 className="font-display text-xl font-semibold text-oak-900">
            {lang === 'es' ? 'Cobertura local' : 'Local coverage'}
          </h2>
          <p className="text-sm text-oak-600 leading-relaxed">
            {lang === 'es'
              ? 'La Zenia, Playa Flamenca, Villamartín, Cabo Roig, Campoamor, Torrevieja y Vega Baja. Otras zonas bajo consulta previa.'
              : 'La Zenia, Playa Flamenca, Villamartín, Cabo Roig, Campoamor, Torrevieja and Vega Baja. Wider Alicante areas on request.'}
          </p>
        </div>

        <div className="plate p-6 space-y-2.5">
          <CheckCircle2 className="w-5 h-5 text-oak-800" />
          <h2 className="font-display text-xl font-semibold text-oak-900">
            {lang === 'es' ? 'Montaje en estancia' : 'In-room assembly'}
          </h2>
          <p className="text-sm text-oak-600 leading-relaxed">
            {lang === 'es'
              ? 'Podemos coordinar montaje de canapés, camas, cabeceros y sofás modulares en la habitación elegida.'
              : 'Assembly of ottoman storage beds, frames, headboards and modular sofas in your chosen room can be arranged on booking.'}
          </p>
        </div>

        <div className="plate p-6 space-y-2.5">
          <ShieldCheck className="w-5 h-5 text-oak-800" />
          <h2 className="font-display text-xl font-semibold text-oak-900">
            {lang === 'es' ? 'Tarifas y cita confirmadas' : 'Confirmed schedule & fee'}
          </h2>
          <p className="text-sm text-oak-600 leading-relaxed">
            {lang === 'es'
              ? 'Antes de cerrar cualquier pedido, nuestro equipo confirma fecha, franja horaria y si aplica algún coste de transporte o retirada según distancia y acceso.'
              : 'Before confirming your order, our team confirms delivery date, time window and any applicable delivery or removal fee based on distance and access.'}
          </p>
        </div>
      </div>

      <div className="plate p-6 sm:p-8 grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-3">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-oak-900">
            {lang === 'es' ? 'Consulta entrega para tu dirección' : 'Check delivery for your address'}
          </h2>
          <p className="text-sm text-oak-600 leading-relaxed">
            {lang === 'es'
              ? 'Indícanos tu localidad y tipo de vivienda para confirmarte plazo exacto y condiciones reales por WhatsApp o teléfono.'
              : 'Share your town and property access so we can confirm accurate timing and delivery terms via WhatsApp or telephone.'}
          </p>
          <div className="pt-2 space-y-2 text-xs text-oak-600">
            <p className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-oak-700 shrink-0" />
              <span>C. Maestro Torralba, Local 3 &amp; 9, C.C. Zeniamar, 03189 La Zenia</span>
            </p>
            <a href={`tel:${landline.replace(/\s+/g, '')}`} className="flex items-center gap-2 text-oak-800 hover:underline font-medium">
              <Phone className="w-4 h-4 text-oak-700 shrink-0" />
              <span>{landline}</span>
            </a>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="label">{lang === 'es' ? 'Localidad / Urbanización' : 'Town / Urbanisation'}</label>
              <input
                className="input"
                value={town}
                onChange={(e) => setTown(e.target.value)}
                placeholder={lang === 'es' ? 'Ej. Villamartín, Torrevieja…' : 'e.g. Villamartín, Torrevieja…'}
              />
            </div>
            <div>
              <label className="label">{lang === 'es' ? 'Acceso a la vivienda' : 'Property access'}</label>
              <select
                className="input"
                value={accessType}
                onChange={(e) => setAccessType(e.target.value)}
              >
                <option value="ground">{accessLabels.ground}</option>
                <option value="lift">{accessLabels.lift}</option>
                <option value="stairs">{accessLabels.stairs}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label">{lang === 'es' ? 'Productos o medidas aproximadas' : 'Items or approximate dimensions'}</label>
            <input
              className="input"
              value={itemsNote}
              onChange={(e) => setItemsNote(e.target.value)}
              placeholder={lang === 'es' ? 'Ej. Cama canapé 150×190 y sofá 3 plazas' : 'e.g. Storage bed 150×190 and 3-seater sofa'}
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-oak-700 cursor-pointer">
            <input
              type="checkbox"
              checked={removeOld}
              onChange={(e) => setRemoveOld(e.target.checked)}
            />
            {lang === 'es'
              ? 'Consultar también retirada del colchón / mueble antiguo'
              : 'Also enquire about removing old mattress / furniture'}
          </label>

          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary w-full sm:w-auto"
          >
            <MessageCircle className="w-4 h-4" />
            {lang === 'es' ? 'Consultar entrega por WhatsApp' : 'Ask about delivery on WhatsApp'}
          </a>
        </div>
      </div>
    </div>
  )
}

export function PrivacyPage() {
  const { lang, business } = useStore()
  const brand = business?.business_name || 'Beds & Sofas Spain'

  usePageSeo({
    title: lang === 'es' ? 'Política de privacidad · Beds & Sofas Spain' : 'Privacy Policy · Beds & Sofas Spain',
    description: lang === 'es' ? 'Información sobre protección de datos y almacenamiento local.' : 'Data privacy and local storage notice.',
    canonicalPath: '/legal/privacy',
  })

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
      <div className="pb-5 border-b border-oak-200/80 space-y-2">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-oak-500 flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5" />
          {lang === 'es' ? 'Información legal' : 'Legal notice'}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-oak-900">
          {lang === 'es' ? 'Política de privacidad' : 'Privacy policy'}
        </h1>
      </div>

      <ShowroomLegalNote
        lang={lang}
        detailEs="Para solicitar datos fiscales completos o ejercer tus derechos de protección de datos, contacta directamente con nuestro showroom de La Zenia por teléfono o en tienda."
        detailEn="To request full registered business details or exercise data privacy rights, please contact our La Zenia showroom directly by telephone or in person."
      />

      <div className="plate p-6 sm:p-8 space-y-5 text-sm text-oak-700 leading-relaxed">
        <section className="space-y-1.5">
          <h2 className="font-display text-xl font-semibold text-oak-900">
            {lang === 'es' ? '1. Responsable y showroom' : '1. Store & contact'}
          </h2>
          <p>
            {brand} · {business?.address_line || 'C. Maestro Torralba, Local 3 & 9, Centro Comercial Zeniamar'},{' '}
            {business?.postal_code || '03189'} {business?.city || 'La Zenia, Alicante'}.
            {' · '}Tel. {business?.phone || LANDLINE_NUMBER}
            {business?.email ? ` · Email: ${business.email}` : ''}
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-display text-xl font-semibold text-oak-900">
            {lang === 'es' ? '2. Datos en solicitudes de pedido y presupuesto' : '2. Order & quote request data'}
          </h2>
          <p>
            {lang === 'es'
              ? 'Cuando envías una solicitud de pedido o presupuesto, guardamos tu nombre, teléfono, dirección de entrega o notas únicamente para comprobar stock, preparar tu presupuesto y atenderte por WhatsApp o teléfono.'
              : 'When you submit an order or quotation request, we store your name, phone number, delivery address or notes strictly to verify stock, prepare your quote and respond via WhatsApp or telephone.'}
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-display text-xl font-semibold text-oak-900">
            {lang === 'es' ? '3. Almacenamiento local y cookies' : '3. Local storage & cookies'}
          </h2>
          <p>
            {lang === 'es'
              ? 'La tienda pública no utiliza cookies publicitarias ni rastreadores de terceros. Solo utilizamos almacenamiento técnico local del navegador para recordar tu idioma (Español/Inglés) y los artículos de tu carrito entre visitas. El acceso de administración utiliza autenticación técnica segura únicamente en /admin.'
              : 'The public storefront uses no advertising cookies or third-party trackers. Only essential browser local storage is used to keep your selected language and cart items across visits. Store administration authentication applies exclusively on /admin.'}
          </p>
        </section>

        <div className="pt-2">
          <Link to="/about" className="text-sm font-medium text-oak-800 underline underline-offset-4">
            {lang === 'es' ? 'Contactar con el showroom' : 'Contact showroom'}
          </Link>
        </div>
      </div>
    </div>
  )
}

export function TermsPage() {
  const { lang } = useStore()

  usePageSeo({
    title: lang === 'es' ? 'Condiciones de compra · Beds & Sofas Spain' : 'Terms & Conditions · Beds & Sofas Spain',
    description: lang === 'es' ? 'Condiciones de reserva, verificación de precios y pedidos por WhatsApp.' : 'Order enquiry, live price verification and showroom terms.',
    canonicalPath: '/legal/terms',
  })

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
      <div className="pb-5 border-b border-oak-200/80 space-y-2">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-oak-500 flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5" />
          {lang === 'es' ? 'Información legal' : 'Legal notice'}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-oak-900">
          {lang === 'es' ? 'Condiciones generales y pedidos' : 'Terms & order requests'}
        </h1>
      </div>

      <ShowroomLegalNote
        lang={lang}
        detailEs="Las condiciones específicas de pago, financiación, reserva y entrega se detallan siempre por escrito en tu presupuesto o confirmación de pedido de tienda."
        detailEn="Specific payment methods, deposit terms and delivery schedules are always confirmed in writing with your store order or quotation."
      />

      <div className="plate p-6 sm:p-8 space-y-5 text-sm text-oak-700 leading-relaxed">
        <section className="space-y-1.5">
          <h2 className="font-display text-xl font-semibold text-oak-900">
            {lang === 'es' ? '1. Verificación de precios y stock' : '1. Live price & stock verification'}
          </h2>
          <p>
            {lang === 'es'
              ? 'Los precios mostrados con conexión a internet corresponden a nuestra base de datos en tiempo real. Si un precio o stock cambia mientras navegas, el carrito detecta el cambio y solicita tu confirmación explícita antes de registrar la solicitud.'
              : 'Online prices come directly from our live store database. If a price or stock quantity changes before checkout, your cart alerts you and requires explicit confirmation before registering your order request.'}
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-display text-xl font-semibold text-oak-900">
            {lang === 'es' ? '2. Naturaleza del pedido por WhatsApp' : '2. Nature of WhatsApp order requests'}
          </h2>
          <p>
            {lang === 'es'
              ? 'El envío del carrito registra una solicitud de compra con referencia oficial y reserva temporal de stock cuando está disponible. No se realiza ningún cobro automático en línea; la confirmación definitiva, la forma de pago y la fecha de entrega se acuerdan directamente con nuestro equipo.'
              : 'Submitting your cart creates an order request with an official reference and a temporary stock hold where available. No online card payment is taken automatically; final confirmation, payment method and delivery date are agreed directly with our showroom team.'}
          </p>
        </section>
      </div>
    </div>
  )
}

export function ReturnsPage() {
  const { lang } = useStore()

  usePageSeo({
    title: lang === 'es' ? 'Cambios y devoluciones · Beds & Sofas Spain' : 'Returns & Cancellations · Beds & Sofas Spain',
    description: lang === 'es' ? 'Información transparente sobre devoluciones, muebles a medida y descanso.' : 'Transparent policy guidance on returns, made-to-order sofas and mattresses.',
    canonicalPath: '/legal/returns',
  })

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
      <div className="pb-5 border-b border-oak-200/80 space-y-2">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-oak-500 flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5" />
          {lang === 'es' ? 'Información al cliente' : 'Customer information'}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-oak-900">
          {lang === 'es' ? 'Cambios, cancelaciones y garantía' : 'Returns, cancellations & warranty'}
        </h1>
      </div>

      <ShowroomLegalNote
        lang={lang}
        detailEs="Nuestro equipo de atención en La Zenia te informa de forma transparente sobre plazos, garantías y condiciones de cada artículo antes de confirmar tu pedido."
        detailEn="Our La Zenia showroom team transparently confirms product warranties, lead times and return conditions before you place an order."
      />

      <div className="plate p-6 sm:p-8 space-y-5 text-sm text-oak-700 leading-relaxed">
        <section className="space-y-1.5">
          <h2 className="font-display text-xl font-semibold text-oak-900">
            {lang === 'es' ? 'Sofás y piezas tapizadas bajo pedido' : 'Made-to-order sofas & upholstery'}
          </h2>
          <p>
            {lang === 'es'
              ? 'Los sofás fabricados en medida, configuración o tapizado específico seleccionado por el cliente se confirman antes de pasar a fabricación; por su carácter personalizado, conviene revisar medidas y accesos antes de confirmar el encargo.'
              : 'Sofas produced in your chosen dimensions, layout or upholstery fabric are verified before manufacturing begins; because they are made to order, dimensions and home access should be confirmed prior to final sign-off.'}
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-display text-xl font-semibold text-oak-900">
            {lang === 'es' ? 'Colchones y productos de descanso' : 'Mattresses & sleep products'}
          </h2>
          <p>
            {lang === 'es'
              ? 'Por higiene y normativa sanitaria aplicable en España, los colchones y almohadas mantienen su embalaje precintado hasta la comprobación de medidas. Te recomendamos probar las firmezas previamente en nuestro showroom de La Zenia.'
              : 'For hygiene compliance under Spanish consumer regulations, mattresses and pillows should remain sealed in original packaging while checking dimensions. We always invite you to test firmness in our La Zenia showroom beforehand.'}
          </p>
        </section>

        <div className="pt-2">
          <Link to="/delivery" className="text-sm font-medium text-oak-800 underline underline-offset-4">
            {lang === 'es' ? 'Ver información de entrega y montaje' : 'View delivery & assembly details'}
          </Link>
        </div>
      </div>
    </div>
  )
}
