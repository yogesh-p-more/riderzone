import { model } from "@medusajs/framework/utils"
import { Employee } from "./employee"

/** A change an employee made in Admin (successful create/update/delete requests). */
export const EmployeeActivity = model.define("employee_activity", {
  id: model.id({ prefix: "empact" }).primaryKey(),
  method: model.text(),
  path: model.text(),
  summary: model.text(),
  employee: model.belongsTo(() => Employee, { mappedBy: "activities" }),
})
