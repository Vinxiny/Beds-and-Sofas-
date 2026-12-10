import { Link } from 'react-router-dom'
import { Scale, X, ArrowRight } from 'lucide-react'
import { useStore } from '../lib/store'
import { formatPrice, isOutOfStock } from '../lib/products'
import FurniturePlaceholder from './FurniturePlaceholder'

export default function CompareBar() {
  const {
    compareProducts,
    compareOpen,
    setCompareOpen,
    toggleCompare,
    clearCompare,
    addToCart,
    lang,
    isOnline,
  } = useStore()

  if (!compareProducts.length) return null

  return (
    <>
      <div className="fixed bottom-4 left-4 right-4 sm:left-1/2 sm:-translate-x-1/2 sm:right-auto z-30 max-w-xl w-auto sm:w-full">
        <div className="rounded-lg bg-oak-900 text-white px-4 py-3 shadow-lift border border-oak-700 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Scale className="w-4 h-4 text-oak-200 shrink-0" />
            <span className="text-xs sm:text-sm font-medium truncate">
              {lang === 'es'
                ? `Comparar piezas (${compareProducts.length}/3)`
                : `Compare pieces (${compareProducts.length}/3)`}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="rounded-md bg-white text-oak-900 px-3 py-1.5 text-xs font-semibold hover:bg-linen-100 whitespace-nowrap"
            >
              {lang === 'es' ? 'Ver tabla' : 'Compare'}
            </button>
            <button
              type="button"
              onClick={clearCompare}
              className="p-1.5 text-oak-300 hover:text-white rounded-md"
              aria-label={lang === 'es' ? 'Limpiar comparación' : 'Clear comparison'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {compareOpen && (
        <div
          className="fixed inset-0 z-50 bg-oak-900/55 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="compare-modal-title"
        >
          <div className="w-full max-w-4xl max-h-[90vh] bg-white rounded-lg border border-oak-200 shadow-lift flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-oak-200 flex items-center justify-between gap-3">
              <div>
                <h2 id="compare-modal-title" className="font-display text-2xl font-semibold text-oak-900">
                  {lang === 'es' ? 'Comparativa de piezas' : 'Product comparison'}
                </h2>
                <p className="text-xs text-oak-500">
                  {lang === 'es'
                    ? 'Especificaciones reales de nuestro catálogo showroom (hasta 3 piezas).'
                    : 'Verified catalogue specifications side by side (up to 3 pieces).'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                className="p-2 rounded-md hover:bg-linen-200 text-oak-600"
                aria-label={lang === 'es' ? 'Cerrar' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-4 sm:p-6">
              <div className="min-w-[540px]">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-oak-200">
                      <th className="py-3 pr-4 w-36 text-xs font-semibold uppercase tracking-wider text-oak-500 align-top">
                        {lang === 'es' ? 'Característica' : 'Detail'}
                      </th>
                      {compareProducts.map((p) => {
                        const title = lang === 'es' ? p.nameEs || p.name : p.name
                        return (
                          <th key={p.id} className="py-3 px-3 align-top min-w-[160px]">
                            <div className="space-y-2">
                              <div className="relative aspect-[4/3] rounded-md overflow-hidden bg-linen-200 border border-oak-100">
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
                                <button
                                  type="button"
                                  onClick={() => toggleCompare(p.id)}
                                  className="absolute top-1.5 right-1.5 p-1 rounded bg-white/95 text-oak-700 hover:text-oak-950 border border-oak-200"
                                  aria-label={lang === 'es' ? 'Quitar' : 'Remove'}
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <Link
                                to={`/product/${p.id}`}
                                onClick={() => setCompareOpen(false)}
                                className="font-display text-lg font-semibold text-oak-900 hover:underline block leading-snug"
                              >
                                {title}
                              </Link>
                            </div>
                          </th>
                        )
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-oak-100 text-xs sm:text-sm">
                    <tr>
                      <td className="py-3 pr-4 font-medium text-oak-600">{lang === 'es' ? 'Precio' : 'Price'}</td>
                      {compareProducts.map((p) => (
                        <td key={p.id} className="py-3 px-3 font-semibold text-oak-900 tabular-nums">
                          {isOnline ? formatPrice(p.price) : lang === 'es' ? 'Solo online' : 'Online only'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-medium text-oak-600">{lang === 'es' ? 'Disponibilidad' : 'Availability'}</td>
                      {compareProducts.map((p) => (
                        <td key={p.id} className="py-3 px-3 tabular-nums">
                          {!isOnline
                            ? lang === 'es'
                              ? 'Verificar online'
                              : 'Verify online'
                            : isOutOfStock(p)
                              ? lang === 'es'
                                ? 'Agotado'
                                : 'Out of stock'
                              : `${p.stock} ${lang === 'es' ? 'disp.' : 'avail.'}`}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-medium text-oak-600">{lang === 'es' ? 'Medidas / Dimensiones' : 'Dimensions'}</td>
                      {compareProducts.map((p) => (
                        <td key={p.id} className="py-3 px-3 text-oak-700">
                          {p.dimensions || '—'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-medium text-oak-600">{lang === 'es' ? 'Tallas / Opciones' : 'Sizes'}</td>
                      {compareProducts.map((p) => (
                        <td key={p.id} className="py-3 px-3 text-oak-700">
                          {p.sizes?.length ? p.sizes.join(', ') : '—'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-medium text-oak-600">{lang === 'es' ? 'Colores' : 'Colours'}</td>
                      {compareProducts.map((p) => (
                        <td key={p.id} className="py-3 px-3 text-oak-700">
                          {p.colors?.length ? p.colors.join(', ') : '—'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-medium text-oak-600">{lang === 'es' ? 'Materiales' : 'Materials'}</td>
                      {compareProducts.map((p) => (
                        <td key={p.id} className="py-3 px-3 text-oak-700">
                          {p.materials || '—'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-medium text-oak-600">{lang === 'es' ? 'Acción' : 'Action'}</td>
                      {compareProducts.map((p) => (
                        <td key={p.id} className="py-3 px-3">
                          <div className="flex flex-col gap-1.5">
                            <button
                              type="button"
                              disabled={!isOnline || isOutOfStock(p)}
                              onClick={() => addToCart(p, 1, p.colors?.[0] || null, p.sizes?.[0] || null)}
                              className="btn-primary text-xs px-3 py-2 min-h-[36px] disabled:opacity-40"
                            >
                              {lang === 'es' ? 'Añadir al carrito' : 'Add to cart'}
                            </button>
                            <Link
                              to={`/product/${p.id}`}
                              onClick={() => setCompareOpen(false)}
                              className="inline-flex items-center justify-center gap-1 text-xs font-medium text-oak-700 hover:text-oak-950 py-1"
                            >
                              {lang === 'es' ? 'Ver ficha' : 'View details'}
                              <ArrowRight className="w-3 h-3" />
                            </Link>
                          </div>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
