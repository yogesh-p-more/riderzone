import { loadEnv, defineConfig, MedusaError } from "@medusajs/framework/utils"
import { dellaAdminTheme } from "./admin-theme"

loadEnv(process.env.NODE_ENV || "development", process.cwd())

const isProduction = process.env.NODE_ENV === "production"

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `Missing required environment variable ${name}. See apps/backend/.env.template.`,
    )
  }
  return value
}

if (isProduction) {
  for (const key of ["JWT_SECRET", "COOKIE_SECRET"]) {
    if ((process.env[key] ?? "").length < 32) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `${key} must be at least 32 characters in production.`,
      )
    }
  }
}

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: requireEnv("DATABASE_URL"),
    // Hosted Postgres (Neon/Supabase) requires TLS. Certificates are verified
    // unless DATABASE_SSL_INSECURE=true (only for providers with private CAs).
    databaseDriverOptions: /localhost|127\.0\.0\.1/.test(
      process.env.DATABASE_URL ?? "",
    )
      ? {}
      : {
          connection: {
            ssl: {
              rejectUnauthorized: process.env.DATABASE_SSL_INSECURE !== "true",
            },
          },
        },
    redisUrl: process.env.REDIS_URL,
    http: {
      storeCors: requireEnv("STORE_CORS"),
      adminCors: requireEnv("ADMIN_CORS"),
      authCors: requireEnv("AUTH_CORS"),
      jwtSecret: process.env.JWT_SECRET || "supersecret",
      cookieSecret: process.env.COOKIE_SECRET || "supersecret",
      // Login methods per account type. Staff (owner and employees) are
      // Medusa admin users; customers sign in on the storefront.
      authMethodsPerActor: {
        user: ["emailpass"],
        customer: ["emailpass"],
      },
    },
  },
  admin: {
    backendUrl: process.env.MEDUSA_BACKEND_URL || "http://localhost:9000",
    // Della brand theme (colours, fonts, logo). See admin-theme/index.ts.
    // Medusa merges this into its own Vite config, so return only additions:
    // repeating its plugins loads React twice and the admin renders blank.
    vite: () => ({
      plugins: [dellaAdminTheme()],
    }),
  },
  modules: [
    // Employees: restricted admin users (product/category access + permissions).
    { resolve: "./src/modules/employee" },
    {
      resolve: "@medusajs/medusa/payment",
      options: {
        providers: [
          {
            // Direct transfer to the store's UPI ID; marked Paid only when the
            // owner captures it in Admin. Provider id: pp_upi-direct_upi
            resolve: "./src/modules/upi-direct",
            id: "upi",
            options: {
              vpa: requireEnv("UPI_PAYEE_VPA"),
              payeeName: process.env.UPI_PAYEE_NAME || "RiderZone",
            },
          },
        ],
      },
    },
  ],
})
