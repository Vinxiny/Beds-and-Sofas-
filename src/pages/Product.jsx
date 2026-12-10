import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ChevronLeft,
  ChevronRight,
  Check,
  WifiOff,
  ZoomIn,
  X,
  Truck,
  ShieldCheck,
  FileText,
  Scale,
  Share2,
  MessageCircle,
} from 'lucide-react'
import { useStore } from '../lib/store'
import { formatPrice, isOutOfStock } from '../lib/products'
import { createQuotationRequest, formatSupabaseError } from '../lib/supabase'
import { usePageSeo } from '../lib/seo'
import ProductCard from '../components/ProductCard'
import FurniturePlaceholder from '../components/FurniturePlaceholder'

export default function Product() {
  const { id } = useParams()
  const {
    products,
    categories,
    loading,
    lang,
    addToCart,
    setCartDrawerOpen,
    whatsappNumber,
    isOnline,
    compareIds,
    toggleCompare,
    business,
  } = useStore()

  const [qty, setQty] = useState(1)
  const [color, setColor] = useState(null)
  const [size, setSize] = useState(null)
  const [imgIdx, setImgIdx] = useState(0)
  const [brokenUrls, setBrokenUrls] = useState({})
  const [addedConfirm, setAddedConfirm] = useState(false)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [sharedCopied, setSharedCopied] = useState(false)

  // Request a Quote modal state
  const [quoteOpen, setQuoteOpen] = useState(false)
  const [quoteForm, setQuoteForm] = useState({ name: '', phone: '', email: '', notes: '' })
  const [quoteSubmitting, setQuoteSubmitting] = useState(false)
  const [quoteErr, setQuoteErr] = useState('')
  const [quoteResult, setQuoteResult] = useState(null)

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
    setLightboxOpen(false)
    setQuoteOpen(false)
    setQuoteResult(null)
    setQuoteErr('')
    setColor(product?.colors?.[0] || null)
    setSize(product?.sizes?.[0] || null)
  }, [id, product?.id])

  const seoName = product ? (lang === 'es' ? product.nameEs || product.name : product.name) : ''
  const seoDesc = product ? (lang === 'es' ? product.descriptionEs || product.description : product.description) : ''

  const productSchema = useMemo(() => {
    if (!product || typeof window === 'undefined') return null
    return {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: seoName,
      description: seoDesc || `${seoName} — ${business?.business_name || 'Beds & Sofas Spain'}`,
      image: product.images?.[0] || `${window.location.origin}/pwa-512x512.png`,
      sku: product.sku || undefined,
      offers: {
        '@type': 'Offer',
        priceCurrency: 'EUR',
        price: Number(product.price || 0).toFixed(2),
        availability: isOutOfStock(product)
          ? 'https://schema.org/OutOfStock'
          : 'https://schema.org/InStock',
      },
    }
  }, [product, seoName, seoDesc, business?.business_name])

  usePageSeo({
    title: product
      ? `${seoName} · ${business?.business_name || 'Beds & Sofas Spain'}`
      : lang === 'es'
        ? 'Producto · Beds & Sofas Spain'
        : 'Product · Beds & Sofas Spain',
    description:
      seoDesc ||
      (lang === 'es'
        ? 'Pieza disponible en el showroom de Beds & Sofas Spain en La Zenia, Alicante.'
        : 'Available at Beds & Sofas Spain showroom in La Zenia, Alicante.'),
    canonicalPath: `/product/${id}`,
    image: product?.images?.[0],
    jsonLd: productSchema,
  })

  if (loading && !product) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="plate h-96 animate-pulse bg-linen-200" />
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

  const name = seoName
  const desc = seoDesc
  const oos = isOutOfStock(product)
  const images = product.images?.length ? product.images : []
  const safeIdx = images.length ? Math.min(imgIdx, images.length - 1) : 0
  const main = images[safeIdx] || null
  const catObj = categories?.find((c) => c.slug === product.category)
  const catLabel = catObj ? (lang === 'es' ? catObj.name_es : catObj.name_en) : product.category
  const isCompared = compareIds.includes(product.id)

  const sameCat = products.filter((p) => p.id !== product.id && p.category === product.category)
  const otherCat = products.filter((p) => p.id !== product.id && p.category !== product.category)
  const related = [...sameCat, ...otherCat].slice(0, 4)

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

  const hasDiscount = product.compareAt && product.compareAt > product.price
  const savings = hasDiscount ? product.compareAt - product.price : 0

  const handleAdd = () => {
    if (!isOnline || oos) return
    const ok = addToCart(product, qty, color, size)
    if (ok) {
      setAddedConfirm(true)
      setTimeout(() => setAddedConfirm(false), 3000)
    }
  }

  const handleShare = async () => {
    const shareUrl = window.location.href
    if (navigator.share) {
      try {
        await navigator.share({ title: name, url: shareUrl })
        return
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard?.writeText(shareUrl)
      setSharedCopied(true)
      setTimeout(() => setSharedCopied(false), 2000)
    } catch {
      // ignore
    }
  }

  const submitQuote = async (e) => {
    e.preventDefault()
    if (quoteSubmitting || quoteResult) return
    setQuoteErr('')
    if (!quoteForm.name.trim() || !quoteForm.phone.trim()) {
      setQuoteErr(
        lang === 'es'
          ? 'Introduce tu nombre y teléfono.'
          : 'Please enter your name and phone number.'
      )
      return
    }
    try {
      setQuoteSubmitting(true)
      const res = await createQuotationRequest({
        productId: product.id,
        productName: name,
        color,
        size,
        quantity: qty,
        name: quoteForm.name,
        phone: quoteForm.phone,
        email: quoteForm.email,
        notes: quoteForm.notes,
      })

      const qMsg = [
        lang === 'es'
          ? `Hola ${business?.business_name || 'Beds & Sofas Spain'}, solicito presupuesto:`
          : `Hello ${business?.business_name || 'Beds & Sofas Spain'}, I would like a quote:`,
        `${lang === 'es' ? 'Ref. presupuesto' : 'Quote ref'}: ${res.quoteNumber}`,
        `• ${name}${optsLabel ? ` (${optsLabel})` : ''} ×${qty}`,
        `${lang === 'es' ? 'Nombre' : 'Name'}: ${quoteForm.name.trim()}`,
        `${lang === 'es' ? 'Teléfono' : 'Phone'}: ${quoteForm.phone.trim()}`,
        quoteForm.email.trim() ? `Email: ${quoteForm.email.trim()}` : '',
        quoteForm.notes.trim() ? `${lang === 'es' ? 'Detalles / medidas' : 'Notes / sizes'}: ${quoteForm.notes.trim()}` : '',
      ]
        .filter(Boolean)
        .join('\n')

      setQuoteResult({
        ...res,
        waUrl: `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(qMsg)}`,
      })
    } catch (ex) {
      setQuoteErr(formatSupabaseError(ex, lang === 'es' ? 'No se pudo enviar la solicitud.' : 'Could not submit quote request.', lang))
    } finally {
      setQuoteSubmitting(false)
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-16">
      <div>
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-oak-500 mb-6 flex-wrap">
          <Link to="/" className="hover:text-oak-900">
            {lang === 'es' ? 'Inicio' : 'Home'}
          </Link>
          <span aria-hidden="true">/</span>
          <Link to={`/shop?cat=${product.category}`} className="hover:text-oak-900 capitalize">
            {catLabel}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-oak-900 font-medium truncate max-w-[220px] sm:max-w-none">{name}</span>
        </nav>

        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Sticky Gallery */}
          <div className="lg:col-span-7 lg:sticky lg:top-24">
            <div
              className="rounded-lg border border-oak-200/80 overflow-hidden aspect-[4/3] bg-linen-200 mb-3 relative select-none"
              onTouchStart={onTouchStart}
              onTouchEnd={onTouchEnd}
            >
              {main && !brokenUrls[main] ? (
                <>
                  <img
                    src={main}
                    alt={name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover cursor-zoom-in"
                    draggable={false}
                    onClick={() => setLightboxOpen(true)}
                    onError={() => setBrokenUrls((b) => ({ ...b, [main]: true }))}
                  />
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="absolute bottom-3 right-3 h-9 w-9 rounded-md bg-white/95 border border-oak-200 flex items-center justify-center text-oak-800 hover:bg-white"
                    aria-label={lang === 'es' ? 'Ampliar fotografía' : 'Zoom photo'}
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <FurniturePlaceholder
                  category={product.category}
                  title={name}
                  subtitle={lang === 'es' ? 'Pieza disponible en showroom La Zenia' : 'Available at La Zenia showroom'}
                />
              )}

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={prev}
                    className="absolute left-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-md bg-white/95 border border-oak-200 flex items-center justify-center hover:bg-white"
                    aria-label={lang === 'es' ? 'Imagen anterior' : 'Previous image'}
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={next}
                    className="absolute right-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-md bg-white/95 border border-oak-200 flex items-center justify-center hover:bg-white"
                    aria-label={lang === 'es' ? 'Siguiente imagen' : 'Next image'}
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto pb-1 snap-x">
                {images.map((src, i) => (
                  <button
                    key={src + i}
                    type="button"
                    onClick={() => setImgIdx(i)}
                    className={`snap-start w-20 h-16 rounded-md overflow-hidden border-2 shrink-0 bg-linen-200 ${
                      i === safeIdx ? 'border-oak-800' : 'border-transparent opacity-75 hover:opacity-100'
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

          {/* Right Purchase & Specification Module */}
          <div className="lg:col-span-5 bg-white border border-oak-200/80 rounded-lg p-6 sm:p-8 space-y-6">
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <p className="text-xs uppercase tracking-[0.14em] text-oak-500">
                  {catLabel}
                  {product.featured && ` · ${lang === 'es' ? 'Selección Showroom' : 'Curated Piece'}`}
                </p>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleCompare(product.id)}
                    aria-pressed={isCompared}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium border ${
                      isCompared
                        ? 'bg-oak-900 text-white border-oak-900'
                        : 'bg-linen-100 text-oak-700 border-oak-200 hover:bg-linen-200'
                    }`}
                  >
                    <Scale className="w-3.5 h-3.5" />
                    {isCompared
                      ? lang === 'es'
                        ? 'En tabla'
                        : 'Comparing'
                      : lang === 'es'
                        ? 'Comparar'
                        : 'Compare'}
                  </button>
                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium border bg-linen-100 text-oak-700 border-oak-200 hover:bg-linen-200"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    {sharedCopied
                      ? lang === 'es'
                        ? 'Enlace copiado'
                        : 'Copied'
                      : lang === 'es'
                        ? 'Compartir'
                        : 'Share'}
                  </button>
                </div>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-oak-900 leading-tight">
                {name}
              </h1>

              {isOnline ? (
                <div className="flex flex-wrap items-baseline gap-3 mt-3 tabular-nums">
                  <span className="text-2xl sm:text-3xl font-semibold text-oak-900">
                    {formatPrice(product.price)}
                  </span>
                  {hasDiscount && (
                    <>
                      <span className="text-base text-oak-400 line-through">
                        {formatPrice(product.compareAt)}
                      </span>
                      <span className="text-xs font-semibold text-walnut-600">
                        {lang === 'es' ? `Ahorras ${formatPrice(savings)}` : `Save ${formatPrice(savings)}`}
                      </span>
                    </>
                  )}
                </div>
              ) : (
                <p className="mt-3 text-sm text-amber-800 font-medium flex items-center gap-1.5">
                  <WifiOff className="w-4 h-4 shrink-0" />
                  {lang === 'es'
                    ? 'Sin conexión — el precio actual se verifica al reconectarte.'
                    : 'Offline — current pricing requires an internet connection.'}
                </p>
              )}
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
                      className={`rounded-md px-3.5 py-2 text-xs font-medium border min-h-[38px] transition-colors ${
                        color === c
                          ? 'bg-oak-800 text-white border-oak-800'
                          : 'bg-linen-100 text-oak-800 border-oak-200 hover:bg-linen-200'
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
                      className={`rounded-md px-3.5 py-2 text-xs font-medium border min-h-[38px] transition-colors ${
                        size === s
                          ? 'bg-oak-800 text-white border-oak-800'
                          : 'bg-linen-100 text-oak-800 border-oak-200 hover:bg-linen-200'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {(product.dimensions || product.materials || product.sku) && (
              <dl className="border-t border-b border-oak-200/80 py-4 text-sm space-y-2">
                {product.dimensions && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-oak-500">{lang === 'es' ? 'Medidas' : 'Dimensions'}</dt>
                    <dd className="font-medium text-oak-900 text-right">{product.dimensions}</dd>
                  </div>
                )}
                {product.materials && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-oak-500">{lang === 'es' ? 'Materiales' : 'Materials'}</dt>
                    <dd className="font-medium text-oak-900 text-right">{product.materials}</dd>
                  </div>
                )}
                {product.sku && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-oak-500">SKU</dt>
                    <dd className="font-mono text-xs text-oak-700 tabular-nums">{product.sku}</dd>
                  </div>
                )}
              </dl>
            )}

            <p className="text-sm tabular-nums">
              {!isOnline ? (
                <span className="text-amber-800 font-medium">
                  {lang === 'es'
                    ? 'Disponibilidad en vivo no verificable sin conexión'
                    : 'Live stock cannot be verified offline'}
                </span>
              ) : oos ? (
                <span className="text-red-700 font-medium">
                  {lang === 'es' ? 'Actualmente agotado' : 'Currently out of stock'}
                </span>
              ) : product.stock <= 3 ? (
                <span className="text-walnut-600 font-medium">
                  {lang === 'es'
                    ? `Últimas ${product.stock} unidades disponibles`
                    : `Only ${product.stock} left in stock`}
                </span>
              ) : (
                <span className="text-emerald-800 font-medium">
                  {lang === 'es' ? `En stock (${product.stock} disponibles)` : `In stock (${product.stock} available)`}
                </span>
              )}
            </p>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center border border-oak-200 rounded-md bg-white">
                  <button
                    type="button"
                    disabled={!isOnline}
                    className="px-3.5 py-2 min-h-[44px] text-oak-700 hover:text-oak-900 disabled:opacity-40"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label={lang === 'es' ? 'Reducir cantidad' : 'Decrease quantity'}
                  >
                    −
                  </button>
                  <span className="w-8 text-center text-sm font-medium tabular-nums">{qty}</span>
                  <button
                    type="button"
                    disabled={!isOnline}
                    className="px-3.5 py-2 min-h-[44px] text-oak-700 hover:text-oak-900 disabled:opacity-40"
                    onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}
                    aria-label={lang === 'es' ? 'Aumentar cantidad' : 'Increase quantity'}
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!isOnline || oos}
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
                <div className="rounded-md bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between gap-2 text-sm text-emerald-950">
                  <span>{lang === 'es' ? 'Pieza guardada en tu carrito.' : 'Saved to your cart.'}</span>
                  <button
                    type="button"
                    onClick={() => setCartDrawerOpen(true)}
                    className="font-semibold underline underline-offset-4 whitespace-nowrap"
                  >
                    {lang === 'es' ? 'Abrir carrito' : 'Open cart'}
                  </button>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setQuoteResult(null)
                    setQuoteErr('')
                    setQuoteOpen(true)
                  }}
                  className="btn-secondary w-full text-xs sm:text-sm"
                >
                  <FileText className="w-4 h-4" />
                  {lang === 'es' ? 'Solicitar presupuesto' : 'Request a quote'}
                </button>

                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary w-full text-xs sm:text-sm"
                >
                  <MessageCircle className="w-4 h-4" />
                  {lang === 'es' ? 'Consultar por WhatsApp' : 'Ask on WhatsApp'}
                </a>
              </div>
            </div>

            <div className="pt-2 border-t border-oak-100 space-y-2 text-xs text-oak-600">
              <p className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-oak-700 shrink-0" />
                {lang === 'es'
                  ? 'Entrega local en La Zenia, Orihuela Costa y Vega Baja.'
                  : 'Local delivery across La Zenia, Orihuela Costa & Vega Baja.'}
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-oak-700 shrink-0" />
                {lang === 'es'
                  ? 'Precios verificados en vivo antes de confirmar por WhatsApp.'
                  : 'Live database prices verified before WhatsApp confirmation.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="pt-6 border-t border-oak-200/80">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold mb-6 text-oak-900">
            {lang === 'es' ? 'También te puede interesar' : 'You may also like'}
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {lightboxOpen && main && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 h-10 w-10 rounded-md bg-white/95 text-oak-900 flex items-center justify-center"
            aria-label={lang === 'es' ? 'Cerrar vista ampliada' : 'Close zoom'}
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={main}
            alt={name}
            referrerPolicy="no-referrer"
            className="max-h-[90vh] max-w-full rounded-md object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {quoteOpen && (
        <div
          className="fixed inset-0 z-50 bg-oak-900/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quote-modal-title"
        >
          <div className="w-full max-w-lg rounded-lg bg-white border border-oak-200 p-6 shadow-lift space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="quote-modal-title" className="font-display text-2xl font-semibold text-oak-900">
                  {lang === 'es' ? 'Solicitar presupuesto' : 'Request a quote'}
                </h2>
                <p className="text-xs text-oak-500 mt-0.5">
                  {name}
                  {optsLabel ? ` (${optsLabel})` : ''} ×{qty}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuoteOpen(false)}
                className="p-2 rounded-md hover:bg-linen-200 text-oak-600"
                aria-label={lang === 'es' ? 'Cerrar' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {quoteResult ? (
              <div className="space-y-4">
                <div className="rounded-md bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-950 space-y-1">
                  <p className="font-semibold">
                    {quoteResult.saved
                      ? lang === 'es'
                        ? `Presupuesto registrado (${quoteResult.quoteNumber})`
                        : `Quote saved (${quoteResult.quoteNumber})`
                      : lang === 'es'
                        ? `Solicitud preparada (${quoteResult.quoteNumber})`
                        : `Quote prepared (${quoteResult.quoteNumber})`}
                  </p>
                  <p className="text-xs">
                    {lang === 'es'
                      ? 'Pulsa abajo para abrir WhatsApp con tu solicitud y medidas.'
                      : 'Tap below to open WhatsApp with your quote details.'}
                  </p>
                </div>

                <a
                  href={quoteResult.waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary w-full"
                >
                  <MessageCircle className="w-4 h-4" />
                  {lang === 'es' ? 'Enviar presupuesto por WhatsApp' : 'Send quote on WhatsApp'}
                </a>
                <button
                  type="button"
                  onClick={() => setQuoteOpen(false)}
                  className="btn-secondary w-full"
                >
                  {lang === 'es' ? 'Cerrar' : 'Close'}
                </button>
              </div>
            ) : (
              <form onSubmit={submitQuote} className="space-y-3.5">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="label">{lang === 'es' ? 'Nombre completo' : 'Full name'} *</label>
                    <input
                      className="input"
                      required
                      value={quoteForm.name}
                      onChange={(e) => setQuoteForm({ ...quoteForm, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label">{lang === 'es' ? 'Teléfono / WhatsApp' : 'Phone / WhatsApp'} *</label>
                    <input
                      className="input"
                      required
                      value={quoteForm.phone}
                      onChange={(e) => setQuoteForm({ ...quoteForm, phone: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label className="label">{lang === 'es' ? 'Email (opcional)' : 'Email (optional)'}</label>
                  <input
                    className="input"
                    type="email"
                    value={quoteForm.email}
                    onChange={(e) => setQuoteForm({ ...quoteForm, email: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">
                    {lang === 'es'
                      ? 'Medidas personalizadas, tejido o detalles de entrega'
                      : 'Custom dimensions, upholstery or delivery details'}
                  </label>
                  <textarea
                    className="input min-h-[85px]"
                    value={quoteForm.notes}
                    onChange={(e) => setQuoteForm({ ...quoteForm, notes: e.target.value })}
                    placeholder={
                      lang === 'es'
                        ? 'Ej. Tapizado antimanchas beige, entrega en Villamartín…'
                        : 'e.g. Beige stain-repellent fabric, delivery to Villamartín…'
                    }
                  />
                </div>
                {quoteErr && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
                    {quoteErr}
                  </p>
                )}
                <button type="submit" disabled={quoteSubmitting} className="btn-primary w-full">
                  {quoteSubmitting
                    ? lang === 'es'
                      ? 'Preparando solicitud…'
                      : 'Preparing request…'
                    : lang === 'es'
                      ? 'Solicitar presupuesto'
                      : 'Request a quote'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
