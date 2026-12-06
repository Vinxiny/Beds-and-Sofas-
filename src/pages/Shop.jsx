import { useMemo } from 'react'
import { useStore } from '../lib/store'
import { CATEGORIES } from '../lib/products'
import { t } from '../lib/i18n'
import ProductCard from '../components/ProductCard'
import { Search } from 'lucide-react'

export default function Shop() {
  const { products, loading, loadError, lang, search, setSearch, category, setCategory } = useStore()

  const filtered = useMemo(() => {
    let list = products
    if (category !== 'all') list = list.filter((p) => p.category === category)
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter((p) => {
        const blob = [
          p.name, p.nameEs, p.description, p.descriptionEs,
          p.category, p.materials, p.sku,
          ...(p.colors || []), ...(p.sizes || []),
        ].filter(Boolean).join(' ').toLowerCase()
        return blob.includes(q)
      })
    }
    return list
  }, [products, category, search])

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <h1 className="font-display text-4xl font-semibold text-oak-900 mb-8">
        {t(lang, 'shop')}
      </h1>

      <div className="relative mb-6 max-w-md">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-oak-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t(lang, 'search')}
          className="input-field !pl-11"
        />
      </div>

      <div className="flex flex-wrap gap-2 mb-10">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            onClick={() => setCategory(c.id)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              category === c.id
                ? 'bg-oak-800 text-linen-50'
                : 'bg-white text-oak-600 border border-oak-700/10 hover:border-oak-700/25'
            }`}
          >
            {lang === 'es' ? c.labelEs : c.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-oak-500 text-center py-24">…</p>
      ) : loadError ? (
        <p className="text-red-600 text-center py-24">{loadError}</p>
      ) : filtered.length === 0 ? (
        <p className="text-oak-500 text-center py-24">{t(lang, 'noResults')}</p>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-7">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  )
}
