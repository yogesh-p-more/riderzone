import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import {
  customerPaymentStatus,
  loadOrderForUpi,
  orderNumber,
  upiPayment,
} from "../../../../lib/upi-payment"

/**
 * GET /store/upi-payments/:order_id
 *
 * Payment instructions and current status for a direct-UPI order. Returns no
 * personal data: only the amount, the payee UPI ID and the order number.
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const order = await loadOrderForUpi(req.scope, req.params.order_id)
  const payment = order && upiPayment(order)
  if (!order || !payment) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Payment not found.")
  }

  const data = payment.data ?? {}
  const vpa = String(data.vpa ?? process.env.UPI_PAYEE_VPA ?? "")
  const payeeName = String(data.payee_name ?? process.env.UPI_PAYEE_NAME ?? "")
  const amount = Number(order.total)
  const reference = orderNumber(order.display_id)

  // pa/pn/am/cu/tn only: personal UPI IDs reject merchant fields such as `tr`.
  const params = new URLSearchParams({
    pa: vpa,
    pn: payeeName,
    am: amount.toFixed(2),
    cu: order.currency_code.toUpperCase(),
    tn: `${payeeName} order ${reference}`,
  })

  res.json({
    upi_payment: {
      order_number: reference,
      status: customerPaymentStatus(order),
      amount,
      currency_code: order.currency_code,
      vpa,
      payee_name: payeeName,
      // Spaces as %20 and a literal "@" in the UPI ID: some UPI apps don't decode "+" or "%40".
      upi_uri: `upi://pay?${params.toString().replace(/\+/g, "%20").replace(/%40/g, "@")}`,
      reference_submitted: typeof order.metadata?.upi_reference === "string",
    },
  })
}
