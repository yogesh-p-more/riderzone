import { discountPercent, formatPrice } from "@/lib/money"

type Props = {
  price: number | null
  originalPrice?: number | null
  /** Show "from" when variants have different prices. */
  from?: boolean
  className?: string
}

export function Price({ price, originalPrice, from, className }: Props) {
  if (price === null) {
    return null
  }
  const onSale = typeof originalPrice === "number" && originalPrice > price
  return (
    <p className={`price ${className ?? ""}`}>
      {onSale ? (
        <>
          <span className="visually-hidden">Sale price</span>
          <span className="price__now--sale">
            {from ? "From " : ""}
            {formatPrice(price)}
          </span>
          <span className="visually-hidden">Original price</span>
          <s className="price__was">{formatPrice(originalPrice)}</s>
          <span className="price__off">{discountPercent(price, originalPrice!)}% off</span>
        </>
      ) : (
        <span>
          {from ? "From " : ""}
          {formatPrice(price)}
        </span>
      )}
    </p>
  )
}
