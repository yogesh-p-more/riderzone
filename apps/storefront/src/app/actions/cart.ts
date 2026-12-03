"use server"

import { revalidatePath } from "next/cache"
import { sdk } from "@/lib/sdk"
import {
  friendlyError,
  getOrCreateCart,
  itemCount,
  retrieveCart,
  CART_FIELDS,
  type Cart,
} from "@/services/cart"

export type CartActionResult = { ok: true; count: number } | { ok: false; error: string }

const MAX_QTY = 10

function checkQuantity(quantity: number): string | null {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY) {
    return `Choose a quantity between 1 and ${MAX_QTY}.`
  }
  return null
}

export async function addToCart(
  variantId: string,
  quantity: number
): Promise<CartActionResult> {
  const problem = checkQuantity(quantity)
  if (problem) {
    return { ok: false, error: problem }
  }
  if (typeof variantId !== "string" || !variantId.startsWith("variant_")) {
    return { ok: false, error: "Choose a colour and size first." }
  }
  try {
    const cart = await getOrCreateCart()
    const existing = cart.items?.find((i) => i.variant_id === variantId)
    if (existing && existing.quantity + quantity > MAX_QTY) {
      return { ok: false, error: `You can order up to ${MAX_QTY} of each item.` }
    }
    const { cart: updated } = await sdk.client.fetch<{ cart: Cart }>(
      `/store/carts/${cart.id}/line-items`,
      {
        method: "POST",
        body: { variant_id: variantId, quantity },
        query: { fields: CART_FIELDS },
      }
    )
    revalidatePath("/cart")
    return { ok: true, count: itemCount(updated) }
  } catch (e) {
    return { ok: false, error: friendlyError(e) }
  }
}

export async function updateLineItem(
  lineId: string,
  quantity: number
): Promise<CartActionResult> {
  const problem = checkQuantity(quantity)
  if (problem) {
    return { ok: false, error: problem }
  }
  const cart = await retrieveCart()
  if (!cart?.items?.some((i) => i.id === lineId)) {
    return { ok: false, error: "That item is no longer in your bag." }
  }
  try {
    const { cart: updated } = await sdk.client.fetch<{ cart: Cart }>(
      `/store/carts/${cart.id}/line-items/${lineId}`,
      { method: "POST", body: { quantity }, query: { fields: CART_FIELDS } }
    )
    revalidatePath("/cart")
    revalidatePath("/checkout")
    return { ok: true, count: itemCount(updated) }
  } catch (e) {
    return { ok: false, error: friendlyError(e) }
  }
}

export async function removeLineItem(lineId: string): Promise<CartActionResult> {
  const cart = await retrieveCart()
  if (!cart?.items?.some((i) => i.id === lineId)) {
    return { ok: true, count: itemCount(cart) }
  }
  try {
    await sdk.client.fetch(`/store/carts/${cart.id}/line-items/${lineId}`, {
      method: "DELETE",
    })
    revalidatePath("/cart")
    revalidatePath("/checkout")
    const after = await retrieveCart()
    return { ok: true, count: itemCount(after) }
  } catch (e) {
    return { ok: false, error: friendlyError(e) }
  }
}
