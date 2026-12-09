export const DEFAULT_CATEGORIES = [
  { slug: 'camas', name_es: 'Camas', name_en: 'Beds', sort_order: 1 },
  { slug: 'colchones', name_es: 'Colchones', name_en: 'Mattresses', sort_order: 2 },
  { slug: 'sofas', name_es: 'Sofás', name_en: 'Sofas', sort_order: 3 },
  { slug: 'muebles', name_es: 'Muebles', name_en: 'Furniture', sort_order: 4 },
]

export function formatPrice(amount) {
  const num = Number(amount || 0)
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(num)
}

export function isOutOfStock(p) {
  return !p || !p.stock || p.stock < 1
}
