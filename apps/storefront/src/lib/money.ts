const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
})

/** Medusa stores amounts in major units (2490 = Rs 2,490). Prices are GST-inclusive. */
export function formatPrice(amount: number | null | undefined): string {
  return typeof amount === "number" ? inr.format(amount) : ""
}

export function discountPercent(price: number, original: number): number {
  if (!original || original <= price) {
    return 0
  }
  return Math.round(((original - price) / original) * 100)
}
