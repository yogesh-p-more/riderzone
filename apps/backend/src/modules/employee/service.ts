import { MedusaService } from "@medusajs/framework/utils"
import { Employee } from "./models/employee"
import { EmployeeActivity } from "./models/employee-activity"
import { EmployeeCategoryAccess } from "./models/employee-category-access"
import { EmployeeProductAccess } from "./models/employee-product-access"

class EmployeeModuleService extends MedusaService({
  Employee,
  EmployeeCategoryAccess,
  EmployeeProductAccess,
  EmployeeActivity,
}) {}

export default EmployeeModuleService
