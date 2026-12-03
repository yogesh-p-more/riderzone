import "server-only"
import Medusa from "@medusajs/js-sdk"
import { config } from "./config"

if (!config.publishableKey) {
  throw new Error(
    "NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY is not set. Copy apps/storefront/.env.template to .env.local."
  )
}

/** Server-side Medusa client. Catalogue reads happen on the server for SEO and speed. */
export const sdk = new Medusa({
  baseUrl: config.backendUrl,
  publishableKey: config.publishableKey,
  debug: false,
})
