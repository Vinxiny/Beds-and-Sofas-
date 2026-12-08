// Intentionally empty — live products come from Supabase.
// Never fall back to demo products when the catalogue is empty.
export const SEED_PRODUCTS = []

export const CATEGORIES = [
  { id: 'all', label: 'All', labelEs: 'Todo' },
  { id: 'beds', label: 'Beds', labelEs: 'Camas', slug: 'camas' },
  { id: 'mattresses', label: 'Mattresses', labelEs: 'Colchones', slug: 'colchones' },
  { id: 'sofas', label: 'Sofas', labelEs: 'Sofás', slug: 'sofas' },
  { id: 'furniture', label: 'Furniture', labelEs: 'Muebles', slug: 'muebles' },
]

export function formatPrice(amount) {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function isOutOfStock(p) {
  return !p || !p.stock || p.stock < 1
}
