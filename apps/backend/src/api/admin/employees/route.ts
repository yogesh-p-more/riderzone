import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { EMPLOYEE_MODULE } from "../../../modules/employee"
import type EmployeeModuleService from "../../../modules/employee/service"
import { createEmployeeWorkflow } from "../../../workflows/employees"
import { adminUrl, assertOwner, publicEmployee, type CreateEmployeeBody } from "./helpers"

/** GET /admin/employees (owner only) */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  await assertOwner(req)
  const svc: EmployeeModuleService = req.scope.resolve(EMPLOYEE_MODULE)
  const list = await svc.listEmployees(
    {},
    { relations: ["categories", "products"], order: { created_at: "DESC" } }
  )
  res.json({ employees: list.map(publicEmployee) })
}

/** POST /admin/employees (owner only): create employee + admin invite link. */
export async function POST(
  req: AuthenticatedMedusaRequest<CreateEmployeeBody>,
  res: MedusaResponse
) {
  await assertOwner(req)
  const { result } = await createEmployeeWorkflow(req.scope).run({
    input: { ...req.validatedBody, requested_by: req.auth_context.actor_id },
  })
  res.json({
    employee: publicEmployee(result.employee),
    invite_url: adminUrl(`/invite?token=${encodeURIComponent(result.token)}`),
  })
}
