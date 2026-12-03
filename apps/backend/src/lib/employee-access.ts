import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { EMPLOYEE_MODULE } from "../modules/employee"
import type EmployeeModuleService from "../modules/employee/service"

export type EmployeeRecord = {
  id: string
  email: string
  name: string
  status: "active" | "disabled"
  user_id: string | null
  last_active_at: Date | null
  can_edit_products: boolean
  can_manage_inventory: boolean
  can_view_orders: boolean
  can_manage_prices: boolean
  categories?: { category_id: string }[]
  products?: { product_id: string }[]
}

/** How many recent orders are scanned for an employee's products. */
const ORDER_SCAN_LIMIT = 1000
const TTL_MS = 20_000

const employeeByUser = new Map<string, { at: number; employee: EmployeeRecord | null }>()
const scopeByEmployee = new Map<string, { at: number; scope: Promise<EmployeeScope> }>()

/** Called whenever the owner changes an employee, so changes apply immediately. */
export function clearEmployeeCache() {
  employeeByUser.clear()
  scopeByEmployee.clear()
}

function service(container: MedusaContainer): EmployeeModuleService {
  return container.resolve(EMPLOYEE_MODULE)
}

/**
 * The employee record for an admin user, or null for an owner (a user with no
 * employee record). Links the record to the user on first login after invite.
 */
export async function employeeForUser(
  container: MedusaContainer,
  userId: string
): Promise<EmployeeRecord | null> {
  const hit = employeeByUser.get(userId)
  if (hit && Date.now() - hit.at < TTL_MS) {
    return hit.employee
  }
  const employees = service(container)
  const relations = { relations: ["categories", "products"] }
  let [employee] = (await employees.listEmployees({ user_id: userId }, relations)) as EmployeeRecord[]

  if (!employee) {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({ entity: "user", fields: ["id", "email"], filters: { id: userId } })
    const email = (data[0] as { email?: string } | undefined)?.email?.toLowerCase()
    if (email) {
      const [byEmail] = (await employees.listEmployees({ email }, relations)) as EmployeeRecord[]
      if (byEmail && !byEmail.user_id) {
        await employees.updateEmployees({ id: byEmail.id, user_id: userId })
        employee = { ...byEmail, user_id: userId }
      }
    }
  }

  employeeByUser.set(userId, { at: Date.now(), employee: employee ?? null })
  return employee ?? null
}

export type EmployeeScope = {
  productIds: Set<string>
  categoryIds: Set<string>
  inventoryItemIds: () => Promise<Set<string>>
  orderIds: () => Promise<Set<string>>
}

export function employeeScope(
  container: MedusaContainer,
  employee: EmployeeRecord
): Promise<EmployeeScope> {
  const hit = scopeByEmployee.get(employee.id)
  if (hit && Date.now() - hit.at < TTL_MS) {
    return hit.scope
  }
  const scope = computeScope(container, employee)
  scopeByEmployee.set(employee.id, { at: Date.now(), scope })
  scope.catch(() => scopeByEmployee.delete(employee.id))
  return scope
}

async function computeScope(
  container: MedusaContainer,
  employee: EmployeeRecord
): Promise<EmployeeScope> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const granted = (employee.categories ?? []).map((c) => c.category_id)

  // A category grant includes its subcategories.
  const categoryIds = new Set<string>()
  if (granted.length) {
    const { data: all } = await query.graph({
      entity: "product_category",
      fields: ["id", "parent_category_id"],
    })
    const children = new Map<string, string[]>()
    for (const c of all as { id: string; parent_category_id: string | null }[]) {
      if (c.parent_category_id) {
        children.set(c.parent_category_id, [...(children.get(c.parent_category_id) ?? []), c.id])
      }
    }
    const stack = [...granted]
    while (stack.length) {
      const id = stack.pop()!
      if (!categoryIds.has(id)) {
        categoryIds.add(id)
        stack.push(...(children.get(id) ?? []))
      }
    }
  }

  const productIds = new Set((employee.products ?? []).map((p) => p.product_id))
  if (categoryIds.size) {
    const { data } = await query.graph({
      entity: "product_category",
      fields: ["id", "products.id"],
      filters: { id: [...categoryIds] },
    })
    for (const c of data as { products?: { id: string }[] }[]) {
      for (const p of c.products ?? []) {
        productIds.add(p.id)
      }
    }
  }

  let inventory: Promise<Set<string>> | null = null
  let orders: Promise<Set<string>> | null = null

  return {
    productIds,
    categoryIds,
    inventoryItemIds: () =>
      (inventory ??= (async () => {
        if (!productIds.size) return new Set<string>()
        const { data } = await query.graph({
          entity: "product",
          fields: ["id", "variants.inventory_items.inventory_item_id"],
          filters: { id: [...productIds] },
        })
        const ids = new Set<string>()
        for (const p of data as any[]) {
          for (const v of p.variants ?? []) {
            for (const i of v.inventory_items ?? []) {
              if (i.inventory_item_id) ids.add(i.inventory_item_id)
            }
          }
        }
        return ids
      })()),
    orderIds: () =>
      (orders ??= (async () => {
        if (!productIds.size) return new Set<string>()
        const { data } = await query.graph({
          entity: "order",
          fields: ["id", "items.product_id"],
          pagination: { order: { created_at: "DESC" }, take: ORDER_SCAN_LIMIT },
        })
        return new Set(
          (data as any[])
            .filter((o) => (o.items ?? []).some((i: any) => productIds.has(i.product_id)))
            .map((o) => o.id)
        )
      })()),
  }
}
