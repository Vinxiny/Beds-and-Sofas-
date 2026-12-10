import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import { formatPrice, isOutOfStock } from '../lib/products'
import { useStore } from '../lib/store'
import FurniturePlaceholder from './FurniturePlaceholder'

export default function ProductCard({ product }) {
  const { lang, addToCart, isOnline } = useStore()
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
    product.colors?.length ? product.colors.slice(0, 2).join(' · ') : null,
    product.sizes?.length ? product.sizes.slice(0, 2).join(', ') : null,
    !product.sizes?.length && product.dimensions ? product.dimensions : null,
  ].filter(Boolean)

  const handleQuickAdd = (e) => {
    e.preventDefault()
    if (!isOnline || oos) return
    const defaultColor = product.colors?.[0] || null
    const defaultSize = product.sizes?.[0] || null
    const ok = addToCart(product, 1, defaultColor, defaultSize)
    if (ok) {
      setAdded(true)
      setTimeout(() => setAdded(false), 1400)
    }
  }

  return (
    <article className="group flex flex-col bg-white border border-oak-200/80 rounded-lg overflow-hidden transition duration-200 hover:border-oak-300 hover:-translate-y-0.5">
      <Link
        to={`/product/${product.id}`}
        className="relative aspect-[4/3] bg-linen-200 overflow-hidden block"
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
          <FurniturePlaceholder
            category={product.category}
            title={name}
            subtitle={lang === 'es' ? 'Catálogo showroom' : 'Showroom piece'}
          />
        )}

        {!isOnline ? (
          <span className="absolute top-3 left-3 rounded-sm px-2 py-0.5 text-[11px] font-medium tracking-wide bg-amber-950/90 text-amber-50">
            {lang === 'es' ? 'Sin conexión' : 'Offline'}
          </span>
        ) : oos ? (
          <span className="absolute top-3 left-3 rounded-sm px-2 py-0.5 text-[11px] font-medium tracking-wide bg-oak-900/90 text-white">
            {lang === 'es' ? 'Agotado' : 'Sold out'}
          </span>
        ) : hasDiscount ? (
          <span className="absolute top-3 left-3 rounded-sm px-2 py-0.5 text-[11px] font-semibold tracking-wide bg-walnut-500 text-white tabular-nums">
            −{discountPct}%
          </span>
        ) : product.featured ? (
          <span className="absolute top-3 left-3 rounded-sm px-2 py-0.5 text-[11px] font-medium tracking-wide bg-white/95 text-oak-900 border border-oak-200/80">
            {lang === 'es' ? 'Selección' : 'Curated'}
          </span>
        ) : null}
      </Link>

      <div className="p-4 flex flex-col flex-1 gap-1.5">
        <p className="text-[11px] uppercase tracking-wider text-oak-500">
          {product.category || (lang === 'es' ? 'Muebles' : 'Furniture')}
          {product.stock > 0 && product.stock <= 3 && isOnline && (
            <>
              {' · '}
              <span className="text-walnut-600 font-medium">
                {lang === 'es' ? `Quedan ${product.stock}` : `${product.stock} left`}
              </span>
            </>
          )}
        </p>

        <Link to={`/product/${product.id}`} className="block">
          <h3 className="font-display text-lg sm:text-xl font-semibold text-oak-900 leading-snug line-clamp-2 group-hover:text-oak-700 transition-colors">
            {name}
          </h3>
        </Link>

        {metaParts.length > 0 && (
          <p className="text-xs text-oak-500 line-clamp-1">{metaParts.join(' · ')}</p>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 pt-3 border-t border-oak-100/80">
          {isOnline ? (
            <div className="tabular-nums flex items-baseline gap-2">
              <p className="font-semibold text-oak-900 text-base leading-tight">
                {formatPrice(product.price)}
              </p>
              {hasDiscount && (
                <p className="text-xs text-oak-400 line-through">
                  {formatPrice(product.compareAt)}
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-amber-800 font-medium leading-tight">
              {lang === 'es' ? 'Precio solo online' : 'Price online only'}
            </p>
          )}

          <button
            type="button"
            disabled={!isOnline || oos}
            onClick={handleQuickAdd}
            className="rounded-md bg-oak-800 text-white px-3 py-1.5 text-xs font-medium min-h-[36px] whitespace-nowrap shrink-0 hover:bg-oak-900 transition-colors disabled:opacity-40 disabled:pointer-events-none inline-flex items-center gap-1.5"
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
