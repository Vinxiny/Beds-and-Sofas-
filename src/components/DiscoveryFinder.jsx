import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Compass, MessageCircle, X, ArrowRight } from 'lucide-react'
import { useStore } from '../lib/store'
import { DEFAULT_CATEGORIES, formatPrice, isOutOfStock } from '../lib/products'
import FurniturePlaceholder from './FurniturePlaceholder'

export default function DiscoveryFinder({ onClose, onApplyCategory }) {
  const { products, categories, lang, whatsappNumber, isOnline } = useStore()
  const [cat, setCat] = useState('all')
  const [budget, setBudget] = useState('all')
  const [onlyStock, setOnlyStock] = useState(true)

  const catList = categories?.length ? categories : DEFAULT_CATEGORIES

  const matches = useMemo(() => {
    return products
      .filter((p) => {
        if (cat !== 'all' && p.category !== cat) return false
        if (onlyStock && isOutOfStock(p)) return false
        if (budget === 'u500' && p.price > 500) return false
        if (budget === '500-1000' && (p.price < 500 || p.price > 1000)) return false
        if (budget === '1000p' && p.price < 1000) return false
        return true
      })
      .slice(0, 4)
  }, [products, cat, budget, onlyStock])

  const catLabel =
    cat === 'all'
      ? lang === 'es'
        ? 'Cualquiera'
        : 'Any'
      : (() => {
          const found = catList.find((c) => c.slug === cat)
          return found ? (lang === 'es' ? found.name_es : found.name_en) : cat
        })()

  const budgetLabels = {
    all: lang === 'es' ? 'Sin límite definido' : 'Any budget',
    u500: lang === 'es' ? 'Hasta 500 €' : 'Up to €500',
    '500-1000': '500 € – 1.000 €',
    '1000p': lang === 'es' ? 'Más de 1.000 €' : '€1,000+',
  }

  const waSummary =
    lang === 'es'
      ? `Hola, busco asesoramiento para elegir mueble:\n• Categoría: ${catLabel}\n• Presupuesto orientativo: ${budgetLabels[budget]}\n• Solo en stock inmediato: ${onlyStock ? 'Sí' : 'Indiferente'}`
      : `Hello, I'd like guidance choosing a piece:\n• Category: ${catLabel}\n• Target budget: ${budgetLabels[budget]}\n• Immediate stock only: ${onlyStock ? 'Yes' : 'Flexible'}`

  return (
    <section className="plate p-5 sm:p-6 space-y-5 bg-linen-50/70">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Compass className="w-5 h-5 text-oak-800 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display text-2xl font-semibold text-oak-900">
              {lang === 'es' ? 'Asistente rápido de elección' : 'Guided furniture finder'}
            </h2>
            <p className="text-xs sm:text-sm text-oak-600">
              {lang === 'es'
                ? 'Filtra piezas reales de nuestro showroom según estancia y presupuesto orientativo.'
                : 'Filter real showroom pieces by room category and target budget.'}
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-md text-oak-500 hover:bg-white hover:text-oak-900"
            aria-label={lang === 'es' ? 'Cerrar asistente' : 'Close finder'}
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
        <div>
          <label className="label">{lang === 'es' ? '¿Qué estás buscando?' : 'What are you looking for?'}</label>
          <select className="input" value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="all">{lang === 'es' ? 'Todas las categorías' : 'All categories'}</option>
            {catList.map((c) => (
              <option key={c.slug} value={c.slug}>
                {lang === 'es' ? c.name_es : c.name_en}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label">{lang === 'es' ? 'Presupuesto orientativo' : 'Budget range'}</label>
          <select className="input" value={budget} onChange={(e) => setBudget(e.target.value)}>
            {Object.entries(budgetLabels).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end">
          <label className="flex items-center gap-2 text-sm text-oak-800 bg-white border border-oak-200 rounded-md px-3.5 min-h-[44px] w-full cursor-pointer">
            <input type="checkbox" checked={onlyStock} onChange={(e) => setOnlyStock(e.target.checked)} />
            <span>{lang === 'es' ? 'Disponible ahora' : 'In stock now'}</span>
          </label>
        </div>
      </div>

      {matches.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {matches.map((p) => {
            const title = lang === 'es' ? p.nameEs || p.name : p.name
            return (
              <Link
                key={p.id}
                to={`/product/${p.id}`}
                className="bg-white border border-oak-200 rounded-lg overflow-hidden hover:border-oak-400 transition block"
              >
                <div className="aspect-[4/3] bg-linen-200">
                  {p.images?.[0] ? (
                    <img
                      src={p.images[0]}
                      alt={title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <FurniturePlaceholder className="!p-2" />
                  )}
                </div>
                <div className="p-3">
                  <p className="font-display text-base font-semibold text-oak-900 line-clamp-1">{title}</p>
                  <p className="text-xs text-oak-700 font-semibold tabular-nums mt-0.5">
                    {isOnline ? formatPrice(p.price) : lang === 'es' ? 'Precio online' : 'Online price'}
                  </p>
                </div>
              </Link>
            )
          })}
        </div>
      ) : (
        <div className="rounded-md bg-white border border-oak-200 p-4 text-sm text-oak-600">
          {lang === 'es'
            ? 'No hay coincidencias exactas en stock publicado ahora mismo. Consúltanos medidas o tapizados bajo pedido por WhatsApp.'
            : 'No exact published stock matches right now. Message us on WhatsApp for custom sizes or upholstery options.'}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        {onApplyCategory && cat !== 'all' ? (
          <button
            type="button"
            onClick={() => onApplyCategory(cat)}
            className="btn-secondary text-xs sm:text-sm"
          >
            {lang === 'es' ? `Ver categoría (${catLabel})` : `Browse ${catLabel}`}
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <span />
        )}

        <a
          href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(waSummary)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary text-xs sm:text-sm"
        >
          <MessageCircle className="w-4 h-4" />
          {lang === 'es' ? 'Pedir recomendación por WhatsApp' : 'Ask our team on WhatsApp'}
        </a>
      </div>
    </section>
  )
}
