import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, ImageOff } from 'lucide-react'
import { formatPrice, isOutOfStock } from '../lib/products'
import { useStore } from '../lib/store'

export default function ProductCard({ product }) {
  const { lang, addToCart } = useStore()
  const [imgError, setImgError] = useState(false)
  const [added, setAdded] = useState(false)

  const name = lang === 'es' ? product.nameEs || product.name : product.name
  const oos = isOutOfStock(product)
  const img = product.images?.[0]
  const hasDiscount = product.compareAt && product.compareAt > product.price
  const discountPct = hasDiscount
    ? Math.round((1 - product.price / product.compareAt) * 100)
    : 0

  const metaParts = [
    product.colors?.length ? product.colors.slice(0, 3).join(' · ') : null,
    product.sizes?.length ? product.sizes.slice(0, 2).join(', ') : null,
  ].filter(Boolean)

  const handleQuickAdd = (e) => {
    e.preventDefault()
    if (oos) return
    const defaultColor = product.colors?.[0] || null
    const defaultSize = product.sizes?.[0] || null
    const ok = addToCart(product, 1, defaultColor, defaultSize)
    if (ok) {
      setAdded(true)
      setTimeout(() => setAdded(false), 1400)
    }
  }

  return (
    <article className="plate-hover overflow-hidden flex flex-col group">
      <Link
        to={`/product/${product.id}`}
        className="relative aspect-[4/5] bg-oak-50 overflow-hidden block"
      >
        {img && !imgError ? (
          <img
            src={img}
            alt={name}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover transition duration-300 group-hover:scale-[1.03]"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-oak-400 p-4 text-center bg-oak-50">
            <ImageOff className="w-6 h-6 text-oak-300" />
            <span className="text-xs">{lang === 'es' ? 'Sin fotografía' : 'No photo'}</span>
          </div>
        )}

        {oos ? (
          <span className="absolute top-3 right-3 rounded-full px-2.5 py-1 text-[11px] font-medium bg-oak-900/90 text-white">
            {lang === 'es' ? 'Agotado' : 'Sold out'}
          </span>
        ) : hasDiscount ? (
          <span className="absolute top-3 left-3 rounded-full px-2.5 py-1 text-[11px] font-semibold bg-brand-500 text-white tabular-nums">
            −{discountPct}%
          </span>
        ) : product.featured ? (
          <span className="absolute top-3 left-3 rounded-full px-2.5 py-1 text-[11px] font-medium bg-white/95 text-oak-800 shadow-sm">
            {lang === 'es' ? 'Destacado' : 'Featured'}
          </span>
        ) : null}
      </Link>

      <div className="p-3.5 sm:p-4 flex flex-col flex-1 gap-1.5">
        <Link to={`/product/${product.id}`} className="block">
          <h3 className="font-display text-lg font-semibold text-oak-900 leading-snug line-clamp-2 group-hover:text-oak-700 transition-colors">
            {name}
          </h3>
        </Link>

        {metaParts.length > 0 && (
          <p className="text-xs text-oak-500 line-clamp-1">{metaParts.join(' · ')}</p>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 pt-2.5">
          <div className="tabular-nums">
            <p className="font-semibold text-oak-900 text-base leading-tight">
              {formatPrice(product.price)}
            </p>
            {hasDiscount && (
              <p className="text-xs text-oak-400 line-through">
                {formatPrice(product.compareAt)}
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={oos}
            onClick={handleQuickAdd}
            className="btn-primary text-xs px-3.5 py-2 min-h-[40px] disabled:opacity-40 disabled:pointer-events-none"
          >
            {added ? (
              <>
                <Check className="w-3.5 h-3.5" />
                {lang === 'es' ? 'Añadido' : 'Added'}
              </>
            ) : (
              lang === 'es' ? 'Añadir' : 'Add'
            )}
          </button>
        </div>
      </div>
    </article>
  )
}
