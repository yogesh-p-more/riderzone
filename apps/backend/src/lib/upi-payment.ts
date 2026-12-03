import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

export const UPI_DIRECT_PROVIDER_ID = "pp_upi-direct_upi"

/** The five customer-facing states from the brief. */
export type CustomerPaymentStatus =
  | "pending"
  | "processing"
  | "paid"
  | "failed"
  | "cancelled"

export const ORDER_FIELDS = [
  "id",
  "display_id",
  "email",
  "status",
  "total",
  "currency_code",
  "metadata",
  "payment_collections.id",
  "payment_collections.status",
  "payment_collections.payments.id",
  "payment_collections.payments.provider_id",
  "payment_collections.payments.captured_at",
  "payment_collections.payments.canceled_at",
  "payment_collections.payments.data",
]

export type OrderForUpi = {
  id: string
  display_id: number
  email: string | null
  status: string
  total: unknown
  currency_code: string
  metadata: Record<string, unknown> | null
  payment_collections?: {
    id: string
    status: string
    payments?: {
      id: string
      provider_id: string
      captured_at: unknown
      canceled_at: unknown
      data: Record<string, unknown> | null
    }[]
  }[]
}

export function orderNumber(displayId: number): string {
  return `RZ${String(displayId).padStart(5, "0")}`
}

export async function loadOrderForUpi(
  container: MedusaContainer,
  orderId: string
): Promise<OrderForUpi | undefined> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "order",
    fields: ORDER_FIELDS,
    filters: { id: orderId },
  })
  return data[0] as unknown as OrderForUpi | undefined
}

export function upiPayment(order: OrderForUpi) {
  return order.payment_collections
    ?.flatMap((pc) => pc.payments ?? [])
    .find((p) => p.provider_id === UPI_DIRECT_PROVIDER_ID)
}

/**
 * Derived only from what Medusa has recorded. "paid" requires a capture, which
 * for direct UPI happens only when the owner confirms the money in Admin.
 */
export function customerPaymentStatus(order: OrderForUpi): CustomerPaymentStatus {
  const payment = upiPayment(order)
  if (order.status === "canceled" || payment?.canceled_at) {
    return "cancelled"
  }
  if (payment?.captured_at) {
    return "paid"
  }
  if (order.payment_collections?.some((pc) => pc.status === "failed")) {
    return "failed"
  }
  if (typeof order.metadata?.upi_reference === "string") {
    return "processing"
  }
  return "pending"
}
