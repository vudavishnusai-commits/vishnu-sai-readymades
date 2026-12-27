# Vercel + Supabase Migration Guide — Vishnu Sai Readymades

> **Status:** Prepared SQL schema, hardened RLS policies, zero-dependency server-only Supabase helper ([supabase-admin.ts](file:///d:/vishnu%20sai%20readymade%203d/src/lib/supabase-admin.ts)), and catalogue export ([seed_from_sqlite.sql](file:///d:/vishnu%20sai%20readymade%203d/supabase/seed_from_sqlite.sql)) are ready in this repository. **Runtime database is currently local SQLite (`data/store.db`) and local uploads (`public/uploads/`).** Cloud integration is NOT yet live — complete the steps below with your Supabase credentials before deploying to Vercel.

## Why This Migration Is Required for Vercel
Vercel Serverless Functions have an ephemeral, read-only filesystem. Any products, edits, enquiries, or uploaded images saved to `data/store.db` or `public/uploads/` on Vercel will fail (`EROFS`) or disappear on redeployment.

## Architecture
- **Hosting:** Vercel (Next.js App Router)
- **Database:** Supabase PostgreSQL (Row Level Security enforced)
- **Image Storage:** Supabase Storage bucket `product-images` (public read, admin-only write, 5 MB max, JPG/PNG/WebP/AVIF)
- **Server-Only Helper:** `src/lib/supabase-admin.ts` (never imported in client bundles; reads `NEXT_PUBLIC_SUPABASE_URL` + server-only `SUPABASE_SERVICE_ROLE_KEY`)

## Step 1: Create Supabase Project & Run SQL Migrations
1. Create a new project at https://supabase.com.
2. Open **SQL Editor** and run in order:
   1. `supabase/schema.sql`
   2. `supabase/migrations/001_enable_rls_and_least_privilege.sql`
   3. `supabase/seed_from_sqlite.sql` *(generated via `node scripts/export-sqlite-to-supabase.mjs` — contains all 12 categories, 16 products, 2 banners, 3 offers, 3 testimonials, and store settings; excludes admin accounts and password hashes)*
   4. `supabase/tests/rls_verification.sql` *(non-destructive, rolls back automatically — confirms anon/User A/User B/Admin isolation)*
3. In **Supabase → Storage**, verify the `product-images` bucket exists and upload the 14 optimized JPGs from `public/images/` (update image URLs if hosting directly from Supabase Storage).

## Step 2: Configure Environment Variables in Vercel & Local `.env.local`
Never commit `.env.local` to Git. Add these in **Vercel → Project → Settings → Environment Variables**:
- `NEXT_PUBLIC_SITE_URL` — your live domain (e.g., `https://vishnusaireadymades.com`)
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase Project URL (`https://<ref>.supabase.co`)
- `SUPABASE_SERVICE_ROLE_KEY` — Server-side ONLY (**never** prefix with `NEXT_PUBLIC_`)
- `ADMIN_EMAIL` — your real admin sign-in email
- `ADMIN_PASSWORD` — strong 12+ character unique password (also rotate any previously seeded local password!)
- `SESSION_SECRET` — random 64-character hex string (`openssl rand -hex 32`)
- `GEMINI_API_KEY` *(optional, server-side only)*
- `AI_DAILY_BUDGET_CALLS` *(optional, default `200`)*

## Step 3: Wire Runtime Switch & Verify Redeployment Persistence
Once live credentials are configured in `.env.local` and Vercel:
1. Switch `src/lib/db.ts` reads/writes and `src/app/api/upload/route.ts` to call `supabaseRest` and `uploadToSupabaseStorage` from `src/lib/supabase-admin.ts`.
2. Deploy to Vercel (`vercel --prod` or push to linked Git repo).
3. Test adding a test product + uploading an image in `/admin`, trigger a Vercel **redeploy**, confirm the product and image persist, then delete the test product.

## Step 4: Replace Store Contact Placeholders
Before publishing, update these exact fields in **Admin → Store Settings**:
1. Exact Ongole street address (`address_line1`), area/complex (`address_line2`), and nearby `landmark`
2. Opening and closing hours (`opening_hours`)
3. Store contact phone number (`phone_display` and `phone_raw`)
4. Store WhatsApp number with country code (`whatsapp_raw`, e.g., `91XXXXXXXXXX`)
5. Store email (`email`)
6. Google Maps embed URL (`maps_embed_url`) and directions link (`maps_directions_url`)

## Required Security Action
- Rotate the previously seeded local admin password immediately via **Admin → Security / Password** (or `POST /api/admin/password`) before publishing.
