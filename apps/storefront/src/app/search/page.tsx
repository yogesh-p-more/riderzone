import type { Metadata } from "next"
import { ListingView } from "@/components/listing/ListingView"
import type { RawSearchParams } from "@/lib/listing-params"

type Props = { searchParams: Promise<RawSearchParams> }

export const metadata: Metadata = {
  title: "Search",
  robots: { index: false, follow: true },
}

export default async function SearchPage({ searchParams }: Props) {
  const sp = await searchParams
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : ""

  return (
    <>
      <div className="container pt-4">
        <form action="/search" role="search" className="header-search border-0 p-0">
          <label htmlFor="search-page-q" className="visually-hidden">
            Search products
          </label>
          <input
            id="search-page-q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Search shirts, linen, selvedge…"
            enterKeyHint="search"
          />
        </form>
      </div>
      <ListingView
        title={q ? `Results for “${q}”` : "Search"}
        crumbs={[{ label: "Search" }]}
        scope={{ q: q || undefined }}
        searchParams={sp}
        showCategoryFilter
        emptyMessage={
          q
            ? `Nothing matches “${q}”. Try a fabric (linen, denim) or a piece (shirt, short).`
            : "Type what you're looking for above."
        }
      />
    </>
  )
}
