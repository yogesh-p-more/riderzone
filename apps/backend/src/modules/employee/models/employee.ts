import { model } from "@medusajs/framework/utils"
import { EmployeeActivity } from "./employee-activity"
import { EmployeeCategoryAccess } from "./employee-category-access"
import { EmployeeProductAccess } from "./employee-product-access"

/**
 * A restricted member of staff. Employees log in to Medusa Admin as normal
 * admin users; this record is what restricts them. Any admin user WITHOUT an
 * employee record is an owner with full access.
 *
 * Product access (which products) and action permissions (what they may do)
 * are kept separate, as the brief requires.
 */
export const Employee = model
  .define("employee", {
    id: model.id({ prefix: "emp" }).primaryKey(),
    email: model.text().unique(),
    name: model.text(),
    phone: model.text().nullable(),
    /** Job title shown in Admin, e.g. "Inventory staff". Doesn't grant anything by itself. */
    role: model.text(),
    status: model.enum(["active", "disabled"]).default("active"),
    /** Medusa admin user, set once the employee accepts their invite. */
    user_id: model.text().nullable(),
    last_active_at: model.dateTime().nullable(),

    // Action permissions. Viewing assigned products is always allowed.
    can_edit_products: model.boolean().default(false),
    can_manage_inventory: model.boolean().default(false),
    can_view_orders: model.boolean().default(false),
    can_manage_prices: model.boolean().default(false),

    categories: model.hasMany(() => EmployeeCategoryAccess, { mappedBy: "employee" }),
    products: model.hasMany(() => EmployeeProductAccess, { mappedBy: "employee" }),
    activities: model.hasMany(() => EmployeeActivity, { mappedBy: "employee" }),
  })
  .cascades({ delete: ["categories", "products", "activities"] })
