import { Link } from 'react-router-dom'
import { formatPrice, isOutOfStock } from '../lib/products'
import { useStore } from '../lib/store'

export default function ProductCard({ product }) {
  const { lang, addToCart } = useStore()
  const name = lang === 'es' ? product.nameEs || product.name : product.name
  const oos = isOutOfStock(product)
  const img = product.images?.[0]

  return (
    <article className="plate-hover overflow-hidden flex flex-col group">
      <Link to={`/product/${product.id}`} className="relative aspect-[4/5] bg-oak-50 overflow-hidden">
        {img ? (
          <img
            src={img}
            alt={name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover transition duration-500 group-hover:scale-[1.03]"
            onError={(e) => {
              e.currentTarget.style.display = 'none'
              e.currentTarget.parentElement?.classList.add('img-fallback')
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-oak-300 text-sm">
            {lang === 'es' ? 'Sin foto' : 'No photo'}
          </div>
        )}
        {product.featured && (
          <span className="absolute top-3 left-3 chip bg-white/95 shadow-sm">
            {lang === 'es' ? 'Destacado' : 'Featured'}
          </span>
        )}
        {oos && (
          <span className="absolute top-3 right-3 chip bg-oak-900 text-white">
            {lang === 'es' ? 'Agotado' : 'Sold out'}
          </span>
        )}
        {product.compareAt > product.price && (
          <span className="absolute bottom-3 left-3 chip bg-brand-500 text-white">
            −{Math.round((1 - product.price / product.compareAt) * 100)}%
          </span>
        )}
      </Link>
      <div className="p-4 flex flex-col flex-1 gap-2">
        <Link to={`/product/${product.id}`}>
          <h3 className="font-display text-lg font-semibold text-oak-900 leading-snug line-clamp-2">
            {name}
          </h3>
        </Link>
        {product.colors?.length > 0 && (
          <p className="text-xs text-oak-500 line-clamp-1">{product.colors.join(' · ')}</p>
        )}
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <div>
            <p className="font-semibold text-oak-800">{formatPrice(product.price)}</p>
            {product.compareAt > product.price && (
              <p className="text-xs text-oak-400 line-through">{formatPrice(product.compareAt)}</p>
            )}
          </div>
          <button
            type="button"
            disabled={oos}
            onClick={(e) => {
              e.preventDefault()
              addToCart(product, 1)
            }}
            className="btn-primary text-xs px-3 py-2 disabled:opacity-40 disabled:pointer-events-none"
          >
            {lang === 'es' ? 'Añadir' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  )
}
