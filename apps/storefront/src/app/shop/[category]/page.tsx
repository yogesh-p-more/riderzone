import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { ListingView } from "@/components/listing/ListingView"
import { categoryNames, getCategoryByHandle, listCategories } from "@/services/catalog"
import type { RawSearchParams } from "@/lib/listing-params"

type Props = {
  params: Promise<{ category: string }>
  searchParams: Promise<RawSearchParams>
}

export async function generateStaticParams() {
  const categories = await listCategories()
  return categories.map((c) => ({ category: c.handle }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category: handle } = await params
  const category = await getCategoryByHandle(handle)
  if (!category) {
    return {}
  }
  return {
    title: `${category.name} for men`,
    description:
      category.description ||
      `Shop RiderZone ${category.name.toLowerCase()} in natural fabrics. Prices include GST.`,
    alternates: { canonical: `/shop/${category.handle}` },
  }
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ category: handle }, sp] = await Promise.all([params, searchParams])
  const category = await getCategoryByHandle(handle)
  if (!category) {
    notFound()
  }

  return (
    <ListingView
      title={category.name}
      intro={category.description}
      crumbs={[{ label: "Shop", href: "/shop" }, { label: category.name }]}
      scope={{ categories: categoryNames(category) }}
      searchParams={sp}
    />
  )
}
