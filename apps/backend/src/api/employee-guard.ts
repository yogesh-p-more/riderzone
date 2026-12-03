import type {
  AuthenticatedMedusaRequest,
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { EMPLOYEE_MODULE } from "../modules/employee"
import type EmployeeModuleService from "../modules/employee/service"
import {
  employeeForUser,
  employeeScope,
  type EmployeeRecord,
  type EmployeeScope,
} from "../lib/employee-access"

/**
 * Enforces employee restrictions on every Admin API request (backend, not just
 * UI). Owners — admin users without an employee record — pass straight through.
 * For employees, anything not explicitly allowed below is refused, so new
 * Medusa features stay owner-only until someone decides otherwise.
 */

type Ctx = {
  req: AuthenticatedMedusaRequest
  res: MedusaResponse
  employee: EmployeeRecord
  scope: EmployeeScope
  params: string[]
}
/** Return a message to refuse, an object to log the change, or nothing to allow silently. */
type Outcome = string | { log: string } | void
type Rule = { methods: string[]; pattern: RegExp; check: (ctx: Ctx) => Promise<Outcome> | Outcome }

const NONE = "__no_access__"

// ---- helpers ---------------------------------------------------------------

function setQuery(req: MedusaRequest, patch: Record<string, unknown>) {
  const query = { ...(req.query as Record<string, unknown>), ...patch }
  Object.defineProperty(req, "query", { value: query, writable: true, configurable: true })
}

/** Narrows a list request's `key` filter to the allowed ids. */
function limitTo(req: MedusaRequest, key: string, allowed: Set<string>) {
  const raw = (req.query as Record<string, unknown>)[key]
  const requested = raw === undefined ? null : ([] as string[]).concat(raw as string | string[])
  const ids = (requested ?? [...allowed]).filter((id) => allowed.has(id))
  setQuery(req, { [key]: ids.length ? ids : [NONE] })
}

function hasKeyDeep(value: unknown, key: string): boolean {
  if (Array.isArray(value)) return value.some((v) => hasKeyDeep(v, key))
  if (value && typeof value === "object") {
    return Object.entries(value).some(([k, v]) => k === key || hasKeyDeep(v, key))
  }
  return false
}

/** Keeps only the employee's own products' lines in order responses. */
function filterOrderItems(res: MedusaResponse, productIds: Set<string>) {
  const original = res.json.bind(res)
  res.json = ((body: any) => {
    const strip = (order: any) =>
      order && Array.isArray(order.items)
        ? { ...order, items: order.items.filter((i: any) => productIds.has(i.product_id)) }
        : order
    if (body?.order) body = { ...body, order: strip(body.order) }
    if (Array.isArray(body?.orders)) body = { ...body, orders: body.orders.map(strip) }
    return original(body)
  }) as typeof res.json
}

const need = (ok: boolean, what: string) =>
  ok ? undefined : `Your employee account isn't allowed to ${what}. Ask the store owner.`

const productAllowed = (ctx: Ctx, id: string) =>
  ctx.scope.productIds.has(id) ? undefined : "You don't have access to this product."

/** Product/variant edits: prices need price permission, everything else needs edit permission. */
function editCheck(ctx: Ctx, body: any, label: string): Outcome {
  const touchesPrices = hasKeyDeep(body, "prices")
  const otherChanges = Object.keys(body ?? {}).some((k) => k !== "prices")
  if (touchesPrices && !ctx.employee.can_manage_prices) {
    return need(false, "change prices")
  }
  if (otherChanges && !ctx.employee.can_edit_products) {
    return need(false, "edit products")
  }
  return { log: label }
}

// ---- rules -----------------------------------------------------------------

const SHELL_READS =
  /^\/admin\/(stores|notifications|feature-flags|views|layouts|locales|cloud|modules|plugins|currencies|regions|sales-channels|product-categories|product-types|product-tags|collections|stock-locations|price-preferences|product-options|shipping-profiles|property-labels|translations)(\/.*)?$/

const RULES: Rule[] = [
  // Admin shell: the dashboard needs these to load. Read-only.
  { methods: ["GET"], pattern: /^\/admin\/users\/me$/, check: () => undefined },
  { methods: ["GET"], pattern: /^\/admin\/employee-access\/me$/, check: () => undefined },
  { methods: ["GET"], pattern: SHELL_READS, check: () => undefined },

  // ---- Products ----
  {
    methods: ["GET"],
    pattern: /^\/admin\/products$/,
    check: ({ req, scope }) => limitTo(req, "id", scope.productIds),
  },
  {
    methods: ["GET"],
    pattern: /^\/admin\/products\/([^/]+)(\/.*)?$/,
    check: (ctx) => productAllowed(ctx, ctx.params[0]),
  },
  {
    methods: ["POST"],
    pattern: /^\/admin\/products\/([^/]+)\/variants\/([^/]+)\/inventory-items(\/.*)?$/,
    check: (ctx) =>
      productAllowed(ctx, ctx.params[0]) ??
      need(ctx.employee.can_manage_inventory, "manage inventory") ?? { log: "Changed variant inventory link" },
  },
  {
    methods: ["POST"],
    pattern: /^\/admin\/products\/([^/]+)\/variants\/batch$/,
    check: (ctx) => {
      const body = ctx.req.body as any
      return (
        productAllowed(ctx, ctx.params[0]) ??
        (body?.delete?.length ? need(false, "delete variants") : undefined) ??
        (body?.create?.length ? need(ctx.employee.can_edit_products, "add variants") : undefined) ??
        editCheck(ctx, { update: body?.update, ...(body?.create?.length ? { create: 1 } : {}) }, "Updated variants")
      )
    },
  },
  {
    methods: ["POST"],
    pattern: /^\/admin\/products\/([^/]+)\/variants\/([^/]+)$/,
    check: (ctx) => productAllowed(ctx, ctx.params[0]) ?? editCheck(ctx, ctx.req.body, "Updated a variant"),
  },
  {
    methods: ["POST"],
    pattern: /^\/admin\/products\/([^/]+)(\/.*)?$/,
    check: (ctx) =>
      productAllowed(ctx, ctx.params[0]) ??
      (ctx.params[1] ? need(ctx.employee.can_edit_products, "edit products") ?? { log: "Edited product details" } : editCheck(ctx, ctx.req.body, "Edited a product")),
  },
  {
    methods: ["DELETE"],
    pattern: /^\/admin\/products\/([^/]+)\/(options|images)(\/.*)?$/,
    check: (ctx) =>
      productAllowed(ctx, ctx.params[0]) ??
      need(ctx.employee.can_edit_products, "edit products") ?? { log: `Removed product ${ctx.params[1]}` },
  },
  {
    methods: ["POST"],
    pattern: /^\/admin\/uploads$/,
    check: (ctx) => need(ctx.employee.can_edit_products, "upload images") ?? { log: "Uploaded an image" },
  },

  // ---- Inventory ----
  {
    methods: ["GET"],
    pattern: /^\/admin\/inventory-items$/,
    check: async ({ req, scope }) => limitTo(req, "id", await scope.inventoryItemIds()),
  },
  {
    methods: ["GET"],
    pattern: /^\/admin\/inventory-items\/([^/]+)(\/.*)?$/,
    check: async ({ scope, params }) =>
      (await scope.inventoryItemIds()).has(params[0]) ? undefined : "You don't have access to this inventory item.",
  },
  {
    methods: ["POST", "DELETE"],
    pattern: /^\/admin\/inventory-items\/([^/]+)(\/location-levels(\/.*)?)?$/,
    check: async (ctx) =>
      need(ctx.employee.can_manage_inventory, "manage inventory") ??
      ((await ctx.scope.inventoryItemIds()).has(ctx.params[0])
        ? { log: "Updated stock levels" }
        : "You don't have access to this inventory item."),
  },
  {
    methods: ["GET"],
    pattern: /^\/admin\/reservations$/,
    check: async ({ req, scope }) => limitTo(req, "inventory_item_id", await scope.inventoryItemIds()),
  },

  // ---- Orders (view only, own products' lines only) ----
  {
    methods: ["GET"],
    pattern: /^\/admin\/orders$/,
    check: async ({ req, res, employee, scope }) => {
      const refused = need(employee.can_view_orders, "view orders")
      if (refused) return refused
      limitTo(req, "id", await scope.orderIds())
      filterOrderItems(res, scope.productIds)
    },
  },
  {
    methods: ["GET"],
    pattern: /^\/admin\/orders\/([^/]+)(\/.*)?$/,
    check: async ({ res, employee, scope, params }) => {
      const refused = need(employee.can_view_orders, "view orders")
      if (refused) return refused
      if (!(await scope.orderIds()).has(params[0])) return "You don't have access to this order."
      filterOrderItems(res, scope.productIds)
    },
  },
]

// ---- middleware ------------------------------------------------------------

export async function employeeGuard(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  const auth = (req as AuthenticatedMedusaRequest).auth_context
  if (!auth || auth.actor_type !== "user" || !auth.actor_id) {
    return next()
  }
  const employee = await employeeForUser(req.scope, auth.actor_id)
  if (!employee) {
    return next() // Owner: full access.
  }
  if (employee.status !== "active") {
    return res.status(403).json({
      type: "not_allowed",
      message: "Your account is disabled. Contact the store owner.",
    })
  }

  const path = req.originalUrl.split("?")[0].replace(/\/+$/, "")
  const method = req.method.toUpperCase()
  const rule = RULES.find((r) => r.methods.includes(method) && r.pattern.test(path))
  if (!rule) {
    return res.status(403).json({
      type: "not_allowed",
      message: "Your employee account doesn't have access to this part of the admin.",
    })
  }

  const scope = await employeeScope(req.scope, employee)
  const params = (path.match(rule.pattern) ?? []).slice(1)
  const outcome = await rule.check({
    req: req as AuthenticatedMedusaRequest,
    res,
    employee,
    scope,
    params,
  })
  if (typeof outcome === "string") {
    return res.status(403).json({ type: "not_allowed", message: outcome })
  }

  const employees: EmployeeModuleService = req.scope.resolve(EMPLOYEE_MODULE)
  if (outcome && typeof outcome === "object") {
    res.on("finish", () => {
      if (res.statusCode < 400) {
        employees
          .createEmployeeActivities({
            employee_id: employee.id,
            method,
            path,
            summary: outcome.log,
          })
          .catch(() => {})
      }
    })
  }
  const last = employee.last_active_at ? new Date(employee.last_active_at).getTime() : 0
  if (Date.now() - last > 5 * 60_000) {
    employee.last_active_at = new Date()
    employees.updateEmployees({ id: employee.id, last_active_at: new Date() }).catch(() => {})
  }
  return next()
}

/** Disabled employees can't log in to Admin at all. */
export async function blockDisabledEmployeeLogin(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  const email = String((req.body as { email?: unknown })?.email ?? "").trim().toLowerCase()
  if (email) {
    const employees: EmployeeModuleService = req.scope.resolve(EMPLOYEE_MODULE)
    const [employee] = await employees.listEmployees({ email })
    if (employee && employee.status !== "active") {
      return res.status(401).json({
        type: "unauthorized",
        message: "This account is disabled. Contact the store owner.",
      })
    }
  }
  return next()
}
