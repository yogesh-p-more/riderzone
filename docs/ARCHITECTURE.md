# Architecture

## 1. System overview

```
                       ┌─────────────────────────────────────────┐
  Customer browser ───▶│  storefront/  (Next.js App Router, SSR) │
                       │  Bootstrap 5 + SCSS, Lucide icons       │
                       │  @medusajs/js-sdk (publishable key)     │
                       └──────────────┬──────────────────────────┘
                                      │ HTTPS  /store/*  (+ custom /store/enquiries)
                                      ▼
  Store owner ───────▶ ┌─────────────────────────────────────────┐
  (Medusa Admin /app)  │  backend/  (Medusa 2.x, Node, TS)       │
                       │  ─ Commerce modules: product, pricing,   │
                       │    inventory, cart, order, payment,     │
                       │    customer, region, fulfillment …      │
                       │  ─ Custom module: enquiry               │
                       │  ─ Payment providers: razorpay,         │
                       │    upi-direct (manual verification)     │
                       │  ─ Notification provider: resend        │
                       │  ─ Workflows, subscribers, admin UI     │
                       └───┬──────────────┬──────────────┬───────┘
                           │              │              │
                     PostgreSQL     Redis (prod:     External services
                     (all data)     events, locks,   ─ Razorpay (UPI gateway + webhooks)
                                    workflows)       ─ Resend (transactional email)
                                                     ─ S3 / Cloudflare R2 (product images)
```

**Why this split**
- **Medusa owns all commerce state.** Products, variants (size × colour), prices, stock, carts, orders and payments live in PostgreSQL through Medusa modules. The storefront has no product data hardcoded in it.
- **The storefront is mostly server-rendered.** Product listing and detail pages render on the server for SEO and speed. Cart and checkout use server actions plus an httpOnly cart-id cookie, so the cart survives refreshes and navigation, and no secret ever reaches the browser.
- **Secrets stay in the backend.** Razorpay secret, Resend key, owner email and S3 keys exist only in `apps/backend/.env`. The storefront holds only public values: backend URL, publishable API key, Razorpay *key id*.

## 2. Folder structure

The project uses the layout `create-medusa-app` 2.23 generates: an npm-workspaces + Turborepo monorepo with the backend and storefront under `apps/`. Folders marked ✱ are ones we add.

```
luxury-fashion-ecommerce-platform/
├── README.md
├── AGENTS.md / CLAUDE.md         # Medusa's conventions for this repo (from the template)
├── package.json                  # workspaces + scripts (dev, build, db:migrate …)
├── turbo.json, eslint.config.ts
├── docs/
│   ├── ARCHITECTURE.md
│   └── SETUP.md                  # accounts, env vars, local prerequisites
│
├── apps/backend/                 # Medusa application, package @riderzone/backend
│   ├── medusa-config.ts          # modules, providers, CORS, secrets wiring
│   ├── .env.template
│   └── src/
│       ├── admin/                # Admin dashboard extensions
│       │   ├── routes/enquiries/ ✱  # "Enquiries" page in Medusa Admin
│       │   └── widgets/          ✱  # e.g. UPI verification widget on order page
│       ├── api/
│       │   ├── store/enquiries/  ✱  # POST contact form (validated, rate-limited)
│       │   └── admin/enquiries/  ✱  # list / update status of enquiries
│       ├── modules/
│       │   ├── enquiry/          ✱  # data model + service for contact submissions
│       │   ├── razorpay/         ✱  # payment provider (UPI via Razorpay, verified)
│       │   ├── upi-direct/       ✱  # payment provider (QR to owner VPA, manual verify)
│       │   └── resend/           ✱  # notification provider (email)
│       ├── workflows/            ✱  # create-enquiry, notify-order, etc.
│       ├── subscribers/          ✱  # order.placed, payment.captured, enquiry.created …
│       ├── jobs/                 ✱  # flag stale unpaid UPI orders
│       ├── links/                   # module links if needed
│       ├── migration-scripts/
│       │   └── initial-data-seed.ts # store, India region (INR, GST-inclusive), shipping (runs once on db:migrate)
│       └── scripts/seed-catalogue.ts ✱ # categories, sizes, colours, sample catalogue (Phase 3)
│
└── apps/storefront/              # Next.js App Router, package @riderzone/storefront (Phase 4)
    ├── .env.template
    ├── public/
    └── src/
        ├── app/
        │   ├── page.tsx                      # homepage
        │   ├── shop/[category]/page.tsx      # t-shirts, shirts, pants, shorts …
        │   ├── products/[handle]/page.tsx    # product detail
        │   ├── search/page.tsx
        │   ├── cart/page.tsx
        │   ├── checkout/page.tsx
        │   ├── order/[id]/page.tsx           # confirmation + payment status
        │   ├── wishlist/page.tsx
        │   ├── contact/page.tsx
        │   ├── sitemap.ts, robots.ts
        │   └── layout.tsx
        ├── components/   # Button, ProductCard, SwatchPicker, SizePicker, QtyStepper, Gallery …
        ├── sections/     # homepage sections: Hero, ShopByCategory, BrandStory, Newsletter …
        ├── services/     # typed wrappers around the Medusa SDK (products, cart, checkout, orders)
        ├── hooks/        # useWishlist, useRecentlyViewed, useVariantSelection
        ├── lib/          # sdk client, money formatting, cookies, validation
        └── styles/       # _tokens.scss (brand), Bootstrap overrides, components
```

