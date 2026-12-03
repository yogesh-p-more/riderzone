"use client"

import { usePathname, useRouter } from "next/navigation"
import { SlidersHorizontal } from "lucide-react"
import { useEffect, useRef, useState, useTransition } from "react"
import type { FacetValue } from "@/services/search"
import { SIZE_ORDER, type Swatch } from "@/lib/product"

type PriceOption = { key: string; label: string }

type Props = {
  sizes: FacetValue[]
  colours: FacetValue[]
  categories: FacetValue[]
  saleCount: number
  priceOptions: PriceOption[]
  swatchHex: Record<string, string>
  selected: {
    sizes: string[]
    colours: string[]
    prices: string[]
    categories: string[]
    onSale: boolean
  }
  /** Hidden params that define the page (q, label, sort) and must survive filtering. */
  keep: Record<string, string>
  showCategories: boolean
  activeCount: number
}

/**
 * A plain GET form: works without JavaScript. With JavaScript, every change
 * applies immediately without a full page load.
 */
export function FilterPanel(props: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const formRef = useRef<HTMLFormElement>(null)
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    if (!open) {
      return
    }
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open])

  const apply = () => {
    const form = formRef.current
    if (!form) {
      return
    }
    const params = new URLSearchParams()
    new FormData(form).forEach((value, key) => {
      if (typeof value === "string" && value) {
        params.append(key, value)
      }
    })
    const qs = params.toString()
    startTransition(() => {
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    })
  }

  const sortedSizes = [...props.sizes].sort(
    (a, b) =>
      SIZE_ORDER.indexOf(a.value as (typeof SIZE_ORDER)[number]) -
      SIZE_ORDER.indexOf(b.value as (typeof SIZE_ORDER)[number])
  )

  const body = (
    <form
      ref={formRef}
      method="get"
      action={pathname}
      onChange={apply}
      onSubmit={(e) => {
        e.preventDefault()
        apply()
      }}
      className="filters"
      aria-busy={pending}
    >
      {Object.entries(props.keep).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}

      {props.showCategories && props.categories.length > 1 && (
        <fieldset>
          <legend>Category</legend>
          {props.categories.map((c) => (
            <label key={c.value} className="check-row">
              <input
                className="form-check-input"
                type="checkbox"
                name="category"
                value={c.value}
                defaultChecked={props.selected.categories.includes(c.value)}
              />
              {c.value}
              <span className="chip__count">{c.count}</span>
            </label>
          ))}
        </fieldset>
      )}

      {sortedSizes.length > 0 && (
        <fieldset>
          <legend>Size</legend>
          <div className="chip-group">
            {sortedSizes.map((s) => (
              <label key={s.value} className="chip">
                <input
                  type="checkbox"
                  name="size"
                  value={s.value}
                  defaultChecked={props.selected.sizes.includes(s.value)}
                />
                <span>{s.value}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {props.colours.length > 0 && (
        <fieldset>
          <legend>Colour</legend>
          <div className="chip-group">
            {props.colours.map((c) => (
              <label key={c.value} className="chip">
                <input
                  type="checkbox"
                  name="colour"
                  value={c.value}
                  defaultChecked={props.selected.colours.includes(c.value)}
                />
                <span>
                  {props.swatchHex[c.value] && (
                    <span
                      className="swatch"
                      style={{ background: props.swatchHex[c.value] }}
                      aria-hidden="true"
                    />
                  )}
                  {c.value}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset>
        <legend>Price</legend>
        {props.priceOptions.map((p) => (
          <label key={p.key} className="check-row">
            <input
              className="form-check-input"
              type="checkbox"
              name="price"
              value={p.key}
              defaultChecked={props.selected.prices.includes(p.key)}
            />
            {p.label}
          </label>
        ))}
        {props.saleCount > 0 && (
          <label className="check-row mt-2">
            <input
              className="form-check-input"
              type="checkbox"
              name="sale"
              value="1"
              defaultChecked={props.selected.onSale}
            />
            On sale
            <span className="chip__count">{props.saleCount}</span>
          </label>
        )}
      </fieldset>

      <noscript>
        <button type="submit" className="btn btn-primary w-100 mt-4">
          Apply filters
        </button>
      </noscript>
    </form>
  )

  return (
    <>
      <button
        type="button"
        className="btn btn-outline-dark d-lg-none d-inline-flex align-items-center gap-2"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="filter-panel"
      >
        <SlidersHorizontal size={16} strokeWidth={1.5} />
        Filter{props.activeCount ? ` (${props.activeCount})` : ""}
      </button>

      {/* Desktop: inline sidebar. Mobile: offcanvas sheet. Same form. */}
      <div
        id="filter-panel"
        className={`offcanvas-lg offcanvas-start ${open ? "show" : ""}`}
        tabIndex={-1}
        aria-label="Filters"
      >
        <div className="offcanvas-header">
          <h2 className="h4 m-0">Filter</h2>
          <button type="button" className="btn-close" aria-label="Close filters" onClick={() => setOpen(false)} />
        </div>
        <div className="offcanvas-body d-block">{body}</div>
        <div className="p-3 d-lg-none border-top">
          <button type="button" className="btn btn-primary w-100" onClick={() => setOpen(false)}>
            Show results
          </button>
        </div>
      </div>
      {open && <div className="offcanvas-backdrop fade show d-lg-none" onClick={() => setOpen(false)} />}
    </>
  )
}

export type { Swatch }
