import "server-only"
import { CATALOGUE_REVALIDATE } from "@/lib/config"
import { sdk } from "@/lib/sdk"
import { getSummaries } from "./catalog"
import type { ProductSummary } from "@/lib/product"

/**
 * Product listing is driven by Medusa's search index (src/search/product.ts in
 * the backend): full-text, filters, sorting and facets in one request. Prices,
 * stock and swatches are then read live from /store/products.
 */

export const PAGE_SIZE = 12

export const SORTS = {
  newest: { label: "Newest", order: { created_at: "DESC" } },
  "price-asc": { label: "Price: low to high", order: { min_price_inr: "ASC" } },
  "price-desc": { label: "Price: high to low", order: { min_price_inr: "DESC" } },
} as const
export type SortKey = keyof typeof SORTS

export const PRICE_RANGES = {
  "under-2500": { label: "Under ₹2,500", lt: 2500 },
  "2500-5000": { label: "₹2,500 – ₹4,999", gte: 2500, lt: 5000 },
  "5000-7500": { label: "₹5,000 – ₹7,499", gte: 5000, lt: 7500 },
  "7500-plus": { label: "₹7,500 and above", gte: 7500 },
} as const
export type PriceKey = keyof typeof PRICE_RANGES

export type ListingParams = {
  q?: string
  categories?: string[]
  labels?: string[]
  sizes?: string[]
  colours?: string[]
  prices?: PriceKey[]
  onSale?: boolean
  sort?: SortKey
  show?: number
}

export type FacetValue = { value: string; count: number }

export type ListingResult = {
  products: ProductSummary[]
  total: number
  shown: number
  facets: {
    sizes: FacetValue[]
    colours: FacetValue[]
    categories: FacetValue[]
    onSale: number
  }
}

type Filter = Record<string, unknown>

function priceFilter(keys: PriceKey[]): Filter | null {
  if (!keys.length) {
    return null
  }
  return {
    $or: keys.map((key) => {
      const r: { gte?: number; lt?: number } = PRICE_RANGES[key]
      return {
        min_price_inr: {
          ...(r.gte !== undefined ? { $gte: r.gte } : {}),
          ...(r.lt !== undefined ? { $lt: r.lt } : {}),
        },
      }
    }),
  }
}

/** Filters that define the page itself (category, label, search term). */
function scopeFilters(p: ListingParams): Filter[] {
  const f: Filter[] = []
  if (p.categories?.length) {
    f.push({ category: { $in: p.categories } })
  }
  if (p.labels?.length) {
    f.push({ labels: { $in: p.labels } })
  }
  return f
}

/** Filters the shopper toggles in the filter panel. */
function refinementFilters(p: ListingParams): Filter[] {
  const f: Filter[] = []
  if (p.sizes?.length) {
    f.push({ option_values: { $in: p.sizes.map((s) => `Size:${s}`) } })
  }
  if (p.colours?.length) {
    f.push({ option_values: { $in: p.colours.map((c) => `Colour:${c}`) } })
  }
  const price = priceFilter(p.prices ?? [])
  if (price) {
    f.push(price)
  }
  if (p.onSale) {
    f.push({ on_sale_inr: { $eq: true } })
  }
  return f
}

function withQuery(filters: Filter[], q?: string): Filter {
  const base: Filter = filters.length ? { $and: filters } : {}
  return q ? { ...base, q } : base
}

type SearchResponse = {
  results: {
    hits: { id: string }[]
    metadata?: { count?: number }
    facets?: Record<
      string,
      { values?: { value: string; count: number }[] } | undefined
    >
  }[]
}

export async function listProducts(params: ListingParams): Promise<ListingResult> {
  const show = Math.min(Math.max(params.show ?? PAGE_SIZE, PAGE_SIZE), 96)
  const sort = SORTS[params.sort ?? "newest"] ?? SORTS.newest
  const scope = scopeFilters(params)

  const { results } = await sdk.client.fetch<SearchResponse>("/store/search", {
    method: "POST",
    body: {
      queries: [
        // 1. The products to show.
        {
          entity: "product",
          fields: ["id"],
          filters: withQuery([...scope, ...refinementFilters(params)], params.q),
          pagination: { take: show, order: sort.order },
        },
        // 2. Facet counts across the whole page scope, so filter options stay
        //    visible while the shopper narrows down.
        {
          entity: "product",
          fields: ["id"],
          filters: withQuery(scope, params.q),
          pagination: { take: 0 },
          search_options: { facets: ["option_values", "category", "on_sale_inr"] },
        },
      ],
    },
    next: { revalidate: CATALOGUE_REVALIDATE, tags: ["products"] },
  })

  const [hits, scoped] = results
  const optionFacet = scoped?.facets?.option_values?.values ?? []
  const facetFor = (prefix: string) =>
    optionFacet
      .filter((v) => v.value.startsWith(prefix))
      .map((v) => ({ value: v.value.slice(prefix.length), count: v.count }))

  const ids = hits.hits.map((h) => h.id)
  const products = await getSummaries(ids)
  const total = hits.metadata?.count ?? products.length

  return {
    products,
    total,
    shown: products.length,
    facets: {
      sizes: facetFor("Size:"),
      colours: facetFor("Colour:"),
      categories: scoped?.facets?.category?.values ?? [],
      onSale:
        scoped?.facets?.on_sale_inr?.values?.find((v) => String(v.value) === "true")
          ?.count ?? 0,
    },
  }
}

/** Products carrying a tag (bestseller, new, trending) for homepage rails. */
export async function productsWithLabel(
  label: string,
  limit = 8
): Promise<ProductSummary[]> {
  const { products } = await listProducts({ labels: [label], show: limit })
  return products.slice(0, limit)
}
