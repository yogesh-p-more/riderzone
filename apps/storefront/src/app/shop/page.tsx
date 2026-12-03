import type { Metadata } from "next"
import { ListingView } from "@/components/listing/ListingView"
import type { RawSearchParams } from "@/lib/listing-params"

const LABELS: Record<string, { title: string; intro: string }> = {
  new: { title: "New arrivals", intro: "The latest additions to the RiderZone wardrobe." },
  bestseller: { title: "Best sellers", intro: "The pieces customers come back for." },
  trending: { title: "Trending now", intro: "What's moving this week." },
}

type Props = { searchParams: Promise<RawSearchParams> }

function pageTitle(sp: RawSearchParams) {
  const label = typeof sp.label === "string" ? LABELS[sp.label] : undefined
  if (label) {
    return label
  }
  if (sp.sale === "1") {
    return { title: "Sale", intro: "Reduced pieces, while sizes last." }
  }
  return { title: "Shop all", intro: "Every RiderZone piece, in one place." }
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams
  const { title, intro } = pageTitle(sp)
  return {
    title,
    description: intro,
    alternates: { canonical: "/shop" + (typeof sp.label === "string" ? `?label=${sp.label}` : "") },
  }
}

export default async function ShopPage({ searchParams }: Props) {
  const sp = await searchParams
  const { title, intro } = pageTitle(sp)
  const label = typeof sp.label === "string" && LABELS[sp.label] ? [sp.label] : undefined

  return (
    <ListingView
      title={title}
      intro={intro}
      crumbs={[{ label: "Shop", href: "/shop" }, ...(title !== "Shop all" ? [{ label: title }] : [])]}
      scope={{ labels: label }}
      searchParams={sp}
      showCategoryFilter
    />
  )
}
