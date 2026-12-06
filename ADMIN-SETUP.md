# Admin — Clerk Google login (one time)

## 1. Create Clerk app
1. Go to https://dashboard.clerk.com
2. Create application (e.g. "Beds Sofas Admin")
3. Enable **Google** under Social connections
4. Copy the **Publishable key** (starts with `pk_test_` or `pk_live_`)

## 2. Local setup
Create `.env` in project root:

```
VITE_CLERK_PUBLISHABLE_KEY=pk_test_your_key_here
```

```bash
npm install
npm run dev
```

Open http://localhost:3000/admin → Continue with Google

## 3. Limit to one (or few) Gmails
Clerk Dashboard → **User & Authentication** → **Restrictions**  
Or allowlist specific emails under **Users**.

You can sign in first to test, then remove yourself and only allow the client’s Gmail.

## 4. Vercel
Project → Settings → Environment Variables  
Add `VITE_CLERK_PUBLISHABLE_KEY`  
Redeploy.

Also add your Vercel domain in Clerk → **Domains**.

## Admin features
- Search products (after physical or online sales)
- Mark **Out of stock** in one tap
- Edit stock number
- Add / edit products with multiple image URLs
- Completely separate dark UI from customer store
