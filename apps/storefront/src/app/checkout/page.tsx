import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { CartLines } from "@/components/checkout/CartLines"
import { CheckoutForm } from "@/components/checkout/CheckoutForm"
import { OrderTotals } from "@/components/checkout/OrderTotals"
import { listShippingOptions, retrieveCart } from "@/services/cart"
import type { CheckoutDetails } from "@/lib/validation"

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
}

export const dynamic = "force-dynamic"

export default async function CheckoutPage() {
  const cart = await retrieveCart()
  if (!cart?.items?.length) {
    redirect("/cart")
  }

  const a = cart.shipping_address
  const details: CheckoutDetails | null =
    cart.email && a?.address_1
      ? {
          email: cart.email,
          first_name: a.first_name ?? "",
          last_name: a.last_name ?? "",
          phone: a.phone ?? "",
          address_1: a.address_1 ?? "",
          address_2: a.address_2 ?? "",
          city: a.city ?? "",
          province: a.province ?? "",
          postal_code: a.postal_code ?? "",
        }
      : null

  const options = details ? await listShippingOptions(cart.id) : []
  const selected = cart.shipping_methods?.[0]?.shipping_option_id ?? null

  return (
    <div className="container rz-page">
      <h1 className="mb-4">Checkout</h1>
      <div className="checkout-grid">
        <CheckoutForm
          details={details}
          shippingOptions={options.map((o) => ({ id: o.id, name: o.name, amount: o.amount ?? 0 }))}
          selectedShippingId={selected}
          total={cart.total ?? 0}
        />
        <aside className="summary-card" aria-label="Order summary">
          <h2 className="h4">Your order</h2>
          <CartLines items={cart.items} editable={false} />
          <OrderTotals totals={cart} shippingKnown={Boolean(selected)} />
        </aside>
      </div>
    </div>
  )
}
