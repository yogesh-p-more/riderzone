import type { HttpTypes } from "@medusajs/types"

export const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL"] as const

export type Swatch = { name: string; hex: string }

/** The shape product cards and grids work with, derived from a Medusa store product. */
export type ProductSummary = {
  id: string
  handle: string
  title: string
  subtitle: string | null
  image: string | null
  hoverImage: string | null
  price: number | null
  originalPrice: number | null
  swatches: Swatch[]
  sizes: { size: string; inStock: boolean }[]
  soldOut: boolean
}

/** Fields requested from /store/products for listing and cards. */
export const SUMMARY_FIELDS = [
  "id",
  "handle",
  "title",
  "subtitle",
  "thumbnail",
  "metadata",
  "images.url",
  "images.rank",
  "*variants.calculated_price",
  "options.id",
  "options.title",
  // option_id is only returned with the full option-value record.
  "*variants.options",
  "+variants.inventory_quantity",
  "variants.manage_inventory",
  "variants.allow_backorder",
].join(",")

function metaString(
  metadata: Record<string, unknown> | null | undefined,
  key: string
): string {
  const value = metadata?.[key]
  return typeof value === "string" ? value : ""
}

/** "White:#F5F3EE; Navy:#1F2A44" -> [{name, hex}] (edited by the owner in Admin metadata). */
export function parseSwatches(
  metadata: Record<string, unknown> | null | undefined
): Swatch[] {
  return metaString(metadata, "swatches")
    .split(";")
    .map((pair) => pair.split(":").map((s) => s.trim()))
    .filter(([name, hex]) => name && /^#[0-9a-f]{3,8}$/i.test(hex ?? ""))
    .map(([name, hex]) => ({ name, hex }))
}

/** "a; b; c" -> ["a", "b", "c"] */
export function parseList(
  metadata: Record<string, unknown> | null | undefined,
  key: string
): string[] {
  return metaString(metadata, key)
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean)
}

/** "Fit: Regular; Neckline: Crew" -> [["Fit", "Regular"], ...] */
export function parseSpecs(
  metadata: Record<string, unknown> | null | undefined
): [string, string][] {
  return parseList(metadata, "specifications")
    .map((entry) => {
      const i = entry.indexOf(":")
      return i > 0
        ? ([entry.slice(0, i).trim(), entry.slice(i + 1).trim()] as [string, string])
        : null
    })
    .filter((x): x is [string, string] => Boolean(x))
}

type Variant = HttpTypes.StoreProductVariant

/**
 * The store API returns a variant option's option_id but not the option title,
 * so titles are resolved through the product's own option list.
 */
export function optionIds(product: HttpTypes.StoreProduct): Record<string, string> {
  return Object.fromEntries(
    (product.options ?? []).map((o) => [o.title ?? "", o.id])
  )
}

export function optionValue(
  variant: Variant,
  optionId: string | undefined
): string | undefined {
  if (!optionId) {
    return undefined
  }
  return variant.options?.find((o) => o.option_id === optionId)?.value
}

export function variantInStock(variant: Variant): boolean {
  if (!variant.manage_inventory || variant.allow_backorder) {
    return true
  }
  return (variant.inventory_quantity ?? 0) > 0
}

export function toSummary(product: HttpTypes.StoreProduct): ProductSummary {
  const variants = product.variants ?? []
  const images = [...(product.images ?? [])].sort(
    (a, b) => (a.rank ?? 0) - (b.rank ?? 0)
  )
  const image = product.thumbnail || images[0]?.url || null
  const hoverImage = images.find((i) => i.url !== image)?.url ?? null

  // Cheapest variant decides the displayed price; its original shows as strike-through.
  let price: number | null = null
  let originalPrice: number | null = null
  for (const v of variants) {
    const cp = v.calculated_price
    if (typeof cp?.calculated_amount !== "number") {
      continue
    }
    if (price === null || cp.calculated_amount < price) {
      price = cp.calculated_amount
      originalPrice =
        typeof cp.original_amount === "number" ? cp.original_amount : price
    }
  }

  const sizeId = optionIds(product).Size
  const sizes = SIZE_ORDER.filter((size) =>
    variants.some((v) => optionValue(v, sizeId) === size)
  ).map((size) => ({
    size,
    inStock: variants.some(
      (v) => optionValue(v, sizeId) === size && variantInStock(v)
    ),
  }))

  const swatches = parseSwatches(product.metadata)

  return {
    id: product.id,
    handle: product.handle ?? product.id,
    title: product.title ?? "",
    subtitle: product.subtitle ?? null,
    image,
    hoverImage,
    price,
    originalPrice,
    swatches,
    sizes,
    soldOut: variants.length > 0 && !variants.some(variantInStock),
  }
}
