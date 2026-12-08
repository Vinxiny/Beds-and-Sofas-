import { useMemo, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal } from 'lucide-react'
import { useStore } from '../lib/store'
import ProductCard from '../components/ProductCard'

export default function Shop() {
  const {
    products,
    categories,
    loading,
    loadError,
    lang,
    search,
    setSearch,
    category,
    setCategory,
  } = useStore()
  const [params] = useSearchParams()
  const [sort, setSort] = useState('newest')
  const [onlyAvailable, setOnlyAvailable] = useState(false)
  const [onlyFeatured, setOnlyFeatured] = useState(false)
  const [onlyDiscount, setOnlyDiscount] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)

  useEffect(() => {
    const cat = params.get('cat')
    if (cat) setCategory(cat)
  }, [params, setCategory])

  const catOptions = useMemo(() => {
    const base = [{ id: 'all', slug: 'all', name_en: 'All', name_es: 'Todo' }]
    return base.concat(
      (categories || []).map((c) => ({
        id: c.slug,
        slug: c.slug,
        name_en: c.name_en,
        name_es: c.name_es,
      }))
    )
  }, [categories])

  const filtered = useMemo(() => {
    let list = [...products]
    if (category && category !== 'all') {
      list = list.filter(
        (p) => p.category === category || p.category === category
      )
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
    else if (sort === 'newest') list = list // already newest from API
    return list
  }, [products, category, search, sort, onlyAvailable, onlyFeatured, onlyDiscount])

  const clearFilters = () => {
    setCategory('all')
    setSearch('')
    setSort('newest')
    setOnlyAvailable(false)
    setOnlyFeatured(false)
    setOnlyDiscount(false)
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-oak-900">
            {lang === 'es' ? 'Tienda' : 'Shop'}
          </h1>
          <p className="text-sm text-oak-500 mt-1">
            {loading ? '…' : `${filtered.length} ${lang === 'es' ? 'productos' : 'products'}`}
          </p>
        </div>
        <button
          type="button"
          className="sm:hidden btn-secondary text-sm"
          onClick={() => setFiltersOpen((v) => !v)}
        >
          <SlidersHorizontal className="w-4 h-4" />
          {lang === 'es' ? 'Filtros' : 'Filters'}
        </button>
      </div>

      <div className={`plate p-3 sm:p-4 mb-6 space-y-3 ${filtersOpen ? '' : 'hidden sm:block'}`}>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-oak-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              lang === 'es'
                ? 'Buscar muebles, color, material…'
                : 'Search furniture, colour, material…'
            }
            className="input pl-10"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {catOptions.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold min-h-[36px] border ${
                category === c.id
                  ? 'bg-oak-800 text-white border-oak-800'
                  : 'bg-white text-oak-700 border-oak-200'
              }`}
            >
              {lang === 'es' ? c.name_es : c.name_en}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <select
            className="input py-2 text-sm w-auto"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="newest">{lang === 'es' ? 'Más recientes' : 'Newest'}</option>
            <option value="price-asc">{lang === 'es' ? 'Precio: menor' : 'Price: low to high'}</option>
            <option value="price-desc">{lang === 'es' ? 'Precio: mayor' : 'Price: high to low'}</option>
          </select>
          <label className="flex items-center gap-1.5 text-xs font-medium text-oak-700">
            <input type="checkbox" checked={onlyAvailable} onChange={(e) => setOnlyAvailable(e.target.checked)} />
            {lang === 'es' ? 'Disponibles' : 'In stock'}
          </label>
          <label className="flex items-center gap-1.5 text-xs font-medium text-oak-700">
            <input type="checkbox" checked={onlyFeatured} onChange={(e) => setOnlyFeatured(e.target.checked)} />
            {lang === 'es' ? 'Destacados' : 'Featured'}
          </label>
          <label className="flex items-center gap-1.5 text-xs font-medium text-oak-700">
            <input type="checkbox" checked={onlyDiscount} onChange={(e) => setOnlyDiscount(e.target.checked)} />
            {lang === 'es' ? 'Oferta' : 'On sale'}
          </label>
          <button type="button" onClick={clearFilters} className="text-xs text-oak-500 underline ml-auto">
            {lang === 'es' ? 'Limpiar' : 'Clear all'}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="plate aspect-[3/4] animate-pulse bg-oak-50" />
          ))}
        </div>
      ) : loadError ? (
        <div className="plate p-8 text-center text-red-600 text-sm">{loadError}</div>
      ) : filtered.length === 0 ? (
        <div className="plate p-10 text-center text-oak-500 text-sm">
          {lang === 'es' ? 'No hay productos con estos filtros.' : 'No products match these filters.'}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  )
}
