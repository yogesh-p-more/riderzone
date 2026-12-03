import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import {
  createInvitesWorkflow,
  generateResetPasswordTokenWorkflow,
} from "@medusajs/medusa/core-flows"
import { EMPLOYEE_MODULE } from "../../../../../modules/employee"
import type EmployeeModuleService from "../../../../../modules/employee/service"
import { adminUrl, assertOwner } from "../../helpers"

/**
 * POST /admin/employees/:id/link (owner only)
 * Before the employee has joined: a fresh invite link (old ones stop working).
 * After: a password-reset link, for when they forget their password.
 * Passwords are always set by the employee; the owner never sees them.
 */
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  await assertOwner(req)
  const svc: EmployeeModuleService = req.scope.resolve(EMPLOYEE_MODULE)
  const employee = await svc.retrieveEmployee(req.params.id)

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: users } = await query.graph({
    entity: "user",
    fields: ["id"],
    filters: { email: employee.email },
  })

  if (users.length) {
    const config = req.scope.resolve(ContainerRegistrationKeys.CONFIG_MODULE)
    const { result: token } = await generateResetPasswordTokenWorkflow(req.scope).run({
      input: {
        entityId: employee.email,
        actorType: "user",
        provider: "emailpass",
        secret: config.projectConfig.http.jwtSecret!,
      },
    })
    return res.json({
      kind: "reset",
      url: adminUrl(
        `/reset-password?token=${encodeURIComponent(token)}&email=${encodeURIComponent(employee.email)}`
      ),
      expires: "15 minutes",
    })
  }

  const userModule = req.scope.resolve(Modules.USER)
  const old = await userModule.listInvites({ email: employee.email })
  if (old.length) {
    await userModule.deleteInvites(old.map((i) => i.id))
  }
  const { result } = await createInvitesWorkflow(req.scope).run({
    input: { invites: [{ email: employee.email }] },
  })
  res.json({
    kind: "invite",
    url: adminUrl(`/invite?token=${encodeURIComponent(result[0].token)}`),
    expires: "about 1 day",
  })
}
