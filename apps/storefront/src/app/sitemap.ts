import type { MetadataRoute } from "next"
import { config } from "@/lib/config"
import { listCategories, listCollections } from "@/services/catalog"
import { listProducts } from "@/services/search"

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = config.baseUrl
  const [categories, collections, all] = await Promise.all([
    listCategories(),
    listCollections(),
    listProducts({ show: 96 }),
  ])
  const now = new Date()
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${base}/shop`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    ...categories.map((c) => ({
      url: `${base}/shop/${c.handle}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...collections.map((c) => ({
      url: `${base}/collections/${c.handle}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...all.products.map((p) => ({
      url: `${base}/products/${p.handle}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...["size-guide", "shipping", "returns"].map((p) => ({
      url: `${base}/${p}`,
      changeFrequency: "monthly" as const,
      priority: 0.3,
    })),
  ]
}
