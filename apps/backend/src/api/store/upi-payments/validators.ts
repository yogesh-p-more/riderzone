import { z } from "@medusajs/framework/zod"
import { EMAIL_PATTERN, UTR_PATTERN } from "../../../lib/checkout-rules"

export const SubmitUpiReferenceSchema = z
  .object({
    email: z.string().trim().max(254).regex(EMAIL_PATTERN, "Enter a valid email address."),
    utr: z
      .string()
      .trim()
      .regex(UTR_PATTERN, "The UPI transaction ID (UTR) is the 12-digit number in your UPI app."),
  })
  .strict()

export type SubmitUpiReferenceBody = z.infer<typeof SubmitUpiReferenceSchema>
