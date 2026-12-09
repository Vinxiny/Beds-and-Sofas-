import { useMemo, useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { useStore } from '../lib/store'
import { DEFAULT_CATEGORIES } from '../lib/products'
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
  const [params, setParams] = useSearchParams()
  const [sort, setSort] = useState('newest')
  const [onlyAvailable, setOnlyAvailable] = useState(false)
  const [onlyFeatured, setOnlyFeatured] = useState(false)
  const [onlyDiscount, setOnlyDiscount] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)

  useEffect(() => {
    setCategory(params.get('cat') || 'all')
  }, [params, setCategory])

  const selectCategory = (slug) => {
    setCategory(slug)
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

  const filtered = useMemo(() => {
    let list = [...products]
    if (category && category !== 'all') {
      list = list.filter((p) => p.category === category)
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

    return list
  }, [products, category, search, sort, onlyAvailable, onlyFeatured, onlyDiscount])

  const activeFilterCount =
    (category !== 'all' ? 1 : 0) +
    (onlyAvailable ? 1 : 0) +
    (onlyFeatured ? 1 : 0) +
    (onlyDiscount ? 1 : 0) +
    (sort !== 'newest' ? 1 : 0)

  const clearFilters = () => {
    selectCategory('all')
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
          <h1 className="font-display text-3xl font-semibold text-oak-900">
            {lang === 'es' ? 'Tienda' : 'Shop'}
          </h1>
          <p className="text-sm text-oak-500 mt-1 tabular-nums">
            {loading
              ? lang === 'es'
                ? 'Cargando catálogo…'
                : 'Loading catalogue…'
              : `${filtered.length} ${lang === 'es' ? 'productos' : 'products'}`}
          </p>
        </div>

        <button
          type="button"
          className="sm:hidden btn-secondary text-sm self-start"
          onClick={() => setFiltersOpen((v) => !v)}
        >
          <SlidersHorizontal className="w-4 h-4" />
          {lang === 'es' ? 'Filtros' : 'Filters'}
          {activeFilterCount > 0 && (
            <span className="text-xs font-semibold tabular-nums">({activeFilterCount})</span>
          )}
        </button>
      </div>

      {/* Always-visible search bar + collapsible mobile filters */}
      <div className="plate p-3.5 sm:p-4 mb-6 space-y-3">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-oak-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              lang === 'es'
                ? 'Buscar camas, sofás, colchones, medidas, color…'
                : 'Search beds, sofas, mattresses, size, colour…'
            }
            className="input pl-10 pr-10"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label={lang === 'es' ? 'Borrar búsqueda' : 'Clear search'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-oak-400 hover:text-oak-700"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className={`space-y-3 ${filtersOpen ? 'block' : 'hidden sm:block'}`}>
          <div className="flex flex-wrap gap-2">
            {catOptions.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => selectCategory(c.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold min-h-[38px] border transition-colors whitespace-nowrap ${
                  category === c.id
                    ? 'bg-oak-800 text-white border-oak-800'
                    : 'bg-white text-oak-700 border-oak-200 hover:bg-oak-50'
                }`}
              >
                {lang === 'es' ? c.name_es : c.name_en}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-x-4 gap-y-2 items-center pt-1 border-t border-oak-100">
            <select
              className="input py-2 text-sm w-auto min-h-[40px]"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label={lang === 'es' ? 'Ordenar por' : 'Sort by'}
            >
              <option value="newest">{lang === 'es' ? 'Más recientes' : 'Newest'}</option>
              <option value="price-asc">{lang === 'es' ? 'Precio: menor a mayor' : 'Price: low to high'}</option>
              <option value="price-desc">{lang === 'es' ? 'Precio: mayor a menor' : 'Price: high to low'}</option>
            </select>

            <label className="flex items-center gap-2 text-xs font-medium text-oak-700 min-h-[36px] cursor-pointer">
              <input type="checkbox" checked={onlyAvailable} onChange={(e) => setOnlyAvailable(e.target.checked)} />
              {lang === 'es' ? 'En stock' : 'In stock'}
            </label>

            <label className="flex items-center gap-2 text-xs font-medium text-oak-700 min-h-[36px] cursor-pointer">
              <input type="checkbox" checked={onlyFeatured} onChange={(e) => setOnlyFeatured(e.target.checked)} />
              {lang === 'es' ? 'Destacados' : 'Featured'}
            </label>

            <label className="flex items-center gap-2 text-xs font-medium text-oak-700 min-h-[36px] cursor-pointer">
              <input type="checkbox" checked={onlyDiscount} onChange={(e) => setOnlyDiscount(e.target.checked)} />
              {lang === 'es' ? 'Con descuento' : 'On sale'}
            </label>

            {(activeFilterCount > 0 || search) && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-medium text-oak-600 hover:text-oak-900 underline underline-offset-2 ml-auto"
              >
                {lang === 'es' ? 'Limpiar filtros' : 'Clear all'}
              </button>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="plate aspect-[3/4] animate-pulse bg-oak-50" />
          ))}
        </div>
      ) : loadError ? (
        <div className="plate p-8 text-center space-y-3">
          <p className="text-red-700 font-medium text-sm">{loadError}</p>
          <p className="text-xs text-oak-500">
            {lang === 'es'
              ? 'Ejecuta la migración SQL pendiente en Supabase para habilitar el catálogo.'
              : 'Run the pending SQL migration in Supabase to enable the catalogue.'}
          </p>
        </div>
      ) : products.length === 0 ? (
        <div className="plate p-10 text-center space-y-4">
          <p className="font-display text-2xl font-semibold text-oak-900">
            {lang === 'es' ? 'Catálogo vacío' : 'Empty catalogue'}
          </p>
          <p className="text-sm text-oak-600 max-w-md mx-auto">
            {lang === 'es'
              ? 'Todavía no hay piezas publicadas. Añade tus productos desde el panel de administración.'
              : 'No published pieces yet. Add your products from the admin dashboard.'}
          </p>
          <Link to="/admin" className="btn-primary inline-flex">
            {lang === 'es' ? 'Abrir administración' : 'Open admin'}
          </Link>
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
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  )
}
