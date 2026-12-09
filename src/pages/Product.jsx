import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Check, ImageOff, ArrowLeft } from 'lucide-react'
import { useStore } from '../lib/store'
import { formatPrice, isOutOfStock } from '../lib/products'
import ProductCard from '../components/ProductCard'

export default function Product() {
  const { id } = useParams()
  const { products, loading, lang, addToCart, whatsappNumber } = useStore()
  const [qty, setQty] = useState(1)
  const [color, setColor] = useState(null)
  const [size, setSize] = useState(null)
  const [imgIdx, setImgIdx] = useState(0)
  const [brokenUrls, setBrokenUrls] = useState({})
  const [addedConfirm, setAddedConfirm] = useState(false)
  const touchX = useRef(null)

  const product = useMemo(
    () => products.find((p) => p.id === id || p.slug === id),
    [products, id]
  )

  useEffect(() => {
    setQty(1)
    setImgIdx(0)
    setBrokenUrls({})
    setAddedConfirm(false)
    setColor(product?.colors?.[0] || null)
    setSize(product?.sizes?.[0] || null)
  }, [id, product?.id])

  if (loading && !product) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="plate h-96 animate-pulse bg-oak-50" />
      </div>
    )
  }

  if (!product) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="plate p-10 space-y-4">
          <h1 className="font-display text-2xl font-semibold">
            {lang === 'es' ? 'Producto no encontrado' : 'Product not found'}
          </h1>
          <p className="text-sm text-oak-500">
            {lang === 'es'
              ? 'Es posible que esta pieza ya no esté disponible o haya sido archivada.'
              : 'This piece may no longer be available or has been archived.'}
          </p>
          <Link to="/shop" className="btn-primary inline-flex">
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
  const safeIdx = images.length ? Math.min(imgIdx, images.length - 1) : 0
  const main = images[safeIdx] || null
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

  const optsLabel = [color, size].filter(Boolean).join(' · ')
  const waText =
    lang === 'es'
      ? `Hola, me interesa: ${name}${optsLabel ? ` (${optsLabel})` : ''} — ${formatPrice(product.price)}`
      : `Hello, I'm interested in: ${name}${optsLabel ? ` (${optsLabel})` : ''} — ${formatPrice(product.price)}`
  const waHref = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(waText)}`

  const handleAdd = () => {
    if (oos) return
    const ok = addToCart(product, qty, color, size)
    if (ok) {
      setAddedConfirm(true)
      setTimeout(() => setAddedConfirm(false), 3000)
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8 space-y-12">
      <div>
        <Link
          to="/shop"
          className="inline-flex items-center gap-1.5 text-sm text-oak-600 hover:text-oak-900 mb-5"
        >
          <ArrowLeft className="w-4 h-4" />
          {lang === 'es' ? 'Volver a la tienda' : 'Back to shop'}
        </Link>

        <div className="grid lg:grid-cols-2 gap-6 lg:gap-10 items-start">
          {/* Gallery */}
          <div className="lg:sticky lg:top-24">
            <div
              className="plate overflow-hidden aspect-square bg-oak-50 mb-3 relative select-none"
              onTouchStart={onTouchStart}
              onTouchEnd={onTouchEnd}
            >
              {main && !brokenUrls[main] ? (
                <img
                  src={main}
                  alt={name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                  draggable={false}
                  onError={() => setBrokenUrls((b) => ({ ...b, [main]: true }))}
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-oak-400">
                  <ImageOff className="w-8 h-8 text-oak-300" />
                  <span className="text-sm">{lang === 'es' ? 'Sin imagen disponible' : 'No image available'}</span>
                </div>
              )}

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={prev}
                    className="absolute left-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-white/95 shadow border border-oak-100 flex items-center justify-center hover:bg-white"
                    aria-label={lang === 'es' ? 'Imagen anterior' : 'Previous image'}
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={next}
                    className="absolute right-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-white/95 shadow border border-oak-100 flex items-center justify-center hover:bg-white"
                    aria-label={lang === 'es' ? 'Siguiente imagen' : 'Next image'}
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
                          i === safeIdx ? 'w-6 bg-oak-800' : 'w-1.5 bg-white/85'
                        }`}
                        aria-label={`${lang === 'es' ? 'Foto' : 'Photo'} ${i + 1}`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1 snap-x">
                {images.map((src, i) => (
                  <button
                    key={src + i}
                    type="button"
                    onClick={() => setImgIdx(i)}
                    className={`snap-start w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border-2 shrink-0 bg-oak-50 ${
                      i === safeIdx ? 'border-oak-700' : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={src}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Contiguous Purchase Module */}
          <div className="plate p-6 sm:p-8 space-y-5">
            {product.featured && (
              <p className="text-xs font-medium uppercase tracking-wider text-oak-500">
                {lang === 'es' ? 'Pieza destacada' : 'Featured piece'}
              </p>
            )}

            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-oak-900 leading-tight">
                {name}
              </h1>
              <div className="flex items-baseline gap-3 mt-3 tabular-nums">
                <span className="text-2xl sm:text-3xl font-semibold text-oak-900">
                  {formatPrice(product.price)}
                </span>
                {product.compareAt > product.price && (
                  <span className="text-base text-oak-400 line-through">
                    {formatPrice(product.compareAt)}
                  </span>
                )}
              </div>
            </div>

            {desc && <p className="text-sm sm:text-base text-oak-600 leading-relaxed">{desc}</p>}

            {product.colors?.length > 0 && (
              <div>
                <p className="label">{lang === 'es' ? 'Color / Acabado' : 'Colour / Finish'}</p>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`rounded-full px-3.5 py-2 text-xs font-medium border min-h-[38px] transition-colors ${
                        color === c
                          ? 'bg-oak-800 text-white border-oak-800'
                          : 'bg-white text-oak-700 border-oak-200 hover:bg-oak-50'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {product.sizes?.length > 0 && (
              <div>
                <p className="label">{lang === 'es' ? 'Medida / Tamaño' : 'Size'}</p>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSize(s)}
                      className={`rounded-full px-3.5 py-2 text-xs font-medium border min-h-[38px] transition-colors ${
                        size === s
                          ? 'bg-oak-800 text-white border-oak-800'
                          : 'bg-white text-oak-700 border-oak-200 hover:bg-oak-50'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {(product.dimensions || product.materials || product.sku) && (
              <div className="border-t border-b border-oak-100 py-4 text-sm space-y-1.5 text-oak-700">
                {product.dimensions && (
                  <p>
                    <span className="font-medium text-oak-900">
                      {lang === 'es' ? 'Medidas: ' : 'Dimensions: '}
                    </span>
                    {product.dimensions}
                  </p>
                )}
                {product.materials && (
                  <p>
                    <span className="font-medium text-oak-900">
                      {lang === 'es' ? 'Materiales: ' : 'Materials: '}
                    </span>
                    {product.materials}
                  </p>
                )}
                {product.sku && (
                  <p className="text-xs text-oak-500 tabular-nums">
                    SKU: {product.sku}
                  </p>
                )}
              </div>
            )}

            <p className="text-sm tabular-nums">
              {oos ? (
                <span className="text-red-700 font-medium">
                  {lang === 'es' ? 'Actualmente agotado' : 'Currently out of stock'}
                </span>
              ) : product.stock <= 3 ? (
                <span className="text-amber-700 font-medium">
                  {lang === 'es'
                    ? `Últimas ${product.stock} unidades disponibles`
                    : `Only ${product.stock} left in stock`}
                </span>
              ) : (
                <span className="text-emerald-700 font-medium">
                  {lang === 'es' ? `${product.stock} en stock` : `${product.stock} in stock`}
                </span>
              )}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center border border-oak-200 rounded-full bg-white">
                <button
                  type="button"
                  className="px-3.5 py-2 min-h-[44px] text-oak-700 hover:text-oak-900"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label={lang === 'es' ? 'Reducir cantidad' : 'Decrease quantity'}
                >
                  −
                </button>
                <span className="w-8 text-center text-sm font-medium tabular-nums">{qty}</span>
                <button
                  type="button"
                  className="px-3.5 py-2 min-h-[44px] text-oak-700 hover:text-oak-900"
                  onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}
                  aria-label={lang === 'es' ? 'Aumentar cantidad' : 'Increase quantity'}
                >
                  +
                </button>
              </div>
              <button
                type="button"
                disabled={oos}
                className="btn-primary flex-1 min-w-[160px] disabled:opacity-40 disabled:pointer-events-none"
                onClick={handleAdd}
              >
                {addedConfirm ? (
                  <>
                    <Check className="w-4 h-4" />
                    {lang === 'es' ? 'Añadido al carrito' : 'Added to cart'}
                  </>
                ) : lang === 'es' ? (
                  'Añadir al carrito'
                ) : (
                  'Add to cart'
                )}
              </button>
            </div>

            {addedConfirm && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between gap-2 text-sm text-emerald-900">
                <span>{lang === 'es' ? 'Producto guardado en tu carrito.' : 'Saved to your cart.'}</span>
                <Link to="/cart" className="font-semibold underline underline-offset-2 whitespace-nowrap">
                  {lang === 'es' ? 'Ir al carrito' : 'Go to cart'}
                </Link>
              </div>
            )}

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary w-full"
            >
              {lang === 'es' ? 'Consultar por WhatsApp' : 'Enquire on WhatsApp'}
            </a>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section>
          <h2 className="font-display text-2xl font-semibold mb-4 text-oak-900">
            {lang === 'es' ? 'También te puede interesar' : 'Related pieces'}
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
