import type { Metadata } from "next"
import Link from "next/link"
import { CartLines } from "@/components/checkout/CartLines"
import { OrderTotals } from "@/components/checkout/OrderTotals"
import { formatPrice } from "@/lib/money"
import { getRegion } from "@/services/catalog"
import { retrieveCart } from "@/services/cart"

export const metadata: Metadata = {
  title: "Your bag",
  robots: { index: false },
}

export const dynamic = "force-dynamic"

export default async function CartPage() {
  const [cart, region] = await Promise.all([retrieveCart(), getRegion()])
  const items = cart?.items ?? []

  if (!cart || !items.length) {
    return (
      <div className="container rz-page empty-state">
        <h1>Your bag is empty</h1>
        <p>Pieces you add will wait here while you keep browsing.</p>
        <div className="d-flex gap-3 justify-content-center flex-wrap">
          <Link href="/shop" className="btn btn-primary">
            Shop everything
          </Link>
          <Link href="/wishlist" className="btn btn-outline-dark">
            View wishlist
          </Link>
        </div>
      </div>
    )
  }

  const threshold =
    typeof region.metadata?.free_shipping_threshold === "number"
      ? region.metadata.free_shipping_threshold
      : null
  const toFree = threshold !== null ? threshold - (cart.item_subtotal ?? 0) : null
  const count = items.reduce((n, i) => n + i.quantity, 0)

  return (
    <div className="container rz-page">
      <h1 className="mb-4">
        Your bag <span className="page-count">{count} {count === 1 ? "item" : "items"}</span>
      </h1>
      <div className="checkout-grid">
        <section aria-label="Items">
          <CartLines items={items} />
        </section>
        <aside className="summary-card" aria-label="Order summary">
          <h2 className="h4">Summary</h2>
          {toFree !== null &&
            (toFree > 0 ? (
              <p className="free-ship">
                Add {formatPrice(toFree)} more for free standard delivery.
              </p>
            ) : (
              <p className="free-ship is-met">Your order qualifies for free standard delivery.</p>
            ))}
          <OrderTotals totals={cart} shippingKnown={false} />
          <Link href="/checkout" className="btn btn-primary w-100 mt-3">
            Checkout
          </Link>
          <Link href="/shop" className="link-rule mt-3 d-inline-block">
            Continue shopping
          </Link>
        </aside>
      </div>
    </div>
  )
}
