import Link from "next/link"
import { Suspense } from "react"
import { X } from "lucide-react"
import { ProductCard } from "@/components/ProductCard"
import { Breadcrumbs } from "@/components/Breadcrumbs"
import { FilterPanel } from "./FilterPanel"
import { SortSelect } from "./SortSelect"
import {
  listProducts,
  PAGE_SIZE,
  PRICE_RANGES,
  SORTS,
  type ListingParams,
} from "@/services/search"
import {
  activeCount,
  parseRefinements,
  withoutValue,
  withShow,
  type RawSearchParams,
} from "@/lib/listing-params"

type Props = {
  title: string
  intro?: string | null
  crumbs: { label: string; href?: string }[]
  /** Filters that define this page (category, label). Not shown as removable. */
  scope: ListingParams
  searchParams: RawSearchParams
  showCategoryFilter?: boolean
  emptyMessage?: string
}

export async function ListingView({
  title,
  intro,
  crumbs,
  scope,
  searchParams,
  showCategoryFilter = false,
  emptyMessage = "Nothing matches these filters right now.",
}: Props) {
  const refinements = parseRefinements(searchParams)
  const params: ListingParams = {
    ...refinements,
    ...scope,
    categories: scope.categories?.length ? scope.categories : refinements.categories,
    q: scope.q ?? refinements.q,
  }
  const result = await listProducts(params)

  const swatchHex: Record<string, string> = {}
  for (const p of result.products) {
    for (const s of p.swatches) {
      swatchHex[s.name] ??= s.hex
    }
  }

  // Page-defining params carried through the filter form.
  const keep: Record<string, string> = {}
  for (const key of ["q", "label", "sort"]) {
    const v = searchParams[key]
    if (typeof v === "string" && v) {
      keep[key] = v
    }
  }

  const tags: { label: string; href: string }[] = [
    ...(refinements.categories ?? [])
      .filter(() => showCategoryFilter)
      .map((c) => ({ label: c, href: withoutValue(searchParams, "category", c) })),
    ...(refinements.sizes ?? []).map((s) => ({
      label: `Size ${s}`,
      href: withoutValue(searchParams, "size", s),
    })),
    ...(refinements.colours ?? []).map((c) => ({
      label: c,
      href: withoutValue(searchParams, "colour", c),
    })),
    ...(refinements.prices ?? []).map((p) => ({
      label: PRICE_RANGES[p].label,
      href: withoutValue(searchParams, "price", p),
    })),
    ...(refinements.onSale ? [{ label: "On sale", href: withoutValue(searchParams, "sale") }] : []),
  ]

  const selected = {
    sizes: refinements.sizes ?? [],
    colours: refinements.colours ?? [],
    prices: refinements.prices ?? [],
    categories: refinements.categories ?? [],
    onSale: Boolean(refinements.onSale),
  }

  const priceOptions = Object.entries(PRICE_RANGES).map(([key, r]) => ({
    key,
    label: r.label,
  }))

  return (
    <>
      <header className="listing-head">
        <div className="container">
          <Breadcrumbs items={crumbs} />
          <h1>{title}</h1>
          {intro && <p>{intro}</p>}
        </div>
      </header>

      <div className="container pb-5">
        <div className="row">
          <aside className="col-lg-3 pt-lg-4 pe-lg-5">
            <div className="pt-3 pt-lg-0">
              <FilterPanel
                key={JSON.stringify(selected)}
                sizes={result.facets.sizes}
                colours={result.facets.colours}
                categories={result.facets.categories}
                saleCount={result.facets.onSale}
                priceOptions={priceOptions}
                swatchHex={swatchHex}
                selected={selected}
                keep={keep}
                showCategories={showCategoryFilter}
                activeCount={activeCount(refinements)}
              />
            </div>
          </aside>

          <section className="col-lg-9" aria-labelledby="results-count">
            <div className="listing-toolbar">
              <p id="results-count" className="m-0" aria-live="polite">
                {result.total} {result.total === 1 ? "piece" : "pieces"}
              </p>
              <Suspense>
                <SortSelect
                  value={refinements.sort ?? "newest"}
                  options={Object.entries(SORTS).map(([key, s]) => ({ key, label: s.label }))}
                />
              </Suspense>
            </div>

            {tags.length > 0 && (
              <div className="active-filters">
                {tags.map((t) => (
                  <Link key={t.label} href={t.href} scroll={false} aria-label={`Remove filter: ${t.label}`}>
                    {t.label}
                    <X size={14} strokeWidth={1.5} aria-hidden="true" />
                  </Link>
                ))}
                <Link href="?" scroll={false} className="border-0 text-decoration-underline">
                  Clear all
                </Link>
              </div>
            )}

            {result.products.length ? (
              <div className="product-grid">
                {result.products.map((p, i) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    priority={i < 3}
                    sizes="(min-width: 992px) 25vw, 50vw"
                  />
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <h2>No pieces found</h2>
                <p>{emptyMessage}</p>
                {tags.length > 0 ? (
                  <Link href="?" className="btn btn-outline-dark">
                    Clear filters
                  </Link>
                ) : (
                  <Link href="/shop" className="btn btn-outline-dark">
                    Browse everything
                  </Link>
                )}
              </div>
            )}

            {result.shown < result.total && (
              <div className="load-more">
                <div className="progress-rule" aria-hidden="true">
                  <span style={{ width: `${(result.shown / result.total) * 100}%` }} />
                </div>
                <p>
                  Showing {result.shown} of {result.total}
                </p>
                <Link
                  href={withShow(searchParams, result.shown + PAGE_SIZE)}
                  scroll={false}
                  className="btn btn-outline-dark"
                >
                  Show more
                </Link>
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  )
}
