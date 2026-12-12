# Storefront and admin operations

This file is the working map of the site's user flows, admin capabilities, APIs, and backend configuration.

## Architecture

- The storefront and admin UI use the Next.js App Router under `src/app`.
- Prisma is the only database access layer. The default local development mode uses `prisma/dev.db` (SQLite); production uses the PostgreSQL schema in `prisma/schema.prisma`.
- Set `USE_SUPABASE=true` to make the paired dev servers run Prisma migrations and use the Supabase PostgreSQL database. The default remains local SQLite.
- Product and campaign files are sent to `/api/admin/uploads`. Supabase Storage uses server-side `SUPABASE_SERVICE_ROLE_KEY`; the browser never receives that key. In development only, missing Supabase Storage settings use the ignored `public/uploads/` folder.
- Admin routes check the database session role on the server, require same-origin writes, return no-store auth responses, and apply per-admin rate limits. Production rate limiting requires Upstash.

## Store and admin capabilities

| Area | Admin action | Backend / public result |
| --- | --- | --- |
| Product creation | Add name, slug, copy, category, price, optional original price, sizes/stock, and up to 8 uploaded images; save a draft or publish | `POST /api/admin/products`; published products require an image and a size variant |
| Product management | Change price, original sale price, visibility, featured status, image gallery and existing size stock | `PATCH /api/admin/products/[id]`; stock cannot go below reserved units, and a size/SKU is not deleted |
| Campaigns / ads | Upload one image, set title/copy, same-site destination, optional schedule, then publish or unpublish | `POST|PATCH /api/admin/promotions`; active campaigns appear on the VEXRA runway and `GET /api/promotions` |
| Sales overview | View total paid sales and the latest 10 orders, with customer name, date, status, and total | Server-rendered `/admin`; only paid/in-progress/shipped/delivered order totals count as sales |
| Session | Sign out of the admin | `POST /api/auth/logout` |

Uploaded images are limited to JPEG, PNG, or WebP, 5 MB each, and checked by file signature rather than browser-supplied MIME type. Image URLs and alt text are saved with the product or campaign. Campaign destinations must be local site paths, not external redirect URLs.

The admin currently provides a read-only recent-orders view. It does not expose order fulfillment, refund, or payment-status mutation controls. Product text and size labels are fixed after creation; admins can update price, sale price, image gallery, publish/featured flags, and stock on existing sizes.

## User-facing routes and actions

- `/` — redirects to the connected VEXRA storefront at `/runway.html`.
- `/shop` — category/new/sale filters; product cards lead to `/product/[slug]`.
- `/product/[slug]` — product gallery, sale pricing, size availability, and add-to-cart action.
- `/cart` — quantity changes/removal use `/api/cart/items`; checkout uses `/api/checkout`.
- `/login`, `/register`, `/account` — customer auth and order history.
- `/runway.html` — default VEXRA runway; its same-origin catalog, campaign, and cart controls use `/api/products`, `/api/promotions`, and `/api/cart/items`.
- `/admin/login` and `/admin` — separate admin authentication and protected control room.

Relevant API surface:

- Public reads: `GET /api/products`, `GET /api/promotions`.
- Customer auth/cart: `/api/auth/*`, `GET /api/cart`, `/api/cart/items`.
- Admin products: `GET|POST /api/admin/products`, `PATCH /api/admin/products/[id]`.
- Admin media: `POST|DELETE /api/admin/uploads`.
- Admin campaigns: `GET|POST /api/admin/promotions`, `PATCH /api/admin/promotions/[id]`.
- Payment processing: `/api/checkout`, `/api/payments/webhook`.

## Supabase setup

1. Create a Supabase project and a **public-read** Storage bucket named `product-images`. Do not grant anonymous upload or delete access; all writes go through the authenticated server API.
2. Copy `.env.example` to `.env`. `.env` is ignored by Git; keep the real values there locally or in the deployment secret manager. Set:
   - `USE_SUPABASE=true`
   - `DATABASE_URL` to the Supabase **session pooler** connection string (URL-encode special characters in the password).
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_STORAGE_BUCKET=product-images`.
   - `APP_URL` and `SITE_URL` to the actual HTTPS storefront origin (API writes use `APP_URL` for same-origin checks).
3. Keep `SUPABASE_SERVICE_ROLE_KEY`, database credentials, Upstash tokens, and Razorpay secrets server-side. Never rename them with a `NEXT_PUBLIC_` prefix, paste them into source code, or commit `.env`.
4. On an empty Supabase database, `npm run dev` with `USE_SUPABASE=true` applies the checked-in PostgreSQL migration before starting. The same migration is used by `npm run db:deploy` in deployment.
5. To create the first administrator, set `INITIAL_ADMIN_EMAIL` and a unique `INITIAL_ADMIN_PASSWORD` (at least 16 characters) in `.env`, then run `npm run db:seed`. Sample products are **not** created unless `SEED_SAMPLE_PRODUCTS=true`.
6. Configure Upstash for production rate limits. Configure Razorpay server-side values only when enabling payments.

The initial PostgreSQL migration assumes a new/empty Supabase schema. Do not apply it to a database that already contains these tables without first reconciling its migration history.

## Secrets and SEO

- `.gitignore` excludes `.env`, `.env.*`, and uploaded local development images; `.env.example` is the only environment template tracked.
- Supabase and payment secrets are read only in server modules. Supabase Storage is accessed with server-to-server REST calls; no Supabase browser client or public service key is bundled.
- The site has per-page metadata, canonical URLs, Open Graph/Twitter cards, product JSON-LD, `/robots.txt`, and a product-aware `/sitemap.xml`. Admin pages are marked `noindex`.
- Set `SITE_URL` to the canonical production origin; local URLs should not be used for production SEO.

## Validation checklist

Run `npm run dev` to start the connected storefront and open it automatically in your default browser at `http://localhost:3000/`. The root route redirects to `/runway.html`. For an actual Supabase smoke test, configure the ignored `.env`, use `USE_SUPABASE=true`, sign in as an admin, upload an image, publish a product/campaign, and confirm the public listing and image load. No Supabase project credentials are stored in this repository.
