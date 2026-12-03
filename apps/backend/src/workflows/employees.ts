import {
  createStep,
  createWorkflow,
  StepResponse,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import {
  createInvitesWorkflow,
  removeUserAccountWorkflow,
} from "@medusajs/medusa/core-flows"
import { EMPLOYEE_MODULE } from "../modules/employee"
import type EmployeeModuleService from "../modules/employee/service"
import { clearEmployeeCache } from "../lib/employee-access"

export type EmployeePermissions = {
  can_edit_products: boolean
  can_manage_inventory: boolean
  can_view_orders: boolean
  can_manage_prices: boolean
}

export type EmployeeAccessInput = {
  category_ids: string[]
  product_ids: string[]
}

const employees = (container: any): EmployeeModuleService => container.resolve(EMPLOYEE_MODULE)

// ---------------------------------------------------------------------------
// Shared steps
// ---------------------------------------------------------------------------

/** Only existing category/product ids can be granted. */
const validateAccessStep = createStep(
  "validate-employee-access",
  async (input: Partial<EmployeeAccessInput>, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    for (const [entity, ids] of [
      ["product_category", input.category_ids],
      ["product", input.product_ids],
    ] as const) {
      if (!ids?.length) continue
      const { data } = await query.graph({ entity, fields: ["id"], filters: { id: ids } })
      if (data.length !== new Set(ids).size) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          `Some selected ${entity === "product" ? "products" : "categories"} no longer exist. Reload and try again.`
        )
      }
    }
    return new StepResponse(undefined)
  }
)

type AccessSnapshot = { employee_id: string; category_ids: string[]; product_ids: string[] }

async function replaceAccess(container: any, employeeId: string, access: EmployeeAccessInput) {
  const svc = employees(container)
  const [cats, prods] = await Promise.all([
    svc.listEmployeeCategoryAccesses({ employee_id: employeeId }),
    svc.listEmployeeProductAccesses({ employee_id: employeeId }),
  ])
  if (cats.length) await svc.deleteEmployeeCategoryAccesses(cats.map((c) => c.id))
  if (prods.length) await svc.deleteEmployeeProductAccesses(prods.map((p) => p.id))
  const categoryIds = [...new Set(access.category_ids)]
  const productIds = [...new Set(access.product_ids)]
  if (categoryIds.length) {
    await svc.createEmployeeCategoryAccesses(
      categoryIds.map((category_id) => ({ category_id, employee_id: employeeId }))
    )
  }
  if (productIds.length) {
    await svc.createEmployeeProductAccesses(
      productIds.map((product_id) => ({ product_id, employee_id: employeeId }))
    )
  }
}

const setAccessStep = createStep(
  "set-employee-access",
  async (input: { employee_id: string } & Partial<EmployeeAccessInput>, { container }) => {
    if (!input.category_ids && !input.product_ids) {
      return new StepResponse(undefined, null as AccessSnapshot | null)
    }
    const svc = employees(container)
    const [cats, prods] = await Promise.all([
      svc.listEmployeeCategoryAccesses({ employee_id: input.employee_id }),
      svc.listEmployeeProductAccesses({ employee_id: input.employee_id }),
    ])
    const previous: AccessSnapshot = {
      employee_id: input.employee_id,
      category_ids: cats.map((c) => c.category_id),
      product_ids: prods.map((p) => p.product_id),
    }
    await replaceAccess(container, input.employee_id, {
      category_ids: input.category_ids ?? previous.category_ids,
      product_ids: input.product_ids ?? previous.product_ids,
    })
    clearEmployeeCache()
    return new StepResponse(undefined, previous)
  },
  async (previous, { container }) => {
    if (previous) {
      await replaceAccess(container, previous.employee_id, previous)
      clearEmployeeCache()
    }
  }
)

// ---------------------------------------------------------------------------
// Create
// ---------------------------------------------------------------------------

export type CreateEmployeeInput = {
  name: string
  email: string
  phone?: string | null
  role: string
  status: "active" | "disabled"
  requested_by: string
} & EmployeePermissions &
  EmployeeAccessInput

const validateNewEmployeeStep = createStep(
  "validate-new-employee",
  async (input: { email: string }, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data: users } = await query.graph({
      entity: "user",
      fields: ["id"],
      filters: { email: input.email },
    })
    if (users.length) {
      // Turning an existing admin into an employee would silently remove their
      // access — and could lock the owner out — so it isn't allowed.
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "This email already belongs to an admin user with full access. Use a different email for the employee."
      )
    }
    const [existing] = await employees(container).listEmployees({ email: input.email })
    if (existing) {
      throw new MedusaError(MedusaError.Types.DUPLICATE_ERROR, "An employee with this email already exists.")
    }
    return new StepResponse(undefined)
  }
)

