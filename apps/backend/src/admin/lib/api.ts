/** Same-origin admin API call using the logged-in admin session. */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...init,
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(body.message ?? `Request failed (${res.status})`)
  }
  return body as T
}

export type Employee = {
  id: string
  name: string
  email: string
  phone: string | null
  role: string
  status: "active" | "disabled"
  invite_accepted: boolean
  last_active_at: string | null
  created_at: string
  can_edit_products: boolean
  can_manage_inventory: boolean
  can_view_orders: boolean
  can_manage_prices: boolean
  category_ids: string[]
  product_ids: string[]
}

export type Category = { id: string; name: string; parent_category_id: string | null }
export type ProductLite = {
  id: string
  title: string
  thumbnail: string | null
  status: string
  categories?: { id: string }[]
}

export const ROLES = [
  "Inventory staff",
  "Catalogue editor",
  "Order assistant",
  "Store assistant",
]

export const PERMISSIONS: {
  key: "can_edit_products" | "can_manage_inventory" | "can_view_orders" | "can_manage_prices"
  label: string
  hint: string
}[] = [
  {
    key: "can_edit_products",
    label: "Edit products",
    hint: "Change titles, descriptions, photos, options and variant details of assigned products.",
  },
  {
    key: "can_manage_inventory",
    label: "Manage inventory",
    hint: "Change stock quantities of assigned products.",
  },
  {
    key: "can_view_orders",
    label: "View orders",
    hint: "See orders containing assigned products (only those products' lines). Read-only.",
  },
  {
    key: "can_manage_prices",
    label: "Change prices",
    hint: "Change variant prices of assigned products.",
  },
]

export const loadCatalogue = async () => {
  const [c, p] = await Promise.all([
    api<{ product_categories: Category[] }>(
      "/admin/product-categories?fields=id,name,parent_category_id&limit=500"
    ),
    api<{ products: ProductLite[] }>(
      "/admin/products?fields=id,title,thumbnail,status,categories.id&limit=1000&order=title"
    ),
  ])
  return { categories: c.product_categories, products: p.products }
}
