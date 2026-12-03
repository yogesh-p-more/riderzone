import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { employeeForUser } from "../../../../lib/employee-access"

/**
 * GET /admin/employee-access/me
 * Lets the admin UI hide menu items an employee can't use. Hiding is only a
 * convenience: the backend guard enforces every restriction regardless.
 */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const employee = await employeeForUser(req.scope, req.auth_context.actor_id)
  if (!employee) {
    return res.json({ is_employee: false })
  }
  res.json({
    is_employee: true,
    name: employee.name,
    can_edit_products: employee.can_edit_products,
    can_manage_inventory: employee.can_manage_inventory,
    can_view_orders: employee.can_view_orders,
    can_manage_prices: employee.can_manage_prices,
  })
}
