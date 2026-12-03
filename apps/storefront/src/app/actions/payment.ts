"use server"

import { revalidatePath } from "next/cache"
import { sdk } from "@/lib/sdk"
import { UTR_PATTERN } from "@/lib/validation"
import { getOrder } from "@/services/order"

export type UtrResult = { ok: true } | { ok: false; error: string }

/**
 * Sends the customer's UPI transaction ID to the backend so the owner can find
 * the transfer. This never marks the order paid; the owner does that in Admin.
 */
export async function submitUtr(orderId: string, rawUtr: string): Promise<UtrResult> {
  const utr = String(rawUtr ?? "").replace(/\s/g, "")
  if (!UTR_PATTERN.test(utr)) {
    return {
      ok: false,
      error: "The UPI transaction ID is the 12-digit number shown in your UPI app after paying.",
    }
  }
  const order = await getOrder(orderId)
  if (!order?.email) {
    return { ok: false, error: "We couldn't find this order." }
  }
  try {
    await sdk.client.fetch(`/store/upi-payments/${order.id}/reference`, {
      method: "POST",
      body: { email: order.email, utr },
    })
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't save the transaction ID." }
  }
  revalidatePath(`/order/${order.id}`)
  return { ok: true }
}
