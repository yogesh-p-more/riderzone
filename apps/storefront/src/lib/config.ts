/** Public configuration. Nothing secret lives in the storefront. */
export const config = {
  backendUrl: process.env.MEDUSA_BACKEND_URL || "http://localhost:9000",
  publishableKey: process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || "",
  baseUrl: process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:8000",
  countryCode: process.env.NEXT_PUBLIC_DEFAULT_REGION || "in",
  instagramUrl: process.env.NEXT_PUBLIC_INSTAGRAM_URL || "",
  storeName: "RiderZone",
  currency: "inr",
} as const

/** How long catalogue pages may be served from cache before refetching (seconds). */
export const CATALOGUE_REVALIDATE = 120
