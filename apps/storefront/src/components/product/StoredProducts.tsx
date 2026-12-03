"use client"

import { useEffect, useState } from "react"
import { ProductCard } from "@/components/ProductCard"
import type { ProductSummary } from "@/lib/product"

/** Loads cards for product ids kept in the browser (wishlist, recently viewed). */
export function useStoredProducts(ids: string[]) {
  const [products, setProducts] = useState<ProductSummary[] | null>(null)
  const key = ids.join(",")
  useEffect(() => {
    if (!key) {
      setProducts([])
      return
    }
    let alive = true
    fetch(`/api/products?ids=${encodeURIComponent(key)}`)
      .then((r) => (r.ok ? r.json() : { products: [] }))
      .then((d: { products: ProductSummary[] }) => alive && setProducts(d.products))
      .catch(() => alive && setProducts([]))
    return () => {
      alive = false
    }
  }, [key])
  return products
}

export function RecentlyViewed({ ids, excludeId }: { ids: string[]; excludeId: string }) {
  const products = useStoredProducts(ids.filter((id) => id !== excludeId).slice(0, 4))
  if (!products?.length) {
    return null
  }
  return (
    <section className="rz-section" aria-labelledby="recent-title">
      <div className="container">
        <div className="section-head">
          <h2 id="recent-title">Recently viewed</h2>
        </div>
        <div className="product-rail">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </section>
  )
}
