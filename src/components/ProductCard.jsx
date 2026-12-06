import { Link } from 'react-router-dom'
import { useStore } from '../lib/store'
import { formatPrice, isOutOfStock } from '../lib/products'
import { t } from '../lib/i18n'

export default function ProductCard({ product }) {
  const { lang } = useStore()
  const name = lang === 'es' && product.nameEs ? product.nameEs : product.name
  const out = isOutOfStock(product)
  const img = product.images?.[0]

  return (
    <Link
      to={`/product/${product.id}`}
      className="group flex flex-col"
    >
      <div className="relative aspect-[4/5] rounded-3xl overflow-hidden bg-oak-100 mb-3">
        {img ? (
          <img
            src={img}
            alt={name}
            loading="lazy"
            className="w-full h-full object-cover transition duration-700 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-oak-300 text-sm">
            —
          </div>
        )}
        {out && (
          <span className="absolute top-3 left-3 rounded-full bg-oak-900/85 text-linen-50 text-[10px] font-semibold tracking-wider uppercase px-2.5 py-1">
            {t(lang, 'outOfStock')}
          </span>
        )}
        {!out && product.stock <= 3 && (
          <span className="absolute top-3 left-3 rounded-full bg-white/90 text-oak-800 text-[10px] font-semibold px-2.5 py-1 shadow-sm">
            {t(lang, 'onlyLeft', { n: product.stock })}
          </span>
        )}
      </div>
      <h3 className="font-medium text-[15px] text-oak-900 leading-snug group-hover:text-oak-700 transition">
        {name}
      </h3>
      <p className="mt-1 text-sm text-oak-600 font-medium tabular-nums">
        {formatPrice(product.price)}
      </p>
    </Link>
  )
}
