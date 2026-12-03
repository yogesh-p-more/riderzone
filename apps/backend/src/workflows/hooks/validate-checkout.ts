import { completeCartWorkflow } from "@medusajs/medusa/core-flows"
import { MedusaError } from "@medusajs/framework/utils"
import { addressProblems, EMAIL_PATTERN } from "../../lib/checkout-rules"

/**
 * Last check before a cart becomes an order. The storefront validates too, but
 * this runs on the backend, so a hand-crafted API request can't place an order
 * with an unusable email, phone number or address.
 */
completeCartWorkflow.hooks.validate(async ({ cart }) => {
  const problems: string[] = []
  if (!EMAIL_PATTERN.test(cart.email ?? "")) {
    problems.push("Enter a valid email address.")
  }
  problems.push(...addressProblems(cart.shipping_address, "Delivery address"))
  if (cart.billing_address) {
    problems.push(...addressProblems(cart.billing_address, "Billing address"))
  }
  if (problems.length) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, problems.join(" "))
  }
})
