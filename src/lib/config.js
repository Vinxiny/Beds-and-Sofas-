// Public browser configuration only — never place secret or service-role keys here.
const DEV_FALLBACK_CLERK_KEY =
  'pk_test_bmF0dXJhbC1rcmlsbC02NTA0LmNsZXJrLmFjY291bnRzLmRldiQ'

export const IS_PROD = import.meta.env.PROD

export const CLERK_PUBLISHABLE_KEY =
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY ||
  (IS_PROD ? '' : DEV_FALLBACK_CLERK_KEY)

export const IS_DEV_CLERK_KEY = Boolean(
  CLERK_PUBLISHABLE_KEY && CLERK_PUBLISHABLE_KEY.startsWith('pk_test_')
)

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ||
  'https://zdwohuncvjukhjecourq.supabase.co'

export const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_p7-BTr2i95-OiOGyRL91Mg_bPqomXLG'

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
}
