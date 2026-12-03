import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Breadcrumbs } from "@/components/Breadcrumbs"
import { ProductCard } from "@/components/ProductCard"
import { getCollectionByHandle, listCollectionProducts, listCollections } from "@/services/catalog"

type Props = { params: Promise<{ handle: string }> }

export const revalidate = 120

export async function generateStaticParams() {
  const collections = await listCollections()
  return collections.map((c) => ({ handle: c.handle }))
}

function describe(metadata: Record<string, unknown> | null | undefined) {
  return typeof metadata?.description === "string" ? metadata.description : null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params
  const collection = await getCollectionByHandle(handle)
  if (!collection) {
    return {}
  }
  return {
    title: collection.title,
    description: describe(collection.metadata) ?? `${collection.title} by RiderZone.`,
    alternates: { canonical: `/collections/${collection.handle}` },
  }
}

export default async function CollectionPage({ params }: Props) {
  const { handle } = await params
  const collection = await getCollectionByHandle(handle)
  if (!collection) {
    notFound()
  }
  const products = await listCollectionProducts(collection.id, 48)
  const description = describe(collection.metadata)

  return (
    <>
      <header className="listing-head">
        <div className="container">
          <Breadcrumbs items={[{ label: "Collections" }, { label: collection.title }]} />
          <h1>{collection.title}</h1>
          {description && <p>{description}</p>}
        </div>
      </header>
      <div className="container rz-section--tight">
        <p className="text-muted-rz mb-4">
          {products.length} {products.length === 1 ? "piece" : "pieces"}
        </p>
        <div className="product-grid" style={{ gridTemplateColumns: undefined }}>
          {products.map((p, i) => (
            <ProductCard key={p.id} product={p} priority={i < 3} sizes="(min-width: 992px) 33vw, 50vw" />
          ))}
        </div>
      </div>
    </>
  )
}
