import { PAGE_SIZE, PRICE_RANGES, SORTS, type ListingParams, type PriceKey, type SortKey } from "@/services/search"

export type RawSearchParams = Record<string, string | string[] | undefined>

/** Accepts repeated params (size=M&size=L, from a plain HTML form) and comma lists. */
function many(value: string | string[] | undefined): string[] {
  const list = Array.isArray(value) ? value : value ? [value] : []
  return [...new Set(list.flatMap((v) => v.split(",")).map((v) => v.trim()).filter(Boolean))]
}

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

/** Shopper-controlled refinements read from the URL. Values are validated, never trusted. */
export function parseRefinements(sp: RawSearchParams): ListingParams {
  const sort = one(sp.sort)
  const show = Number.parseInt(one(sp.show) ?? "", 10)
  return {
    sizes: many(sp.size).slice(0, 10),
    colours: many(sp.colour).slice(0, 20),
    prices: many(sp.price).filter((p): p is PriceKey => p in PRICE_RANGES),
    categories: many(sp.category).slice(0, 10),
    onSale: one(sp.sale) === "1",
    sort: sort && sort in SORTS ? (sort as SortKey) : "newest",
    show: Number.isFinite(show) ? show : PAGE_SIZE,
    q: one(sp.q)?.slice(0, 100) || undefined,
  }
}

/** Number of shopper-applied filters (for the mobile "Filter (3)" button). */
export function activeCount(p: ListingParams): number {
  return (
    (p.sizes?.length ?? 0) +
    (p.colours?.length ?? 0) +
    (p.prices?.length ?? 0) +
    (p.categories?.length ?? 0) +
    (p.onSale ? 1 : 0)
  )
}

/** Rebuild a query string, dropping one value of one key (for removable filter tags). */
export function withoutValue(sp: RawSearchParams, key: string, value?: string): string {
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(sp)) {
    for (const item of many(v)) {
      if (k === "show") {
        continue
      }
      if (k === key && (value === undefined || item === value)) {
        continue
      }
      params.append(k, item)
    }
  }
  const s = params.toString()
  return s ? `?${s}` : "?"
}

export function withShow(sp: RawSearchParams, show: number): string {
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(sp)) {
    if (k !== "show") {
      for (const item of many(v)) {
        params.append(k, item)
      }
    }
  }
  params.set("show", String(show))
  return `?${params.toString()}`
}
