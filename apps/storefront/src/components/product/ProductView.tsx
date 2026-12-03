"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { Heart, Minus, Plus, Ruler } from "lucide-react"
import { useEffect, useMemo, useRef, useState, useTransition } from "react"
import { addToCart } from "@/app/actions/cart"
import { Price } from "@/components/Price"
import { SizeGuideTable } from "@/components/SizeGuideTable"
import {
  announceBagCount,
  recordView,
  toggleWishlist,
  useList,
} from "@/lib/local-lists"
import type { PdpData } from "@/services/product"
import { Gallery } from "./Gallery"

type Props = {
  product: Omit<PdpData, "summary">
  /** Colour from the URL (?colour=Navy), if any. */
  initialColour?: string
}

type Notice = { kind: "error" | "added"; text: string } | null

export function ProductView({ product, initialColour }: Props) {
  const router = useRouter()
  const { variants, colours, sizes } = product

  const firstAvailable =
    colours.find((c) => variants.some((v) => v.colour === c.name && v.inStock))?.name ??
    colours[0]?.name ??
    ""
  const [colour, setColour] = useState(
    colours.some((c) => c.name === initialColour) ? initialColour! : firstAvailable
  )
  const [size, setSize] = useState("")
  const [quantity, setQuantity] = useState(1)
  const [notice, setNotice] = useState<Notice>(null)
  const [pending, startTransition] = useTransition()
  const sizeGroup = useRef<HTMLFieldSetElement>(null)
  const sizeDialog = useRef<HTMLDialogElement>(null)
  const wishlist = useList("rz:wishlist")
  const saved = wishlist.includes(product.id)

  useEffect(() => recordView(product.id), [product.id])

  const forColour = useMemo(
    () => variants.filter((v) => !colour || v.colour === colour),
    [variants, colour]
  )
  const variant = forColour.find((v) => v.size === size)
  const maxQuantity = variant?.maxQuantity ?? 10

  // Price: the chosen variant's, else the lowest for this colour.
  const shown =
    variant ??
    [...forColour]
      .filter((v) => v.price !== null)
      .sort((a, b) => (a.price ?? 0) - (b.price ?? 0))[0]
  const varies = !variant && new Set(forColour.map((v) => v.price)).size > 1

  const images = product.imagesByColour[colour] ?? product.imagesByColour[""] ?? []
  const allSoldOut = !variants.some((v) => v.inStock)

  const chooseColour = (name: string) => {
    setColour(name)
    setNotice(null)
    // Keep the size if it exists in the new colour.
    const next = variants.find((v) => v.colour === name && v.size === size)
    if (!next?.inStock) {
      setSize("")
    }
    setQuantity(1)
  }

  const submit = (then: "stay" | "checkout") => {
    if (!variant) {
      setNotice({ kind: "error", text: "Choose a size." })
      sizeGroup.current?.querySelector<HTMLInputElement>("input:not(:disabled)")?.focus()
      return
    }
    if (!variant.inStock) {
      setNotice({ kind: "error", text: `${colour} in ${size} is sold out. Choose another size.` })
      return
    }
    if (quantity < 1 || quantity > maxQuantity) {
      setNotice({ kind: "error", text: `Choose a quantity between 1 and ${maxQuantity}.` })
      return
    }
    setNotice(null)
    startTransition(async () => {
      const result = await addToCart(variant.id, quantity)
      if (!result.ok) {
        setNotice({ kind: "error", text: result.error })
        return
      }
      announceBagCount(result.count)
      if (then === "checkout") {
        router.push("/checkout")
      } else {
        setNotice({
          kind: "added",
          text: `Added ${quantity} × ${product.title} (${colour}, ${size}) to your bag.`,
        })
      }
    })
  }

  return (
    <div className="pdp">
      <Gallery key={colour} images={images} title={product.title} colour={colour} />

      <div className="pdp-info">
        <h1 className="pdp-info__title">{product.title}</h1>
        {product.subtitle && <p className="pdp-info__subtitle">{product.subtitle}</p>}
        {shown && (
          <Price
            price={shown.price}
            originalPrice={shown.originalPrice}
            from={varies}
            className="pdp-info__price"
          />
        )}
        <p className="small-print mt-n2">Inclusive of all taxes</p>

        {colours.length > 0 && (
          <fieldset className="pdp-choice">
            <legend>
              Colour: <span>{colour}</span>
            </legend>
            <div className="pdp-swatches">
              {colours.map((c) => {
                const available = variants.some((v) => v.colour === c.name && v.inStock)
                return (
                  <label key={c.name} className="pdp-swatch" title={c.name}>
                    <input
                      type="radio"
                      name="colour"
                      value={c.name}
                      checked={colour === c.name}
                      onChange={() => chooseColour(c.name)}
                      className="visually-hidden"
                    />
                    <span className="pdp-swatch__dot" style={{ background: c.hex }} />
                    <span className="visually-hidden">
                      {c.name}
                      {available ? "" : " (sold out)"}
                    </span>
                  </label>
                )
              })}
            </div>
          </fieldset>
        )}

        {sizes.length > 0 && (
          <fieldset className="pdp-choice" ref={sizeGroup}>
            <legend className="d-flex w-100 justify-content-between align-items-baseline">
              <span>
                Size{size ? <>: <span>{size}</span></> : null}
              </span>
              <button
                type="button"
                className="link-rule pdp-sizeguide-btn"
                onClick={() => sizeDialog.current?.showModal()}
              >
                <Ruler size={15} strokeWidth={1.5} aria-hidden="true" /> Size guide
              </button>
            </legend>
            <div className="pdp-sizes">
              {sizes.map((s) => {
                const v = forColour.find((x) => x.size === s)
                const available = Boolean(v?.inStock)
                return (
                  <label key={s} className={`pdp-size ${available ? "" : "is-out"}`}>
                    <input
                      type="radio"
                      name="size"
                      value={s}
                      checked={size === s}
                      disabled={!available}
                      onChange={() => {
                        setSize(s)
                        setQuantity(1)
                        setNotice(null)
                      }}
                      className="visually-hidden"
                    />
                    <span>{s}</span>
                    {!available && <span className="visually-hidden"> (sold out)</span>}
                  </label>
                )
              })}
            </div>
            {variant?.lowStock && (
              <p className="pdp-stock">Only {variant.lowStock} left in this size.</p>
            )}
          </fieldset>
        )}

        <div className="pdp-qty">
          <span id="qty-label">Quantity</span>
          <div className="qty" role="group" aria-labelledby="qty-label">
            <button
              type="button"
              aria-label="Decrease quantity"
              disabled={quantity <= 1}
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            >
              <Minus size={16} strokeWidth={1.5} />
            </button>
            <output aria-live="polite">{quantity}</output>
            <button
              type="button"
              aria-label="Increase quantity"
              disabled={quantity >= maxQuantity}
              onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
            >
              <Plus size={16} strokeWidth={1.5} />
            </button>
          </div>
        </div>

        <div className="pdp-actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={pending || allSoldOut}
            onClick={() => submit("stay")}
          >
            {allSoldOut ? "Sold out" : pending ? "Adding…" : "Add to bag"}
          </button>
          <button
            type="button"
            className="btn btn-outline-dark"
            disabled={pending || allSoldOut}
            onClick={() => submit("checkout")}
          >
            Buy now
          </button>
          <button
            type="button"
            className={`icon-btn pdp-wish ${saved ? "is-saved" : ""}`}
            aria-pressed={saved}
            aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
            onClick={() => toggleWishlist(product.id)}
          >
            <Heart size={20} strokeWidth={1.5} />
          </button>
        </div>

        <div aria-live="polite">
          {notice?.kind === "error" && <p className="form-error mt-3">{notice.text}</p>}
          {notice?.kind === "added" && (
            <div className="pdp-added">
              <p>{notice.text}</p>
              <Link href="/cart" className="link-rule">
                View bag
              </Link>
              <Link href="/checkout" className="link-rule">
                Checkout
              </Link>
            </div>
          )}
        </div>
      </div>

      <dialog ref={sizeDialog} className="rz-dialog" aria-labelledby="sg-title">
        <div className="rz-dialog__head">
          <h2 id="sg-title" className="h4 m-0">
            Size guide
          </h2>
          <button
            type="button"
            className="btn-close"
            aria-label="Close size guide"
            onClick={() => sizeDialog.current?.close()}
          />
        </div>
        <SizeGuideTable guide={product.sizeGuide} />
      </dialog>
    </div>
  )
}
