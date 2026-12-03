import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { EMPLOYEE_MODULE } from "../../../../modules/employee"
import type EmployeeModuleService from "../../../../modules/employee/service"
import { deleteEmployeeWorkflow, updateEmployeeWorkflow } from "../../../../workflows/employees"
import { assertOwner, publicEmployee, type UpdateEmployeeBody } from "../helpers"

async function load(req: AuthenticatedMedusaRequest) {
  const svc: EmployeeModuleService = req.scope.resolve(EMPLOYEE_MODULE)
  const employee = await svc.retrieveEmployee(req.params.id, {
    relations: ["categories", "products"],
  })
  const activity = await svc.listEmployeeActivities(
    { employee_id: req.params.id },
    { order: { created_at: "DESC" }, take: 50 }
  )
  return {
    employee: publicEmployee(employee),
    activity: activity.map((a) => ({
      id: a.id,
      summary: a.summary,
      method: a.method,
      path: a.path,
      created_at: a.created_at,
    })),
  }
}

/** GET /admin/employees/:id (owner only) */
export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  await assertOwner(req)
  res.json(await load(req))
}

/** POST /admin/employees/:id (owner only): details, status, permissions, product access. */
export async function POST(
  req: AuthenticatedMedusaRequest<UpdateEmployeeBody>,
  res: MedusaResponse
) {
  await assertOwner(req)
  await updateEmployeeWorkflow(req.scope).run({
    input: { id: req.params.id, ...req.validatedBody },
  })
  res.json(await load(req))
}

/** DELETE /admin/employees/:id (owner only): removes the employee and their admin login. */
export async function DELETE(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  await assertOwner(req)
  await deleteEmployeeWorkflow(req.scope).run({ input: { id: req.params.id } })
  res.json({ id: req.params.id, deleted: true })
}
