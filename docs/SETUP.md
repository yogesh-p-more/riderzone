# Setup: prerequisites, accounts and environment variables

## 1. Local prerequisites

| Tool | Version | Status on this machine |
|---|---|---|
| Node.js | ≥ 22.22 (Medusa 2.23 requirement) | ✅ v24.14.0 |
| npm | ≥ 10 | ✅ 11.9.0 |
| Git | any | ✅ |
| PostgreSQL | 15+ | Hosted (Neon or Supabase), nothing to install |
| Redis | 7 | Not needed for development. Required in production (Phase 10) |

### Hosted PostgreSQL. Neon is recommended.
1. Sign up at <https://neon.tech> (free tier) and create a project named `riderzone`.
   - Postgres version 16 or 17.
   - Region **AWS Asia Pacific (Mumbai / Singapore)**, closest to your customers.
2. In **Connect**, choose database `neondb` and **turn off "Connection pooling"**. You want the *direct* connection string. Medusa is a long-running server and its migrations don't work through the pooler.
3. Copy the string. It looks like `postgresql://neondb_owner:xxxx@ep-xxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require`.
4. Paste it as `DATABASE_URL=` in `apps/backend/.env`.

Neon's free tier pauses the database after about 5 minutes of inactivity. The first request afterwards takes a second or two longer. That's fine for development; use a paid plan in production.

**Supabase alternative:** go to Project Settings → Database → Connection string → **Session pooler** (port 5432, *not* the transaction pooler on 6543). If you get a certificate error, add `DATABASE_SSL_INSECURE=true`.

## 2. Third-party accounts

| Service | Needed for | When | Notes |
|---|---|---|---|
| **Razorpay** | Verified UPI / card payments | Phase 7 | KYC with PAN, bank account and business details. Test mode works immediately, live mode needs activation. Settlements go to the bank account you register. Get `Key ID`, `Key Secret` and a webhook secret. |
| **Resend** | Transactional email | Phase 8 | Free tier ≈ 3,000 emails per month. **Verify a sending domain** (DNS records). Until you do, Resend only delivers to your own account email, so customer emails won't go out. |
| **Domain name** | Storefront URL + email sending domain | Phase 8–10 | Example: `yourbrand.in`. |
| **Cloudflare R2 or AWS S3** | Product image storage + CDN | Phase 10 (local disk is used in development) | R2 has no egress fees. |
| **Cloudflare Turnstile** (optional) | Contact form bot protection | Phase 9 | Free. The honeypot + rate limit work without it. |
| **Hosting** (Railway/Render + Vercel) | Deployment | Phase 10 | |
| **PhonePe Business** (optional) | Merchant VPA for direct-UPI | Any time | More reliable than a personal `@ybl` VPA for collecting store payments. |

## 3. Environment variables

### `apps/backend/.env`. Server only, never commit.
| Variable | Example | Purpose |
|---|---|---|
| `DATABASE_URL` | `postgres://medusa:medusa@localhost:5432/luxury_store` | PostgreSQL connection |
| `REDIS_URL` | `redis://localhost:6379` | Event bus, locking, workflow engine (production) |
| `JWT_SECRET` | 64 random chars | Auth tokens |
| `COOKIE_SECRET` | 64 random chars | Session cookies |
| `STORE_CORS` | `http://localhost:8000` | Storefront origin(s) |
| `ADMIN_CORS` | `http://localhost:9000` | Admin origin |
| `AUTH_CORS` | `http://localhost:8000,http://localhost:9000` | Auth origins |
| `MEDUSA_BACKEND_URL` | `http://localhost:9000` | Absolute URLs (files, emails) |
| `STOREFRONT_URL` | `http://localhost:8000` | Links inside emails |
| `RAZORPAY_KEY_ID` | `rzp_test_…` | Razorpay |
| `RAZORPAY_KEY_SECRET` | `…` | Razorpay. **Secret.** |
| `RAZORPAY_WEBHOOK_SECRET` | `…` | Webhook signature check. **Secret.** |
| `UPI_PAYEE_VPA` | `8108466415@ybl` | Direct-UPI destination |
| `UPI_PAYEE_NAME` | `Maison <Brand>` | Name shown in UPI apps |
| `RESEND_API_KEY` | `re_…` | Email. **Secret.** |
| `EMAIL_FROM` | `Brand <orders@yourbrand.in>` | Sender (must be on the verified domain) |
| `OWNER_NOTIFICATION_EMAIL` | `yogesh03625@gmail.com` | Where new-order and enquiry alerts go |
| `TURNSTILE_SECRET_KEY` | *(optional)* | Contact-form bot check |
| `S3_FILE_URL`, `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | *(production)* | Image storage |

### `apps/storefront/.env.local`. Every value is safe to be public.
| Variable | Example | Purpose |
|---|---|---|
| `MEDUSA_BACKEND_URL` | `http://localhost:9000` | Server-side SDK base URL |
| `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` | `pk_…` | Created in Admin → Settings → Publishable API Keys |
| `NEXT_PUBLIC_BASE_URL` | `http://localhost:8000` | Canonical URLs, sitemap, Open Graph |
| `NEXT_PUBLIC_DEFAULT_REGION` | `in` | India / INR |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | `rzp_test_…` | Key **id** only. The secret never goes here. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | *(optional)* | Contact-form widget |

Templates: [apps/backend/.env.template](../apps/backend/.env.template). The storefront template arrives in Phase 4.
