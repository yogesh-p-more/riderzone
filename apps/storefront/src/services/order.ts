import "server-only"
import type { HttpTypes } from "@medusajs/types"
import { sdk } from "@/lib/sdk"

export type PaymentStatus = "pending" | "processing" | "paid" | "failed" | "cancelled"

export type UpiPayment = {
  order_number: string
  status: PaymentStatus
  amount: number
  currency_code: string
  vpa: string
  payee_name: string
  upi_uri: string
  reference_submitted: boolean
}

const ORDER_FIELDS = [
  "id",
  "display_id",
  "email",
  "created_at",
  "status",
  "currency_code",
  "item_subtotal",
  "shipping_total",
  "tax_total",
  "discount_total",
  "total",
  "*items",
  "*shipping_address",
  "*shipping_methods",
].join(",")

const ORDER_ID = /^order_[A-Z0-9]{20,40}$/i

export async function getOrder(id: string): Promise<HttpTypes.StoreOrder | null> {
  if (!ORDER_ID.test(id)) {
    return null
  }
  try {
    const { order } = await sdk.client.fetch<{ order: HttpTypes.StoreOrder }>(
      `/store/orders/${id}`,
      { query: { fields: ORDER_FIELDS }, cache: "no-store" }
    )
    return order
  } catch {
    return null
  }
}

/** Payment status and UPI instructions, decided by the Medusa backend. */
export async function getUpiPayment(orderId: string): Promise<UpiPayment | null> {
  try {
    const { upi_payment } = await sdk.client.fetch<{ upi_payment: UpiPayment }>(
      `/store/upi-payments/${orderId}`,
      { cache: "no-store" }
    )
    return upi_payment
  } catch {
    return null
  }
}
