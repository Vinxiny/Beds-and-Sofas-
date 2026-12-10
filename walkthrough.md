# Security Summary

**Reviewed Files**: 36  
**Issues Resolved**: 6

### Issues Resolved

| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Order Price & Stock Tampering | `supabase/08_incremental_fixes.sql` & `supabase/09_final_completion.sql` | 97–102, 255–428 | Earlier setup allowed anonymous direct inserts into `orders` and `order_items` (`orders_insert_pending`), meaning browser payloads could submit forged totals or permanently deduct stock before WhatsApp confirmation. | High | Fixed (SQL Migration 08 applied; Migration 09 ready to execute) | Removed open table `INSERT` policies and enforced `create_whatsapp_order(jsonb, jsonb)` (`SECURITY DEFINER`) which recalculates prices from `public.products` and transitions to temporary stock reservations (`reserved_stock`) in Migration 09. |
| Self-Promotion on Profile Creation | `supabase/08_incremental_fixes.sql` & `src/lib/adminApi.js` | 50–56, 26–37 | Any signed-in Clerk user creating their own row needed strict database enforcement so `role` could never be set to `'owner'` or `'staff'` from client code. | High | Fixed | Restricted `profiles_insert_self` RLS policy to `with check (id = public.clerk_user_id() and role = 'customer')` and locked `profiles_update_own` so users cannot modify their own `role`. |
| Ownership Transfer & Last-Owner Lockout | `supabase/09_final_completion.sql` & `src/lib/adminApi.js` | 12–137, 158–171 | `profiles_one_owner` blocked a safe two-step ownership handoff, and direct updates lacked a guard against deleting or demoting the final active store owner. | High | Needs Follow-Up (Run Migration 09 in Supabase) | Replaced single-owner unique index with trigger `profiles_protect_last_owner` and owner-only RPC `manage_ownership(text, text, text)` allowing temporary dual-owner verification while blocking deletion/demotion of the last owner. |
| Staff Inventory Write Scoping | `supabase/08_incremental_fixes.sql` & `src/lib/supabase.js` | 80–132, 322–340 | Staff with only `inventory` permission previously required direct `UPDATE` policy access on `public.products`, exposing price/publish columns. | Medium | Fixed | Restricted `products_update` RLS to `has_staff_perm('products')` and introduced `update_product_stock(uuid, int)` (`SECURITY DEFINER`) restricted to `inventory` or `products` staff. |
| Public Quotation Submission | `supabase/10_quotations_and_business_info.sql` & `src/lib/supabase.js` | 55–136, 570–609 | Public customers needed to submit furniture quotation requests without granting anonymous `SELECT` or `INSERT` table privileges on `public.quotations`. | Medium | Needs Follow-Up (Run Migration 10 in Supabase) | Kept `public.quotations` staff/owner-only under RLS and created `create_quotation(jsonb)` (`SECURITY DEFINER`) that validates inputs and looks up product price server-side. |
| Admin Session Stability & Token Sync | `src/pages/Admin.jsx` | 2623–2677 | Re-running profile/token bootstrap on Clerk background user object refreshes or language toggles risked interrupting active admin forms or clearing the Supabase JWT. | Medium | Fixed | Stabilized `AdminApp` effects on `userLoaded` and `userId` using refs (`userRef`, `getTokenRef`, `profileRef`, `langRef`) and silent refresh mode so typing and form state remain intact. |

### Safeguards Verified

