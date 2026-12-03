import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { submitUpiReferenceWorkflow } from "../../../../../workflows/submit-upi-reference"
import type { SubmitUpiReferenceBody } from "../../validators"

/**
 * POST /store/upi-payments/:order_id/reference  { email, utr }
 *
 * Lets the customer tell the store their UPI transaction reference. The body
 * is validated by the middleware in src/api/middlewares.ts.
 */
export async function POST(
  req: MedusaRequest<SubmitUpiReferenceBody>,
  res: MedusaResponse
) {
  await submitUpiReferenceWorkflow(req.scope).run({
    input: {
      order_id: req.params.order_id,
      email: req.validatedBody.email,
      utr: req.validatedBody.utr,
    },
  })
  res.json({ success: true })
}
