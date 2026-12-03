import Image from "next/image"
import { config } from "@/lib/config"
import type { ProductSummary } from "@/lib/product"

/**
 * A grid of product photography linking to the brand's Instagram profile.
 * Shown only when NEXT_PUBLIC_INSTAGRAM_URL is set.
 */
export function SocialGallery({ products }: { products: ProductSummary[] }) {
  const images = [
    ...new Set(products.flatMap((p) => [p.image, p.hoverImage]).filter(Boolean)),
  ].slice(0, 6) as string[]

  if (!config.instagramUrl || images.length < 3) {
    return null
  }
  return (
    <section className="rz-section--tight" aria-labelledby="social-title">
      <div className="container">
        <div className="section-head">
          <h2 id="social-title">RiderZone on Instagram</h2>
          <a href={config.instagramUrl} className="link-rule" target="_blank" rel="noopener noreferrer">
            Follow us
          </a>
        </div>
      </div>
      <div className="gallery">
        {images.map((src) => (
          <a key={src} href={config.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Open RiderZone on Instagram">
            <Image src={src} alt="" fill sizes="(min-width: 992px) 17vw, 33vw" />
          </a>
        ))}
      </div>
    </section>
  )
}