| Area | File | How It's Protected |
|---|---|---|
| Public vs Private Credentials | `src/lib/config.js`, `.env.example`, `dist/` | Only public publishable keys (`VITE_CLERK_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) are referenced in frontend code. Zero `service_role` or Clerk secret keys appear in source or `dist/`. |
| Row-Level Security & Table Grants | `supabase/08_incremental_fixes.sql` | `anon` only has `SELECT` on `categories`, `products`, `product_images`, and `business_settings`. `orders`, `profiles`, `quotations`, `deliveries`, `staff_permissions`, and `activity_log` deny anonymous reads and writes at the Postgres privilege + RLS layer. |
| Storage Access Control | `supabase/06_storage_and_security.sql`, `src/lib/upload.js` | `product-images` bucket permits public read only; `INSERT`, `UPDATE`, and `DELETE` require `is_owner()` or `has_staff_perm('products')`. Client pre-validates MIME type (`JPG/PNG/WebP`) and 5 MB max file size. |
| DOM & XSS Safety | `src/`, `src/lib/seo.js` | React JSX text bindings and structured JSON-LD DOM updates via `textContent` are used throughout; zero `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `window.open` pop-ups exist in the codebase. |
| Checkout Revalidation | `src/lib/supabase.js`, `src/pages/Cart.jsx`, `src/components/CartDrawer.jsx` | Cart items are revalidated against live Supabase prices and stock immediately before order creation; price changes block submission until the customer ticks explicit confirmation. |
| PWA Cache Isolation | `vercel.json`, `vite.config.js` | Root HTML, `offline.html`, `sw.js`, and `manifest.webmanifest` use `Cache-Control: public, max-age=0, must-revalidate`; `Admin-*.js` and `clerk-*.js` are excluded from Workbox precaching so authenticated admin chunks never stale-cache across sessions. |

---

## PoC Verification

### 1. Anonymous Access Blocked on Sensitive Tables & Admin RPCs

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unauthenticated Data Read / Privilege Escalation |
| Impact | High |
| Affected File | `supabase/08_incremental_fixes.sql` |
| Test Scenario | Live HTTP requests using only the public anon key against `orders`, `profiles`, `quotations`, `deliveries`, `staff_permissions`, product price mutation, owner profile creation, and `update_product_stock` RPC. |

#### How It Was Fixed
Least-privilege PostgreSQL `GRANT` statements combined with row-level security policies ensure `anon` can read only published storefront catalog tables and public business settings, while operational tables and staff RPCs reject unauthenticated callers.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Unauthenticated `GET /rest/v1/orders`, `/profiles`, `/quotations`, `/deliveries`, `/staff_permissions` arrive with only the anon key | PostgreSQL checks table `GRANT` + RLS policies |
| 2 | `PATCH /rest/v1/products` (`price_cents: 1`) and `POST /rest/v1/profiles` (`role: 'owner'`) arrive as `anon` | Rejected with `401` (`42501: permission denied`) |
| 3 | `POST /rest/v1/rpc/update_product_stock` and `POST /storage/v1/object/product-images/poc-test.txt` arrive as `anon` | RPC rejected `401` (`42501`); Storage rejected `400/403` (`AccessDenied`) |

#### Observed Live Output
- `GET /rest/v1/categories` -> `200` (4 categories returned)
- `GET /rest/v1/products` -> `200` (published products returned)
- `GET /rest/v1/business_settings` -> `200` (`Beds & Sofas Spain`, `34693477440`)
- `GET /rest/v1/orders` -> `401` (`42501`)
- `GET /rest/v1/profiles` -> `401` (`42501`)
- `GET /rest/v1/quotations` -> `401` (`42501`)
- `GET /rest/v1/deliveries` -> `401` (`42501`)
- `GET /rest/v1/staff_permissions` -> `401` (`42501`)
- `PATCH /rest/v1/products` -> `401` (`42501`)
- `POST /rest/v1/profiles` (`role: 'owner'`) -> `401` (`42501`)
- `POST /rest/v1/rpc/update_product_stock` -> `401` (`42501`)
- `POST /storage/v1/object/product-images/poc-test.txt` -> `400` (`AccessDenied`)

#### Conclusion
**Fix Verified** — Anonymous storefront visitors can read only public catalog/business info and cannot read customer/order PII, alter prices/stock, escalate roles, or upload storage files.

---

### 2. Server-Verified WhatsApp Order Creation & Cart Tampering Prevention

#### Summary
| Field | Value |
|---|---|
| Issue Type | Client-Side Price / Total Manipulation |
| Impact | High |
| Affected File | `src/lib/supabase.js:441-485`, `supabase/08_incremental_fixes.sql:135-285`, `supabase/09_final_completion.sql:255-428` |
| Test Scenario | `POST /rest/v1/rpc/create_whatsapp_order` with empty cart and inspection of client payload construction (`cleanItems` omits price/total). |

#### How It Was Fixed
`createVerifiedOrder` sends only product UUIDs, quantities, and variant selections (`color`, `size`) to `create_whatsapp_order`. Prices are queried directly from `public.products` inside Postgres with `FOR UPDATE` row locking.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `src/lib/supabase.js:444` strips everything from cart items except `id`, `qty`, `color`, `size` | Client price/total never sent to RPC |
| 2 | Live test `POST /rest/v1/rpc/create_whatsapp_order` with `p_items: []` hits Postgres RPC | RPC validates array and returns `400` (`P0001: Empty cart`) without creating an order |
| 3 | For valid items, Postgres locks `public.products` rows (`FOR UPDATE`), verifies `is_published` & `!is_archived` & available stock, and computes `line_total_cents = v_prod.price_cents * v_qty` | Authoritative server total persisted and returned |

#### Conclusion
**Fix Verified** — Browser tampering cannot lower order prices or submit empty/invalid cart payloads (and installing `supabase/09_final_completion.sql` upgrades stock handling from immediate deduction to timed reservations).

---

### 3. Production Bundle Secret Scan & Unsafe DOM Sink Check

#### Summary
| Field | Value |
|---|---|
| Issue Type | Secret Key Exposure & Unsafe HTML Rendering |
| Impact | High |
| Affected File | `dist/`, `src/`, `public/` |
| Test Scenario | Build production bundle (`npm run build`) and scan `dist/` for private keys (`sk_live_`, `sk_test_`, `sbp_`, `SERVICE_ROLE_KEY`) and scan `src/` + `public/` for `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `window.open`, `window.alert`. |

#### How It Was Fixed
All secrets remain outside the Vite bundle; metadata/JSON-LD scripts inject via `el.textContent = JSON.stringify(...)` rather than raw HTML interpolation, and WhatsApp/Maps navigation uses `<a target="_blank" rel="noopener noreferrer">`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `vite build` produces `dist/` assets | Build succeeds cleanly (`compile_applet` exit 0) |
| 2 | Secret pattern scan runs across `dist/` | `NO_SECRETS_FOUND` |
| 3 | DOM sink scan runs across `src/` and `public/` | `CLEAN_DOM_SINKS` |

#### Conclusion
**Fix Verified** — Zero secret credentials or unsafe DOM sinks are present in source or compiled production artifacts.
