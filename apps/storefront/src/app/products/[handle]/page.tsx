import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Breadcrumbs } from "@/components/Breadcrumbs"
import { ProductView } from "@/components/product/ProductView"
import { RecentlyViewedSection } from "@/components/product/RecentlyViewedSection"
import { ProductRail } from "@/sections/ProductRail"
import { config } from "@/lib/config"
import { formatPrice } from "@/lib/money"
import { getRegion } from "@/services/catalog"
import { getProductByHandle, listRelated } from "@/services/product"

export const revalidate = 120

type Props = {
  params: Promise<{ handle: string }>
  searchParams: Promise<{ colour?: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params
  const product = await getProductByHandle(handle)
  if (!product) {
    return { title: "Product not found" }
  }
  const image = product.imagesByColour[""]?.[0]
  return {
    title: product.title,
    description: product.description.slice(0, 160),
    alternates: { canonical: `/products/${product.handle}` },
    openGraph: { title: product.title, images: image ? [image] : undefined },
  }
}

export default async function ProductPage({ params, searchParams }: Props) {
  const [{ handle }, { colour }] = await Promise.all([params, searchParams])
  const [pdp, region] = await Promise.all([getProductByHandle(handle), getRegion()])
  if (!pdp) {
    notFound()
  }
  const related = pdp.category ? await listRelated(pdp.category.id, pdp.id) : []
  const { summary, ...product } = pdp

  const m = region.metadata ?? {}
  const threshold = typeof m.free_shipping_threshold === "number" ? m.free_shipping_threshold : null
  const returnDays = typeof m.return_window_days === "number" ? m.return_window_days : null

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: pdp.title,
    description: pdp.description,
    image: pdp.imagesByColour[""],
    sku: pdp.variants[0]?.sku ?? undefined,
    brand: { "@type": "Brand", name: config.storeName },
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "INR",
      lowPrice: Math.min(...pdp.variants.map((v) => v.price ?? Infinity)),
      highPrice: Math.max(...pdp.variants.map((v) => v.price ?? 0)),
      offerCount: pdp.variants.length,
      availability: summary.soldOut
        ? "https://schema.org/OutOfStock"
        : "https://schema.org/InStock",
    },
  }

  return (
    <>
      <div className="container pt-3">
        <Breadcrumbs
          items={[
            ...(pdp.category
              ? [{ label: pdp.category.name, href: `/shop/${pdp.category.handle}` }]
              : [{ label: "Shop", href: "/shop" }]),
            { label: pdp.title },
          ]}
        />
      </div>

      <div className="container pb-5">
        <ProductView product={product} initialColour={colour} />

        <div className="pdp-details">
          <details open>
            <summary>Description</summary>
            <p>{pdp.description}</p>
            {pdp.collection && (
              <p className="small-print">
                Part of{" "}
                <Link href={`/collections/${pdp.collection.handle}`} className="link-rule">
                  {pdp.collection.title}
                </Link>
              </p>
            )}
          </details>
          {(pdp.fabric || pdp.care.length > 0) && (
            <details>
              <summary>Fabric and care</summary>
              {pdp.fabric && <p>{pdp.fabric}</p>}
              {pdp.care.length > 0 && (
                <ul>
                  {pdp.care.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              )}
            </details>
          )}
          {pdp.specs.length > 0 && (
            <details>
              <summary>Specifications</summary>
              <dl className="spec-list">
                {pdp.specs.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </details>
          )}
          <details>
            <summary>Delivery and returns</summary>
            <ul>
              {threshold !== null && (
                <li>Free standard delivery on orders of {formatPrice(threshold)} or more.</li>
              )}
              <li>
                Delivery charges and times are shown at checkout.{" "}
                <Link href="/shipping" className="link-rule">
                  Delivery details
                </Link>
              </li>
              {returnDays !== null && (
                <li>
                  Returns accepted within {returnDays} days of delivery.{" "}
                  <Link href="/returns" className="link-rule">
                    Returns policy
                  </Link>
                </li>
              )}
            </ul>
          </details>
        </div>
      </div>

      <ProductRail
        id="related-title"
        title="You may also like"
        products={related}
        href={pdp.category ? `/shop/${pdp.category.handle}` : "/shop"}
        linkLabel={pdp.category ? `All ${pdp.category.name}` : "Shop all"}
        white
      />
      <RecentlyViewedSection currentId={pdp.id} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </>
  )
}
