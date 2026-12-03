import "server-only"
import { cookies } from "next/headers"
import type { HttpTypes } from "@medusajs/types"
import { sdk } from "@/lib/sdk"
import { getRegion } from "./catalog"

const CART_COOKIE = "_rz_cart"

export const CART_FIELDS = [
  "id",
  "email",
  "region_id",
  "currency_code",
  "completed_at",
  "item_subtotal",
  "subtotal",
  "shipping_total",
  "tax_total",
  "discount_total",
  "total",
  "*items",
  "*shipping_address",
  "*shipping_methods",
  "*payment_collection",
  "*payment_collection.payment_sessions",
].join(",")

export type Cart = HttpTypes.StoreCart

export async function getCartId(): Promise<string | undefined> {
  return (await cookies()).get(CART_COOKIE)?.value
}

async function setCartId(id: string) {
  ;(await cookies()).set(CART_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  })
}

export async function clearCartId() {
  ;(await cookies()).delete(CART_COOKIE)
}

/** The visitor's open cart, or null. Carts are always read fresh (never cached). */
export async function retrieveCart(): Promise<Cart | null> {
  const id = await getCartId()
  if (!id) {
    return null
  }
  try {
    const { cart } = await sdk.client.fetch<{ cart: Cart }>(`/store/carts/${id}`, {
      query: { fields: CART_FIELDS },
      cache: "no-store",
    })
    return cart.completed_at ? null : cart
  } catch {
    return null
  }
}

/** Only callable from Server Actions / route handlers (sets a cookie). */
export async function getOrCreateCart(): Promise<Cart> {
  const existing = await retrieveCart()
  if (existing) {
    return existing
  }
  const region = await getRegion()
  const { cart } = await sdk.client.fetch<{ cart: Cart }>("/store/carts", {
    method: "POST",
    body: { region_id: region.id },
    query: { fields: CART_FIELDS },
  })
  await setCartId(cart.id)
  return cart
}

export function itemCount(cart: Cart | null): number {
  return (cart?.items ?? []).reduce((n, i) => n + i.quantity, 0)
}

export async function listShippingOptions(
  cartId: string
): Promise<HttpTypes.StoreCartShippingOption[]> {
  const { shipping_options } = await sdk.client.fetch<{
    shipping_options: HttpTypes.StoreCartShippingOption[]
  }>("/store/shipping-options", {
    query: { cart_id: cartId },
    cache: "no-store",
  })
  return shipping_options
}

/** Turns Medusa's API errors into something a shopper can act on. */
export function friendlyError(e: unknown): string {
  const message = e instanceof Error ? e.message : String(e)
  if (/inventory|stock/i.test(message)) {
    return "Sorry, we don't have that many in stock. Try a smaller quantity."
  }
  if (/not found/i.test(message)) {
    return "That item is no longer available."
  }
  return message || "Something went wrong. Please try again."
}