const createEmployeeStep = createStep(
  "create-employee",
  async (input: Omit<CreateEmployeeInput, keyof EmployeeAccessInput | "requested_by">, { container }) => {
    const employee = await employees(container).createEmployees({
      ...input,
      email: input.email.toLowerCase(),
    })
    return new StepResponse(employee, employee.id)
  },
  async (id, { container }) => {
    if (id) await employees(container).deleteEmployees(id)
  }
)

/**
 * Creates an employee and a standard Medusa Admin invite for them. They set
 * their own password from the invite link; no one else ever sees it.
 */
export const createEmployeeWorkflow = createWorkflow(
  "create-employee",
  (input: CreateEmployeeInput) => {
    const email = transform({ input }, ({ input }) => input.email.trim().toLowerCase())
    validateNewEmployeeStep({ email })
    validateAccessStep(input)
    const details = transform({ input, email }, ({ input, email }) => ({
      name: input.name,
      email,
      phone: input.phone ?? null,
      role: input.role,
      status: input.status,
      can_edit_products: input.can_edit_products,
      can_manage_inventory: input.can_manage_inventory,
      can_view_orders: input.can_view_orders,
      can_manage_prices: input.can_manage_prices,
    }))
    const employee = createEmployeeStep(details)
    setAccessStep(
      transform({ employee, input }, ({ employee, input }) => ({
        employee_id: employee.id,
        category_ids: input.category_ids,
        product_ids: input.product_ids,
      }))
    )
    const invites = createInvitesWorkflow.runAsStep({
      input: transform({ email }, ({ email }) => ({ invites: [{ email }] })),
    })
    const token = transform({ invites }, ({ invites }) => invites[0].token)
    return new WorkflowResponse({ employee, token })
  }
)

// ---------------------------------------------------------------------------
// Update (details, status, permissions, access)
// ---------------------------------------------------------------------------

export type UpdateEmployeeInput = {
  id: string
  name?: string
  phone?: string | null
  role?: string
  status?: "active" | "disabled"
} & Partial<EmployeePermissions> &
  Partial<EmployeeAccessInput>

const updateEmployeeStep = createStep(
  "update-employee",
  async (input: Omit<UpdateEmployeeInput, keyof EmployeeAccessInput>, { container }) => {
    const svc = employees(container)
    const before = await svc.retrieveEmployee(input.id)
    const employee = await svc.updateEmployees(input)
    clearEmployeeCache()
    return new StepResponse(employee, before)
  },
  async (before, { container }) => {
    if (!before) return
    const { id, name, phone, role, status, can_edit_products, can_manage_inventory, can_view_orders, can_manage_prices } = before
    await employees(container).updateEmployees({
      id, name, phone, role, status, can_edit_products, can_manage_inventory, can_view_orders, can_manage_prices,
    })
    clearEmployeeCache()
  }
)

export const updateEmployeeWorkflow = createWorkflow(
  "update-employee",
  (input: UpdateEmployeeInput) => {
    validateAccessStep(input)
    const details = transform({ input }, ({ input }) => {
      const { category_ids, product_ids, ...rest } = input
      return rest
    })
    const employee = updateEmployeeStep(details)
    setAccessStep(
      transform({ input }, ({ input }) => ({
        employee_id: input.id,
        category_ids: input.category_ids,
        product_ids: input.product_ids,
      }))
    )
    return new WorkflowResponse(employee)
  }
)

// ---------------------------------------------------------------------------
// Delete
// ---------------------------------------------------------------------------

const deleteEmployeeRecordStep = createStep(
  "delete-employee-record",
  async (input: { id: string }, { container }) => {
    const svc = employees(container)
    const employee = await svc.retrieveEmployee(input.id)
    // Remove pending invites so the link stops working.
    const users = container.resolve(Modules.USER)
    const invites = await users.listInvites({ email: employee.email })
    if (invites.length) await users.deleteInvites(invites.map((i) => i.id))
    await svc.deleteEmployees(input.id)
    clearEmployeeCache()
    return new StepResponse({ user_id: employee.user_id })
  }
)

/** Deletes the employee, their access, pending invites and their admin login. */
export const deleteEmployeeWorkflow = createWorkflow(
  "delete-employee",
  (input: { id: string }) => {
    const { user_id } = deleteEmployeeRecordStep(input)
    when({ user_id }, ({ user_id }) => Boolean(user_id)).then(() => {
      removeUserAccountWorkflow.runAsStep({
        input: transform({ user_id }, ({ user_id }) => ({ userId: user_id! })),
      })
    })
    return new WorkflowResponse({ id: input.id })
  }
)
