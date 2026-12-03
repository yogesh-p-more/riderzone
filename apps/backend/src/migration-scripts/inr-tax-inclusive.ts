import { MedusaContainer } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { updatePricePreferencesWorkflow } from "@medusajs/medusa/core-flows"

/**
 * Indian retail prices are GST-inclusive (the price on the tag is what the
 * customer pays). The India region is already tax-inclusive, but variant prices
 * are resolved through the INR currency preference, which defaults to exclusive.
 * This makes the INR preference tax-inclusive as well. Runs once on db:migrate.
 */
export default async function inrTaxInclusive({
  container,
}: {
  container: MedusaContainer
}) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)

  await updatePricePreferencesWorkflow(container).run({
    input: {
      selector: { attribute: "currency_code", value: "inr" },
      update: { is_tax_inclusive: true },
    },
  })

  logger.info("[RiderZone] INR prices set to GST-inclusive.")
}
