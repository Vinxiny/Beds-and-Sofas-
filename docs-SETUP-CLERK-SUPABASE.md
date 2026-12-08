# Setup guide — Clerk + Supabase (you click, no secrets in chat)

## A. Supabase
1. https://supabase.com → New project → Free → region near Spain  
2. Save database password offline  
3. **Settings → API**
   - Project URL → `VITE_SUPABASE_URL`
   - `anon` `public` key → `VITE_SUPABASE_ANON_KEY`
4. **SQL Editor** → New query → paste & run in order:
   1. `supabase/schema.sql`
   2. `supabase/rls.sql`
   3. (optional) `supabase/seed.sql`
5. **Authentication → Third-party auth** (or Docs: Clerk + Supabase)
   - Add Clerk as JWT provider when guided in next step

## B. Clerk
1. https://dashboard.clerk.com → Create application `Beds Sofas`  
2. Enable **Email** + **Google**  
3. Enable **Organizations** (one org = the business)  
4. **API Keys**
   - Publishable → `VITE_CLERK_PUBLISHABLE_KEY`
   - Secret → `CLERK_SECRET_KEY` (server only; not in Vite frontend)

## C. Connect Clerk → Supabase
Official: https://clerk.com/docs/integrations/databases/supabase

Typical steps:
1. Clerk Dashboard → **Integrations** / Supabase (or JWT templates)
2. Create JWT template for Supabase if required by current Clerk UI
3. Supabase → Authentication → **Third Party** / JWT → add Clerk issuer domain  
4. Same Clerk instance for storefront + admin

Result: `auth.jwt()` / `sub` in Supabase = Clerk user id.

## D. Your local `.env` (never commit)
```
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

Optional later (server functions only):
```
CLERK_SECRET_KEY=sk_test_...
SUPABASE_SERVICE_ROLE_KEY=eyJ...   # never in browser
```

## E. Bootstrap the single owner
After first owner signs in with the official business email:
1. In Supabase Table Editor → `profiles`
2. Insert or update row:
   - `id` = that user’s Clerk id (`user_...`)
   - `role` = `owner`
   - `email` = owner email  
Or run a one-time SQL with that id (you paste id only into SQL Editor yourself).

## F. What you paste back here (safe)
Only:
- “Supabase ready — region: …”
- “Clerk ready — Organizations: yes/no”
- “SQL schema applied”
- Publishable/anon values **only if you insist** — prefer you put them in `.env` yourself

Never paste `sk_` or `service_role`.