## 3. Product model (how sizes and colours work)

| Medusa concept | Used for |
|---|---|
| **Product category** (nested) | T-Shirts, Shirts, Pants, Shorts, plus any subcategories created in Admin |
| **Collection** | Featured collections, for example "The Linen Edit" or "Autumn/Winter" |
| **Product option** (global) | `Size` (XS–XXL) and `Colour`, shared across products. Each product links the subset of values it uses |
| **Product variant** | One per Size × Colour, each with its own SKU, price and inventory item |
| **Price list** (sale) | Discounted prices. The store API returns `calculated_amount` (sale) and `original_amount` (strike-through) |
| **Price preference** | INR and the India region are **tax-inclusive** (GST included in the shown price) |
| **Inventory item + stock location** | Stock per variant. Adding a sold-out variant to the cart is rejected by Medusa |
| **Product images + variant images** | Gallery. Colour-specific photos are assigned to that colour's variants, and each variant shows general images plus its own |
| **Product metadata** | `fabric`, `care`, `specifications`, `swatches` (colour → hex), `size_guide` (`tops`/`bottoms`) |
| **Product tags** | `bestseller`, `trending`, `new`, which drive the homepage rails |
| **Search index** (`src/search/product.ts`) | Full-text search with category / size / colour facets for listing filters |

Everything in this table is editable in Medusa Admin, so you never need code changes for routine catalogue work. See [CATALOGUE.md](CATALOGUE.md) for the owner's guide.

## 4. Payment design (Phase 7)

The requirement is: **never mark an order paid unless the payment has been independently verified.** We ship two payment providers. Both follow that rule.

### A. Razorpay (recommended, automatic verification)
- Razorpay Checkout offers UPI (intent, collect, QR) as well as cards and netbanking.
- Flow: the backend creates a Razorpay Order for the cart total. The browser opens Razorpay Checkout. On success, the backend verifies the `razorpay_signature` with HMAC-SHA256 using the **server-side secret**, then fetches the payment from the Razorpay API to confirm its status and amount. Only after that does it authorize or capture.
- A signed **webhook** (`/hooks/payment/razorpay_razorpay`) is the backup if the customer closes the tab after paying.
- **Important:** money collected by Razorpay settles to the **bank account linked to your Razorpay merchant account**, not to `8108466415@ybl`. Use the same bank account that VPA is attached to if you want the funds in one place.

### B. Direct UPI to 8108466415@ybl (manual verification)
- After the order is placed, the confirmation page shows:
  - the UPI ID with a copy button
  - a QR code encoding `upi://pay?pa=8108466415@ybl&pn=<Store>&am=<amount>&cu=INR&tn=<ORDER-REF>`
  - an "Open UPI app" deep link on mobile
  - step-by-step instructions and the order reference.
