import { MedusaContainer } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { updateRegionsWorkflow } from "@medusajs/medusa/core-flows"

import { UPI_DIRECT_PROVIDER_ID } from "../lib/upi-payment"

/**
 * Offers direct UPI (pp_upi-direct_upi) at checkout in the India region,
 * replacing the template's "system default" manual provider. Razorpay is added
 * the same way once its keys are configured. Runs once on db:migrate.
 */
export default async function enableUpiDirect({
  container,
}: {
  container: MedusaContainer
}) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  const { data: regions } = await query.graph({
    entity: "region",
    fields: ["id", "name"],
    filters: { currency_code: "inr" },
  })

  for (const region of regions) {
    await updateRegionsWorkflow(container).run({
      input: {
        selector: { id: region.id },
        update: { payment_providers: [UPI_DIRECT_PROVIDER_ID] },
      },
    })
    logger.info(`[RiderZone] Direct UPI enabled in region ${region.name}.`)
  }
}
