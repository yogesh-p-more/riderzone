import { formatPrice } from "@/lib/money"

type Totals = {
  item_subtotal?: number | null
  shipping_total?: number | null
  discount_total?: number | null
  tax_total?: number | null
  total?: number | null
}

/** Subtotal / delivery / total block shared by bag, checkout and order pages. */
export function OrderTotals({
  totals,
  shippingKnown,
}: {
  totals: Totals
  /** False before a delivery option is chosen. */
  shippingKnown: boolean
}) {
  const shipping = totals.shipping_total ?? 0
  return (
    <dl className="totals">
      <div>
        <dt>Subtotal</dt>
        <dd>{formatPrice(totals.item_subtotal ?? 0)}</dd>
      </div>
      {(totals.discount_total ?? 0) > 0 && (
        <div>
          <dt>Discount</dt>
          <dd>−{formatPrice(totals.discount_total)}</dd>
        </div>
      )}
      <div>
        <dt>Delivery</dt>
        <dd>{shippingKnown ? (shipping === 0 ? "Free" : formatPrice(shipping)) : "Calculated at checkout"}</dd>
      </div>
      <div className="totals__grand">
        <dt>Total</dt>
        <dd>{formatPrice(shippingKnown ? totals.total : (totals.total ?? 0) - shipping)}</dd>
      </div>
      {(totals.tax_total ?? 0) > 0 && (
        <p className="small-print m-0">Includes {formatPrice(totals.tax_total)} GST</p>
      )}
    </dl>
  )
}
