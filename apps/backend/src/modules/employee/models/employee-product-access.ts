import { model } from "@medusajs/framework/utils"
import { Employee } from "./employee"

/** A single product granted individually. */
export const EmployeeProductAccess = model.define("employee_product_access", {
  id: model.id({ prefix: "empprod" }).primaryKey(),
  product_id: model.text(),
  employee: model.belongsTo(() => Employee, { mappedBy: "products" }),
})
