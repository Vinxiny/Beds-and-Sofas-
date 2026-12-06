import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useStore } from '../lib/store'
import { formatPrice, isOutOfStock } from '../lib/products'
import { t } from '../lib/i18n'
import ProductCard from '../components/ProductCard'

export default function Product() {
  const { id } = useParams()
  const { products, lang, addToCart } = useStore()
  const product = products.find((p) => p.id === id)
  const [active, setActive] = useState(0)
  const [color, setColor] = useState(product?.colors?.[0] || null)
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)

  if (!product) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-24 text-center">
        <p className="text-oak-500 mb-6">Product not found</p>
        <Link to="/shop" className="btn-primary">
          {t(lang, 'shopAll')}
        </Link>
      </div>
    )
  }

  const name = lang === 'es' && product.nameEs ? product.nameEs : product.name
  const desc =
    lang === 'es' && product.descriptionEs
      ? product.descriptionEs
      : product.description
  const images = product.images?.length ? product.images : []
  const out = isOutOfStock(product)

  const handleAdd = () => {
    if (out) return
    addToCart(product, qty, color)
    setAdded(true)
    setTimeout(() => setAdded(false), 1800)
  }

  const related = products
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 4)

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <div className="grid lg:grid-cols-2 gap-12 lg:gap-16">
        <div>
          <div className="aspect-[4/5] rounded-[2rem] overflow-hidden bg-oak-100 mb-3">
            {images[active] ? (
              <img
                src={images[active]}
                alt={name}
                className="w-full h-full object-cover"
              />
            ) : null}
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {images.map((src, i) => (
                <button
                  key={i}
                  onClick={() => setActive(i)}
                  className={`shrink-0 w-[4.5rem] h-[4.5rem] rounded-2xl overflow-hidden border-2 transition ${
                    active === i
                      ? 'border-oak-700'
                      : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={src} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:pt-4">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-oak-900 leading-tight">
            {name}
          </h1>
          <p className="mt-3 text-2xl font-medium text-oak-800 tabular-nums">
            {formatPrice(product.price)}
          </p>

          {!out && product.stock <= 5 && (
            <p className="mt-2 text-sm text-oak-600">
              {t(lang, 'onlyLeft', { n: product.stock })}
            </p>
          )}
          {out && (
            <p className="mt-2 text-sm font-medium text-brand-600">
              {t(lang, 'outOfStock')}
            </p>
          )}

          {product.colors?.length > 0 && (
            <div className="mt-8">
              <p className="label">{t(lang, 'colour')}</p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    className={`rounded-full px-4 py-2 text-sm border transition ${
                      color === c
                        ? 'border-oak-700 bg-oak-50 text-oak-900'
                        : 'border-oak-700/12 text-oak-600 hover:border-oak-700/30'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 flex items-center gap-3">
            <div className="flex items-center rounded-full border border-oak-700/15 overflow-hidden">
              <button
                className="px-4 py-3 text-lg hover:bg-oak-50 disabled:opacity-30"
                disabled={out}
                onClick={() => setQty(Math.max(1, qty - 1))}
              >
                −
              </button>
              <span className="w-10 text-center text-sm font-medium">{qty}</span>
              <button
                className="px-4 py-3 text-lg hover:bg-oak-50 disabled:opacity-30"
                disabled={out || qty >= product.stock}
                onClick={() => setQty(qty + 1)}
              >
                +
              </button>
            </div>
            <button
              onClick={handleAdd}
              disabled={out}
              className="btn-primary flex-1"
            >
              {out ? t(lang, 'outOfStock') : added ? '✓' : t(lang, 'addToCart')}
            </button>
          </div>

          {desc && (
            <div className="mt-12 pt-8 border-t border-oak-700/10">
              <p className="label">{t(lang, 'description')}</p>
              <p className="text-oak-600 leading-relaxed">{desc}</p>
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-24">
          <h2 className="font-display text-2xl font-semibold mb-8">
            {lang === 'es' ? 'También te puede gustar' : 'You may also like'}
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
