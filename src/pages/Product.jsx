import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useStore } from '../lib/store'
import { formatPrice, isOutOfStock } from '../lib/products'
import ProductCard from '../components/ProductCard'
import { WHATSAPP_NUMBER } from '../lib/config'

export default function Product() {
  const { id } = useParams()
  const { products, loading, lang, addToCart } = useStore()
  const [qty, setQty] = useState(1)
  const [color, setColor] = useState(null)
  const [imgIdx, setImgIdx] = useState(0)
  const touchX = useRef(null)

  const product = useMemo(
    () => products.find((p) => p.id === id || p.slug === id),
    [products, id]
  )

  useEffect(() => {
    setQty(1)
    setColor(null)
    setImgIdx(0)
  }, [id])

  if (loading && !product) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16">
        <div className="plate h-80 animate-pulse bg-oak-50" />
      </div>
    )
  }

  if (!product) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="plate p-10">
          <h1 className="font-display text-xl font-semibold mb-2">
            {lang === 'es' ? 'Producto no encontrado' : 'Product not found'}
          </h1>
          <Link to="/shop" className="btn-primary mt-4 inline-flex">
            {lang === 'es' ? 'Volver a la tienda' : 'Back to shop'}
          </Link>
        </div>
      </div>
    )
  }

  const name = lang === 'es' ? product.nameEs || product.name : product.name
  const desc = lang === 'es' ? product.descriptionEs || product.description : product.description
  const oos = isOutOfStock(product)
  const images = product.images?.length ? product.images : []
  const main = images[imgIdx] || images[0]
  const related = products
    .filter((p) => p.id !== product.id && p.category === product.category)
    .slice(0, 4)

  const prev = () => setImgIdx((i) => (images.length ? (i - 1 + images.length) % images.length : 0))
  const next = () => setImgIdx((i) => (images.length ? (i + 1) % images.length : 0))

  const onTouchStart = (e) => {
    touchX.current = e.changedTouches[0].clientX
  }
  const onTouchEnd = (e) => {
    if (touchX.current == null || images.length < 2) return
    const dx = e.changedTouches[0].clientX - touchX.current
    if (dx > 40) prev()
    if (dx < -40) next()
    touchX.current = null
  }

  const waEnquire = () => {
    const text =
      lang === 'es'
        ? `Hola, me interesa: ${name} (${formatPrice(product.price)})`
        : `Hello, I'm interested in: ${name} (${formatPrice(product.price)})`
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`, '_blank')
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8 space-y-10">
      <div className="grid lg:grid-cols-2 gap-6 lg:gap-10">
        {/* Gallery */}
        <div>
          <div
            className="plate overflow-hidden aspect-square bg-oak-50 mb-3 relative select-none"
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            {main ? (
              <img
                src={main}
                alt={name}
                className="w-full h-full object-cover"
                draggable={false}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-oak-300 text-sm">
                {lang === 'es' ? 'Sin imagen' : 'No image'}
              </div>
            )}
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prev}
                  className="absolute left-2 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-white/90 shadow border border-oak-100 flex items-center justify-center"
                  aria-label="Previous"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={next}
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-white/90 shadow border border-oak-100 flex items-center justify-center"
                  aria-label="Next"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">
                  {images.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setImgIdx(i)}
                      className={`h-1.5 rounded-full transition-all ${
                        i === imgIdx ? 'w-6 bg-oak-800' : 'w-1.5 bg-white/80'
                      }`}
                      aria-label={`Image ${i + 1}`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Horizontal scroll thumbnails */}
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1 snap-x">
              {images.map((src, i) => (
                <button
                  key={src + i}
                  type="button"
                  onClick={() => setImgIdx(i)}
                  className={`snap-start w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border-2 shrink-0 ${
                    i === imgIdx ? 'border-oak-700' : 'border-transparent opacity-80'
                  }`}
                >
                  <img src={src} alt="" className="w-full h-full object-cover" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          {product.featured && (
            <span className="chip mb-2">{lang === 'es' ? 'Destacado' : 'Featured'}</span>
          )}
          <h1 className="font-display text-3xl font-semibold text-oak-900 mb-2">{name}</h1>
          <div className="flex items-baseline gap-2 mb-4">
            <span className="text-2xl font-semibold text-oak-800">{formatPrice(product.price)}</span>
            {product.compareAt > product.price && (
              <span className="text-oak-400 line-through">{formatPrice(product.compareAt)}</span>
            )}
          </div>
          {desc && <p className="text-sm text-oak-600 leading-relaxed mb-4">{desc}</p>}

          {product.colors?.length > 0 && (
            <div className="mb-4">
              <p className="label">{lang === 'es' ? 'Color' : 'Colour'}</p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`rounded-full px-3 py-1.5 text-xs border min-h-[36px] ${
                      color === c ? 'bg-oak-800 text-white border-oak-800' : 'border-oak-200'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {(product.dimensions || product.materials || product.sizes?.length > 0) && (
            <div className="plate p-4 mb-4 text-sm space-y-1">
              {product.dimensions && (
                <p>
                  <span className="font-medium">{lang === 'es' ? 'Medidas: ' : 'Dimensions: '}</span>
                  {product.dimensions}
                </p>
              )}
              {product.materials && (
                <p>
                  <span className="font-medium">{lang === 'es' ? 'Materiales: ' : 'Materials: '}</span>
                  {product.materials}
                </p>
              )}
              {product.sizes?.length > 0 && (
                <p>
                  <span className="font-medium">{lang === 'es' ? 'Tamaños: ' : 'Sizes: '}</span>
                  {product.sizes.join(', ')}
                </p>
              )}
            </div>
          )}

          <p className="text-sm mb-4">
            {oos ? (
              <span className="text-red-600 font-medium">{lang === 'es' ? 'Agotado' : 'Out of stock'}</span>
            ) : (
              <span className="text-emerald-700">
                {lang === 'es' ? `${product.stock} disponibles` : `${product.stock} in stock`}
              </span>
            )}
          </p>

          <div className="flex flex-wrap items-center gap-3 mb-4">
            <div className="flex items-center border border-oak-200 rounded-full">
              <button type="button" className="px-3 py-2 min-h-[44px]" onClick={() => setQty((q) => Math.max(1, q - 1))}>
                −
              </button>
              <span className="w-8 text-center text-sm">{qty}</span>
              <button
                type="button"
                className="px-3 py-2 min-h-[44px]"
                onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}
              >
                +
              </button>
            </div>
            <button
              type="button"
              disabled={oos}
              className="btn-primary flex-1 min-w-[140px] disabled:opacity-40"
              onClick={() => addToCart(product, qty, color)}
            >
              {lang === 'es' ? 'Añadir al carrito' : 'Add to cart'}
            </button>
          </div>

          <button type="button" onClick={waEnquire} className="btn-secondary w-full">
            {lang === 'es' ? 'Consultar por WhatsApp' : 'Enquire on WhatsApp'}
          </button>
        </div>
      </div>

      {related.length > 0 && (
        <section>
          <h2 className="font-display text-xl font-semibold mb-4">
            {lang === 'es' ? 'Relacionados' : 'Related'}
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
