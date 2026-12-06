# Beds & Sofas Spain — Store + Admin (v2)

Premium furniture store with WhatsApp checkout, stock control, and Clerk Google admin.

## Features

**Customer store (PWA)**
- Warm oak / linen furniture design
- Search, categories, multi-angle product images
- Stock remaining + Out of stock
- Cart → checkout with **name, phone, address** → WhatsApp
- EN / ES language toggle
- Install CTA (banner, not popup) — works where the browser supports PWA
- Hero video slot: place `public/hero-sofa.mp4` (portrait ~26s)

**Admin (`/admin`) — separate dark UI**
- Clerk Google one-tap login
- Search products
- Mark out of stock / restock
- Unlimited products, colours, multi images

## Quick start

```bash
cp .env.example .env
# paste Clerk publishable key into .env

npm install
npm run dev
```

- Store: http://localhost:3000  
- Admin: http://localhost:3000/admin  

See **ADMIN-SETUP.md** for Clerk.

## Video
Put your portrait sofa video here:

```
public/hero-sofa.mp4
```

## WhatsApp
Orders → **+34 693 47 74 40** (`src/lib/store.jsx`)

## Deploy (Vercel)
1. Push to GitHub  
2. Import on Vercel  
3. Build: `npm run build` · Output: `dist`  
4. Add `VITE_CLERK_PUBLISHABLE_KEY` in Vercel env  
5. Add domain in Clerk Dashboard  
