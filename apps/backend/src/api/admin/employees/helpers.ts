import type { AuthenticatedMedusaRequest } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import { employeeForUser } from "../../../lib/employee-access"
import { EMAIL_PATTERN } from "../../../lib/checkout-rules"

/** Second line of defence (the guard already blocks employees): owners only. */
export async function assertOwner(req: AuthenticatedMedusaRequest) {
  const employee = await employeeForUser(req.scope, req.auth_context.actor_id)
  if (employee) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Only the store owner can manage employees.")
  }
}

export function adminUrl(path: string) {
  const base = (process.env.MEDUSA_BACKEND_URL || "http://localhost:9000").replace(/\/$/, "")
  return `${base}/app${path}`
}

const ids = (prefix: string) => z.array(z.string().startsWith(prefix).max(80)).max(1000)

const permissions = {
  can_edit_products: z.boolean(),
  can_manage_inventory: z.boolean(),
  can_view_orders: z.boolean(),
  can_manage_prices: z.boolean(),
}

export const CreateEmployeeSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().toLowerCase().max(254).regex(EMAIL_PATTERN, "Enter a valid email."),
    phone: z.string().trim().max(20).regex(/^[0-9+\-\s()]*$/, "Enter a valid phone number.").nullish(),
    role: z.string().trim().min(2).max(60),
    status: z.enum(["active", "disabled"]).default("active"),
    category_ids: ids("pcat_").default([]),
    product_ids: ids("prod_").default([]),
    ...permissions,
  })
  .strict()
export type CreateEmployeeBody = z.infer<typeof CreateEmployeeSchema>

export const UpdateEmployeeSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    phone: z.string().trim().max(20).regex(/^[0-9+\-\s()]*$/).nullish(),
    role: z.string().trim().min(2).max(60).optional(),
    status: z.enum(["active", "disabled"]).optional(),
    category_ids: ids("pcat_").optional(),
    product_ids: ids("prod_").optional(),
    can_edit_products: permissions.can_edit_products.optional(),
    can_manage_inventory: permissions.can_manage_inventory.optional(),
    can_view_orders: permissions.can_view_orders.optional(),
    can_manage_prices: permissions.can_manage_prices.optional(),
  })
  .strict()
export type UpdateEmployeeBody = z.infer<typeof UpdateEmployeeSchema>

export function publicEmployee(e: any) {
  return {
    id: e.id,
    name: e.name,
    email: e.email,
    phone: e.phone,
    role: e.role,
    status: e.status,
    invite_accepted: Boolean(e.user_id),
    last_active_at: e.last_active_at,
    created_at: e.created_at,
    can_edit_products: e.can_edit_products,
    can_manage_inventory: e.can_manage_inventory,
    can_view_orders: e.can_view_orders,
    can_manage_prices: e.can_manage_prices,
    category_ids: (e.categories ?? []).map((c: any) => c.category_id),
    product_ids: (e.products ?? []).map((p: any) => p.product_id),
  }
}
