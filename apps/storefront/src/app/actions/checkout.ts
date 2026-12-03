"use server"

import { redirect } from "next/navigation"
import type { HttpTypes } from "@medusajs/types"
import { sdk } from "@/lib/sdk"
import {
  clearCartId,
  friendlyError,
  listShippingOptions,
  retrieveCart,
} from "@/services/cart"
import {
  normalisePhone,
  validateDetails,
  type CheckoutDetails,
  type FieldErrors,
} from "@/lib/validation"

/** Direct transfer to the store's UPI ID (registered in the Medusa backend). */
const UPI_PROVIDER_ID = "pp_upi-direct_upi"

export type DetailsResult =
  | { ok: true }
  | { ok: false; error?: string; fieldErrors?: FieldErrors }

const field = (form: FormData, key: keyof CheckoutDetails) =>
  String(form.get(key) ?? "").trim()

export async function saveDetails(form: FormData): Promise<DetailsResult> {
  const details: CheckoutDetails = {
    email: field(form, "email").toLowerCase(),
    first_name: field(form, "first_name"),
    last_name: field(form, "last_name"),
    phone: field(form, "phone"),
    address_1: field(form, "address_1"),
    address_2: field(form, "address_2"),
    city: field(form, "city"),
    province: field(form, "province"),
    postal_code: field(form, "postal_code"),
  }
  const fieldErrors = validateDetails(details)
  if (Object.keys(fieldErrors).length) {
    return { ok: false, fieldErrors }
  }

  const cart = await retrieveCart()
  if (!cart?.items?.length) {
    return { ok: false, error: "Your bag is empty." }
  }

  const { email, ...rest } = details
  const address = {
    ...rest,
    phone: normalisePhone(details.phone).replace(/^(\+?91|0)/, ""),
    country_code: "in",
  }
  try {
    await sdk.client.fetch(`/store/carts/${cart.id}`, {
      method: "POST",
      body: { email, shipping_address: address, billing_address: address },
    })
    // Pre-select the cheapest delivery option so the total is complete.
    const options = await listShippingOptions(cart.id)
    const current = cart.shipping_methods?.[0]?.shipping_option_id
    if (options.length && !options.some((o) => o.id === current)) {
      const cheapest = [...options].sort((a, b) => (a.amount ?? 0) - (b.amount ?? 0))[0]
      await sdk.client.fetch(`/store/carts/${cart.id}/shipping-methods`, {
        method: "POST",
        body: { option_id: cheapest.id },
      })
    }
    return { ok: true }
  } catch (e) {
    return { ok: false, error: friendlyError(e) }
  }
}

export async function chooseShipping(optionId: string): Promise<DetailsResult> {
  const cart = await retrieveCart()
  if (!cart) {
    return { ok: false, error: "Your bag is empty." }
  }
  const options = await listShippingOptions(cart.id)
  if (!options.some((o) => o.id === optionId)) {
    return { ok: false, error: "That delivery option isn't available for your address." }
  }
  try {
    await sdk.client.fetch(`/store/carts/${cart.id}/shipping-methods`, {
      method: "POST",
      body: { option_id: optionId },
    })
    return { ok: true }
  } catch (e) {
    return { ok: false, error: friendlyError(e) }
  }
}

/**
 * Creates the order. The UPI payment is recorded as awaiting verification:
 * nothing here (or anywhere in the storefront) can mark an order as paid.
 */
export async function placeOrder(): Promise<{ ok: false; error: string }> {
  const cart = await retrieveCart()
  if (!cart?.items?.length) {
    return { ok: false, error: "Your bag is empty." }
  }
  if (!cart.email || !cart.shipping_address?.address_1) {
    return { ok: false, error: "Add your contact and delivery details first." }
  }
  if (!cart.shipping_methods?.length) {
    return { ok: false, error: "Choose a delivery option." }
  }

  let orderId: string
  try {
    let collectionId = cart.payment_collection?.id
    if (!collectionId) {
      const { payment_collection } = await sdk.client.fetch<{
        payment_collection: HttpTypes.StorePaymentCollection
      }>("/store/payment-collections", {
        method: "POST",
        body: { cart_id: cart.id },
      })
      collectionId = payment_collection.id
    }
    const hasSession = cart.payment_collection?.payment_sessions?.some(
      (s) => s.provider_id === UPI_PROVIDER_ID && s.status === "pending"
    )
    if (!hasSession) {
      await sdk.client.fetch(`/store/payment-collections/${collectionId}/payment-sessions`, {
        method: "POST",
        body: { provider_id: UPI_PROVIDER_ID },
      })
    }

    const result = await sdk.client.fetch<
      | { type: "order"; order: HttpTypes.StoreOrder }
      | { type: "cart"; cart: HttpTypes.StoreCart; error: { message: string } }
    >(`/store/carts/${cart.id}/complete`, { method: "POST" })

    if (result.type !== "order") {
      return { ok: false, error: friendlyError(result.error?.message) }
    }
    orderId = result.order.id
  } catch (e) {
    return { ok: false, error: friendlyError(e) }
  }

  await clearCartId()
  redirect(`/order/${orderId}`)
}
