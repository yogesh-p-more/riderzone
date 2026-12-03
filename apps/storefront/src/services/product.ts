import "server-only"
import type { HttpTypes } from "@medusajs/types"
import { CATALOGUE_REVALIDATE } from "@/lib/config"
import { sdk } from "@/lib/sdk"
import {
  optionIds,
  optionValue,
  parseList,
  parseSpecs,
  parseSwatches,
  SIZE_ORDER,
  SUMMARY_FIELDS,
  toSummary,
  variantInStock,
  type ProductSummary,
  type Swatch,
} from "@/lib/product"
import { getRegion } from "./catalog"

const DETAIL_FIELDS = [
  SUMMARY_FIELDS,
  "description",
  "material",
  "*variants.images",
  "variants.sku",
  // Category and collection fields come back only with the relation expanded.
  "*categories",
  "*collection",
].join(",")

/** Everything the product page's client components need, already resolved. */
export type PdpVariant = {
  id: string
  sku: string | null
  colour: string
  size: string
  price: number | null
  originalPrice: number | null
  inStock: boolean
  /** Upper bound for the quantity picker (stock, capped at 10). */
  maxQuantity: number
  /** Low-stock count to show ("Only 3 left"), or null. */
  lowStock: number | null
}

export type PdpData = {
  id: string
  handle: string
  title: string
  subtitle: string | null
  description: string
  colours: Swatch[]
  sizes: string[]
  variants: PdpVariant[]
  /** Gallery per colour; "" holds the full set used before a colour is chosen. */
  imagesByColour: Record<string, string[]>
  fabric: string
  care: string[]
  specs: [string, string][]
  sizeGuide: "tops" | "bottoms"
  category: { id: string; name: string; handle: string } | null
  collection: { title: string; handle: string } | null
  summary: ProductSummary
}

const MAX_QUANTITY = 10

export async function getProductByHandle(handle: string): Promise<PdpData | null> {
  const region = await getRegion()
  const { products } = await sdk.client.fetch<{ products: HttpTypes.StoreProduct[] }>(
    "/store/products",
    {
      query: { handle, region_id: region.id, fields: DETAIL_FIELDS, limit: 1 },
      next: { revalidate: CATALOGUE_REVALIDATE, tags: ["products", `product:${handle}`] },
    }
  )
  const product = products[0]
  return product ? toPdp(product) : null
}

function toPdp(product: HttpTypes.StoreProduct): PdpData {
  const ids = optionIds(product)
  const all = [...(product.images ?? [])]
    .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0))
    .map((i) => i.url)

  const variants: PdpVariant[] = (product.variants ?? []).map((v) => {
    const managed = Boolean(v.manage_inventory) && !v.allow_backorder
    const stock = v.inventory_quantity ?? 0
    return {
      id: v.id,
      sku: v.sku ?? null,
      colour: optionValue(v, ids.Colour) ?? "",
      size: optionValue(v, ids.Size) ?? "",
      price: v.calculated_price?.calculated_amount ?? null,
      originalPrice:
        v.calculated_price?.original_amount ?? v.calculated_price?.calculated_amount ?? null,
      inStock: variantInStock(v),
      maxQuantity: managed ? Math.max(0, Math.min(stock, MAX_QUANTITY)) : MAX_QUANTITY,
      lowStock: managed && stock > 0 && stock <= 5 ? stock : null,
    }
  })

  // Colours in the order the owner listed swatches; any extras after.
  const swatches = parseSwatches(product.metadata)
  const variantColours = [...new Set(variants.map((v) => v.colour).filter(Boolean))]
  const colours: Swatch[] = [
    ...swatches.filter((s) => variantColours.includes(s.name)),
    ...variantColours
      .filter((c) => !swatches.some((s) => s.name === c))
      .map((name) => ({ name, hex: "#cccccc" })),
  ]
  const sizes = SIZE_ORDER.filter((s) => variants.some((v) => v.size === s))

  // Photos attached to a colour's variants show for that colour; unattached
  // photos are shared by every colour.
  const byColour = new Map<string, Set<string>>()
  for (const v of product.variants ?? []) {
    const colour = optionValue(v, ids.Colour) ?? ""
    const set = byColour.get(colour) ?? new Set<string>()
    for (const img of (v as { images?: { url: string }[] }).images ?? []) {
      set.add(img.url)
    }
    byColour.set(colour, set)
  }
  const attached = new Set([...byColour.values()].flatMap((s) => [...s]))
  const shared = all.filter((url) => !attached.has(url))
  const imagesByColour: Record<string, string[]> = { "": all }
  for (const c of colours) {
    const own = all.filter((url) => byColour.get(c.name)?.has(url))
    const list = [...own, ...shared]
    imagesByColour[c.name] = list.length ? list : all
  }

  const sizeGuide = product.metadata?.size_guide === "bottoms" ? "bottoms" : "tops"
  const category = product.categories?.[0]

  return {
    id: product.id,
    handle: product.handle ?? product.id,
    title: product.title ?? "",
    subtitle: product.subtitle ?? null,
    description: product.description ?? "",
    colours,
    sizes,
    variants,
    imagesByColour,
    fabric:
      typeof product.metadata?.fabric === "string"
        ? product.metadata.fabric
        : (product.material ?? ""),
    care: parseList(product.metadata, "care"),
    specs: parseSpecs(product.metadata),
    sizeGuide,
    category: category
      ? { id: category.id, name: category.name, handle: category.handle }
      : null,
    collection: product.collection
      ? { title: product.collection.title, handle: product.collection.handle ?? "" }
      : null,
    summary: toSummary(product),
  }
}

/** Other products from the same category, newest first. */
export async function listRelated(
  categoryId: string,
  excludeId: string,
  limit = 4
): Promise<ProductSummary[]> {
  const region = await getRegion()
  const { products } = await sdk.client.fetch<{ products: HttpTypes.StoreProduct[] }>(
    "/store/products",
    {
      query: {
        category_id: [categoryId],
        region_id: region.id,
        fields: SUMMARY_FIELDS,
        limit: limit + 1,
        order: "-created_at",
      },
      next: { revalidate: CATALOGUE_REVALIDATE, tags: ["products"] },
    }
  )
  return products
    .filter((p) => p.id !== excludeId)
    .slice(0, limit)
    .map(toSummary)
}