- The order is created with payment **authorized but not captured**. It is shown to the customer as **"Pending verification"**.
- You confirm receipt in your bank or PhonePe app by matching the amount and the order reference in the note. Then you click **Capture payment** in Medusa Admin. Only that action changes it to **Paid** and triggers the "payment confirmed" email.
- Screenshots and "I have paid" clicks never change the status.
- Caveats:
  - `@ybl` is a PhonePe *personal* VPA. Some UPI apps limit or warn on prefilled-amount payments to personal VPAs, and personal accounts have transaction caps.
  - A **PhonePe Business / merchant VPA** is more reliable for a store, and the swap is only a change to `UPI_PAYEE_VPA`.

No UPI PIN, OTP or bank credential is ever requested, transmitted or stored. Those are entered only inside the customer's UPI app or the Razorpay sheet.

### Status shown to customers
| Storefront label | Medusa state |
|---|---|
| **Pending** | order placed, payment `not_paid`/`awaiting`, or direct-UPI `authorized` (awaiting your verification) |
| **Processing** | Razorpay payment `authorized`/`requires_action` (verified with Razorpay, capture in progress) |
| **Paid** | payment `captured` |
| **Failed** | Razorpay reported failure or verification failed. No order is created and the cart is kept for retry |
| **Cancelled** | order or payment `canceled` |

## 5. Email notifications (Phase 8)
- Email goes through **Resend**, behind Medusa's Notification module as a custom provider. All HTML templates live server-side.
- `OWNER_NOTIFICATION_EMAIL` (yogesh03625@gmail.com) is read only from backend env.

| Event (subscriber) | Owner email | Customer email |
|---|---|---|
| `order.placed` | New order with full details | Order confirmation, payment *pending* or *paid* as true |
| `payment.captured` | — | Payment confirmed (only after verification) |
| `order.fulfillment_created`, `shipment.created`, `order.canceled` | — | Status updates |
| `enquiry.created` | New enquiry | Optional acknowledgement |

## 6. Contact / enquiries (Phase 9)
- A custom `enquiry` module stores name, email, phone, subject, message, status (`new`/`replied`/`closed`), IP hash and timestamps.
- `POST /store/enquiries` does the following:
  - validates input with a zod schema on the server
  - rejects submissions where the honeypot field is filled
  - rate-limits per IP
  - dedupes identical submissions within 10 minutes
  - optionally verifies Cloudflare Turnstile.
- An admin page under **Enquiries** in Medusa Admin lists submissions with `mailto:`, `tel:` and WhatsApp links so you can contact customers directly.

## 7. Dependencies

Kept deliberately small. Medusa already bundles zod, express-style routing, the DI container, the workflow engine and the admin dashboard.

**Backend** (generated by `create-medusa-app` 2.23.x, plus):
- `resend` for the email API client
- `razorpay` (optional). Signature checks use Node's built-in `crypto`, and the REST calls can use `fetch`, so we may skip this package.
- `qrcode` for server-side QR generation for direct-UPI (PNG/SVG data URL)

**Storefront:**
- `next` 16, `react` 19, `typescript`
- `@medusajs/js-sdk`, `@medusajs/types`
- `bootstrap` 5.3 (SCSS source and the JS bundle only for offcanvas/modal/collapse), `sass`
- `lucide-react` for icons

No UI kit, state library or carousel library is planned. Gallery zoom, sliders and the lightbox are small custom components.

## 8. Deployment target (Phase 10)
| Piece | Suggested host |
|---|---|
| Backend + Admin | Railway / Render / a VPS (Node 22+), with Redis |
| PostgreSQL | Managed: Neon, Supabase, Railway, or AWS RDS |
| Storefront | Vercel (or the same VPS) |
| Images | Cloudflare R2 or AWS S3 + CDN, via Medusa's S3 file provider |
| Email | Resend with a verified sending domain |
