"use client"

import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Minus, Plus, X } from "lucide-react"
import { useState, useTransition } from "react"
import type { HttpTypes } from "@medusajs/types"
import { removeLineItem, updateLineItem } from "@/app/actions/cart"
import { announceBagCount } from "@/lib/local-lists"
import { formatPrice } from "@/lib/money"

type Line = HttpTypes.StoreCartLineItem | HttpTypes.StoreOrderLineItem

export function CartLines({ items, editable = true }: { items: Line[]; editable?: boolean }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<{ id: string; text: string } | null>(null)

  const run = (id: string, action: () => ReturnType<typeof removeLineItem>) => {
    setBusyId(id)
    setError(null)
    startTransition(async () => {
      const result = await action()
      if (result.ok) {
        announceBagCount(result.count)
        router.refresh()
      } else {
        setError({ id, text: result.error })
      }
      setBusyId(null)
    })
  }

  const sorted = [...items].sort((a, b) =>
    String(a.created_at ?? "").localeCompare(String(b.created_at ?? ""))
  )

  return (
    <ul className="bag-lines">
      {sorted.map((item) => {
        const busy = pending && busyId === item.id
        const unit = item.unit_price ?? 0
        const compare = (item as { compare_at_unit_price?: number | null }).compare_at_unit_price
        return (
          <li key={item.id} className={`bag-line ${busy ? "is-busy" : ""}`}>
            <Link href={`/products/${item.product_handle}`} className="bag-line__media" tabIndex={-1} aria-hidden="true">
              {item.thumbnail && <Image src={item.thumbnail} alt="" fill sizes="96px" />}
            </Link>
            <div className="bag-line__body">
              <div className="bag-line__top">
                <div>
                  <h3 className="bag-line__title">
                    <Link href={`/products/${item.product_handle}`}>{item.product_title}</Link>
                  </h3>
                  <p className="bag-line__variant">{item.variant_title}</p>
                  <p className="bag-line__unit">
                    {formatPrice(unit)}
                    {typeof compare === "number" && compare > unit && (
                      <s className="price__was ms-2">{formatPrice(compare)}</s>
                    )}
                  </p>
                </div>
                <p className="bag-line__total">{formatPrice(unit * item.quantity)}</p>
              </div>
              {editable ? (
                <div className="bag-line__controls">
                  <div className="qty qty--sm" role="group" aria-label={`Quantity of ${item.product_title}`}>
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      disabled={busy || item.quantity <= 1}
                      onClick={() => run(item.id, () => updateLineItem(item.id, item.quantity - 1))}
                    >
                      <Minus size={14} strokeWidth={1.5} />
                    </button>
                    <output>{item.quantity}</output>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      disabled={busy || item.quantity >= 10}
                      onClick={() => run(item.id, () => updateLineItem(item.id, item.quantity + 1))}
                    >
                      <Plus size={14} strokeWidth={1.5} />
                    </button>
                  </div>
                  <button
                    type="button"
                    className="bag-line__remove"
                    disabled={busy}
                    onClick={() => run(item.id, () => removeLineItem(item.id))}
                  >
                    <X size={14} strokeWidth={1.5} aria-hidden="true" /> Remove
                  </button>
                </div>
              ) : (
                <p className="small-print m-0">Qty {item.quantity}</p>
              )}
              {error?.id === item.id && (
                <p className="form-error mt-2" role="alert">
                  {error.text}
                </p>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
