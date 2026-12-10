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
export const LANDLINE_NUMBER = '+34 966 773 250'
export const VERIFIED_MAPS_URL = 'https://maps.app.goo.gl/p3MQthJxxh91QdzA8'
export const VERIFIED_DIRECTIONS_URL =
  'https://www.google.com/maps/dir/?api=1&destination=Beds+%26+Sofas+Spain,+C.+Maestro+Torralba,+Local+3+%26+9,+Centro+Comercial+Zeniamar,+03189+La+Zenia,+Alicante,+Spain'
export const VERIFIED_MAPS_EMBED_URL =
  'https://maps.google.com/maps?q=Beds+%26+Sofas+Spain,+C.+Maestro+Torralba,+Local+3+%26+9,+Centro+Comercial+Zeniamar,+03189+La+Zenia,+Alicante,+Spain&t=&z=16&ie=UTF8&iwloc=&output=embed'

export const DEFAULT_BUSINESS = {
  business_name: 'Beds & Sofas Spain',
  whatsapp_number: WHATSAPP_NUMBER,
  phone: LANDLINE_NUMBER,
  email: '',
  address_line: 'C. Maestro Torralba, Local 3 & 9 · Centro Comercial Zeniamar',
  city: 'La Zenia, Orihuela Costa, Alicante',
  postal_code: '03189',
  country: 'ES',
  currency: 'EUR',
  default_locale: 'es',
  logo_url: '/logo-store.png',
  description_es:
    'Showroom de camas, colchones, canapés, cabeceros y sofás a medida en La Zenia, Alicante. Entrega y montaje local.',
  description_en:
    'Showroom for beds, mattresses, storage bases, headboards and made-to-order sofas in La Zenia, Alicante. Local delivery and assembly.',
  opening_hours_es: 'Lun–Vie 09:00 – 18:00 · Sáb 10:00 – 14:00 · Dom Cerrado',
  opening_hours_en: 'Mon–Fri 09:00 – 18:00 · Sat 10:00 – 14:00 · Sun Closed',
  instagram_url: '',
  facebook_url: '',
  maps_url: VERIFIED_MAPS_URL,
  directions_url: VERIFIED_DIRECTIONS_URL,
  reservation_minutes: 120,
}
