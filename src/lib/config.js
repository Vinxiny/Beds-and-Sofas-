// Public browser configuration only — never place secret or service-role keys here.
const DEFAULT_CLERK_PUBLISHABLE_KEY =
  'pk_test_bmF0dXJhbC1rcmlsbC02NTA0LmNsZXJrLmFjY291bnRzLmRldiQ'

const DEFAULT_SUPABASE_URL = 'https://zdwohuncvjukhjecourq.supabase.co'

const DEFAULT_SUPABASE_ANON_KEY =
  'sb_publishable_p7-BTr2i95-OiOGyRL91Mg_bPqomXLG'

export const IS_PROD = import.meta.env.PROD

export const CLERK_PUBLISHABLE_KEY =
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || DEFAULT_CLERK_PUBLISHABLE_KEY

export const IS_DEV_CLERK_KEY = Boolean(
  CLERK_PUBLISHABLE_KEY && CLERK_PUBLISHABLE_KEY.startsWith('pk_test_')
)

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL

export const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY

export const WHATSAPP_NUMBER = '34693477440'

export const DEFAULT_BUSINESS = {
  business_name: 'Beds & Sofas Spain',
  whatsapp_number: WHATSAPP_NUMBER,
  email: '',
  address_line: 'C. Maestro Torralba, Local 3 & 9 · C.C. Zeniamar',
  city: 'La Zenia, Alicante',
  postal_code: '03189',
  country: 'ES',
  currency: 'EUR',
  default_locale: 'es',
  logo_url: '/logo-store.png',
  description_es: 'Showroom familiar de camas, colchones y sofás en La Zenia, Alicante.',
  description_en: 'Family showroom for beds, mattresses and sofas in La Zenia, Alicante.',
  opening_hours_es: 'Lun–Sáb · 10:00 – 19:00',
  opening_hours_en: 'Mon–Sat · 10:00 – 19:00',
  instagram_url: '',
  facebook_url: '',
  maps_url: 'https://maps.google.com/?q=Centro+Comercial+Zeniamar+La+Zenia+Alicante',
  reservation_minutes: 120,
}
