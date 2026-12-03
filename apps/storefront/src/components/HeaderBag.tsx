"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Heart, ShoppingBag } from "lucide-react"
import { useEffect, useState } from "react"
import { useList } from "@/lib/local-lists"

/** Wishlist and bag icons. The bag count is fetched per visitor so pages stay cacheable. */
export function HeaderBag() {
  const pathname = usePathname()
  const [count, setCount] = useState(0)
  const wishlist = useList("rz:wishlist")

  useEffect(() => {
    let alive = true
    fetch("/api/cart", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { count: 0 }))
      .then((d: { count: number }) => alive && setCount(d.count))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [pathname])

  useEffect(() => {
    const onBag = (e: Event) => setCount((e as CustomEvent<number>).detail)
    window.addEventListener("rz:bag", onBag)
    return () => window.removeEventListener("rz:bag", onBag)
  }, [])

  return (
    <>
      <Link
        href="/wishlist"
        className="icon-btn d-none d-sm-inline-flex"
        aria-label={`Wishlist, ${wishlist.length} ${wishlist.length === 1 ? "item" : "items"}`}
      >
        <Heart size={21} strokeWidth={1.5} />
        {wishlist.length > 0 && <span className="icon-btn__count">{wishlist.length}</span>}
      </Link>
      <Link
        href="/cart"
        className="icon-btn me-n2"
        aria-label={`Bag, ${count} ${count === 1 ? "item" : "items"}`}
      >
        <ShoppingBag size={21} strokeWidth={1.5} />
        {count > 0 && <span className="icon-btn__count">{count}</span>}
      </Link>
    </>
  )
}
