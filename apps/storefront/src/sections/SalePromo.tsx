import Link from "next/link"
import { listProducts } from "@/services/search"
import { discountPercent } from "@/lib/money"

/** Shown only while a sale price list is active in Medusa. */
export async function SalePromo() {
  const { products, total } = await listProducts({ onSale: true, show: 24 })
  if (!total) {
    return null
  }
  const best = Math.max(
    ...products.map((p) =>
      p.price !== null && p.originalPrice !== null
        ? discountPercent(p.price, p.originalPrice)
        : 0
    )
  )
  return (
    <section className="promo" aria-labelledby="promo-title">
      <div className="container d-lg-flex justify-content-between align-items-end gap-5">
        <div>
          <h2 id="promo-title">
            Season sale <span className="promo__mark">up to {best}% off</span>
          </h2>
          <p>
            {total} {total === 1 ? "piece" : "pieces"} reduced while sizes last.
          </p>
        </div>
        <Link href="/shop?sale=1" className="btn btn-light-rz mt-4 mt-lg-0">
          Shop the sale
        </Link>
      </div>
    </section>
  )
}
