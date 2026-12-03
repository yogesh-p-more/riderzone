import Image from "next/image"
import Link from "next/link"
import { listCollectionProducts, listCollections } from "@/services/catalog"

/**
 * Editorial split for up to two collections. A collection can carry an
 * optional `description` in its metadata (Admin -> Collections -> Metadata).
 */
export async function FeaturedCollections() {
  const collections = (await listCollections()).slice(0, 2)
  const features = (
    await Promise.all(
      collections.map(async (collection) => ({
        collection,
        products: await listCollectionProducts(collection.id, 4),
      }))
    )
  ).filter((f) => f.products.length > 0)

  if (!features.length) {
    return null
  }

  return (
    <section className="rz-section rz-section--white" aria-labelledby="collections-title">
      <div className="container">
        <h2 id="collections-title" className="visually-hidden">
          Featured collections
        </h2>
        {features.map(({ collection, products }, i) => {
          const [lead, ...rest] = products
          const description =
            typeof collection.metadata?.description === "string"
              ? collection.metadata.description
              : null
          return (
            <article key={collection.id} className={`feature ${i % 2 ? "feature--flip" : ""}`}>
              <Link href={`/collections/${collection.handle}`} className="feature__media" tabIndex={-1} aria-hidden="true">
                {lead.image && (
                  <Image src={lead.image} alt="" fill sizes="(min-width: 992px) 58vw, 100vw" />
                )}
              </Link>
              <div className="feature__body">
                <h3>{collection.title}</h3>
                {description && <p className="lede">{description}</p>}
                <p className="small-print">
                  {products.length} {products.length === 1 ? "piece" : "pieces"}
                </p>
                {rest.length > 0 && (
                  <div className="feature__thumbs">
                    {rest.slice(0, 3).map((p) => (
                      <Link key={p.id} href={`/products/${p.handle}`} aria-label={p.title}>
                        {p.image && <Image src={p.image} alt="" fill sizes="12vw" />}
                      </Link>
                    ))}
                  </div>
                )}
                <Link href={`/collections/${collection.handle}`} className="btn btn-outline-dark">
                  Shop {collection.title}
                </Link>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
