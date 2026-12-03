import Image from "next/image"
import Link from "next/link"
import type { ProductSummary } from "@/lib/product"
import { Price } from "./Price"

type Props = {
  product: ProductSummary
  /** Above-the-fold cards load eagerly. */
  priority?: boolean
  sizes?: string
}

export function ProductCard({
  product,
  priority = false,
  sizes = "(min-width: 992px) 25vw, (min-width: 576px) 45vw, 72vw",
}: Props) {
  const href = `/products/${product.handle}`
  const onSale =
    product.price !== null &&
    product.originalPrice !== null &&
    product.originalPrice > product.price

  return (
    <article className="pcard">
      <Link href={href} className="pcard__media" tabIndex={-1} aria-hidden="true">
        {product.soldOut ? (
          <span className="pcard__flag">Sold out</span>
        ) : onSale ? (
          <span className="pcard__flag pcard__flag--sale">Sale</span>
        ) : null}
        {product.image && (
          <Image src={product.image} alt="" fill sizes={sizes} priority={priority} />
        )}
        {product.hoverImage && (
          <Image
            src={product.hoverImage}
            alt=""
            fill
            sizes={sizes}
            className="pcard__img--hover"
          />
        )}
      </Link>
      <div className="pcard__body">
        <h3 className="pcard__title">
          <Link href={href}>{product.title}</Link>
        </h3>
        {product.subtitle && <p className="pcard__subtitle">{product.subtitle}</p>}
        <Price price={product.price} originalPrice={product.originalPrice} />
        <div className="pcard__meta">
          {product.swatches.length > 0 && (
            <ul className="swatches" aria-label={`${product.swatches.length} colours`}>
              {product.swatches.map((s) => (
                <li
                  key={s.name}
                  className="swatch"
                  style={{ background: s.hex }}
                  title={s.name}
                >
                  <span className="visually-hidden">{s.name}</span>
                </li>
              ))}
            </ul>
          )}
          {product.sizes.length > 0 && (
            <ul className="size-list" aria-label="Sizes">
              {product.sizes.map(({ size, inStock }) => (
                <li key={size} className={inStock ? undefined : "is-out"}>
                  {size}
                  {!inStock && <span className="visually-hidden"> (sold out)</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </article>
  )
}
