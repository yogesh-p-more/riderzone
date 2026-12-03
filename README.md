# RiderZone: Luxury Fashion Store

A full-stack luxury clothing store:
- **Medusa 2.23** for commerce: catalogue, variants, inventory, cart, orders, payments and the admin dashboard.
- **Next.js (App Router)** for the storefront, styled with Bootstrap 5 + SCSS.
- **PostgreSQL** (hosted on Neon) for persistence.

- Architecture and design decisions: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- Prerequisites, third-party accounts and environment variables: [docs/SETUP.md](docs/SETUP.md)

## Layout

```
apps/backend      Medusa API + Admin   (@riderzone/backend)
apps/storefront   Next.js storefront   (@riderzone/storefront)
docs/             Architecture and setup guides
```

## First-time setup

```bash
npm install                                   # from the repo root (npm workspaces)
# 1. Put your Neon connection string in apps/backend/.env  ->  DATABASE_URL=...
npm run db:migrate                            # creates tables + RiderZone India store setup
npm run admin:create -- -e you@example.com --invite   # prints an invite link; set your password in the browser
npm run backend:seed                          # sample catalogue: 21 products, 246 variants (safe to re-run)
npm run backend:dev                           # API on :9000, Admin at http://localhost:9000/app
cp apps/storefront/.env.template apps/storefront/.env.local   # add the pk_ key
npm run storefront:dev                        # storefront at http://localhost:8000
# or run both together: npm run dev
```

`db:migrate` prints the storefront **publishable key** (`pk_…`). You can also find it later under Admin → Settings → Publishable API Keys.

## Build phases

| # | Phase | Status |
|---|---|---|
| 1 | Project setup and architecture | ✅ |
| 2 | Medusa backend + database connection | ✅ |
| 3 | Categories, products and variants (seed + admin). See [docs/CATALOGUE.md](docs/CATALOGUE.md) | ✅ |
| 4 | Next.js luxury storefront | ✅ |
| 5 | Product detail and image gallery | ✅ |
| 6 | Cart and checkout | ✅ |
| 7 | Verified UPI payments: direct UPI ✅, Razorpay ⏳ (needs API keys) | 🟡 |
| 8 | Order management and email notifications | ⏳ |
| 9 | Contact form and enquiry management | ⏳ |
| 10 | Testing, optimisation and deployment | ⏳ |

## Payment safety
- Orders are marked **Paid** only after server-side verification: a Razorpay signature check plus an API lookup, or the owner capturing a direct-UPI payment in Medusa Admin after confirming it in their bank or UPI app.
- UPI PINs, OTPs and bank credentials are never collected.

## Confirming a direct-UPI payment (owner)
1. Customers pay to the UPI ID on their order page and may submit the 12-digit transaction ID (UTR). It appears on the order in Admin under **Metadata → upi_reference**.
2. Check that the amount arrived in your bank or UPI app. The order number (e.g. RZ00012) is in the payment note, and matches order **#12** in Admin.
3. In Medusa Admin → Orders → the order → Payment, press **Capture**. Only this marks the order **Paid**.
4. If the money never arrives, cancel the order in Admin. The customer then sees **Cancelled**.

## Employees (restricted admin access)
Staff log in to the normal Medusa Admin; each sees only the products you assign.

- **Create:** Admin → **Employees** → **Create employee**. Enter their name, email, role and permissions. You'll get an invite link to send them; they set their own password, so you never see it.
- **Assign products:** on the employee's page, tick whole categories (includes their products, plus any added later) and/or individual products. Press **Save changes**; it applies immediately.
- **Permissions** (only for assigned products): Edit products, Manage inventory, View orders (only their products' lines, read-only), Change prices. Viewing assigned products is always allowed.
- **Always owner-only:** creating or deleting products, customers, price lists, promotions, settings, users and employees.
- **Disable / delete:** a disabled employee can't log in and is signed out at once. Delete removes their login entirely. "Password reset link" helps them if they forget their password.
- **Owners:** any admin user **without** an employee record has full access, including anyone invited under Settings → Users. Use the Employees page for restricted staff.
- **How it's enforced:** `apps/backend/src/api/employee-guard.ts` checks every Admin API request on the server, so hidden menu links or typed-in URLs can't bypass it.
