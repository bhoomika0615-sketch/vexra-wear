# VEXRA Streetwear — Full-stack storefront

VEXRA's dynamic storefront and admin tools use Next.js App Router, TypeScript, Prisma, local SQLite for development, and PostgreSQL for Supabase-backed deployment.

## Requirements

- Node.js 20.9+ (Node 22 LTS recommended)
- npm
- PostgreSQL 15+ with TLS for production
- Upstash Redis for production rate limiting
- Razorpay account for live/test payment processing

## Run locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the development server:

   ```bash
   npm run dev
   ```

The development command starts both local origins and opens the VEXRA storefront in your default browser:

   - HTTP: `http://localhost:3000`
   - HTTPS: `https://localhost:3443`

The root URL redirects to `/runway.html`, the backend-connected VEXRA storefront. Opening the root `index.html` from a static server also forwards to `http://localhost:3000/`.

It creates the local SQLite database at `prisma/dev.db` and generates a SQLite Prisma client automatically. Next.js generates a local self-signed HTTPS certificate; your browser may ask you to accept its warning. For a trusted certificate, install [mkcert](https://github.com/FiloSottile/mkcert#installation) and run `mkcert -install` before starting the servers. No `.env` file or PostgreSQL installation is needed for local development.

Run only one `npm run dev` process at a time. Stop both servers with `Ctrl+C` before restarting. The HTTP and HTTPS servers use separate Next.js development output directories and both origins are allowed for same-origin API checks.

To recreate the local database schema and client manually, run `npm run db:local`.

For Supabase-backed development, configure `.env` from `.env.example` and set `USE_SUPABASE=true`; the dev launcher applies the checked-in PostgreSQL migration and generates the PostgreSQL client. For deployment, configure the same server-side environment values and apply migrations:

   ```bash
   npm run db:deploy
   npm run build
   ```

Do not use the local SQLite database for production. See [docs/STORE_ADMIN_GUIDE.md](./docs/STORE_ADMIN_GUIDE.md) for Supabase Storage setup, admin capabilities, endpoint mapping, secret handling, and SEO.

## Routes

- `/` — redirects to the default VEXRA storefront at `/runway.html`
- `/runway.html` — dynamic VEXRA runway storefront connected to the public product and campaign APIs
- `/shop` — public product catalogue
- `/product/[slug]` — product detail and size selection
- `/cart` — signed-in customer's cart
- `/login`, `/register` — customer authentication
- `/account` — customer's order history
- `/admin/login` — separate administrator login
- `/admin` — protected admin dashboard for products, uploaded image galleries, sale pricing, stock, campaigns, and sales overview

## Admin account

The seed script creates/updates the `INITIAL_ADMIN_EMAIL` as `SUPER_ADMIN`. Use a unique password with at least 16 characters. Sample products are opt-in with `SEED_SAMPLE_PRODUCTS=true`. Run the seed command only in a controlled setup environment. Do not expose bootstrap credentials to the browser or commit `.env`.

## API overview

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/admin-login`
- `POST /api/auth/logout`
- `GET /api/products` (intentionally public catalogue)
- `GET /api/promotions` (published, scheduled storefront campaigns)
- `GET /api/cart` (authenticated; own cart only)
- `POST|PATCH|DELETE /api/cart/items` (authenticated; own cart only; add, set quantity, or remove a variant)
- `GET|POST /api/admin/products` (admin only)
- `PATCH /api/admin/products/[id]` (admin-only catalogue, gallery, price and stock changes)
- `POST|DELETE /api/admin/uploads` (admin-only, validated image uploads)
- `GET|POST /api/admin/promotions`, `PATCH /api/admin/promotions/[id]` (admin-only campaigns)
- `POST /api/checkout` (authenticated; Razorpay credentials required)
- `POST /api/payments/webhook` (Razorpay signature verification)

## Design system / creative tools

The storefront uses local React/CSS components, Motion for React for reduced-motion-aware reveals, and a checked color system. The original wave artwork lives in `public/atelier-wave.svg`; replace it with an exported Haikei SVG if desired.

21st.dev component retrieval uses its MCP/API key and is not configured in this workspace, so the current UI does not copy registry components. To connect it, follow the [21st.dev MCP setup guide](https://21st.dev/mcp.md) and keep the API key in VS Code's secure input flow rather than committing it. Higgsfield and Manus are optional creative tools, not app runtime dependencies. Add licensed, optimized campaign and product images from your chosen creative workflow before launch; the current hero and seeded product image URLs are placeholders.

## Before production

Read `docs/SECURITY_REVIEW.md` completely. In particular: configure Upstash, private managed PostgreSQL, TLS, daily backups and restore testing, CSP nonce hardening, Razorpay webhooks, payment timeout/refund handling, monitoring, and Gitleaks history scanning. Run:

```bash
npm run typecheck
npm test
npm run build
npm audit
```

Do not accept real payments until payment, stock reservation expiry, cancellation/refund, address validation, tax and shipping flows have been completed and tested. The included checkout is an integration foundation, not a substitute for production payment certification.
