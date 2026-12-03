import { model } from "@medusajs/framework/utils"
import { Employee } from "./employee"

/** Whole category granted: every product in it (and its subcategories), now and in future. */
export const EmployeeCategoryAccess = model.define("employee_category_access", {
  id: model.id({ prefix: "empcat" }).primaryKey(),
  category_id: model.text(),
  employee: model.belongsTo(() => Employee, { mappedBy: "categories" }),
})
