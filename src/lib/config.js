// Public browser keys only. Prefer Vercel env; fallbacks for local.
export const CLERK_PUBLISHABLE_KEY =
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY ||
  'pk_test_bmF0dXJhbC1rcmlsbC02NTA0LmNsZXJrLmFjY291bnRzLmRldiQ'

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ||
  'https://zdwohuncvjukhjecourq.supabase.co'

export const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_p7-BTr2i95-OiOGyRL91Mg_bPqomXLG'

export const WHATSAPP_NUMBER = '34693477440'

// Only this email can auto-bootstrap as owner (set in Vercel for production)
export const ALLOWED_OWNER_EMAIL =
  import.meta.env.VITE_ALLOWED_OWNER_EMAIL || ''
