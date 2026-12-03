import { NextResponse } from "next/server"
import { itemCount, retrieveCart } from "@/services/cart"

/** Item count for the header bag icon (keeps catalogue pages statically cached). */
export async function GET() {
  const cart = await retrieveCart()
  return NextResponse.json(
    { count: itemCount(cart) },
    { headers: { "Cache-Control": "private, no-store" } }
  )
}
