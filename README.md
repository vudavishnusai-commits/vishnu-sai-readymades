# Vishnu Sai Readymades — Luxury 3D Clothing Store Website

Catalog-first luxury fashion storefront for **Vishnu Sai Readymades**, Ongole, Andhra Pradesh, India.
Designed for mobile-first product discovery, WhatsApp enquiries, phone calls, and physical showroom visits — **no online payments, shipping, delivery, or checkout.**

## Quick Start
```bash
npm install
npm run dev
```
Open http://localhost:3000

## Security & Environment Variables
Copy `.env.example` to `.env.local` (never commit `.env.local`) and configure:
- `ADMIN_EMAIL` — Admin sign-in email (required when initializing a fresh database)
- `ADMIN_PASSWORD` — Strong admin password (min 10 characters; never hardcoded in source)
- `SESSION_SECRET` — Cryptographically random 32+ character string for HMAC session tokens
- `NEXT_PUBLIC_SITE_URL` — Public site URL for SEO sitemap & OpenGraph
- `GEMINI_API_KEY` *(optional, server-side only)* — Enables Gemini phrasing & vision matching
- `AI_DAILY_BUDGET_CALLS` *(optional, default `200`)* — Global daily cap on external AI API calls

> Never place private API keys or credentials inside `NEXT_PUBLIC_*` or client components.
> Update store address, opening hours, contact number, WhatsApp number, and Google Maps embed URL in **Admin → Store Settings**.
