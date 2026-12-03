import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import {
  customerPaymentStatus,
  loadOrderForUpi,
  upiPayment,
} from "../lib/upi-payment"

export type SubmitUpiReferenceInput = {
  order_id: string
  email: string
  utr: string
}

/**
 * Checks the request belongs to the order (email must match) and that the
 * order is still awaiting a direct-UPI payment.
 */
const validateUpiReferenceStep = createStep(
  "validate-upi-reference",
  async (input: SubmitUpiReferenceInput, { container }) => {
    const order = await loadOrderForUpi(container, input.order_id)
    // Same message for "no order" and "wrong email" so order IDs can't be probed.
    if (
      !order ||
      (order.email ?? "").toLowerCase() !== input.email.trim().toLowerCase()
    ) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        "We couldn't find an order with that number and email."
      )
    }
    if (!upiPayment(order)) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "This order wasn't paid by direct UPI."
      )
    }
    const status = customerPaymentStatus(order)
    if (status === "paid" || status === "cancelled") {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        status === "paid"
          ? "This order's payment is already confirmed."
          : "This order has been cancelled."
      )
    }
    return new StepResponse({ metadata: order.metadata ?? {} })
  }
)

/** Stores the customer-reported UTR so the owner can match it in their bank app. */
const saveUpiReferenceStep = createStep(
  "save-upi-reference",
  async (
    input: { order_id: string; utr: string; previous: Record<string, unknown> },
    { container }
  ) => {
    const orderModule = container.resolve(Modules.ORDER)
    await orderModule.updateOrders(input.order_id, {
      metadata: {
        ...input.previous,
        upi_reference: input.utr,
        upi_reference_submitted_at: new Date().toISOString(),
      },
    })
    return new StepResponse(undefined, {
      order_id: input.order_id,
      previous: input.previous,
    })
  },
  async (compensation, { container }) => {
    if (!compensation) {
      return
    }
    const orderModule = container.resolve(Modules.ORDER)
    await orderModule.updateOrders(compensation.order_id, {
      metadata: compensation.previous,
    })
  }
)

/**
 * The customer tells us the UPI transaction reference (UTR) of their transfer.
 * This moves the order to "Processing" for the customer. It does NOT mark it
 * paid: the owner still confirms the money arrived and captures in Admin.
 */
export const submitUpiReferenceWorkflow = createWorkflow(
  "submit-upi-reference",
  (input: SubmitUpiReferenceInput) => {
    const { metadata } = validateUpiReferenceStep(input)
    saveUpiReferenceStep({
      order_id: input.order_id,
      utr: input.utr,
      previous: metadata,
    })
    return new WorkflowResponse({ order_id: input.order_id })
  }
)
