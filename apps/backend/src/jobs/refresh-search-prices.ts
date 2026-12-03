import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"

/**
 * Price lists (sales) emit no events, and a sale starting or ending on its
 * scheduled date changes prices silently. The product search index stores
 * min/max/on-sale prices for the storefront's price filter and price sort, so
 * refresh it in place every hour. Product, variant and stock changes are
 * already synced immediately by events.
 */
export default async function refreshSearchPrices(container: MedusaContainer) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const searchModule = container.resolve(Modules.SEARCH)

  try {
    await searchModule.reindex({ index: "product", strategy: "in_place" })
  } catch (error) {
    logger.warn(
      `[Search] Hourly price refresh failed: ${(error as Error).message}`
    )
  }
}

export const config = {
  name: "refresh-search-prices",
  schedule: "15 * * * *",
}
