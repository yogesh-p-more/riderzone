"use client"

import Link from "next/link"
import { X } from "lucide-react"
import { ProductCard } from "@/components/ProductCard"
import { removeFromWishlist, useList } from "@/lib/local-lists"
import { useStoredProducts } from "./StoredProducts"

export function WishlistView() {
  const ids = useList("rz:wishlist")
  const products = useStoredProducts(ids)

  if (products === null) {
    return <p className="small-print">Loading your wishlist…</p>
  }
  if (!products.length) {
    return (
      <div className="empty-state">
        <p>
          Tap the heart on any product to save it here. Your wishlist is kept in this browser.
        </p>
        <Link href="/shop" className="btn btn-primary">
          Shop everything
        </Link>
      </div>
    )
  }
  return (
    <>
      <p className="small-print mb-4">Saved in this browser. Sizes and stock are live.</p>
      <div className="product-grid">
        {products.map((p) => (
          <div key={p.id} className="wish-item">
            <ProductCard product={p} />
            <button
              type="button"
              className="wish-item__remove"
              aria-label={`Remove ${p.title} from wishlist`}
              onClick={() => removeFromWishlist(p.id)}
            >
              <X size={16} strokeWidth={1.5} />
            </button>
          </div>
        ))}
      </div>
    </>
  )
}
