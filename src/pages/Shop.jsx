import { useMemo, useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Search, SlidersHorizontal, X, Compass, MessageCircle } from 'lucide-react'
import { useStore } from '../lib/store'
import { DEFAULT_CATEGORIES } from '../lib/products'
import { usePageSeo } from '../lib/seo'
import ProductCard from '../components/ProductCard'
import DiscoveryFinder from '../components/DiscoveryFinder'

const PAGE_SIZE = 16

export default function Shop() {
  const {
    products,
    categories,
    whatsappNumber,
    loading,
    loadError,
    lang,
    search,
    setSearch,
    category,
    setCategory,
  } = useStore()
  const [params, setParams] = useSearchParams()
  const [sort, setSort] = useState('newest')
  const [selectedSize, setSelectedSize] = useState('all')
  const [onlyAvailable, setOnlyAvailable] = useState(false)
  const [onlyFeatured, setOnlyFeatured] = useState(false)
  const [onlyDiscount, setOnlyDiscount] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [finderOpen, setFinderOpen] = useState(() => params.get('finder') === '1')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  usePageSeo({
    title:
      lang === 'es'
        ? 'Catálogo · Camas, Colchones y Sofás · Beds & Sofas Spain'
        : 'Collection · Beds, Mattresses & Sofas · Beds & Sofas Spain',
    description:
      lang === 'es'
        ? 'Explora nuestro catálogo en vivo de camas, canapés, colchones, sofás y muebles en La Zenia, Alicante.'
        : 'Browse our live catalogue of beds, storage bases, mattresses, sofas and furniture in La Zenia, Alicante.',
    canonicalPath: '/shop',
  })

  useEffect(() => {
    setCategory(params.get('cat') || 'all')
    if (params.get('finder') === '1') setFinderOpen(true)
    setVisibleCount(PAGE_SIZE)
  }, [params, setCategory])

  const selectCategory = (slug) => {
    setCategory(slug)
    setVisibleCount(PAGE_SIZE)
    const next = new URLSearchParams(params)
    if (slug === 'all') next.delete('cat')
    else next.set('cat', slug)
    setParams(next, { replace: true })
  }

  const catOptions = useMemo(() => {
    const source = categories?.length ? categories : DEFAULT_CATEGORIES
    const base = [{ id: 'all', slug: 'all', name_en: 'All', name_es: 'Todo' }]
    return base.concat(
      source.map((c) => ({
        id: c.slug,
        slug: c.slug,
        name_en: c.name_en,
        name_es: c.name_es,
      }))
    )
  }, [categories])

  const availableSizes = useMemo(() => {
    const set = new Set()
    for (const p of products) {
      if (category !== 'all' && p.category !== category) continue
      for (const s of p.sizes || []) {
        if (s && String(s).trim()) set.add(String(s).trim())
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [products, category])

  const filtered = useMemo(() => {
    let list = [...products]
    if (category && category !== 'all') {
      list = list.filter((p) => p.category === category)
    }
    if (selectedSize !== 'all') {
      list = list.filter((p) => Array.isArray(p.sizes) && p.sizes.includes(selectedSize))
    }
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter((p) => {
        const blob = [
          p.name,
          p.nameEs,
          p.description,
          p.descriptionEs,
          p.category,
          p.materials,
          p.dimensions,
          p.sku,
          ...(p.colors || []),
          ...(p.sizes || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        return blob.includes(q)
      })
    }
    if (onlyAvailable) list = list.filter((p) => (p.stock || 0) > 0)
    if (onlyFeatured) list = list.filter((p) => p.featured)
    if (onlyDiscount) list = list.filter((p) => p.compareAt && p.compareAt > p.price)

    if (sort === 'price-asc') list.sort((a, b) => a.price - b.price)
    else if (sort === 'price-desc') list.sort((a, b) => b.price - a.price)
    else if (sort === 'name-asc') {
      list.sort((a, b) =>
        (lang === 'es' ? a.nameEs || a.name : a.name).localeCompare(
          lang === 'es' ? b.nameEs || b.name : b.name
        )
      )
    }

    return list
  }, [products, category, selectedSize, search, sort, onlyAvailable, onlyFeatured, onlyDiscount, lang])

  const visibleItems = filtered.slice(0, visibleCount)

  const activeFilterCount =
    (category !== 'all' ? 1 : 0) +
    (selectedSize !== 'all' ? 1 : 0) +
    (onlyAvailable ? 1 : 0) +
    (onlyFeatured ? 1 : 0) +
    (onlyDiscount ? 1 : 0) +
    (sort !== 'newest' ? 1 : 0)

  const clearFilters = () => {
    selectCategory('all')
    setSelectedSize('all')
    setSearch('')
    setSort('newest')
    setOnlyAvailable(false)
    setOnlyFeatured(false)
    setOnlyDiscount(false)
    setVisibleCount(PAGE_SIZE)
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-oak-200/80">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-oak-500 mb-1">
            {lang === 'es' ? 'Catálogo Showroom' : 'Showroom Catalogue'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-oak-900">
            {lang === 'es' ? 'Colección completa' : 'Full collection'}
          </h1>
          <p className="text-sm text-oak-500 mt-1 tabular-nums">
            {loading
              ? lang === 'es'
                ? 'Cargando catálogo…'
                : 'Loading catalogue…'
              : `${filtered.length} ${
                  lang === 'es'
                    ? filtered.length === 1
                      ? 'pieza'
                      : 'piezas'
                    : filtered.length === 1
                      ? 'piece'
                      : 'pieces'
                }`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFinderOpen((v) => !v)}
            className="btn-secondary text-xs sm:text-sm"
          >
            <Compass className="w-4 h-4" />
            {lang === 'es' ? 'Asistente de elección' : 'Guided finder'}
          </button>

          <button
            type="button"
            className="sm:hidden btn-secondary text-xs sm:text-sm"
            onClick={() => setFiltersOpen((v) => !v)}
          >
            <SlidersHorizontal className="w-4 h-4" />
            {lang === 'es' ? 'Filtros' : 'Filters'}
            {activeFilterCount > 0 && (
              <span className="text-xs font-semibold tabular-nums">({activeFilterCount})</span>
            )}
          </button>
        </div>
      </div>

      {finderOpen && (
        <DiscoveryFinder
          onClose={() => setFinderOpen(false)}
          onApplyCategory={(slug) => {
            selectCategory(slug)
            setFinderOpen(false)
          }}
        />
      )}

      {/* Filter & Search Toolbar */}
      <div className="bg-white border border-oak-200/80 rounded-lg p-4 space-y-3.5">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-oak-400" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setVisibleCount(PAGE_SIZE)
              }}
              placeholder={
                lang === 'es'
                  ? 'Buscar camas, sofás, colchones, medidas, materiales o SKU…'
                  : 'Search beds, sofas, mattresses, size, material or SKU…'
              }
              className="input pl-10 pr-10"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label={lang === 'es' ? 'Borrar búsqueda' : 'Clear search'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-oak-400 hover:text-oak-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <select
              className="input py-2 text-sm w-auto min-h-[44px]"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label={lang === 'es' ? 'Ordenar por' : 'Sort by'}
            >
              <option value="newest">{lang === 'es' ? 'Más recientes' : 'Newest'}</option>
              <option value="price-asc">{lang === 'es' ? 'Precio: menor a mayor' : 'Price: low to high'}</option>
              <option value="price-desc">{lang === 'es' ? 'Precio: mayor a menor' : 'Price: high to low'}</option>
              <option value="name-asc">{lang === 'es' ? 'Nombre A–Z' : 'Name A–Z'}</option>
            </select>
          </div>
        </div>

        <div className={`space-y-3 ${filtersOpen ? 'block' : 'hidden sm:block'}`}>
          <div className="flex flex-wrap items-center gap-1.5">
            {catOptions.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  selectCategory(c.id)
                  setSelectedSize('all')
                }}
                className={`rounded-md px-3.5 py-2 text-xs font-medium min-h-[36px] border transition-colors whitespace-nowrap ${
                  category === c.id
                    ? 'bg-oak-800 text-white border-oak-800'
                    : 'bg-linen-100 text-oak-700 border-oak-200/80 hover:bg-linen-200'
                }`}
              >
                {lang === 'es' ? c.name_es : c.name_en}
              </button>
            ))}

            {availableSizes.length > 0 && (
              <select
                className="input py-1.5 text-xs w-auto min-h-[36px] ml-auto sm:ml-2"
                value={selectedSize}
                onChange={(e) => {
                  setSelectedSize(e.target.value)
                  setVisibleCount(PAGE_SIZE)
                }}
                aria-label={lang === 'es' ? 'Filtrar por medida' : 'Filter by size'}
              >
                <option value="all">{lang === 'es' ? 'Todas las medidas' : 'All sizes'}</option>
                {availableSizes.map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-2 items-center pt-2.5 border-t border-oak-100">
            <div className="sm:hidden w-full">
              <select
                className="input py-2 text-sm w-full min-h-[40px]"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label={lang === 'es' ? 'Ordenar por' : 'Sort by'}
              >
                <option value="newest">{lang === 'es' ? 'Más recientes' : 'Newest'}</option>
                <option value="price-asc">{lang === 'es' ? 'Precio: menor a mayor' : 'Price: low to high'}</option>
                <option value="price-desc">{lang === 'es' ? 'Precio: mayor a menor' : 'Price: high to low'}</option>
                <option value="name-asc">{lang === 'es' ? 'Nombre A–Z' : 'Name A–Z'}</option>
              </select>
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-oak-700 min-h-[36px] cursor-pointer">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => {
                  setOnlyAvailable(e.target.checked)
                  setVisibleCount(PAGE_SIZE)
                }}
              />
              {lang === 'es' ? 'En stock' : 'In stock'}
            </label>

            <label className="flex items-center gap-2 text-xs font-medium text-oak-700 min-h-[36px] cursor-pointer">
              <input
                type="checkbox"
                checked={onlyFeatured}
                onChange={(e) => {
                  setOnlyFeatured(e.target.checked)
                  setVisibleCount(PAGE_SIZE)
                }}
              />
              {lang === 'es' ? 'Selección destacada' : 'Curated'}
            </label>

            <label className="flex items-center gap-2 text-xs font-medium text-oak-700 min-h-[36px] cursor-pointer">
              <input
                type="checkbox"
                checked={onlyDiscount}
                onChange={(e) => {
                  setOnlyDiscount(e.target.checked)
                  setVisibleCount(PAGE_SIZE)
                }}
              />
              {lang === 'es' ? 'Con descuento' : 'On sale'}
            </label>

            {(activeFilterCount > 0 || search) && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-medium text-oak-700 hover:text-oak-950 underline underline-offset-4 ml-auto"
              >
                {lang === 'es' ? 'Restablecer filtros' : 'Reset all'}
              </button>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="plate aspect-[4/5] animate-pulse bg-linen-200" />
          ))}
        </div>
      ) : loadError ? (
        <div className="plate p-8 text-center space-y-3">
          <p className="text-red-700 font-medium text-sm">{loadError}</p>
          <p className="text-xs text-oak-500">
            {lang === 'es'
              ? 'Verifica la conexión con Supabase.'
              : 'Verify your Supabase connection.'}
          </p>
        </div>
      ) : products.length === 0 ? (
        <div className="plate p-10 text-center space-y-4">
          <p className="font-display text-2xl font-semibold text-oak-900">
            {lang === 'es' ? 'Colección actualizándose' : 'Collection updating'}
          </p>
          <p className="text-sm text-oak-600 max-w-md mx-auto">
            {lang === 'es'
              ? 'Estamos actualizando nuestras piezas en exposición. Escríbenos por WhatsApp o visita nuestro showroom de La Zenia para consultar disponibilidad inmediata.'
              : 'We are currently updating our online showroom selection. Message us on WhatsApp or visit our La Zenia showroom for immediate availability.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <a
              href={`https://wa.me/${whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-flex"
            >
              <MessageCircle className="w-4 h-4" />
              {lang === 'es' ? 'Consultar por WhatsApp' : 'Ask on WhatsApp'}
            </a>
            <Link to="/about" className="btn-secondary inline-flex">
              {lang === 'es' ? 'Ver showroom' : 'Visit showroom'}
            </Link>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="plate p-10 text-center space-y-3">
          <p className="text-oak-700 font-medium text-sm">
            {lang === 'es'
              ? 'No hay productos que coincidan con tu búsqueda.'
              : 'No products match your search or filters.'}
          </p>
          <button type="button" onClick={clearFilters} className="btn-secondary text-sm">
            {lang === 'es' ? 'Restablecer filtros' : 'Reset filters'}
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {visibleItems.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>

          {filtered.length > visibleCount && (
            <div className="mt-10 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                className="btn-secondary"
              >
                {lang === 'es'
                  ? `Mostrar más (${filtered.length - visibleCount} restantes)`
                  : `Show more (${filtered.length - visibleCount} remaining)`}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
