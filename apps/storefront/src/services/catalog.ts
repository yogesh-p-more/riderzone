import "server-only"
import type { HttpTypes } from "@medusajs/types"
import { CATALOGUE_REVALIDATE, config } from "@/lib/config"
import { sdk } from "@/lib/sdk"
import { SUMMARY_FIELDS, toSummary, type ProductSummary } from "@/lib/product"

const cached = (tags: string[]) => ({
  next: { revalidate: CATALOGUE_REVALIDATE, tags },
})

export async function getRegion(): Promise<HttpTypes.StoreRegion> {
  const { regions } = await sdk.client.fetch<{ regions: HttpTypes.StoreRegion[] }>(
    "/store/regions",
    { query: { fields: "id,name,currency_code,metadata,*countries" }, ...cached(["regions"]) }
  )
  const region =
    regions.find((r) => r.countries?.some((c) => c.iso_2 === config.countryCode)) ??
    regions[0]
  if (!region) {
    throw new Error("No region configured in Medusa. Run `npm run db:migrate`.")
  }
  return region
}

export type Category = HttpTypes.StoreProductCategory

/** Top-level categories with their subcategory tree, in Admin order. */
export async function listCategories(): Promise<Category[]> {
  const { product_categories } = await sdk.client.fetch<{
    product_categories: Category[]
  }>("/store/product-categories", {
    query: {
      fields: "id,name,handle,description,rank,parent_category_id,metadata",
      parent_category_id: "null",
      include_descendants_tree: true,
      limit: 50,
    },
    ...cached(["categories"]),
  })
  return [...product_categories].sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0))
}

export async function getCategoryByHandle(handle: string): Promise<Category | null> {
  const { product_categories } = await sdk.client.fetch<{
    product_categories: Category[]
  }>("/store/product-categories", {
    query: {
      fields: "id,name,handle,description,metadata,parent_category_id",
      handle,
      include_descendants_tree: true,
      limit: 1,
    },
    ...cached(["categories"]),
  })
  return product_categories[0] ?? null
}

/** A category's own name plus every descendant's, as stored in the search index. */
export function categoryNames(category: Category): string[] {
  const names = [category.name]
  for (const child of category.category_children ?? []) {
    names.push(...categoryNames(child as Category))
  }
  return names
}

export type Collection = HttpTypes.StoreCollection

export async function listCollections(): Promise<Collection[]> {
  const { collections } = await sdk.client.fetch<{ collections: Collection[] }>(
    "/store/collections",
    { query: { fields: "id,title,handle,metadata", limit: 20 }, ...cached(["collections"]) }
  )
  return collections
}

export async function getCollectionByHandle(handle: string): Promise<Collection | null> {
  const { collections } = await sdk.client.fetch<{ collections: Collection[] }>(
    "/store/collections",
    { query: { fields: "id,title,handle,metadata", handle, limit: 1 }, ...cached(["collections"]) }
  )
  return collections[0] ?? null
}

/**
 * Full product summaries (live prices incl. sales, stock, swatches) for the given
 * ids, returned in the same order as `ids`.
 */
export async function getSummaries(ids: string[]): Promise<ProductSummary[]> {
  if (!ids.length) {
    return []
  }
  const region = await getRegion()
  const { products } = await sdk.client.fetch<{ products: HttpTypes.StoreProduct[] }>(
    "/store/products",
    {
      query: { id: ids, region_id: region.id, fields: SUMMARY_FIELDS, limit: ids.length },
      ...cached(["products"]),
    }
  )
  const byId = new Map(products.map((p) => [p.id, toSummary(p)]))
  return ids.map((id) => byId.get(id)).filter((p): p is ProductSummary => Boolean(p))
}

export async function listCollectionProducts(
  collectionId: string,
  limit = 8
): Promise<ProductSummary[]> {
  const region = await getRegion()
  const { products } = await sdk.client.fetch<{ products: HttpTypes.StoreProduct[] }>(
    "/store/products",
    {
      query: {
        collection_id: [collectionId],
        region_id: region.id,
        fields: SUMMARY_FIELDS,
        limit,
        order: "-created_at",
      },
      ...cached(["products"]),
    }
  )
  return products.map(toSummary)
}
