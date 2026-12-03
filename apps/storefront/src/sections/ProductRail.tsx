import Link from "next/link"
import { ProductCard } from "@/components/ProductCard"
import type { ProductSummary } from "@/lib/product"

type Props = {
  id: string
  title: string
  intro?: string
  products: ProductSummary[]
  href: string
  linkLabel: string
  white?: boolean
}

/** A titled row of product cards (homepage: new, best sellers, trending). */
export function ProductRail({ id, title, intro, products, href, linkLabel, white }: Props) {
  if (!products.length) {
    return null
  }
  return (
    <section
      className={`rz-section ${white ? "rz-section--white" : ""}`}
      aria-labelledby={id}
    >
      <div className="container">
        <div className="section-head">
          <div>
            <h2 id={id}>{title}</h2>
            {intro && <p>{intro}</p>}
          </div>
          <Link href={href} className="link-rule d-none d-md-inline-block">
            {linkLabel}
          </Link>
        </div>
        <div className="product-rail">
          {products.slice(0, 4).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
        <Link href={href} className="link-rule d-md-none mt-4">
          {linkLabel}
        </Link>
      </div>
    </section>
  )
}
