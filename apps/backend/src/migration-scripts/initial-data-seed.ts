import { MedusaContainer } from "@medusajs/framework"
import {
  ContainerRegistrationKeys,
  ModuleRegistrationName,
  Modules,
} from "@medusajs/framework/utils"
import {
  createApiKeysWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createStockLocationsWorkflow,
  createStoresWorkflow,
  createTaxRegionsWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
} from "@medusajs/medusa/core-flows"
import { DEFAULT_REGION_STORE_POLICIES } from "../lib/region-store-policies"

/**
 * One-time store foundation for RiderZone, run automatically by `medusa db:migrate`.
 *
 * Creates: sales channel, publishable API key, store (INR), India region with
 * tax-inclusive prices, tax region, warehouse, shipping zone and two shipping options.
 *
 * The catalogue (categories, products, variants) is created separately by
 * `src/scripts/seed-catalogue.ts`. Everything here is editable later in Medusa Admin.
 */

const COUNTRY = "in"
const CURRENCY = "inr"
const FREE_SHIPPING_THRESHOLD = 2999

export default async function initialDataSeed({
  container,
}: {
  container: MedusaContainer
}) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const fulfillmentModuleService = container.resolve(
    ModuleRegistrationName.FULFILLMENT,
  )

  logger.info("[RiderZone] Seeding sales channel and publishable key...")
  const {
    result: [salesChannel],
  } = await createSalesChannelsWorkflow(container).run({
    input: {
      salesChannelsData: [
        { name: "RiderZone Online Store", description: "Web storefront" },
      ],
    },
  })

  const {
    result: [publishableApiKey],
  } = await createApiKeysWorkflow(container).run({
    input: {
      api_keys: [
        { title: "RiderZone Storefront", type: "publishable", created_by: "" },
      ],
    },
  })

  await linkSalesChannelsToApiKeyWorkflow(container).run({
    input: { id: publishableApiKey.id, add: [salesChannel.id] },
  })

  await createStoresWorkflow(container).run({
    input: {
      stores: [
        {
          name: "RiderZone",
          supported_currencies: [{ currency_code: CURRENCY, is_default: true }],
          default_sales_channel_id: salesChannel.id,
        },
      ],
    },
  })

  logger.info("[RiderZone] Seeding India region (INR, GST-inclusive prices)...")
  const {
    result: [region],
  } = await createRegionsWorkflow(container).run({
    input: {
      regions: [
        {
          name: "India",
          currency_code: CURRENCY,
          countries: [COUNTRY],
          is_tax_inclusive: true,
          // Razorpay and direct-UPI providers are attached in Phase 7.
          payment_providers: ["pp_system_default"],
          metadata: {
            ...DEFAULT_REGION_STORE_POLICIES,
            return_window_days: 7,
            shipping_rate: 149,
            free_shipping_threshold: FREE_SHIPPING_THRESHOLD,
            handling_days_min: 1,
            handling_days_max: 2,
            transit_days_min: 3,
            transit_days_max: 7,
          },
        },
      ],
    },
  })

  // GST rates depend on item value and HSN code; set them in
  // Admin -> Settings -> Tax Regions -> India. Prices are entered GST-inclusive.
  await createTaxRegionsWorkflow(container).run({
    input: [{ country_code: COUNTRY, provider_id: "tp_system" }],
  })

  logger.info("[RiderZone] Seeding warehouse and shipping...")
  const {
    result: [stockLocation],
  } = await createStockLocationsWorkflow(container).run({
    input: {
      locations: [
        {
          name: "RiderZone Warehouse",
          address: { city: "Mumbai", country_code: "IN", address_1: "" },
        },
      ],
    },
  })

  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
    [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" },
  })

  // The default shipping profile is created by a core migration script.
  const {
    data: [shippingProfile],
  } = await query.graph({ entity: "shipping_profile", fields: ["id"] })

  const fulfillmentSet = await fulfillmentModuleService.createFulfillmentSets({
    name: "India delivery",
    type: "shipping",
    service_zones: [
      {
        name: "India",
        geo_zones: [{ country_code: COUNTRY, type: "country" }],
      },
    ],
  })

  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
    [Modules.FULFILLMENT]: { fulfillment_set_id: fulfillmentSet.id },
  })

  const storeRules = [
    { attribute: "enabled_in_store", value: "true", operator: "eq" as const },
    { attribute: "is_return", value: "false", operator: "eq" as const },
  ]

  await createShippingOptionsWorkflow(container).run({
    input: [
      {
        name: "Standard Delivery",
        price_type: "flat",
        provider_id: "manual_manual",
        service_zone_id: fulfillmentSet.service_zones[0].id,
        shipping_profile_id: shippingProfile.id,
        type: {
          label: "Standard",
          description: "Delivered in 3-7 business days.",
          code: "standard",
        },
        prices: [
          { currency_code: CURRENCY, amount: 149 },
          { region_id: region.id, amount: 149 },
          {
            region_id: region.id,
            amount: 0,
            rules: [
              {
                attribute: "item_total",
                operator: "gte",
                value: FREE_SHIPPING_THRESHOLD,
              },
            ],
          },
        ],
        rules: storeRules,
      },
      {
        name: "Express Delivery",
        price_type: "flat",
        provider_id: "manual_manual",
        service_zone_id: fulfillmentSet.service_zones[0].id,
        shipping_profile_id: shippingProfile.id,
        type: {
          label: "Express",
          description: "Delivered in 1-3 business days.",
          code: "express",
        },
        prices: [
          { currency_code: CURRENCY, amount: 349 },
          { region_id: region.id, amount: 349 },
        ],
        rules: storeRules,
      },
    ],
  })

  await linkSalesChannelsToStockLocationWorkflow(container).run({
    input: { id: stockLocation.id, add: [salesChannel.id] },
  })

  logger.info(
    `[RiderZone] Store foundation ready. Publishable key: ${publishableApiKey.token}`,
  )
}
